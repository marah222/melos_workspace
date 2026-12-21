import 'dart:convert';

import 'package:feature_catalog/src/data/dto/product_page_dto.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Local cache interface keeping storage swappable without touching domain.
abstract interface class CatalogLocalDataSource {
  /// Stores unfiltered page 1 with a cachedAt timestamp.
  Future<void> cacheFirstPage(ProductPageDto page);

  /// Reads the cached page 1 snapshot, or null when missing/corrupt.
  Future<ProductPageDto?> readFirstPage();

  /// Removes cached catalog data.
  Future<void> clear();
}

/// SharedPreferences implementation storing page 1 under catalog_page_1.
class SharedPrefsCatalogLocalDataSource implements CatalogLocalDataSource {
  /// Creates a [SharedPrefsCatalogLocalDataSource].
  const SharedPrefsCatalogLocalDataSource(this._prefs);

  /// Cache key defined in section 9 of the specification.
  static const String cacheKey = 'catalog_page_1';

  final SharedPreferences _prefs;

  @override
  Future<void> cacheFirstPage(ProductPageDto page) async {
    final envelope = <String, dynamic>{
      'cachedAt': DateTime.now().toUtc().toIso8601String(),
      'page': page.toJson(),
    };
    await _prefs.setString(cacheKey, jsonEncode(envelope));
  }

  @override
  Future<ProductPageDto?> readFirstPage() async {
    final raw = _prefs.getString(cacheKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final page = decoded['page'] as Map<String, dynamic>;
      return ProductPageDto.fromJson(page);
    } on Object {
      return null;
    }
  }

  @override
  Future<void> clear() async {
    await _prefs.remove(cacheKey);
  }
}
