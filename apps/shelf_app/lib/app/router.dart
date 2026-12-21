import 'dart:async';

import 'package:feature_auth/feature_auth.dart';
import 'package:feature_catalog/feature_catalog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:get_it/get_it.dart';
import 'package:go_router/go_router.dart';

/// Bridges a BLoC state stream to [Listenable] for GoRouter refresh.
class GoRouterRefreshStream extends ChangeNotifier {
  /// Subscribes to [stream] and notifies listeners on each emission.
  GoRouterRefreshStream(Stream<dynamic> stream) {
    _sub = stream.asBroadcastStream().listen((_) => notifyListeners());
  }

  late final StreamSubscription<dynamic> _sub;

  @override
  void dispose() {
    unawaited(_sub.cancel());
    super.dispose();
  }
}

/// Pure redirect function tested directly by router_guard_test.dart.
String? computeAuthRedirect({
  required AuthState authState,
  required String location,
}) {
  final isSplash = location == '/splash';
  final isLogin = location == '/login';

  return switch (authState) {
    AuthInitial() => isSplash ? null : '/splash',
    Unauthenticated() || AuthFailureState() || AuthLoading() =>
      isLogin ? null : '/login',
    Authenticated() => (isLogin || isSplash) ? '/catalog' : null,
  };
}

/// Creates the application [GoRouter] bound to [authBloc].
GoRouter createAppRouter({
  required AuthBloc authBloc,
  required GetIt getIt,
}) {
  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: GoRouterRefreshStream(authBloc.stream),
    redirect: (context, state) => computeAuthRedirect(
      authState: authBloc.state,
      location: state.matchedLocation,
    ),
    routes: [
      GoRoute(
        path: '/splash',
        builder: (_, __) => const Scaffold(
          body: Center(child: CircularProgressIndicator()),
        ),
      ),
      GoRoute(
        path: '/login',
        builder: (_, __) => const LoginPage(),
      ),
      GoRoute(
        path: '/catalog',
        builder: (context, _) => BlocProvider(
          create: (_) => CatalogBloc(
            getProducts: getIt<GetProducts>(),
            searchProducts: getIt<SearchProducts>(),
          )..add(const CatalogStarted()),
          child: CatalogPage(
            onSignOut: () => context.read<AuthBloc>().add(const AuthSignOutRequested()),
          ),
        ),
      ),
    ],
  );
}
