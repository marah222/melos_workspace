# ADR-0005: get_it with manual registration modules

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Register dependencies via explicit registerAuthModule / registerCatalogModule functions in get_it.

## Reason
Zero codegen magic during onboarding and clear startup order (core -> auth -> catalog).

## Trade-offs & Cost
Missing registrations are caught at runtime instead of build_runner compile time.

## What We Would Change at Scale
Add a startup DI smoke test that resolves every top-level BLoC dependency in CI, or adopt injectable if graphs exceed ~60 bindings.
