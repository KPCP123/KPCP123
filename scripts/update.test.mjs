import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { update } from './update.mjs';

test('refreshes both assets, keeps identical output stable and preserves it on API failures', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'kiel-profile-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const good = async () => ({ repos: 10, commits: 61, contributions: 84 });
  const files = ['terminal.svg', 'terminal-still.svg'];
  const read = () => Promise.all(files.map(file => readFile(join(dir, file), 'utf8')));
  await update(dir, good);
  const before = await read();
  for (const svg of before) assert.match(svg, />84<\/text>/);
  assert.notEqual(before[0], before[1]);
  await update(dir, good);
  assert.deepEqual(await read(), before);
  await assert.rejects(update(dir, async () => { throw Error('GitHub temporarily down'); }), /temporarily down/);
  assert.deepEqual(await read(), before);
  await update(dir, async () => ({ ...await good(), contributions: 91 }));
  for (const svg of await read()) assert.match(svg, />91<\/text>/);
});
