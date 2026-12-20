/* Lane 8 round 29 (2026-12-20): health grade; avg-low rests in the
 * rest diagnosis.
 *   node --test tests/logic/farm-lane8-round29.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('health grade bands', () => {
  assert.match(farm, /healthGrade:lane8Health\(\)>=90\?'excellent':lane8Health\(\)>=70\?'ok':lane8Health\(\)>=50\?'weak':'critical',/);
});

test('rest diagnosis names avg-low rests', () => {
  assert.match(farm, /đã nghỉ dài vì trung bình thấp '\+F\.avgLowRests\+' lần/);
});
