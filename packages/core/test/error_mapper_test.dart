import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final options = RequestOptions(path: '/auth/login');

  group('FR-AUTH-05 / FR-CAT-05 mapDioException', () {
    test('maps connection error to NetworkFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.connectionError,
      );
      expect(mapDioException(ex), isA<NetworkFailure>());
    });

    test('maps HTTP 400 on login to InvalidCredentialsFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 400),
      );
      expect(
        mapDioException(ex, isLoginRequest: true),
        isA<InvalidCredentialsFailure>(),
      );
    });

    test('maps HTTP 401 to UnauthorizedFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 401),
      );
      expect(mapDioException(ex), isA<UnauthorizedFailure>());
    });

    test('maps HTTP 500 to ServerFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 500),
      );
      expect(mapDioException(ex), isA<ServerFailure>());
    });
  });
}
