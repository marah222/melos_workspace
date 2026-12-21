import { ArrowDown, ArrowRight } from 'lucide-react';
import { ERROR_MAPPING_ROWS, SPEC_ADRS, getFlavorsForSet } from '../data/defaultConfig';
import { LayerType, PackageGroup, WorkspaceConfig } from '../types/blueprint';

interface ArchitectureViewProps {
  config: WorkspaceConfig;
  onInspectFiles: (group: PackageGroup, layer?: LayerType) => void;
}

export function ArchitectureView({ config, onInspectFiles }: ArchitectureViewProps) {
  const f1 = config.featureOne.packageName;
  const f2 = config.featureTwo.packageName;
  const flavors = getFlavorsForSet(config.flavorSet);
  const appIdBase = `${config.orgPrefix}.${config.appName.replace(/_/g, '')}`;

  return (
    <div className="space-y-8">
      <section className="max-w-3xl space-y-2 border-b border-line pb-6">
        <p className="text-xs font-medium text-ink-muted">
          Clean Architecture · NFR-01 enforced automatically · 8 ADRs
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Architecture & boundaries
        </h1>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Package boundaries prevent coupling at compile time. Click any module or layer below to
          inspect the generated Dart files directly in the Code Explorer.
        </p>
      </section>

      <section className="rounded-lg border border-line bg-surface p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-ink">Package dependency graph</h2>
          <p className="text-xs text-ink-muted">
            Arrows point toward dependencies. Feature packages never import each other.
          </p>
        </div>

        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => onInspectFiles('app', 'di')}
            className="w-full max-w-md rounded-md border border-cobalt/40 bg-cobalt-soft px-5 py-3.5 text-left transition-colors hover:border-cobalt cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-cobalt-hover">
                apps/{config.appName}
              </span>
              <span className="text-xs text-ink-muted">Composition root</span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              GoRouter guard · get_it container · flavor entrypoints · l10n
            </p>
          </button>

          <div className="flex items-center gap-24 text-ink-muted" aria-hidden="true">
            <ArrowDown className="h-4 w-4" />
            <ArrowDown className="h-4 w-4" />
          </div>

          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                group: 'feature_one' as PackageGroup,
                name: f1,
                subtitle: 'AuthBloc · SignIn · TokenStorage',
              },
              {
                group: 'feature_two' as PackageGroup,
                name: f2,
                subtitle: 'CatalogBloc · Debounced Search · Page-1 Cache',
              },
            ].map((feat) => (
              <div
                key={feat.name}
                className="rounded-md border border-line bg-canvas p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-ink">
                    packages/{feat.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectFiles(feat.group)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:text-cobalt-hover cursor-pointer"
                  >
                    <span>Browse</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-xs text-ink-muted">{feat.subtitle}</p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {(['presentation', 'domain', 'data'] as LayerType[]).map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => onInspectFiles(feat.group, layer)}
                      className="rounded border border-line bg-surface px-2 py-1.5 text-center text-xs font-medium text-ink-secondary transition-colors hover:border-cobalt hover:text-cobalt capitalize cursor-pointer"
                    >
                      {layer}
                    </button>
                  ))}
                </div>
                <p className="text-center font-mono text-[11px] text-ink-muted">
                  presentation → domain ← data
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-24 text-ink-muted" aria-hidden="true">
            <ArrowDown className="h-4 w-4" />
            <ArrowDown className="h-4 w-4" />
          </div>

          <button
            type="button"
            onClick={() => onInspectFiles('core')}
            className="w-full max-w-lg rounded-md border border-line bg-surface px-5 py-3.5 text-left transition-colors hover:border-cobalt cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-ink">packages/core</span>
              <span className="text-xs text-ink-muted">Zero feature knowledge</span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Result&lt;T&gt; · sealed Failure · SessionReader · DioClient · AuthInterceptor · TokenStorage
            </p>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-line bg-surface overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Flavors & environments</h2>
            <p className="text-xs text-ink-muted">Passed into bootstrap(config) via main_*.dart</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-canvas text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Flavor</th>
                  <th className="px-4 py-2.5 font-medium">App ID</th>
                  <th className="px-4 py-2.5 font-medium">Remote</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {flavors.map((f) => (
                  <tr key={f.name} className="hover:bg-canvas">
                    <td className="px-4 py-3 font-mono font-medium text-ink">{f.name}</td>
                    <td className="px-4 py-3 font-mono text-ink-secondary">
                      {appIdBase}
                      {f.suffix}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{f.remote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Error mapping (Dio to Failure)</h2>
            <p className="text-xs text-ink-muted">Normalized inside core/lib/src/network/error_mapper.dart</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-canvas text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Condition</th>
                  <th className="px-4 py-2.5 font-medium">Failure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ERROR_MAPPING_ROWS.map((row) => (
                  <tr key={row.failure} className="hover:bg-canvas">
                    <td className="px-4 py-3 text-ink-secondary">{row.condition}</td>
                    <td className="px-4 py-3 font-mono font-medium text-ink">{row.failure}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Architecture Decision Records (ADR-0001 to 0008)</h2>
          <p className="text-xs text-ink-muted">
            Generated as standalone markdown files inside docs/adr/ for interview and team reference.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SPEC_ADRS.map((adr) => (
            <div
              key={adr.id}
              className="flex flex-col justify-between rounded-lg border border-line bg-surface p-5 space-y-3"
            >
              <div className="space-y-1.5">
                <p className="font-mono text-xs text-ink-muted">ADR-{adr.id}</p>
                <h3 className="text-sm font-semibold text-ink">{adr.title}</h3>
                <p className="text-xs leading-relaxed text-ink-secondary">{adr.reason}</p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Trade-off: {adr.tradeOff}
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onInspectFiles('docs', 'docs')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:text-cobalt-hover cursor-pointer"
                >
                  <span>Read ADR markdown</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
