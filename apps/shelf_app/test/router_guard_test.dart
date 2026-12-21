import 'package:feature_auth/feature_auth.dart';
import 'package:shelf_app/app/router.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('FR-APP-01 computeAuthRedirect', () {
    const session = Session(token: 'tok', username: 'sam');

    test('redirects AuthInitial to /splash', () {
      expect(
        computeAuthRedirect(authState: const AuthInitial(), location: '/catalog'),
        '/splash',
      );
    });

    test('redirects Unauthenticated from /catalog to /login', () {
      expect(
        computeAuthRedirect(
          authState: const Unauthenticated(),
          location: '/catalog',
        ),
        '/login',
      );
    });

    test('redirects Authenticated from /login to /catalog', () {
      expect(
        computeAuthRedirect(
          authState: const Authenticated(session),
          location: '/login',
        ),
        '/catalog',
      );
    });

    test('allows Authenticated to stay on /catalog', () {
      expect(
        computeAuthRedirect(
          authState: const Authenticated(session),
          location: '/catalog',
        ),
        isNull,
      );
    });
  });
}
