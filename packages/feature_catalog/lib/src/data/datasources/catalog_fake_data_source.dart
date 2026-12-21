import 'package:dio/dio.dart';
import 'package:feature_catalog/src/data/datasources/catalog_remote_data_source.dart';
import 'package:feature_catalog/src/data/dto/product_dto.dart';
import 'package:feature_catalog/src/data/dto/product_page_dto.dart';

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
      title: index.isEven ? 'Wireless Phone ${index + 1}' : 'Studio Headphones ${index + 1}',
      description: 'Reference item ${index + 1} generated locally for dev flavor.',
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
