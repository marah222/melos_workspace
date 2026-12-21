import 'package:feature_catalog/src/data/dto/product_dto.dart';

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
