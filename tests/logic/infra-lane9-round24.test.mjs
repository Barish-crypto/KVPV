/* Làn 9 vòng 24: bot-manager status cache freeze chống caller mutate.
 *   node --test tests/logic/infra-lane9-round24.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('bot manager status cache resists caller mutation', async () => {
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r24=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  const first = bm.status();
  try { first.activeTasks = 999; first.counters.accepted = 999; } catch { /* frozen ok */ }
  const second = bm.status();
  assert.notEqual(second.activeTasks, 999);
  assert.notEqual(second.counters.accepted, 999);
});
