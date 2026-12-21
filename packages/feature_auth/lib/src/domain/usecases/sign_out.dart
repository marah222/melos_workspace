import 'package:feature_auth/src/domain/repositories/auth_repository.dart';

/// Signs the current user out and clears persisted session tokens.
class SignOut {
  /// Creates a [SignOut] use case.
  const SignOut(this._repository);

  final AuthRepository _repository;

  /// Executes sign out.
  Future<void> call() => _repository.signOut();
}
