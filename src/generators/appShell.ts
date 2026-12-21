import { getFlavorsForSet } from '../data/defaultConfig';
import { VirtualFile, WorkspaceConfig } from '../types/blueprint';

export function generateAppShell(config: WorkspaceConfig): VirtualFile[] {
  const app = config.appName;
  const f1 = config.featureOne.packageName;
  const f2 = config.featureTwo.packageName;
  const prefix = `apps/${app}`;
  const flavors = getFlavorsForSet(config.flavorSet);
  const appIdBase = `${config.orgPrefix}.${app.replace(/_/g, '')}`;

  const files: VirtualFile[] = [
    {
      path: `${prefix}/pubspec.yaml`,
      packageGroup: 'app',
      layer: 'config',
      language: 'yaml',
      summary: `Composition root app shell ${app} wiring core, ${f1}, ${f2}, router, DI, flavors, and l10n.`,
      content: `name: ${app}
description: Composition root for the ${config.appDisplayName} reference application.
publish_to: none

environment:
  sdk: '${config.dartSdkRange}'
  flutter: '>=3.24.0'

dependencies:
  core:
    path: ../../packages/core
  dio: ^5.8.0+1
  ${f1}:
    path: ../../packages/${f1}
  ${f2}:
    path: ../../packages/${f2}
  flutter:
    sdk: flutter
  flutter_bloc: ^9.1.0${config.includeArabicRtl ? '\n  flutter_localizations:\n    sdk: flutter' : ''}
  flutter_secure_storage: ^9.2.4
  get_it: ^8.0.3
  go_router: ^14.8.1
  shared_preferences: ^2.5.2

dev_dependencies:
  bloc_test: ^10.0.0
  flutter_test:
    sdk: flutter
  mocktail: ^1.0.4
  very_good_analysis: ^7.0.0

flutter:
  uses-material-design: true
  generate: ${config.includeArabicRtl ? 'true' : 'false'}
`,
    },
    {
      path: `${prefix}/lib/app/config/flavor_configs.dart`,
      packageGroup: 'app',
      layer: 'flavors',
      language: 'dart',
      summary: 'Centralized AppConfig definitions for every configured flavor.',
      reqIds: ['FR-APP-02'],
      content: `import 'package:core/core.dart';

/// Environment definitions passed into bootstrap(config) by main_*.dart files.
abstract final class FlavorConfigs {
${flavors
  .map(
    (f) => `  /// ${config.appDisplayName}${f.label ? ` ${f.label}` : ''} configuration (${f.remote}).
  static const AppConfig ${f.name} = AppConfig(
    flavor: '${f.name}',
    appName: '${config.appDisplayName}${f.label ? ` ${f.label}` : ''}',
    baseUrl: 'https://dummyjson.com',
    useFakeRemote: ${f.useFake ? 'true' : 'false'},
    enableLogging: ${f.name === 'prod' ? 'false' : 'true'},
  );`,
  )
  .join('\n\n')}
}
`,
    },
    {
      path: `${prefix}/lib/app/di.dart`,
      packageGroup: 'app',
      layer: 'di',
      language: 'dart',
      summary: 'Explicit get_it container registering core, auth, and catalog modules in order.',
      reqIds: ['FR-APP-02'],
      content: `import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${f1}/${f1}.dart';
import 'package:${f2}/${f2}.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:get_it/get_it.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Initializes a fresh [GetIt] container in strict order: core -> ${f1} -> ${f2}.
Future<GetIt> configureDependencies({
  required AppConfig config,
  required void Function() onUnauthorized,
}) async {
  final getIt = GetIt.asNewInstance();
  final prefs = await SharedPreferences.getInstance();
  const tokenStorage = TokenStorage(FlutterSecureStorage());

  final authInterceptor = AuthInterceptor(
    sessionReader: tokenStorage,
    onUnauthorized: onUnauthorized,
  );
  final dio = createDioClient(config: config, authInterceptor: authInterceptor);

  // Core registrations
  getIt
    ..registerSingleton<AppConfig>(config)
    ..registerSingleton<SharedPreferences>(prefs)
    ..registerSingleton<TokenStorage>(tokenStorage)
    ..registerSingleton<SessionReader>(tokenStorage)
    ..registerSingleton<Dio>(dio);

  // Feature modules
  registerAuthModule(
    getIt,
    AuthDeps(config: config, dio: dio, tokenStorage: tokenStorage),
  );
  registerCatalogModule(
    getIt,
    CatalogDeps(config: config, dio: dio, preferences: prefs),
  );

  return getIt;
}
`,
    },
    {
      path: `${prefix}/lib/app/router.dart`,
      packageGroup: 'app',
      layer: 'di',
      language: 'dart',
      summary: 'Declarative GoRouter with auth redirect guard and refresh stream (FR-APP-01).',
      reqIds: ['FR-APP-01'],
      content: `import 'dart:async';

import 'package:${f1}/${f1}.dart';
import 'package:${f2}/${f2}.dart';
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
`,
    },
    {
      path: `${prefix}/lib/app/app.dart`,
      packageGroup: 'app',
      layer: 'presentation',
      language: 'dart',
      summary: 'Root MaterialApp.router providing AuthBloc, theming, and en/ar localization.',
      reqIds: ['FR-APP-01', 'FR-APP-03', 'FR-APP-04'],
      content: `import 'dart:async';

import 'package:core/core.dart';
import 'package:${f1}/${f1}.dart';
import 'package:${f2}/${f2}.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';${
        config.includeArabicRtl
          ? "\nimport 'package:flutter_localizations/flutter_localizations.dart';"
          : ''
      }
import 'package:get_it/get_it.dart';
import 'package:go_router/go_router.dart';

import 'package:${app}/app/router.dart';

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
        ),${
          config.includeArabicRtl
            ? `
        supportedLocales: const [Locale('en'), Locale('ar')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],`
            : ''
        }
        routerConfig: _router,
      ),
    );
  }
}
`,
    },
    {
      path: `${prefix}/lib/bootstrap.dart`,
      packageGroup: 'app',
      layer: 'flavors',
      language: 'dart',
      summary: 'Shared startup routine receiving AppConfig from main_*.dart entrypoints.',
      reqIds: ['FR-APP-02'],
      content: `import 'dart:async';

import 'package:core/core.dart';
import 'package:flutter/widgets.dart';

import 'package:${app}/app/app.dart';
import 'package:${app}/app/di.dart';

/// Shared entrypoint bootstrapping bindings, DI container, and [ShelfApp].
Future<void> bootstrap(AppConfig config) async {
  WidgetsFlutterBinding.ensureInitialized();
  final unauthorizedController = StreamController<void>.broadcast();
  final getIt = await configureDependencies(
    config: config,
    onUnauthorized: () => unauthorizedController.add(null),
  );
  runApp(
    ShelfApp(
      config: config,
      getIt: getIt,
      unauthorizedStream: unauthorizedController.stream,
    ),
  );
}
`,
    },
    {
      path: `${prefix}/android/app/build.gradle.kts`,
      packageGroup: 'app',
      layer: 'flavors',
      language: 'kotlin',
      summary: 'Android productFlavors configuration with applicationIdSuffix and app_name.',
      reqIds: ['FR-APP-02'],
      content: `plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "${appIdBase}"
    compileSdk = flutter.compileSdkVersion

    defaultConfig {
        applicationId = "${appIdBase}"
        minSdk = 23
        targetSdk = flutter.targetSdkVersion
        versionCode = 1
        versionName = "1.0.0"
    }

    flavorDimensions += "env"

    productFlavors {
${flavors
  .map(
    (f) => `        create("${f.name}") {
            dimension = "env"${f.suffix ? `\n            applicationIdSuffix = "${f.suffix}"` : ''}
            resValue("string", "app_name", "${config.appDisplayName}${f.label ? ` ${f.label}` : ''}")
        }`,
  )
  .join('\n')}
    }
}
`,
    },
    {
      path: `${prefix}/android/app/src/main/AndroidManifest.xml`,
      packageGroup: 'app',
      layer: 'flavors',
      language: 'text',
      summary: 'Android manifest referencing the flavor-specific @string/app_name resource.',
      reqIds: ['FR-APP-02'],
      content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="@string/app_name"
        android:name="\${applicationName}">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>
`,
    },
    {
      path: `${prefix}/test/router_guard_test.dart`,
      packageGroup: 'app',
      layer: 'test',
      language: 'dart',
      summary: 'Unit test verifying the GoRouter auth redirect matrix (FR-APP-01).',
      reqIds: ['FR-APP-01'],
      content: `import 'package:${f1}/${f1}.dart';
import 'package:${app}/app/router.dart';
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
`,
    },
    {
      path: `${prefix}/test/architecture_test.dart`,
      packageGroup: 'app',
      layer: 'test',
      language: 'dart',
      summary: 'Automated NFR-01 import-rule test enforcing strict Clean Architecture boundaries.',
      reqIds: ['NFR-01'],
      content: `import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

void main() {
  group('NFR-01 Layer and feature isolation rules', () {
    final featuresDir = Directory('../../packages');

    test('domain layers never import Flutter, Dio, storage, data, or presentation', () {
      final violations = <String>[];
      for (final file in _dartFilesIn(featuresDir)) {
        final path = file.path.replaceAll('\\\\', '/');
        if (!path.contains('/lib/src/domain/')) continue;

        final content = file.readAsStringSync();
        for (final banned in [
          'package:flutter/',
          'package:dio/',
          'package:shared_preferences/',
          'package:flutter_secure_storage/',
          '/src/data/',
          '/src/presentation/',
        ]) {
          if (content.contains(banned)) {
            violations.add('\$path imports \$banned');
          }
        }
      }
      expect(violations, isEmpty, reason: violations.join('\\n'));
    });

    test('presentation layers never import data layers', () {
      final violations = <String>[];
      for (final file in _dartFilesIn(featuresDir)) {
        final path = file.path.replaceAll('\\\\', '/');
        if (!path.contains('/lib/src/presentation/')) continue;

        final content = file.readAsStringSync();
        if (content.contains('/src/data/')) {
          violations.add('\$path imports data layer');
        }
      }
      expect(violations, isEmpty, reason: violations.join('\\n'));
    });

    test('feature packages never import another feature package', () {
      final violations = <String>[];
      const packages = ['${f1}', '${f2}'];
      for (final pkg in packages) {
        final dir = Directory('../../packages/\$pkg/lib');
        if (!dir.existsSync()) continue;
        for (final file in _dartFilesIn(dir)) {
          final content = file.readAsStringSync();
          for (final other in packages.where((p) => p != pkg)) {
            if (content.contains('package:\$other/')) {
              violations.add('\${file.path} cross-imports \$other');
            }
          }
        }
      }
      expect(violations, isEmpty, reason: violations.join('\\n'));
    });
  });
}

Iterable<File> _dartFilesIn(Directory root) sync* {
  if (!root.existsSync()) return;
  for (final entity in root.listSync(recursive: true)) {
    if (entity is File && entity.path.endsWith('.dart')) {
      yield entity;
    }
  }
}
`,
    },
  ];

  for (const flavor of flavors) {
    files.push({
      path: `${prefix}/lib/main_${flavor.name}.dart`,
      packageGroup: 'app',
      layer: 'flavors',
      language: 'dart',
      summary: `Entrypoint for the ${flavor.name} flavor.`,
      reqIds: ['FR-APP-02'],
      content: `import 'package:${app}/app/config/flavor_configs.dart';
import 'package:${app}/bootstrap.dart';

Future<void> main() => bootstrap(FlavorConfigs.${flavor.name});
`,
    });
  }

  if (config.includeArabicRtl) {
    files.push(
      {
        path: `${prefix}/l10n.yaml`,
        packageGroup: 'app',
        layer: 'config',
        language: 'yaml',
        summary: 'Flutter gen-l10n config for English and Arabic RTL.',
        reqIds: ['FR-APP-04'],
        content: `arb-dir: lib/l10n
template-arb-file: app_en.arb
output-localization-file: app_localizations.dart
`,
      },
      {
        path: `${prefix}/lib/l10n/app_en.arb`,
        packageGroup: 'app',
        layer: 'presentation',
        language: 'json',
        summary: 'English localization strings.',
        reqIds: ['FR-APP-04'],
        content: `{
  "@@locale": "en",
  "appTitle": "${config.appDisplayName}",
  "signIn": "Sign in",
  "searchHint": "Search products",
  "offlineBanner": "Offline mode — showing last cached first page.",
  "emptyResults": "No products found.",
  "retry": "Retry"
}
`,
      },
      {
        path: `${prefix}/lib/l10n/app_ar.arb`,
        packageGroup: 'app',
        layer: 'presentation',
        language: 'json',
        summary: 'Arabic RTL localization strings.',
        reqIds: ['FR-APP-04'],
        content: `{
  "@@locale": "ar",
  "appTitle": "شيلف",
  "signIn": "تسجيل الدخول",
  "searchHint": "ابحث عن المنتجات",
  "offlineBanner": "وضع عدم الاتصال — يتم عرض آخر صفحة محفوظة.",
  "emptyResults": "لم يتم العثور على منتجات.",
  "retry": "إعادة المحاولة"
}
`,
      },
    );
  }

  return files;
}
