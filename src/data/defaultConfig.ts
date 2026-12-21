import { AdrItem, TaskItem, TestMatrixRow, WorkspaceConfig } from '../types/blueprint';

export const DEFAULT_CONFIG: WorkspaceConfig = {
  repoName: 'flutter-clean-bloc-reference',
  appName: 'shelf_app',
  appDisplayName: 'Shelf',
  orgPrefix: 'com.example',
  flutterVersion: '3.29.0',
  dartSdkRange: '^3.7.0',
  diStrategy: 'get_it_manual',
  flavorSet: 'dev_staging_prod',
  featureOne: {
    packageName: 'feature_auth',
    label: 'Authentication',
    entityName: 'Session',
    summary: 'Sign in with validation, secure token storage, session restoration, and sign out.',
  },
  featureTwo: {
    packageName: 'feature_catalog',
    label: 'Catalog',
    entityName: 'Product',
    summary: 'Paginated product list, 400ms debounced search, offline-first cache, and retry states.',
  },
  includeArabicRtl: true,
  includeGoldenTest: true,
  includeCoverageGate: true,
  includeIosCiJob: true,
};

export function getFlavorsForSet(flavorSet: WorkspaceConfig['flavorSet']) {
  if (flavorSet === 'dev_prod') {
    return [
      { name: 'dev', label: 'Dev', suffix: '.dev', useFake: true, remote: 'Fake in-memory' },
      { name: 'prod', label: '', suffix: '', useFake: false, remote: 'DummyJSON API' },
    ];
  }
  if (flavorSet === 'local_qa_prod') {
    return [
      { name: 'local', label: 'Local', suffix: '.local', useFake: true, remote: 'Fake in-memory' },
      { name: 'qa', label: 'QA', suffix: '.qa', useFake: false, remote: 'DummyJSON API' },
      { name: 'prod', label: '', suffix: '', useFake: false, remote: 'DummyJSON API' },
    ];
  }
  return [
    { name: 'dev', label: 'Dev', suffix: '.dev', useFake: true, remote: 'Fake in-memory' },
    { name: 'staging', label: 'Staging', suffix: '.staging', useFake: false, remote: 'DummyJSON API' },
    { name: 'prod', label: '', suffix: '', useFake: false, remote: 'DummyJSON API' },
  ];
}

