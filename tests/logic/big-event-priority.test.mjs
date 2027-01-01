/* Big timed events first (Abigail, 2026-12-20: "sự kiện lớn phải ưu tiên
 * hàng đầu, hơn cả train"): EVENT_SCHEDULE priority 1-9 + manual list
 * outrank far-ring train/farm/daily; hold is not deferred inside
 * Linh Lung/Phù Văn/Thiên Quan and yieldStage exits the train map.
 *   node --test tests/logic/big-event-priority.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?bigevent=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('event modules rank 5: above popup/cast/daily/red-dot/train/farm, below safety', () => {
  // 2026-12-31: 62-event-priority + 03-timeline moved to rank -2 (event
  // reservation outranks every writer, Tu Vuot is the idle fallback);
  // the big timed event executors stay at rank 5.
  for (const f of ['62-event-priority.js', '03-timeline.js'])
    assert.equal(bm.rankOf(f), -2, f);
  for (const f of ['74-tien-ton-native-auto.js', '75-dragon-boat-auto.js', '60-quiz-auto.js',
    '86-tien-duyen-dai-chien.js', '85-le-hoi-khu-thu-boss.js', '14-eight-floor.js',
    '71-kiem-khieu.js'])
    assert.equal(bm.rankOf(f), 5, f);
  // Runtime rank, not a source regex: a duplicate misc entry for
  // 71-kiem-khieu.js (53) once overwrote rank 5 in the Map while the
  // regex pin still passed. No duplicate keys, no keyless entries.
  const rankSrc = read('esm/modules/00-bot-manager.mjs');
  const rankBlock = rankSrc.slice(rankSrc.indexOf('const MODULE_RANK'),
    rankSrc.indexOf('function rankOf'));
  const rankKeys = [...rankBlock.matchAll(/\['([^']+\.js)',\s*-?\d+\]/g)].map(m => m[1]);
  assert.equal(new Set(rankKeys).size, rankKeys.length, 'MODULE_RANK has no duplicate keys');
  assert.doesNotMatch(rankBlock, /\[\s*-?\d+\s*\]/, 'MODULE_RANK has no keyless entry');
  for (const f of ['22-confirm-popups.js', '08-range-evidence.js', '03-daily-core.js',
    '01-red-dot-module.js', '11-auto-tianquan.js', '17-linh-lung-th.js',
    '16-phu-van-th.js', '12-basic-outside.js'])
    assert.ok(bm.priorityOf('62-event-priority.js') < bm.priorityOf(f), 'event before ' + f);
  assert.equal(bm.rankOf('00-spending-policy.js'), 0);
  assert.ok(bm.priorityOf('62-event-priority.js') < bm.priorityOf('00-spending-policy.js'),
    'event reservation rank -2 now above safety/context rank 0 (2026-12-31)');
  bm.stop();
  assert.equal(bm.acquire('scene', '17-linh-lung-th.js', 5000).ok, true); // train holds scene
  const preempt = bm.acquire('scene', '62-event-priority.js', 5000);
  assert.equal(preempt.ok, true);
  assert.equal(preempt.preempted, '17-linh-lung-th.js', 'big event preempts train lease');
  bm.stop();
});

test('62: big event (priority 1-9/manual) is never deferred behind train', () => {
  const s = read('esm/modules/62-event-priority.mjs');
  assert.match(s, /function isBigEvent\(r\)/);
  assert.match(s, /Number\(r\.priority\)<=9/);
  assert.match(s, /farBossInside\(\)&&!isBigEvent\(reservation\)/, 'upcoming defer only for non-big');
  assert.match(s, /deferInBossScope\(\)&&!isBigEvent\(reservation\)/, 'boss-scope defer only for non-big');
  assert.match(s, /farInside&&isBigEvent\(event\)/, 'yieldStage exits far-ring train map for big event');
  assert.match(s, /if\(isBigEvent\(h\)\)return false/, 'canStageNow vetoes far-ring during big event');
  assert.match(s, /e\.priority>=1&&e\.priority<=9/, 'manual reservation covers priority 1-9 both phases');
});

test('timeline reserves big auto events diet_tho_hao/dua_thuyen with lead', () => {
  const s = read('esm/modules/03-timeline.mjs');
  assert.match(s, /diet_tho_hao:5, dua_thuyen:5/);
});

test('03: big event enters straight from far-ring train map (Dao Tri live 2026-12-20)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.ok(!s.includes('function dispatchFixedWindowV102(t,c){\n    if (inFarRing()) return false;'),
    'timed-event switch must run inside far ring');
  assert.match(s, /if \(inFarRing\(\)\) \{ dispatchFixedWindowV102\(t,c\); return; \}/,
    'untimed daily defers, timed events enter');
  assert.match(s, /\(scene\(\)===22\|\|\(\(common\(\)\|\|inFarRing\(\)\)&&t>=due\.daotri&&daoWindow\(\)\)\)/,
    'dao_nguyen case reachable from train map');
  for (const r of ['daoState', 'vinhReason', 'dcReason', 'tuLaReason', 'hongReason'])
    assert.match(s, new RegExp('!common\\(\\)&&!inFarRing\\(\\).*'+r),
      r + ' common gate bypassed in far ring');
  assert.match(s, /inMission\(\)&&!inFarRing\(\)\).*daoState\.reason='waiting_mission'/,
    'mission latch does not block Dao Tri entry from train map');
});
