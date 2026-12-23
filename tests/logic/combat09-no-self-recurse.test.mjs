import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const files = ['08-range-evidence','09-boss-unified','09-combat-engine','09-modes','09-range-keeper310','09-tq-ma-than'];
test('no self-recursive helper in lane1 scope', () => {
  for (const f of files) {
    const src = readFileSync(new URL(`../../esm/modules/${f}.mjs`, import.meta.url), 'utf8');
    for (const m of src.matchAll(/const ([A-Za-z_$][\w$]*)=\(\)=>/g)) {
      assert.doesNotMatch(src, new RegExp(`const ${m[1]}=\\(\\)=>[^;]*\\b${m[1]}\\(`), `${f}:${m[1]}`);
    }
  }
});