export const SPEC_TASKS: TaskItem[] = [
  {
    id: 'T1',
    title: 'Workspace',
    deliverable: 'Melos config, root pub workspace, lints, core skeleton, and empty feature packages.',
    doneWhen: 'Clean clone passes melos bootstrap and melos run check.',
    reqIds: ['NFR-03', 'NFR-04'],
    command: 'melos bootstrap && melos run check',
    targetGroup: 'root',
    targetLayer: 'config',
    phase: 'Day 1',
  },
  {
    id: 'T2',
    title: 'Core',
    deliverable: 'Sealed Result and Failure, Dio client, AuthInterceptor, storage interfaces, and AppConfig.',
    doneWhen: 'Unit tests for Dio-to-Failure error mapping pass.',
    reqIds: ['NFR-07', 'FR-AUTH-03'],
    command: 'melos exec --scope=core -- flutter test',
    targetGroup: 'core',
    targetLayer: 'data',
    phase: 'Day 1',
  },
  {
    id: 'T3',
    title: 'Auth domain and data',
    deliverable: 'Session entity, AuthRepository, 3 use cases, DTOs, mappers, and TokenStorage.',
    doneWhen: 'Use case, mapper, and repository tests pass with zero network calls.',
    reqIds: ['FR-AUTH-01', 'FR-AUTH-03', 'FR-AUTH-05'],
    command: 'melos exec --scope=feature_auth -- flutter test test/domain test/data',
    targetGroup: 'feature_one',
    targetLayer: 'domain',
    phase: 'Day 1',
  },
  {
    id: 'T4',
    title: 'Auth BLoC and UI',
    deliverable: 'AuthBloc with sealed states, login page validation, and GoRouter redirect guard.',
    doneWhen: 'UC-01, UC-02, and UC-06 acceptance tests pass.',
    reqIds: ['FR-AUTH-02', 'FR-AUTH-04', 'FR-AUTH-06', 'FR-APP-01'],
    command: 'melos exec --scope=feature_auth -- flutter test test/presentation',
    targetGroup: 'feature_one',
    targetLayer: 'presentation',
    phase: 'Day 1',
  },
  {
    id: 'T5',
    title: 'Catalog domain and data',
    deliverable: 'Product/ProductPage entities, use cases, DTOs, remote/local sources, and page-1 cache policy.',
    doneWhen: 'Cache-on-success and offline fallback tests pass.',
    reqIds: ['FR-CAT-01', 'FR-CAT-04', 'FR-CAT-05'],
    command: 'melos exec --scope=feature_catalog -- flutter test test/data',
    targetGroup: 'feature_two',
    targetLayer: 'data',
    phase: 'Day 1',
  },
  {
    id: 'T6',
    title: 'Catalog BLoC and UI',
    deliverable: 'CatalogBloc (droppable load-more, 400ms restartable search), list page, and offline banner.',
    doneWhen: 'UC-03, UC-04, UC-05, and UC-07 acceptance tests pass.',
    reqIds: ['FR-CAT-02', 'FR-CAT-03', 'FR-CAT-04', 'FR-CAT-06'],
    command: 'melos exec --scope=feature_catalog -- flutter test test/presentation',
    targetGroup: 'feature_two',
    targetLayer: 'presentation',
    phase: 'Day 1',
  },
  {
    id: 'T7',
    title: 'Flavors and DI',
    deliverable: 'Flavor entrypoints, AppConfig, Android productFlavors, get_it modules, and fake dev remote.',
    doneWhen: 'All configured flavors build and launch cleanly.',
    reqIds: ['FR-APP-02'],
    command: 'flutter run --flavor dev -t lib/main_dev.dart',
    targetGroup: 'app',
    targetLayer: 'flavors',
    phase: 'Day 2',
  },
  {
    id: 'T8',
    title: 'Quality',
    deliverable: 'NFR-01 import-rule architecture test, RTL golden card test, and en/ar localization files.',
    doneWhen: 'NFR-01 architecture test and FR-APP-04 RTL tests pass.',
    reqIds: ['NFR-01', 'FR-APP-04'],
    command: 'flutter test test/architecture_test.dart',
    targetGroup: 'app',
    targetLayer: 'test',
    phase: 'Day 2',
  },
  {
    id: 'T9',
    title: 'CI Workflow',
    deliverable: 'GitHub Actions ci.yml with bootstrap, format, analyze, coverage gate, and dev APK build.',
    doneWhen: 'CI workflow runs green on main and pull requests.',
    reqIds: ['NFR-02', 'NFR-06'],
    command: 'git add . && git commit -m "ci: add melos verification workflow" && git push',
    targetGroup: 'ci',
    targetLayer: 'ci',
    phase: 'Day 2',
  },
  {
    id: 'T10',
    title: 'Docs and ADRs',
    deliverable: 'All 8 ADRs in docs/adr/, spec snapshot, AGENTS.md rules, and 11-section README write-up.',
    doneWhen: 'Section 15 README checklist is complete with real CI coverage numbers.',
    reqIds: ['NFR-08'],
    command: 'grep -r "FR-CAT-04" .',
    targetGroup: 'docs',
    targetLayer: 'docs',
    phase: 'Day 2',
  },
];

