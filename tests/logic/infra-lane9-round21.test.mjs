/* Làn 9 vòng 21: daily-clock key() cache theo ngày + input invalid không throw.
 *   node --test tests/logic/infra-lane9-round21.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('daily clock key boundaries and invalid input', async () => {
  const mod = await load('00-daily-clock.mjs', '?lane9r21=1');
  mod.initialize();
  const clock = globalThis.KVPV_DAILY_CLOCK;
  const beforeReset = Date.UTC(2026, 11, 19, 21, 59, 59); // 04:59:59 Saigon
  const atReset = Date.UTC(2026, 11, 19, 22, 0, 0); // 05:00:00 Saigon
  assert.equal(clock.key(beforeReset), '2026-12-19');
  assert.equal(clock.key(atReset), '2026-12-20');
  assert.equal(clock.key(beforeReset), '2026-12-19', 'cache does not stick across days');
  assert.equal(clock.nextResetAt(beforeReset), atReset);
  assert.match(clock.key(Number.NaN), /^\d{4}-\d{2}-\d{2}$/, 'NaN falls back to now, no throw');
  assert.ok(Number.isFinite(clock.nextResetAt(undefined)), 'undefined falls back to now');
  assert.equal(clock.status().resetHour, 5);
});
