import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('08 statusLite carries package-drift fields, 50 drift uses it', () => {
  const s = read('08-range-evidence.mjs');
  for (const f of ['confirmedBasicTailCut','basicBiasEvery','askDedupeMs','skillPriority','tianQuanFiveBasics'])
    assert.ok(s.includes(f), f);
  assert.match(read('50-companion-combat.mjs'), /SKILL_PACKAGE_PLAYER\?\.statusLite\?\.\(\)/);
});
test('packageDrift uses internal driftSnapshot, not full companion status', () => {
  const s = read('50-companion-combat.mjs');
  assert.match(s, /function driftSnapshot\(\)\{/);
  assert.match(s, /const cc=driftSnapshot\(\),/);
});
