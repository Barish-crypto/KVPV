import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/86-dinh-cao-basic-combo.mjs', import.meta.url), 'utf8');
test('86 status probes each scope once', () => {
  const st = src.slice(src.indexOf('function status()'));
  assert.equal((st.match(/territoryInside\(\)/g) || []).length, 1);
});
