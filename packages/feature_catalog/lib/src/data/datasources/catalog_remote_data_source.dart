import 'package:dio/dio.dart';
import 'package:feature_catalog/src/data/dto/product_page_dto.dart';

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
