import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize as initPacing } from '../esm/modules/00-skill-pacing.mjs';
import { initialize as initRange } from '../esm/modules/08-range-evidence.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function installGlobals() {
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval() { return {}; },
    clearInterval() {},
    setTimeout,
    clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', level: 100, isDead: false } } },
      _$a: { SceneUtil: { curScene: 1 }, _yo: { ins: { intoSce: null } } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } },
      _Co: { _Mo: { ins: { curLv: 1 } } },
      _Ic: { _aQ: { ins: { getItemCountById: () => 0 } } },
      _ke: { _Le: { instance: { curSvipLv: 0 } } }
    },
    _vX: { ins: { skills: [] } },
    _ft: {
      _nY: { ins: { getSkillVariety: () => 0, getCfgBySkillIdAndLv: () => [] } },
      _po: { ins: { getCfgById: () => [] } },
      _gY: { ins: { getCfgById: () => [] } }
    },
    _et: { getSvipLimit: () => 0 },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _C: { _Mn: { _Cn: { currentID: 1 } }, _Ba: { instance: { getRole: () => null } } },
    KVPV: { core: { scene: { combat: { claim: () => true, withdraw() {} } } } },
    KVPV_PLAYER_ASK_AT: -Infinity,
    KVPV_COMBAT_METRICS: { create() { return { report: () => ({ current: null, completed: [] }) }; } }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', { configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS });
  return w;
}

test('shared ask gap defaults to 100ms and remains user-configurable', () => {
  const w = installGlobals();
  initPacing();
  const pacing = w.KVPV_SKILL_PACING.create();
  assert.equal(w.KVPV_ASK_GAP_MS, 100);
  assert.equal(pacing.status().askGapMs, 100);
  w.KVPV_ASK_GAP_MS = 3000;
  assert.equal(pacing.status().askGapMs, 3000, 'console override must be visible in status');
  w.KVPV_ASK_GAP_MS = 100;
});

