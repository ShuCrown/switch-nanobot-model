import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_OUTPUT = 'switch-nanobot-model.config.json';

export async function writeSelectionConfig(selection, outputPath = DEFAULT_OUTPUT) {
  const resolvedPath = path.resolve(outputPath);
  await mkdir(path.dirname(resolvedPath), { recursive: true });

  const content = {
    provider: selection.provider,
    model: selection.model,
    source: selection.source,
    updatedAt: new Date().toISOString()
  };

  await writeFile(`${resolvedPath}`, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
  return resolvedPath;
}
