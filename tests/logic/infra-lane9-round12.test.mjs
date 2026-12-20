/* Làn 9 vòng 12: EDF tự nối deadline reset 05:00 cho daily owner P1 rank30
 * khi caller không truyền deadlineMs; explicit deadline vẫn thắng.
 *   node --test tests/logic/infra-lane9-round12.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await load('00-bot-manager.mjs', '?lane9r12=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
// 04:55 Asia/Saigon = 21:55 UTC previous day; reset in 5 minutes.
const nearReset = Date.UTC(2026, 11, 19, 21, 55, 0);
const midDay = Date.UTC(2026, 11, 20, 5, 0, 0); // 12:00 Saigon

test('daily owner auto-EDF near 05:00 reset, no caller deadline needed', () => {
  assert.equal(bm.priorityOf('03-daily-core.js'), 130);
  const eff = bm.effectivePriority('03-daily-core.js', 'scene', null, nearReset);
  assert.ok(eff < 130 && eff >= 111, `boosted toward floor, got ${eff}`);
  assert.equal(bm.effectivePriority('03-daily-core.js', 'scene', null, midDay), 130,
    'mid-day: no boost');
});

test('auto-EDF does not lift red-dot rank 35 or far-ring, explicit deadline wins', () => {
  assert.equal(bm.effectivePriority('01-red-dot-module.js', 'scene', null, nearReset),
    bm.priorityOf('01-red-dot-module.js'));
  assert.equal(bm.effectivePriority('11-auto-tianquan.js', 'scene', null, nearReset), 140);
  const explicit = bm.effectivePriority('03-daily-core.js', 'scene', midDay + 60000, midDay);
  assert.ok(explicit < 130, 'explicit deadline still boosts mid-day');
});
