/* Satellite free-claim latches:
 * - 57 targetIds cached an empty result forever if item config was not
 *   loaded on the first scan.
 * - 65/68 status() hardcoded enabled:true and 65 tick ignored stop(), so
 *   a stopped module still claimed via sync() and rearm never saw it stop.
 * - 40 sampled ownsProgression() only at initialize (before 99 starts the
 *   red-dot module), so it could double-send soul-stone upgrades with the
 *   core red-16 handler.
 *   node --test tests/logic/red-dot-satellite-free-claims.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = (file, tag) => import(pathToFileURL(path.join(ROOT, 'esm/modules/' + file)).href + '?' + tag);
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
globalThis.KVPV_V1 = {timers: {setInterval: () => 1, clearInterval: () => {}}};
globalThis.KVPV_CONFIRM_POPUPS = {beforeTask: () => false};
globalThis.KVPV_DAILY = {quickState: () => ({running: false, owner: 'red-dot', job: 'rảnh', step: 'idle'}),
  config: {tinhThanMainId: 'actor-1'}};

test('57 rescans target ids when item config loads late', async () => {
  let itemName = 'unknown';
  const row = [501, 601, 0, 1, 0, 2, 0, 0, [0, 0], [1, 1], 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  globalThis._Ba = {
    _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}},
    _$a: {SceneUtil: {isCommonScene: false}, _yo: {ins: {isInMission: false}}},
    _Iwt: {_Dwt: {instance: {getCurBuyNum: () => 0}}, _rLt: {instance: {_uLt: () => {}}}},
    _ke: {_Le: {instance: {curSvipLv: 0}}},
    _$qt: {_tKt: {ins: {curLV: 1}}},
    _IY: {_BY: {ins: {getActIsOpen: () => true}}},
  };
  globalThis._ft = {
    _AY: {ins: {_PY: {501: row}, getCfgs: () => [row]}},
    _mY: {ins: {getItemCfgById: () => [601, itemName]}},
  };
  globalThis.KVPV_FREE_TREASURE = {busy: () => false};
  globalThis.KVPV_DAILY_CLOCK = {key: () => '2027-01-02'};
  delete globalThis.KVPV_FREE_DAILY_BAG;
  const mod = await load('57-free-daily-bag.mjs', 'sat57');
  mod.initialize();
  const api = globalThis.KVPV_FREE_DAILY_BAG;
  assert.equal(api.status().matches.length, 0);
  itemName = 'Túi Phúc Mệnh Tuyệt';
  const realNow = Date.now;
  Date.now = () => realNow() + 61000;
  try { api.sync(); } finally { Date.now = realNow; }
  assert.equal(api.status().matches.length, 1, 'late-loaded item config is picked up');
  api.stop();
});

test('65 stop() actually stops award claims and status reports it', async () => {
  let daily = true, claims = 0;
  globalThis._Ba = {
    _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}},
    _$a: {SceneUtil: {isCommonScene: true}, _yo: {ins: {isInMission: false}}},
    _Yo: {marryFight: {
      _Z9t: {ins: {hasDailyAwd: () => daily, hasLastTimeReward: () => false,
        getDailyState: () => ({seg: 1}), getCurScore: () => 0, getCurLev: () => 0,
        getSegAwdList: () => [], getRemainCount: () => 0, getWifeInfo: () => [],
        getFightInfo: () => [], getCanRef: () => false, getTotalFightVal: () => 0}},
      _qGt: {ins: {GetMarryArenaDailyAward: () => { claims++; }}},
    }},
  };
  globalThis.KVPV_EVENT_PRIORITY = {hold: () => null};
  delete globalThis.KVPV_MARRY_ARENA;
  const mod = await load('65-marry-arena.mjs', 'sat65');
  mod.initialize();
  const api = globalThis.KVPV_MARRY_ARENA;
  assert.equal(claims, 1, 'daily award claimed while enabled');
  api.stop();
  assert.equal(api.status().enabled, false, 'status reports stopped');
  daily = false;
  api.sync();
  assert.equal(api.status().confirmed, 0, 'sync after stop does not process the award ACK');
  assert.equal(claims, 1);
});

test('68 status reports stopped', async () => {
  globalThis._Ba = {
    _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}},
    __1: {sea_login_award: {FitActIdToDatas: {}, _m1: {instance: {getStateList: () => []}}},
      activity_guide: {_ue: {instance: {curActId: 0, getAwardState: () => 0}}, _lin: {instance: {}}},
      sea_treasure: null},
    _IY: {_BY: {ins: {getActIsOpen: () => false}}, _WRt: {ins: {}}},
    _EEt: {_GEt: {inst: {}}, _OEt: {inst: {}}},
    _ze: {_Ve: {ins: {}}, _pmt: {ins: {}}},
  };
  globalThis.KVPV_FESTIVAL_FREE = undefined;
  delete globalThis.KVPV_FESTIVAL_FREE;
  const mod = await load('68-festival-free.mjs', 'sat68');
  mod.initialize();
  const api = globalThis.KVPV_FESTIVAL_FREE;
  api.stop();
  assert.equal(api.status().enabled, false);
});

test('40 yields to red-dot core that starts after its initialize', async () => {
  let owns = false, red16 = false, sent = 0;
  const slots = new Map([[11, 9001]]);
  globalThis._Ba = {
    _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false, equipsDic: {keys: [1]}}}},
    _$a: {SceneUtil: {isCommonScene: true}, _yo: {ins: {isInMission: false}}},
    _ZE: {_Qgt: {ins: {getValueByPos: () => slots, vipIsOpen: false, otherValue: [0, false, 0, 0]}},
      _Jgt: {ins: {oneKeyHandler: () => { sent++; }}}},
    _Ic: {_aQ: {ins: {getItemsByBagType: () => [[9101]], getItemCountById: () => 1}}},
    _Xo: {_Ko: {instance: {getRpKeyState: () => red16}}},
  };
  globalThis._ft = {_Qyn: {ins: {stoneMaxLv: 10, maxLv: 10,
    getCfgById: id => id === 9101 ? [0, 0, 0, 1, 0, 2, 2] : [0, 0, 0, 1, 0, 1, 2],
    getUpStoneByLev: () => [0, 0]}}};
  globalThis.KVPV_RED_DOT_MODULE = {ownsProgression: () => owns};
  globalThis.KVPV_MATERIAL_RESERVE = {active: false};
  globalThis.KVPV_UPGRADES = {config: {daHon: true}, busy: () => false, run: () => {}};
  globalThis.KVPV_BG_RESOURCES = {config: {enabled: {soulStone: true}}, status: () => ({pending: null})};
  globalThis.KVPV_PARALLEL_ACTIONS = {legacyBusy: () => false, canDirectDuringPve: () => false};
  globalThis.KVPV_DAILY = {quickState: () => ({running: true, owner: 'daily', job: 'rảnh', step: 'idle'})};
  delete globalThis.KVPV_SOUL_STONE_FAST;
  const mod = await load('40-soul-stone-fast.mjs', 'sat40');
  mod.initialize();
  const api = globalThis.KVPV_SOUL_STONE_FAST;
  owns = true; red16 = true;
  api.sync();
  assert.equal(sent, 0, 'no double-send with core red-16 handler');
  assert.match(api.status().reason, /red_dot/);
  api.stop();
});
