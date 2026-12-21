# ADR-0008: Flavors via entrypoints and Android productFlavors

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Use dedicated main_*.dart entrypoints passing AppConfig into bootstrap(config) alongside Android productFlavors.

## Reason
Explicit environment wiring without scattered kDebugMode branches; verifiable on Linux CI runners.

## Trade-offs & Cost
iOS schemes require Xcode verification on macOS hardware and remain best-effort in CI.

## What We Would Change at Scale
Pair entrypoints with --dart-define-from-file JSON configs and Fastlane lanes for automated Play/TestFlight signing.
