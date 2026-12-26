import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const engine = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
const keeper = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
const range = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// previewNativeSelection dereferenced row[1]/exterior[5] bare: a null row
// or missing exterior threw, tick catch ate it, transform cast lost.
test('combat-engine preview is null-safe on rows and exterior', () => {
  assert.doesNotMatch(engine, /numOf\(row\[1\]\)/);
  assert.doesNotMatch(engine, /property\.get\('exterior'\)\[5\]/);
  assert.match(engine, /const readyAt=numOf\(row\?\.\[1\]\);/);
  assert.match(engine, /exterior\?\.\[5\]>0/);
});
// knownBefore key was lengths+firstReady: swapping a skill id at row 2+
// kept knownSkillIds describing the old roster. rowIdSet now compares every
// row id elementwise against the cached id list.
test('combat-engine knownBefore cache covers every row id', () => {
  assert.doesNotMatch(engine, /const firstReady/);
  assert.match(engine, /S\._knownBeforeCache=rowIdSet\(S\._knownBeforeCache,skill\._rtt\?\?\[\],skill\._wet\?\?\[\]\);/);
  assert.match(engine, /cached\[i\]!==id/);
});
// Number(null)===0 and Number('')===0: a missing coordinate read as a real
// position at (0,y), and waypoints were computed from that fake point.
test('position readers reject null/empty coordinates', () => {
  for (const src of [engine, keeper, range]) assert.match(src, /p\.x!=null&&p\.y!=null&&p\.x!==''&&p\.y!==''/);
  assert.equal((range.match(/p\.x!=null/g) || []).length, 2);
});
