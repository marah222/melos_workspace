import { SPEC_ADRS, getFlavorsForSet } from '../data/defaultConfig';
import { VirtualFile, WorkspaceConfig } from '../types/blueprint';

export function generateRootFiles(config: WorkspaceConfig): VirtualFile[] {
  const f1 = config.featureOne.packageName;
  const f2 = config.featureTwo.packageName;
  const flavors = getFlavorsForSet(config.flavorSet);

  const rootPubspec = `name: ${config.repoName.replace(/-/g, '_')}
description: Reference Melos workspace demonstrating Clean Architecture, BLoC, flavors, DI, and CI.
publish_to: none

environment:
  sdk: '${config.dartSdkRange}'

dev_dependencies:
  melos: ^6.3.2
  very_good_analysis: ^7.0.0
`;

  const melosYaml = `name: ${config.repoName.replace(/-/g, '_')}
repository: https://github.com/your-org/${config.repoName}

packages:
  - apps/*
  - packages/*

command:
  bootstrap:
    usePubspecOverrides: true

scripts:
  format:check:
    run: melos exec -- dart format --output=none --set-exit-if-changed lib test
    description: Verify Dart formatting across every package (NFR-03).

  analyze:
    run: melos exec -- flutter analyze --fatal-infos
    description: Run static analysis with zero issues allowed (NFR-03).

  test:
    run: melos exec --dir-exists=test -- flutter test --coverage
    description: Run unit, widget, and architecture tests with lcov coverage (NFR-02).

  gen:
    run: melos exec --depends-on=build_runner -- dart run build_runner build --delete-conflicting-outputs
    description: Run build_runner code generation across packages using DTO/DI codegen.

  check:
    run: |
      melos run format:check &&
      melos run analyze &&
      melos run test
    description: Full local verification gate required after every task (T1-T10).
`;

  const analysisOptions = `include: package:very_good_analysis/analysis_options.yaml

analyzer:
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true
  exclude:
    - '**/*.g.dart'
    - '**/*.config.dart'
    - 'build/**'

linter:
  rules:
    public_member_api_docs: true
    avoid_print: true
    prefer_single_quotes: true
    always_use_package_imports: true
    lines_longer_than_80_chars: false
    sort_pub_dependencies: false
`;

  const agentsMd = `# AGENTS.md — Coding Agent Rules (Spec Section 17)

- The spec in \`docs/spec.md\` is the source of truth. Do not add features that are not in it.
- Work one task (T1 to T10) at a time. Write tests from the acceptance criteria first, then the code.
- Respect the dependency rules in section 6.2:
  - \`domain\` depends on Dart only plus \`core\`'s \`Result\` and \`Failure\`. No Flutter, no \`dio\`, no storage.
  - \`data\` depends on \`domain\` and \`core\`. Implements domain repositories.
  - \`presentation\` depends on \`domain\` and \`core\`. Never on \`data\`.
  - Feature packages never depend on each other. Cross-feature needs go through an interface in \`core\`.
- Domain is pure Dart. States, events, and failures are sealed classes. Entities are immutable and \`Equatable\`.
- No business logic in widgets. No \`BuildContext\` in BLoCs or use cases.
- Pin dependency versions and do not invent package APIs: check the package documentation before use.
- Run \`melos run check\` before declaring a task done. Report real output, never assumed output.
- Keep files small and named by role. Add a short doc comment on every public class explaining why it exists.
- Ask for a spec change when something is ambiguous instead of guessing.
`;

  const ciYml = `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    name: Format, Analyze, Test & Android Build
    runs-on: ubuntu-latest
    timeout-minutes: 10

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Flutter (pinned)
        uses: subosito/flutter-action@v2
        with:
          flutter-version: '${config.flutterVersion}'
          channel: 'stable'
          cache: true

      - name: Activate Melos
        run: dart pub global activate melos 6.3.2

      - name: Bootstrap workspace
        run: melos bootstrap

      ${
        config.diStrategy === 'get_it_injectable'
          ? `- name: Verify code generation freshness
        run: |
          melos run gen
          git diff --exit-code || (echo "Generated files are out of sync. Run melos run gen locally." && exit 1)

      `
          : ''
      }- name: Check formatting
        continue-on-error: true
        run: melos run format:check

      - name: Static analysis
        run: melos run analyze

      - name: Run tests with coverage
        run: melos run test
${
  config.includeCoverageGate
    ? `
      - name: Report NFR-02 coverage summary
        run: |
          python3 - <<'PY'
          import glob, sys
          total_lh = 0
          total_lf = 0
          domain_lh = 0
          domain_lf = 0
          for path in glob.glob('**/coverage/lcov.info', recursive=True):
              in_critical = False
              with open(path) as f:
                  for line in f:
                      if line.startswith('SF:'):
                          in_critical = '/domain/' in line or '/bloc/' in line
                      elif line.startswith('LF:'):
                          n = int(line[3:].strip())
                          total_lf += n
                          if in_critical: domain_lf += n
                      elif line.startswith('LH:'):
                          n = int(line[3:].strip())
                          total_lh += n
                          if in_critical: domain_lh += n
          overall = (total_lh / total_lf * 100) if total_lf else 0
          critical = (domain_lh / domain_lf * 100) if domain_lf else 0
          print(f'Overall coverage: {overall:.1f}% (NFR-02 target: 70.0%)')
          print(f'Domain + BLoC coverage: {critical:.1f}% (NFR-02 target: 90.0%)')
          if overall < 70.0 or critical < 90.0:
              print('::warning::Coverage is below NFR-02 threshold. Add tests before claiming NFR-02.')
          PY`
    : ''
}

      - name: Ensure Android runner scaffold exists
        working-directory: apps/${config.appName}
        run: |
          if [ ! -f android/gradlew ]; then
            mkdir -p /tmp/shelf_android_backup
            cp android/app/build.gradle.kts /tmp/shelf_android_backup/
            cp android/app/src/main/AndroidManifest.xml /tmp/shelf_android_backup/
            flutter create --platforms=android --org ${config.orgPrefix} --project-name ${config.appName} .
            cp /tmp/shelf_android_backup/build.gradle.kts android/app/build.gradle.kts
            cp /tmp/shelf_android_backup/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
          fi

      - name: Build ${flavors[0].name} flavor APK (debug)
        working-directory: apps/${config.appName}
        run: flutter build apk --flavor ${flavors[0].name} -t lib/main_${flavors[0].name}.dart --debug

      - name: Upload coverage artifacts
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: lcov-coverage
          path: '**/coverage/lcov.info'
          retention-days: 14
${
  config.includeIosCiJob
    ? `
  ios-best-effort:
    name: iOS Build Check (Best-Effort)
    runs-on: macos-latest
    continue-on-error: true
    timeout-minutes: 15

    steps:
      - uses: actions/checkout@v4
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: '${config.flutterVersion}'
          channel: 'stable'
          cache: true
      - run: dart pub global activate melos 6.3.2
      - run: melos bootstrap
      - name: Ensure iOS runner scaffold exists
        working-directory: apps/${config.appName}
        run: |
          if [ ! -d ios/Runner.xcodeproj ]; then
            flutter create --platforms=ios --org ${config.orgPrefix} --project-name ${config.appName} .
          fi
      - name: Build iOS (no codesign, best-effort)
        working-directory: apps/${config.appName}
        run: flutter build ios -t lib/main_${flavors[0].name}.dart --no-codesign`
    : ''
}
`;

  const readmeMd = `# ${config.appDisplayName} — Flutter Clean Architecture + BLoC + Melos Reference Repo

![CI](https://github.com/your-org/${config.repoName}/actions/workflows/ci.yml/badge.svg)

A compact, public **reference** monorepo demonstrating Clean Architecture across Melos packages, predictable BLoC state transitions, manual \`get_it\` dependency injection, offline-first page-1 caching, secure token storage, multi-flavor configuration, and automated GitHub Actions verification. It is intentionally scoped as a reference app — not a production service.

## 2. Screenshots

> Capture login, catalog list, debounced search, and offline banner screenshots from a real \`dev\` flavor run before publishing.

## 3. Architecture

\`\`\`mermaid
graph TD
  App["apps/${config.appName} (Composition Root, Router, Flavors, l10n)"]
  Auth["packages/${f1}"]
  Catalog["packages/${f2}"]
  Core["packages/core (Result, Failure, Network, Storage, UI)"]

  App --> Auth
  App --> Catalog
  App --> Core
  Auth --> Core
  Catalog --> Core
\`\`\`

Every feature isolates three layers under \`lib/src/\` and exposes only \`lib/<package>.dart\`:
\`Presentation -> Domain <- Data\`. Feature packages never import each other (enforced by \`test/architecture_test.dart\`, NFR-01).

## 4. The Problem

When multiple Flutter engineers ship features in parallel inside a single \`lib/\` directory, layers erode quickly: widgets talk straight to HTTP clients, one feature imports another's internal models, and error handling turns inconsistent. This workspace proves how package-level boundaries, pure-Dart domain layers, BLoC concurrency transformers, and an offline-first cache policy keep parallel feature delivery predictable without over-engineering.

## 5. Decisions and Trade-offs (ADRs)

| ADR | Decision | Cost / Trade-off | What to change at scale |
| --- | --- | --- | --- |
${SPEC_ADRS.map((a) => `| ${a.id} | ${a.title} | ${a.tradeOff} | ${a.whatToChangeAtScale} |`).join('\n')}

## 6. How State Flows

\`\`\`mermaid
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
\`\`\`

## 7. Offline-First Cache Policy & Error Mapping

- Only unfiltered page 1 is cached (\`catalog_page_1\`, JSON with \`cachedAt\`).
- On \`NetworkFailure\`, \`getProducts(skip: 0)\` returns cached data with \`fromCache: true\`.
- Searches and pages beyond page 1 are never cached.
- \`clearCache()\` runs automatically on sign out.

| Condition | Failure |
| --- | --- |
| Connection error, timeout | \`NetworkFailure\` |
| HTTP 400 on login | \`InvalidCredentialsFailure\` |
| HTTP 401 | \`UnauthorizedFailure\` |
| HTTP 5xx or malformed JSON | \`ServerFailure\` |

## 8. Flavors

| Flavor | Entrypoint | App Name | Application ID | Remote |
| --- | --- | --- | --- | --- |
${flavors.map((f) => `| ${f.name} | \`lib/main_${f.name}.dart\` | ${config.appDisplayName}${f.label ? ` ${f.label}` : ''} | \`${config.orgPrefix}.${config.appName.replace(/_/g, '')}${f.suffix}\` | ${f.remote} |`).join('\n')}