test('TH300 sweep and combo status report the 100ms ask gap with a 1ms scan config', () => {
  const w = installGlobals();
  initPacing();
  initRange();
  assert.equal(typeof w.KVPV_TH300?.start, 'function', 'TH300 API must install after initialize');
  assert.equal(typeof w.KVPV_TH300?.status, 'function', 'TH300 status must install after initialize');
  assert.equal(w.KVPV_COMBO_POLICY.status().askGapMs, 100);
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.ok(source.includes('mặc định 100 ms'), 'range header must advertise the active 100ms default');
  assert.ok(!source.includes('mặc định 500 ms'), 'range header must not keep the old 500ms default');
  assert.ok(source.includes('12 đòn thường và 5000 ms'), 'range header must match the TH policy');
  assert.ok(read('esm/modules/00-skill-pacing.mjs').includes('mặc định 100 ms'), 'pacing header must match the active default');
  assert.match(source, /const ASK_TRIES=5;/);
  assert.ok(read('docs-tieng-viet/HUONG_DAN.md').includes('thử tối đa 5 ứng viên'), 'guide must match ASK_TRIES=5');
  assert.match(source, /scanMs:1,/);
  assert.match(source, /basicAnimationSpeed:99/);
  assert.match(source, /const mixed=\{enabled:true/);
  assert.match(source, /tqFive\?\.setTuyetHoc\?\.\(true\)/);
  assert.match(source, /const askGap=\(\)=>\{const n=Number\(W\.KVPV_ASK_GAP_MS\?\?100\)/);
  assert.match(source, /<askGap\(\)/);
  assert.match(source, /const effectiveScanMs=\(\)=>Math\.max\(Number\(CFG\.scanMs\)\|\|1,askGap\(\)\)/);
  assert.doesNotMatch(source, /KVPV_PLAYER_ASK_AT\?\?-Infinity\)<100/);

  assert.match(source, /scheduledScanMs:ST\.scheduledScanMs,effectiveScanMs:effectiveScanMs\(\)/);
});

test('every canonical ask gate uses the shared gap, not a stale hardcoded default', () => {
  for (const file of [
    'esm/modules/08-range-evidence.mjs',
    'esm/modules/09-combat-engine.mjs',
    'esm/modules/71-kiem-khieu-basic.mjs',
    'esm/modules/78-tula-pvp.mjs'
  ]) {
    const source = read(file);
    assert.match(source, /askGap\(\)/, `${file} must use the shared gap`);
    assert.doesNotMatch(source, /KVPV_PLAYER_ASK_AT\?\?-Infinity\)<100/, `${file} still has the old gate`);
    assert.doesNotMatch(source, /ask_gap_100/, `${file} still reports the old reason`);
  }
  const engine = read('esm/modules/09-combat-engine.mjs');
  assert.match(engine, /const idlePollReasons=new Set/, 'combat engine must back off while outside boss scope');
  assert.match(engine, /if\(idlePollReasons\.has\(S\.reason\)\)return 100/);
  assert.match(engine, /timerMs:10/);
  assert.match(engine, /return fastPollReasons\.has\(S\.reason\)\?4:targetPollReasons\.has\(S\.reason\)\?4:10/);
  const outside = read('esm/modules/12-basic-outside.mjs');
  assert.match(outside, /castGap=__captureESMFunction\(\(__esmLocal12=\(\(\)=>\{const n=Number\(W\.KVPV_ASK_GAP_MS\?\?100\)/);
  assert.ok(outside.includes('Math.max(requested,castGap())'), 'outside poll must not outrun the ask gate');
  assert.match(read('esm/modules/08-range-evidence.mjs'), /W\.KVPV_TH300_RUNNING=true/, 'TH300 must publish a cheap running flag');
  assert.ok(read('esm/modules/84-basic310-universal.mjs').includes('KVPV_TH300_RUNNING'), '84 must yield without building status');
  assert.ok(read('esm/modules/71-kiem-khieu-basic.mjs').includes('KVPV_TH300_RUNNING'), '71 must yield without building status');
  assert.match(read('esm/modules/00-skill-pacing.mjs'), /lastAction:__captureESMFunction/, 'pacer must expose a light lastAction accessor');
  assert.match(read('esm/modules/08-range-evidence.mjs'), /pacer\?\.lastAction\?\.\(\)/, 'tick must not build full pacer status');
  for (const file of ['84-basic310-universal.mjs','71-kiem-khieu-basic.mjs']) {
    assert.match(read('esm/modules/'+file), /function scheduleTick\(ms\)/, file + ' must support idle backoff');
  }


  const autoTq = read('esm/modules/11-auto-tianquan.mjs');
  assert.match(autoTq, /setScanInterval\?\.\(1\)/);
  assert.match(autoTq, /setBasicAnimationSpeed\?\.\(1\)/, 'basic animation must stay at native default');
  assert.match(autoTq, /setTianQuanFiveBasics\?\.\(true,0\)/);
  assert.match(autoTq, /setTuyetHocPriority\?\.\(true,1\)/, 'auto Thiên Quan must use the 1ms Tuyệt Học priority pace');
  assert.ok(autoTq.includes("kind??'')==='TRU_TIEN'"), 'auto Thiên Quan must recognise Trừ Tiên basic-only scope');
  const linhLung = read('esm/modules/17-linh-lung-th.mjs');
  assert.match(linhLung, /function autoArm\(\)/, 'Linh Lung must auto-arm its tower controller on map entry');
  assert.ok(linhLung.includes("kind!=='LINH'+'_LUNG'"), 'auto-arm must only fire on Linh Lung');
  assert.match(linhLung, /if\(manualStopped\)return autoArmBlock\('manual_stopped'\)/, 'manual stop must not be overridden by auto-arm');
  const towerEngine = read('esm/modules/04-engine.mjs');
  assert.ok(towerEngine.includes('function revisitFloor(value)'), 'tower must expose lower-floor revisit');
  assert.ok(towerEngine.includes('start,stop,status,revisitFloor,'), 'revisitFloor must be published on KVPV_LINHLUNG922');
  assert.ok(towerEngine.includes('if(f>p.current)throw Error(\'Revisit floor must be at or below current floor\')'), 'revisit must not climb above current floor');
  assert.match(autoTq, /setTianQuanTuyetHocVisualSpeed\?\.\(1\)/, 'Tuyệt Học visual must stay at native default');
  assert.match(autoTq, /setTianQuanBasicVisualSpeed\?\.\(1\)/, 'basic visual must stay at native default');
  const tianQuan = read('esm/modules/11-auto-tianquan.mjs');
  for (const [file, src] of [
    ['16-phu-van-th.mjs', read('esm/modules/16-phu-van-th.mjs')],
    ['17-linh-lung-th.mjs', read('esm/modules/17-linh-lung-th.mjs')],
    ['11-auto-tianquan.mjs', tianQuan]
  ]) {
    assert.match(src, /setTianQuanMpackExtras\?\.\(true\)/, file + ' must enable mpack extras');
    assert.match(src, /setTianQuanTuyetHoc\?\.\(true\)/, file + ' must enable Tuyet Hoc');
    assert.match(src, /setInterleaved\?\.\(true,\s*(?:30[567]|goal|farStandoffGoal\(\))\)/, file + ' must use the far-ring standoff goal');
    assert.match(src, /setScanInterval\?\.\(1\)/, file + ' must scan at 1ms');
    assert.match(src, /setTianQuanFiveBasics\?\.\(true,0\)/, file + ' must share the five-basics profile');
    assert.match(src, /setBurst\?\.\(false\)/, file + ' must keep burst off');
    assert.match(src, /setBasicAnimationSpeed\?\.\(1\)/, file + ' must keep native animation');
    assert.doesNotMatch(src, /setBasicAnimationSpeed\?\.\(99\)/, file + ' must not leak 99x animation to other maps');
  }
  // Thiên Quan is fixed at 306; Phù Văn / Linh Lung are fixed at 307.
  const linhLungProfile = read('esm/modules/17-linh-lung-th.mjs');
  assert.match(linhLungProfile, /function farStandoffGoal\(kind='LINH'\+'_LUNG'\)/, '17-linh-lung-th.mjs must resolve Linh Lung');
  assert.match(linhLungProfile, /goalFor\?\.\(kind\)\?\?307/, '17-linh-lung-th.mjs must fall back to 307');
  assert.match(linhLungProfile, /__KVPV_FAR_STANDOFF_OFF/, '17-linh-lung-th.mjs must honor the melee toggle');
  const phuVan = read('esm/modules/16-phu-van-th.mjs');
  assert.match(phuVan, /function farStandoffGoal\(kind=STAGE_KIND\)/, '16-phu-van-th.mjs must resolve the current scope');
  assert.match(phuVan, /String\(kind\)===STAGE_KIND\?306:307/, '16-phu-van-th.mjs must fall back to 306/307');
  assert.match(tianQuan, /const STAGE_KIND='THIEN'\+'_QUAN'/, 'auto Thiên Quan declares its scope kind');
  assert.match(tianQuan, /goalFor\?\.\(scopeKind\)/, 'auto Thiên Quan reads the shared scope-aware goal');
  assert.match(tianQuan, /scopeKind===STAGE_KIND\?306:307/, 'auto Thiên Quan falls back to 306 for its own scope');
  assert.match(tianQuan, /__KVPV_FAR_STANDOFF_OFF/, 'auto Thiên Quan must honor the melee toggle');
});

test('adaptive pacing is capped so our own throttle never beats native cooldown', () => {
  const w = installGlobals();
  initPacing();
  const pacer = w.KVPV_SKILL_PACING.create();
  assert.equal(pacer.pace(), 1);
  // 40 unconfirmed batches: the old pacer climbed to 500ms and stayed there,
  // which starved casts far below the native cooldown rate.
  for (let i = 0; i < 40 * 8; i++) pacer.observe(false, true);
  assert.equal(pacer.pace(), 50, 'client pace ceiling stays at 50ms');
  assert.equal(pacer.status().maxMs, 50);
  for (let i = 0; i < 40 * 8; i++) pacer.observe(true, true);
  assert.equal(pacer.pace(), 1, 'confirmed hits still pull the pace back down');
  const tuned = pacer.configure({ maxMs: 25 });
  assert.equal(tuned.maxMs, 25);
  assert.ok(pacer.pace() <= 25);
  let threw = false;
  try { pacer.configure({ maxMs: 0 }); } catch { threw = true; }
  assert.equal(threw, true, 'maxMs below 1 must be rejected');
});
