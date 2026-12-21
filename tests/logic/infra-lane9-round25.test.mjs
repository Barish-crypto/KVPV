/* Làn 9 vòng 25: suiteStatus cache 1s freeze chống caller mutate.
 *   node --test tests/logic/infra-lane9-round25.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('suiteStatus cache resists caller mutation', async () => {
  const mod = await load('00-skill-async-observer.mjs', '?lane9r25=1');
  mod.initialize();
  const obs = globalThis.KVPV_SKILL_ASYNC_OBSERVER;
  const first = obs.suiteStatus(true);
  try { first.summary.availableCount = 999; first.checkedAt = 0; } catch { /* frozen ok */ }
  const second = obs.suiteStatus();
  assert.notEqual(second.summary.availableCount, 999);
  assert.notEqual(second.checkedAt, 0);
  globalThis.KVPV_COMBAT_VISUAL?.stop?.(); obs.stop?.();
});
