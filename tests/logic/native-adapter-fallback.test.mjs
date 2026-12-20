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
