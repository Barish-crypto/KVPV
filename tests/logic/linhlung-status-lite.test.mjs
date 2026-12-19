import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('LINHLUNG922 statusLite used by 17/18', () => {
  assert.match(read('04-engine.mjs'), /statusLite:\(\)=>\{const p=/);
  assert.match(read('17-linh-lung-th.mjs'), /statusLite\?\.\(\)/);
  assert.match(read('18-supervisors.mjs'), /__getKVPV3\(\)\?\.statusLite\?\.\(\)/);
});