export const SPEC_ADRS: AdrItem[] = [
  {
    id: '0001',
    title: 'Melos workspace with feature packages',
    decision: 'Organize core, feature_auth, feature_catalog, and shelf_app inside a single Dart/Melos workspace.',
    reason: 'Compile-time package isolation, parallel team work, and scoped per-package test execution.',
    tradeOff: 'Adds upfront pubspec and workspace script maintenance compared to a single lib/ folder.',
    whatToChangeAtScale: 'Add CODEOWNERS per package and path-filtered CI jobs once there are more than 6 feature packages.',
    targetGroup: 'root',
    targetLayer: 'config',
  },
  {
    id: '0002',
    title: 'Three layers per feature',
    decision: 'Each feature package separates domain, data, and presentation under lib/src/ with one public barrel file.',
    reason: 'Keeps domain pure Dart and testable while allowing data sources to be swapped independently.',
    tradeOff: 'Requires explicit DTO-to-entity mappers and extra files for small CRUD screens.',
    whatToChangeAtScale: 'Keep the three-layer split for business features; permit lighter presentation-only packages for static UI.',
    targetGroup: 'feature_one',
    targetLayer: 'domain',
  },
  {
    id: '0003',
    title: 'flutter_bloc with sealed events and states',
    decision: 'Use one BLoC per screen concern with Dart 3 sealed events/states and concurrency transformers.',
    reason: 'Predictable unidirectional flow, exhaustive switch statements, and built-in droppable/restartable testing.',
    tradeOff: 'More boilerplate than simple ValueNotifiers or Cubits for trivial local toggles.',
    whatToChangeAtScale: 'Use Cubits for simple stateless forms and reserve full BLoCs for debounced search, pagination, and async orchestration.',
    targetGroup: 'feature_two',
    targetLayer: 'presentation',
  },
  {
    id: '0004',
    title: 'Own sealed Result<T> and Failure',
    decision: 'Define lightweight Result<T> (Ok / Err) and sealed Failure hierarchy inside packages/core.',
    reason: 'Avoids external functional-programming dependencies and keeps error handling readable in interviews.',
    tradeOff: 'No built-in monad combinators like fold/flatMap chains unless added explicitly.',
    whatToChangeAtScale: 'Keep sealed Failure centralized and add structured error codes for analytics and Sentry grouping.',
    targetGroup: 'core',
    targetLayer: 'domain',
  },
  {
    id: '0005',
    title: 'get_it with manual registration modules',
    decision: 'Register dependencies via explicit registerAuthModule / registerCatalogModule functions in get_it.',
    reason: 'Zero codegen magic during onboarding and clear startup order (core -> auth -> catalog).',
    tradeOff: 'Missing registrations are caught at runtime instead of build_runner compile time.',
    whatToChangeAtScale: 'Add a startup DI smoke test that resolves every top-level BLoC dependency in CI, or adopt injectable if graphs exceed ~60 bindings.',
    targetGroup: 'app',
    targetLayer: 'di',
  },
  {
    id: '0006',
    title: 'go_router with auth redirect stream',
    decision: 'Drive GoRouter redirects declaratively via GoRouterRefreshStream(authBloc.stream).',
    reason: 'Single source of truth for auth guards and easy redirect matrix unit testing.',
    tradeOff: 'Route guards must handle AuthInitial cleanly so users do not flash the login screen on launch.',
    whatToChangeAtScale: 'Extract route definitions per feature package so the app shell only composes route lists.',
    targetGroup: 'app',
    targetLayer: 'di',
  },
  {
    id: '0007',
    title: 'Cache behind CatalogLocalDataSource',
    decision: 'Hide SharedPreferences JSON caching for page 1 behind a local data source interface.',
    reason: 'Swapping to Drift/Isar/SQLite later touches only the data layer, never domain or BLoC.',
    tradeOff: 'Single-key JSON cache suits only page 1 of an unfiltered catalog (no offline search or multi-page merge).',
    whatToChangeAtScale: 'Move to Drift SQLite with TTL metadata and incremental sync once offline mutations or multi-page browsing are needed.',
    targetGroup: 'feature_two',
    targetLayer: 'data',
  },
  {
    id: '0008',
    title: 'Flavors via entrypoints and Android productFlavors',
    decision: 'Use dedicated main_*.dart entrypoints passing AppConfig into bootstrap(config) alongside Android productFlavors.',
    reason: 'Explicit environment wiring without scattered kDebugMode branches; verifiable on Linux CI runners.',
    tradeOff: 'iOS schemes require Xcode verification on macOS hardware and remain best-effort in CI.',
    whatToChangeAtScale: 'Pair entrypoints with --dart-define-from-file JSON configs and Fastlane lanes for automated Play/TestFlight signing.',
    targetGroup: 'app',
    targetLayer: 'flavors',
  },
];

