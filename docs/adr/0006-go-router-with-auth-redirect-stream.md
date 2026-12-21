# ADR-0006: go_router with auth redirect stream

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Drive GoRouter redirects declaratively via GoRouterRefreshStream(authBloc.stream).

## Reason
Single source of truth for auth guards and easy redirect matrix unit testing.

## Trade-offs & Cost
Route guards must handle AuthInitial cleanly so users do not flash the login screen on launch.

## What We Would Change at Scale
Extract route definitions per feature package so the app shell only composes route lists.
