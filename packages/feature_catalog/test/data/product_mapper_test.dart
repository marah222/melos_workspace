import 'package:feature_catalog/src/data/dto/product_dto.dart';
import 'package:feature_catalog/src/data/mappers/product_mapper.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('FR-CAT-01 ProductMapper', () {
    test('maps valid DTO to domain Product', () {
      const dto = ProductDto(
        id: 1,
        title: 'Phone',
        description: 'Demo phone',
        price: 299.5,
        thumbnail: 'https://example.com/p.png',
        category: 'phones',
      );
      final entity = productFromDto(dto);
      expect(entity.id, 1);
      expect(entity.title, 'Phone');
      expect(entity.price, 299.5);
    });

    test('throws FormatException for malformed JSON', () {
      expect(
        () => ProductDto.fromJson({'id': 'not-an-int'}),
        throwsFormatException,
      );
    });
  });
}
