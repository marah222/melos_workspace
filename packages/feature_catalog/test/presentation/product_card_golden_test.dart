import 'package:feature_catalog/feature_catalog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const sample = Product(
    id: 1,
    title: 'Studio Headphones',
    description: 'Reference item',
    price: 129.99,
    thumbnailUrl: '',
    category: 'audio',
  );

  group('FR-APP-04 ProductCard golden', () {
    testWidgets(
      'matches light LTR golden',
      skip: true,
      (tester) async {
        await tester.pumpWidget(
          const MaterialApp(
            home: Scaffold(body: ProductCard(product: sample)),
          ),
        );
        await expectLater(
          find.byType(ProductCard),
          matchesGoldenFile('goldens/product_card_en_ltr.png'),
        );
      },
    );

    testWidgets(
      'matches light Arabic RTL golden',
      skip: true,
      (tester) async {
        await tester.pumpWidget(
          const Directionality(
            textDirection: TextDirection.rtl,
            child: MaterialApp(
              home: Scaffold(body: ProductCard(product: sample)),
            ),
          ),
        );
        await expectLater(
          find.byType(ProductCard),
          matchesGoldenFile('goldens/product_card_ar_rtl.png'),
        );
      },
    );
  });
}
