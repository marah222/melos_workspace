import 'package:bloc_concurrency/bloc_concurrency.dart';
import 'package:core/core.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:feature_catalog/src/domain/entities/product_page.dart';
import 'package:feature_catalog/src/domain/usecases/get_products.dart';
import 'package:feature_catalog/src/domain/usecases/search_products.dart';
import 'package:feature_catalog/src/presentation/bloc/catalog_event.dart';
import 'package:feature_catalog/src/presentation/bloc/catalog_state.dart';
import 'package:stream_transform/stream_transform.dart';

EventTransformer<E> _debounceRestartable<E>(Duration duration) =>
    (events, mapper) => restartable<E>().call(events.debounce(duration), mapper);

/// Manages catalog loading, pagination, 400ms debounced search, and offline state.
class CatalogBloc extends Bloc<CatalogEvent, CatalogState> {
  /// Creates a [CatalogBloc].
  CatalogBloc({
    required GetProducts getProducts,
    required SearchProducts searchProducts,
    Duration searchDebounce = const Duration(milliseconds: 400),
  })  : _getProducts = getProducts,
        _searchProducts = searchProducts,
        super(const CatalogState()) {
    on<CatalogStarted>(_onStarted);
    on<CatalogRefreshed>(_onRefreshed, transformer: droppable());
    on<CatalogLoadMoreRequested>(_onLoadMore, transformer: droppable());
    on<CatalogQueryChanged>(
      _onQueryChanged,
      transformer: _debounceRestartable(searchDebounce),
    );
    on<CatalogRetryRequested>(_onRetry);
  }

  final GetProducts _getProducts;
  final SearchProducts _searchProducts;

  Future<Result<ProductPage>> _fetchPage(String query, int skip) {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return _getProducts(skip: skip);
    }
    return _searchProducts(trimmed, skip: skip);
  }

  Future<void> _onStarted(CatalogStarted event, Emitter<CatalogState> emit) =>
      _loadFirstPage(state.query, emit);

  Future<void> _onRefreshed(
    CatalogRefreshed event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(state.query, emit);

  Future<void> _onQueryChanged(
    CatalogQueryChanged event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(event.query, emit);

  Future<void> _onRetry(
    CatalogRetryRequested event,
    Emitter<CatalogState> emit,
  ) =>
      _loadFirstPage(state.query, emit);

  Future<void> _loadFirstPage(String query, Emitter<CatalogState> emit) async {
    emit(state.copyWith(status: CatalogStatus.loading, query: query, clearFailure: true));
    final result = await _fetchPage(query, 0);
    switch (result) {
      case Ok(:final value):
        emit(
          state.copyWith(
            status: value.items.isEmpty ? CatalogStatus.empty : CatalogStatus.success,
            items: value.items,
            hasMore: value.hasMore,
            isOffline: value.fromCache,
            clearFailure: true,
          ),
        );
      case Err(:final failure):
        emit(
          state.copyWith(
            status: CatalogStatus.failure,
            failure: failure,
            hasMore: false,
            isOffline: false,
          ),
        );
    }
  }

  Future<void> _onLoadMore(
    CatalogLoadMoreRequested event,
    Emitter<CatalogState> emit,
  ) async {
    if (state.status != CatalogStatus.success || !state.hasMore || state.isOffline) {
      return;
    }
    final result = await _fetchPage(state.query, state.items.length);
    switch (result) {
      case Ok(:final value):
        emit(
          state.copyWith(
            items: [...state.items, ...value.items],
            hasMore: value.hasMore,
            isOffline: value.fromCache,
            clearFailure: true,
          ),
        );
      case Err(:final failure):
        // Preserve existing items when a load-more request fails (UC-07).
        emit(state.copyWith(failure: failure));
    }
  }
}
