import 'package:core/core.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';
import 'package:feature_catalog/src/domain/repositories/catalog_repository.dart';

/// Fetches a paginated slice of catalog products.
class GetProducts {
  /// Creates a [GetProducts] use case.
  const GetProducts(this._repository);

  final CatalogRepository _repository;

  /// Executes the page fetch.
  Future<Result<ProductPage>> call({required int skip, int limit = 20}) =>
      _repository.getProducts(skip: skip, limit: limit);
}
