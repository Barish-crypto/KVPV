import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('03 adoptStar/night-pause use job, not undefined j/k', () => {
  const s = read('03-daily-core.mjs');
  assert.match(s, /Number\(job\?\.target\?\.tier\)/);
  assert.equal((s.match(/release\?\.\('daily',k\)/g)||[]).length,1); // finish() defines k
});
test('43 DECISION_THRESHOLD is defined', () => {
  assert.match(read('43-context-brain.mjs'), /const DECISION_THRESHOLD=0\.5;/);
});
// The 04 dead background providers / scope helpers were deleted with
// 04-engine; pin their absence everywhere instead of reading the file.
test('04 dead background providers and scope helpers are gone with 04', () => {
  assert.equal(existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), false,
    '04-engine.mjs is absent');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
  const dir = new URL('../../esm/modules/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.mjs'))) {
    const s = readFileSync(new URL(f, dir), 'utf8');
    for (const sym of ['backgroundSmeltTask', 'backgroundComposeTask',
      'kvpvPluginVnFmt', 'kvpvChestNumSetCache'])
      assert.ok(!s.includes(sym), `${f} must not reintroduce ${sym}`);
  }
});
