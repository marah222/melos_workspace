import { ArrowRight, CheckSquare, RotateCcw, Square } from 'lucide-react';
import { SPEC_TASKS } from '../data/defaultConfig';
import { LayerType, PackageGroup, WorkspaceConfig } from '../types/blueprint';
import { CopyButton } from './CopyButton';

interface NextStepsViewProps {
  config: WorkspaceConfig;
  completedIds: string[];
  onToggleTask: (id: string) => void;
  onResetChecklist: () => void;
  onInspectFiles: (group: PackageGroup, layer?: LayerType) => void;
  onDownloadZip: () => void;
}

const PRE_BUILD_CHECKS = [
  {
    id: 'check-dummyjson',
    title: 'Verify DummyJSON endpoints & login payload',
    detail:
      'Confirm POST /auth/login response field (accessToken vs legacy token) and current demo credentials against DummyJSON docs before wiring staging/prod.',
  },
  {
    id: 'check-versions',
    title: 'Pin Flutter, Melos, and package versions at T1',
    detail:
      'Melos setup evolves across major versions. Verify pub.dev versions and Dart workspace compatibility when bootstrapping the repo.',
  },
  {
    id: 'check-ios',
    title: 'Keep iOS scope honest (best-effort only)',
    detail:
      'Without a Mac for hardware verification, iOS builds run strictly as continue-on-error --no-codesign checks in CI. Never claim iOS device testing.',
  },
];

export function NextStepsView({
  config,
  completedIds,
  onToggleTask,
  onResetChecklist,
  onInspectFiles,
  onDownloadZip,
}: NextStepsViewProps) {
  const totalCount = PRE_BUILD_CHECKS.length + SPEC_TASKS.length;
  const doneCount = [...PRE_BUILD_CHECKS.map((c) => c.id), ...SPEC_TASKS.map((t) => t.id)].filter(
    (id) => completedIds.includes(id),
  ).length;
  const pct = Math.round((doneCount / totalCount) * 100);

  const dayOneTasks = SPEC_TASKS.filter((t) => t.phase === 'Day 1');
  const dayTwoTasks = SPEC_TASKS.filter((t) => t.phase === 'Day 2');

  const quickStartCommands = `unzip ${config.repoName}.zip && cd ${config.repoName}
git init && git add . && git commit -m "chore: initial scaffold from spec"
melos bootstrap
melos run check`;

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-6 border-b border-line pb-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-ink-muted">
            Spec-driven workflow · {config.repoName} · {doneCount} of {totalCount} steps complete
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            What to do next
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Download the pre-wired Melos workspace, verify the three day-1 checks below, then work
            through tasks T1 to T10 one at a time — writing acceptance tests first and running{' '}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">
              melos run check
            </code>{' '}
            before committing each task.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-2 rounded-md bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-cobalt-hover whitespace-nowrap shrink-0 cursor-pointer"
          >
            Download Starter ZIP
          </button>
          <button
            type="button"
            onClick={() => onInspectFiles('docs', 'docs')}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open AGENTS.md & ADRs
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Quick-start commands</h2>
            <p className="text-xs text-ink-muted">
              Unpack the archive, initialize git, bootstrap Melos, and run the verification gate.
            </p>
          </div>
          <CopyButton text={quickStartCommands} label="Copy commands" />
        </div>
        <pre className="overflow-x-auto rounded-md border border-line bg-canvas p-4 text-xs leading-6 text-ink">
          <code>{quickStartCommands}</code>
        </pre>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-lg font-semibold text-ink">01. Pre-build checks</h2>
            <span className="text-xs text-ink-muted">Verify before writing the data layer</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-ink-muted tabular-nums">{pct}%</span>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full bg-cobalt transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onResetChecklist}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-line rounded-lg border border-line bg-surface">
          {PRE_BUILD_CHECKS.map((item) => {
            const checked = completedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-canvas"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(item.id)}
                  className="mt-0.5 text-ink-muted transition-colors hover:text-cobalt shrink-0 cursor-pointer"
                  aria-label={`Mark ${item.title} as ${checked ? 'incomplete' : 'complete'}`}
                >
                  {checked ? (
                    <CheckSquare className="h-4.5 w-4.5 text-cobalt" aria-hidden="true" />
                  ) : (
                    <Square className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <p
                    className={`text-sm font-medium ${checked ? 'text-ink-muted line-through' : 'text-ink'}`}
                  >
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-ink-muted">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {[
        { label: '02. Day 1 — Core, Features & Tests (T1–T6)', tasks: dayOneTasks },
        { label: '03. Day 2 — Flavors, Quality, CI & README (T7–T10)', tasks: dayTwoTasks },
      ].map((phase) => (
        <section key={phase.label} className="space-y-3">
          <h2 className="text-lg font-semibold text-ink">{phase.label}</h2>
          <div className="divide-y divide-line rounded-lg border border-line bg-surface">
            {phase.tasks.map((task) => {
              const checked = completedIds.includes(task.id);
              const cmd = task.command
                .replace('feature_auth', config.featureOne.packageName)
                .replace('feature_catalog', config.featureTwo.packageName);

              return (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-canvas md:flex-row md:items-start md:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="mt-0.5 text-ink-muted transition-colors hover:text-cobalt shrink-0 cursor-pointer"
                      aria-label={`Mark ${task.id} ${task.title} as ${checked ? 'incomplete' : 'complete'}`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4.5 w-4.5 text-cobalt" aria-hidden="true" />
                      ) : (
                        <Square className="h-4.5 w-4.5" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold text-cobalt">
                          {task.id}
                        </span>
                        <h3
                          className={`text-sm font-semibold ${checked ? 'text-ink-muted line-through' : 'text-ink'}`}
                        >
                          {task.title}
                        </h3>
                        <span className="text-xs text-ink-muted">
                          · {task.reqIds.join(', ')}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {task.deliverable}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Done when: {task.doneWhen}
                      </p>
                      <div className="pt-1">
                        <code className="inline-block max-w-full overflow-x-auto rounded bg-surface-subtle px-2 py-1 text-[11px] text-ink-secondary">
                          {cmd}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-8 md:pl-0 shrink-0">
                    <CopyButton text={cmd} label="Copy CLI" />
                    <button
                      type="button"
                      onClick={() => onInspectFiles(task.targetGroup, task.targetLayer)}
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>View files</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
