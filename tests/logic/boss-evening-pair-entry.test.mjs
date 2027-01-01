/* Abigail live 2026-12-21 evening: Boss Yeu Vuong / Man Hoang / Tinh Than /
 * Ma Than did not auto-enter. Root: untimed boss jobs sat at the bottom of
 * dispatch behind train re-entry, and begin() rejected untimed jobs >=17h.
 * Flow chốt: Tinh Than + Ma Than only when BOTH accounts online; higher-power
 * main creates highest-floor room, enters, invites clone; clone accepts the
 * main invite (47-boss-team); OK popups clicked on both accounts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('boss jobs exempt from 05-17h untimed pause (03)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /BOSS_JOB_TYPES=\['tinhthan','bossnhom','manhoang','yeuvuong','thanthu'\]/);
  assert.match(s, /!BOSS_JOB_TYPES\.includes\(type\)&&Number\.isFinite\(vnHour\)/);
  // 04-engine removed; BOSS_JOB_TYPES is defined in 03 only.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
  const defs = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('BOSS_JOB_TYPES='));
  assert.deepEqual(defs, ['03-daily-core.mjs'], 'single BOSS_JOB_TYPES definition');
});

test('boss entry dispatch runs at night and before train', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /function dispatchBoss\(t\)\{/);
  assert.match(s, /dispatchFixedWindowV102\(now\(\),vnTime\(\)\)\)return;\}catch[\s\S]{0,200}dispatchBoss\(now\(\)\)/);
  assert.match(s, /if\(dispatchBoss\(t\)\)return;/);
  const bossAt = s.indexOf('if(dispatchBoss(t))return;');
  const trainAt = s.indexOf('if (C.asyncStagePriority');
  assert.ok(bossAt > 0 && trainAt > bossAt, 'boss before train re-entry');
});

test('untimed bosses blocked in 19-22h evening event block (A, 2026-12-30)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  const at = s.indexOf('function dispatchBoss(t){');
  assert.ok(at > 0, 'dispatchBoss found');
  assert.match(s.slice(at, at + 700), /if\(tuVuotEveningYield\(\)\)return false;/);
});

test('tinh than pair gate: both online, higher-power main only', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /waiting_both_accounts_online/);
  assert.match(s, /clone_waiting_main_invite/);
  assert.match(s, /myPower>=Number\(clone\?\.power\|\|0\)/);
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine removed, no duplicate pair gate');
});

test('ma than pair gate: clone online peer required, higher-power main', () => {
  const s = read('esm/modules/01-red-dot-module.mjs');
  assert.match(s, /waiting_both_accounts_online/);
  assert.match(s, /clone_waits_for_higher_power_main/);
  assert.match(s, /clone_waits_for_main_invite/);
});

test('47 boss team: leader invites clone, clone joins leader room', () => {
  const s = read('esm/modules/47-boss-team.mjs');
  assert.match(s, /CreateStarsSecretTeam/);
  assert.match(s, /InviteOutMapUserJoinTeam\(Number\(id\)\)/);
  assert.match(s, /checkCanEnterSenceTeam\(\[p\.map,p\.level,p\.line,p\.team\]\)/);
  assert.match(s, /b\.power-a\.power/);
});

test('popup OK button clicked, spend content still blocked', () => {
  const s = read('esm/modules/22-confirm-popups.mjs');
  assert.match(s, /\(\?:dong y\|ok\)/);
  assert.match(s, /paidText=\/\\b\(knb\|nguyen bao/);
});
