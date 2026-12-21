import 'package:feature_auth/src/domain/entities/session.dart';
import 'package:feature_auth/src/domain/repositories/auth_repository.dart';

/// Restores a previously authenticated session from secure storage.
class RestoreSession {
  /// Creates a [RestoreSession] use case.
  const RestoreSession(this._repository);

  final AuthRepository _repository;

  /// Returns the saved [Session] or null if signed out.
  Future<Session?> call() => _repository.restoreSession();
}
