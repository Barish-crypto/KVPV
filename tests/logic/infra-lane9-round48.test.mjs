/* Làn 9 vòng 48: planner live consumer trong bot-manager (lệnh Abigail 2026-12-21).
 *   node --test tests/logic/infra-lane9-round48.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('bot-manager exposes planner consumer with safety-first fallback', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /function registerPlanner\(/);
  assert.match(src, /function planNext\(/);
  assert.match(src, /function plannerOutcome\(/);
  assert.match(src, /registerPlanner, planNext, plannerOutcome, plannerStatus/);
  // safety rank 0 always precedes planner order
  assert.match(src, /rankOf\(job\.file\) === 0/);
});
