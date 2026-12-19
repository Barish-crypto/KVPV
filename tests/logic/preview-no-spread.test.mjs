import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('previewNativeSkill avoids spread-find', () => {
  const s = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.ok(!s.includes('[...ready,...common].find'));
});
test('tqNativeReadyRepeat avoids spread-find', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.ok(!s.includes('[...(r.s?._rtt??[]),...(r.s?._wet??[])].find'));
});
