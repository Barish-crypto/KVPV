/* EVENT_SCHEDULE vs real game client.
 * Source of truth: client-files-game/configs_yuenan.mpacks decoded 2026-11-22
 * (commit 536ece3e): activity_all + scene_limittime (day 1=Mon..7=Sun -> JS
 * day%7, i.e. 0=Sun..6=Sat here). The 17.6MB JS bundle itself contains no
 * schedule table: it loads assets/configs_yuenan.mpacks at runtime
 * (_Sa.loadCfg / getCfg("scene_limittime") / getCfg("activity_all")).
 * Re-verified 2026-12-20 (Sunday): 19:00 Dao Tri, 19:30 Tien Ton,
 * 19:45 Vinh Du, 20:00 Kiem Khieu, 20:30 Tu La, 20:45 Hong Hoang,
 * 21:00 Thien The (NOT Dinh Cao), 21:30-22:00 Chien Tuyen.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function scheduleRows(src) {
  // Table is priority-ordered now (honghoang first), not dao_nguyen-first;
  // anchor on the EVENT_SCHEDULE declaration itself.
  const m = src.match(/const EVENT_SCHEDULE = \[[\s\S]*?\n  \];/);
  assert.ok(m, 'EVENT_SCHEDULE array found');
  const rows = {};
  for (const line of m[0].split('\n')) {
    const km = line.match(/\{key:'([^']+)'/);
    if (!km) continue;
    const slots = line.match(/slots:\[([^\]]*)\]/)?.[1].replace(/'/g, '').split(',').filter(Boolean) || [];
    const instants = line.match(/instants:\[([^\]]*)\]/)?.[1].replace(/'/g, '').split(',').filter(Boolean) || [];
    const days = line.match(/days:\[([^\]]*)\]/)?.[1].split(',').filter(Boolean).map(Number) ?? null;
    rows[km[1]] = { slots, instants, days };
  }
  return rows;
}

// key -> [slots/instants, days|null=daily]; JS days 0=Sun..6=Sat.
const EXPECTED = {
  dao_nguyen: [['19:00-19:30'], [0, 1, 3, 5]],
  tien_phuc: [['15:00', '15:30', '18:00', '18:30', '23:00'], null],
  tien_ton: [['19:30-19:45'], null],
  diet_tho_hao: [['20:00-20:30'], [4, 5, 6]],
  vinh_du: [['19:45-20:00'], null],
  tranh_ba_tu_phuong: [['20:30-20:45'], [6]],
  tranh_ba_dinh_cao: [['21:00-21:30'], [2, 4, 6]],
  tien_ma: [['20:30-20:45'], [5]],
  tu_la: [['20:30-20:45'], [0, 1, 2, 3]],
  tien_duyen_tac_chien: [['20:00-20:25'], [1]],
  chien_doi: [['20:00-20:27'], [3]],
  sa_thanh: [['20:00-20:30'], [2]],
  tam_tien: [['19:00-19:30'], [2, 6]],
  thien_the: [['21:00-21:30'], [0, 1, 3, 5]],
  honghoang: [['11:30-12:00', '20:45-21:00'], null],
  tientuyen: [['12:00-12:25', '21:30-22:00'], null],
  lanhdia: [['12:30-12:45'], null],
  dua_thuyen: [['15:00-15:30'], null],
  ho_tong: [['15:15-17:00', '21:45-22:45'], null],
  trieu_hoi: [['12:40-13:45'], null],
  dau_phap_dinh_cao: [['20:00-20:30'], [0]],
  tien_vuc_tranh_phong: [['20:30-20:45'], [5]],
  di_tich_co_than: [['20:30-20:45'], [4]],
  kiem_tien_dau_phap: [['20:00-20:30'], [1, 2, 3, 4, 5, 6]],
  kiem_khieu_quan_hung: [['20:00-20:30'], [0]],
  cong_thanh_chien: [['10:00-22:00'], null],
  tru_tien_dai_chien: [['10:00-22:00'], [3, 4, 5, 6, 0]],
  boss_thien_mo: [['06:00-03:00'], null],
  quan_hung_truc_loc: [['10:00-23:00'], null],
  tho_hao_lsv: [['20:00-20:30'], [4, 5, 6]],
};

test('03 EVENT_SCHEDULE matches client-decoded table (30 events)', () => {
  const rows = scheduleRows(read('esm/modules/03-daily-core.mjs'));
  assert.equal(Object.keys(rows).length, 30);
  for (const [key, [times, days]] of Object.entries(EXPECTED)) {
    assert.ok(rows[key], key);
    assert.deepEqual([...rows[key].slots, ...rows[key].instants], times, key + ' times');
    assert.deepEqual(rows[key].days, days, key + ' days');
  }
});

test('03 is the only event schedule table; 04 has no stale copy', () => {
  const a = scheduleRows(read('esm/modules/03-daily-core.mjs'));
  assert.ok(Object.keys(a).length > 10);
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine removed, no stale EVENT_SCHEDULE copy');
  assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
});

test('21:00 alternates: Dinh Cao Tue/Thu/Sat vs Thien The Sun/Mon/Wed/Fri', () => {
  const rows = scheduleRows(read('esm/modules/03-daily-core.mjs'));
  const all = [...rows.tranh_ba_dinh_cao.days, ...rows.thien_the.days].sort();
  assert.deepEqual(all, [0, 1, 2, 3, 4, 5, 6]);
  // Sunday evening chain ends 22:00 with Chien Tuyen; no Dinh Cao on Sunday.
  assert.ok(!rows.tranh_ba_dinh_cao.days.includes(0));
  assert.ok(rows.thien_the.days.includes(0));
  assert.ok(rows.vinh_du.slots.includes('19:45-20:00'));
  assert.ok(rows.tientuyen.slots.includes('21:30-22:00'));
});

test('dcPrepare holds only on Dinh Cao days unless server reports open', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /function dcDay\(\)\{[^}]*\[2,4,6\][^}]*vnClock\(\)\.day/);
  assert.match(s, /\(dcDay\(\)\|\|dcData\(\)\.open\)/);
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine removed, no dcDay copy');
  const defs = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('function dcDay('));
  assert.deepEqual(defs, ['03-daily-core.mjs'], 'dcDay defined in 03 only');
});
