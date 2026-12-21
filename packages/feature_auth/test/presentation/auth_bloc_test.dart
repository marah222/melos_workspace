import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:feature_auth/feature_auth.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockSignIn extends Mock implements SignIn {}
class _MockRestore extends Mock implements RestoreSession {}
class _MockSignOut extends Mock implements SignOut {}

void main() {
  late _MockSignIn signIn;
  late _MockRestore restore;
  late _MockSignOut signOut;
  late int clearedCount;

  setUp(() {
    signIn = _MockSignIn();
    restore = _MockRestore();
    signOut = _MockSignOut();
    clearedCount = 0;
  });

  AuthBloc buildBloc() => AuthBloc(
        signIn: signIn,
        restoreSession: restore,
        signOut: signOut,
        onSignedOut: () async => clearedCount++,
      );

  group('FR-AUTH-04 / FR-AUTH-05 / FR-AUTH-06 AuthBloc', () {
    const session = Session(token: 'abc', username: 'sam');

    blocTest<AuthBloc, AuthState>(
      'UC-02 emits Authenticated when stored session exists',
      build: () {
        when(() => restore()).thenAnswer((_) async => session);
        return buildBloc();
      },
      act: (bloc) => bloc.add(const AuthStarted()),
      expect: () => const [Authenticated(session)],
    );

    blocTest<AuthBloc, AuthState>(
      'AC-01c emits AuthLoading then AuthFailureState on invalid credentials',
      build: () {
        when(() => signIn('sam', 'wrong12'))
            .thenAnswer((_) async => const Err(InvalidCredentialsFailure()));
        return buildBloc();
      },
      act: (bloc) => bloc.add(
        const AuthSignInSubmitted(username: 'sam', password: 'wrong12'),
      ),
      expect: () => const [
        AuthLoading(),
        AuthFailureState(InvalidCredentialsFailure()),
      ],
    );

    blocTest<AuthBloc, AuthState>(
      'UC-06 signs out, triggers cache clear callback, emits Unauthenticated',
      build: () {
        when(() => signOut()).thenAnswer((_) async {});
        return buildBloc();
      },
      act: (bloc) => bloc.add(const AuthSignOutRequested()),
      expect: () => const [Unauthenticated()],
      verify: (_) => expect(clearedCount, 1),
    );
  });
}
