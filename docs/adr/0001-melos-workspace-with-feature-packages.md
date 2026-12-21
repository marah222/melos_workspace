# ADR-0001: Melos workspace with feature packages

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Organize core, feature_auth, feature_catalog, and shelf_app inside a single Dart/Melos workspace.

## Reason
Compile-time package isolation, parallel team work, and scoped per-package test execution.

## Trade-offs & Cost
Adds upfront pubspec and workspace script maintenance compared to a single lib/ folder.

## What We Would Change at Scale
Add CODEOWNERS per package and path-filtered CI jobs once there are more than 6 feature packages.
