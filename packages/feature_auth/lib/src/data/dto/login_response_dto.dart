/// Network DTO representing a login response payload.
/// Note: Verify DummyJSON /auth/login docs on day 1 (accessToken vs token).
class LoginResponseDto {
  /// Creates a [LoginResponseDto].
  const LoginResponseDto({
    required this.token,
    required this.username,
  });

  /// Parses JSON safely, accepting either accessToken or token.
  factory LoginResponseDto.fromJson(Map<String, dynamic> json) {
    final token = (json['accessToken'] ?? json['token']) as String?;
    final username = json['username'] as String?;
    if (token == null || token.isEmpty || username == null) {
      throw const FormatException('Malformed login response payload.');
    }
    return LoginResponseDto(token: token, username: username);
  }

  /// Returned access token.
  final String token;

  /// Authenticated username.
  final String username;
}
