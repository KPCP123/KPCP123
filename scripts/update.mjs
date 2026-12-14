import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fetchStats } from './stats.mjs';
import { render } from './render.mjs';

export async function update(directory, loadStats) {
  const stats = await loadStats();
  const animated = render(stats);
  const still = render(stats, { animated: false });
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'terminal.svg'), animated);
  await writeFile(join(directory, 'terminal-still.svg'), still);
  return stats;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory = fileURLToPath(new URL('../assets/', import.meta.url));
  console.log(await update(directory, () => fetchStats(process.env.GITHUB_TOKEN)));
}
