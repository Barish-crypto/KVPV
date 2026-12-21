/* Lane 8 round 49 (2026-12-21): verdict changes decay when the
 * verdict holds; rest diagnosis explains the unstable cap.
 *   node --test tests/logic/farm-lane8-round49.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('stable verdict decays the change count', () => {
  assert.match(farm, /else if\(F\.verdictPrev===verdictNow&&F\.verdictChanges>0\)F\.verdictChanges--;/);
});

test('rest diagnosis explains the unstable cap', () => {
  assert.match(farm, /kết luận đang đổi liên tục nên trần lát giảm còn 1/);
});