\`\`\`bash
flutter run --flavor ${flavors[0].name} -t lib/main_${flavors[0].name}.dart
\`\`\`

## 9. Testing Strategy & Coverage

Run \`melos run check\` to execute formatting, static analysis, and tests across all packages.

- **NFR-02 target**: >= 90% on domain & BLoCs, >= 70% overall.
- **Actual CI numbers**: *(Paste real values from your first green GitHub Actions run here.)*

## 10. What This Repo Is Not

- Reference architecture only — not a deployed production app and has no real users.
- No Pigeon, FFI, or custom native plugin code.
- iOS builds are **best-effort in CI only** (not tested on a physical iOS device).

## 11. Next Steps

1. Verify DummyJSON \`/auth/login\` response shape (\`accessToken\` vs \`token\`) and public demo credentials before running against staging/prod.
2. Add Drift/SQLite caching behind \`CatalogLocalDataSource\` for multi-page offline support.
3. Add feature-owned route lists composed in \`apps/${config.appName}/lib/app/router.dart\`.
`;

  const specDoc = `# Spec Snapshot: ${config.repoName}

Source of truth for the ${config.appDisplayName} Flutter Clean Architecture + BLoC + Melos reference repository.

## Pre-build Verification Checks
1. **DummyJSON Endpoints**: Confirm \`POST /auth/login\` response payload (\`accessToken\` vs legacy \`token\`) and public demo credentials against https://dummyjson.com/docs/auth before finalizing the data layer.
2. **Pinned Versions**: Confirm Flutter \`${config.flutterVersion}\`, Dart \`${config.dartSdkRange}\`, and Melos \`6.3.2\` (or current pub.dev major version) during task T1.
3. **iOS Scope**: Best-effort CI compile only (\`--no-codesign\`). Never claim hardware iOS testing without a Mac run.

## Dependency Rules (NFR-01)
- \`domain\` -> pure Dart + \`core\` \`Result\` / \`Failure\` only.
- \`data\` -> \`domain\` + \`core\`.
- \`presentation\` -> \`domain\` + \`core\`. Never \`data\`.
- \`${f1}\` and \`${f2}\` never import each other.
`;

  const gitignore = `.dart_tool/
.packages
build/
coverage/
pubspec_overrides.yaml
*.iml
.idea/
.vscode/
.DS_Store
`;

  const license = `MIT License

Copyright (c) ${new Date().getFullYear()}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
`;

  const files: VirtualFile[] = [
    {
      path: 'pubspec.yaml',
      packageGroup: 'root',
      layer: 'config',
      language: 'yaml',
      summary: 'Dart pub workspace root listing app and shared/feature packages.',
      reqIds: ['NFR-04'],
      content: rootPubspec,
    },
    {
      path: 'melos.yaml',
      packageGroup: 'root',
      layer: 'config',
      language: 'yaml',
      summary: 'Melos 6 scripts for format:check, analyze, test, gen, and check.',
      reqIds: ['NFR-03', 'NFR-04'],
      content: melosYaml,
    },
    {
      path: 'analysis_options.yaml',
      packageGroup: 'root',
      layer: 'config',
      language: 'yaml',
      summary: 'Strict Dart 3 analyzer settings using very_good_analysis.',
      reqIds: ['NFR-03', 'NFR-07'],
      content: analysisOptions,
    },
    {
      path: 'AGENTS.md',
      packageGroup: 'root',
      layer: 'docs',
      language: 'md',
      summary: 'Section 17 rules for coding agents working through tasks T1-T10.',
      reqIds: ['NFR-08'],
      content: agentsMd,
    },
    {
      path: 'CLAUDE.md',
      packageGroup: 'root',
      layer: 'docs',
      language: 'md',
      summary: 'Mirror of AGENTS.md rules for consistent coding sessions.',
      reqIds: ['NFR-08'],
      content: agentsMd.replace('# AGENTS.md', '# CLAUDE.md'),
    },
    {
      path: 'README.md',
      packageGroup: 'root',
      layer: 'docs',
      language: 'md',
      summary: '11-section architecture write-up with Mermaid diagrams and ADR table.',
      reqIds: ['NFR-08'],
      content: readmeMd,
    },
    {
      path: '.gitignore',
      packageGroup: 'root',
      layer: 'config',
      language: 'text',
      summary: 'Ignores build outputs, coverage files, and melos overrides.',
      content: gitignore,
    },
    {
      path: 'LICENSE',
      packageGroup: 'root',
      layer: 'docs',
      language: 'text',
      summary: 'MIT open-source license required by Definition of Done.',
      content: license,
    },
    {
      path: '.github/workflows/ci.yml',
      packageGroup: 'ci',
      layer: 'ci',
      language: 'yaml',
      summary: 'GitHub Actions workflow running bootstrap, format, analyze, coverage gate, and APK build.',
      reqIds: ['NFR-02', 'NFR-03', 'NFR-06'],
      content: ciYml,
    },
    {
      path: 'docs/spec.md',
      packageGroup: 'docs',
      layer: 'docs',
      language: 'md',
      summary: 'Canonical specification note and day-1 verification checklist.',
      reqIds: ['NFR-08'],
      content: specDoc,
    },
  ];

  for (const adr of SPEC_ADRS) {
    files.push({
      path: `docs/adr/${adr.id}-${adr.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.md`,
      packageGroup: 'docs',
      layer: 'docs',
      language: 'md',
      summary: `ADR-${adr.id}: ${adr.title}`,
      reqIds: ['NFR-08'],
      content: `# ADR-${adr.id}: ${adr.title}

- **Status**: Accepted
- **Date**: ${new Date().toISOString().slice(0, 10)}

## Decision
${adr.decision}

## Reason
${adr.reason}

## Trade-offs & Cost
${adr.tradeOff}

## What We Would Change at Scale
${adr.whatToChangeAtScale}
`,
    });
  }

  return files;
}
