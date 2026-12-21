import {
  CheckCircle2,
  Code2,
  Download,
  FlaskConical,
  Layers,
  ListChecks,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArchitectureView } from './components/ArchitectureView';
import { CodeExplorerView } from './components/CodeExplorerView';
import { ConfigureView } from './components/ConfigureView';
import { NextStepsView } from './components/NextStepsView';
import { TestsAndCiView } from './components/TestsAndCiView';
import { DEFAULT_CONFIG } from './data/defaultConfig';
import { generateWorkspace } from './generators/generateWorkspace';
import {
  ActiveView,
  ExplorerFilter,
  LayerType,
  PackageGroup,
  WorkspaceConfig,
} from './types/blueprint';
import { exportWorkspaceZip } from './utils/exportZip';

const STORAGE_CONFIG_KEY = 'shelf_melos_studio_config_v1';
const STORAGE_TASKS_KEY = 'shelf_melos_studio_tasks_v1';

const NAV_ITEMS: { id: ActiveView; label: string; icon: typeof ListChecks }[] = [
  { id: 'next-steps', label: 'Next Steps', icon: ListChecks },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'explorer', label: 'Code Explorer', icon: Code2 },
  { id: 'tests-ci', label: 'Tests & CI', icon: FlaskConical },
  { id: 'configure', label: 'Configure', icon: SlidersHorizontal },
];

export default function App() {
  const [config, setConfig] = useState<WorkspaceConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_CONFIG;
  });

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TASKS_KEY);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // ignore corrupted storage
    }
    return [];
  });

  const [activeView, setActiveView] = useState<ActiveView>('next-steps');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filter, setFilter] = useState<ExplorerFilter>({
    packageGroup: 'all',
    layer: 'all',
    searchQuery: '',
    selectedPath: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  const files = useMemo(() => generateWorkspace(config), [config]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  };

  const handleToggleTask = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleResetChecklist = () => {
    setCompletedIds([]);
    showToast('Checklist progress cleared.');
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_CONFIG);
    showToast('Restored Shelf reference spec defaults.');
  };

  const handleInspectFiles = (
    group: PackageGroup,
    layer?: LayerType,
    selectedPath?: string,
  ) => {
    setFilter({
      packageGroup: group,
      layer: layer ?? 'all',
      searchQuery: '',
      selectedPath: selectedPath ?? null,
    });
    setActiveView('explorer');
    setMobileMenuOpen(false);
  };

  const handleDownloadZip = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportWorkspaceZip(config.repoName, files);
      showToast(`Exported ${config.repoName}.zip (${files.length} files).`);
    } catch {
      showToast('Failed to generate ZIP archive. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeView)?.label ?? 'Next Steps';

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-5 py-4">
        <p className="font-display text-base font-bold tracking-tight text-ink">
          {config.appDisplayName} Studio
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-cobalt-soft text-cobalt-hover'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-cobalt' : 'text-ink-muted'}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-line px-5 py-4 space-y-1 text-xs text-ink-muted">
        <p className="truncate font-mono text-ink-secondary">{config.repoName}</p>
        <p className="tabular-nums">
          4 packages · {files.length} generated files
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink/30"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-64 max-w-[80vw] border-r border-line bg-surface">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-3 top-3 rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-surface/95 px-5 py-3 backdrop-blur-sm lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md p-1.5 text-ink-secondary hover:bg-surface-subtle lg:hidden cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden text-ink-muted sm:inline whitespace-nowrap">
                  {config.repoName}
                </span>
                <span className="hidden text-line-strong sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate font-semibold text-ink whitespace-nowrap">
                  {currentNavLabel}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-cobalt-hover disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{exporting ? 'Packaging...' : 'Download ZIP'}</span>
            </button>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 lg:px-8">
            {activeView === 'next-steps' && (
              <NextStepsView
                config={config}
                completedIds={completedIds}
                onToggleTask={handleToggleTask}
                onResetChecklist={handleResetChecklist}
                onInspectFiles={handleInspectFiles}
                onDownloadZip={handleDownloadZip}
              />
            )}
            {activeView === 'architecture' && (
              <ArchitectureView
                config={config}
                onInspectFiles={handleInspectFiles}
              />
            )}
            {activeView === 'explorer' && (
              <CodeExplorerView
                config={config}
                files={files}
                filter={filter}
                onFilterChange={setFilter}
              />
            )}
            {activeView === 'tests-ci' && (
              <TestsAndCiView
                config={config}
                onInspectFiles={handleInspectFiles}
              />
            )}
            {activeView === 'configure' && (
              <ConfigureView
                config={config}
                fileCount={files.length}
                onChange={setConfig}
                onReset={handleResetConfig}
              />
            )}
          </main>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2.5 text-xs font-medium text-ink shadow-md"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
