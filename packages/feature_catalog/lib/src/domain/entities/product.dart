import 'package:equatable/equatable.dart';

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
