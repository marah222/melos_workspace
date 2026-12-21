import { RotateCcw } from 'lucide-react';
import { DiStrategy, FlavorSet, WorkspaceConfig } from '../types/blueprint';

interface ConfigureViewProps {
  config: WorkspaceConfig;
  fileCount: number;
  onChange: (next: WorkspaceConfig) => void;
  onReset: () => void;
}

const SNAKE_CASE_RE = /^[a-z][a-z0-9_]*$/;
const KEBAB_OR_SNAKE_RE = /^[a-z][a-z0-9_-]*$/;

export function ConfigureView({ config, fileCount, onChange, onReset }: ConfigureViewProps) {
  const repoValid = KEBAB_OR_SNAKE_RE.test(config.repoName);
  const appValid = SNAKE_CASE_RE.test(config.appName);
  const f1Valid = SNAKE_CASE_RE.test(config.featureOne.packageName);
  const f2Valid =
    SNAKE_CASE_RE.test(config.featureTwo.packageName) &&
    config.featureTwo.packageName !== config.featureOne.packageName;

  const updateField = <K extends keyof WorkspaceConfig>(key: K, value: WorkspaceConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-ink-muted">
            Live blueprint settings · {fileCount} files generated in memory
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            Configure workspace
          </h1>
          <p className="text-sm text-ink-secondary">
            Defaults match the attached Shelf reference spec. Changes immediately regenerate every
            Dart file, pubspec, Android flavor block, test, ADR, and GitHub Actions workflow.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset to spec defaults</span>
        </button>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-5 rounded-lg border border-line bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Workspace identity</h2>

          <div className="space-y-1.5">
            <label htmlFor="repoName" className="block text-xs font-medium text-ink-secondary">
              Repository name
            </label>
            <input
              id="repoName"
              type="text"
              value={config.repoName}
              onChange={(e) => updateField('repoName', e.target.value.trim().toLowerCase())}
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink transition-colors focus:border-cobalt focus:bg-surface focus:outline-none"
            />
            {!repoValid && (
              <p className="text-xs text-red-700">Use lowercase letters, numbers, hyphens, or underscores.</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="appName" className="block text-xs font-medium text-ink-secondary">
                App package name
              </label>
              <input
                id="appName"
                type="text"
                value={config.appName}
                onChange={(e) => updateField('appName', e.target.value.trim().toLowerCase())}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
              />
              {!appValid && <p className="text-xs text-red-700">Must be valid Dart snake_case.</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="appDisplayName" className="block text-xs font-medium text-ink-secondary">
                Display name
              </label>
              <input
                id="appDisplayName"
                type="text"
                value={config.appDisplayName}
                onChange={(e) => updateField('appDisplayName', e.target.value)}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="orgPrefix" className="block text-xs font-medium text-ink-secondary">
                Android org prefix
              </label>
              <input
                id="orgPrefix"
                type="text"
                value={config.orgPrefix}
                onChange={(e) => updateField('orgPrefix', e.target.value.trim())}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="flutterVersion" className="block text-xs font-medium text-ink-secondary">
                Pinned Flutter SDK (CI)
              </label>
              <input
                id="flutterVersion"
                type="text"
                value={config.flutterVersion}
                onChange={(e) => updateField('flutterVersion', e.target.value.trim())}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-lg border border-line bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Feature packages</h2>

          <div className="space-y-1.5">
            <label htmlFor="f1" className="block text-xs font-medium text-ink-secondary">
              Feature package 1 (Authentication)
            </label>
            <input
              id="f1"
              type="text"
              value={config.featureOne.packageName}
              onChange={(e) =>
                updateField('featureOne', {
                  ...config.featureOne,
                  packageName: e.target.value.trim().toLowerCase(),
                })
              }
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
            />
            {!f1Valid && <p className="text-xs text-red-700">Must be valid Dart snake_case.</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="f2" className="block text-xs font-medium text-ink-secondary">
              Feature package 2 (Catalog)
            </label>
            <input
              id="f2"
              type="text"
              value={config.featureTwo.packageName}
              onChange={(e) =>
                updateField('featureTwo', {
                  ...config.featureTwo,
                  packageName: e.target.value.trim().toLowerCase(),
                })
              }
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
            />
            {!f2Valid && (
              <p className="text-xs text-red-700">
                Must be valid snake_case and distinct from feature package 1.
              </p>
            )}
          </div>

          <p className="text-xs leading-relaxed text-ink-muted">
            Both packages maintain strict <code className="font-mono">domain</code>,{' '}
            <code className="font-mono">data</code>, and <code className="font-mono">presentation</code>{' '}
            directories under <code className="font-mono">lib/src/</code> and expose only their
            public barrel file.
          </p>
        </section>

        <section className="space-y-4 rounded-lg border border-line bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">DI strategy</h2>
          <div className="grid grid-cols-1 gap-2">
            {(
              [
                {
                  id: 'get_it_manual',
                  label: 'get_it with manual modules (Spec ADR-0005)',
                  desc: 'Explicit registerAuthModule / registerCatalogModule calls. Zero codegen magic.',
                },
                {
                  id: 'get_it_injectable',
                  label: 'get_it + injectable + CI codegen check',
                  desc: 'Adds injectable/build_runner deps and git diff --exit-code freshness gate in CI.',
                },
              ] as { id: DiStrategy; label: string; desc: string }[]
            ).map((opt) => {
              const active = config.diStrategy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('diStrategy', opt.id)}
                  className={`rounded-md border px-4 py-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cobalt bg-cobalt-soft'
                      : 'border-line bg-canvas hover:bg-surface-subtle'
                  }`}
                >
                  <p className={`text-sm font-medium ${active ? 'text-cobalt-hover' : 'text-ink'}`}>
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-line bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Flavors & quality gates</h2>
          <div className="space-y-1.5">
            <label htmlFor="flavorSet" className="block text-xs font-medium text-ink-secondary">
              Build flavors
            </label>
            <select
              id="flavorSet"
              value={config.flavorSet}
              onChange={(e) => updateField('flavorSet', e.target.value as FlavorSet)}
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:bg-surface focus:outline-none"
            >
              <option value="dev_staging_prod">dev, staging, prod (Spec FR-APP-02)</option>
              <option value="dev_prod">dev and prod only</option>
              <option value="local_qa_prod">local, qa, prod</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-2">
            {(
              [
                {
                  key: 'includeArabicRtl',
                  label: 'English + Arabic RTL localization (FR-APP-04)',
                },
                {
                  key: 'includeGoldenTest',
                  label: 'Include ProductCard golden snapshot test',
                },
                {
                  key: 'includeCoverageGate',
                  label: 'Enforce NFR-02 coverage gate (90% domain/BLoC, 70% overall)',
                },
                {
                  key: 'includeIosCiJob',
                  label: 'Add best-effort macOS iOS --no-codesign CI job (continue-on-error)',
                },
              ] as const
            ).map((toggle) => (
              <label key={toggle.key} className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={config[toggle.key]}
                  onChange={(e) => updateField(toggle.key, e.target.checked)}
                  className="h-4 w-4 rounded border-line-strong text-cobalt accent-cobalt"
                />
                <span>{toggle.label}</span>
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
