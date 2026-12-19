import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('09 exposes statusLite and 13 uses it', () => {
  assert.match(read('09-tq-ma-than.mjs'), /function statusLite\(\) \{ return \{ enabled: S\.enabled, scope: scope\(\) \}; \}/);
  assert.match(read('13-transform-skills.mjs'), /statusLite\?\.\(\)\?\?__getKVPV14\(\)\?\.status\?\.\(\)/);
});
