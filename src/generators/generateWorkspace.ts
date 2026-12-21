import { VirtualFile, WorkspaceConfig } from '../types/blueprint';
import { generateAppShell } from './appShell';
import { generateCorePackage } from './corePackage';
import { generateFeatureAuth } from './featureAuth';
import { generateFeatureCatalog } from './featureCatalog';
import { generateRootFiles } from './rootFiles';

export function generateWorkspace(config: WorkspaceConfig): VirtualFile[] {
  return [
    ...generateRootFiles(config),
    ...generateCorePackage(config),
    ...generateFeatureAuth(config),
    ...generateFeatureCatalog(config),
    ...generateAppShell(config),
  ];
}
