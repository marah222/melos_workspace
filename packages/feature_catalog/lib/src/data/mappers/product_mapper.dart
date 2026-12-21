import 'package:feature_catalog/src/data/dto/product_dto.dart';
import 'package:feature_catalog/src/data/dto/product_page_dto.dart';
import 'package:feature_catalog/src/domain/entities/product.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';

/// Converts a [ProductDto] into a domain [Product].
Product productFromDto(ProductDto dto) => Product(
      id: dto.id,
      title: dto.title,
      description: dto.description,
      price: dto.price,
      thumbnailUrl: dto.thumbnail,
      category: dto.category,
    );

/// Converts a [ProductPageDto] into a domain [ProductPage].
ProductPage productPageFromDto(ProductPageDto dto, {bool fromCache = false}) =>
    ProductPage(
      items: dto.products.map(productFromDto).toList(),
      total: dto.total,
      skip: dto.skip,
      fromCache: fromCache,
    );
