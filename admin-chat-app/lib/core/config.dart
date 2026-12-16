// Where the app talks to. The test APK points at UAT; a build for another
// server passes --dart-define=API_BASE=https://example.com
class AppConfig {
  static const apiBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'https://uat.humancareconnect.co',
  );

  /// Admin live chat REST routes (backend/routes/adminLiveChat.js).
  static const lc = '/api/admin/livechat';

  /// Same default as the web (frontend/src/features/livechat/aiName.js).
  static const defaultAiName = 'Connect AI';
}
