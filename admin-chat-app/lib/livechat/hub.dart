import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../core/alerts.dart';
import '../core/api_client.dart';
import '../core/config.dart';
import 'texts.dart';
import 'voice.dart';

class HubEvent {
  HubEvent(this.name, this.payload);
  final String name;
  final Json payload;
}

/// The phone's one connection to the admin live chat (/livechat-admin), the
/// same as the web's liveChatHub.js: chat events, the real-time visitor list,
/// unread counts and alerts. While it is connected this admin counts as online
/// for live chat, exactly like an open admin tab.
class LiveChatHub extends ChangeNotifier {
  LiveChatHub(this.api);

  final ApiClient api;

  String status = 'connecting'; // connecting | live | reconnecting | denied | off
  Map<String, Json> visitors = {};
  int clockOffset = 0; // server time minus phone time
  int unreadAi = 0;
  int unreadLive = 0;
  String agentId = '';
  AlertPrefs prefs = AlertPrefs();

  /// Whether this app is in front (alerts for the open chat are skipped then).
  bool inFront = true;

  /// Firebase alerts work on this phone: in the background they are the ones
  /// shown, so the app does not show its own as well.
  bool Function() pushAvailable = () => false;
  String activeConversationId = '';

  final _events = StreamController<HubEvent>.broadcast();
  Stream<HubEvent> get events => _events.stream;

  /// In-app messages (the web's toasts), e.g. "Chat taken over".
  final _toasts = StreamController<String>.broadcast();
  Stream<String> get toasts => _toasts.stream;

  io.Socket? _socket;
  Timer? _unreadTimer;
  Timer? _recoveryTimer;
  int _recoveryAttempts = 0;
  int _connectedAt = 0;
  bool _forbiddenRetried = false;
  final _seenMessageIds = <String>[];

  /// Spoken alerts, always on as on the web (see voice.dart).
  final speaker = PhoneSpeaker();
  late final VoiceGate _voice = VoiceGate(speak: speaker.speak);
  final _visitorGate = VisitorGate();

  /// kind: visitor, form, ai or queue. A voice problem never affects the chat alerts.
  void _announce(String kind, String key) {
    // In the background the server's voice alerts speak instead, so a phrase is never heard twice.
    if (!inFront && pushAvailable()) return;
    try {
      _voice.request(kind, key);
    } catch (_) {}
  }

  static const _recoveryDelays = [0, 5000, 15000, 60000];
  static const _stableMs = 60000;
  static const _events_ = [
    'chat:new', 'queue:new', 'contact:submitted', 'chat:message', 'chat:updated', 'chat:typing',
    'chat:taken', 'chat:reopened', 'ai:unavailable', 'abuse:alert',
  ];

  int get serverNow => DateTime.now().millisecondsSinceEpoch + clockOffset;
  bool get running => _socket != null;

  void _set(VoidCallback change) {
    change();
    notifyListeners();
  }

  void start(String userId) {
    agentId = userId;
    if (_socket != null) return;
    status = 'connecting';
    final socket = io.io(
      '${AppConfig.apiBase}/livechat-admin',
      io.OptionBuilder()
          .setPath('/socket.io/')
          .setTransports(['websocket', 'polling'])
          .enableForceNew()
          .disableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(1000)
          .setReconnectionDelayMax(15000)
          // A function, so every (re)connect sends the current token.
          .setAuthFn((cb) => cb({'token': api.accessToken}))
          .build(),
    );
    _socket = socket;

    socket.onConnect((_) {
      _connectedAt = DateTime.now().millisecondsSinceEpoch;
      _forbiddenRetried = false;
      _set(() => status = 'live');
      refreshUnread();
    });
    socket.onDisconnect((reason) {
      if (_socket != socket) return;
      _visitorGate.unprime(); // arrivals while the connection was down are not announced
      if ('$reason' != 'io server disconnect') {
        _set(() => status = 'reconnecting');
        return;
      }
      // The server drops the socket when its token expires (about every 15
      // minutes): get a fresh token and connect again.
      if (DateTime.now().millisecondsSinceEpoch - _connectedAt >= _stableMs) _recoveryAttempts = 0;
      _recover(socket);
    });
    socket.onConnectError((err) {
      if (_socket != socket) return;
      final message = err is Map ? '${err['message'] ?? ''}' : '$err';
      if (message.contains('Invalid namespace')) {
        _set(() => status = 'off');
        _drop();
      } else if (message.contains('forbidden')) {
        // After a long sleep the token is too old: refresh once before giving up.
        if (!_forbiddenRetried) {
          _forbiddenRetried = true;
          _recover(socket);
          return;
        }
        _set(() => status = 'denied');
        _drop();
      } else {
        _set(() => status = 'reconnecting');
        if (_connectedAt > 0 && !socket.active) _recover(socket);
      }
    });
    socket.on('visitors:snapshot', (data) {
      final p = asJson(data);
      final serverTime = p['serverTime'];
      _set(() {
        visitors = {for (final v in asJsonList(p['visitors'])) str(v['visitorId']): v};
        if (serverTime is num) clockOffset = serverTime.toInt() - DateTime.now().millisecondsSinceEpoch;
      });
      _visitorGate.prime(visitors.keys); // visitors already on the site are not announced
    });
    socket.on('visitors:delta', (data) {
      final d = asJson(data);
      final next = Map<String, Json>.from(visitors);
      if (d['type'] == 'remove') {
        next.remove(str(d['visitorId']));
      } else if (d['visitor'] is Map) {
        final v = asJson(d['visitor']);
        final vid = str(v['visitorId']);
        if (_visitorGate.shouldPlay(vid, known: visitors.containsKey(vid))) _announce('visitor', vid);
        next[vid] = v;
      }
      _set(() => visitors = next);
    });
    for (final name in _events_) {
      socket.on(name, (data) => _onChatEvent(name, asJson(data)));
    }
    socket.connect();
    notifyListeners();
  }

