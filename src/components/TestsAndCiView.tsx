import { ArrowRight } from 'lucide-react';
import { getFlavorsForSet, getTestMatrix } from '../data/defaultConfig';
import { LayerType, PackageGroup, WorkspaceConfig } from '../types/blueprint';
import { CopyButton } from './CopyButton';

interface TestsAndCiViewProps {
  config: WorkspaceConfig;
  onInspectFiles: (group: PackageGroup, layer?: LayerType, selectedPath?: string) => void;
}

export function TestsAndCiView({ config, onInspectFiles }: TestsAndCiViewProps) {
  const testMatrix = getTestMatrix(config);
  const firstFlavor = getFlavorsForSet(config.flavorSet)[0].name;

  const ciStages = [
    {
      step: '01',
      name: 'Checkout & pinned Flutter SDK',
      detail: `Uses actions/checkout@v4 and subosito/flutter-action@v2 pinned to ${config.flutterVersion} with cache enabled.`,
    },
    {
      step: '02',
      name: 'Activate Melos & bootstrap',
      detail: 'Installs Melos 6.3.2 globally and links all packages via melos bootstrap.',
    },
    ...(config.diStrategy === 'get_it_injectable'
      ? [
          {
            step: '03',
            name: 'Codegen freshness check',
            detail: 'Runs melos run gen and fails via git diff --exit-code if generated files drifted.',
          },
        ]
      : []),
    {
      step: config.diStrategy === 'get_it_injectable' ? '04' : '03',
      name: 'Format check & static analysis',
      detail: 'Runs melos run format:check and melos run analyze (fatal-infos, very_good_analysis).',
    },
    {
      step: config.diStrategy === 'get_it_injectable' ? '05' : '04',
      name: 'Tests & NFR-02 coverage gate',
      detail: config.includeCoverageGate
        ? 'Executes melos run test with lcov output; fails below 90% domain/BLoC or 70% overall.'
        : 'Executes melos run test across all packages containing a test/ directory.',
    },
    {
      step: config.diStrategy === 'get_it_injectable' ? '06' : '05',
      name: `Debug APK build (${firstFlavor})`,
      detail: `Compiles flutter build apk --flavor ${firstFlavor} -t lib/main_${firstFlavor}.dart --debug and uploads lcov artifacts.`,
    },
  ];

  const traceabilityCmd = 'grep -rn "FR-CAT-04" .';

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-ink-muted">
            {testMatrix.length} test suites · NFR-01 import test · GitHub Actions CI
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            Tests & CI workflow
          </h1>
          <p className="text-sm text-ink-secondary">
            Every test group includes its requirement ID so traceability works with a single grep
            command. No live network or real platform storage is touched in unit tests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onInspectFiles('ci', 'ci', '.github/workflows/ci.yml')}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Inspect ci.yml</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </section>

      <section className="rounded-lg border border-line bg-surface overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Test matrix (Spec Section 13)</h2>
          <p className="text-xs text-ink-muted">
            Mapped directly to functional and non-functional requirement IDs.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-canvas text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Layer</th>
                <th className="px-4 py-3 font-medium">Tooling</th>
                <th className="px-4 py-3 font-medium">What is tested</th>
                <th className="px-4 py-3 font-medium">Requirements</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {testMatrix.map((row) => (
                <tr key={row.layer} className="hover:bg-canvas">
                  <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">{row.layer}</td>
                  <td className="px-4 py-3 font-mono text-ink-secondary whitespace-nowrap">
                    {row.tooling}
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">{row.whatIsTested}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                    {row.reqIds.join(', ')}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        onInspectFiles(row.targetGroup, row.targetLayer, row.fileHint)
                      }
                      className="inline-flex items-center gap-1 font-medium text-cobalt hover:text-cobalt-hover cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border border-line bg-surface p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">GitHub Actions pipeline stages</h2>
            <p className="text-xs text-ink-muted">
              Runs on pushes to main and all pull requests (target runtime under 10 minutes).
            </p>
          </div>
          <ol className="divide-y divide-line">
            {ciStages.map((stage) => (
              <li key={stage.step} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="font-mono text-xs font-semibold text-cobalt tabular-nums mt-0.5">
                  {stage.step}
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-ink">{stage.name}</p>
                  <p className="text-xs leading-relaxed text-ink-muted">{stage.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          {config.includeIosCiJob && (
            <p className="rounded-md border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              Optional P2 job included: <code className="font-mono">macos-latest</code> runs{' '}
              <code className="font-mono">flutter build ios --no-codesign</code> with{' '}
              <code className="font-mono">continue-on-error: true</code> (best-effort only).
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">Melos scripts</h2>
              <CopyButton text="melos run check" label="Copy check" />
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { cmd: 'melos bootstrap', desc: 'Links workspace packages and overrides.' },
                { cmd: 'melos run format:check', desc: 'Fails on unformatted Dart files.' },
                { cmd: 'melos run analyze', desc: 'Runs flutter analyze --fatal-infos.' },
                { cmd: 'melos run test', desc: 'Runs flutter test --coverage per package.' },
                { cmd: 'melos run check', desc: 'Full gate required after each task.' },
              ].map((s) => (
                <div key={s.cmd} className="space-y-0.5">
                  <code className="font-mono font-medium text-ink">{s.cmd}</code>
                  <p className="text-ink-muted">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Requirement traceability</h2>
              <CopyButton text={traceabilityCmd} label="Copy" />
            </div>
            <p className="text-xs text-ink-muted">
              Shows the requirement, implementation, and tests referencing any spec ID:
            </p>
            <code className="block rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink">
              {traceabilityCmd}
            </code>
          </div>
        </div>
      </section>
    </div>
  );
}
