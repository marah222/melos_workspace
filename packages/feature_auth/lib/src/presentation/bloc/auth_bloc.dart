import 'package:core/core.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:feature_auth/src/domain/usecases/restore_session.dart';
import 'package:feature_auth/src/domain/usecases/sign_in.dart';
import 'package:feature_auth/src/domain/usecases/sign_out.dart';
import 'package:feature_auth/src/presentation/bloc/auth_event.dart';
import 'package:feature_auth/src/presentation/bloc/auth_state.dart';

/// App-wide BLoC driving login, session restoration, sign-out, and route guards.
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  /// Creates an [AuthBloc].
  AuthBloc({
    required SignIn signIn,
    required RestoreSession restoreSession,
    required SignOut signOut,
    required Future<void> Function() onSignedOut,
  })  : _signIn = signIn,
        _restoreSession = restoreSession,
        _signOut = signOut,
        _onSignedOut = onSignedOut,
        super(const AuthInitial()) {
    on<AuthStarted>(_onStarted);
    on<AuthSignInSubmitted>(_onSignInSubmitted);
    on<AuthSignOutRequested>(_onSignOutRequested);
  }

  final SignIn _signIn;
  final RestoreSession _restoreSession;
  final SignOut _signOut;

  /// Callback supplied by app shell to clear feature_catalog cache without cross-importing.
  final Future<void> Function() _onSignedOut;

  Future<void> _onStarted(AuthStarted event, Emitter<AuthState> emit) async {
    final session = await _restoreSession();
    if (session != null) {
      emit(Authenticated(session));
    } else {
      emit(const Unauthenticated());
    }
  }

  Future<void> _onSignInSubmitted(
    AuthSignInSubmitted event,
    Emitter<AuthState> emit,
  ) async {
    emit(const AuthLoading());
    final result = await _signIn(event.username, event.password);
    switch (result) {
      case Ok(:final value):
        emit(Authenticated(value));
      case Err(:final failure):
        emit(AuthFailureState(failure));
    }
  }

  Future<void> _onSignOutRequested(
    AuthSignOutRequested event,
    Emitter<AuthState> emit,
  ) async {
    await _signOut();
    await _onSignedOut();
    emit(const Unauthenticated());
  }
}
