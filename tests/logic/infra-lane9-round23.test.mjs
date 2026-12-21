/* Làn 9 vòng 23: TQ scope status memo không bị caller mutate làm bẩn.
 *   node --test tests/logic/infra-lane9-round23.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
globalThis._C = { _Mn: { _Cn: { currentID: 12345 } } };

test('tq scope status memo resists caller mutation', async () => {
  const mod = await load('00-thienquan-scope.mjs', '?lane9r23=1');
  mod.initialize();
  const scope = globalThis.KVPV_TQ_SCOPE;
  const first = scope.status();
  const insideBefore = first.inside;
  try { first.inside = !insideBefore; first.current = 999999; } catch { /* frozen ok */ }
  const second = scope.status();
  assert.equal(second.inside, insideBefore, 'memo not polluted by caller');
  assert.notEqual(second.current, 999999);
});
