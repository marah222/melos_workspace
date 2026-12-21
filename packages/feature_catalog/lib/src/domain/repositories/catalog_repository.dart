import 'package:core/core.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';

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
