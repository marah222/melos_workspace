import 'package:core/src/storage/session_reader.dart';
import 'package:dio/dio.dart';

/// Attaches the stored bearer token and invokes [onUnauthorized] on 401.
class AuthInterceptor extends Interceptor {
  /// Creates an [AuthInterceptor].
  AuthInterceptor({
    required this.sessionReader,
    required this.onUnauthorized,
  });

  /// Reads the latest token without coupling core to feature_auth.
  final SessionReader sessionReader;

  /// Callback invoked when the server responds with HTTP 401.
  final void Function() onUnauthorized;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await sessionReader.readToken();
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (err.response?.statusCode == 401) {
      onUnauthorized();
    }
    handler.next(err);
  }
}
