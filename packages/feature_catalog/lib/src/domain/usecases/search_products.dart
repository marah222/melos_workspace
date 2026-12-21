import 'package:core/core.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';
import 'package:feature_catalog/src/domain/repositories/catalog_repository.dart';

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
