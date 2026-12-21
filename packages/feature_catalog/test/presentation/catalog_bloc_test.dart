import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:feature_catalog/feature_catalog.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockGetProducts extends Mock implements GetProducts {}
class _MockSearchProducts extends Mock implements SearchProducts {}

void main() {
  late _MockGetProducts getProducts;
  late _MockSearchProducts searchProducts;

  const sampleProduct = Product(
    id: 1,
    title: 'Phone',
    description: 'Demo',
    price: 100,
    thumbnailUrl: '',
    category: 'phones',
  );

  setUp(() {
    getProducts = _MockGetProducts();
    searchProducts = _MockSearchProducts();
  });

  group('FR-CAT-01 / FR-CAT-03 / FR-CAT-06 CatalogBloc', () {
    blocTest<CatalogBloc, CatalogState>(
      'AC-04a debounces rapid typing and sends only the final query',
      build: () {
        when(() => searchProducts('phon', skip: 0)).thenAnswer(
          (_) async => const Ok(
            ProductPage(items: [sampleProduct], total: 1, skip: 0),
          ),
        );
        return CatalogBloc(
          getProducts: getProducts,
          searchProducts: searchProducts,
          searchDebounce: const Duration(milliseconds: 20),
        );
      },
      act: (bloc) {
        bloc
          ..add(const CatalogQueryChanged('ph'))
          ..add(const CatalogQueryChanged('pho'))
          ..add(const CatalogQueryChanged('phon'));
      },
      wait: const Duration(milliseconds: 80),
      verify: (_) {
        verify(() => searchProducts('phon', skip: 0)).called(1);
        verifyNever(() => searchProducts('ph', skip: 0));
      },
    );

    blocTest<CatalogBloc, CatalogState>(
      'AC-04b emits empty status when search returns zero items',
      build: () {
        when(() => searchProducts('zzz', skip: 0)).thenAnswer(
          (_) async => const Ok(
            ProductPage(items: [], total: 0, skip: 0),
          ),
        );
        return CatalogBloc(
          getProducts: getProducts,
          searchProducts: searchProducts,
          searchDebounce: Duration.zero,
        );
      },
      act: (bloc) => bloc.add(const CatalogQueryChanged('zzz')),
      expect: () => const [
        CatalogState(status: CatalogStatus.loading, query: 'zzz'),
        CatalogState(status: CatalogStatus.empty, query: 'zzz'),
      ],
    );
  });
}
