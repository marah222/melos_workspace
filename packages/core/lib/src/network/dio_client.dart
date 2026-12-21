import 'package:core/src/config/app_config.dart';
import 'package:core/src/network/auth_interceptor.dart';
import 'package:dio/dio.dart';

/// Builds a configured [Dio] instance driven exclusively by [AppConfig].
Dio createDioClient({
  required AppConfig config,
  required AuthInterceptor authInterceptor,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: config.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: const {'Content-Type': 'application/json'},
    ),
  );
  dio.interceptors.add(authInterceptor);
  if (config.enableLogging) {
    dio.interceptors.add(LogInterceptor(requestBody: false, responseBody: false));
  }
  return dio;
}
