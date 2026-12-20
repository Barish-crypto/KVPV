import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
// Number(null)===''==0: null coordinate must not pass as position (0,y).
test('modes position gate rejects null/empty coordinates', () => {
  assert.match(src, /every\(value=>value!==null&&value!==''&&Number\.isFinite\(Number\(value\)\)\)/);
  const ok = v => v !== null && v !== '' && Number.isFinite(Number(v));
  assert.deepEqual([null, '', 0, '12', undefined, NaN].map(ok), [false, false, true, true, false, false]);
});
