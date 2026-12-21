/// Base class for all predictable domain and infrastructure failures.
sealed class Failure {
  /// Creates a [Failure] with a human-readable [message].
  const Failure(this.message);

  /// User-safe explanation of the failure cause.
  final String message;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other.runtimeType == runtimeType &&
          other is Failure &&
          other.message == message;

  @override
  int get hashCode => Object.hash(runtimeType, message);
}

/// Raised when there is no connectivity or a request times out.
final class NetworkFailure extends Failure {
  /// Creates a [NetworkFailure].
  const NetworkFailure([super.message = 'No internet connection.']);
}

/// Raised on 5xx responses, malformed JSON, or unexpected server errors.
final class ServerFailure extends Failure {
  /// Creates a [ServerFailure].
  const ServerFailure([super.message = 'Server error. Please try again.']);
}

/// Raised when login credentials are rejected (HTTP 400).
final class InvalidCredentialsFailure extends Failure {
  /// Creates an [InvalidCredentialsFailure].
  const InvalidCredentialsFailure([
    super.message = 'Invalid username or password.',
  ]);
}

/// Raised when client-side validation rejects user input before a network call.
final class ValidationFailure extends Failure {
  /// Creates a [ValidationFailure].
  const ValidationFailure(super.message);
}

/// Raised when local cache read or write operations fail.
final class CacheFailure extends Failure {
  /// Creates a [CacheFailure].
  const CacheFailure([super.message = 'Unable to access local cache.']);
}

/// Raised when the server returns HTTP 401 Unauthorized.
final class UnauthorizedFailure extends Failure {
  /// Creates an [UnauthorizedFailure].
  const UnauthorizedFailure([super.message = 'Session expired. Sign in again.']);
}
