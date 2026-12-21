import 'package:core/core.dart';
import 'package:feature_auth/src/domain/entities/session.dart';

/// Contract abstracting remote sign-in and secure session persistence.
abstract interface class AuthRepository {
  /// Authenticates [username] and [password] and persists the returned session.
  Future<Result<Session>> signIn(String username, String password);

  /// Restores a stored session if present, or returns null.
  Future<Session?> restoreSession();

  /// Deletes the stored session token and emits false on [authChanges].
  Future<void> signOut();

  /// Emits authentication status updates for router refresh guards.
  Stream<bool> authChanges();
}
