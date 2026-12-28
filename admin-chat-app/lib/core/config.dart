// Where the app talks to: production by default. A build for another server
// passes --dart-define=API_BASE=https://uat.humancareconnect.co
class AppConfig {
  static const apiBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'https://humancareconnect.co',
  );

  /// Admin live chat REST routes (backend/routes/adminLiveChat.js).
  static const lc = '/api/admin/livechat';

  /// Same default as the web (frontend/src/features/livechat/aiName.js).
  static const defaultAiName = 'Connect AI';
}
