import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// guardApproach's chain callback is named `next`. The waypoint-distance
// local must not shadow it: `const next=Math.hypot(...)` made the
// orbit-owned pass-through `return next(x,y,...rest)` throw
// "next is not a function", so the orbit waypoint never reached native.
test('keeper310 guard does not shadow chain next with waypoint distance', () => {
  assert.doesNotMatch(src, /[,;]next=Math\.hypot/);
  assert.match(src, /dNext=hypotNum\(numOf\(x\)-b\.x,numOf\(y\)-b\.y\)/);
  assert.match(src, /owning\?\.\(\)===true\)return next\(x,y,\.\.\.rest\)/);
  assert.ok(!src.includes('dNext<hold-tol'));
});
