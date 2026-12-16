import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'api_client.dart';

enum AuthState { loading, signedOut, signedIn }

/// Admin sign-in, the same login as the web admin panel (POST /api/auth/admin-login).
/// Tokens are kept in the phone's secure storage (Android Keystore), never the password.
class AuthService extends ChangeNotifier {
  AuthService(this.api) {
    api.onTokens = (access, refresh) => _saveTokens();
    api.onSessionEnded = _sessionEnded;
  }

  final ApiClient api;
  static const _store = FlutterSecureStorage();

  AuthState state = AuthState.loading;
  Map<String, dynamic>? user;
  String lastEmail = '';

  /// Shown on the sign-in screen, e.g. after the session ended.
  String notice = '';

  /// Runs before tokens are dropped on sign-out (stop the socket, remove this phone's alerts).
  Future<void> Function()? beforeSignOut;

  String get userId => '${user?['_id'] ?? user?['id'] ?? ''}';
  String get name => '${user?['name'] ?? ''}';
  String get email => '${user?['email'] ?? ''}';
  String get role => '${user?['role'] ?? ''}';
  bool get superadmin => role == 'superadmin';

  Future<void> init() async {
    try {
      lastEmail = await _store.read(key: 'lastEmail') ?? '';
      final refresh = await _store.read(key: 'refreshToken');
      final userJson = await _store.read(key: 'user');
      if (refresh == null || refresh.isEmpty || userJson == null) {
        state = AuthState.signedOut;
        notifyListeners();
        return;
      }
      api.refreshToken = refresh;
      api.accessToken = await _store.read(key: 'accessToken') ?? '';
      user = Map<String, dynamic>.from(jsonDecode(userJson) as Map);
    } catch (_) {
      await _clear();
      state = AuthState.signedOut;
      notifyListeners();
      return;
    }
    // A stored session may have ended while the app was closed (8 hours, or
    // 30 minutes without use: the same rules as the web). Offline: carry on,
    // the connection retries.
    final result = await api.refresh();
    if (result == RefreshResult.denied) {
      await _clear();
      state = AuthState.signedOut;
      notice = 'Your session ended. Please sign in again.';
    } else {
      state = AuthState.signedIn;
    }
    notifyListeners();
  }

  /// Returns an error to show, or null when signed in.
  Future<String?> login(String email, String password) async {
    try {
      final res = await api.dio.post(
        '/api/auth/admin-login',
        data: {'email': email.trim(), 'password': password},
        options: Options(extra: {'noAuth': true}),
      );
      final data = res.data;
      if (data is! Map || data['accessToken'] is! String || data['user'] is! Map) {
        return 'Could not sign in. Please try again.';
      }
      api.accessToken = data['accessToken'] as String;
      api.refreshToken = '${data['refreshToken'] ?? ''}';
      user = Map<String, dynamic>.from(data['user'] as Map);
      lastEmail = email.trim().toLowerCase();
      await _store.write(key: 'lastEmail', value: lastEmail);
      await _store.write(key: 'user', value: jsonEncode(user));
      await _saveTokens();
      notice = '';
      state = AuthState.signedIn;
      notifyListeners();
      return null;
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      final msg = errorData(e)['msg'];
      if (status == 429) return 'Too many sign-in attempts. Wait a few minutes and try again.';
      if (msg is String && msg.isNotEmpty) return msg;
      if (e.response == null) return 'Could not reach the server. Check your internet and try again.';
      return 'Could not sign in. Please try again.';
    }
  }

  Future<void> signOut() async {
    try {
      await beforeSignOut?.call();
    } catch (_) {}
    try {
      await api.dio.post('/api/auth/admin-logout');
    } catch (_) {}
    await _clear();
    notice = '';
    state = AuthState.signedOut;
    notifyListeners();
  }

  void _sessionEnded() {
    if (state != AuthState.signedIn) return;
    _clear();
    notice = 'Your session ended. Please sign in again.';
    state = AuthState.signedOut;
    notifyListeners();
  }

  Future<void> _saveTokens() async {
    try {
      await _store.write(key: 'accessToken', value: api.accessToken);
      await _store.write(key: 'refreshToken', value: api.refreshToken);
    } catch (_) {}
  }

  Future<void> _clear() async {
    api.accessToken = '';
    api.refreshToken = '';
    user = null;
    try {
      await _store.delete(key: 'accessToken');
      await _store.delete(key: 'refreshToken');
      await _store.delete(key: 'user');
    } catch (_) {}
  }
}
