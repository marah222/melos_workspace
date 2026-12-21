# ADR-0002: Three layers per feature

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Each feature package separates domain, data, and presentation under lib/src/ with one public barrel file.

## Reason
Keeps domain pure Dart and testable while allowing data sources to be swapped independently.

## Trade-offs & Cost
Requires explicit DTO-to-entity mappers and extra files for small CRUD screens.

## What We Would Change at Scale
Keep the three-layer split for business features; permit lighter presentation-only packages for static UI.
