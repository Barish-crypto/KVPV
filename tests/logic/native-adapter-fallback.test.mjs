import test from 'node:test';
import assert from 'node:assert/strict';

// Làn 16: game update đổi tên segment obfuscate thì adapter phải tự giải
// lại đường bằng anchor prototype, không khởi tạo singleton hàng loạt,
// không nhận decoy, và tự hồi phục khi native xuất hiện muộn.
const adapter = await import('../../esm/modules/00-native-adapter.mjs');

function boot(win) {
  globalThis.window = win;
  adapter.initialize();
  return win.KVPV_NATIVE;
}
function userClass(actorId, counter) {
  class U {
    get actorId() { return actorId; }
    get isDead() { return false; }
    selectTar() {}
  }
  Object.defineProperty(U, 'ins', { get() { if (counter) counter.n++; return U._i ??= new U(); } });
  return U;
}
function sceneClass(id) {
  class S {
    get curSceneId() { return id; }
    get intoSce() { return [id]; }
    get isInMission() { return false; }
  }
  S.ins = new S();
  return S;
}
function panelClass() {
  class P { open() {} close() {} isOpened() { return false; } openByActionId() {} }
  P.ins = new P();
  return P;
}

test('native còn nguyên: trả đúng object cũ, status native + path', () => {
  const U = userClass(42);
  const api = boot({ _Ba: { _rJ: { _O$: U }, _$a: { _yo: sceneClass(1001) } }, _ft: { _Y4n: panelClass() } });
  assert.equal(api.user().actorId, 42);
  assert.equal(api.scene().curSceneId, 1001);
  const st = api.status();
  assert.equal(st.user, 'native');
  assert.equal(st.scene, 'native');
  assert.equal(st.panelManager, 'native');
  assert.equal(st.paths.user, '_Ba._rJ._O$.ins');
  assert.equal(st.scans.user, 0);
});

test('đổi tên lá _O$ và giữa _rJ: quét sâu 2 cấp theo anchor prototype', () => {
  const api = boot({ _Ba: { _x9: { _Qq: userClass(7) }, _z1: { _Ww: sceneClass(2002) } }, _ft: {} });
  assert.equal(api.user().actorId, 7);
  assert.equal(api.scene().curSceneId, 2002);
  const st = api.status();
  assert.equal(st.user, 'fallback');
  assert.equal(st.paths.user, '_Ba._x9._Qq.ins');
  assert.equal(st.paths.scene, '_Ba._z1._Ww.ins');
  // Cache: gọi lại không quét thêm.
  const scans = st.scans.user;
  api.user(); api.user();
  assert.equal(api.status().scans.user, scans);
});

test('decoy chỉ có actorId không bị khởi tạo, không được nhận', () => {
  const counter = { n: 0 };
  class Decoy { get actorId() { return 999; } }
  Object.defineProperty(Decoy, 'ins', { get() { counter.n++; return new Decoy(); } });
  const api = boot({ _Ba: { _aa: { _Dd: Decoy }, _bb: { _Ee: userClass(5) } }, _ft: {} });
  assert.equal(api.user().actorId, 5);
  assert.equal(counter.n, 0);
});

test('panel manager đổi tên _Y4n: giải lại dưới _ft theo anchor', () => {
  const api = boot({ _Ba: {}, _ft: { _Kk9: panelClass(), _Other: class { open() {} close() {} } } });
  assert.equal(typeof api.panelManager().openByActionId, 'function');
  assert.equal(api.status().paths.panelManager, '_ft._Kk9.ins');
});

test('selector _rtt đổi tên: accessor skills vẫn trả bảng active', () => {
  const api = boot({ _Ba: {}, _ft: {} });
  const rows = [[8001, 0, 1], [8002, 0, 1]];
  const sel = { _newName: rows, get skills() { return rows; } };
  const out = api.selectorRows(sel);
  assert.equal(out.source, 'accessor');
  assert.equal(out.active, rows);
  const native = api.selectorRows({ _rtt: rows, _wet: [] });
  assert.equal(native.source, 'native');
});

test('native xuất hiện muộn: miss-cache hết hạn thì tự giải lại, không chờ người', () => {
  const win = { _Ba: {}, _ft: {} };
  const api = boot(win);
  assert.equal(api.user(), null);
  assert.equal(api.status().user, 'missing');
  win._Ba._rJ = { _O$: userClass(11) };
  // Trong cửa sổ miss-cache 2s chưa quét lại; qua cửa sổ phải tự thấy.
  const realNow = Date.now;
  try {
    Date.now = () => realNow() + 3000;
    assert.equal(api.user().actorId, 11);
  } finally { Date.now = realNow; }
});

test('root _Ba đổi tên: dò root mới trên window theo segment giữa còn đúng', () => {
  const api = boot({ _Xx9: { _rJ: { _O$: userClass(21) }, _$a: { _yo: sceneClass(3003) } }, _ft: {} });
  assert.equal(api.user().actorId, 21);
  assert.equal(api.scene().curSceneId, 3003);
  assert.equal(api.status().paths.user, '_Xx9._rJ._O$.ins');
});

test('root + giữa + lá đều đổi tên: dò namespace lớn, chấm anchor, bỏ decoy root', () => {
  const filler = {};
  for (let i = 0; i < 40; i++) filler['_f' + i] = { _c: class { open() {} } };
  const api = boot({
    KVPV_FAKE: { _rJ: { _O$: userClass(999) } },
    _DecoyRoot: filler,
    _NewRoot: { ...filler, _m1: { _l1: userClass(33) } },
    _ft: {},
  });
  assert.equal(api.user().actorId, 33);
  assert.equal(api.status().paths.user, '_NewRoot._m1._l1.ins');
});

test('root _ft đổi tên: panel manager vẫn giải được', () => {
  const api = boot({ _Ba: {}, _Gg9: { _Y4n: panelClass() } });
  assert.equal(typeof api.panelManager().openByActionId, 'function');
  assert.equal(api.status().paths.panelManager, '_Gg9._Y4n.ins');
});

test('vòng 3: 4 hot path mới giải native + đổi tên đều được', () => {
  class SceneCls { }
  SceneCls.currentID = 1001; SceneCls.effectConfig = {}; SceneCls.currentType = 1;
  class Stage { get curLv() { return 80; } get curWare() { return 3; } get auto() { return true; } }
  Stage.ins = new Stage();
  class Bag { getItemCountById() { return 5; } getItemsByBagType() { return []; } get isBagInited() { return true; } }
  Bag.ins = new Bag();
  class Roles { getRole() { return null; } getRoles() { return {}; } leaveRole() {} }
  Roles.instance = new Roles();
  const api = boot({
    _C: { _Mn: { _Cn: SceneCls }, _Ba: Roles },
    _Ba: { _Co: { _Mo: Stage }, _Ic: { _aQ: Bag } },
    _ft: {},
  });
  assert.equal(api.sceneId(), 1001);
  assert.equal(api.stageModel().curLv, 80);
  assert.equal(api.bag().getItemCountById(), 5);
  assert.equal(typeof api.roleManager().getRoles, 'function');
  const st = api.status();
  assert.equal(st.sceneClass, 'native');
  assert.equal(st.stageModel, 'native');
  assert.equal(st.bag, 'native');
  assert.equal(st.roleManager, 'native');

  // Đổi tên mọi segment giữa/lá: vẫn giải bằng anchor.
  const api2 = boot({
    _C: { _x1: { _y1: SceneCls }, _x2: Roles },
    _Ba: { _x3: { _y3: Stage }, _x4: { _y4: Bag } },
    _ft: {},
  });
  assert.equal(api2.sceneId(), 1001);
  assert.equal(api2.stageModel().curWare, 3);
  assert.equal(api2.bag().getItemCountById(), 5);
  assert.equal(typeof api2.roleManager().getRole, 'function');
  assert.equal(api2.status().paths.bag, '_Ba._x4._y4.ins');
  assert.equal(api2.status().paths.roleManager, '_C._x2.instance');
});

test('vòng 3: fingerprint resource version.bin đổi = changed', () => {
  const mk = hash => ({
    _Ba: {}, _ft: {},
    performance: { getEntriesByType: () => [
      { name: `https://cdn.example/versions/version__${hash}.bin` },
      { name: 'https://cdn.example/versions/assets__abc123.mpack' },
    ] },
  });
  const win = mk('hashAAA');
  const api = boot(win);
  const st1 = api.status();
  assert.equal(st1.resources.versionBinHash, 'hashAAA');
  assert.equal(st1.resources.versionedCount, 2);
  assert.equal(st1.changed, false);
  // Hot-reload sau khi game update resource: fingerprint cũ còn trên window.
  const win2 = mk('hashBBB');
  win2.__KVPV_NATIVE_FP = win.__KVPV_NATIVE_FP;
  const api2 = boot(win2);
  const st2 = api2.status();
  assert.equal(st2.resources.versionBinHash, 'hashBBB');
  assert.equal(st2.changed, true);
  assert.notEqual(st2.fingerprint, st1.fingerprint);
});

test('vòng 4: config + sceneEntry giải native và khi đổi tên', () => {
  class Cfg { getCfgById() { return [1]; } getCreId() { return 1; } getCfgHD() { return null; } }
  Cfg.ins = new Cfg();
  class Entry { rqEtScene() { return true; } swpCpy() {} getCpAward() {} }
  Entry.inst = new Entry();
  const api = boot({ _ft: { _po: Cfg }, _Ba: { _sst: { _Cht: Entry } } });
  assert.deepEqual(api.config().getCfgById(), [1]);
  assert.equal(api.sceneEntry().rqEtScene(), true);
  assert.equal(api.status().config, 'native');
  assert.equal(api.status().sceneEntry, 'native');
  const api2 = boot({ _ft: { _zz: Cfg }, _Ba: { _qq: { _ww: Entry } } });
  assert.deepEqual(api2.config().getCfgById(), [1]);
  assert.equal(api2.sceneEntry().rqEtScene(), true);
  assert.equal(api2.status().paths.config, '_ft._zz.ins');
  assert.equal(api2.status().paths.sceneEntry, '_Ba._qq._ww.inst');
});

test('vòng 4: fingerprint không false-positive khi resource tải thêm', () => {
  const entries = [{ name: 'https://cdn.example/versions/version__hashAAA.bin' }];
  const win = { _Ba: {}, _ft: {}, performance: { getEntriesByType: () => entries } };
  const api = boot(win);
  const st1 = api.status();
  entries.push({ name: 'https://cdn.example/versions/assets__new999.mpack' });
  // Qua cache 10s để resources đọc lại; hash version.bin + paths không đổi.
  const realNow = Date.now;
  try {
    Date.now = () => realNow() + 11000;
    const st2 = api.status();
    assert.equal(st2.resources.versionedCount, 2);
    assert.equal(st2.fingerprint, st1.fingerprint);
    assert.equal(st2.changed, false);
  } finally { Date.now = realNow; }
});

