import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_catalog/src/data/datasources/catalog_local_data_source.dart';
import 'package:feature_catalog/src/data/datasources/catalog_remote_data_source.dart';
import 'package:feature_catalog/src/data/mappers/product_mapper.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';
import 'package:feature_catalog/src/domain/repositories/catalog_repository.dart';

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
