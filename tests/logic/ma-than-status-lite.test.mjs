import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
// 09-tq-ma-than (the former Transforming presser) was deleted with the
// 04/07/09 cast stack; 13-transform-skills is the remaining presser.
// Its old delegation probe called an identifier that was never imported
// or defined in 13, so activate() threw ReferenceError before every
// native press. Pin the delegation target's absence, not its statusLite.
test('09 presser gone; 13 presses natively with no dangling delegation probe', () => {
  assert.equal(existsSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url)), false,
    '09-tq-ma-than.mjs is absent');
  const src = read('13-transform-skills.mjs');
  assert.doesNotMatch(src, /__getKVPV14\s*\(/,
    '13 must not call the undefined delegation getter');
  assert.doesNotMatch(src, /delegated_ma_than_transform/,
    'no delegation target remains to defer to');
  assert.match(src, /rpc\.Transforming\(\)/,
    '13 keeps the single native Transforming press');
});
