import 'package:core/core.dart';
import 'package:equatable/equatable.dart';
import 'package:feature_auth/src/domain/entities/session.dart';

/// Base sealed class representing authentication state.
sealed class AuthState extends Equatable {
  const AuthState();

  @override
  List<Object?> get props => const [];
}

/// Initial startup state while session restoration runs.
final class AuthInitial extends AuthState {
  /// Creates an [AuthInitial] state.
  const AuthInitial();
}

/// Transient loading state while sign-in is in flight.
final class AuthLoading extends AuthState {
  /// Creates an [AuthLoading] state.
  const AuthLoading();
}

/// Signed-in state carrying the active [session].
final class Authenticated extends AuthState {
  /// Creates an [Authenticated] state.
  const Authenticated(this.session);

  /// Active user session.
  final Session session;

  @override
  List<Object?> get props => [session];
}

/// Signed-out state restricting access to the login route.
final class Unauthenticated extends AuthState {
  /// Creates an [Unauthenticated] state.
  const Unauthenticated();
}

/// Error state carrying a typed [Failure] while keeping user on login.
final class AuthFailureState extends AuthState {
  /// Creates an [AuthFailureState].
  const AuthFailureState(this.failure);

  /// Domain failure shown inline or via snackbar.
  final Failure failure;

  @override
  List<Object?> get props => [failure];
}