test('vòng 5: configLv + teamModel giải native và khi đổi tên', () => {
  class CfgLv { getCfgByLv() { return [2]; } getSpeCfgByLv() { return null; } }
  CfgLv.ins = new CfgLv();
  class Team { getHasTeams() { return true; } getHasTeamByType() { return false; } get teamtype() { return 1; } }
  Team.ins = new Team();
  const api = boot({ _ft: { _h$: CfgLv }, _Ba: { _cm: { _q3t: Team } } });
  assert.deepEqual(api.configLv().getCfgByLv(), [2]);
  assert.equal(api.teamModel().getHasTeams(), true);
  assert.equal(api.status().configLv, 'native');
  assert.equal(api.status().teamModel, 'native');
  const api2 = boot({ _ft: { _zz: CfgLv }, _Ba: { _qq: { _ww: Team } } });
  assert.deepEqual(api2.configLv().getCfgByLv(), [2]);
  assert.equal(api2.teamModel().getHasTeams(), true);
  assert.equal(api2.status().paths.teamModel, '_Ba._qq._ww.ins');
});

test('vòng 6: sceneUtil + taskModel + taskConfig giải native và khi đổi tên', () => {
  const SceneUtil = { isCommonScene: true, curScene: 1001, isCommonSceneByType: () => true };
  class Task { get taskInfo() { return [7]; } get taskState() { return 1; } }
  Task.ins = new Task();
  class TaskCfg { getTaskCfgById() { return {}; } get originCfg() { return {}; } getExp() { return 0; } }
  TaskCfg.ins = new TaskCfg();
  const api = boot({ _Ba: { _$a: { SceneUtil }, _zIt: { _FIt: Task } }, _ft: { __Z: TaskCfg } });
  assert.equal(api.sceneUtil().curScene, 1001);
  assert.deepEqual(api.taskModel().taskInfo, [7]);
  assert.deepEqual(api.taskConfig().getTaskCfgById(), {});
  assert.equal(api.status().sceneUtil, 'native');
  const api2 = boot({ _Ba: { _qq: { SceneUtil }, _ww: { _ee: Task } }, _ft: { _rr: TaskCfg } });
  assert.equal(api2.sceneUtil().isCommonScene, true);
  assert.deepEqual(api2.taskModel().taskInfo, [7]);
  assert.deepEqual(api2.taskConfig().getTaskCfgById(), {});
  assert.equal(api2.status().paths.sceneUtil, '_Ba._qq.SceneUtil');
  assert.equal(api2.status().paths.taskConfig, '_ft._rr.ins');
});

test('vòng 7: status() peek không kích hoạt quét 11 resolver mới, status(true) mới quét', () => {
  const api = boot({ _Ba: {}, _ft: {}, _C: {} });
  const st = api.status();
  assert.equal(st.sceneClass, 'missing');
  assert.equal(st.scans.sceneClass, 0);
  assert.equal(st.scans.bag, 0);
  const full = api.status(true);
  assert.ok(full.scans.sceneClass > 0);
  assert.ok(full.scans.bag > 0);
});

test('vòng 8: marryNamespace + thresholdConfig giải native và khi đổi tên', () => {
  const marry = { marryCopy: {}, marryTask: {}, marryRing: {} };
  class Threshold { getCfgById() { return [0, 0, [5]]; } getUseSkill() { return 1; } }
  Threshold.ins = new Threshold();
  class PlainCfg { getCfgById() { return {}; } }
  PlainCfg.ins = new PlainCfg();
  const api = boot({ _Ba: { _Yo: marry }, _ft: { _gY: Threshold } });
  assert.equal(api.marryNamespace(), marry);
  assert.equal(api.thresholdConfig().getUseSkill(), 1);
  const api2 = boot({ _Ba: { _qq: marry }, _ft: { _aa: PlainCfg, _bb: Threshold } });
  assert.equal(api2.marryNamespace(), marry);
  assert.equal(api2.thresholdConfig().getCfgById()[2][0], 5);
  assert.equal(api2.status().paths.thresholdConfig, '_ft._bb.ins');
});

test('vòng 9: matchModel/immortalNamespace/rpKey/transformModel native + đổi tên', () => {
  class Match { get autoStart() { return false; } get isHaveRoom() { return true; } get matState() { return 0; } }
  Match.ins = new Match();
  const immortal = { the_secret_of_the_stars: {}, immortalsEquipSb: {} };
  class Rp { getRpKeyState() { return true; } }
  Rp.instance = new Rp();
  class Transform { getTransformingSkills() { return []; } get curShowId() { return 0; } }
  Transform.ins = new Transform();
  const api = boot({ _Ba: { _cm: { _vJ: Match }, _MT: immortal, _Xo: { _Ko: Rp }, _s3: { _ZJ: Transform } } });
  assert.equal(api.matchModel().isHaveRoom, true);
  assert.equal(api.immortalNamespace(), immortal);
  assert.equal(api.rpKey().getRpKeyState(), true);
  assert.deepEqual(api.transformModel().getTransformingSkills(), []);
  const api2 = boot({ _Ba: { _aa: { _bb: Match }, _cc: immortal, _dd: { _ee: Rp }, _ff: { _gg: Transform } } });
  assert.equal(api2.matchModel().isHaveRoom, true);
  assert.equal(api2.immortalNamespace(), immortal);
  assert.equal(api2.rpKey().getRpKeyState(), true);
  assert.equal(api2.transformModel().curShowId, 0);
  assert.equal(api2.status().paths.rpKey, '_Ba._dd._ee.instance');
});

test('vòng 10: 7 resolver cụm đuôi dài native + đổi tên', () => {
  class BossCfg { getCfgById() { return {}; } isBoss() { return true; } }
  BossCfg.ins = new BossCfg();
  class Ride { feed() {} get huanhuaActId() { return 0; } }
  Ride.ins = new Ride();
  class OneKey { oneKeyHandler() {} }
  OneKey.ins = new OneKey();
  class Gather { get gathering() { return false; } }
  Gather.ins = new Gather();
  class Zh { ZhOperOneKey() {} ShOperOneKey() {} ZhOper() {} }
  Zh.inst = new Zh();
  class Arena { challengeArena() {} getArena() { return null; } flushArena() {} }
  Arena.ins = new Arena();
  class Value { getValueByPos() { return 0; } get otherValue() { return 0; } get vipIsOpen() { return false; } }
  Value.ins = new Value();
  const api = boot({
    _ft: { _tY: BossCfg },
    _Ba: { _YJ: { _WJ: Ride }, _ZE: { _Jgt: OneKey, _Qgt: Value }, _K_t: { _Z7t: Gather }, _eW: { _dEt: Zh }, _tjt: { _vjt: Arena } },
  });
  assert.equal(api.bossConfig().isBoss(), true);
  assert.equal(api.rideModel().huanhuaActId, 0);
  assert.equal(typeof api.oneKeyModel().oneKeyHandler, 'function');
  assert.equal(api.gatherModel().gathering, false);
  assert.equal(typeof api.zhModel().ZhOperOneKey, 'function');
  assert.equal(api.arenaModel().getArena(), null);
  assert.equal(api.valueModel().getValueByPos(), 0);
  const api2 = boot({
    _ft: { _aa: BossCfg },
    _Ba: { _bb: { _cc: Ride }, _dd: { _ee: OneKey, _ff: Value }, _gg: { _hh: Gather }, _ii: { _jj: Zh }, _kk: { _ll: Arena } },
  });
  assert.equal(api2.bossConfig().isBoss(), true);
  assert.equal(api2.rideModel().huanhuaActId, 0);
  assert.equal(typeof api2.oneKeyModel().oneKeyHandler, 'function');
  assert.equal(api2.gatherModel().gathering, false);
  assert.equal(typeof api2.zhModel().ShOperOneKey, 'function');
  assert.equal(api2.arenaModel().getArena(), null);
  assert.equal(api2.valueModel().otherValue, 0);
  assert.equal(api2.status().paths.arenaModel, '_Ba._kk._ll.ins');
});

test('vòng 11: 6 resolver cụm còn lại native + đổi tên', () => {
  class Cp { getCpSceneStateByType() { return 0; } getBsInfoById() { return null; } }
  Cp.inst = new Cp();
  class SkillCfg { getCfgBySkillIdAndLv() { return {}; } getSkillVariety() { return 0; } getCfgById() { return {}; } }
  SkillCfg.ins = new SkillCfg();
  const act = { sea_login_award: {}, tree_coin: {}, tower_sky: {} };
  class BagUse { c2sUseBagItem() {} }
  BagUse.instance = new BagUse();
  class Svip { get curSvipLv() { return 0; } }
  Svip.instance = new Svip();
  class Fc { getFcIsOpen() { return true; } }
  Fc.inst = new Fc();
  const api = boot({
    _ft: { _nY: SkillCfg },
    _Ba: { _sst: { _ist: Cp }, __1: act, _Ic: { _oJ: BagUse }, _ke: { _Le: Svip }, _Do: { _Ho: Fc } },
  });
  assert.equal(api.cpScene().getCpSceneStateByType(), 0);
  assert.equal(api.skillConfig().getSkillVariety(), 0);
  assert.equal(api.actNamespace(), act);
  assert.equal(typeof api.bagUse().c2sUseBagItem, 'function');
  assert.equal(api.svipModel().curSvipLv, 0);
  assert.equal(api.fcModel().getFcIsOpen(), true);
  const api2 = boot({
    _ft: { _aa: SkillCfg },
    _Ba: { _bb: { _cc: Cp }, _dd: act, _ee: { _ff: BagUse }, _gg: { _hh: Svip }, _ii: { _jj: Fc } },
  });
  assert.equal(api2.cpScene().getCpSceneStateByType(), 0);
  assert.equal(api2.skillConfig().getSkillVariety(), 0);
  assert.equal(api2.actNamespace(), act);
  assert.equal(typeof api2.bagUse().c2sUseBagItem, 'function');
  assert.equal(api2.svipModel().curSvipLv, 0);
  assert.equal(api2.fcModel().getFcIsOpen(), true);
  assert.equal(api2.status().paths.fcModel, '_Ba._ii._jj.inst');
});

