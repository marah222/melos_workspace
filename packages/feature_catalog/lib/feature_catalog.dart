/// Public API for feature_catalog. Internals under src/ remain private.
library;

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_catalog/src/data/datasources/catalog_fake_data_source.dart';
import 'package:feature_catalog/src/data/datasources/catalog_local_data_source.dart';
import 'package:feature_catalog/src/data/datasources/catalog_remote_data_source.dart';
import 'package:feature_catalog/src/data/repository_impl/catalog_repository_impl.dart';
import 'package:feature_catalog/src/domain/repositories/catalog_repository.dart';
import 'package:feature_catalog/src/domain/usecases/clear_catalog_cache.dart';
import 'package:feature_catalog/src/domain/usecases/get_products.dart';
import 'package:feature_catalog/src/domain/usecases/search_products.dart';
import 'package:get_it/get_it.dart';
import 'package:shared_preferences/shared_preferences.dart';

export 'src/domain/entities/product.dart';
export 'src/domain/entities/product_page.dart';
export 'src/domain/repositories/catalog_repository.dart';
export 'src/domain/usecases/clear_catalog_cache.dart';
export 'src/domain/usecases/get_products.dart';
export 'src/domain/usecases/search_products.dart';
export 'src/presentation/bloc/catalog_bloc.dart';
export 'src/presentation/bloc/catalog_event.dart';
export 'src/presentation/bloc/catalog_state.dart';
export 'src/presentation/pages/catalog_page.dart';
export 'src/presentation/widgets/product_card.dart';

/// Dependencies supplied by the composition root when registering feature_catalog.
class CatalogDeps {
  /// Creates [CatalogDeps].
  const CatalogDeps({
    required this.config,
    required this.dio,
    required this.preferences,
  });

  /// Active flavor configuration.
  final AppConfig config;

  /// Shared Dio HTTP client.
  final Dio dio;

  /// Preferences store backing the page-1 offline cache.
  final SharedPreferences preferences;
}

/// Registers feature_catalog data sources, repository, and use cases into [getIt].
void registerCatalogModule(GetIt getIt, CatalogDeps deps) {
  getIt
    ..registerLazySingleton<CatalogRemoteDataSource>(
      () => deps.config.useFakeRemote
          ? CatalogFakeDataSource()
          : CatalogDioRemoteDataSource(deps.dio),
    )
    ..registerLazySingleton<CatalogLocalDataSource>(
      () => SharedPrefsCatalogLocalDataSource(deps.preferences),
    )
    ..registerLazySingleton<CatalogRepository>(
      () => CatalogRepositoryImpl(
        remoteDataSource: getIt<CatalogRemoteDataSource>(),
        localDataSource: getIt<CatalogLocalDataSource>(),
      ),
    )
    ..registerFactory<GetProducts>(() => GetProducts(getIt<CatalogRepository>()))
    ..registerFactory<SearchProducts>(() => SearchProducts(getIt<CatalogRepository>()))
    ..registerFactory<ClearCatalogCache>(
      () => ClearCatalogCache(getIt<CatalogRepository>()),
    );
}
