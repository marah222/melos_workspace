# Spec Snapshot: flutter-clean-bloc-reference

Source of truth for the Shelf Flutter Clean Architecture + BLoC + Melos reference repository.

## Pre-build Verification Checks
1. **DummyJSON Endpoints**: Confirm `POST /auth/login` response payload (`accessToken` vs legacy `token`) and public demo credentials against https://dummyjson.com/docs/auth before finalizing the data layer.
2. **Pinned Versions**: Confirm Flutter `3.29.0`, Dart `^3.7.0`, and Melos `6.3.2` (or current pub.dev major version) during task T1.
3. **iOS Scope**: Best-effort CI compile only (`--no-codesign`). Never claim hardware iOS testing without a Mac run.

## Dependency Rules (NFR-01)
- `domain` -> pure Dart + `core` `Result` / `Failure` only.
- `data` -> `domain` + `core`.
- `presentation` -> `domain` + `core`. Never `data`.
- `feature_auth` and `feature_catalog` never import each other.
