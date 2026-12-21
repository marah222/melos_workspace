import 'package:equatable/equatable.dart';

/// Base sealed class for events handled by [AuthBloc].
sealed class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => const [];
}

/// Dispatched on startup to restore any persisted session.
final class AuthStarted extends AuthEvent {
  /// Creates an [AuthStarted] event.
  const AuthStarted();
}

/// Dispatched when the user submits the login form.
final class AuthSignInSubmitted extends AuthEvent {
  /// Creates an [AuthSignInSubmitted] event.
  const AuthSignInSubmitted({
    required this.username,
    required this.password,
  });

  /// Entered username.
  final String username;

  /// Entered password.
  final String password;

  @override
  List<Object?> get props => [username, password];
}

/// Dispatched when the user signs out or an HTTP 401 occurs.
final class AuthSignOutRequested extends AuthEvent {
  /// Creates an [AuthSignOutRequested] event.
  const AuthSignOutRequested();
}
