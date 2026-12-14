/* Offline logic tests: boss pending caps (48/47/24). Fake window/model/rpc,
 * fake clock. No game, no native RPC beyond local stubs.
 *   node --test tests/logic/boss-pending.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = 1_700_000_000_000;
Date.now = () => now;
const advance = ms => { now += ms; };

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};

const sceneStub = () => {
  const s = { tag: null, acquireOk: true, released: 0,
    acquire: (lane, tag) => { if (!s.acquireOk) return false; s.tag = tag; return true; },
    renew: () => true,
    release: () => { s.tag = null; s.released++; },
    status: () => ({ tag: s.tag }) };
  return s;
};
let scene = sceneStub();
globalThis.KVPV = { core: { scene } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_MODE = { status: () => ({ autoMaintain: false }), stop: () => {}, armTianQuan: () => {} };
globalThis.KVPV_HITRUN1 = { status: () => ({ running: false }) };

const user = { actorId: ACTOR, isDead: false };
const stage = { auto: true };
function baseBa() {
  return {
    _rJ: { _O$: { ins: user } },
    _Co: { _Mo: { ins: stage } },
    _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
    _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: {} } },
  };
}
globalThis._C = { _Mn: { _Cn: { currentID: 1000 } } };
globalThis._Sa = { svrTime: 1000, notify: { on: () => {}, off: () => {} } };

test('48 guild boss: native-auto pending expires instead of holding priority forever', async () => {
  scene = sceneStub(); globalThis.KVPV.core.scene = scene;
  const model = { inspireEndTime: 2000, leftFightTm: 100, curTeamPassLayer: 1, c_isAutoIn: true };
  globalThis._Ba = { ...baseBa(),
    _a1: { _Rvn: { ins: model }, _h1: { inst: { getMyFightTeamId: () => '55', hasFightTeam: () => true } },
           _qvn: { inst: { getFTBossInfo: () => {} } } },
    _sst: { _Cht: { inst: { rqEtScene: () => {} } } } };
  globalThis._ft = { _uph: { ins: { getMaxLayer: () => 10 } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/48-guild-boss.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_GUILD_BOSS;
  assert.equal(api.priority(), true, 'pending created');
  assert.equal(api.status().reason, 'waiting_native_auto_entry_ack');
  advance(61000); api.sync();
  assert.equal(api.status().pending, null, 'pending dropped after cap');
  assert.equal(api.priority(), false);
  assert.equal(api.status().reason, 'native_auto_entry_ack_timeout');

  // Inspiration lapsing clears immediately, before the cap.
  model.curTeamPassLayer = 2; api.sync();
  assert.ok(api.status().pending, 'new key creates new pending');
  model.inspireEndTime = 500; api.sync(); // until <= svrTime
  assert.equal(api.status().pending, null);
  assert.equal(api.status().reason, 'team_inspiration_expired_no_entry');

  // Manual entry ACK cap.
  model.inspireEndTime = 3000; model.curTeamPassLayer = 3; model.c_isAutoIn = false;
  api.sync();
  assert.ok(api.status().pending?.enterSent, 'entry sent once');
  advance(61000); api.sync();
  assert.equal(api.status().pending, null);
  assert.equal(api.status().reason, 'team_boss_entry_ack_timeout');
  api.stop();
});

test('47 boss team: TTL from invitation, accept-lock released, hold needs lease', async () => {
  scene = sceneStub(); globalThis.KVPV.core.scene = scene; stage.auto = true;
  globalThis.KVPV_GUILD_BOSS = { active: () => false, priority: () => false };
  globalThis.KVPV_TEAM_COORDINATOR = { status: () => ({ accounts: [
    { actor: '99999', role: 'main', power: 10 }, { actor: ACTOR, role: 'clone', power: 5 }] }) };
  globalThis.KVPV_DESKTOP_CONTROL = { status: () => ({ companionRole: 'clone' }) };
  globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ job: 'rảnh' }) };
  const model = { teamPlayerData: [], strengthvalue: 5, auto: false,
    curmapidScene: 2371, curMapLvScene: 1, curlineScene: 1,
    getInvitedList: f => f === 307 ? [['99999', 'leader', 2371, 1, 1, '777']] : [] };
  let joins = 0;
  const rpc = { GetSelfStarsSecretTeamInfo: () => {}, checkCanEnterSenceTeam: () => { joins++; },
    ExitStarsSecretTeam: () => {} };
  globalThis._Ba = { ...baseBa(), _MT: { the_secret_of_the_stars: {
    _Gvt: { instance: model }, _jvt: { ins: rpc } } },
    _sst: { _Cht: { inst: { rqEtScene: () => {} } } } };
  globalThis._Ba._$a.SceneUtil.curScene = 1;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/47-boss-team.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_BOSS_TEAM;
  assert.ok(api.status().pending, 'pending from verified invitation');
  // Join retries keep happening but must not renew the 120s TTL.
  advance(100000); api.sync();
  assert.ok(api.status().pending);
  advance(21000); api.sync();
  assert.equal(api.status().pending, null, 'expired 121s after invitation despite join retries');
  assert.equal(api.status().reason, 'private_boss_invitation_expired');
  assert.ok(joins >= 1);

  // Re-invite, then join confirmed: accept-lock must be released.
  api.sync();
  assert.ok(api.status().pending, 'same team can invite again after expiry');
  model.teamPlayerData = [[ACTOR], ['99999']];
  globalThis._Ba._$a.SceneUtil.curScene = 34;
  api.sync();
  assert.equal(api.status().pending, null);
  assert.equal(api.status().reason, 'private_boss_team_join_confirmed');
  assert.equal(api._handoff().locks.length, 0, 'accept-lock released on join');

  // hold() must not kill stage/TQ when the lease is denied.
  model.teamPlayerData = []; globalThis._Ba._$a.SceneUtil.curScene = 1;
  scene.acquireOk = false; stage.auto = true;
  api.sync();
  assert.ok(api.status().pending);
  assert.equal(api.status().reason, 'combat_scene_lease_denied');
  assert.equal(stage.auto, true, 'stage untouched without lease');
  api.stop();
});

test('24 summon boss: entered fight timeout, dead timeout, epic reserve', async () => {
  scene = sceneStub(); globalThis.KVPV.core.scene = scene; stage.auto = true;
  globalThis.KVPV_BEAST_ISLAND = { status: () => ({ bossLevel: 100 }) };
  globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
  globalThis.KVPV_QUEST_PRIORITY = { blocks: () => false };
  const tickets = { normal: 3, epic: 5 };
  const model = { comItemId: 1, legendItemId: 2, isAutoCall: false };
  class Panel {}
  const panel = new Panel();
  Object.assign(panel, { parent: {}, visible: true, gotoBtn: {}, curCheckBox: { selected: false },
    autoCheckBox: { visible: false }, _hQn: () => {}, _ngt: () => {}, _sUs: () => {}, _nUs: () => {} });
  let inside = false;
  globalThis._Ba = { ...baseBa(), _F_t: { _E_t: { ins: model }, _eUs: Panel },
    _Ic: { _aQ: { ins: { getItemCountById: id => id === 1 ? tickets.normal : tickets.epic } } } };
  globalThis._ft = { _Y4n: { ins: { isOpened: () => true, getPanelById: () => panel, open: () => {} } },
    _po: { ins: { getCfgById: () => inside ? [0,0,0,0,0,0,0,45] : [0,0,0,0,0,0,0,1] } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/24-summon-boss.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_SUMMON_BOSS;
  assert.ok(api.status().pending, 'manual summon sent');
  inside = true; api.sync();
  assert.equal(api.status().reason, 'fighting_summoned_boss');
  advance(901000); api.sync();
  assert.equal(api.status().pending, null, 'fight timeout drops pending');
  assert.equal(api.status().reason, 'summon_boss_fight_timeout');

  // Epic tickets are never auto-spent.
  inside = false; tickets.normal = 0; advance(61000); api.sync();
  assert.equal(api.status().pending, null);
  assert.equal(api.status().reason, 'epic_tickets_reserved');
  api.stop();
});

test('48 exitRetry: each exit phase has its own budget (source pin)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/48-guild-boss.mjs'), 'utf8');
  assert.match(src, /p\.exitPhase!==phase/);
  assert.match(src, /exitRetry\(p,rpc,Date\.now\(\),'boss-map'\)/);
  assert.match(src, /exitRetry\(p,rpc,Date\.now\(\),'old-activity'\)/);
});
