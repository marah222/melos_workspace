import JSZip from 'jszip';
import { VirtualFile } from '../types/blueprint';

export async function exportWorkspaceZip(
  repoName: string,
  files: VirtualFile[],
): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder(repoName) ?? zip;

  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${repoName}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