test('vòng 15: 5 resolver đuôi 8-11 lượt native + đổi tên', () => {
  class Special { get spcialSkills() { return []; } get maxlv() { return 0; } getCfgById() { return {}; } }
  Special.ins = new Special();
  class Exit { exitDungeon() {} }
  Exit.ins = new Exit();
  class SkillLv { addSkillLevelOfAll() {} getActorSkillInfo() { return null; } addSkillLevel() {} }
  SkillLv.ins = new SkillLv();
  class RideRank { rankRide() {} feedRide() {} }
  RideRank.ins = new RideRank();
  class LvCfg2 { getCfgByLv() { return {}; } get maxLv() { return 0; } }
  LvCfg2.ins = new LvCfg2();
  const api = boot({
    _ft: { _u$: LvCfg2 },
    _Ba: { _Jtt: { _ant: Special, _unt: SkillLv }, _$a: { _Gr: Exit }, _YJ: { _bgt: RideRank } },
  });
  assert.deepEqual(api.specialSkill().spcialSkills, []);
  assert.equal(typeof api.exitDungeonModel().exitDungeon, 'function');
  assert.equal(api.skillLevel().getActorSkillInfo(), null);
  assert.equal(typeof api.rideRank().rankRide, 'function');
  assert.equal(api.lvConfig2().maxLv, 0);
  const api2 = boot({
    _ft: { _aa: LvCfg2 },
    _Ba: { _bb: { _cc: Special, _dd: SkillLv }, _ee: { _ff: Exit }, _gg: { _hh: RideRank } },
  });
  assert.deepEqual(api2.specialSkill().spcialSkills, []);
  assert.equal(typeof api2.exitDungeonModel().exitDungeon, 'function');
  assert.equal(api2.skillLevel().getActorSkillInfo(), null);
  assert.equal(typeof api2.rideRank().feedRide, 'function');
  assert.equal(api2.lvConfig2().maxLv, 0);
  assert.equal(api2.status().paths.lvConfig2, '_ft._aa.ins');
});

test('vòng 16: 6 resolver đuôi 7-9 lượt native + đổi tên', () => {
  class Shbing { get refLv() { return 0; } get fdShbing() { return null; } }
  Shbing.inst = new Shbing();
  class BsList { getBsList() { return []; } }
  BsList.ins = new BsList();
  class Refine { get refineLev() { return 0; } feedSb() {} }
  Refine.ins = new Refine();
  class FightTeam { hasFightTeam() { return false; } getMyFightTeamId() { return 0; } }
  FightTeam.inst = new FightTeam();
  class Copy { get copyData() { return null; } get finishLevel() { return 0; } }
  Copy.ins = new Copy();
  class Beauty { get taskList() { return []; } get BeautyInfodirc() { return null; } }
  Beauty.ins = new Beauty();
  const api = boot({ _Ba: {
    _M4: { _j6t: Shbing }, _zLt: { _VLt: BsList }, _RJ: { _R6t: Refine },
    _a1: { _h1: FightTeam }, _tQ: { _$Y: Copy }, _Q9: { _ttt: Beauty },
  } });
  assert.equal(api.shbingModel().refLv, 0);
  assert.deepEqual(api.bsListModel().getBsList(), []);
  assert.equal(api.refineModel().refineLev, 0);
  assert.equal(api.fightTeam().hasFightTeam(), false);
  assert.equal(api.copyModel().finishLevel, 0);
  assert.deepEqual(api.beautyModel().taskList, []);
  const api2 = boot({ _Ba: {
    _aa: { _bb: Shbing }, _cc: { _dd: BsList }, _ee: { _ff: Refine },
    _gg: { _hh: FightTeam }, _ii: { _jj: Copy }, _kk: { _ll: Beauty },
  } });
  assert.equal(api2.shbingModel().refLv, 0);
  assert.deepEqual(api2.bsListModel().getBsList(), []);
  assert.equal(api2.refineModel().refineLev, 0);
  assert.equal(api2.fightTeam().getMyFightTeamId(), 0);
  assert.equal(api2.copyModel().finishLevel, 0);
  assert.deepEqual(api2.beautyModel().taskList, []);
  assert.equal(api2.status().paths.beautyModel, '_Ba._kk._ll.ins');
});

test('vòng 17: 7 resolver đuôi 7 lượt native + đổi tên', () => {
  class Hand { get handInfo() { return null; } }
  Hand.ins = new Hand();
  class HandFeed { feedHand() {} }
  HandFeed.ins = new HandFeed();
  class JiuXiao { getJiuXiaoLingReward() {} }
  JiuXiao.ins = new JiuXiao();
  class OneKeyUp { oneKeyUp() {} }
  OneKeyUp.ins = new OneKeyUp();
  class Spirit { SpiritEquipOneKeySoulEatingUP() {} CallBackSpiritEquipShow() {} }
  Spirit.ins = new Spirit();
  class ZhList { get zhList() { return []; } }
  ZhList.inst = new ZhList();
  class Pet { get fdPet() { return null; } }
  Pet.inst = new Pet();
  const api = boot({ _Ba: {
    _UJ: { _XJ: Hand, _Ujt: HandFeed }, _Je: { _Qe: JiuXiao },
    _Agt: { _qgt: OneKeyUp }, _u3: { _ern: Spirit },
    _eW: { _pEt: ZhList }, _OJ: { _VBn: Pet },
  } });
  assert.equal(api.handModel().handInfo, null);
  assert.equal(typeof api.handFeed().feedHand, 'function');
  assert.equal(typeof api.jiuXiao().getJiuXiaoLingReward, 'function');
  assert.equal(typeof api.oneKeyUpModel().oneKeyUp, 'function');
  assert.equal(typeof api.spiritEquip().SpiritEquipOneKeySoulEatingUP, 'function');
  assert.deepEqual(api.zhListModel().zhList, []);
  assert.equal(api.petModel().fdPet, null);
  const api2 = boot({ _Ba: {
    _aa: { _bb: Hand, _cc: HandFeed }, _dd: { _ee: JiuXiao },
    _ff: { _gg: OneKeyUp }, _hh: { _ii: Spirit },
    _jj: { _kk: ZhList }, _ll: { _mm: Pet },
  } });
  assert.equal(api2.handModel().handInfo, null);
  assert.equal(typeof api2.handFeed().feedHand, 'function');
  assert.equal(typeof api2.jiuXiao().getJiuXiaoLingReward, 'function');
  assert.equal(typeof api2.oneKeyUpModel().oneKeyUp, 'function');
  assert.equal(typeof api2.spiritEquip().CallBackSpiritEquipShow, 'function');
  assert.deepEqual(api2.zhListModel().zhList, []);
  assert.equal(api2.petModel().fdPet, null);
  assert.equal(api2.status().paths.petModel, '_Ba._ll._mm.inst');
});

test('vòng 20: 8 resolver đuôi 6-7 lượt native + đổi tên', () => {
  class Prige { getPrigeState() { return 0; } get hlInfo() { return null; } }
  Prige.inst = new Prige();
  class Enter { get enterTime() { return 0; } }
  Enter.inst = new Enter();
  class ItemCfg { getItemCfgById() { return {}; } }
  ItemCfg.ins = new ItemCfg();
  class Rise { RiseBeauty() {} }
  Rise.ins = new Rise();
  class Huanhua { getShengjiCfgByLv() { return {}; } getHuanhuaCfgByIdAndLev() { return {}; } }
  Huanhua.ins = new Huanhua();
  class Fash { get fashInfo() { return null; } }
  Fash.inst = new Fash();
  class MarryRel { get isMarry() { return false; } }
  MarryRel.instance = new MarryRel();
  class Transforming { get Transforming() { return false; } }
  Transforming.ins = new Transforming();
  const api = boot({
    _ft: { _mY: ItemCfg, _r$: Huanhua },
    _Ba: {
      __W: { _$J: Prige }, _Zpt: { _Jpt: Enter }, _Q9: { _$dt: Rise },
      _KJ: { _qJ: Fash }, _Yo: { _tdt: MarryRel }, _s3: { _Kyt: Transforming },
    },
  });
  assert.equal(api.prigeModel().getPrigeState(), 0);
  assert.equal(api.enterTimeModel().enterTime, 0);
  assert.deepEqual(api.itemConfig().getItemCfgById(), {});
  assert.equal(typeof api.riseBeauty().RiseBeauty, 'function');
  assert.deepEqual(api.huanhuaConfig().getShengjiCfgByLv(), {});
  assert.equal(api.fashModel().fashInfo, null);
  assert.equal(api.marryRelation().isMarry, false);
  assert.equal(api.transformingModel().Transforming, false);
  const api2 = boot({
    _ft: { _aa: ItemCfg, _bb: Huanhua },
    _Ba: {
      _cc: { _dd: Prige }, _ee: { _ff: Enter }, _gg: { _hh: Rise },
      _ii: { _jj: Fash }, _kk: { _ll: MarryRel }, _mm: { _nn: Transforming },
    },
  });
  assert.equal(api2.prigeModel().getPrigeState(), 0);
  assert.equal(api2.enterTimeModel().enterTime, 0);
  assert.deepEqual(api2.itemConfig().getItemCfgById(), {});
  assert.equal(typeof api2.riseBeauty().RiseBeauty, 'function');
  assert.deepEqual(api2.huanhuaConfig().getHuanhuaCfgByIdAndLev(), {});
  assert.equal(api2.fashModel().fashInfo, null);
  assert.equal(api2.marryRelation().isMarry, false);
  assert.equal(api2.transformingModel().Transforming, false);
  assert.equal(api2.status().paths.transformingModel, '_Ba._mm._nn.ins');
});

