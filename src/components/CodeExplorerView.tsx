import { FileCode2, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import {
  ExplorerFilter,
  LayerType,
  PackageGroup,
  VirtualFile,
  WorkspaceConfig,
} from '../types/blueprint';
import { renderHighlightedLine } from '../utils/syntaxHighlight';
import { CopyButton } from './CopyButton';

interface CodeExplorerViewProps {
  config: WorkspaceConfig;
  files: VirtualFile[];
  filter: ExplorerFilter;
  onFilterChange: (next: ExplorerFilter) => void;
}

const LAYER_OPTIONS: { id: LayerType | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'domain', label: 'Domain' },
  { id: 'data', label: 'Data' },
  { id: 'presentation', label: 'Presentation' },
  { id: 'di', label: 'DI & Router' },
  { id: 'flavors', label: 'Flavors' },
  { id: 'test', label: 'Tests' },
  { id: 'ci', label: 'CI' },
  { id: 'docs', label: 'Docs' },
];

export function CodeExplorerView({
  config,
  files,
  filter,
  onFilterChange,
}: CodeExplorerViewProps) {
  const packageOptions: { id: PackageGroup | 'all'; label: string }[] = [
    { id: 'all', label: 'All packages' },
    { id: 'root', label: 'Root & Melos' },
    { id: 'core', label: 'core' },
    { id: 'feature_one', label: config.featureOne.packageName },
    { id: 'feature_two', label: config.featureTwo.packageName },
    { id: 'app', label: config.appName },
    { id: 'ci', label: 'GitHub Actions' },
    { id: 'docs', label: 'Docs & ADRs' },
  ];

  const filteredFiles = useMemo(() => {
    const q = filter.searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (filter.packageGroup !== 'all' && f.packageGroup !== filter.packageGroup) {
        return false;
      }
      if (filter.layer !== 'all' && f.layer !== filter.layer) {
        return false;
      }
      if (q) {
        return (
          f.path.toLowerCase().includes(q) ||
          f.summary.toLowerCase().includes(q) ||
          f.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [files, filter]);

  const activeFile = useMemo(() => {
    if (filter.selectedPath) {
      const found = filteredFiles.find((f) => f.path === filter.selectedPath);
      if (found) return found;
    }
    return filteredFiles[0] ?? null;
  }, [filteredFiles, filter.selectedPath]);

  const lines = useMemo(
    () => (activeFile ? activeFile.content.replace(/\n$/, '').split('\n') : []),
    [activeFile],
  );

  return (
    <div className="space-y-5">
      <div className="space-y-3 border-b border-line pb-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              {filteredFiles.length} of {files.length} files shown
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-ink">
              Code explorer
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by package"
              value={filter.packageGroup}
              onChange={(e) =>
                onFilterChange({
                  ...filter,
                  packageGroup: e.target.value as PackageGroup | 'all',
                  selectedPath: null,
                })
              }
              className="rounded-md border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-cobalt focus:outline-none"
            >
              {packageOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative w-56 sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Search path or symbol..."
                value={filter.searchQuery}
                onChange={(e) =>
                  onFilterChange({
                    ...filter,
                    searchQuery: e.target.value,
                    selectedPath: null,
                  })
                }
                className="w-full rounded-md border border-line bg-surface py-2 pl-8 pr-7 text-xs text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
              />
              {filter.searchQuery && (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filter, searchQuery: '' })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-subtle p-1">
          {LAYER_OPTIONS.map((layer) => {
            const active = filter.layer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    layer: layer.id,
                    selectedPath: null,
                  })
                }
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {layer.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-6 py-16 text-center space-y-3">
          <p className="text-sm font-medium text-ink">No matching files found</p>
          <p className="text-xs text-ink-muted">
            Adjust your package filter, layer tab, or search term to inspect generated files.
          </p>
          <button
            type="button"
            onClick={() =>
              onFilterChange({
                packageGroup: 'all',
                layer: 'all',
                searchQuery: '',
                selectedPath: null,
              })
            }
            className="inline-flex items-center rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr] items-start">
          <aside className="max-h-[680px] overflow-y-auto rounded-lg border border-line bg-surface divide-y divide-line">
            {filteredFiles.map((file) => {
              const selected = activeFile?.path === file.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              const dirName = file.path.includes('/')
                ? file.path.slice(0, file.path.lastIndexOf('/'))
                : 'root';

              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() =>
                    onFilterChange({ ...filter, selectedPath: file.path })
                  }
                  className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-cobalt-soft text-cobalt-hover'
                      : 'hover:bg-canvas text-ink-secondary'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${selected ? 'text-cobalt' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-medium">{shortName}</p>
                    <p className="truncate text-[11px] text-ink-muted">{dirName}</p>
                  </div>
                </button>
              );
            })}
          </aside>

          {activeFile && (
            <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-canvas px-5 py-3.5">
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-mono text-xs font-semibold text-ink">
                    {activeFile.path}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {activeFile.layer} · {lines.length} lines
                    {activeFile.reqIds && activeFile.reqIds.length > 0
                      ? ` · ${activeFile.reqIds.join(', ')}`
                      : ''}
                  </p>
                  <p className="text-xs text-ink-secondary">{activeFile.summary}</p>
                </div>
                <CopyButton text={activeFile.content} label="Copy file" />
              </div>

              <div className="max-h-[600px] overflow-auto bg-surface py-3 font-mono text-xs leading-6">
                <table className="w-full border-collapse">
                  <tbody>
                    {lines.map((line, index) => (
                      <tr key={index} className="hover:bg-canvas/70">
                        <td className="w-12 select-none px-3 text-right align-top text-slate-400 tabular-nums">
                          {index + 1}
                        </td>
                        <td className="whitespace-pre pr-5 text-slate-800">
                          {renderHighlightedLine(line, activeFile.language)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
