/* Lane 8 round 129: diagnosis critical health.
 *   node --test tests/logic/farm-lane8-round129.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('diagnosis critical', () => {
  assert.match(farm, /if\(lane8Health\(\)<50\)return 'sức khoẻ làn nguy cấp '\+lane8Health\(\)\+'\/100, đang nghỉ dài tự hồi';/);
});
