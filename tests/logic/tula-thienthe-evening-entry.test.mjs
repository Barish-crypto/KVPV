/* Abigail live 2026-12-21 (Mon): Tu La 20:30 + Thien The 21:00 did not
 * auto-enter. Mechanisms fixed: (1) module 14 required common scene +
 * daily idle, so an actor training in a far ring never entered 7101
 * (exitDungeon does not reliably leave Thien Quan); other big events
 * already enter straight from train. (2) thien_the readiness required
 * scheduled+open, so the 5-minute reservation lead could never hold.
 * (3) a stuck timed job was only stale after 2h, blocking the next
 * evening event dispatch. (4) Tu La was blocked by quest AFK mission
 * in a common map and, in the 04 mirror, by far-ring train itself. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('stale timed job releases at slot+grace, no 2h latch (03)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /function staleTimedJob\(j,t\)\{\s*\n\s*if\(!TIMED_SLOTS\[j\.type\]\)return false;/);
  assert.ok(!s.includes('t-j.started<=7200000'));
  // 04-engine was deleted; the scheduler must stay single-source in 03.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!read('esm/manifest.json').includes('04-engine'),
    '04-engine is not in esm/manifest.json');
  const staleOwners = fs.readdirSync(path.join(ROOT, 'esm/modules'))
    .filter(n => n.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('function staleTimedJob('));
  assert.deepEqual(staleOwners, ['03-daily-core.mjs'],
    '04 không còn bản sao scheduler');
});

test('thien_the reservation lead: readiness accepts upcoming, open is entry gate only', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /case 'thien_the':\{[^}]*\(e\.scheduled\|\|e\.upcoming\)&&e\.unlocked/);
  const m = read('esm/modules/14-eight-floor.mjs');
  assert.match(m, /upcoming:\[0,1,3,5\]\.includes\(c\.weekday\)&&c\.minute>=1255&&c\.minute<1260/);
  assert.match(m, /if\(!d\.open\)\{S\.reason='waiting_server_open';return;\}/);
});

test('tu la: quest AFK and far-ring train do not block entry (03)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.ok(!s.includes("tuLaReason='waiting_mission_end'"));
  assert.match(s, /if\(!common\(\)&&!inFarRing\(\)\)\{tuLaReason='waiting_common_map';return false;\}/);
  assert.match(s, /if\(inTeam\(\)\)\{tuLaReason='waiting_leave_team';return false;\}/);
  const tuLaOwners = fs.readdirSync(path.join(ROOT, 'esm/modules'))
    .filter(n => n.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('function startTuLa('));
  assert.deepEqual(tuLaOwners, ['03-daily-core.mjs'],
    '04 không còn bản sao scheduler');
});

test('14: enters 7101 straight from far-ring train Mon 21:05, daily busy', async () => {
  const RealDate = Date;
  const nowMs = RealDate.UTC(2026, 11, 21, 14, 5, 0); // 21:05 VN Mon
  class FakeDate extends RealDate {
    constructor(...a) { super(...(a.length ? a : [nowMs])); }
    static now() { return nowMs; }
  }
  globalThis.window = globalThis;
  globalThis.__KVPV_OWN_ACTOR_ID = '12345';
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const entered = [];
  globalThis.KVPV = { core: { scene: { acquire: () => false, release() {}, renew() {}, reason: () => 'train' } } };
  globalThis.KVPV_DAILY = { quickState: () => ({ job: 'honghoang' }) };
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  globalThis.KVPV_EIGHT_FLOOR = undefined;
  globalThis.KVPV_EIGHT_CHEST = undefined;
  globalThis.KVPV_EVENT_PRIORITY = undefined;
  globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: true }) };
  globalThis.KVPV_TQ_SCOPE = { inside: () => true };
  globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) };
  globalThis.KVPV_V1 = undefined;
  globalThis._Sa = { svrTime: nowMs };
  globalThis._C = { _Mn: { _Cn: { currentID: 3001 } } };
  globalThis._ft = { _po: { ins: { getCfgById: () => [0,0,0,0,0,0,0,62] } } };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
    _t8: { _w_t: { ins: { nxtEnterTime: 0, curLayer: 1, isPass: false, getRankInfo: () => [0,0,0] } },
           _Scn: { ins: { getMyAwards() {}, getRankInfo() {} } } },
    _sst: { _ist: { inst: { getCpSceneStateByType: () => [0,0,2] } },
            _Cht: { inst: { rqEtScene: id => entered.push(id) } } },
    _$a: { _yo: { ins: { intoSce: [3001] } }, SceneUtil: { isCommonScene: false, curScene: 62 } },
    _Do: { _Ho: { inst: { getFcIsOpen: id => id === 903 } } },
    _cm: { _q3t: { ins: { getHasTeams: () => false } } },
    _Co: { _Mo: { ins: { auto: true } } },
  };
  globalThis.Date = FakeDate;
  try {
    const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/14-eight-floor.mjs')).href + '?v=tula-thienthe');
    mod.initialize();
    const st = globalThis.KVPV_EIGHT_FLOOR.status();
    assert.deepEqual(entered, [7101]);
    assert.equal(st.reason, 'waiting_scene_71');
    assert.equal(st.farRing, true);
    globalThis.KVPV_EIGHT_FLOOR.stop();
  } finally { globalThis.Date = RealDate; globalThis.KVPV_FAR_SCOPE = undefined; }
});
