import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_auth/feature_auth.dart';
import 'package:feature_catalog/feature_catalog.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:get_it/get_it.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Initializes a fresh [GetIt] container in strict order: core -> feature_auth -> feature_catalog.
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
