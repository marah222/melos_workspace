import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_catalog/src/data/datasources/catalog_local_data_source.dart';
import 'package:feature_catalog/src/data/datasources/catalog_remote_data_source.dart';
import 'package:feature_catalog/src/data/dto/product_dto.dart';
import 'package:feature_catalog/src/data/dto/product_page_dto.dart';
import 'package:feature_catalog/src/data/repository_impl/catalog_repository_impl.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockRemote extends Mock implements CatalogRemoteDataSource {}
class _MockLocal extends Mock implements CatalogLocalDataSource {}

void main() {
  late _MockRemote remote;
  late _MockLocal local;
  late CatalogRepositoryImpl repo;

  const samplePage = ProductPageDto(
    products: [
      ProductDto(
        id: 1,
        title: 'Cached Phone',
        description: 'Offline item',
        price: 199,
        thumbnail: '',
        category: 'phones',
      ),
    ],
    total: 40,
    skip: 0,
    limit: 20,
  );

  setUp(() {
    remote = _MockRemote();
    local = _MockLocal();
    repo = CatalogRepositoryImpl(remoteDataSource: remote, localDataSource: local);
  });

  group('FR-CAT-04 / FR-CAT-05 CatalogRepositoryImpl', () {
    test('writes page 1 to cache on successful remote fetch', () async {
      when(() => remote.fetchProducts(skip: 0)).thenAnswer((_) async => samplePage);
      when(() => local.cacheFirstPage(samplePage)).thenAnswer((_) async {});

      final result = await repo.getProducts(skip: 0);

      expect(result, isA<Ok<ProductPage>>());
      expect((result as Ok<ProductPage>).value.fromCache, isFalse);
      verify(() => local.cacheFirstPage(samplePage)).called(1);
    });

    test('falls back to cached page 1 with fromCache=true on NetworkFailure', () async {
      when(() => remote.fetchProducts(skip: 0)).thenThrow(
        DioException(
          requestOptions: RequestOptions(path: '/products'),
          type: DioExceptionType.connectionError,
        ),
      );
      when(() => local.readFirstPage()).thenAnswer((_) async => samplePage);

      final result = await repo.getProducts(skip: 0);

      expect(result, isA<Ok<ProductPage>>());
      final page = (result as Ok<ProductPage>).value;
      expect(page.fromCache, isTrue);
      expect(page.hasMore, isFalse);
    });
  });
}
