/* Monitor shows priority (all P1 since Abigail 2026-12-20; P2/P3 labels
 * only for old-build tabs): grouped with on/total counts, lease holders,
 * waiting reasons, build id, stable ON vs manual-off, seven no-touch lock.
 *   node --test tests/logic/monitor-priority-ui.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const require = createRequire(import.meta.url);
const monitor = require(path.join(ROOT, 'monitor-local.cjs'));

test('applyProfileState tags tier, manual-off and no-touch from payload', () => {
  const row = {
    actor: '12345',
    priority: {
      tiers: {1: 125, 2: 0, 3: 0},
      tierFiles: {1: ['62-event-priority.js', '01-red-dot-module.js', '03-daily-core.js', '28-appearance-auto.js'], 2: [], 3: []},
      leases: {scene: {file: '62-event-priority.js', tier: 1, expiresInMs: 9000}},
    },
    modules: [
      {g: 'KVPV_EVENT_PRIORITY', on: true, r: ''},
      {g: 'KVPV_RED_DOT_MODULE', on: true, r: 'waiting_priority_tier1_62-event-priority.js'},
      {g: 'KVPV_APPEARANCE_AUTO', on: true, r: ''},
    ],
  };
  monitor.applyProfileState(row, [{actor: '12345', modules: {'62-event-priority.js': false}}]);
  const [ev, rd, ap] = row.modules;
  assert.equal(ev.tier, 1);
  assert.equal(ev.manualOff, true, 'profile off = manual off, tier never re-enables');
  assert.equal(ev.on, false);
  assert.equal(rd.tier, 1, 'red-dot is P1, multi-API file still gets its tier for display');
  assert.equal(ap.tier, 1, 'former P3 appearance is P1');
  assert.equal(ap.noTouch, true, 'appearance row carries the seven-system lock');
  assert.match(row.noTouchLabel, /Thần Binh/);
  assert.match(row.noTouchLabel, /bồi dưỡng Ngự Thú/);
});

test('monitor UI groups P1, leases, human waiting reason, build', () => {
  const src = read('monitor-local.cjs');
  assert.match(src, /tierFiles:s\(\(\)=>W\.KVPV_BOT_MANAGER\?\.tiers\?\.\(\)\)/);
  assert.match(src, /TIER_LABEL=\{1:'P1/);
  assert.match(src, /Chờ P\$1 · \$2 đang giữ quyền/);
  assert.match(src, /Đang giữ quyền:/);
  assert.match(src, /TẮT TAY/);
  assert.match(src, /7 hệ khóa, không đụng/);
  assert.ok(src.includes("tc[t].on+'/'+tc[t].total+' BẬT</span>'"));
  assert.match(src, /Tab đang chạy bản cũ \(chưa có ưu tiên P1\) — F5/);
  assert.doesNotMatch(src, /Chưa xếp cấp/, 'internal-API dump section removed');
  assert.match(src, /API nội bộ · '/, 'internal APIs folded to one line');
  assert.doesNotMatch(src, /không ai giữ lease/, 'empty lease line is noise');
  assert.match(src, /⚠ bản cũ #/, 'build badge only on actionable mismatch');
});

test('extension popup payload + UI carry tiers, leases, build, lock', () => {
  const core = read('live/core.cjs');
  assert.match(core, /priority:bm\?\{tiers:bm\.tiers\|\|null,leases:bm\.leases\|\|\{\}\}:null/);
  assert.match(core, /tier:tierOf\('01-red-dot-module\.js'\)/);
  assert.match(core, /buildId:String\(W\.KVPV_V1\?\.build/);
  const popup = read('edge-addon/popup.js');
  assert.doesNotMatch(popup, /Build đang chạy/, 'build pair already in sync status');
  assert.doesNotMatch(popup, /không ai giữ lease/);
  assert.match(popup, /TIER_LABEL/);
  assert.match(popup, /Đang giữ quyền:/);
  assert.match(popup, /Chờ P\$1/);
  assert.match(popup, /7 hệ khóa/);
  assert.match(read('edge-addon/core.js'), /tierOf\('01-red-dot-module\.js'\)/,
    'generated addon core rebuilt from live/core.cjs');
});

test('internal APIs marked + folded, pinned controls keep tier, counts honest', () => {
  const row = {
    actor: '12345',
    priority: {tiers: {1: 125, 2: 0, 3: 0},
      tierFiles: {1: ['62-event-priority.js'], 2: [], 3: []}, leases: {}},
    modules: [
      {g: 'KVPV_EVENT_PRIORITY', on: true, r: ''},
      {g: 'KVPV_SKILL_PACKAGE_PLAYER', on: true, r: '', pinned: true},
      {g: 'KVPV_DAILY', on: false, r: '', pinned: true},
      {g: 'KVPV_SPENDING_POLICY', on: true, r: ''},
      {g: 'KVPV_SKILL_PACING', on: true, r: ''},
    ],
  };
  monitor.applyProfileState(row, []);
  const byG = Object.fromEntries(row.modules.map(m => [m.g, m]));
  assert.equal(byG.KVPV_SKILL_PACKAGE_PLAYER.tier, 1, 'pinned Skill Package not dumped as internal');
  assert.equal(byG.KVPV_DAILY.tier, 1, 'ambiguous Daily alias pinned P1');
  assert.equal(byG.KVPV_SPENDING_POLICY.internal, true);
  assert.equal(byG.KVPV_SKILL_PACING.internal, true);
  assert.equal(row.total, 3, 'badge counts shown modules, not helper APIs');
  assert.equal(row.activeCount, 2);
});

test('old-build tab (no priority) hides nothing', () => {
  const row = {actor: '1', priority: null, modules: [
    {g: 'KVPV_SPENDING_POLICY', on: true, r: ''},
    {g: 'KVPV_SKILL_PACKAGE_PLAYER', on: true, r: '', pinned: true},
  ]};
  monitor.applyProfileState(row, []);
  assert.ok(row.modules.every(m => !m.internal), 'rows stay visible under F5 warning');
  assert.equal(row.total, 2);
});

test('92 + Combat TH300 stale rows dropped, 08/50 always-on, Thiên Quan reasons human', () => {
  const row = {actor: '12345', priority: {tiers: {1: 125, 2: 0, 3: 0},
      tierFiles: {1: ['08-range-evidence.js', '50-companion-combat.js'], 2: [], 3: []}, leases: {}},
    modules: [
      {g: 'KVPV_RECURSIVE_CAST', on: true, r: 'singularity_recursive'},
      {g: 'KVPV_TH300', on: true, r: 'casting_native_skill'},
      {g: 'KVPV_SKILL_PACKAGE_PLAYER', on: false, r: 'ring_self_recovery_too_close', pinned: true},
      {g: 'KVPV_COMPANION_COMBAT', on: false, r: '', pinned: true},
    ]};
  monitor.applyProfileState(row, [{actor: '12345', modules: {'08-range-evidence.js': false, '50-companion-combat.js': false}}]);
  assert.deepEqual(row.modules.map(m => m.g), ['KVPV_SKILL_PACKAGE_PLAYER', 'KVPV_COMPANION_COMBAT'], 'no stale 92/TH300 row');
  assert.ok(row.modules.every(m => m.alwaysOn && m.on && !m.manualOff && !m.canToggle), '08/50 LUÔN BẬT despite stale profile');
  const src = read('monitor-local.cjs');
  assert.match(src, /LUÔN BẬT/);
  assert.match(src, /chủ cast · xoay/);
  assert.match(src, /ring_self_recovery_too_close:'Đang tự lùi ra vòng 305/);
  assert.match(src, /centre_tap_owner:'Đang lao vào tâm boss/);
  assert.match(src, /stage_auto_rewrite_final_wave:'Thiên Quan: đã kích Tự Vượt/);
  assert.doesNotMatch(src, /Đệ quy cast|opt-in\)'/, 'no 92 label');
  const popup = read('edge-addon/popup.js');
  assert.match(popup, /LUÔN BẬT/);
  assert.match(popup, /ring_self_recovery_too_close:'Đang tự lùi/);
  assert.match(popup, /KVPV_RECURSIVE_CAST/, 'popup filters stale 92 row');
  assert.match(popup, /KVPV_TH300/, 'popup filters stale TH300 row');
  assert.doesNotMatch(popup, /Combat TH300/, 'no TH300 label in popup');
  const core = read('live/core.cjs');
  assert.match(core, /Skill package · Nhân vật/);
  assert.match(core, /Skill package · Companion/);
  assert.match(core, /alwaysOn:true/);
  assert.doesNotMatch(core, /TH300/, 'no TH300 in core payload');
  assert.doesNotMatch(read('esm/modules/09-modes.mjs'), /TH300/, 'modes renamed to BOSS_SKILL');
  assert.match(read('esm/modules/09-modes.mjs'), /BOSS_SKILL_SCAN/);
  assert.doesNotMatch(core, /Digit1','Digit2','Digit3','Digit4','Digit5','KeyQ','KeyW/, 'WSAD stays removed');
});