export const ERROR_MAPPING_ROWS = [
  { condition: 'Connection error, timeout', failure: 'NetworkFailure', behavior: 'Triggers offline page-1 cache fallback on catalog; retry banner otherwise.' },
  { condition: 'HTTP 400 on /auth/login', failure: 'InvalidCredentialsFailure', behavior: 'Shows clear inline error and keeps user on login screen.' },
  { condition: 'HTTP 401 Unauthorized', failure: 'UnauthorizedFailure', behavior: 'AuthInterceptor clears token and dispatches sign out.' },
  { condition: 'HTTP 5xx or malformed JSON', failure: 'ServerFailure', behavior: 'Displays error state with retry button; preserves existing items on load-more.' },
];

export function getTestMatrix(config: WorkspaceConfig): TestMatrixRow[] {
  const rows: TestMatrixRow[] = [
    {
      layer: 'Domain',
      tooling: 'test',
      whatIsTested: 'Use cases with fake repositories (no Flutter, no mocks required).',
      reqIds: ['FR-AUTH-01', 'FR-CAT-01'],
      targetGroup: 'feature_one',
      targetLayer: 'test',
      fileHint: `packages/${config.featureOne.packageName}/test/domain/sign_in_test.dart`,
    },
    {
      layer: 'Mappers',
      tooling: 'test',
      whatIsTested: 'DTO to domain entity mapping and malformed JSON failure handling.',
      reqIds: ['FR-CAT-01'],
      targetGroup: 'feature_two',
      targetLayer: 'test',
      fileHint: `packages/${config.featureTwo.packageName}/test/data/product_mapper_test.dart`,
    },
    {
      layer: 'Repositories',
      tooling: 'test, mocktail',
      whatIsTested: 'Cache-on-success, fallback to cache on NetworkFailure, Dio error mapping, secure token writes.',
      reqIds: ['FR-AUTH-03', 'FR-CAT-04', 'FR-CAT-05'],
      targetGroup: 'feature_two',
      targetLayer: 'test',
      fileHint: `packages/${config.featureTwo.packageName}/test/data/catalog_repository_impl_test.dart`,
    },
    {
      layer: 'BLoCs',
      tooling: 'bloc_test',
      whatIsTested: 'Every event state sequence, 400ms debounce, droppable load-more, restartable search, retry.',
      reqIds: ['FR-AUTH-02', 'FR-AUTH-05', 'FR-CAT-01', 'FR-CAT-02', 'FR-CAT-03', 'FR-CAT-06'],
      targetGroup: 'feature_two',
      targetLayer: 'test',
      fileHint: `packages/${config.featureTwo.packageName}/test/presentation/catalog_bloc_test.dart`,
    },
    {
      layer: 'Widgets',
      tooling: 'flutter_test',
      whatIsTested: 'Login validation errors, catalog loading, success, empty, error retry, and offline banner.',
      reqIds: ['FR-AUTH-02', 'FR-CAT-04', 'FR-CAT-05', 'FR-CAT-06'],
      targetGroup: 'feature_one',
      targetLayer: 'test',
      fileHint: `packages/${config.featureOne.packageName}/test/presentation/login_page_test.dart`,
    },
    {
      layer: 'Router',
      tooling: 'flutter_test',
      whatIsTested: 'Redirect matrix for AuthInitial, Unauthenticated, and Authenticated across /login and /catalog.',
      reqIds: ['FR-APP-01'],
      targetGroup: 'app',
      targetLayer: 'test',
      fileHint: `apps/${config.appName}/test/router_guard_test.dart`,
    },
    {
      layer: 'Architecture',
      tooling: 'test',
      whatIsTested: 'Scans lib/ imports to fail if domain imports Flutter/data/presentation or features cross-import.',
      reqIds: ['NFR-01'],
      targetGroup: 'app',
      targetLayer: 'test',
      fileHint: `apps/${config.appName}/test/architecture_test.dart`,
    },
  ];

  if (config.includeGoldenTest) {
    rows.splice(6, 0, {
      layer: 'Golden',
      tooling: 'flutter_test',
      whatIsTested: config.includeArabicRtl
        ? 'Product card golden snapshot in English LTR and Arabic RTL light theme.'
        : 'Product card golden snapshot in light theme.',
      reqIds: ['FR-APP-04'],
      targetGroup: 'feature_two',
      targetLayer: 'test',
      fileHint: `packages/${config.featureTwo.packageName}/test/presentation/product_card_golden_test.dart`,
    });
  }

  return rows;
}
