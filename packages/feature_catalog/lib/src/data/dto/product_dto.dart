/// Network DTO representing a single product returned by /products.
class ProductDto {
  /// Creates a [ProductDto].
  const ProductDto({
    required this.id,
    required this.title,
    required this.description,
    required this.price,
    required this.thumbnail,
    required this.category,
  });

  /// Parses JSON strictly, throwing [FormatException] on invalid payloads.
  factory ProductDto.fromJson(Map<String, dynamic> json) {
    final id = json['id'];
    final title = json['title'];
    final price = json['price'];
    if (id is! int || title is! String || price is! num) {
      throw const FormatException('Malformed product DTO.');
    }
    return ProductDto(
      id: id,
      title: title,
      description: (json['description'] as String?) ?? '',
      price: price.toDouble(),
      thumbnail: (json['thumbnail'] as String?) ?? '',
      category: (json['category'] as String?) ?? 'general',
    );
  }

  /// Product identifier.
  final int id;

  /// Product title.
  final String title;

  /// Product description.
  final String description;

  /// Product price.
  final double price;

  /// Product thumbnail URL.
  final String thumbnail;

  /// Product category name.
  final String category;

  /// Serializes this DTO to JSON for local caching.
  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'description': description,
        'price': price,
        'thumbnail': thumbnail,
        'category': category,
      };
}
