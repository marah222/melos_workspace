# ADR-0007: Cache behind CatalogLocalDataSource

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Hide SharedPreferences JSON caching for page 1 behind a local data source interface.

## Reason
Swapping to Drift/Isar/SQLite later touches only the data layer, never domain or BLoC.

## Trade-offs & Cost
Single-key JSON cache suits only page 1 of an unfiltered catalog (no offline search or multi-page merge).

## What We Would Change at Scale
Move to Drift SQLite with TTL metadata and incremental sync once offline mutations or multi-page browsing are needed.
