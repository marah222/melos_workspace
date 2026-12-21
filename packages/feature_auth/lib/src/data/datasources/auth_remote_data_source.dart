import 'package:dio/dio.dart';
import 'package:feature_auth/src/data/dto/login_response_dto.dart';

/// Remote contract for authentication requests.
abstract interface class AuthRemoteDataSource {
  /// Sends credentials to the auth endpoint and returns a [LoginResponseDto].
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  });
}

/// Dio-backed implementation targeting POST /auth/login.
class AuthDioRemoteDataSource implements AuthRemoteDataSource {
  /// Creates an [AuthDioRemoteDataSource].
  const AuthDioRemoteDataSource(this._dio);

  final Dio _dio;

  @override
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/auth/login',
      data: {'username': username, 'password': password},
    );
    final data = response.data;
    if (data == null) {
      throw const FormatException('Empty login response.');
    }
    return LoginResponseDto.fromJson(data);
  }
}
