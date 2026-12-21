import 'dart:async';

import 'package:core/core.dart';
import 'package:feature_auth/feature_auth.dart';
import 'package:feature_catalog/feature_catalog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:get_it/get_it.dart';
import 'package:go_router/go_router.dart';

import 'package:shelf_app/app/router.dart';

/// Root widget composing global AuthBloc, Material 3 themes, and GoRouter.
class ShelfApp extends StatefulWidget {
  /// Creates a [ShelfApp].
  const ShelfApp({
    required this.config,
    required this.getIt,
    required this.unauthorizedStream,
    super.key,
  });

  /// Active flavor config.
  final AppConfig config;

  /// Scoped DI container for this app instance.
  final GetIt getIt;

  /// Emits whenever AuthInterceptor receives HTTP 401.
  final Stream<void> unauthorizedStream;

  @override
  State<ShelfApp> createState() => _ShelfAppState();
}

class _ShelfAppState extends State<ShelfApp> {
  late final AuthBloc _authBloc;
  late final GoRouter _router;
  late final StreamSubscription<void> _unauthSub;

  @override
  void initState() {
    super.initState();
    _authBloc = AuthBloc(
      signIn: widget.getIt<SignIn>(),
      restoreSession: widget.getIt<RestoreSession>(),
      signOut: widget.getIt<SignOut>(),
      onSignedOut: widget.getIt<ClearCatalogCache>().call,
    )..add(const AuthStarted());
    _unauthSub = widget.unauthorizedStream.listen(
      (_) => _authBloc.add(const AuthSignOutRequested()),
    );
    _router = createAppRouter(authBloc: _authBloc, getIt: widget.getIt);
  }

  @override
  void dispose() {
    unawaited(_unauthSub.cancel());
    _router.dispose();
    unawaited(_authBloc.close());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<AuthBloc>.value(
      value: _authBloc,
      child: MaterialApp.router(
        title: widget.config.appName,
        themeMode: ThemeMode.system,
        theme: ThemeData(
          colorSchemeSeed: const Color(0xFF0175C2),
          useMaterial3: true,
        ),
        darkTheme: ThemeData(
          colorSchemeSeed: const Color(0xFF0175C2),
          brightness: Brightness.dark,
          useMaterial3: true,
        ),
        supportedLocales: const [Locale('en'), Locale('ar')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        routerConfig: _router,
      ),
    );
  }
}
