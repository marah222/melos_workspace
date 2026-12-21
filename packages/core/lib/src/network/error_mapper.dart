import 'package:core/src/failure.dart';
import 'package:dio/dio.dart';

/// Maps a [DioException] to the corresponding domain [Failure].
Failure mapDioException(DioException error, {bool isLoginRequest = false}) {
  switch (error.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
    case DioExceptionType.connectionError:
      return const NetworkFailure();
    case DioExceptionType.badResponse:
      final status = error.response?.statusCode ?? 500;
      if (status == 400 && isLoginRequest) {
        return const InvalidCredentialsFailure();
      }
      if (status == 401) {
        return const UnauthorizedFailure();
      }
      return ServerFailure('Server responded with status $status.');
    case DioExceptionType.badCertificate:
    case DioExceptionType.cancel:
    case DioExceptionType.unknown:
      return const ServerFailure();
  }
}
