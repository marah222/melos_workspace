import 'package:core/core.dart';
import 'package:equatable/equatable.dart';
import 'package:feature_catalog/src/domain/entities/product.dart';

/// High-level screen state for the catalog page.
enum CatalogStatus {
  /// Initial state before the first load starts.
  initial,

  /// First page load or search is currently in flight.
  loading,

  /// Products loaded successfully (online or from offline cache).
  success,

  /// Query succeeded with zero matching items.
  empty,

  /// Request failed with no cached fallback available.
  failure,
}

/// Immutable state snapshot emitted by [CatalogBloc].
class CatalogState extends Equatable {
  /// Creates a [CatalogState].
  const CatalogState({
    this.status = CatalogStatus.initial,
    this.items = const [],
    this.hasMore = false,
    this.isOffline = false,
    this.query = '',
    this.failure,
  });

  /// Current screen lifecycle status.
  final CatalogStatus status;

  /// Loaded products rendered in the list.
  final List<Product> items;

  /// True when scrolling can request another page.
  final bool hasMore;

  /// True when items were restored from the offline page-1 cache.
  final bool isOffline;

  /// Active search query (empty for unfiltered list).
  final String query;

  /// Last domain failure for one-shot listener or error view.
  final Failure? failure;

  /// Returns a new [CatalogState] with updated fields.
  CatalogState copyWith({
    CatalogStatus? status,
    List<Product>? items,
    bool? hasMore,
    bool? isOffline,
    String? query,
    Failure? failure,
    bool clearFailure = false,
  }) =>
      CatalogState(
        status: status ?? this.status,
        items: items ?? this.items,
        hasMore: hasMore ?? this.hasMore,
        isOffline: isOffline ?? this.isOffline,
        query: query ?? this.query,
        failure: clearFailure ? null : (failure ?? this.failure),
      );

  @override
  List<Object?> get props => [status, items, hasMore, isOffline, query, failure];
}