test('vòng 21: 7 resolver đuôi 6-8 lượt native + đổi tên', () => {
  class Tti { get joinAwardStates() { return []; } get ttiScore() { return 0; } }
  Tti.inst = new Tti();
  class Huanhua2 { getShengjiCfgByLv() { return {}; } getHuanhuaCfgByIdAndLv() { return {}; } }
  Huanhua2.ins = new Huanhua2();
  class Phy { challengePhyStren() {} }
  Phy.ins = new Phy();
  class PartLev { get partLev() { return 0; } }
  PartLev.ins = new PartLev();
  class Anml { get anmlSptStrth() { return 0; } }
  Anml.ins = new Anml();
  class SkillLst { get skillLst() { return []; } get otherValue() { return 0; } }
  SkillLst.inst = new SkillLst();
  const initPrt = { getInitPrtItem() { return null; } };
  const api = boot({
    _ft: { _PZ: Huanhua2, _iZ: initPrt },
    _Ba: {
      _Xit: { _nst: Tti }, _Dvt: { _Hvt: Phy }, _Agt: { _Rgt: PartLev },
      _Ol: { _C0n: Anml }, _JJ: { _QJ: SkillLst },
    },
  });
  assert.equal(api.ttiModel().ttiScore, 0);
  assert.deepEqual(api.huanhuaConfig2().getHuanhuaCfgByIdAndLv(), {});
  assert.equal(typeof api.phyStren().challengePhyStren, 'function');
  assert.equal(api.partLevModel().partLev, 0);
  assert.equal(api.anmlModel().anmlSptStrth, 0);
  assert.deepEqual(api.skillLstModel().skillLst, []);
  assert.equal(api.initPrt(), initPrt);
  const api2 = boot({
    _ft: { _aa: Huanhua2, _bb: initPrt },
    _Ba: {
      _cc: { _dd: Tti }, _ee: { _ff: Phy }, _gg: { _hh: PartLev },
      _ii: { _jj: Anml }, _kk: { _ll: SkillLst },
    },
  });
  assert.equal(api2.ttiModel().ttiScore, 0);
  assert.deepEqual(api2.huanhuaConfig2().getShengjiCfgByLv(), {});
  assert.equal(typeof api2.phyStren().challengePhyStren, 'function');
  assert.equal(api2.partLevModel().partLev, 0);
  assert.equal(api2.anmlModel().anmlSptStrth, 0);
  assert.deepEqual(api2.skillLstModel().skillLst, []);
  assert.equal(api2.initPrt(), initPrt);
  assert.equal(api2.status().paths.initPrt, '_ft._bb');
});

test('vòng 22: 11 resolver đuôi 5-6 lượt native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const Search = mk({ reqSearchObj() {} });
  const ArenaTimes = mk({ get times() { return 0; }, get objs() { return []; } });
  const War = mk({ get isWar() { return false; } }, 'inst');
  const Xl = mk({ get xLId() { return 0; } }, 'inst');
  const CfgIdLv = mk({ getCfgByIdAndLv() { return {}; } });
  const Fuhun = mk({ getShengjiCfgByLv() { return {}; }, getFuhunCfgByTypeAndLev() { return {}; } });
  const Rune = mk({ resolveRune() {}, runeRefine() {} });
  const Occ = mk({ getOccAll() { return []; } });
  const ResolveCfg = mk({ getResolveCfgByScls() { return {}; }, getCfgById() { return {}; } });
  const Promote = mk({ scenePromote() {} });
  const PTb = mk({ getCfgById() { return {}; }, get p_tb() { return null; } });
  const api = boot({
    _ft: { _Jdt: CfgIdLv, _o$: Fuhun, _q6i: Occ, _Cji: ResolveCfg, _Pht: PTb },
    _Ba: {
      _Zpt: { _nZt: Search }, _tjt: { _ljt: ArenaTimes }, _htt: { _stt: War },
      _OBt: { _WBt: Xl }, _QV: { _Wri: Rune }, _CP: { _n2t: Promote },
    },
  });
  assert.equal(typeof api.searchObj().reqSearchObj, 'function');
  assert.equal(api.arenaTimes().times, 0);
  assert.equal(api.warModel().isWar, false);
  assert.equal(api.xlModel().xLId, 0);
  assert.deepEqual(api.cfgByIdLv().getCfgByIdAndLv(), {});
  assert.deepEqual(api.fuhunConfig().getFuhunCfgByTypeAndLev(), {});
  assert.equal(typeof api.runeModel().resolveRune, 'function');
  assert.deepEqual(api.occConfig().getOccAll(), []);
  assert.deepEqual(api.resolveConfig().getResolveCfgByScls(), {});
  assert.equal(typeof api.scenePromote().scenePromote, 'function');
  assert.equal(api.pTbConfig().p_tb, null);
  const api2 = boot({
    _ft: { _a1: CfgIdLv, _a2: Fuhun, _a3: Occ, _a4: ResolveCfg, _a5: PTb },
    _Ba: {
      _b1: { _c1: Search }, _b2: { _c2: ArenaTimes }, _b3: { _c3: War },
      _b4: { _c4: Xl }, _b5: { _c5: Rune }, _b6: { _c6: Promote },
    },
  });
  assert.equal(typeof api2.searchObj().reqSearchObj, 'function');
  assert.equal(api2.arenaTimes().times, 0);
  assert.equal(api2.warModel().isWar, false);
  assert.equal(api2.xlModel().xLId, 0);
  assert.deepEqual(api2.cfgByIdLv().getCfgByIdAndLv(), {});
  assert.deepEqual(api2.fuhunConfig().getShengjiCfgByLv(), {});
  assert.equal(typeof api2.runeModel().runeRefine, 'function');
  assert.deepEqual(api2.occConfig().getOccAll(), []);
  assert.deepEqual(api2.resolveConfig().getResolveCfgByScls(), {});
  assert.equal(typeof api2.scenePromote().scenePromote, 'function');
  assert.equal(api2.pTbConfig().p_tb, null);
  assert.equal(api2.status().paths.pTbConfig, '_ft._a5.ins');
});

test('vòng 23: 11 resolver đuôi 4 lượt native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const CurrLv = mk({ get currLv() { return 0; }, get finishLv() { return 0; } }, 'inst');
  const Festival = mk({ getFestivalLoginReward() {} });
  const ActOpen = mk({ getActIsOpen() { return true; } });
  const RfSoul = mk({ get rfSoul() { return null; } }, 'inst');
  const LevState = mk({ get levState() { return 0; } }, 'inst');
  const SuitUp = mk({ oneKeyUp() {}, onUpStrenghtSuit() {} }, 'inst');
  const Compose = mk({ ComposeReply() {} });
  const GatherInt = mk({ gatherInterrupt() {} });
  const Xianwei = mk({ getXianweiTaskDataById() { return {}; } });
  const Escort = mk({ escortFairy() {} });
  const Dragon = mk({ GetDragonBoatRandAward() {} }, 'inst');
  const api = boot({
    _ft: { _mei: Xianwei },
    _Ba: {
      _IH: { _ZY: CurrLv }, _IY: { _WRt: Festival, _BY: ActOpen },
      _wAt: { _XEn: RfSoul }, _q7: { _QQ: LevState, _zen: SuitUp },
      _Zgt: { _n6t: Compose }, _K_t: { _q_t: GatherInt },
      _m8: { _bmi: Escort }, _htt: { _z0n: Dragon },
    },
  });
  assert.equal(api.currLvModel().currLv, 0);
  assert.equal(typeof api.festivalLogin().getFestivalLoginReward, 'function');
  assert.equal(api.actOpen().getActIsOpen(), true);
  assert.equal(api.rfSoulModel().rfSoul, null);
  assert.equal(api.levStateModel().levState, 0);
  assert.equal(typeof api.suitUp().onUpStrenghtSuit, 'function');
  assert.equal(typeof api.composeReply().ComposeReply, 'function');
  assert.equal(typeof api.gatherInterrupt().gatherInterrupt, 'function');
  assert.deepEqual(api.xianweiConfig().getXianweiTaskDataById(), {});
  assert.equal(typeof api.escortFairy().escortFairy, 'function');
  assert.equal(typeof api.dragonBoat().GetDragonBoatRandAward, 'function');
  const api2 = boot({
    _ft: { _a1: Xianwei },
    _Ba: {
      _b1: { _c1: CurrLv }, _b2: { _c2: Festival, _c3: ActOpen },
      _b3: { _c4: RfSoul }, _b4: { _c5: LevState, _c6: SuitUp },
      _b5: { _c7: Compose }, _b6: { _c8: GatherInt },
      _b7: { _c9: Escort }, _b8: { _d1: Dragon },
    },
  });
  assert.equal(api2.currLvModel().finishLv, 0);
  assert.equal(typeof api2.festivalLogin().getFestivalLoginReward, 'function');
  assert.equal(api2.actOpen().getActIsOpen(), true);
  assert.equal(api2.rfSoulModel().rfSoul, null);
  assert.equal(api2.levStateModel().levState, 0);
  assert.equal(typeof api2.suitUp().oneKeyUp, 'function');
  assert.equal(typeof api2.composeReply().ComposeReply, 'function');
  assert.equal(typeof api2.gatherInterrupt().gatherInterrupt, 'function');
  assert.deepEqual(api2.xianweiConfig().getXianweiTaskDataById(), {});
  assert.equal(typeof api2.escortFairy().escortFairy, 'function');
  assert.equal(typeof api2.dragonBoat().GetDragonBoatRandAward, 'function');
  assert.equal(api2.status().paths.dragonBoat, '_Ba._b8._d1.inst');
});

test('vòng 24: 5 resolver đuôi 3-4 lượt native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const WeekCard = mk({ hasWeekCard() { return false; } });
  const Award = mk({ getAward() {} }, 'instance');
  const XjNum = mk({ get curXjNum() { return 0; } }, 'instance');
  const RiseMgc = mk({ riseMgcShow() {} }, 'inst');
  const EvtLst = mk({ get evtLst() { return []; } }, 'inst');
  const api = boot({ _Ba: {
    _MJ: { _xJ: WeekCard }, _dCi: { _wCi: Award }, _itt: { _ntt: XjNum },
    _ogt: { _Cqt: RiseMgc }, _Ab: { _mat: EvtLst },
  } });
  assert.equal(api.weekCard().hasWeekCard(), false);
  assert.equal(typeof api.awardModel().getAward, 'function');
  assert.equal(api.xjNumModel().curXjNum, 0);
  assert.equal(typeof api.riseMgc().riseMgcShow, 'function');
  assert.deepEqual(api.evtLstModel().evtLst, []);
  const api2 = boot({ _Ba: {
    _a1: { _b1: WeekCard }, _a2: { _b2: Award }, _a3: { _b3: XjNum },
    _a4: { _b4: RiseMgc }, _a5: { _b5: EvtLst },
  } });
  assert.equal(api2.weekCard().hasWeekCard(), false);
  assert.equal(typeof api2.awardModel().getAward, 'function');
  assert.equal(api2.xjNumModel().curXjNum, 0);
  assert.equal(typeof api2.riseMgc().riseMgcShow, 'function');
  assert.deepEqual(api2.evtLstModel().evtLst, []);
  assert.equal(api2.status().paths.evtLstModel, '_Ba._a5._b5.inst');
});

