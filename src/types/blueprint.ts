export type DiStrategy = 'get_it_manual' | 'get_it_injectable' | 'manual_factory';
export type FlavorSet = 'dev_staging_prod' | 'dev_prod' | 'local_qa_prod';

export interface FeatureSpec {
  packageName: string;
  label: string;
  entityName: string;
  summary: string;
}

export interface WorkspaceConfig {
  repoName: string;
  appName: string;
  appDisplayName: string;
  orgPrefix: string;
  flutterVersion: string;
  dartSdkRange: string;
  diStrategy: DiStrategy;
  flavorSet: FlavorSet;
  featureOne: FeatureSpec;
  featureTwo: FeatureSpec;
  includeArabicRtl: boolean;
  includeGoldenTest: boolean;
  includeCoverageGate: boolean;
  includeIosCiJob: boolean;
}

export type PackageGroup =
  | 'root'
  | 'docs'
  | 'core'
  | 'app'
  | 'feature_one'
  | 'feature_two'
  | 'ci';

export type LayerType =
  | 'config'
  | 'domain'
  | 'data'
  | 'presentation'
  | 'di'
  | 'flavors'
  | 'test'
  | 'ci'
  | 'docs';

export type FileLanguage = 'dart' | 'yaml' | 'md' | 'json' | 'shell' | 'kotlin' | 'text';

export interface VirtualFile {
  path: string;
  packageGroup: PackageGroup;
  layer: LayerType;
  language: FileLanguage;
  summary: string;
  reqIds?: string[];
  content: string;
}

export interface TaskItem {
  id: string;
  title: string;
  deliverable: string;
  doneWhen: string;
  reqIds: string[];
  command: string;
  targetGroup: PackageGroup;
  targetLayer?: LayerType;
  phase: 'Day 1' | 'Day 2';
}

export interface AdrItem {
  id: string;
  title: string;
  decision: string;
  reason: string;
  tradeOff: string;
  whatToChangeAtScale: string;
  targetGroup: PackageGroup;
  targetLayer?: LayerType;
}

export interface TestMatrixRow {
  layer: string;
  tooling: string;
  whatIsTested: string;
  reqIds: string[];
  targetGroup: PackageGroup;
  targetLayer: LayerType;
  fileHint: string;
}

export type ActiveView = 'next-steps' | 'architecture' | 'explorer' | 'tests-ci' | 'configure';

export interface ExplorerFilter {
  packageGroup: PackageGroup | 'all';
  layer: LayerType | 'all';
  searchQuery: string;
  selectedPath: string | null;
}
