import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('tuyetRot single pass', () => {
  assert.match(src, /const tuyetRot=id=>tuyet\(id\)&&\(!rotThSet\|\|hasIn\(rotThSet,id\)\);/);
});
