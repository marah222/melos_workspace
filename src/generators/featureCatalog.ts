import { VirtualFile, WorkspaceConfig } from '../types/blueprint';

export function generateFeatureCatalog(config: WorkspaceConfig): VirtualFile[] {
  const pkg = config.featureTwo.packageName;
  const prefix = `packages/${pkg}`;
  const usesInjectable = config.diStrategy === 'get_it_injectable';

  const files: VirtualFile[] = [
    {
      path: `${prefix}/pubspec.yaml`,
      packageGroup: 'feature_two',
      layer: 'config',
      language: 'yaml',
      summary: `Feature package ${pkg} with pagination, 400ms debounced search, and offline-first cache.`,
      content: `name: ${pkg}
description: ${config.featureTwo.label} feature package with offline-first caching and BLoC concurrency.
publish_to: none

environment:
  sdk: '${config.dartSdkRange}'
  flutter: '>=3.24.0'

dependencies:
  bloc_concurrency: ^0.3.0
  core:
    path: ../core
  dio: ^5.8.0+1
  equatable: ^2.0.7
  flutter:
    sdk: flutter
  flutter_bloc: ^9.1.0
  get_it: ^8.0.3${usesInjectable ? '\n  injectable: ^2.5.0' : ''}
  json_annotation: ^4.9.0
  shared_preferences: ^2.5.2
  stream_transform: ^2.1.1

dev_dependencies:
  bloc_test: ^10.0.0
  build_runner: ^2.4.15
  flutter_test:
    sdk: flutter${usesInjectable ? '\n  injectable_generator: ^2.7.0' : ''}
  json_serializable: ^6.9.4
  mocktail: ^1.0.4
  very_good_analysis: ^7.0.0
`,
    },
    {
      path: `${prefix}/lib/${pkg}.dart`,
      packageGroup: 'feature_two',
      layer: 'di',
      language: 'dart',
      summary: `Public API barrel and DI module registration for ${pkg}.`,
      content: `/// Public API for ${pkg}. Internals under src/ remain private.
library;

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/catalog_fake_data_source.dart';
import 'package:${pkg}/src/data/datasources/catalog_local_data_source.dart';
import 'package:${pkg}/src/data/datasources/catalog_remote_data_source.dart';
import 'package:${pkg}/src/data/repository_impl/catalog_repository_impl.dart';
import 'package:${pkg}/src/domain/repositories/catalog_repository.dart';
import 'package:${pkg}/src/domain/usecases/clear_catalog_cache.dart';
import 'package:${pkg}/src/domain/usecases/get_products.dart';
import 'package:${pkg}/src/domain/usecases/search_products.dart';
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

/// Dependencies supplied by the composition root when registering ${pkg}.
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

/// Registers ${pkg} data sources, repository, and use cases into [getIt].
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
`,
    },
    {
      path: `${prefix}/lib/src/domain/entities/product.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Immutable Equatable Product domain entity.',
      reqIds: ['FR-CAT-01', 'NFR-07'],
      content: `import 'package:equatable/equatable.dart';

/// Immutable catalog item entity exposed across domain and presentation.
class Product extends Equatable {
  /// Creates a [Product].
  const Product({
    required this.id,
    required this.title,
    required this.description,
    required this.price,
    required this.thumbnailUrl,
    required this.category,
  });

  /// Unique product identifier.
  final int id;

  /// Short product name.
  final String title;

  /// Detailed product summary.
  final String description;

  /// Retail price in USD.
  final double price;

  /// Thumbnail URL for list rendering.
  final String thumbnailUrl;

  /// Catalog category label.
  final String category;

  @override
  List<Object?> get props => [id, title, description, price, thumbnailUrl, category];
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/entities/product_page.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Paginated catalog result carrying hasMore and fromCache metadata.',
      reqIds: ['FR-CAT-01', 'FR-CAT-04'],
      content: `import 'package:equatable/equatable.dart';
import 'package:${pkg}/src/domain/entities/product.dart';

/// Represents a single paginated response of [Product] items.
class ProductPage extends Equatable {
  /// Creates a [ProductPage].
  const ProductPage({
    required this.items,
    required this.total,
    required this.skip,
    this.fromCache = false,
  });

  /// Returned items for this page.
  final List<Product> items;

  /// Total items available on the server.
  final int total;

  /// Offset from which this page began.
  final int skip;

  /// True when served from the offline page-1 cache.
  final bool fromCache;

  /// True when additional pages exist beyond this slice.
  bool get hasMore => !fromCache && (skip + items.length < total);

  @override
  List<Object?> get props => [items, total, skip, fromCache];
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/repositories/catalog_repository.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Pure-Dart repository contract for catalog pagination, search, and cache clearing.',
      reqIds: ['FR-CAT-01', 'FR-CAT-03', 'FR-CAT-04', 'FR-AUTH-06'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';

/// Contract abstracting remote catalog queries and local offline caching.
abstract interface class CatalogRepository {
  /// Loads a page of unfiltered products starting at [skip].
  Future<Result<ProductPage>> getProducts({required int skip, int limit = 20});

  /// Searches products matching [query] starting at [skip].
  Future<Result<ProductPage>> search(
    String query, {
    required int skip,
    int limit = 20,
  });

  /// Clears cached catalog data (invoked on sign out).
  Future<void> clearCache();
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/get_products.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Use case fetching a paginated slice of products.',
      reqIds: ['FR-CAT-01'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';
import 'package:${pkg}/src/domain/repositories/catalog_repository.dart';

/// Fetches a paginated slice of catalog products.
class GetProducts {
  /// Creates a [GetProducts] use case.
  const GetProducts(this._repository);

  final CatalogRepository _repository;

  /// Executes the page fetch.
  Future<Result<ProductPage>> call({required int skip, int limit = 20}) =>
      _repository.getProducts(skip: skip, limit: limit);
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/search_products.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Use case executing debounced catalog text search.',
      reqIds: ['FR-CAT-03'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';
import 'package:${pkg}/src/domain/repositories/catalog_repository.dart';

/// Searches the catalog for products matching a user query.
class SearchProducts {
  /// Creates a [SearchProducts] use case.
  const SearchProducts(this._repository);

  final CatalogRepository _repository;

  /// Executes the search query.
  Future<Result<ProductPage>> call(
    String query, {
    required int skip,
    int limit = 20,
  }) =>
      _repository.search(query, skip: skip, limit: limit);
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/clear_catalog_cache.dart`,
      packageGroup: 'feature_two',
      layer: 'domain',
      language: 'dart',
      summary: 'Use case clearing the offline catalog cache on sign out.',
      reqIds: ['FR-AUTH-06'],
      content: `import 'package:${pkg}/src/domain/repositories/catalog_repository.dart';

/// Deletes the cached page-1 catalog snapshot when signing out.
class ClearCatalogCache {
  /// Creates a [ClearCatalogCache] use case.
  const ClearCatalogCache(this._repository);

  final CatalogRepository _repository;

  /// Clears stored catalog cache data.
  Future<void> call() => _repository.clearCache();
}
`,
    },
    {
      path: `${prefix}/lib/src/data/dto/product_dto.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'DTO representing a single product item from DummyJSON.',
      content: `/// Network DTO representing a single product returned by /products.
class ProductDto {
  /// Creates a [ProductDto].
  const ProductDto({
    required this.id,
    required this.title,
    required this.description,
    required this.price,
    required this.thumbnail,
    required this.category,
  });

  /// Parses JSON strictly, throwing [FormatException] on invalid payloads.
  factory ProductDto.fromJson(Map<String, dynamic> json) {
    final id = json['id'];
    final title = json['title'];
    final price = json['price'];
    if (id is! int || title is! String || price is! num) {
      throw const FormatException('Malformed product DTO.');
    }
    return ProductDto(
      id: id,
      title: title,
      description: (json['description'] as String?) ?? '',
      price: price.toDouble(),
      thumbnail: (json['thumbnail'] as String?) ?? '',
      category: (json['category'] as String?) ?? 'general',
    );
  }

  /// Product identifier.
  final int id;

  /// Product title.
  final String title;

  /// Product description.
  final String description;

  /// Product price.
  final double price;

  /// Product thumbnail URL.
  final String thumbnail;

  /// Product category name.
  final String category;

  /// Serializes this DTO to JSON for local caching.
  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'description': description,
        'price': price,
        'thumbnail': thumbnail,
        'category': category,
      };
}
`,
    },
    {
      path: `${prefix}/lib/src/data/dto/product_page_dto.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'DTO representing a paginated /products response.',
      content: `import 'package:${pkg}/src/data/dto/product_dto.dart';

/// Network DTO wrapping a paginated list of [ProductDto] entries.
class ProductPageDto {
  /// Creates a [ProductPageDto].
  const ProductPageDto({
    required this.products,
    required this.total,
    required this.skip,
    required this.limit,
  });

  /// Parses a paginated JSON payload.
  factory ProductPageDto.fromJson(Map<String, dynamic> json) {
    final rawList = json['products'];
    final total = json['total'];
    final skip = json['skip'];
    final limit = json['limit'];
    if (rawList is! List || total is! int || skip is! int || limit is! int) {
      throw const FormatException('Malformed product page DTO.');
    }
    return ProductPageDto(
      products: rawList
          .map((item) => ProductDto.fromJson(item as Map<String, dynamic>))
          .toList(),
      total: total,
      skip: skip,
      limit: limit,
    );
  }

  /// List of products in this slice.
  final List<ProductDto> products;

  /// Total product count on the backend.
  final int total;

  /// Pagination offset.
  final int skip;

  /// Requested page size.
  final int limit;

  /// Serializes this page for offline caching.
  Map<String, dynamic> toJson() => {
        'products': products.map((p) => p.toJson()).toList(),
        'total': total,
        'skip': skip,
        'limit': limit,
      };
}
`,
    },
    {
      path: `${prefix}/lib/src/data/mappers/product_mapper.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'Pure functions converting Product DTOs to domain entities.',
      content: `import 'package:${pkg}/src/data/dto/product_dto.dart';
import 'package:${pkg}/src/data/dto/product_page_dto.dart';
import 'package:${pkg}/src/domain/entities/product.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';

/// Converts a [ProductDto] into a domain [Product].
Product productFromDto(ProductDto dto) => Product(
      id: dto.id,
      title: dto.title,
      description: dto.description,
      price: dto.price,
      thumbnailUrl: dto.thumbnail,
      category: dto.category,
    );

/// Converts a [ProductPageDto] into a domain [ProductPage].
ProductPage productPageFromDto(ProductPageDto dto, {bool fromCache = false}) =>
    ProductPage(
      items: dto.products.map(productFromDto).toList(),
      total: dto.total,
      skip: dto.skip,
      fromCache: fromCache,
    );
`,
    },
    {
      path: `${prefix}/lib/src/data/datasources/catalog_remote_data_source.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'Remote contract and Dio client for /products and /products/search.',
      reqIds: ['FR-CAT-01', 'FR-CAT-03'],
      content: `import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/dto/product_page_dto.dart';

/// Remote contract for catalog browsing and search.
abstract interface class CatalogRemoteDataSource {
  /// Fetches an unfiltered page of products.
  Future<ProductPageDto> fetchProducts({required int skip, int limit = 20});

  /// Searches products matching [query].
  Future<ProductPageDto> searchProducts(
    String query, {
    required int skip,
    int limit = 20,
  });
}

/// Dio implementation targeting DummyJSON catalog endpoints.
class CatalogDioRemoteDataSource implements CatalogRemoteDataSource {
  /// Creates a [CatalogDioRemoteDataSource].
  const CatalogDioRemoteDataSource(this._dio);

  final Dio _dio;

  @override
  Future<ProductPageDto> fetchProducts({required int skip, int limit = 20}) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/products',
      queryParameters: {'limit': limit, 'skip': skip},
    );
    return ProductPageDto.fromJson(res.data ?? const {});
  }

  @override
  Future<ProductPageDto> searchProducts(
    String query, {
    required int skip,
    int limit = 20,
  }) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/products/search',
      queryParameters: {'q': query, 'limit': limit, 'skip': skip},
    );
    return ProductPageDto.fromJson(res.data ?? const {});
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/data/datasources/catalog_local_data_source.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'Page-1 offline cache backed by SharedPreferences (ADR-0007).',
      reqIds: ['FR-CAT-04', 'FR-AUTH-06'],
      content: `import 'dart:convert';

import 'package:${pkg}/src/data/dto/product_page_dto.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Local cache interface keeping storage swappable without touching domain.
abstract interface class CatalogLocalDataSource {
  /// Stores unfiltered page 1 with a cachedAt timestamp.
  Future<void> cacheFirstPage(ProductPageDto page);

  /// Reads the cached page 1 snapshot, or null when missing/corrupt.
  Future<ProductPageDto?> readFirstPage();

  /// Removes cached catalog data.
  Future<void> clear();
}

/// SharedPreferences implementation storing page 1 under catalog_page_1.
class SharedPrefsCatalogLocalDataSource implements CatalogLocalDataSource {
  /// Creates a [SharedPrefsCatalogLocalDataSource].
  const SharedPrefsCatalogLocalDataSource(this._prefs);

  /// Cache key defined in section 9 of the specification.
  static const String cacheKey = 'catalog_page_1';

  final SharedPreferences _prefs;

  @override
  Future<void> cacheFirstPage(ProductPageDto page) async {
    final envelope = <String, dynamic>{
      'cachedAt': DateTime.now().toUtc().toIso8601String(),
      'page': page.toJson(),
    };
    await _prefs.setString(cacheKey, jsonEncode(envelope));
  }

  @override
  Future<ProductPageDto?> readFirstPage() async {
    final raw = _prefs.getString(cacheKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final page = decoded['page'] as Map<String, dynamic>;
      return ProductPageDto.fromJson(page);
    } on Object {
      return null;
    }
  }

  @override
  Future<void> clear() async {
    await _prefs.remove(cacheKey);
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/data/datasources/catalog_fake_data_source.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'In-memory fake remote data source for the dev flavor with failure toggle.',
      reqIds: ['FR-APP-02'],
      content: `import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/catalog_remote_data_source.dart';
import 'package:${pkg}/src/data/dto/product_dto.dart';
import 'package:${pkg}/src/data/dto/product_page_dto.dart';

/// In-memory remote source for offline dev runs with latency and failure toggle.
class CatalogFakeDataSource implements CatalogRemoteDataSource {
  /// Creates a [CatalogFakeDataSource].
  CatalogFakeDataSource({this.latency = const Duration(milliseconds: 300)});

  /// Artificial response delay.
  final Duration latency;

  /// Toggle to simulate offline/network failures in dev.
  bool simulateFailure = false;

  static final List<ProductDto> _items = List.generate(
    45,
    (index) => ProductDto(
      id: index + 1,
      title: index.isEven ? 'Wireless Phone \${index + 1}' : 'Studio Headphones \${index + 1}',
      description: 'Reference item \${index + 1} generated locally for dev flavor.',
      price: 49.0 + (index * 12),
      thumbnail: '',
      category: index.isEven ? 'phones' : 'audio',
    ),
  );

  @override
  Future<ProductPageDto> fetchProducts({required int skip, int limit = 20}) async {
    await Future<void>.delayed(latency);
    _maybeThrow();
    final slice = _items.skip(skip).take(limit).toList();
    return ProductPageDto(
      products: slice,
      total: _items.length,
      skip: skip,
      limit: limit,
    );
  }

  @override
  Future<ProductPageDto> searchProducts(
    String query, {
    required int skip,
    int limit = 20,
  }) async {
    await Future<void>.delayed(latency);
    _maybeThrow();
    final normalized = query.toLowerCase();
    final matches = _items
        .where((p) => p.title.toLowerCase().contains(normalized))
        .toList();
    final slice = matches.skip(skip).take(limit).toList();
    return ProductPageDto(
      products: slice,
      total: matches.length,
      skip: skip,
      limit: limit,
    );
  }

  void _maybeThrow() {
    if (!simulateFailure) return;
    throw DioException(
      requestOptions: RequestOptions(path: '/products'),
      type: DioExceptionType.connectionError,
    );
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/data/repository_impl/catalog_repository_impl.dart`,
      packageGroup: 'feature_two',
      layer: 'data',
      language: 'dart',
      summary: 'Implements offline-first page-1 cache fallback policy (FR-CAT-04) and error mapping.',
      reqIds: ['FR-CAT-01', 'FR-CAT-03', 'FR-CAT-04', 'FR-CAT-05'],
      content: `import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/catalog_local_data_source.dart';
import 'package:${pkg}/src/data/datasources/catalog_remote_data_source.dart';
import 'package:${pkg}/src/data/mappers/product_mapper.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';
import 'package:${pkg}/src/domain/repositories/catalog_repository.dart';

/// Coordinates remote catalog endpoints with the page-1 offline cache policy.
class CatalogRepositoryImpl implements CatalogRepository {
  /// Creates a [CatalogRepositoryImpl].
  const CatalogRepositoryImpl({
    required CatalogRemoteDataSource remoteDataSource,
    required CatalogLocalDataSource localDataSource,
  })  : _remote = remoteDataSource,
        _local = localDataSource;

  final CatalogRemoteDataSource _remote;
  final CatalogLocalDataSource _local;

  @override
  Future<Result<ProductPage>> getProducts({
    required int skip,
    int limit = 20,
  }) async {
    try {
      final dto = await _remote.fetchProducts(skip: skip, limit: limit);
      if (skip == 0) {
        await _local.cacheFirstPage(dto);
      }
      return Ok(productPageFromDto(dto));
    } on DioException catch (error) {
      final failure = mapDioException(error);
      if (skip == 0 && failure is NetworkFailure) {
        final cached = await _local.readFirstPage();
        if (cached != null) {
          return Ok(productPageFromDto(cached, fromCache: true));
        }
      }
      return Err(failure);
    } on FormatException {
      return const Err(ServerFailure('Unexpected catalog payload.'));
    }
  }

  @override
  Future<Result<ProductPage>> search(
    String query, {
    required int skip,
    int limit = 20,
  }) async {
    try {
      final dto = await _remote.searchProducts(query, skip: skip, limit: limit);
      return Ok(productPageFromDto(dto));
    } on DioException catch (error) {
      return Err(mapDioException(error));
    } on FormatException {
      return const Err(ServerFailure('Unexpected search payload.'));
    }
  }

  @override
  Future<void> clearCache() => _local.clear();
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/catalog_event.dart`,
      packageGroup: 'feature_two',
      layer: 'presentation',
      language: 'dart',
      summary: 'Sealed CatalogEvent hierarchy covering start, load-more, refresh, search, and retry.',
      reqIds: ['FR-CAT-01', 'FR-CAT-02', 'FR-CAT-03', 'FR-CAT-05', 'NFR-07'],
      content: `import 'package:equatable/equatable.dart';

/// Base sealed class for events handled by [CatalogBloc].
sealed class CatalogEvent extends Equatable {
  const CatalogEvent();

  @override
  List<Object?> get props => const [];
}

/// Dispatched when the catalog screen first opens.
final class CatalogStarted extends CatalogEvent {
  /// Creates a [CatalogStarted] event.
  const CatalogStarted();
}

/// Dispatched when the user scrolls near the end of the list.
final class CatalogLoadMoreRequested extends CatalogEvent {
  /// Creates a [CatalogLoadMoreRequested] event.
  const CatalogLoadMoreRequested();
}

/// Dispatched on pull-to-refresh.
final class CatalogRefreshed extends CatalogEvent {
  /// Creates a [CatalogRefreshed] event.
  const CatalogRefreshed();
}

/// Dispatched on every search input change (debounced 400ms).
final class CatalogQueryChanged extends CatalogEvent {
  /// Creates a [CatalogQueryChanged] event.
  const CatalogQueryChanged(this.query);

  /// Current raw search text.
  final String query;

  @override
  List<Object?> get props => [query];
}

/// Dispatched when the user taps Retry after a failure.
final class CatalogRetryRequested extends CatalogEvent {
  /// Creates a [CatalogRetryRequested] event.
  const CatalogRetryRequested();
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/catalog_state.dart`,
      packageGroup: 'feature_two',
      layer: 'presentation',
      language: 'dart',
      summary: 'Immutable CatalogState with status enum, items, pagination flags, and copyWith.',
      reqIds: ['FR-CAT-01', 'FR-CAT-04', 'FR-CAT-05', 'FR-CAT-06'],
      content: `import 'package:core/core.dart';
import 'package:equatable/equatable.dart';
import 'package:${pkg}/src/domain/entities/product.dart';

/// High-level screen state for the catalog page.
enum CatalogStatus {
  /// Initial state before the first load starts.
  initial,

  /// First page load or search is currently in flight.
  loading,

  /// Products loaded successfully (online or from offline cache).
  success,

  /// Query succeeded with zero matching items.
  empty,

  /// Request failed with no cached fallback available.
  failure,
}

/// Immutable state snapshot emitted by [CatalogBloc].
class CatalogState extends Equatable {
  /// Creates a [CatalogState].
  const CatalogState({
    this.status = CatalogStatus.initial,
    this.items = const [],
    this.hasMore = false,
    this.isOffline = false,
    this.query = '',
    this.failure,
  });

  /// Current screen lifecycle status.
  final CatalogStatus status;

  /// Loaded products rendered in the list.
  final List<Product> items;

  /// True when scrolling can request another page.
  final bool hasMore;

  /// True when items were restored from the offline page-1 cache.
  final bool isOffline;

  /// Active search query (empty for unfiltered list).
  final String query;

  /// Last domain failure for one-shot listener or error view.
  final Failure? failure;

  /// Returns a new [CatalogState] with updated fields.
  CatalogState copyWith({
    CatalogStatus? status,
    List<Product>? items,
    bool? hasMore,
    bool? isOffline,
    String? query,
    Failure? failure,
    bool clearFailure = false,
  }) =>
      CatalogState(
        status: status ?? this.status,
        items: items ?? this.items,
        hasMore: hasMore ?? this.hasMore,
        isOffline: isOffline ?? this.isOffline,
        query: query ?? this.query,
        failure: clearFailure ? null : (failure ?? this.failure),
      );

  @override
  List<Object?> get props => [status, items, hasMore, isOffline, query, failure];
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/catalog_bloc.dart`,
      packageGroup: 'feature_two',
      layer: 'presentation',
      language: 'dart',
      summary: 'CatalogBloc using droppable() for load-more/refresh and 400ms restartable() for search.',
      reqIds: ['FR-CAT-01', 'FR-CAT-02', 'FR-CAT-03', 'FR-CAT-04', 'FR-CAT-05', 'FR-CAT-06'],
      content: `import 'package:bloc_concurrency/bloc_concurrency.dart';
import 'package:core/core.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';
import 'package:${pkg}/src/domain/usecases/get_products.dart';
import 'package:${pkg}/src/domain/usecases/search_products.dart';
import 'package:${pkg}/src/presentation/bloc/catalog_event.dart';
import 'package:${pkg}/src/presentation/bloc/catalog_state.dart';
import 'package:stream_transform/stream_transform.dart';

EventTransformer<E> _debounceRestartable<E>(Duration duration) =>
    (events, mapper) => restartable<E>().call(events.debounce(duration), mapper);

/// Manages catalog loading, pagination, 400ms debounced search, and offline state.
class CatalogBloc extends Bloc<CatalogEvent, CatalogState> {
  /// Creates a [CatalogBloc].
  CatalogBloc({
    required GetProducts getProducts,
    required SearchProducts searchProducts,
    Duration searchDebounce = const Duration(milliseconds: 400),
  })  : _getProducts = getProducts,
        _searchProducts = searchProducts,
        super(const CatalogState()) {
    on<CatalogStarted>(_onStarted);
    on<CatalogRefreshed>(_onRefreshed, transformer: droppable());
    on<CatalogLoadMoreRequested>(_onLoadMore, transformer: droppable());
    on<CatalogQueryChanged>(
      _onQueryChanged,
      transformer: _debounceRestartable(searchDebounce),
    );
    on<CatalogRetryRequested>(_onRetry);
  }

  final GetProducts _getProducts;
  final SearchProducts _searchProducts;

  Future<Result<ProductPage>> _fetchPage(String query, int skip) {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return _getProducts(skip: skip);
    }
    return _searchProducts(trimmed, skip: skip);
  }

  Future<void> _onStarted(CatalogStarted event, Emitter<CatalogState> emit) =>
      _loadFirstPage(state.query, emit);

  Future<void> _onRefreshed(
    CatalogRefreshed event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(state.query, emit);

  Future<void> _onQueryChanged(
    CatalogQueryChanged event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(event.query, emit);

  Future<void> _onRetry(
    CatalogRetryRequested event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(state.query, emit);

  Future<void> _loadFirstPage(String query, Emitter<CatalogState> emit) async {
    emit(state.copyWith(status: CatalogStatus.loading, query: query, clearFailure: true));
    final result = await _fetchPage(query, 0);
    switch (result) {
      case Ok(:final value):
        emit(
          state.copyWith(
            status: value.items.isEmpty ? CatalogStatus.empty : CatalogStatus.success,
            items: value.items,
            hasMore: value.hasMore,
            isOffline: value.fromCache,
            clearFailure: true,
          ),
        );
      case Err(:final failure):
        emit(
          state.copyWith(
            status: CatalogStatus.failure,
            failure: failure,
            hasMore: false,
            isOffline: false,
          ),
        );
    }
  }

  Future<void> _onLoadMore(
    CatalogLoadMoreRequested event,
    Emitter<CatalogState> emit,
  ) async {
    if (state.status != CatalogStatus.success || !state.hasMore || state.isOffline) {
      return;
    }
    final result = await _fetchPage(state.query, state.items.length);
    switch (result) {
      case Ok(:final value):
        emit(
          state.copyWith(
            items: [...state.items, ...value.items],
            hasMore: value.hasMore,
            isOffline: value.fromCache,
            clearFailure: true,
          ),
        );
      case Err(:final failure):
        // Preserve existing items when a load-more request fails (UC-07).
        emit(state.copyWith(failure: failure));
    }
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/widgets/product_card.dart`,
      packageGroup: 'feature_two',
      layer: 'presentation',
      language: 'dart',
      summary: 'Reusable Material 3 product card supporting English LTR and Arabic RTL.',
      reqIds: ['FR-CAT-01', 'FR-APP-04'],
      content: `import 'package:flutter/material.dart';
import 'package:${pkg}/src/domain/entities/product.dart';

/// Displays a single [Product] row with RTL-safe padding and alignment.
class ProductCard extends StatelessWidget {
  /// Creates a [ProductCard].
  const ProductCard({
    required this.product,
    super.key,
  });

  /// Domain entity to render.
  final Product product;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      child: Padding(
        padding: const EdgeInsetsDirectional.all(16),
        child: Row(
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.inventory_2_outlined),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.titleMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    product.category,
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Text(
              '\\\$\${product.price.toStringAsFixed(2)}',
              style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/pages/catalog_page.dart`,
      packageGroup: 'feature_two',
      layer: 'presentation',
      language: 'dart',
      summary: 'Catalog screen with search input, pull-to-refresh, offline banner, and one-shot error snackbar.',
      reqIds: ['FR-CAT-01', 'FR-CAT-02', 'FR-CAT-03', 'FR-CAT-04', 'FR-CAT-05', 'FR-CAT-06'],
      content: `import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:${pkg}/src/presentation/bloc/catalog_bloc.dart';
import 'package:${pkg}/src/presentation/bloc/catalog_event.dart';
import 'package:${pkg}/src/presentation/bloc/catalog_state.dart';
import 'package:${pkg}/src/presentation/widgets/product_card.dart';

/// Main catalog screen binding search, infinite scroll, and offline indicators.
class CatalogPage extends StatefulWidget {
  /// Creates a [CatalogPage].
  const CatalogPage({
    required this.onSignOut,
    super.key,
  });

  /// Callback supplied by app shell to trigger AuthBloc sign-out.
  final VoidCallback onSignOut;

  @override
  State<CatalogPage> createState() => _CatalogPageState();
}

class _CatalogPageState extends State<CatalogPage> {
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final max = _scrollController.position.maxScrollExtent;
    final current = _scrollController.position.pixels;
    if (current >= max - 240) {
      context.read<CatalogBloc>().add(const CatalogLoadMoreRequested());
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('${config.appDisplayName}'),
        actions: [
          IconButton(
            key: const Key('sign_out_button'),
            tooltip: 'Sign out',
            onPressed: widget.onSignOut,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: BlocConsumer<CatalogBloc, CatalogState>(
        listenWhen: (prev, curr) =>
            curr.failure != null &&
            curr.failure != prev.failure &&
            curr.status == CatalogStatus.success,
        listener: (context, state) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(state.failure!.message)),
          );
        },
        builder: (context, state) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: TextField(
                  key: const Key('catalog_search_field'),
                  onChanged: (q) =>
                      context.read<CatalogBloc>().add(CatalogQueryChanged(q)),
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.search),
                    hintText: 'Search products',
                    border: OutlineInputBorder(),
                  ),
                ),
              ),
              if (state.isOffline)
                const OfflineBanner(
                  message: 'Offline mode — showing last cached first page.',
                ),
              Expanded(
                child: switch (state.status) {
                  CatalogStatus.initial || CatalogStatus.loading =>
                    const Center(child: CircularProgressIndicator()),
                  CatalogStatus.empty => const Center(
                      child: Text('No products found.'),
                    ),
                  CatalogStatus.failure => Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(state.failure?.message ?? 'Something went wrong.'),
                          const SizedBox(height: 12),
                          FilledButton(
                            onPressed: () => context
                                .read<CatalogBloc>()
                                .add(const CatalogRetryRequested()),
                            child: const Text('Retry'),
                          ),
                        ],
                      ),
                    ),
                  CatalogStatus.success => RefreshIndicator(
                      onRefresh: () async => context
                          .read<CatalogBloc>()
                          .add(const CatalogRefreshed()),
                      child: ListView.builder(
                        controller: _scrollController,
                        itemCount: state.items.length,
                        itemBuilder: (_, index) =>
                            ProductCard(product: state.items[index]),
                      ),
                    ),
                },
              ),
            ],
          );
        },
      ),
    );
  }
}
`,
    },
    {
      path: `${prefix}/test/data/product_mapper_test.dart`,
      packageGroup: 'feature_two',
      layer: 'test',
      language: 'dart',
      summary: 'Unit tests verifying DTO mapping and malformed JSON failure handling.',
      reqIds: ['FR-CAT-01'],
      content: `import 'package:${pkg}/src/data/dto/product_dto.dart';
import 'package:${pkg}/src/data/mappers/product_mapper.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('FR-CAT-01 ProductMapper', () {
    test('maps valid DTO to domain Product', () {
      const dto = ProductDto(
        id: 1,
        title: 'Phone',
        description: 'Demo phone',
        price: 299.5,
        thumbnail: 'https://example.com/p.png',
        category: 'phones',
      );
      final entity = productFromDto(dto);
      expect(entity.id, 1);
      expect(entity.title, 'Phone');
      expect(entity.price, 299.5);
    });

    test('throws FormatException for malformed JSON', () {
      expect(
        () => ProductDto.fromJson({'id': 'not-an-int'}),
        throwsFormatException,
      );
    });
  });
}
`,
    },
    {
      path: `${prefix}/test/data/catalog_repository_impl_test.dart`,
      packageGroup: 'feature_two',
      layer: 'test',
      language: 'dart',
      summary: 'Repository tests verifying cache-on-success and offline fallback (FR-CAT-04).',
      reqIds: ['FR-CAT-04', 'FR-CAT-05'],
      content: `import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/catalog_local_data_source.dart';
import 'package:${pkg}/src/data/datasources/catalog_remote_data_source.dart';
import 'package:${pkg}/src/data/dto/product_dto.dart';
import 'package:${pkg}/src/data/dto/product_page_dto.dart';
import 'package:${pkg}/src/data/repository_impl/catalog_repository_impl.dart';
import 'package:${pkg}/src/domain/entities/product_page.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockRemote extends Mock implements CatalogRemoteDataSource {}
class _MockLocal extends Mock implements CatalogLocalDataSource {}

void main() {
  late _MockRemote remote;
  late _MockLocal local;
  late CatalogRepositoryImpl repo;

  const samplePage = ProductPageDto(
    products: [
      ProductDto(
        id: 1,
        title: 'Cached Phone',
        description: 'Offline item',
        price: 199,
        thumbnail: '',
        category: 'phones',
      ),
    ],
    total: 40,
    skip: 0,
    limit: 20,
  );

  setUp(() {
    remote = _MockRemote();
    local = _MockLocal();
    repo = CatalogRepositoryImpl(remoteDataSource: remote, localDataSource: local);
  });

  group('FR-CAT-04 / FR-CAT-05 CatalogRepositoryImpl', () {
    test('writes page 1 to cache on successful remote fetch', () async {
      when(() => remote.fetchProducts(skip: 0)).thenAnswer((_) async => samplePage);
      when(() => local.cacheFirstPage(samplePage)).thenAnswer((_) async {});

      final result = await repo.getProducts(skip: 0);

      expect(result, isA<Ok<ProductPage>>());
      expect((result as Ok<ProductPage>).value.fromCache, isFalse);
      verify(() => local.cacheFirstPage(samplePage)).called(1);
    });

    test('falls back to cached page 1 with fromCache=true on NetworkFailure', () async {
      when(() => remote.fetchProducts(skip: 0)).thenThrow(
        DioException(
          requestOptions: RequestOptions(path: '/products'),
          type: DioExceptionType.connectionError,
        ),
      );
      when(() => local.readFirstPage()).thenAnswer((_) async => samplePage);

      final result = await repo.getProducts(skip: 0);

      expect(result, isA<Ok<ProductPage>>());
      final page = (result as Ok<ProductPage>).value;
      expect(page.fromCache, isTrue);
      expect(page.hasMore, isFalse);
    });
  });
}
`,
    },
    {
      path: `${prefix}/test/presentation/catalog_bloc_test.dart`,
      packageGroup: 'feature_two',
      layer: 'test',
      language: 'dart',
      summary: 'bloc_test suite verifying initial load, 400ms debounced search, and empty state.',
      reqIds: ['FR-CAT-01', 'FR-CAT-03', 'FR-CAT-06'],
      content: `import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:${pkg}/${pkg}.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockGetProducts extends Mock implements GetProducts {}
class _MockSearchProducts extends Mock implements SearchProducts {}

void main() {
  late _MockGetProducts getProducts;
  late _MockSearchProducts searchProducts;

  const sampleProduct = Product(
    id: 1,
    title: 'Phone',
    description: 'Demo',
    price: 100,
    thumbnailUrl: '',
    category: 'phones',
  );

  setUp(() {
    getProducts = _MockGetProducts();
    searchProducts = _MockSearchProducts();
  });

  group('FR-CAT-01 / FR-CAT-03 / FR-CAT-06 CatalogBloc', () {
    blocTest<CatalogBloc, CatalogState>(
      'AC-04a debounces rapid typing and sends only the final query',
      build: () {
        when(() => searchProducts('phon', skip: 0)).thenAnswer(
          (_) async => const Ok(
            ProductPage(items: [sampleProduct], total: 1, skip: 0),
          ),
        );
        return CatalogBloc(
          getProducts: getProducts,
          searchProducts: searchProducts,
          searchDebounce: const Duration(milliseconds: 20),
        );
      },
      act: (bloc) {
        bloc
          ..add(const CatalogQueryChanged('ph'))
          ..add(const CatalogQueryChanged('pho'))
          ..add(const CatalogQueryChanged('phon'));
      },
      wait: const Duration(milliseconds: 80),
      verify: (_) {
        verify(() => searchProducts('phon', skip: 0)).called(1);
        verifyNever(() => searchProducts('ph', skip: 0));
      },
    );

    blocTest<CatalogBloc, CatalogState>(
      'AC-04b emits empty status when search returns zero items',
      build: () {
        when(() => searchProducts('zzz', skip: 0)).thenAnswer(
          (_) async => const Ok(
            ProductPage(items: [], total: 0, skip: 0),
          ),
        );
        return CatalogBloc(
          getProducts: getProducts,
          searchProducts: searchProducts,
          searchDebounce: Duration.zero,
        );
      },
      act: (bloc) => bloc.add(const CatalogQueryChanged('zzz')),
      expect: () => const [
        CatalogState(status: CatalogStatus.loading, query: 'zzz'),
        CatalogState(status: CatalogStatus.empty, query: 'zzz'),
      ],
    );
  });
}
`,
    },
  ];

  if (config.includeGoldenTest) {
    files.push({
      path: `${prefix}/test/presentation/product_card_golden_test.dart`,
      packageGroup: 'feature_two',
      layer: 'test',
      language: 'dart',
      summary: 'Golden snapshot test for ProductCard in English LTR and Arabic RTL.',
      reqIds: ['FR-APP-04'],
      content: `import 'package:${pkg}/${pkg}.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const sample = Product(
    id: 1,
    title: 'Studio Headphones',
    description: 'Reference item',
    price: 129.99,
    thumbnailUrl: '',
    category: 'audio',
  );

  group('FR-APP-04 ProductCard golden', () {
    testWidgets(
      'matches light LTR golden',
      skip: true,
      (tester) async {
        await tester.pumpWidget(
          const MaterialApp(
            home: Scaffold(body: ProductCard(product: sample)),
          ),
        );
        await expectLater(
          find.byType(ProductCard),
          matchesGoldenFile('goldens/product_card_en_ltr.png'),
        );
      },
    );${
      config.includeArabicRtl
        ? `

    testWidgets(
      'matches light Arabic RTL golden',
      skip: true,
      (tester) async {
        await tester.pumpWidget(
          const Directionality(
            textDirection: TextDirection.rtl,
            child: MaterialApp(
              home: Scaffold(body: ProductCard(product: sample)),
            ),
          ),
        );
        await expectLater(
          find.byType(ProductCard),
          matchesGoldenFile('goldens/product_card_ar_rtl.png'),
        );
      },
    );`
        : ''
    }
  });
}
`,
    });
  }

  return files;
}
