/* Monitor shows the 3 priority tiers (Abigail, 2026-12-15): grouped
 * P1/P2/P3 with on/total counts, current lease holders, human-readable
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
      tiers: {1: 52, 2: 34, 3: 38},
      tierFiles: {1: ['62-event-priority.js'], 2: ['01-red-dot-module.js'], 3: ['28-appearance-auto.js']},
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
  assert.equal(rd.tier, 2, 'multi-API file still gets its tier for display');
  assert.equal(ap.tier, 3);
  assert.equal(ap.noTouch, true, 'appearance row carries the seven-system lock');
  assert.match(row.noTouchLabel, /Thần Binh/);
  assert.match(row.noTouchLabel, /bồi dưỡng Ngự Thú/);
});

test('monitor UI groups P1/P2/P3, leases, human waiting reason, build', () => {
  const src = read('monitor-local.cjs');
  assert.match(src, /tierFiles:s\(\(\)=>W\.KVPV_BOT_MANAGER\?\.tiers\?\.\(\)\)/);
  assert.match(src, /TIER_LABEL=\{1:'P1/);
  assert.match(src, /Chờ P\$1 · \$2 đang giữ quyền/);
  assert.match(src, /Đang giữ quyền:/);
  assert.match(src, /TẮT TAY/);
  assert.match(src, /7 hệ khóa, không đụng/);
  assert.ok(src.includes("tc[t].on+'/'+tc[t].total+' BẬT</span>'"));
  assert.match(src, /build cũ chưa có — cần F5/);
});

test('extension popup payload + UI carry tiers, leases, build, lock', () => {
  const core = read('live/core.cjs');
  assert.match(core, /priority:bm\?\{tiers:bm\.tiers\|\|null,leases:bm\.leases\|\|\{\}\}:null/);
  assert.match(core, /tier:tierOf\('01-red-dot-module\.js'\)/);
  assert.match(core, /buildId:String\(W\.KVPV_V1\?\.build/);
  const popup = read('edge-addon/popup.js');
  assert.match(popup, /TIER_LABEL/);
  assert.match(popup, /Đang giữ quyền:/);
  assert.match(popup, /Chờ P\$1/);
  assert.match(popup, /7 hệ khóa/);
  assert.match(read('edge-addon/core.js'), /tierOf\('01-red-dot-module\.js'\)/,
    'generated addon core rebuilt from live/core.cjs');
});