test('vòng 25: 8 resolver đào anchor prototype bundle native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const TeamHelp = mk({ onTrialRoadHelpInfoReq() {}, ChoiceTeamEnter() {}, teamBossWaitingHandler() {} });
  const BsSvr = mk({ getBsSvrInfoById() { return null; }, get remainTimes() { return 0; }, get totalTimes() { return 0; } }, 'inst');
  const Tianguan = mk({ getCopyTianguan() {}, ReqTianguanHelp() {}, AssistTianguanCopy() {} });
  const PetShow = mk({ checkPetABShowId() { return 0; }, getShowLv() { return 0; } }, 'inst');
  const EquipIcon = mk({ getIconIds() { return []; }, getCurWMax() { return 0; }, get maxJieQltyNum() { return 0; } });
  const Hhua = mk({ setHhuaId() {}, get hhuaLst() { return []; }, getFhunLstByType() { return []; } }, 'inst');
  const Cloak = mk({ activeCloakSkill() {}, chgMgc() {}, get mgcLv() { return 0; } }, 'inst');
  const Gradient = mk({ setGradientImg() {}, entrScene() {}, loseToOpenPanel() {} }, 'instance');
  const api = boot({ _Ba: {
    _cm: { _u3t: TeamHelp }, _XLt: { _YLt: BsSvr }, _Co: { _Dit: Tianguan },
    _OJ: { _GJ: PetShow }, _u3: { _YQ: EquipIcon }, _M4: { _HJ: Hhua },
    _JJ: { _Oun: Cloak }, _xf: { _Kf: Gradient },
  } });
  assert.equal(typeof api.teamHelp().ChoiceTeamEnter, 'function');
  assert.equal(api.bsSvr().remainTimes, 0);
  assert.equal(typeof api.tianguan().ReqTianguanHelp, 'function');
  assert.equal(api.petShow().checkPetABShowId(), 0);
  assert.deepEqual(api.equipIcon().getIconIds(), []);
  assert.deepEqual(api.hhuaModel().hhuaLst, []);
  assert.equal(typeof api.cloakModel().activeCloakSkill, 'function');
  assert.equal(typeof api.gradientModel().setGradientImg, 'function');
  const api2 = boot({ _Ba: {
    _a1: { _b1: TeamHelp }, _a2: { _b2: BsSvr }, _a3: { _b3: Tianguan },
    _a4: { _b4: PetShow }, _a5: { _b5: EquipIcon }, _a6: { _b6: Hhua },
    _a7: { _b7: Cloak }, _a8: { _b8: Gradient },
  } });
  assert.equal(typeof api2.teamHelp().onTrialRoadHelpInfoReq, 'function');
  assert.equal(api2.bsSvr().totalTimes, 0);
  assert.equal(typeof api2.tianguan().getCopyTianguan, 'function');
  assert.equal(api2.petShow().getShowLv(), 0);
  assert.equal(api2.equipIcon().getCurWMax(), 0);
  assert.deepEqual(api2.hhuaModel().getFhunLstByType(), []);
  assert.equal(api2.cloakModel().mgcLv, 0);
  assert.equal(typeof api2.gradientModel().entrScene, 'function');
  assert.equal(api2.status().paths.gradientModel, '_Ba._a8._b8.instance');
});

test('vòng 26: 12 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const Rp = mk({ getgRdRP() { return 0; }, setRP() {}, get isMultiFight() { return false; } });
  const XianweiTask = mk({ updataXianweiTask() {}, get tasks() { return []; } });
  const Huanhua = mk({ setHuanhuaId() {}, get huanhuaLs() { return []; }, getFuhunLsByType() { return []; } });
  const GemCfg = mk({ getGemRefineCfgById() { return {}; }, getComposeCfgBySclass() { return {}; }, getResolveCfgBySclass() { return {}; } });
  const Tower = mk({ getTowerTypes() { return []; }, canTowerCreate() { return false; }, towerNumLimit() { return 0; } });
  const Evt = mk({ getMaxCCEnter() { return 0; }, get danNum() { return 0; }, get maxTL() { return 0; } }, 'inst');
  const WeekActive = mk({ getWeekActiveReward() {}, signWeekActive() {}, getWeekActiveBigReward() {} });
  const Fash2 = mk({ fdFash() {}, addFashRefine() {}, chgFashMgcShow() {} }, 'inst');
  const ShQiFrag = mk({ isHaveFragment() { return false; }, removeShQispian() {}, getShQiInfoRep() {} }, 'inst');
  const ShenQi = mk({ actShenQi() {}, getShQiInfo() { return null; }, epFragment() {} }, 'inst');
  const StoneCfg = mk({ getUpStoneByLev() { return {}; }, get stoneMaxLv() { return 0; }, get levSum() { return 0; } });
  const AutoFight = mk({ MASequenceAutoFight() {}, delayAutoFight() {}, checkMABossIsReLive() { return false; } });
  const api = boot({
    _ft: { _NZ: GemCfg, _Qyn: StoneCfg },
    _Ba: {
      _qo: { _Ro: Rp }, _G_n: { _U_n: XianweiTask }, _RJ: { _DJ: Huanhua },
      _n4t: { _t4t: Tower }, _Fvt: { _Evt: Evt }, _n1: { _Pln: { _Hln: WeekActive } },
      _KJ: { _Ejt: Fash2 }, _kAt: { _LAt: ShQiFrag, _IMi: ShenQi }, _dP: { _P5t: AutoFight },
    },
  });
  assert.equal(api.rpModel().getgRdRP(), 0);
  assert.deepEqual(api.xianweiTask().tasks, []);
  assert.deepEqual(api.huanhuaModel().huanhuaLs, []);
  assert.deepEqual(api.gemConfig().getGemRefineCfgById(), {});
  assert.deepEqual(api.towerModel().getTowerTypes(), []);
  assert.equal(api.evtModel().danNum, 0);
  assert.equal(typeof api.weekActive().signWeekActive, 'function');
  assert.equal(typeof api.fashModel2().fdFash, 'function');
  assert.equal(api.shQiFragment().isHaveFragment(), false);
  assert.equal(api.shenQiModel().getShQiInfo(), null);
  assert.equal(api.stoneConfig().stoneMaxLv, 0);
  assert.equal(api.autoFightModel().checkMABossIsReLive(), false);
  const api2 = boot({
    _ft: { _a1: GemCfg, _a2: StoneCfg },
    _Ba: {
      _b1: { _c1: Rp }, _b2: { _c2: XianweiTask }, _b3: { _c3: Huanhua },
      _b4: { _c4: Tower }, _b5: { _c5: Evt }, _b6: { _c6: { _d1: WeekActive } },
      _b7: { _c7: Fash2 }, _b8: { _c8: ShQiFrag, _c9: ShenQi }, _b9: { _d2: AutoFight },
    },
  });
  assert.equal(api2.rpModel().isMultiFight, false);
  assert.equal(typeof api2.xianweiTask().updataXianweiTask, 'function');
  assert.deepEqual(api2.huanhuaModel().getFuhunLsByType(), []);
  assert.deepEqual(api2.gemConfig().getComposeCfgBySclass(), {});
  assert.equal(api2.towerModel().canTowerCreate(), false);
  assert.equal(api2.evtModel().maxTL, 0);
  assert.equal(typeof api2.weekActive().getWeekActiveReward, 'function');
  assert.equal(typeof api2.fashModel2().addFashRefine, 'function');
  assert.equal(typeof api2.shQiFragment().removeShQispian, 'function');
  assert.equal(typeof api2.shenQiModel().actShenQi, 'function');
  assert.deepEqual(api2.stoneConfig().getUpStoneByLev(), {});
  assert.equal(typeof api2.autoFightModel().MASequenceAutoFight, 'function');
  assert.equal(api2.status().paths.autoFightModel, '_Ba._b9._d2.ins');
});

