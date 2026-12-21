import 'package:dio/dio.dart';
import 'package:feature_auth/src/data/datasources/auth_remote_data_source.dart';
import 'package:feature_auth/src/data/dto/login_response_dto.dart';

/// In-memory auth remote used in the dev flavor with simulated latency.
class AuthFakeDataSource implements AuthRemoteDataSource {
  /// Creates an [AuthFakeDataSource].
  const AuthFakeDataSource({this.latency = const Duration(milliseconds: 350)});

  /// Artificial response delay to mirror real network UX.
  final Duration latency;

  @override
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  }) async {
    await Future<void>.delayed(latency);
    if (username == 'wrong') {
      final options = RequestOptions(path: '/auth/login');
      throw DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 400),
      );
    }
    return LoginResponseDto(token: 'dev-demo-token-123', username: username);
  }
}