  /// Like closing the admin tab: the server sees this agent go offline.
  void stop() {
    _unreadTimer?.cancel();
    _recoveryTimer?.cancel();
    _recoveryTimer = null;
    _recoveryAttempts = 0;
    _connectedAt = 0;
    _drop();
    _visitorGate.unprime();
    visitors = {};
    status = 'connecting';
    notifyListeners();
  }

  void _drop() {
    final s = _socket;
    _socket = null;
    s?.dispose();
  }

  void _recover(io.Socket target) {
    if (_recoveryTimer != null) return;
    final delay = _recoveryDelays[_recoveryAttempts.clamp(0, _recoveryDelays.length - 1)];
    _recoveryAttempts += 1;
    _set(() => status = 'reconnecting');
    _recoveryTimer = Timer(Duration(milliseconds: delay), () async {
      _recoveryTimer = null;
      if (_socket != target) return;
      final result = await api.refresh();
      if (_socket != target) return;
      if (result == RefreshResult.denied) {
        _set(() => status = 'denied');
        return;
      }
      if (result == RefreshResult.offline) {
        _recover(target);
        return;
      }
      if (!target.connected) target.connect();
    });
  }

  void emit(String event, Object payload) => _socket?.emit(event, payload);

  /// After the app comes back to the front: reconnect now if the socket is down.
  void wake() {
    final s = _socket;
    if (s != null && !s.connected && _recoveryTimer == null) _recover(s);
  }

  Future<void> refreshUnread() async {
    try {
      final res = await api.dio.get('${AppConfig.lc}/unread');
      final d = asJson(res.data);
      if (d['ok'] == true) {
        _set(() {
          unreadAi = (d['ai'] as num?)?.toInt() ?? 0;
          unreadLive = (d['live'] as num?)?.toInt() ?? 0;
        });
      }
    } catch (_) {
      // badges are a convenience
    }
  }

  void _scheduleUnread() {
    _unreadTimer?.cancel();
    _unreadTimer = Timer(const Duration(milliseconds: 400), refreshUnread);
  }

  bool _firstSighting(String id) {
    if (id.isEmpty) return true;
    if (_seenMessageIds.contains(id)) return false;
    _seenMessageIds.add(id);
    if (_seenMessageIds.length > 300) _seenMessageIds.removeRange(0, 100);
    return true;
  }

  bool _isOpen(String conversationId) => inFront && conversationId == activeConversationId;

  void _onChatEvent(String name, Json p) {
    _events.add(HubEvent(name, p));
    // In the background the server's Firebase alerts cover these three kinds.
    final serverAlerts = !inFront && pushAvailable();
    final id = str(p['conversationId']);
    final everLive = p['everLive'] == true;
    final who = str(p['name']).isEmpty ? 'A patient' : str(p['name']);
    switch (name) {
      case 'chat:new':
        if (p['mode'] == 'ai') _announce('ai', id); // a chat an admin started has no voice
        _scheduleUnread();
        // Only a chat a patient started: one an admin started is not news.
        if (p['mode'] == 'ai' && prefs.newChat && !_isOpen(id) && !serverAlerts) {
          Alerts.show(title: 'New chat', body: '$who started a chat', conversationId: id, everLive: everLive);
        }
      case 'queue:new':
        _scheduleUnread();
        _announce('queue', id);
        if (prefs.queue && !serverAlerts) {
          Alerts.show(title: 'Waiting for an agent', body: '$who asked for a live agent', conversationId: id, everLive: true);
        }
      case 'chat:message':
        final m = asJson(p['message']);
        if (m['sender'] != 'patient' || m['internal'] == true) break;
        _scheduleUnread();
        final assignee = str(p['assigneeId']);
        if (assignee.isNotEmpty && assignee != agentId) break; // another agent's chat
        if (!_firstSighting(str(m['id']))) break;
        if (_isOpen(id)) break;
        final wanted = everLive || assignee.isNotEmpty ? prefs.messages : prefs.aiMessages;
        if (wanted && !serverAlerts) {
          Alerts.show(title: 'New message', body: '$who sent a message', conversationId: id, everLive: everLive);
        }
      case 'contact:submitted':
        _announce('form', str(p['visitorId']));
      case 'chat:taken':
        _scheduleUnread();
        _toasts.add('${str(p['by'])} took over one of your chats');
      case 'ai:unavailable':
        const problems = {'quota': 'The AI credits are used up.', 'spend_cap': 'The daily AI spend cap was reached.'};
        final text = problems[p['kind']] ?? 'The AI assistant is having problems.';
        _toasts.add('AI assistant unavailable. $text Patients are being sent to live agents.');
        Alerts.show(title: 'AI assistant unavailable', body: 'Patients are being sent to live agents.');
      case 'abuse:alert':
        final ip = str(p['ip']);
        _toasts.add(p['reason'] == 'daily_limit'
            ? 'Possible abuse: IP $ip reached the daily chat limit'
            : 'Possible abuse: ${p['count']} chats from ${ip.isEmpty ? 'one visitor' : 'IP $ip'} in the last hour');
        Alerts.show(title: 'Possible abuse', body: 'Unusually many chats from one visitor.');
      case 'chat:updated':
      case 'chat:reopened':
        _scheduleUnread();
    }
  }

  @override
  void dispose() {
    stop();
    _voice.dispose();
    _events.close();
    _toasts.close();
    super.dispose();
  }
}
