import 'dart:async';
import 'dart:convert';

import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Which alerts this phone wants. The same switches are sent to the server
/// for the alerts that arrive while the app is closed.
class AlertPrefs {
  AlertPrefs({this.newChat = true, this.queue = true, this.messages = true, this.aiMessages = false});

  bool newChat; // a patient started a chat with the AI
  bool queue; // a patient is waiting for a live agent
  bool messages; // a patient wrote in a chat with an agent (or in the Queue)
  bool aiMessages; // a patient wrote in a chat that is only with the AI

  Map<String, bool> toJson() =>
      {'newChat': newChat, 'queue': queue, 'messages': messages, 'aiMessages': aiMessages};

  static Future<AlertPrefs> load() async {
    final p = await SharedPreferences.getInstance();
    return AlertPrefs(
      newChat: p.getBool('alert.newChat') ?? true,
      queue: p.getBool('alert.queue') ?? true,
      messages: p.getBool('alert.messages') ?? true,
      aiMessages: p.getBool('alert.aiMessages') ?? false,
    );
  }

  Future<void> save() async {
    final p = await SharedPreferences.getInstance();
    for (final e in toJson().entries) {
      await p.setBool('alert.${e.key}', e.value);
    }
  }
}

/// Phone notifications shown by the app itself while it is open, and taps on
/// any live chat notification (also the ones the server sends).
class Alerts {
  Alerts._();

  static final plugin = FlutterLocalNotificationsPlugin();
  static const channel = AndroidNotificationChannel(
    'livechat_alerts',
    'Live chat alerts',
    description: 'New chats, patients waiting for an agent and new messages',
    importance: Importance.high,
  );

  /// A tapped alert: {conversationId, everLive}.
  static final opens = StreamController<Map<String, String>>.broadcast();
  static Map<String, String>? pendingOpen;

  static AndroidFlutterLocalNotificationsPlugin? get _android =>
      plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();

  static Future<void> init() async {
    try {
      await plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        ),
        onDidReceiveNotificationResponse: (r) => _openPayload(r.payload),
      );
      await _android?.createNotificationChannel(channel);
      final launch = await plugin.getNotificationAppLaunchDetails();
      if (launch?.didNotificationLaunchApp == true) {
        _openPayload(launch?.notificationResponse?.payload);
      }
    } catch (_) {
      // Alerts are a convenience: the chat works without them.
    }
  }

  static Future<bool> requestPermission() async {
    try {
      return await _android?.requestNotificationsPermission() ?? true;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> enabled() async {
    try {
      return await _android?.areNotificationsEnabled() ?? true;
    } catch (_) {
      return true;
    }
  }

  static void open(Map<String, dynamic> data) {
    final id = '${data['conversationId'] ?? ''}';
    if (id.isEmpty) return;
    final target = {'conversationId': id, 'everLive': '${data['everLive'] ?? ''}'};
    pendingOpen = target;
    opens.add(target);
  }

  static void _openPayload(String? payload) {
    if (payload == null || payload.isEmpty) return;
    try {
      open(Map<String, dynamic>.from(jsonDecode(payload) as Map));
    } catch (_) {}
  }

  /// One notification per chat: a newer one replaces the older one. Firebase
  /// posts the server's alerts with id 0 and the tag `lc-<conversationId>`, so
  /// these use the same id and tag and the two never show twice. Never the
  /// message text.
  static Future<void> show({
    required String title,
    required String body,
    String conversationId = '',
    bool everLive = false,
    bool quiet = false,
  }) async {
    final key = conversationId.isEmpty ? title : conversationId;
    try {
      await plugin.show(
        id: 0,
        title: title,
        body: body,
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(
            channel.id,
            channel.name,
            channelDescription: channel.description,
            importance: Importance.high,
            priority: Priority.high,
            tag: 'lc-$key',
            onlyAlertOnce: quiet,
            category: AndroidNotificationCategory.message,
          ),
        ),
        payload: conversationId.isEmpty
            ? null
            : jsonEncode({'conversationId': conversationId, 'everLive': everLive ? 'true' : 'false'}),
      );
    } catch (_) {}
  }

  static Future<void> clearFor(String conversationId) async {
    try {
      await plugin.cancel(id: 0, tag: 'lc-$conversationId');
    } catch (_) {}
  }
}
