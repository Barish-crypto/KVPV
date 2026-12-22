import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// hp[0] null/'' -> Number()=0 must not read as dead (8 sites, 4 files).
test('hp dead checks require a real hp value', () => {
  let sites = 0;
  for (const f of ['08-range-evidence.mjs', '09-combat-engine.mjs', '09-modes.mjs', '09-range-keeper310.mjs']) {
    const src = readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
    sites += (src.match(/\[0\]!==null&&\w+\[0\]!==''&&(numOf|Number)\(\w+\[0\]\)<=0/g) || []).length;
    assert.doesNotMatch(src, /Array\.isArray\(hp\w*\)&&Number\(hp\w*\[0\]\)<=0/, f);
  }
  assert.equal(sites, 8);
});
