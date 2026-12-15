/* 70-minute play interventions (2026-12-15):
 * - failure popup 23 (_Rzn) auto-closes, incl. negative countdown label,
 *   with bounded retry when close is a no-op;
 * - Phúc Lợi login/festival dots keyed by rpId not fcId, month card 258;
 * - illusion routing Thần Binh/Phi Phong uncrossed, Hóa Linh catalog-only;
 * - in-instance switch guards (Chiến Tuyến, event entry, beast island,
 *   team session, dragon-boat alt join, free-invite agree).
 *   node --test tests/logic/play-70min.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let seq = 0;
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  mod.initialize();
};
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timeouts = [], intervals = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
const runTimeouts = () => { const t = timeouts; timeouts = []; for (const x of t) x.fn(); };

function failSetup(label) {
  timeouts = []; intervals = [];
  globalThis.KVPV_CONFIRM_POPUPS = undefined;
  class Rzn { close() { this.closed = (this.closed || 0) + 1; } }
  const panel = new Rzn();
  Object.assign(panel, {
    parent: {}, visible: true, destroyed: false, title: 'Thất bại',
    contentTxt: { text: 'Thất bại, mua thêm lượt?' },
    okBtn: { label, visible: true, event() {} },
  });
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: ACTOR } } },
    _sst: { _Rzn: Rzn },
    _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  };
  const manager = {
    open() {}, close() {},
    isOpened: id => id === 23,
    getPanelById: id => (id === 23 ? panel : null),
    getDialogById: () => null,
    openTable: { 23: {} },
  };
  globalThis._ft = { _Y4n: { ins: manager } };
  return panel;
}

test('22: failure popup 23 auto-closes despite paid text in content', async () => {
  const panel = failSetup('Đồng ý(10)');
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(panel.closed, 1);
  assert.equal(globalThis.KVPV_CONFIRM_POPUPS.status().history.at(-1)?.kind, 'battle_result');
  globalThis.KVPV_CONFIRM_POPUPS.stop();
});

test('22: negative countdown label still closes; stuck panel retries after 2s', async () => {
  const panel = failSetup('Đồng ý(-1)');
  await load('22-confirm-popups.mjs');
  runTimeouts();
  assert.equal(panel.closed, 1);
  // Immediate re-poll: dedupe holds (no double close).
  intervals.at(-1).fn();
  assert.equal(panel.closed, 1);
  // Still open >2s later (close was a no-op): bounded retry.
  const realNow = Date.now;
  Date.now = () => realNow() + 3000;
  try { intervals.at(-1).fn(); } finally { Date.now = realNow; }
  assert.equal(panel.closed, 2);
  globalThis.KVPV_CONFIRM_POPUPS.stop();
});

const src = name => fs.readFileSync(path.join(ROOT, 'esm/modules', name), 'utf8');

test('01: Phúc Lợi dots keyed by rpId, month card 258 handler present', () => {
  const s = src('01-red-dot-module.mjs');
  assert.match(s, /\[418, \{ act: 101/);
  assert.match(s, /\[595, \{ act: 10001, kind: 'hq' \}\]/);
  assert.doesNotMatch(s, /\[389, \{ act: 101/);
  assert.match(s, /Number\(table\[act\]\[1\]\?\.\[0\]\) !== id/);
  assert.match(s, /festivalClaimReds = \[348, 447, 530, 531, 532, 704, 705, 706, 1090, 1091, 1092, 1093, 1279, 1280, 1281, 594\]/);
  assert.match(s, /freeClaimSpecs\.set\('monthCard'/);
  assert.match(s, /getMonCardAward/);
  assert.match(s, /register\(389, \{ name: 'Phúc Oa Tiên Kỹ'/);
});

test('01: illusion routing uncrossed (Thần Binh / Phi Phong / Hóa Linh)', () => {
  const s = src('01-red-dot-module.mjs');
  assert.match(s, /weaponIllusionTiers = new Map\(\[\[23, 3\], \[24, 4\], \[25, 5\], \[26, 6\], \[872, 7\]\]\)/);
  assert.match(s, /cloak: \{ ids: \[642, 643, 644, 645, 955\], tiers: \[3, 4, 5, 6, 7\]/);
  assert.match(s, /Ảo Hóa Hóa Linh – Trân'.*automatic: false/);
  assert.match(s, /\[641, \{ name: 'Tăng cấp\/Kỹ năng Phi Phong'/);
});

test('in-instance switch guards present', () => {
  assert.match(src('01-red-dot-module.mjs'),
    /function blessingContext\(\) \{\s*\/\/ Entry[\s\S]*?isCommonScene === true && !inFarRing\(\)/);
  assert.ok(src('62-event-priority.mjs').includes("isInMission===true||__getKVPV4()?.status?.()?.inside===true"));
  assert.match(src('23-beast-island.mjs'), /infinite_waiting_safe_common_scene/);
  assert.match(src('23-beast-island.mjs'), /isInMission===true\|\|W\.KVPV_FAR_SCOPE/);
  const team = src('46-team-coordinator.mjs');
  assert.ok(team.indexOf("return 'in_mission'") < team.indexOf("return 'not_common_scene'"),
    'mission checked before common in idleReason');
  assert.match(src('75-dragon-boat-auto.mjs'), /alt_waiting_common_scene_before_join/);
  assert.match(src('22-confirm-popups.mjs'), /freeInvite=id===12&&nativeGeneric&&W\._Ba\?\._\$a\?\.SceneUtil\?\.isCommonScene===true/);
});
