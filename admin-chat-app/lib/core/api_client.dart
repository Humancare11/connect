import 'dart:async';

import 'package:dio/dio.dart';

import 'config.dart';

enum RefreshResult { ok, denied, offline }

/// HTTP client for the admin API. Same rules as the web admin (frontend/src/api.js):
/// every request carries `X-Auth-Role: admin` and the access token as a Bearer
/// header; a 401 gets one refresh (POST /api/auth/refresh with the refresh
/// token) and the request is tried again. A refused refresh means the session
/// is over.
class ApiClient {
  ApiClient()
    : dio = Dio(
        BaseOptions(
          baseUrl: AppConfig.apiBase,
          connectTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(seconds: 40),
          sendTimeout: const Duration(seconds: 90),
          headers: {'Accept': 'application/json'},
        ),
      ) {
    dio.interceptors.add(
      InterceptorsWrapper(onRequest: _onRequest, onError: _onError),
    );
  }

  final Dio dio;
  String accessToken = '';
  String refreshToken = '';

  /// Called with new tokens after a refresh, so they can be stored.
  void Function(String access, String refresh)? onTokens;

  /// Called when the server refuses the refresh token (session over).
  void Function()? onSessionEnded;

  Future<RefreshResult>? _refreshing;

  static final _authUrl = RegExp(r'/api/auth/(refresh|admin-login|admin-logout)');

  void _onRequest(RequestOptions o, RequestInterceptorHandler h) {
    o.headers['X-Auth-Role'] = 'admin';
    final token = o.path.contains('/api/auth/refresh') ? refreshToken : accessToken;
    if (token.isNotEmpty && o.extra['noAuth'] != true) {
      o.headers['Authorization'] = 'Bearer $token';
    }
    h.next(o);
  }

  Future<void> _onError(DioException e, ErrorInterceptorHandler h) async {
    final o = e.requestOptions;
    final retry = e.response?.statusCode == 401 &&
        !_authUrl.hasMatch(o.path) &&
        o.extra['retried'] != true &&
        o.extra['noAuth'] != true &&
        refreshToken.isNotEmpty;
    if (!retry) return h.next(e);
    final result = await refresh();
    if (result != RefreshResult.ok) return h.next(e);
    try {
      o.extra['retried'] = true;
      if (o.data is FormData) o.data = (o.data as FormData).clone();
      return h.resolve(await dio.fetch(o));
    } on DioException catch (again) {
      return h.next(again);
    }
  }

  /// One refresh at a time; every caller waits for the same answer.
  Future<RefreshResult> refresh() {
    return _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);
  }

  Future<RefreshResult> _doRefresh() async {
    if (refreshToken.isEmpty) return RefreshResult.denied;
    try {
      final res = await dio.post('/api/auth/refresh');
      final data = res.data;
      final access = data is Map ? data['accessToken'] : null;
      final next = data is Map ? data['refreshToken'] : null;
      if (access is! String || access.isEmpty) return RefreshResult.offline;
      accessToken = access;
      if (next is String && next.isNotEmpty) refreshToken = next;
      onTokens?.call(accessToken, refreshToken);
      return RefreshResult.ok;
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      if (status == 401 || status == 403) {
        onSessionEnded?.call();
        return RefreshResult.denied;
      }
      return RefreshResult.offline;
    }
  }
}

/// The JSON body of a failed request, or an empty map.
Map<String, dynamic> errorData(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map) return Map<String, dynamic>.from(data);
  }
  return const {};
}

int? errorStatus(Object error) =>
    error is DioException ? error.response?.statusCode : null;

bool isOffline(Object error) => error is DioException && error.response == null;
