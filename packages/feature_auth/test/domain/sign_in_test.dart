import 'package:core/core.dart';
import 'package:feature_auth/feature_auth.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeAuthRepo implements AuthRepository {
  int calls = 0;

  @override
  Future<Result<Session>> signIn(String username, String password) async {
    calls++;
    return Ok(Session(token: 'tok', username: username));
  }

  @override
  Future<Session?> restoreSession() async => null;

  @override
  Future<void> signOut() async {}

  @override
  Stream<bool> authChanges() => const Stream<bool>.empty();
}

void main() {
  group('FR-AUTH-01 / FR-AUTH-02 SignIn use case', () {
    test('AC-01a empty username returns ValidationFailure without calling repo', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('   ', 'secret123');

      expect(result, isA<Err<Session>>());
      expect((result as Err<Session>).failure, isA<ValidationFailure>());
      expect(repo.calls, 0);
    });

    test('short password returns ValidationFailure without calling repo', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('sam', '123');

      expect(result, isA<Err<Session>>());
      expect((result as Err<Session>).failure, isA<ValidationFailure>());
      expect(repo.calls, 0);
    });

    test('AC-01b valid credentials call repo and return Ok(Session)', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('sam', 'secret123');

      expect(result, isA<Ok<Session>>());
      expect(repo.calls, 1);
    });
  });
}
