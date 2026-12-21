import 'package:equatable/equatable.dart';

/// Base sealed class for events handled by [CatalogBloc].
sealed class CatalogEvent extends Equatable {
  const CatalogEvent();

  @override
  List<Object?> get props => const [];
}

/// Dispatched when the catalog screen first opens.
final class CatalogStarted extends CatalogEvent {
  /// Creates a [CatalogStarted] event.
  const CatalogStarted();
}

/// Dispatched when the user scrolls near the end of the list.
final class CatalogLoadMoreRequested extends CatalogEvent {
  /// Creates a [CatalogLoadMoreRequested] event.
  const CatalogLoadMoreRequested();
}

/// Dispatched on pull-to-refresh.
final class CatalogRefreshed extends CatalogEvent {
  /// Creates a [CatalogRefreshed] event.
  const CatalogRefreshed();
}

/// Dispatched on every search input change (debounced 400ms).
final class CatalogQueryChanged extends CatalogEvent {
  /// Creates a [CatalogQueryChanged] event.
  const CatalogQueryChanged(this.query);

  /// Current raw search text.
  final String query;

  @override
  List<Object?> get props => [query];
}

/// Dispatched when the user taps Retry after a failure.
final class CatalogRetryRequested extends CatalogEvent {
  /// Creates a [CatalogRetryRequested] event.
  const CatalogRetryRequested();
}
