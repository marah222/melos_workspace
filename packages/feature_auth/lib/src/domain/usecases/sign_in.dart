import 'package:core/core.dart';
import 'package:feature_auth/src/domain/entities/session.dart';
import 'package:feature_auth/src/domain/repositories/auth_repository.dart';

/// Validates user credentials and delegates sign-in to [AuthRepository].
class SignIn {
  /// Creates a [SignIn] use case.
  const SignIn(this._repository);

  final AuthRepository _repository;

  /// Executes validation (FR-AUTH-02) followed by sign-in.
  Future<Result<Session>> call(String username, String password) async {
    final trimmed = username.trim();
    if (trimmed.isEmpty) {
      return const Err(ValidationFailure('Username cannot be empty.'));
    }
    if (password.length < 6) {
      return const Err(
        ValidationFailure('Password must be at least 6 characters.'),
      );
    }
    return _repository.signIn(trimmed, password);
  }
}