test('vòng 27: 16 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['quickUse', { c_getPointRwdState() {}, get c_xunbaoTarInfo() { return null; }, getTarIsDone() {} }, 'ins', ['_Ba', '_ze', '_Ve']],
    ['nineCommand', { isIconShowNineCommand() { return false; }, checkSeasonTaskRP() {} }, 'ins', ['_Ba', '_Je', '_bJ']],
    ['showIdConfig', { getCfgByShowId() { return {}; }, get attrIndices() { return []; } }, 'ins', ['_ft', '_WNn']],
    ['godPageModel', { setGodPage() {}, get godPage() { return 0; }, getIsSGodById() {} }, 'ins', ['_Ba', '_QV', '_Bri']],
    ['trigramCopy', { TrigramCopyCreateTowner() {}, setTrigramCopyAutoTower() {} }, 'ins', ['_Ba', '_n4t', '_oun']],
    ['sweepModel', { getSweepC() { return 0; }, get finishLevel() { return 0; }, checkChallgeRp() {} }, 'ins', ['_Ba', '_tQ', '_vJt']],
    ['zodiacModel', { onActZodiacCollect() {}, onGetZodiacCollectReward() {} }, 'inst', ['_Ba', '__W', '_Kon']],
    ['xianweiInfo', { getXianweiInfo() { return null; }, getDailyAward() {} }, 'ins', ['_Ba', '_G_n', '__Yn']],
    ['expeditionModel', { updateExpeditionInfo() {}, dailyTasksRP() {} }, 'ins', ['_Ba', '_n1', '_Pln', '_Fln']],
    ['lvAwardModel', { isLvAwardGet() { return false; }, getAwardState() { return 0; } }, 'ins', ['_Ba', '_a5n', '_zva']],
    ['onlineReward', { getOnlineReward() {}, oneKeyHandler() {} }, 'ins', ['_Ba', '_s6t', '_f6t']],
    ['amuletModel', { GetAmuletById() { return null; }, getAmuletRefine() {}, getAmuletRise() {} }, 'ins', ['_Ba', '_rnt', '_vnt']],
    ['happyConfig', { getHappyAwardReply() {}, getHappyInfo() { return null; } }, 'ins', ['_ft', '_wHt']],
    ['targetPosModel', { getLiveNearPlayerPos() { return null; }, get selTargetPos() { return null; }, getEnemyIsBuff() {} }, 'inst', ['_Ba', '_hE', '_olt']],
    ['adventureModel', { onKeyFinshAdventure() {}, getAdreAward() {} }, 'inst', ['_Ba', '_Ab', '_VIt']],
    ['gatherCountModel', { getGathCountIsMax() { return false; }, get buffTime() { return 0; } }, 'ins', ['_Ba', '_d_t', '_p_t']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_x${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 28: 18 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['needNumConfig', {getNextNeedNum(){return 0},getCfgs(){return []}}, 'ins', ['_ft','_ubt']],
    ['funStateModel', {updFunState(){},get state(){return 0}}, 'instance', ['_Ba','_dCi','_kCi']],
    ['trCheckModel', {ckCanTrById(){return false},getMaxRefLv(){return 0},ckRiseCanTr(){}}, 'inst', ['_Ba','_wAt','_bAt']],
    ['bossFloorConfig', {getBossFloorInfo(){return null},get floors(){return []},getBloodFloor(){}}, 'ins', ['_ft','_xUt']],
    ['fashionPkgConfig', {checkFashionPkgItemId(){return false},getMaxLvById(){return 0}}, 'ins', ['_ft','_s$']],
    ['maBossConfig', {getMABosss(){return []},getMAPanelShowOccs(){return []}}, 'ins', ['_ft','_gci']],
    ['bossMapConfig', {getCfgByBossId(){return {}},getCfgByMapIdAndLv(){return {}}}, 'ins', ['_ft','_$st']],
    ['festivalSkillConfig', {getFestivalLoginRewardInfo(){return null},get skillIds(){return []}}, 'ins', ['_ft','_XZ']],
    ['fairyEscort', {initEscortList(){},get escortList(){return []},updateFairyLog(){}}, 'ins', ['_Ba','_m8','_gmi']],
    ['ftBossModel', {getFTBossInfo(){return null},ftBossInspire(){}}, 'inst', ['_Ba','_a1','_qvn']],
    ['gatherWaveModel', {getGatherRealTimeById(){return 0},get waveNum(){return 0},get nxtEnterTime(){return 0}}, 'ins', ['_Ba','_B_','_I_t']],
    ['worldOverlord', {GetWorldOverlordLucky(){},GetWorldOverlordKillReward(){}}, 'ins', ['_Ba','_$d','_X_t']],
    ['overlordState', {getKFOpenDay(){return 0},get worldOverlordLuckyRecord(){return null}}, 'ins', ['_Ba','_$d','_oet']],
    ['exchangeConfig', {getQDXBCostNumList(){return []},getExchangeType(){return 0}}, 'ins', ['_ft','_oZ']],
    ['quizAnswerModel', {choiceAnswer(){},setFollowAnswer(){},getScoreRwd(){}}, 'ins', ['_Ba','_vlt','_hcn']],
    ['dbaoModel', {GetDbaoNotes(){return []},UpdJzdbaoJackpot(){}}, 'inst', ['_Ba','_EEt','_OEt']],
    ['partStrongModel', {partCanStrong(){return false},get openMaxIndex(){return 0}}, 'instance', ['_Ba','_Lk','_yQ']],
    ['taskElementModel', {searchTaskElement(){return null},get curLV(){return 0},setTaskData(){}}, 'ins', ['_Ba','_$qt','_tKt']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_y${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 30: 22 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['petFeedConfig', {getPetFeedCfgByLv(){return {}},getLvTableBySkillId(){return []}}, 'ins', ['_ft', '__qt']],
    ['lvConfig3', {getCfgByLv(){return {}},getCurMaxS(){return 0}}, 'ins', ['_ft', '_ryh']],
    ['pingZhiConfig', {getPingZhiByItemId(){return 0},get attrIds(){return []}}, 'ins', ['_ft', '_Eqt']],
    ['attrIndicesConfig', {getPingZhiByItemId(){return 0},get attrIndices(){return []}}, 'ins', ['_ft', '_VKt']],
    ['weekCardInfo', {GetWeekCardInfo(){},GetWeekCardReward(){}}, 'ins', ['_Ba', '_MJ', '_O0n']],
    ['onlineRewardDic', {getOnlineRewardDic(){return {}},isGetAllAward(){return false}}, 'ins', ['_Ba', '_s6t', '_e6t']],
    ['memberSkillModel', {updUseSkillLst(){},get buySkillLst(){return []}}, 'ins', ['_Ba', '_cm', '_u3n']],
    ['seveDayModel', {setSeveItem(){},get seveDayInfo(){return null}}, 'instance', ['_Ba', '_sj', '_cFt']],
    ['weekInfoModel', {initWeekInfo(){},get weekAwdState(){return 0}}, 'ins', ['_Ba', '_Be', '_Pe']],
    ['monCardModel', {updMonCardInfo(){},getMoneyDogItemId(){return 0}}, 'instance', ['_Ba', '_dJ', '_pJ']],
    ['scrollRewardModel', {c_getShowRewardLv(){return 0},get c_getRewards(){return []}}, 'instance', ['_Ba', '_g5n', '_qAh']],
    ['funNodesModel', {getNodesById(){return []},get nodes(){return []}}, 'instance', ['_Ba', '_aFt', '_uFt']],
    ['taskListModel', {get taskList(){return []},get curType(){return 0}}, 'instance', ['_Ba', '_sBt', '_uBt']],
    ['weekPayModel', {getWeekSiglePay(){},setFuncState(){}}, 'instance', ['_Ba', '__Ft', '_pFt']],
    ['killGradeModel', {get killNumber(){return 0},get maxReceivedTimes(){return 0}}, 'ins', ['_Ba', '_eri', '_Mri']],
    ['xiangyaoModel', {getXiangyaoReward(){},onCopySweep(){}}, 'ins', ['_Ba', '_eri', '_Sri']],
    ['payRewardModel', {UpdatePayRewardInfo(){},get PayRewardNoteList(){return []}}, 'ins', ['_Ba', '_oBt', '_mBt']],
    ['dcTaskModel', {getRewardInfoByDc(){return null},get dcArr(){return []}}, 'ins', ['_Ba', '_iRt', '_aRt']],
    ['kuanghaiModel', {getKuanghaiInfo(){return null},getKuanghaiAward(){}}, 'ins', ['_Ba', '_iRt', '_uRt']],
    ['emlDataModel', {getAllEmlData(){return []},animalBagAlert(){}}, 'ins', ['_Ba', '_dYt', '_rpn']],
    ['miningInfoModel', {updCityMinesInfo(){},get cityMinesInfo(){return null}}, 'ins', ['_Ba', '_n1', '_k7', '_eet']],
    ['weekActive2', {getWeekActiveBigReward(){},signWeekActive(){}}, 'ins', ['_Ba', '_Be', '_Sln']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_z${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 31: 16 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['payBroadcastModel', {GetPayRewardServerBroadcast(){},itemEffect2(){}}, 'ins', ['_Ba', '_oBt', '_kBt']],
    ['emailModel', {GetEmails(){return []},oneKeyDelete(){}}, 'ins', ['_Ba', '_dYt', '_pYt']],
    ['unlockConfig', {getCfgByUnlock(){return {}},get unlockLayerArr(){return []}}, 'ins', ['_ft', '_CY']],
    ['huanhuaSkillConfig', {getExpenseMultiple(){return 0},get huanhuaAttrIndices(){return []}}, 'ins', ['_ft', '_Tyt']],
    ['crossPvpConfig', {getCrossPvpShowIds(){return []},getCrossPvpBuffId(){return 0}}, 'ins', ['_ft', '_lDt']],
    ['petAbConfig', {checkPetABShowId(){return 0},getCfgByTypeAndLv(){return {}}}, 'ins', ['_ft', '_vqt']],
    ['hurtListModel', {checkIsHurt(){return false},get playerlist(){return []}}, 'instance', ['_Ba', '_vf', '_lf']],
    ['pioneerModel', {isOpenPioneer(){return false},get pioneerInfos(){return []}}, 'ins', ['_Ba', '_of', '_x_t']],
    ['sceneTypeConfig', {getCfgBySceneType(){return {}},get danNum(){return 0}}, 'inst', ['_ft', '_gZ']],
    ['shuraArenaModel', {getShuraArenaLstRk(){return []},getShuraArenaTaskReward(){}}, 'inst', ['_Ba', '_hE', '_D1n']],
    ['swimmingModel', {GetSwimmingInfo(){},GrabSoap(){}}, 'ins', ['_Ba', '_d_t', '_aIt']],
    ['gradeConfig', {getTypeByGrade(){return 0},getCengDictionaryKeys(){return []}}, 'ins', ['_ft', '_TZ']],
    ['layerBossConfig', {getBossInfosByTypeAndLayer(){return []},getLayerBossCfgByType(){return {}}}, 'ins', ['_ft', '_xat']],
    ['dropConfig', {addDropItem(){},get htLst(){return []}}, 'ins', ['_ft', '_pat']],
    ['crossPvpBuffConfig', {getCrossPvpBuffIds(){return []},getCfgBySkillId(){return {}}}, 'ins', ['_ft', '_nqt']],
    ['activateConfig', {getActivateCfgByShowId(){return {}},get showStars(){return []}}, 'ins', ['_ft', '_UZ']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_w${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 32: 16 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['holdPosModel', {findHoldPos(){return null},getAiType(){return 0}}, 'inst', ['_Ba', '_gg', '_Z5t']],
    ['crossPvpCamp', {CrossPvpGetAllCampInfo(){},GetCrossPvpLastRank(){}}, 'ins', ['_Ba', '_gg', '_Rhn']],
    ['handFeedConfig', {handFeedAttrs(){return []},get skillPureIds(){return []}}, 'ins', ['_ft', '_BKt']],
    ['unlockConfig2', {get resolveRuneSubTypeId(){return 0},get unlockLayerArr(){return []}}, 'ins', ['_ft', '_NY']],
    ['fairyGoodsConfig', {getFairyIDByGoodsID(){return 0},getAllUpNeedGoodsID(){return []}}, 'ins', ['_ft', '_Ftt']],
    ['makeCheckModel', {checkCanMake(){return false},checkSpirteEquipIsEnough(){return false}}, 'ins', ['_Ba', '_k6', '_rRt']],
    ['teamBossMvp', {c_autoEnterFightTeamBoss(){},get mvpObjId(){return 0}}, 'ins', ['_Ba', '_a1', '_Rvn']],
    ['layerAwdConfig', {getMaxLayer(){return 0},getAllAwdIdx(){return []}}, 'ins', ['_ft', '_uph']],
    ['peakMatchModel', {rqBeginMatch(){},getTtiRank(){return 0}}, 'inst', ['_Ba', '_Xit', '_hst']],
    ['trigramConfig', {getCopyTrigramById(){return {}},getTowerConfig(){return {}}}, 'ins', ['_ft', '_Esi']],
    ['autoBuildModel', {autoAiSelBuild(){},getAutoBuildPos(){return null}}, 'ins', ['_Ba', '_j6', '__vt']],
    ['rankTableConfig', {getTeamRankTable(){return []},getFireAwdTable(){return []}}, 'ins', ['_ft', '_Yrs']],
    ['quickUseItemModel', {openUseQuickView(){},delayedPutInBag(){}}, 'ins', ['_Ba', '_aJ', '_hJ']],
    ['vipLimitConfig', {isShowVipLimit(){return false},setOverrideClickFun(){}}, 'ins', ['_ft', '_Bwt']],
    ['quickUseEquipModel', {quickUseEquip(){},setRp(){}}, 'ins', ['_Ba', '_Lk', '_Qan']],
    ['infoByTypeConfig', {getInfoByType(){return null},getMaxLvByType(){return 0}}, 'ins', ['_ft', '_MWi']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_q${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 33: 16 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['prvChatModel', {c_getLastNewPrvMsgSendInfo(){return null},get curPrvChatActorId(){return 0}}, 'ins', ['_Ba', '_iB', '_C$']],
    ['tarPointModel', {c_reqTarPointRwd(){},c_reqTarInfo(){}}, 'ins', ['_Ba', '_ze', '_pmt']],
    ['awardLvConfig', {getAwardCfgByCurrLv(){return {}},get maxLv(){return 0}}, 'ins', ['_ft', '_wZ']],
    ['svipAwardModel', {getSvipDayAward(){},c2sSetHideSvip(){}}, 'instance', ['_Ba', '_ke', '_bYt']],
    ['minesRwdConfig', {getMinesRwdCfg(){return {}},getTypeByCityId(){return 0}}, 'ins', ['_ft', '_mNt']],
    ['skillLvConfig', {getskillIdByLv(){return 0},getAllCanUpLvBySkillid(){return []}}, 'ins', ['_ft', '_yvi']],
    ['towerDefenseConfig', {towerDefensePer(){return 0},getShowidCfgByShowidAndLv(){return {}}}, 'ins', ['_ft', '_hSn']],
    ['signModel', {getSign(){return 0},get signNum(){return 0}}, 'ins', ['_Ba', '_BI', '_ugt']],
    ['marriageSeeking', {GetMarriageSeekingListInfo(){},AddMarryIntimacyExp(){}}, 'ins', ['_Ba', '_Yo', '__Gt']],
    ['resonateConfig', {getResonateByRank(){return {}},getCostListByIdAndLv(){return []}}, 'ins', ['_ft', '_Qqs']],
    ['specialSkillConfig', {getactiveSpecialNeedLV(){return 0},get specialSkillIds(){return []}}, 'ins', ['_ft', '_NWi']],
    ['goodsSkillConfig', {getCfgByGoodsid(){return {}},getInfoByIdAndLv(){return {}}}, 'ins', ['_ft', '_MOi']],
    ['videoRewardModel', {oneKeyGetVideoReward(){},onWatchVideoAdvertisementEnd(){}}, 'ins', ['_Ba', '_cm', '_Y2n']],
    ['seveDayAward', {getSeveDayAward(){},getSeveDay(){return 0}}, 'ins', ['_Ba', '_sj', '_vFt']],
    ['dcTaskConfig', {getNextDcNumByCurNum(){return 0},getTasksByTaskType(){return []}}, 'ins', ['_ft', '_cki']],
    ['popedTypesConfig', {setPopedTypes(){},setSel(){}}, 'ins', ['_ft', '_$Ah']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_n${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 34: 14 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['vitalConfig', {getVitalConfig(){return {}},getMediaMaxLv(){return 0}}, 'ins', ['_ft', '_i$']],
    ['bsRkRecordModel', {getBsRkRecord(){return []},getMonCardAward(){}}, 'instance', ['_Ba', '_dJ', '_N6t']],
    ['passLevelGift', {c_getPassLevelGiftReward(){}}, 'instance', ['_Ba', '_g5n', '__5n']],
    ['bigFlagConfig', {getNextBigFlagLevel(){return 0},c_getLevels(){return []}}, 'ins', ['_ft', '_QUh']],
    ['fsRankDaily', {getFsRankDailyRwd(){}}, 'instance', ['_Ba', '_aFt', '_rFt']],
    ['investAwardModel', {c2sGetInvestAward(){},c2sGetBuyInvestAward(){}}, 'instance', ['_Ba', '_sBt', '_rBt']],
    ['campScoreConfig', {getCampScoreCfg(){return {}},getMaxCampScoreCfg(){return {}}}, 'ins', ['_ft', '__ci']],
    ['buyStateModel', {getBuyStateById(){return 0},isDirBuyTypeFitState(){return false}}, 'instance', ['_Ba', '_zY', '_jY']],
    ['rechargeTypeConfig', {getOneRechargeIdByType(){return 0},getPanelIdByType(){return 0}}, 'ins', ['_ft', '_VY']],
    ['killCountModel', {serverKillCount(){return 0},personKillCount(){return 0}}, 'ins', ['_Ba', '_x5n', '_LEh']],
    ['bossIdsConfig', {getBossIds(){return []},getCfgByBossId(){return {}}}, 'ins', ['_ft', '_kEh']],
    ['skillInfoConfig', {getSkillInfo(){return null},getSkillDescBySkillID(){return ''}}, 'ins', ['_ft', '_OOi']],
    ['typeLvConfig', {getCfgByTypeAndLv(){return {}},getMaxLvByLv(){return 0}}, 'ins', ['_ft', '_DZ']],
    ['idsByTypeConfig', {getIdsByType(){return []},get item(){return null}}, 'ins', ['_ft', '_obt']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_m${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 35: 14 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['areaTableConfig', {sceneInfo(){return null},get areaTable(){return []}}, 'ins', ['_ft', '_CEh']],
    ['stageConfig', {getStageCfgs(){return []},getTypeInfoByRank(){return null}}, 'ins', ['_ft', '_lGh']],
    ['dicntGiftModel', {c2sGetDicntGiftInfo(){},get totalGold(){return 0}}, 'inst', ['_Ba', '_FBt', '_EBt']],
    ['vipCfgModel', {getVipCfgByLevel(){return {}},getPassMissionLvByVipLv(){return 0}}, 'instance', ['_Ba', '_Nf', '_Cf']],
    ['cellRankConfig', {getCellSize(){return 0},getRewardsByRank(){return []}}, 'ins', ['_ft', '_uXs']],
    ['lotteryModel', {updLotteryResult(){},get gotLotteryIdxes(){return []}}, 'ins', ['_Ba', '_LI', '_E6a']],
    ['recallConfig', {getShareFstAward(){return null},getMaxRecallNum(){return 0}}, 'ins', ['_ft', '_JUh']],
    ['bsEraConfig', {getBsCfgByEra(){return {}},getLittleCfgByEraLv(){return {}}}, 'ins', ['_ft', '_ori']],
    ['sIdConfig', {getIdsBySId(){return []},get sIds(){return []}}, 'ins', ['_ft', '_fZ']],
    ['fuhunLvConfig', {getMaxFuhunLvByTypeAndLev(){return 0},get typeArr(){return []}}, 'ins', ['_ft', '_Hqt']],
    ['expenseConfig', {getExpenseCfg(){return {}},getSkillEffCfg(){return {}}}, 'ins', ['_ft', '_YZ']],
    ['equipIdsConfig', {getCfgByType(){return {}},get equipIds(){return []}}, 'ins', ['_ft', '_t$']],
    ['arenaLayerConfig', {getcfgByArena(){return {}},getCfgsByLayer(){return []}}, 'ins', ['_ft', '_yoh']],
    ['refineAttrConfig', {getRefineAttr(){return []},get smltItems(){return []}}, 'ins', ['_ft', '_Dli']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_k${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 36: 14 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['maxLevelConfig', {getMaxLevel(){return 0},getLevels(){return []}}, 'ins', ['_ft', '_YUh']],
    ['bossCfgConfig2', {getBossIds(){return []},getCfgByBossId(){return {}}}, 'ins', ['_ft', '_MEh']],
    ['fuhunSkillConfig', {get skillPureIds(){return []},getMaxFuhunLvByTypeAndLev(){return 0}}, 'ins', ['_ft', '_IKt']],
    ['smeltInfoModel', {setSmeltInfo(){},showSmeltInfo(){}}, 'ins', ['_Ba', '_Ol', '_M0n']],
    ['awakeConfig', {isAwake(){return false},getNeedWarInfo(){return null}}, 'ins', ['_ft', '_CZ']],
    ['xTipsConfig', {getXTipsName(){return ''}}, 'ins', ['_ft', '_nXn']],
    ['mainIdsConfig', {getMainIds(){return []},getCurIdcallTimes(){return 0}}, 'ins', ['_ft', '_sSn']],
    ['scienceConfig', {getScienceCfgById(){return {}},lockAllLy(){}}, 'ins', ['_ft', '_JW']],
    ['bigTypeConfig', {getIdsByBigType(){return []}}, 'ins', ['_ft', '_qZ']],
    ['rechargeRpModel', {get curRecharge(){return 0},get allReceived(){return false}}, 'instance', ['_Ba', '_af', '_qwt']],
    ['mergeTimeModel', {getMergeTime(){return 0},get bangIsOpen(){return false}}, 'ins', ['_Ba', '_zIt', '_tLh']],
    ['nextLvConfig', {getNextLv(){return 0},getBigLv(){return 0}}, 'ins', ['_ft', '_kZ']],
    ['partLevelConfig', {getDateByPartAndLevel(){return null},getMaxLevelByPart(){return 0}}, 'ins', ['_ft', '_EZ']],
    ['npcRankConfig', {getNpcInfo(){return null},getRankingArr(){return []}}, 'ins', ['_ft', '_mci']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_d${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 37: 14 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['expeditionMines', {ReqSwitchSceneToExpedition(){},reqCityMinesInfo(){}}, 'ins', ['_Ba', '_n1', '_k7', '_hln']],
    ['loginAwardModel', {getLoginAwardInfo(){},getLoginAward(){}}, 'instance', ['_Ba', '_ZEt', '_hFt']],
    ['rechargeRewardModel', {getRechargeReward(){},getInfoReply(){}}, 'instance', ['_Ba', '_af', '_hf']],
    ['autoStrengthModel', {setAutoStrength(){},fuHuoIsQieHuan(){return false}}, 'ins', ['_Ba', '_Dvt', '_Hon']],
    ['eightCopyModel', {getEightCopyInfo(){return null},openEightEvent(){}}, 'ins', ['_Ba', '_t8', '_Scn']],
    ['strongestTeamModel', {GainStrongestTeamReward(){},SetStrongestTeamWorship(){}}, 'ins', ['_Ba', '_T3', '_E2n']],
    ['oneKeyCheckModel', {checkOneKey(){return false},get isOneKey(){return false}}, 'ins', ['_Ba', '_B_t', '_KLt']],
    ['mythicalAnimalModel', {SetSingleMythicalAnimalFollow(){},GetMythicalAnimalNpcRefreshInfo(){}}, 'ins', ['_Ba', '_dP', '_l0n']],
    ['extraAwardModel', {rwdCanReceived(){return false},get extraAwdTimes(){return 0}}, 'ins', ['_Ba', '_F_t', '_E_t']],
    ['rpKeyStateModel', {getRpKeyState(){return 0},setRpKeyState(){}}, 'instance', ['_Ba', '_Ic', '_Xo', '_Ko']],
    ['skillHandbookModel', {GetSkillHandbookInfoReward(){},rechargeCallback(){}}, 'inst', ['_Ba', '_tYt', '_aYt']],
    ['storeDataModel', {getStoreData(){return null},getStoreRp(){return false}}, 'instance', ['_Ba', '_Iwt', '_Dwt']],
    ['auctionShopModel', {onAuctionShopInfoReq(){},onOfferItemReq(){}}, 'instance', ['_Ba', '_Iwt', '_rLt']],
    ['arenaCfgConfig', {getArenaCfgById(){return {}},getDivisonItemAwards(){return []}}, 'ins', ['_ft', '_KXh']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_e${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 38: 14 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['nodeInfoModel', {getNodeInfoById(){return null},get nodeLit(){return []}}, 'instance', ['_Ba', '_ZEt', '_$Et']],
    ['cfgBytypeConfig', {getCfgBytype(){return {}},byIndex(){return null}}, 'ins', ['_ft', '_JEt']],
    ['baseAttrConfig', {setBaseAttr(){},setBestAttr(){}}, 'ins', ['_ft', '_Q8t']],
    ['firstBossModel', {getFirstBoss(){return null},setFirstBoss(){}}, 'ins', ['_Ba', '_t8', '_w_t']],
    ['bossCfgPosModel', {getBossCfgPos(){return null},getCollectObjId(){return 0}}, 'instance', ['_Ba', '_T3', '_G_t']],
    ['mcRewardConfig', {getRewardsByMc(){return []},getCfgsByType(){return []}}, 'ins', ['_ft', '_Cdh']],
    ['skillPureConfig', {get skillPureIds(){return []},get originCfg(){return null}}, 'ins', ['_ft', '_Iqt']],
    ['fuhunTypeConfig', {get typeArr(){return []},getMaxFuhunLvByTypeAndLev(){return 0}}, 'ins', ['_ft', '_pLi']],
    ['initiativeRedModel', {getInitiativeRed(){return false},getActiveIndex(){return 0}}, 'inst', ['_Ba', '_tYt', '_hYt']],
    ['objListModel', {setOBJList(){},checkOBJIsHave(){return false}}, 'inst', ['_Ba', '_We', '_eJ']],
    ['followStageModel', {isCanFollowStage(){return false},getLastFollowChoice(){return 0}}, 'ins', ['_Ba', '_vlt', '_llt']],
    ['csmRewardConfig', {GetCsmReward2Reward(){},get rewarTab(){return []}}, 'ins', ['_ft', '_vZ']],
    ['payRewardRunModel', {PayRewardRunRep(){},updateSvrLst(){}}, 'inst', ['_Ba', '_EEt', '_GEt']],
    ['fightFourModel', {ReqFighFourActorRankForMap(){},GetFightFourEnterTime(){return 0}}, 'ins', ['_Ba', '_Dd', '_C3n']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_f${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 39: 9 resolver đào prototype native + đổi tên', () => {
  const mk = (props, via = 'ins') => { class C {} Object.assign(C.prototype, props); C[via] = new C(); return C; };
  const cases = [
    ['keepOutModel', {checkKeepOutSize(){return false},get keepOutSize(){return 0}}, 'ins', ['_Ba', '_T_t', '_k_t']],
    ['pvnChallengeModel', {reqPvnChallengeList(){},reqPvnRankInfo(){}}, 'ins', ['_Ba', '_T_t', '_O3n']],
    ['ruleAwardConfig', {getRuleAward(){return null},getRuleFightTime(){return 0}}, 'ins', ['_ft', '_UAh']],
    ['buildPetConfig', {getCfgByBuildIdAndLv(){return {}},get PetOpenLv(){return 0}}, 'ins', ['_ft', '_Gdt']],
    ['npcTargetPosModel', {setNpcMovePoint(){},get lastSelectOcc(){return 0}}, 'inst', ['_Ba', '_Dd', '_Kpt']],
    ['tianguanMgcModel', {get mgcSId(){return 0},get rideMgcSId(){return 0}}, 'inst', ['_Ba', '_ogt', '_egt']],
    ['nameModel', {c2sName(){}}, 'ins', ['_Ba', '_a2t', '_P3n']],
    ['unlockConfig3', {getCfgByItemId(){return {}},get unlockLayerArr(){return []}}, 'ins', ['_ft', '_AY']],
    ['skillPureConfig2', {get skillPureIds(){return []},getUpSkillCfgByLv(){return {}}}, 'ins', ['_ft', '_CBn']],
  ];
  const build = rename => {
    const root = {};
    cases.forEach(([name, props, via, path], i) => {
      const cls = mk(props, via);
      const segs = rename ? [path[0], ...path.slice(1).map((_, j) => `_g${i}_${j}`)] : path;
      let cur = root;
      for (const seg of segs.slice(0, -1)) cur = cur[seg] ??= {};
      cur[segs.at(-1)] = cls;
    });
    return boot(root);
  };
  for (const api of [build(false), build(true)]) {
    for (const [name] of cases) assert.ok(api[name](), name);
  }
});


test('vòng 41: resolver namespace _cm/_Ic native + đổi tên', () => {
  const build = rename => boot({ _Ba: rename
    ? { _x1: { TeamTypeToFuncId: {} }, _x2: { BeiBaoTool: {} } }
    : { _cm: { TeamTypeToFuncId: {} }, _Ic: { BeiBaoTool: {} } } });
  for (const api of [build(false), build(true)]) {
    assert.ok(api.cmNamespace()?.TeamTypeToFuncId);
    assert.ok(api.icNamespace()?.BeiBaoTool);
  }
});


test('vòng 42: 5 resolver namespace native + đổi tên', () => {
  const cases = [['xfNamespace','BotmTabData'],['ibNamespace','ChatTool'],
    ['q9Namespace','home_mansion'],['zwNamespace','tower'],['w8tNamespace','entry']];
  const build = rename => {
    const ba = {};
    cases.forEach(([name, anchor], i) => { ba[rename ? `_n${i}` : ['_xf','_iB','_Q9','_zw','_W8t'][i]] = { [anchor]: {} }; });
    return boot({ _Ba: ba });
  };
  for (const api of [build(false), build(true)])
    for (const [name, anchor] of cases) assert.ok(api[name]()?.[anchor], name);
});


test('vòng 45: 3 resolver panel class native + đổi tên', () => {
  const mk = methods => { class C {} for (const m of methods) C.prototype[m] = () => {}; return C; };
  const cases = [['panelListClass', ['refreshList','showUI'], ['_s6t','_XWn']],
    ['panelItemsClass', ['setItems'], ['_d6t','_MBn']],
    ['showUiClass', ['startShowUIByType','switchUi'], ['_k6','_Rji']]];
  const build = rename => {
    const ba = {};
    cases.forEach(([name, methods, segs], i) => {
      const [mid, leaf] = rename ? [`_p${i}`, `_q${i}`] : segs;
      (ba[mid] ??= {})[leaf] = mk(methods);
    });
    return boot({ _Ba: ba });
  };
  for (const api of [build(false), build(true)])
    for (const [name] of cases) assert.equal(typeof api[name](), 'function', name);
});

test('vòng 46: status() peek 306 resolver không kích hoạt quét mới', () => {
  const api = boot({ _Ba: {}, _ft: {} });
  const before = { ...api.status().scans };
  for (let i = 0; i < 20; i++) api.status();
  const after = api.status().scans;
  // peek chỉ đọc đường chính + cache; quét resolver mới chỉ khi
  // status(true) hoặc caller gọi resolver trực tiếp.
  for (const k of Object.keys(after))
    if (!['user', 'scene', 'panelManager'].includes(k))
      assert.equal(after[k], before[k], k);
  assert.ok(Object.keys(after).length >= 306);
});

test('vòng 51: đổi tên cả hai root _Ba/_ft đồng thời vẫn giải được', () => {
  const api = boot({
    _NewBa: { _rJ: { _O$: userClass(99) }, _$a: { _yo: sceneClass(3003) } },
    _NewFt: { _Y4n: panelClass() },
  });
  assert.equal(api.user()?.actorId, 99);
  assert.equal(api.scene()?.curSceneId, 3003);
  assert.ok(api.panelManager());
  const st = api.status();
  assert.equal(st.paths.user, '_NewBa._rJ._O$.ins');
  assert.equal(st.paths.panelManager, '_NewFt._Y4n.ins');
});

test('vòng 52: đổi tên root + giữa + lá đồng thời vẫn giải bằng anchor', () => {
  const api = boot({
    _RootA: { _m1: { _l1: userClass(123) }, _m2: { _l2: sceneClass(4004) } },
    _RootB: { _m3: panelClass() },
  });
  assert.equal(api.user()?.actorId, 123);
  assert.equal(api.scene()?.curSceneId, 4004);
  assert.ok(api.panelManager());
  const st = api.status();
  assert.equal(st.user, 'fallback');
  assert.equal(st.paths.user, '_RootA._m1._l1.ins');
});

test('vòng 53: tier3 nhiều root nhỏ decoy, root thật nhiều key hơn vẫn tìm thấy', () => {
  const win = {};
  for (let i = 0; i < 12; i++) win[`_Decoy${i}`] = { _x: { _y: {} } };
  win._RealRoot = { _m1: { _l1: userClass(777) }, _a: {}, _b: {}, _c: {} };
  const api = boot(win);
  assert.equal(api.user()?.actorId, 777);
});

test('vòng 58: fingerprint ổn định khi không đổi, changed khi path đổi', () => {
  const win = { _Ba: { _rJ: { _O$: userClass(5) } }, _ft: { _Y4n: panelClass() } };
  const api = boot(win);
  const st1 = api.status();
  const st2 = api.status();
  assert.equal(st2.fingerprint, st1.fingerprint);
  assert.equal(st2.changed, false);
  win._Ba = { _x9: { _Qq: userClass(6) } };
  const api2 = boot(win);
  const st3 = api2.status();
  assert.notEqual(st3.fingerprint, st1.fingerprint);
  assert.equal(st3.changed, true);
});

test('vòng 59: selectorRows fallback bỏ qua mảng decoy 1 phần tử', () => {
  const api = boot({ _Ba: {}, _ft: {} });
  const rows = [[8001, 0, 1], [8002, 0, 1], [8003, 0, 1]];
  const out = api.selectorRows({ _decoy: [[1]], _real: rows });
  assert.equal(out.source, 'fallback');
  assert.equal(out.active, rows);
});
