import 'package:feature_catalog/src/domain/repositories/catalog_repository.dart';

/// Deletes the cached page-1 catalog snapshot when signing out.
class ClearCatalogCache {
  /// Creates a [ClearCatalogCache] use case.
  const ClearCatalogCache(this._repository);

  final CatalogRepository _repository;

  /// Clears stored catalog cache data.
  Future<void> call() => _repository.clearCache();
}
