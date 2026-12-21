import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:feature_auth/feature_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockAuthBloc extends MockBloc<AuthEvent, AuthState> implements AuthBloc {}

void main() {
  group('FR-AUTH-02 LoginPage widget', () {
    testWidgets('displays validation error when state is AuthFailureState', (tester) async {
      final bloc = _MockAuthBloc();
      when(() => bloc.state).thenReturn(
        const AuthFailureState(ValidationFailure('Username cannot be empty.')),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: BlocProvider<AuthBloc>.value(
            value: bloc,
            child: const LoginPage(),
          ),
        ),
      );

      expect(find.byKey(const Key('auth_error_text')), findsOneWidget);
      expect(find.text('Username cannot be empty.'), findsOneWidget);
    });
  });
}
