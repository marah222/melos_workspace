# ADR-0003: flutter_bloc with sealed events and states

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Use one BLoC per screen concern with Dart 3 sealed events/states and concurrency transformers.

## Reason
Predictable unidirectional flow, exhaustive switch statements, and built-in droppable/restartable testing.

## Trade-offs & Cost
More boilerplate than simple ValueNotifiers or Cubits for trivial local toggles.

## What We Would Change at Scale
Use Cubits for simple stateless forms and reserve full BLoCs for debounced search, pagination, and async orchestration.
