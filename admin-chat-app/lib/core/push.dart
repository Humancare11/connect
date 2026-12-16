import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import '../livechat/voice.dart';
import 'alerts.dart';
import 'api_client.dart';
import 'config.dart';

/// A voice alert from the server (data-only message): show the notification
/// when it is one for this phone, and speak the phrase, as the web does.
Future<void> handleVoiceMessage(Map<String, dynamic> data) async {
  final kind = '${data['voice'] ?? ''}';
  final phrase = voicePhrases[kind];
  if (phrase == null) return;
  if (data['notify'] == '1') {
    await Alerts.show(
      title: '${data['title'] ?? 'Live chat'}',
      body: '${data['body'] ?? ''}',
      conversationId: '${data['conversationId'] ?? ''}',
      everLive: data['everLive'] == 'true',
    );
  }
  final speaker = PhoneSpeaker();
  await speaker.init();
  await speaker.speakAndWait(phrase);
}

/// Runs when a voice alert arrives while the app is in the background or
/// closed (Android starts it for the message).
@pragma('vm:entry-point')
Future<void> livechatBackgroundMessage(RemoteMessage message) async {
  if (message.data['voice'] == null) return; // chat alerts are shown by the system
  await Alerts.init();
  await handleVoiceMessage(message.data);
}

/// Alerts while the app is closed: Firebase Cloud Messaging. The server sends
/// them to every phone registered here (POST /api/admin/livechat/devices).
/// Without android/app/google-services.json in the build, Firebase is not set
/// up and this does nothing: the app still chats, it just cannot be woken.
class PushService {
  PushService(this.api);

  final ApiClient api;
  bool available = false;

  /// This phone is registered with the server for alerts.
  bool registered = false;
  String? _token;
  StreamSubscription<String>? _tokenSub;

  /// Ignore server alerts while the app's own connection is live (it shows its own).
  bool Function() appConnected = () => false;

  Future<void> init() async {
    try {
      await Firebase.initializeApp();
      available = true;
    } catch (_) {
      available = false;
      return;
    }
    FirebaseMessaging.onBackgroundMessage(livechatBackgroundMessage);
    FirebaseMessaging.onMessage.listen((m) {
      if (appConnected()) return; // the app's own connection already alerted and spoke
      if (m.data['voice'] != null) {
        handleVoiceMessage(m.data);
        return;
      }
      final n = m.notification;
      if (n == null) return;
      Alerts.show(
        title: n.title ?? 'Live chat',
        body: n.body ?? '',
        conversationId: '${m.data['conversationId'] ?? ''}',
        everLive: m.data['everLive'] == 'true',
      );
    });
    FirebaseMessaging.onMessageOpenedApp.listen((m) => Alerts.open(m.data));
    try {
      final initial = await FirebaseMessaging.instance.getInitialMessage();
      if (initial != null) Alerts.open(initial.data);
    } catch (_) {}
  }

  /// Registers this phone for the signed-in admin. Returns false when alerts
  /// while closed are not possible (no Firebase, or no token).
  Future<bool> register(AlertPrefs prefs) async {
    await Alerts.requestPermission();
    if (!available) return false;
    try {
      final messaging = FirebaseMessaging.instance;
      await messaging.requestPermission();
      // The server sends to FCM registration tokens (the same as the patient
      // app), so this uses getToken, not the newer installation-ID register().
      // ignore: deprecated_member_use
      _token = await messaging.getToken();
      if (_token == null) return false;
      await _send(prefs);
      registered = true;
      // ignore: deprecated_member_use
      _tokenSub ??= messaging.onTokenRefresh.listen((t) async {
        _token = t;
        try {
          await _send(await AlertPrefs.load());
        } catch (_) {}
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> _send(AlertPrefs prefs, {bool voiceOnly = false}) => api.dio.post(
    '${AppConfig.lc}/devices',
    data: {'token': _token, 'platform': 'android', 'prefs': prefs.toJson(), 'voiceOnly': voiceOnly},
  );

  /// On sign-out: this phone stops getting chat alerts and names, but keeps
  /// the spoken alerts ("New visitor", "Patient wants a live agent"...), which
  /// are always on, like the web.
  Future<void> keepVoiceOnly() async {
    await _tokenSub?.cancel();
    _tokenSub = null;
    if (!available || _token == null) return;
    try {
      await _send(await AlertPrefs.load(), voiceOnly: true);
    } catch (_) {}
  }
}
