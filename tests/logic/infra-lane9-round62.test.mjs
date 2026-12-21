/* Làn 9 vòng 62 (tình huống): hot-reload build mới xoá sạch tri thức planner đã học.
 *   node --test tests/logic/infra-lane9-round62.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner learned state stashed on globalThis', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /__KVPV_PLANNER_LEARN_V1/);
  assert.match(src, /const plannerDurations = plannerLearn\.durations;/);
});
