# Shelf — Flutter Clean Architecture + BLoC + Melos Reference Repo

![CI](https://github.com/your-org/flutter-clean-bloc-reference/actions/workflows/ci.yml/badge.svg)

A compact, public **reference** monorepo demonstrating Clean Architecture across Melos packages, predictable BLoC state transitions, manual `get_it` dependency injection, offline-first page-1 caching, secure token storage, multi-flavor configuration, and automated GitHub Actions verification. It is intentionally scoped as a reference app — not a production service.

## 2. Screenshots

> Capture login, catalog list, debounced search, and offline banner screenshots from a real `dev` flavor run before publishing.

## 3. Architecture

```mermaid
graph TD
  App["apps/shelf_app (Composition Root, Router, Flavors, l10n)"]
  Auth["packages/feature_auth"]
  Catalog["packages/feature_catalog"]
  Core["packages/core (Result, Failure, Network, Storage, UI)"]

  App --> Auth
  App --> Catalog
  App --> Core
  Auth --> Core
  Catalog --> Core
```

Every feature isolates three layers under `lib/src/` and exposes only `lib/<package>.dart`:
`Presentation -> Domain <- Data`. Feature packages never import each other (enforced by `test/architecture_test.dart`, NFR-01).

## 4. The Problem

When multiple Flutter engineers ship features in parallel inside a single `lib/` directory, layers erode quickly: widgets talk straight to HTTP clients, one feature imports another's internal models, and error handling turns inconsistent. This workspace proves how package-level boundaries, pure-Dart domain layers, BLoC concurrency transformers, and an offline-first cache policy keep parallel feature delivery predictable without over-engineering.

## 5. Decisions and Trade-offs (ADRs)

| ADR | Decision | Cost / Trade-off | What to change at scale |
| --- | --- | --- | --- |
| 0001 | Melos workspace with feature packages | Adds upfront pubspec and workspace script maintenance compared to a single lib/ folder. | Add CODEOWNERS per package and path-filtered CI jobs once there are more than 6 feature packages. |
| 0002 | Three layers per feature | Requires explicit DTO-to-entity mappers and extra files for small CRUD screens. | Keep the three-layer split for business features; permit lighter presentation-only packages for static UI. |
| 0003 | flutter_bloc with sealed events and states | More boilerplate than simple ValueNotifiers or Cubits for trivial local toggles. | Use Cubits for simple stateless forms and reserve full BLoCs for debounced search, pagination, and async orchestration. |
| 0004 | Own sealed Result<T> and Failure | No built-in monad combinators like fold/flatMap chains unless added explicitly. | Keep sealed Failure centralized and add structured error codes for analytics and Sentry grouping. |
| 0005 | get_it with manual registration modules | Missing registrations are caught at runtime instead of build_runner compile time. | Add a startup DI smoke test that resolves every top-level BLoC dependency in CI, or adopt injectable if graphs exceed ~60 bindings. |
| 0006 | go_router with auth redirect stream | Route guards must handle AuthInitial cleanly so users do not flash the login screen on launch. | Extract route definitions per feature package so the app shell only composes route lists. |
| 0007 | Cache behind CatalogLocalDataSource | Single-key JSON cache suits only page 1 of an unfiltered catalog (no offline search or multi-page merge). | Move to Drift SQLite with TTL metadata and incremental sync once offline mutations or multi-page browsing are needed. |
| 0008 | Flavors via entrypoints and Android productFlavors | iOS schemes require Xcode verification on macOS hardware and remain best-effort in CI. | Pair entrypoints with --dart-define-from-file JSON configs and Fastlane lanes for automated Play/TestFlight signing. |

## 6. How State Flows

```mermaid
sequenceDiagram
  actor Sam
  participant UI as CatalogPage
  participant Bloc as CatalogBloc
  participant UC as GetProducts
  participant Repo as CatalogRepositoryImpl
  participant Net as RemoteDataSource
  participant Cache as LocalDataSource

  Sam->>UI: Opens catalog
  UI->>Bloc: CatalogStarted
  Bloc->>UC: call(skip: 0)
  UC->>Repo: getProducts(skip: 0)
  Repo->>Net: fetch page 1
  alt Success
    Net-->>Repo: ProductPageDto
    Repo->>Cache: write catalog_page_1
    Repo-->>UC: Ok(ProductPage)
  else NetworkFailure
    Net-->>Repo: NetworkFailure
    Repo->>Cache: read catalog_page_1
    Repo-->>UC: Ok(ProductPage(fromCache: true))
  end
  UC-->>Bloc: Result<ProductPage>
  Bloc-->>UI: CatalogState(status: success, isOffline: ...)
```

## 7. Offline-First Cache Policy & Error Mapping

- Only unfiltered page 1 is cached (`catalog_page_1`, JSON with `cachedAt`).
- On `NetworkFailure`, `getProducts(skip: 0)` returns cached data with `fromCache: true`.
- Searches and pages beyond page 1 are never cached.
- `clearCache()` runs automatically on sign out.

| Condition | Failure |
| --- | --- |
| Connection error, timeout | `NetworkFailure` |
| HTTP 400 on login | `InvalidCredentialsFailure` |
| HTTP 401 | `UnauthorizedFailure` |
| HTTP 5xx or malformed JSON | `ServerFailure` |

## 8. Flavors

| Flavor | Entrypoint | App Name | Application ID | Remote |
| --- | --- | --- | --- | --- |
| dev | `lib/main_dev.dart` | Shelf Dev | `com.example.shelfapp.dev` | Fake in-memory |
| staging | `lib/main_staging.dart` | Shelf Staging | `com.example.shelfapp.staging` | DummyJSON API |
| prod | `lib/main_prod.dart` | Shelf | `com.example.shelfapp` | DummyJSON API |

```bash
flutter run --flavor dev -t lib/main_dev.dart
```

## 9. Testing Strategy & Coverage

Run `melos run check` to execute formatting, static analysis, and tests across all packages.

- **NFR-02 target**: >= 90% on domain & BLoCs, >= 70% overall.
- **Actual CI numbers**: *(Paste real values from your first green GitHub Actions run here.)*

## 10. What This Repo Is Not

- Reference architecture only — not a deployed production app and has no real users.
- No Pigeon, FFI, or custom native plugin code.
- iOS builds are **best-effort in CI only** (not tested on a physical iOS device).

## 11. Next Steps

1. Verify DummyJSON `/auth/login` response shape (`accessToken` vs `token`) and public demo credentials before running against staging/prod.
2. Add Drift/SQLite caching behind `CatalogLocalDataSource` for multi-page offline support.
3. Add feature-owned route lists composed in `apps/shelf_app/lib/app/router.dart`.
