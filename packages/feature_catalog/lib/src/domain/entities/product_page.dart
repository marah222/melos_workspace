import 'package:equatable/equatable.dart';
import 'package:feature_catalog/src/domain/entities/product.dart';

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
