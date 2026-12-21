import 'package:core/src/failure.dart';

/// Represents either a successful value [Ok] or a typed domain [Err].
sealed class Result<T> {
  const Result();
}

/// Successful outcome wrapping [value].
final class Ok<T> extends Result<T> {
  /// Creates an [Ok] result carrying [value].
  const Ok(this.value);

  /// The successful payload returned by a repository or use case.
  final T value;
}

/// Failed outcome wrapping a sealed [Failure].
final class Err<T> extends Result<T> {
  /// Creates an [Err] result carrying [failure].
  const Err(this.failure);

  /// Typed domain failure describing what went wrong.
  final Failure failure;
}
