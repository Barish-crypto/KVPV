import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('03 adoptStar/night-pause use job, not undefined j/k', () => {
  const s = read('03-daily-core.mjs');
  assert.match(s, /Number\(job\?\.target\?\.tier\)/);
  assert.equal((s.match(/release\?\.\('daily',k\)/g)||[]).length,1); // finish() defines k
});
test('43 DECISION_THRESHOLD is defined', () => {
  assert.match(read('43-context-brain.mjs'), /const DECISION_THRESHOLD=0\.5;/);
});
test('04 dead background providers and scope helpers are safe', () => {
  const s = read('04-engine.mjs');
  assert.match(s, /function backgroundSmeltTask\(\)\{[\s\S]{0,400}return null;/);
  assert.match(s, /function backgroundComposeTask\(\)\{[\s\S]{0,300}return null;/);
  assert.match(s, /const kvpvPluginVnFmt=/);
  assert.match(s, /const kvpvChestNumSetCache=/);
  // Daily finish moved to 03 (single source): 04 keeps no copy of that release.
  assert.equal((s.match(/release\?\.\('daily',k\)/g)||[]).length,0);
  assert.match(s, /const adaptive=safe\(/);
});
