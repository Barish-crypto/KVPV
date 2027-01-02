'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3939);
const CDP_PORT = Number(process.env.CDP_PORT || process.env.KVPV_CDP_PORT || 9222);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('PORT không hợp lệ: ' + process.env.PORT);
if (!Number.isInteger(CDP_PORT) || CDP_PORT < 1 || CDP_PORT > 65535) throw new Error('CDP_PORT không hợp lệ: ' + (process.env.CDP_PORT || process.env.KVPV_CDP_PORT));
const { createLocalGuard } = require('./live/local-http-guard.cjs');
const { gameURL } = require('./live/core.cjs');
const guard = createLocalGuard();
const { createLiveView, normalizeIntervalMs: normalizeLiveIntervalMs, normalizeQuality: normalizeLiveQuality, redactLogText, debugSummaryText } = require('./live/live-view.cjs');

// Dashboard v2 (Cụm A: live/dashboard-v2.cjs) is optional at runtime: when it
// has not landed yet (or throws on load) every v2 panel must read "chưa có"
// instead of taking the whole monitor down with it.
let dashboardV2 = null;
let dashboardV2Error = '';
try {
  dashboardV2 = require('./live/dashboard-v2.cjs');
} catch (e) {
  dashboardV2Error = e && e.code === 'MODULE_NOT_FOUND'
    ? 'chưa có live/dashboard-v2.cjs (Cụm A chưa nạp)'
    : String((e && e.message) || e);
}
function v2Fn(name, override) {
  const mod = override !== undefined ? override : dashboardV2;
  return mod && typeof mod[name] === 'function' ? mod[name].bind(mod) : null;
}
function safeV2(name, args, override) {
  const fn = v2Fn(name, override);
  if (!fn) return null;
  try {
    const out = fn(...args);
    return out === undefined ? null : out;
  } catch (_) { return null; }
}

// Trace bundles leave the machine (copy/paste to chat, file download), so
// redaction is enforced here even when Cụm A's redact() exists: its output
// still passes through this local scrub for credential-shaped keys/values.
const REDACT_KEY = /(token|password|passwd|secret|authorization|cookie|session|gg_?id|account_id|device_id|distinct_id|api[_-]?key|private[_-]?key)/i;
function localRedact(value, seen = new WeakMap(), depth = 0) {
  if (typeof value === 'string') {
    return value
      .replace(/([?&](?:gg_?id|token|access_token|session|auth)=)[^&\s"']+/gi, '$1[đã ẩn]')
      .replace(/\bBearer\s+[A-Za-z0-9._-]+/g, 'Bearer [đã ẩn]')
      .replace(/(["']?#?[\w-]*_id["']?\s*[:=]\s*["']?)[A-Za-z0-9][A-Za-z0-9_-]{7,}/gi, '$1[đã ẩn]')
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-\d+)*\b/gi, '[đã ẩn]')
      .replace(/\b[0-9a-f]{64}\b/gi, '[đã ẩn]')
      .slice(0, 4000);
  }
  if (!value || typeof value !== 'object') return value;
  if (depth > 12) return '[quá sâu]';
  if (seen.has(value)) return '[vòng lặp]';
  seen.set(value, true);
  if (Array.isArray(value)) return value.slice(0, 500).map(item => localRedact(item, seen, depth + 1));
  const out = {};
  for (const [key, item] of Object.entries(value).slice(0, 200)) {
    // Any *_id key carrying a long UUID/number is identity data, not debug
    // context; short ids (module/red-dot ids) stay readable.
    const longId = /_id$/i.test(key) && ((typeof item === 'string' && item.length >= 8) || (typeof item === 'number' && Math.abs(item) >= 1e7));
    out[key] = REDACT_KEY.test(key) || longId ? '[đã ẩn]' : localRedact(item, seen, depth + 1);
  }
  return out;
}
function redactTrace(value, override) {
  const fn = v2Fn('redact', override);
  let out = value;
  if (fn) { try { out = fn(value); } catch (_) { out = value; } }
  return localRedact(out);
}

// Module toggles must go through the profile the desktop host owns, exactly like
// the extension dashboard. Calling start()/stop() straight in the page only
// lasted until the next receive()/tick(), and modules that are installed from
// the profile (they publish sync/stop but no start) had no button at all.
// Only unambiguous owners are mapped: 04-engine.js owns dozens of legacy aliases,
// so toggling it from one alias would switch off an unrelated group.
const { moduleSchema, readDesktopControls, writeModuleControls } = require('./live/desktop-controls.cjs');
const { applyModuleToggle } = require('./live/module-dashboard.cjs');
const API_FILE = (() => {
  const owners = new Map();
  for (const [file, names] of Object.entries(moduleSchema)) {
    const list = Array.isArray(names) ? names : [names];
    if (list.length !== 1) continue;
    owners.set(list[0], owners.has(list[0]) ? null : file);
  }
  return new Map([...owners].filter(([, file]) => file));
})();
// Tier annotation only (never toggling): a global owned by exactly one file
// gets that file's priority tier even when the file publishes several APIs
// (01-red-dot-module etc.), which API_FILE above must refuse for safety.
const TIER_FILE = (() => {
  const byName = new Map();
  for (const [file, names] of Object.entries(moduleSchema)) {
    for (const name of Array.isArray(names) ? names : [names]) {
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(file);
    }
  }
  return new Map([...byName].filter(([, files]) => files.length === 1).map(([name, files]) => [name, files[0]]));
})();

function boundedPlanner(planner) {
  if (!planner || typeof planner !== 'object') return null;
  const num = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null;
  return {
    at: Number.isFinite(planner.at) ? planner.at : null,
    effectiveSamples: num(planner.effectiveSamples, 0, 1000000) || 0,
    maeSamples: num(planner.maeSamples, 0, 1000000) || 0,
    maeMinutes: num(planner.maeMinutes, 0, 10080),
    evDelta: num(planner.evDelta, -1000000, 1000000)
  };
}

function readOpsStatus(now = Date.now()) {
  // Lane 13 ops snapshot written by native host / git-sync. Bounded fields
  // only; absent file = host has not run yet on this machine. Health + age
  // ride along: the API used to return ops that the UI never rendered, so a
  // frozen snapshot (host dead) looked exactly like a healthy one.
  try {
    const ops = JSON.parse(fs.readFileSync(path.join(__dirname, '.kvpv-live', 'ops-status.json'), 'utf8').replace(/^\uFEFF/, ''));
    if (!ops || typeof ops !== 'object') return null;
    const at = Number.isFinite(ops.at) ? ops.at : null;
    return {
      at,
      ageMs: at === null ? null : now - at,
      // Tri-state: a snapshot without the field is "unknown", not kill-switch.
      autoOptIn: ops.autoOptIn === true ? true : ops.autoOptIn === false ? false : null,
      // Auto-update panel (chỉ đọc): commit/build/quarantine detail, bounded
      // exactly like ops-state wrote them; absent stays null = "chưa có".
      commit: /^[0-9a-f]{7,40}$/i.test(String(ops.commit || '')) ? String(ops.commit).toLowerCase().slice(0, 12) : null,
      diskBuild: /^[0-9a-f]{12}$/i.test(String(ops.diskBuild || '')) ? String(ops.diskBuild).toLowerCase() : null,
      pending: ops.pending?.sha ? String(ops.pending.sha).slice(0, 12) : null,
      pendingAt: ops.pending?.at ? String(ops.pending.at).slice(0, 40) : null,
      failed: ops.failed?.sha ? String(ops.failed.sha).slice(0, 12) : null,
      failedReason: ops.failed?.reason ? String(ops.failed.reason).replace(/[\r\n]+/g, ' ').slice(0, 300) : null,
      failedCount: Number.isSafeInteger(ops.failed?.failures) && ops.failed.failures > 0 ? Math.min(ops.failed.failures, 1000) : null,
      failedAt: ops.failed?.at ? String(ops.failed.at).slice(0, 40) : null,
      spawnError: ops.spawnError ? String(ops.spawnError).slice(0, 80) : null,
      lastGitCheck: ops.lastGitCheck && typeof ops.lastGitCheck === 'object'
        ? { status: String(ops.lastGitCheck.status || '').slice(0, 40), at: Number.isFinite(ops.lastGitCheck.at) ? ops.lastGitCheck.at : null }
        : null,
      health: (() => { try { return require('./live/ops-state.cjs').opsHealthSummary({ ...ops, now }); } catch (_) { return null; } })(),
      planner: boundedPlanner(ops.planner),
      plannerDecision: (() => { try { return ops.planner ? require('./live/ops-state.cjs').plannerLiveDecision({ ...ops.planner, quarantined: !!ops.failed, autoUpdateOff: ops.autoOptIn === false, now }) : null; } catch (_) { return null; } })()
    };
  } catch (_) { return null; }
}

// Scheduler health (Cụm A adds KVPV_V1.timers.status().scheduler; older tabs
// have none). Missing/non-finite fields stay null so the UI can say
// "chưa có" instead of inventing zeros that read as healthy.
function normalizeScheduler(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const num = v => Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null;
  const bands = Array.isArray(raw.bands)
    ? raw.bands.slice(0, 8).map(v => (typeof v === 'number' || typeof v === 'string') ? v : null)
    : raw.bands && typeof raw.bands === 'object'
      ? Object.fromEntries(Object.entries(raw.bands).slice(0, 8)
        .map(([k, v]) => [String(k).slice(0, 24), Number.isFinite(v) ? v : String(v ?? '').slice(0, 24)]))
      : null;
  return {
    enabled: raw.enabled === true ? true : raw.enabled === false ? false : null,
    tickP50Ms: num(raw.tickP50Ms ?? raw.tickMs?.p50),
    tickP95Ms: num(raw.tickP95Ms ?? raw.tickMs?.p95),
    deferred: num(raw.deferred),
    queueDepth: num(raw.queueDepth),
    coalescedSkips: num(raw.coalescedSkips),
    overBudget: num(raw.overBudget),
    bands
  };
}

function schedulerPill(row) {
  const sch = normalizeScheduler(row?.scheduler ?? row?.perf?.scheduler);
  const drift = Number.isFinite(row?.perf?.probeDrift) ? Math.round(row.perf.probeDrift)
    : Number.isFinite(row?.perf?.probeDriftEmaMs) ? Math.round(row.perf.probeDriftEmaMs) : null;
  const driftBit = drift === null ? '' : ' · drift ' + drift + 'ms';
  if (!sch) return { cls: 'warn', text: 'Lập lịch: chưa có' + driftBit, title: 'Tab chưa báo KVPV_V1.timers.status().scheduler (build cũ hoặc Cụm A chưa nạp) — không suy ra số 0.' };
  const bits = [];
  if (sch.tickP95Ms !== null) bits.push('p95 ' + sch.tickP95Ms + 'ms');
  if (sch.tickP50Ms !== null) bits.push('p50 ' + sch.tickP50Ms + 'ms');
  if (sch.queueDepth) bits.push('hàng đợi ' + sch.queueDepth);
  if (sch.deferred) bits.push('tổng hoãn ' + sch.deferred);
  if (sch.overBudget) bits.push('tổng quá ngân sách ' + sch.overBudget);
  if (sch.coalescedSkips) bits.push('gộp ' + sch.coalescedSkips);
  const head = sch.enabled === false ? 'Lập lịch: TẮT' : 'Lập lịch' + (bits.length ? ' ' + bits.join(' · ') : ': BẬT');
  // deferred/overBudget are cumulative since tab load: totals only,
  // never a current-state warning. Queue depth is the live signal.
  const cls = sch.enabled === false ? 'warn' : 'ok';
  const bandText = sch.bands && typeof sch.bands === 'object'
    ? ' · bands ' + Object.entries(sch.bands)
      .filter(([, v]) => v === null || typeof v !== 'object')
      .map(([k, v]) => k + ': ' + (v === null ? 'chưa có' : v)).join(', ').slice(0, 160)
    : '';
  return { cls, text: head + driftBit, title: 'KVPV_V1.timers.status().scheduler' + bandText + (drift === null ? ' · probeDrift chưa có' : ' · probeDrift ' + drift + 'ms') };
}

function readLatestBuildId() {
  try {
    const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'MANIFEST.json'), 'utf8'));
    return String(m.buildId || '').slice(0, 12);
  } catch (_) {
    return '';
  }
}

const PRESET_DEFS = Object.freeze({
  tq_only: Object.freeze({
    stop: [
      'KVPV_DAILY',
      'KVPV_BEAST_ISLAND',
      'KVPV_SUMMON_BOSS',
      'KVPV_RUNE_BOSS',
      'KVPV_LINHLUNG_TH',
      'KVPV_RED_DOT_MODULE',
      'KVPV_QUEST_GOALS',
      'KVPV_PROGRESS_PLANNER'
    ],
    start: [
      'KVPV_TQ_AUTO_CONTROL',
      'KVPV_SKILL_PACKAGE_PLAYER',
      'KVPV_RANGE_KEEP310'
    ]
  }),
  activities_on: Object.freeze({
    stop: [],
    start: [
      'KVPV_TQ_AUTO_CONTROL',
      'KVPV_SKILL_PACKAGE_PLAYER',
      'KVPV_RANGE_KEEP310',
      'KVPV_DAILY',
      'KVPV_BEAST_ISLAND',
      'KVPV_SUMMON_BOSS',
      'KVPV_RUNE_BOSS',
      'KVPV_LINHLUNG_TH',
      'KVPV_RED_DOT_MODULE',
      'KVPV_QUEST_GOALS',
      'KVPV_PROGRESS_PLANNER',
      'KVPV_EVENT_PRIORITY',
      'KVPV_QUEST_PRIORITY'
    ]
  }),
  // Special: handled by buildAllOffExpr (stop mọi KVPV_*).
  all_off: Object.freeze({ stop: [], start: [], dynamic: 'all_off' }),
  // Way back from all_off. Skill Package owns no module file, so it is listed here for
  // the direct path — otherwise "bật tất cả" would leave it stopped forever.
  all_on: Object.freeze({ stop: [], start: ['KVPV_SKILL_PACKAGE_PLAYER'], dynamic: 'all_on' })
});

const EVAL_EXPR = `(()=>{
  const W=window,s=fn=>{try{return fn();}catch(_){return null;}};
  const actorObj=s(()=>W._Ba?._rJ?._O$?.ins);
  const actor=String(actorObj?.actorId??'');
  if(!actor||actor==='undefined')return null;
  const name=String(actorObj?.name??actorObj?.roleName??'');
  const loaded=!!W.KVPV_V1;
  const isDead=actorObj?.isDead===true;
  const scope=s(()=>W.KVPV_FAR_SCOPE?.status?.())||{};
  const tqFocus=s(()=>W.KVPV_TQ_FOCUS?.status?.())||{};
  const rk=s(()=>W.KVPV_RANGE_KEEP310?.status?.())||null;
  const th=s(()=>W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false))||null;
  // blockedBy is a counts object ({positioning:979,...}), never a string:
  // String() on it rendered "[object Object]" and hid the real wait reason.
  const fmtBlocked=bb=>{
    if(!bb||typeof bb!=='object')return bb?String(bb):'';
    const top=Object.entries(bb).filter(([,n])=>Number(n)>0).sort((a,b)=>Number(b[1])-Number(a[1]))[0];
    return top?top[0]+'×'+Number(top[1]):'';
  };
  const fmtReason=st=>st&&typeof st==='object'
    ?String(st.castBlock||st.reason||st.lastReason||fmtBlocked(st.blockedBy)||st.phase||st.job||st.mode||'')
    :'';
  const ctx=s(()=>W.KVPV_CONTEXT_BRAIN?.context?.())||null;
  const skillPackage=th?{
    on:W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING===true||th.running===true,
    casts:Number.isFinite(Number(th.fastCasts))?Number(th.fastCasts):(Number.isFinite(Number(th.castAttempts))?Number(th.castAttempts):null),
    reason:fmtReason(th),
    ready:th.thGate?Number(th.thGate.readyCount)||0:null,
    minDur:th.thGate?Number(th.thGate.minDurMs)||0:null,
    rejectHeld:th.thGate?Number(th.thGate.thRejectHeld)||0:null,
    animWait:th.thGate?th.thGate.animWait===true:null
  }:null;
  // Gói skill sau khi bỏ thí nghiệm 100 luồng: chỉ còn chu kỳ 1 thường + 1 TH.
  const pkgState=s(()=>W.KVPV_SKILL_PACKAGE?.status?.())||null;
  const pkgInfo=pkgState?{
    weave:Number(pkgState.tuyetHoc?.weave)||0,
    cadence:(()=>{const c=s(()=>W.KVPV_COMBO_POLICY?.status?.());return c?Number(c.cadence)||0:null;})(),
    cooldownFills:(()=>{const c=s(()=>W.KVPV_COMBO_POLICY?.status?.());return Number(c?.askChain?.thCooldownBasicFills)||0;})(),
    strict:pkgState.rotation?.strict===true,
    basicIds:Array.isArray(pkgState.rotation?.basicIds)?pkgState.rotation.basicIds:[],
    thIds:Array.isArray(pkgState.rotation?.thIds)?pkgState.rotation.thIds:[],
    basicBias:Number(pkgState.basicBiasEvery)||0,
    damageFirst:pkgState.damageFirst?.enabled===true,
    cooldownZero:pkgState.tuyetHoc?.cooldownZero===true||pkgState.applied?.tuyetHoc?.cooldownZero===true,
    rejectBackoff:Number(pkgState.tuyetHoc?.rejectBackoffMs??pkgState.applied?.tuyetHoc?.rejectBackoffMs)||0,
    healthy:pkgState.healthy===true
  }:null;
  const role=s(()=>W._C?._Ba?.instance?.getRole?.(Number(actor)));
  const pHp=s(()=>role?.property?.get?.('hp'));
  let hpPct=null;
  if(Array.isArray(pHp)&&Number(pHp[1])>0)hpPct=Math.max(0,Math.min(100,Math.round(Number(pHp[0])*100/Number(pHp[1]))));
  else if(rk&&Number.isFinite(Number(rk.hpPct)))hpPct=Math.max(0,Math.min(100,Math.round(Number(rk.hpPct))));
  const target=s(()=>role?.getComponent?.(W._d?._Yct?._Het)?.target);
  const tHp=target&&target.isValid!==false?s(()=>target.property?.get?.('hp')):null;
  const targetHpPct=Array.isArray(tHp)&&Number(tHp[1])>0&&Number(tHp[0])>0?Math.max(0,Math.min(100,Math.round(Number(tHp[0])*100/Number(tHp[1])))):null;
  const evHoldObj=s(()=>W.KVPV_EVENT_PRIORITY?.hold?.());
  const bmSt=s(()=>W.KVPV_BOT_MANAGER?.status?.())||null;
  const priority=bmSt?{tiers:bmSt.tiers||null,tierFiles:s(()=>W.KVPV_BOT_MANAGER?.tiers?.())||null,leases:bmSt.leases||{}}:null;
  const eventHold=evHoldObj&&typeof evHoldObj==='object'?String(evHoldObj.name||evHoldObj.label||evHoldObj.id||evHoldObj.reason||'active'):(evHoldObj?String(evHoldObj):'');
  const initErrObj=W.KVPV_INIT_ERRORS&&typeof W.KVPV_INIT_ERRORS==='object'?W.KVPV_INIT_ERRORS:null;
  const initErrors=initErrObj?Object.entries(initErrObj).slice(0,10).map(([k,v])=>k+': '+String(v).slice(0,80)):[];
  const range310=rk?{
    on:rk.enabled===true,
    distance:Number.isFinite(Number(rk.distance))?Math.round(Number(rk.distance)):null,
    goal:rk.goal!==null&&rk.goal!==undefined&&Number.isFinite(Number(rk.goal))?Math.round(Number(rk.goal)):null,
    standoff310:W.KVPV_FAR_STANDOFF?W.KVPV_FAR_STANDOFF.enabled!==false:true,
    canToggleStandoff:typeof W.KVPV_FAR_STANDOFF?.configure==='function',
    reason:String(rk.reason||''),
    moveDiag:rk.moveDiag?{waypoint:rk.moveDiag.waypoint||null,pos:rk.moveDiag.pos||null,movedSinceWaypoint:rk.moveDiag.movedSinceWaypoint??null,waypointDistance:rk.moveDiag.waypointDistance??null,moverRunning:rk.moveDiag.moverRunning??null,blockedApproaches:Number(rk.moveDiag.blockedApproaches)||0,stallStops:Number(rk.moveDiag.stallStops)||0}:null,
    centreTap:th?.centreTap?{active:th.centreTap.active===true,phase:String(th.centreTap.phase||'')}:null
  }:null;
  const askGapMs=Number.isFinite(Number(W.KVPV_ASK_GAP_MS))?Math.round(Number(W.KVPV_ASK_GAP_MS)):100;
  const dailyQs=s(()=>W.KVPV_DAILY?.quickState?.())||null;
  const dailyJob=dailyQs&&dailyQs.running===true&&dailyQs.job?String(dailyQs.job):'';
  const stgM=s(()=>W._Ba?._Co?._Mo?.ins);
  const tqStage=scope.kind==='THIEN_QUAN'&&stgM&&Number.isFinite(Number(stgM.curLv))?('Ải '+Number(stgM.curLv)+(Number.isFinite(Number(stgM.curWare))?' · Đợt '+Number(stgM.curWare):'')):'';
  const tqCtl=s(()=>W.KVPV_TQ_AUTO_CONTROL?.status?.())||null;
  const tqLoop=tqCtl?{
    stages:Number(tqCtl.loop?.stages)||0,exits:Number(tqCtl.loop?.exits)||0,
    enters:Number(tqCtl.loop?.enters)||0,inside:tqCtl.loop?.inside===true,
    latchClears:Number(tqCtl.autoLatch?.clears)||0,
    reason:String(tqCtl.reason||'')
  }:null;
  // KVPV_V1.build is an object {id,...}: String() on it gave "[object Obj",
  // which never equals the disk build, so every tab wore a false "bản cũ".
  const buildId=String(W.KVPV_V1?.build?.id||W.KVPV_V1?.buildId||(typeof W.KVPV_V1?.build==='string'?W.KVPV_V1.build:'')).slice(0,12);
  const rdSt=s(()=>W.KVPV_RED_DOT_MODULE?.status?.())||null;
  const redDotPending=Array.isArray(rdSt?.pending)
    ?rdSt.pending.map(row=>String(row?.id??row?.redId??'')).filter(Boolean).join(', ')
    :(rdSt?.pending?String(rdSt.pending.name||rdSt.pending.id||''):'');
  const fh=s(()=>W.KVPV_FREEZE_HEAL?.status?.())||null;
  const gov=s(()=>W.__KVPV_PERF_GOVERNOR)||null;
  const tmr=s(()=>W.KVPV_V1?.timers?.status?.())||null;
  const obs=s(()=>W.KVPV_SKILL_ASYNC_OBSERVER?.status?.());
  const schRaw=tmr&&typeof tmr==='object'&&tmr.scheduler&&typeof tmr.scheduler==='object'?tmr.scheduler:null;
  const schNum=v=>Number.isFinite(v)&&v>=0?Math.round(v*10)/10:null;
  const scheduler=schRaw?{
    enabled:schRaw.enabled===true?true:schRaw.enabled===false?false:null,
    tickP50Ms:schNum(schRaw.tickP50Ms ?? schRaw.tickMs?.p50),
    tickP95Ms:schNum(schRaw.tickP95Ms ?? schRaw.tickMs?.p95),
    deferred:schNum(schRaw.deferred ?? tmr.deferred),
    queueDepth:schNum(schRaw.queueDepth ?? tmr.queueDepth),
    coalescedSkips:schNum(schRaw.coalescedSkips ?? tmr.coalescedSkips),
    overBudget:schNum(schRaw.overBudget ?? tmr.overBudget),
    bands:Array.isArray(schRaw.bands)?schRaw.bands.slice(0,8):(schRaw.bands&&typeof schRaw.bands==='object'?Object.fromEntries(Object.entries(schRaw.bands).slice(0,8)):null)
  }:null;
  const driftRaw=gov?.probeDriftEmaMs??fh?.perf?.probeDriftEmaMs;
  const perf=fh||gov||tmr?{
    level:Number(gov?.level)||0,
    scanFloor:Number(gov?.scanFloorMs)||0,
    // null, not 0: no probe sample yet must not read as "drift 0 = healthy".
    probeDrift:Number.isFinite(driftRaw)?Math.round(driftRaw*10)/10:null,
    frameGap:Number(gov?.frameGapEmaMs)||0,
    frameCount:Number(fh?.perf?.frameCount)||0,
    classification:String(fh?.classification||''),
    intervals:Number(tmr?.intervals)||0,
    coalesced:Number(tmr?.coalescedSkips)||0,
    scheduler
  }:null;
  const freezeHeal=fh?{
    on:fh.enabled===true,
    state:String(fh.state||''),
    idleMs:Number.isFinite(Number(fh.idleMs))?Number(fh.idleMs):0,
    castHeals:Number(fh.castHeals)||0,
    mapHeals:Number(fh.mapHeals)||0,
    // Report the real native cast count next to the watchdog's own counter
    // so "no casts" is distinct from "watchdog cannot see casts".
    nativeCasts:Number(obs?.castVerification?.confirmed)||Number(obs?.castsByObserver)||0,
    healCasts:Number(fh.casts)||0,
    lastAction:fh.lastAction?{action:String(fh.lastAction.action||''),at:Number(fh.lastAction.at)||0}:null,
    lastError:String(fh.lastError||'')
  }:null;
  const sk=s(()=>W.KVPV_SKILL_HOTKEY?.status?.())||null;
  const skill=sk?{
    on:sk.enabled===true,
    keys:sk.keyEnabled===true,
    api:typeof W.KVPV_SKILL_HOTKEY?.press==='function',
    gap:Number(sk.gapMs)||0,
    sent:Number(sk.apiSent)||0,
    blocked:Number(sk.apiBlocked)||0,
    last:Number(sk.lastSkill)||0,
    reason:String(sk.reason||''),
    auto:sk.auto?{on:sk.auto.on===true,casts:Number(sk.auto.casts)||0,misses:Number(sk.auto.misses)||0,reason:String(sk.auto.reason||'')}:null
  }:null;
  const labels={
    KVPV_TQ_AUTO_CONTROL:'Thiên Quan',
    KVPV_SKILL_PACKAGE_PLAYER:'Skill package · Nhân vật',
    KVPV_RANGE_KEEP310:'Giữ vòng 305',
    KVPV_DAILY:'Daily (24/24)',
    KVPV_TQ_FOCUS:'Đêm chỉ TQ (22-05h)',
    KVPV_BEAST_ISLAND:'Thần Thú Đảo',
    KVPV_SUMMON_BOSS:'Boss Triệu Hồi',
    KVPV_RUNE_BOSS:'Boss Phù Văn',
    KVPV_LINHLUNG_TH:'Linh Lung Tháp',
    KVPV_RED_DOT_MODULE:'Chấm Đỏ',
    KVPV_QUEST_GOALS:'Mục tiêu NV',
    KVPV_PROGRESS_PLANNER:'Farm nguyên liệu',
    KVPV_COMBAT_ENGINE:'Combat Engine',
    KVPV_CAST_STALL_BOT:'Cast Stall Bot',
    KVPV_FREEZE_HEAL:'Sửa đơ cast / treo map',
    KVPV_EVENT_PRIORITY:'Ưu tiên sự kiện',
    KVPV_QUEST_PRIORITY:'Ưu tiên nhiệm vụ',
  };
  const pinned=Object.keys(labels);
  const allKeys=loaded?Object.keys(W).filter(k=>/^KVPV_[A-Z0-9_]+$/.test(k)&&k!=='KVPV_RECURSIVE_CAST'&&k!=='KVPV_TH300'&&W[k]&&typeof W[k]==='object'):[]; // removed senders 2026-12-16: never show stale rows from old tab
  const ordered=[...pinned.filter(k=>allKeys.includes(k)),...allKeys.filter(k=>!pinned.includes(k)).sort()];
  const modules=[];
  for(const k of ordered){
    if(k==='KVPV_TQ_FOCUS'){
      modules.push({
        id:'nightauto',
        k:labels[k],
        g:k,
        on:tqFocus.nightAuto===true,
        r:tqFocus.nightWindow===true?'đang trong giờ đêm':'ngoài giờ đêm',
        canToggle:typeof W.KVPV_TQ_FOCUS?.configure==='function',
        pinned:true
      });
      continue;
    }
    if(k==='KVPV_SKILL_HOTKEY'){
      // Pseudo-module: the manual cast API has no start/stop, but it does have a
      // configure(), so it gets one switch for the self-firing trigger.
      const au=sk&&sk.auto?sk.auto:null;
      modules.push({
        id:'skillauto',
        k:'Tự tung chiêu',
        g:k,
        on:au&&au.on===true,
        r:au?String(au.reason||'')+' · '+Number(au.casts||0)+' cast':(sk?'chưa có auto (tab chạy build cũ — cần F5)':'chưa nạp API'),
        canToggle:Boolean(au&&typeof W.KVPV_SKILL_HOTKEY?.configure==='function'),
        pinned:true
      });
      continue;
    }
    const api=W[k];
    const hasStart=typeof api.start==='function',hasStop=typeof api.stop==='function';
    const st=k==='KVPV_RANGE_KEEP310'&&rk?rk:(typeof api.status==='function'?s(()=>api.status(false)):(typeof api.quickState==='function'?s(()=>api.quickState()):null));
    if(!hasStart&&!hasStop&&!st)continue;
    let on=false;
    if(k==='KVPV_SKILL_PACKAGE_PLAYER')on=W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING===true||st?.running===true;
    else if(k==='KVPV_TQ_AUTO_CONTROL')on=st?.requested===true||st?.running===true||st?.enabled===true;
    // Daily handed to red-dot owner has no timer (running=false) but is ON,
    // same rule live/core uses; status() alone hid that.
    else if(k==='KVPV_DAILY')on=dailyQs?dailyQs.running===true||dailyQs.owner==='red-dot'||dailyQs.stoppedReason==='red-dot-only':st?.running===true;
    // Cast-stall specialist status has no enabled/running field at all:
    // presence of its status is the ON signal, absence already skipped above.
    else if(k==='KVPV_CAST_STALL_BOT')on=Boolean(st);
    else if(st&&typeof st==='object')on=st.running===true||st.enabled===true||st.active===true||st.on===true;
    const reason=k==='KVPV_SKILL_PACKAGE'&&pkgInfo
      ?(pkgInfo.basicIds.length&&pkgInfo.thIds.length
        ?('chủ cast · xoay '+pkgInfo.basicIds.length+' thường + '+pkgInfo.thIds.length+' TH · cadence '+pkgInfo.cadence+'/weave '+pkgInfo.weave+' · '+(pkgInfo.cooldownZero?'cooldown TH TẮT':'cooldown TH BẬT')+(pkgInfo.basicBias?' · bias '+pkgInfo.basicBias:' · round-robin')+(pkgInfo.strict?' · strict':''))
        :'chưa có rotation — tab đang build cũ, cần F5')
      :fmtReason(st);
    modules.push({id:k,k:labels[k]||k.replace(/^KVPV_/,''),g:k,on,r:reason,canToggle:hasStart&&hasStop,pinned:Boolean(labels[k])});
  }
  const activeCount=modules.reduce((n,m)=>n+(m.on?1:0),0);
  return {
    actor,
    name,
    loaded,
    isDead,
    hpPct,
    targetHpPct,
    eventHold,
    priority,
    initErrors,
    total:modules.length,
    activeCount,
    map:scope.kind?String(scope.kind)+(scope.current?' #'+scope.current:''):'? (scope_unknown)',
    ctx,
    nightTqOnly:tqFocus.nightWindow===true,
    range310,
    askGapMs,
    dailyJob,
    tqStage,
    tqLoop,
    buildId,
    redDotPending,
    freezeHeal,
    perf,
    scheduler,
    skill,
    skillPackage,
    pkgInfo,
    modules
  };
})()`;

function buildToggleExpr(actor, modId, enable) {
  const a = JSON.stringify(String(actor));
  const id = JSON.stringify(String(modId));
  const on = enable ? 'true' : 'false';
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};const id=${id},on=${on};if(id==='nightauto'){if(!W.KVPV_TQ_FOCUS?.configure)return {ok:false,error:'Thiếu KVPV_TQ_FOCUS'};W.KVPV_TQ_FOCUS.configure({nightAuto:on});return {ok:true};}if(id==='standoff310'){if(!W.KVPV_FAR_STANDOFF?.configure)return {ok:false,error:'Thiếu KVPV_FAR_STANDOFF'};W.KVPV_FAR_STANDOFF.configure({enabled:on});return {ok:true};}if(id==='skillauto'){if(!W.KVPV_SKILL_HOTKEY?.configure)return {ok:false,error:'Thiếu KVPV_SKILL_HOTKEY'};try{W.KVPV_SKILL_HOTKEY.configure({auto:on});const st=W.KVPV_SKILL_HOTKEY.status?.()||{};return {ok:true,reason:String(st.auto?.reason||'')};}catch(e){return {ok:false,error:String(e?.message||e)};}}if(!/^KVPV_[A-Z0-9_]+$/.test(id))return {ok:false,error:'Module không hợp lệ'};const api=W[id];if(!api)return {ok:false,error:'Không thấy '+id};const fn=on?api.start:api.stop;if(typeof fn!=='function')return {ok:false,error:'Thiếu hàm '+(on?'start':'stop')+' cho '+id};try{fn.call(api);const st=typeof api.status==='function'?api.status(false):null;const live=st&&(typeof st.enabled==='boolean'?st.enabled:typeof st.running==='boolean'?st.running:null);if(live!==null&&live!==on)return {ok:false,error:'Module chưa đổi trạng thái (live='+live+')'};return {ok:true,verified:live!==null};}catch(e){return {ok:false,error:String(e?.message||e)};}})()`;
}

function buildProfilePushExpr(actor, profile) {
  const a = JSON.stringify(String(actor));
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};if(typeof W.KVPV_DESKTOP_CONTROL?.receive!=='function')return {ok:false,error:'Chưa nạp KVPV_DESKTOP_CONTROL trong tab này'};try{W.KVPV_DESKTOP_CONTROL.receive([${JSON.stringify(profile)}]);}catch(e){return {ok:false,error:String(e?.message||e)};}const st=W.KVPV_DESKTOP_CONTROL.status?.()||{};return {ok:true,reason:String(st.reason||''),lastError:String(st.lastError||''),reloadRequired:st.reloadRequired===true,pending:(Array.isArray(st.pendingModules)?st.pendingModules:[]).slice(-4)};})()`;
}

function buildHealExpr(actor) {
  const a = JSON.stringify(String(actor));
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(!cur||cur==='undefined')return null;if(${a}!='*'&&cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};const api=W.KVPV_FREEZE_HEAL;if(!api||typeof api.trigger!=='function')return {ok:false,error:'Chưa nạp KVPV_FREEZE_HEAL trong tab này'};try{const r=api.trigger('dashboard')||{};return {ok:r.ok!==false,summary:String(r.summary||r.reason||'đã chạy'),idleMs:Number(r.idleMs)||0,actions:r.actions||[]};}catch(e){return {ok:false,error:String(e?.message||e)};}})()`;
}

function buildSkillExpr(actor, code) {
  const a = JSON.stringify(String(actor));
  const c = JSON.stringify(String(code));
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};const api=W.KVPV_SKILL_HOTKEY;if(!api||typeof api.press!=='function')return {ok:false,error:'Chưa nạp KVPV_SKILL_HOTKEY.press() trong tab này (cần F5)'};try{const r=api.press(${c},'dashboard')||{};return {ok:r.ok!==false,id:Number(r.id)||0,reason:String(r.reason||''),error:r.error?String(r.error):''};}catch(e){return {ok:false,error:String(e?.message||e)};}})()`;
}

function buildPresetExpr(actor, presetDef) {
  const a = JSON.stringify(String(actor));
  const stopList = JSON.stringify(presetDef.stop);
  const startList = JSON.stringify(presetDef.start);
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(!cur||cur==='undefined')return null;if(${a}!=='*'&&cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,actor:cur,error:'Chưa nạp KVPV_V1 trong tab này'};let changed=0;const errors=[];for(const id of ${stopList}){const api=W[id];if(typeof api?.stop==='function'){try{api.stop();changed++;}catch(e){errors.push(id+': '+String(e?.message||e));}}}for(const id of ${startList}){const api=W[id];if(typeof api?.start==='function'){try{api.start();changed++;}catch(e){errors.push(id+': '+String(e?.message||e));}}}return {ok:errors.length===0,actor:cur,changed,error:errors.join('; ')};})()`;
}

/**
 * Tắt mọi auto: stop() mọi KVPV_* có stop, nightAuto off, gồm RANGE_KEEP310.
 * KHÔNG dừng KVPV_DESKTOP_CONTROL / KVPV_BOT_MANAGER: đó là mặt phẳng điều khiển. Dừng
 * chúng thì hồ sơ không còn được áp nữa, nên "Tắt tất cả" thành không thể bật lại (và F5
 * sẽ nạp lại hồ sơ all-on ⇒ tưởng là tắt không ăn).
 */
function buildAllOffExpr(actor) {
  const a = JSON.stringify(String(actor));
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(!cur||cur==='undefined')return null;if(${a}!=='*'&&cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,actor:cur,error:'Chưa nạp KVPV_V1 trong tab này'};let changed=0;const errors=[];try{if(typeof W.KVPV_TQ_FOCUS?.configure==='function'){W.KVPV_TQ_FOCUS.configure({nightAuto:false});changed++;}}catch(e){errors.push('nightauto: '+String(e?.message||e));}for(const id of Object.keys(W)){if(!/^KVPV_[A-Z0-9_]+$/.test(id))continue;if(id==='KVPV_DESKTOP_CONTROL'||id==='KVPV_BOT_MANAGER'||id==='KVPV_SKILL_PACKAGE_PLAYER'||id==='KVPV_COMPANION_COMBAT'||id==='KVPV_RANGE_KEEP310')continue;const api=W[id];if(!api||typeof api!=='object'||typeof api.stop!=='function')continue;try{api.stop();changed++;}catch(e){errors.push(id+': '+String(e?.message||e));}}return {ok:errors.length===0,actor:cur,changed,error:errors.join('; ')};})()`;
}

function isLocalCdpWs(u) {
  // Never trust the ws URL from /json/list blindly: a local process squatting
  // the CDP port could otherwise redirect control expressions (and profile
  // payloads) to itself.
  try {
    const x = new URL(u);
    return x.protocol === 'ws:'
      && (x.hostname === '127.0.0.1' || x.hostname === 'localhost')
      && Number(x.port) === CDP_PORT
      && x.pathname.startsWith('/devtools/page/');
  } catch (_) { return false; }
}

function isCandidatePage(t) {
  if (!t || t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
  // Same game-URL definition the extension uses (play.choingay.vn/1046).
  // Evaluating in arbitrary pages would hand any open site's context to the
  // control expressions and leak actor state into the monitor.
  return gameURL(String(t.url || '')) && isLocalCdpWs(t.webSocketDebuggerUrl);
}

// CDP is Chromium-wide: Chrome and Edge both answer /json/version, but the
// Browser field differs ("Chrome/131..." vs "Edg/131..."). Name the actual
// browser on the UI instead of assuming Edge (Rivera switched to Chrome).
function parseBrowserVersion(v) {
  if (!v || typeof v !== 'object') return null;
  const browser = String(v.Browser || '');
  const ua = String(v['User-Agent'] || '');
  const m = browser.match(/^([A-Za-z]+)\/([\d.]+)/);
  const ver = m ? m[2] : '';
  if (/^Edg\//.test(browser) || /\bEdg\//.test(ua)) return { name: 'Edge', version: ver };
  if (/^Chrome\//.test(browser) || /\bChrome\//.test(ua)) return { name: 'Chrome', version: ver };
  if (/^Chromium\//.test(browser)) return { name: 'Chromium', version: ver };
  return browser ? { name: browser.split('/')[0], version: ver } : null;
}
function cdpErrorMessage(port, detail) {
  return `Không kết nối được CDP cổng ${port} (${detail}). Mở game bằng MO_CHROME_CHONG_THROTTLE.bat (Chrome) hoặc MO_EDGE_CHONG_THROTTLE.bat (Edge) — cả hai đều mở --remote-debugging-port=${port}; đóng hết cửa sổ của trình duyệt game đó trước khi chạy file tương ứng.`;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 2000 }, res => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('CDP timeout')); });
  });
}

function evalExprInTab(wsUrl, expression, timeoutMs = 2500) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => { if (!settled) { settled = true;
      for (const p of pending.values()) p.rej(new Error('cdp_closed'));
      pending.clear();
      try { ws.close(); } catch (_) {} resolve(val); } };
    const timer = setTimeout(() => done(null), timeoutMs);
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const contexts = [];
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', ev => {
      let msg; try { msg = JSON.parse(String(ev.data)); } catch (_) { return; }
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id); pending.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message || 'CDP error')); else p.res(msg.result);
      } else if (msg.method === 'Runtime.executionContextCreated' && msg.params?.context) {
        contexts.push(msg.params.context);
      }
    });
    ws.addEventListener('error', () => { clearTimeout(timer); done(null); });
    ws.addEventListener('open', async () => {
      try {
        await send('Runtime.enable');
        // Contexts can arrive late (tab loading / watchdog reload):
        // wait for at least one, up to 800ms, instead of fixed 120ms.
        for (let waited = 0; !contexts.length && waited < 800; waited += 50)
          await new Promise(r => setTimeout(r, 50));
        if (contexts.length) await new Promise(r => setTimeout(r, 60));
        for (const ctx of contexts) {
          // Default world only, like the extension: never evaluate inside
          // another extension's isolated world. (No origin filter here: the
          // actor lives in a cross-origin game iframe.)
          if (ctx.auxData && ctx.auxData.isDefault === false) continue;
          try {
            const out = await send('Runtime.evaluate', {
              contextId: ctx.id,
              expression,
              returnByValue: true
            });
            if (out?.result?.value) {
              clearTimeout(timer);
              done(out.result.value);
              return;
            }
          } catch (_) {}
        }
      } catch (_) {}
      clearTimeout(timer);
      done(null);
    });
  });
}

// Light probe: actor + loaded only. The heavy EVAL_EXPR reads status() of
// every module; on a slow/frozen tab it used to time out at 2.5s and the
// row vanished, so the monitor looked disconnected with no explanation
// (Abigail 2026-12-18). A light row proves the tab/extension connection
// and names the degradation instead of disappearing.
const heavyTimeoutAt = new Map();
const LIGHT_EXPR = `(()=>{const W=window;const a=W._Ba?._rJ?._O$?.ins;const actor=String(a?.actorId??'');if(!actor||actor==='undefined')return null;return {actor,name:String(a?.name??a?.roleName??''),loaded:!!W.KVPV_V1,buildId:String(W.KVPV_V1?.build?.id||W.KVPV_V1?.buildId||(typeof W.KVPV_V1?.build==='string'?W.KVPV_V1.build:'')).slice(0,12),isDead:a?.isDead===true,modules:[],degraded:'status_timeout'};})()`;

async function pollCharacters() {
  try {
    const [targets, version] = await Promise.all([
      fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`),
      fetchJson(`http://127.0.0.1:${CDP_PORT}/json/version`).catch(() => null),
    ]);
    const browser = parseBrowserVersion(version);
    const all = Array.isArray(targets) ? targets : [];
    const pages = all.filter(isCandidatePage).slice(0, 32);
    let profiles = [];
    try { profiles = readDesktopControls(__dirname); } catch (_) { profiles = []; }
    const results = await Promise.all(pages.map(async p => {
      // A tab whose heavy sweep just timed out still has that expression
      // queued in its renderer; sending another heavy sweep next poll
      // stacks the queue. Light-probe only for 45s after a heavy timeout.
      const heavyCooling = Date.now() - (heavyTimeoutAt.get(p.webSocketDebuggerUrl) || 0) < 45000;
      let info = heavyCooling ? null : await evalExprInTab(p.webSocketDebuggerUrl, EVAL_EXPR, 6000);
      if (!info && !heavyCooling) heavyTimeoutAt.set(p.webSocketDebuggerUrl, Date.now());
      if (info) heavyTimeoutAt.delete(p.webSocketDebuggerUrl);
      if (!info) info = await evalExprInTab(p.webSocketDebuggerUrl, LIGHT_EXPR, 2500);
      if (info) applyProfileState(info, profiles);
      return info ? { title: p.title || '', ...info } : null; // no tab url: it carries gg_id
    }));
    const seenActors = new Set();
    const rows = results.filter(r => r && !seenActors.has(String(r.actor)) && seenActors.add(String(r.actor)));
    return { ok: true, cdpPort: CDP_PORT, browser, latestBuildId: readLatestBuildId(), at: Date.now(), rows,
      diag: { targets: all.length, gamePages: pages.length, actors: rows.length, browser: browser ? browser.name : null } };
  } catch (e) {
    return { ok: false, cdpPort: CDP_PORT, browser: null, latestBuildId: readLatestBuildId(), at: Date.now(),
      error: cdpErrorMessage(CDP_PORT, e.message), rows: [] };
  }
}

// A profile-owned module is togglable even when it publishes no start(): the
// desktop control installs it from the profile. Its switch position must come
// from the profile too — reading only the runtime flag made the pill sit on TẮT
// while the profile said BẬT, so clicking "BẬT" rewrote the same value and the
// button looked dead.
// Seven no-touch systems (Abigail, 2026-12-15) live behind the appearance
// module + red-dot catalog; the monitor marks that row KHÓA so a lit red dot
// there never reads as "automation stuck".
const NO_TOUCH_FILE = '28-appearance-auto.js';
// Pinned rows whose global no profile file owns (Skill Package, Daily's ambiguous
// alias, Phù Văn, cast-stall, skill package/hotkey, night focus): they are
// main controls Abigail actually reads, so they get the tier of the module
// that owns the behaviour instead of falling into the internal-API pile.
const PINNED_TIER = Object.freeze({
  KVPV_SKILL_PACKAGE_PLAYER: 1, KVPV_DAILY: 1, KVPV_TQ_FOCUS: 1,
  KVPV_CAST_STALL_BOT: 1, KVPV_SKILL_HOTKEY: 1, KVPV_SKILL_PACKAGE: 1,
});
const NO_TOUCH_LABEL = 'Thần Binh · Thời Trang · Linh Dực · Linh Tí · Phi Phong · bồi dưỡng Linh Thú · bồi dưỡng Ngự Thú';

const ALWAYS_ON_FILES = new Set(['08-range-evidence.js', '50-companion-combat.js']);
const ALWAYS_ON_APIS = new Set(['KVPV_SKILL_PACKAGE_PLAYER', 'KVPV_SKILL_PACKAGE', 'KVPV_COMPANION_COMBAT']);
function applyProfileState(row, profiles) {
  // Module 92 was removed (Abigail, 2026-12-16): an old tab may still expose
  // its global, but the monitor must not resurrect the stale row.
  row.modules = (row.modules || []).filter(m => m.g !== 'KVPV_RECURSIVE_CAST' && m.g !== 'KVPV_TH300');
  const profile = profiles.find(item => item.actor === String(row.actor));
  const tierOfFile = new Map();
  const tierFiles = row.priority?.tierFiles;
  if (tierFiles && typeof tierFiles === 'object') {
    for (const tier of [1, 2, 3]) {
      for (const file of Array.isArray(tierFiles[tier]) ? tierFiles[tier] : []) tierOfFile.set(file, tier);
    }
  }
  for (const m of row.modules || []) {
    if (!m.tier && PINNED_TIER[m.g]) { m.tier = PINNED_TIER[m.g]; m.pinned = true; }
    const tierFile = TIER_FILE.get(m.g);
    if (tierFile) {
      m.tier = tierOfFile.get(tierFile) || m.tier || null; // pinned tier survives partial tierFiles
      m.noTouch = tierFile === NO_TOUCH_FILE;
    }
    const file = API_FILE.get(m.g) || TIER_FILE.get(m.g);
    if (ALWAYS_ON_APIS.has(m.g) || ALWAYS_ON_FILES.has(file)) {
      // Skill package cast owner (08 character + 50 companion): always on,
      // stale profile/manual-off never applies, no toggle to fight it.
      m.alwaysOn = true; m.on = true; m.manualOff = false; m.canToggle = false;
      if (!m.tier) m.tier = 1;
    }
    if (!API_FILE.get(m.g)) continue;
    m.file = file;
    if (m.alwaysOn) continue; // profile never overrides skill-package owner
    if (!profile) continue;
    m.canToggle = true;
    m.manualOff = profile.modules?.[file] === false;
    // Same default as the dashboard and the native host: a module with no saved
    // value is ON. Reading `=== true` here made every module that was never
    // written (93 until now) look OFF while the profile actually ran it.
    const on = profile.modules?.[file] !== false;
    if (m.on !== on) m.r = (on ? 'hồ sơ BẬT, chưa chạy' : 'hồ sơ TẮT') + (m.r ? ' · ' + m.r : '');
    m.on = on;
  }
  // Internal helper APIs (policies, pacing, engine aliases, ...) have no
  // profile file and no tier: ~126 globals Abigail never toggles. Mark them
  // so the UI folds them away instead of dumping an unranked table.
  // On an old-build tab (no priority payload) nothing is marked: every row
  // stays visible under the F5 warning, exactly as before tiers existed.
  const hasPriority = Boolean(row.priority);
  for (const m of row.modules || []) m.internal = hasPriority && !m.tier && !m.pinned;
  row.scheduler = normalizeScheduler(row.scheduler ?? row.perf?.scheduler);
  row.schedulerPill = schedulerPill(row);
  row.noTouchLabel = NO_TOUCH_LABEL;
  const shown = (row.modules || []).filter(m => !m.internal);
  row.total = shown.length;
  row.activeCount = shown.reduce((n, m) => n + (m.on ? 1 : 0), 0);
}

async function runInActorTab(actor, expr) {
  try {
    const targets = await fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pages = (Array.isArray(targets) ? targets : []).filter(isCandidatePage).slice(0, 32);
    for (const p of pages) {
      const res = await evalExprInTab(p.webSocketDebuggerUrl, expr);
      if (res) return res;
    }
    return { ok: false, error: 'Không tìm thấy tab của nhân vật ' + actor };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// Live View (chỉ xem): screenshot + console stream of one game tab over
// the same CDP port. Candidate pages only (same game-URL + loopback-ws
// checks as every control path); tab URLs never leave this process
// because they carry gg_id. Session lives in live/live-view.cjs and
// self-closes when the panel stops polling.
async function listLiveTabs() {
  let targets;
  try {
    targets = await fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
  } catch (e) {
    throw new Error(cdpErrorMessage(CDP_PORT, e.message));
  }
  return (Array.isArray(targets) ? targets : [])
    .filter(isCandidatePage).slice(0, 32)
    .map(p => ({ id: String(p.id || ''), title: p.title || '', wsUrl: p.webSocketDebuggerUrl }))
    .filter(t => t.id);
}
const liveView = createLiveView({ listTabs: listLiveTabs });
// One-click debug package for Muse: sharper screenshot + last 500 console
// lines + module trace + incidents + build/commit/scheduler, one JSON file
// (screenshot base64 inside). Every part is redacted before assembly; the
// screenshot is attached after redaction so base64 is never truncated.
function buildDebugPackage(status, snapshot, opts = {}) {
  const at = Number.isFinite(opts.at) ? opts.at : Date.now();
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const actor = opts.actor === undefined || opts.actor === null || opts.actor === '' ? '*' : String(opts.actor);
  let trace = buildTraceResponse(status, actor, opts.override);
  let traceNote = '';
  if (!trace.ok) {
    traceNote = 'Không có trace riêng cho nhân vật đã chọn (' + (trace.error || 'không rõ') + '), dùng trace toàn cục.';
    trace = buildTraceResponse(status, '*', opts.override);
  }
  const incidents = redactTrace(safeV2('buildIncidents', [status, { overBudgetPrev: overBudgetBaseline(status, at) }], opts.override) || [], opts.override);
  const entries = (Array.isArray(snap.entries) ? snap.entries : []).slice(-500)
    .map(e => ({ at: e.at ?? null, level: e.level || 'log', source: e.source || 'console', ...(e.noise ? { noise: true } : {}), text: redactLogText(e.text) }));
  const rows = Array.isArray(status?.rows) ? status.rows : [];
  const scheduler = {};
  for (const row of rows) {
    const sch = normalizeSchedulerFull(row?.scheduler ?? row?.perf?.scheduler);
    if (sch) scheduler[String(row?.actor || 'unknown')] = sch;
  }
  const build = {
    latestBuildId: status?.latestBuildId || null,
    diskBuild: status?.ops?.diskBuild || null,
    commit: status?.ops?.commit || null,
  };
  const summary = debugSummaryText({
    at, tabTitle: snap.tabTitle || '', build: build.diskBuild || build.latestBuildId,
    commit: build.commit, incidents, entries,
  });
  const stamp = new Date(at).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const filename = 'kvpv-debug-' + stamp + '.json';
  const pkg = {
    kind: 'kvpv-debug-package',
    version: 1,
    generatedAt: new Date(at).toISOString(),
    actorScope: actor,
    tab: { title: snap.tabTitle || '', connected: snap.connected === true, error: snap.error || '' },
    screenshot: snap.frame ? {
      format: 'jpeg',
      quality: snap.frame.quality || null,
      jpegQuality: snap.frame.jpegQuality || null,
      at: snap.frame.at,
      ageMs: snap.frameAgeMs ?? null,
      bytes: snap.frame.bytes ?? null,
      dataBase64: snap.frame.data,
    } : null,
    console: {
      total: entries.length,
      noise: entries.filter(e => e.noise).length,
      entries,
    },
    incidents,
    trace: trace.ok ? trace.bundle : null,
    ...(traceNote ? { traceNote } : {}),
    scheduler: redactTrace(scheduler, opts.override),
    build,
    summary,
  };
  return { ok: true, filename, summary, package: pkg };
}

async function handleLiveView(body, status) {
  const action = String(body && body.action || '');
  if (action === 'tabs') return liveView.tabs();
  if (action === 'start') {
    const tabId = String(body.tabId || '');
    if (tabId && !/^[A-Za-z0-9_-]{1,128}$/.test(tabId)) return { ok: false, invalid: true, error: 'Mã tab không hợp lệ' };
    return liveView.start(tabId);
  }
  if (action === 'frame') {
    return liveView.captureFrame({
      intervalMs: normalizeLiveIntervalMs(body.intervalMs),
      paused: body.paused === true,
      hidden: body.hidden === true,
      quality: normalizeLiveQuality(body.quality),
    });
  }
  if (action === 'debug' || action === 'summary') {
    const actor = body.actor === undefined || body.actor === null || body.actor === '' ? '*' : String(body.actor);
    if (actor !== '*' && !ACTOR_RE.test(actor)) return { ok: false, invalid: true, error: 'Mã nhân vật không hợp lệ' };
    // Debug package gets a fresh sharper frame; summary is text-only and
    // never triggers a capture.
    if (action === 'debug') await liveView.captureDebugFrame();
    const snapshot = liveView.debugSnapshot();
    const out = buildDebugPackage(status || { rows: [] }, snapshot, { actor });
    return action === 'summary' ? { ok: true, summary: out.summary } : out;
  }
  if (action === 'console') {
    const since = Number(body.since);
    return liveView.consoleSince(Number.isFinite(since) && since >= 0 ? Math.floor(since) : 0);
  }
  if (action === 'stop') return liveView.stop();
  return { ok: false, invalid: true, error: 'Hành động Live View không hợp lệ (chỉ tabs/start/frame/console/debug/summary/stop)' };
}

async function toggleModule(actor, modId, enable) {
  if (modId !== 'nightauto' && modId !== 'standoff310' && modId !== 'skillauto' && !/^KVPV_[A-Z0-9_]+$/.test(String(modId))) {
    return { ok: false, error: 'Module không hợp lệ' };
  }
  // Profile-owned modules: persist first (that is the single source of truth for
  // the desktop host and the extension dashboard), then hand the new profile to
  // the live tab so it applies now instead of on the next host poll.
  const file = API_FILE.get(modId);
  if (file) {
    try {
      applyModuleToggle(__dirname, actor, file, enable);
      const profile = readDesktopControls(__dirname).find(item => item.actor === String(actor));
      if (profile) {
        const pushed = await runInActorTab(actor, buildProfilePushExpr(actor, profile));
        if (pushed && pushed.ok === true) {
          return {
            ok: true, via: 'profile', file, module: modId,
            reason: pushed.reason, reloadRequired: pushed.reloadRequired === true,
            pending: pushed.pending || []
          };
        }
        if (pushed && pushed.error) {
          // Saved to the profile, but the tab could not take it. Report honestly
          // instead of claiming the module switched.
          return { ok: false, via: 'profile', file, module: modId, error: 'Đã lưu hồ sơ nhưng tab chưa nhận: ' + pushed.error };
        }
        // Tab not reachable right now: the profile is already saved, so the
        // native host hands it over on its next poll. Never fall back to a
        // direct start()/stop() here — that would fight the saved profile.
        return { ok: true, via: 'profile', file, module: modId, reason: 'profile_saved_wait_host' };
      }
    } catch (e) {
      // No profile for this actor (or a rejected write): fall back to the direct
      // API path below so the button still does something visible.
    }
  }
  return runInActorTab(actor, buildToggleExpr(actor, modId, enable));
}

// rp63 Rã Phù Văn: manual-only by Rivera's decision (consumes items; the
// god-rune guard lives in the handler). The id is hard-coded here — the
// client never picks a red-dot id, so this route cannot become a generic
// runManual(anything) backdoor.
const RED_DOT_MANUAL_ID = 63;
function buildRedDotManualExpr(actor) {
  const a = JSON.stringify(String(actor));
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,id:${RED_DOT_MANUAL_ID},reason:'not_loaded',error:'Chưa nạp KVPV_V1 trong tab này'};const api=W.KVPV_RED_DOT_MODULE;if(!api||typeof api.runManual!=='function')return {ok:false,id:${RED_DOT_MANUAL_ID},reason:'run_manual_missing',error:'Tab chạy build cũ, thiếu runManual — F5 tab game'};try{const r=api.runManual(${RED_DOT_MANUAL_ID})||{};return {ok:r.ok===true,id:${RED_DOT_MANUAL_ID},reason:String(r.reason||'')};}catch(e){return {ok:false,id:${RED_DOT_MANUAL_ID},reason:'exception',error:String(e?.message||e)};}})()`;
}

async function redDotManual(actor) {
  if (!/^[1-9]\d{4,24}$/.test(String(actor))) return { ok: false, id: RED_DOT_MANUAL_ID, error: 'Mã nhân vật không hợp lệ' };
  return runInActorTab(actor, buildRedDotManualExpr(actor));
}

// ---- Dashboard v2 tầng 1+2 (Cụm B UI trên contract của Cụm A) ----
// Every panel is computed server-side from the same status payload the cards
// use; a missing/throwing v2 function yields null and the UI prints
// "chưa có" for that panel only. Nothing here touches gameplay gates:
// rp63 stays manual-only, the spend watchdog is read-only (no safe toggle
// API exists in the tab, so no button is offered), alerts never send.
const ACTOR_RE = /^[1-9]\d{4,24}$/;
// overBudget is cumulative since tab load; track per-actor increases so the
// incident center only warns about recent over-budget ticks (5min window),
// not a total that grows forever. Returns the baseline map buildIncidents
// compares against; first sight / counter reset is its own baseline.
const overBudgetTrack = new Map();
function overBudgetBaseline(status, now = Date.now()) {
  const prev = {};
  const rows = Array.isArray(status?.rows) ? status.rows : [];
  for (const row of rows) {
    const actor = String(row?.actor || '');
    const sch = row?.scheduler ?? row?.perf?.scheduler;
    const over = Number.isFinite(sch?.overBudget) ? sch.overBudget : null;
    if (!actor || over === null) continue;
    const tr = overBudgetTrack.get(actor);
    if (!tr || over < tr.count) {
      overBudgetTrack.set(actor, { count: over, delta: 0, at: 0 });
      prev[actor] = over;
    } else if (over > tr.count) {
      tr.delta = over - tr.count; tr.count = over; tr.at = now;
      prev[actor] = over - tr.delta;
    } else {
      prev[actor] = (tr.delta > 0 && now - tr.at < 300000) ? tr.count - tr.delta : tr.count;
    }
  }
  return prev;
}
function buildV2Panels(status, alertConfig, override) {
  const mod = override !== undefined ? override : dashboardV2;
  const cfg = alertConfig && typeof alertConfig === 'object' ? alertConfig : { channel: 'none' };
  const at = Number.isFinite(status?.at) ? status.at : Date.now();
  const dailyText = safeV2('dailyReportText', [status], override);
  const incidentOpts = { overBudgetPrev: overBudgetBaseline(status, at) };
  const available = Boolean(mod) && ['buildIncidents', 'healthSample', 'redDotCenter', 'knbLedger', 'alertCenter']
    .some(name => typeof mod[name] === 'function');
  return {
    available,
    error: available ? '' : (override !== undefined ? 'chưa có live/dashboard-v2.cjs (Cụm A chưa nạp)' : dashboardV2Error),
    incidents: safeV2('buildIncidents', [status, incidentOpts], override),
    healthSample: safeV2('healthSample', [status, at], override),
    topExpensive: safeV2('topExpensive', [status, 5], override),
    redDot: safeV2('redDotCenter', [status], override),
    knb: safeV2('knbLedger', [status], override),
    alerts: safeV2('alertCenter', [status, cfg, incidentOpts], override),
    timeline: safeV2('timeline', [status], override),
    dailyReport: safeV2('dailyReport', [status, incidentOpts], override),
    dailyReportText: typeof dailyText === 'string' ? dailyText.slice(0, 4000) : null
  };
}

const SCHEDULER_PRESETS = Object.freeze(['smooth', 'balanced', 'fast']);
// Fallback presets mirror runtime-v1 timers.configure() clamps; Cụm A's
// schedulerPreset(name) wins when present, output is whitelisted either way
// so a preset can never smuggle arbitrary configure() keys into the tab.
const SCHEDULER_PRESET_FALLBACK = Object.freeze({
  smooth: Object.freeze({ scheduler: true, budgetMs: 4, windowMs: 8, pumpDelayMs: 4, maxDeferMs: null }),
  balanced: Object.freeze({ scheduler: true, budgetMs: 6, windowMs: 12, pumpDelayMs: 4, maxDeferMs: 400 }),
  fast: Object.freeze({ scheduler: true, budgetMs: 8, windowMs: 16, pumpDelayMs: 2, maxDeferMs: 250 })
});
function normalizeSchedulerConfig(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  const enabled = raw.scheduler !== undefined ? raw.scheduler : raw.enabled;
  if (enabled !== undefined) out.scheduler = enabled === true;
  const clamp = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined;
  const budgetMs = clamp(raw.budgetMs, 1, 16);
  if (budgetMs !== undefined) out.budgetMs = budgetMs;
  const windowMs = clamp(raw.windowMs, 4, 33);
  if (windowMs !== undefined) out.windowMs = windowMs;
  const pumpDelayMs = clamp(raw.pumpDelayMs, 0, 50);
  if (pumpDelayMs !== undefined) out.pumpDelayMs = pumpDelayMs;
  if (raw.maxDeferMs === null) out.maxDeferMs = null;
  else {
    const maxDeferMs = clamp(raw.maxDeferMs, 25, 5000);
    if (maxDeferMs !== undefined) out.maxDeferMs = maxDeferMs;
  }
  return Object.keys(out).length ? out : null;
}
function resolveSchedulerConfig(action, preset, override) {
  if (action === 'on') return { config: { scheduler: true } };
  if (action === 'off') return { config: { scheduler: false } };
  if (action !== 'preset') return { error: 'Hành động lập lịch không hợp lệ (chỉ on/off/preset)' };
  if (!SCHEDULER_PRESETS.includes(String(preset))) {
    return { error: 'Preset lập lịch không hợp lệ (chỉ smooth/balanced/fast)' };
  }
  const fromV2 = safeV2('schedulerPreset', [String(preset)], override);
  const config = normalizeSchedulerConfig(fromV2) || { ...SCHEDULER_PRESET_FALLBACK[preset] };
  if (config.scheduler === undefined) config.scheduler = true;
  return { config };
}
function buildSchedulerExpr(actor, config) {
  const a = JSON.stringify(String(actor));
  const cfg = JSON.stringify(config);
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};const timers=W.KVPV_V1.timers;if(!timers||typeof timers.configure!=='function')return {ok:false,error:'Tab build cũ, thiếu timers.configure — F5 tab game'};try{const applied=timers.configure(${cfg});const st=typeof timers.status==='function'?timers.status():null;return {ok:true,actor:cur,config:${cfg},scheduler:(st&&st.scheduler)||applied||null};}catch(e){return {ok:false,error:String(e?.message||e)};}})()`;
}
function normalizeSchedulerFull(raw) {
  const base = normalizeScheduler(raw);
  if (!base) return null;
  const num = v => Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null;
  return {
    ...base,
    budgetMs: num(raw.budgetMs),
    effectiveBudgetMs: num(raw.effectiveBudgetMs),
    windowMs: num(raw.windowMs),
    pumpDelayMs: num(raw.pumpDelayMs),
    maxDeferMs: raw.maxDeferMs === null ? null : num(raw.maxDeferMs),
    queueDepth: num(raw.queueDepth),
    agedRuns: num(raw.agedRuns),
    stretchedSkips: num(raw.stretchedSkips),
    admitted: num(raw.admitted),
    probeDriftEmaMs: num(raw.probeDriftEmaMs)
  };
}
async function controlScheduler(actor, action, preset, override) {
  if (!ACTOR_RE.test(String(actor))) return { ok: false, invalid: true, error: 'Mã nhân vật không hợp lệ' };
  const resolved = resolveSchedulerConfig(String(action), preset, override);
  if (resolved.error) return { ok: false, invalid: true, error: resolved.error };
  const out = await runInActorTab(actor, buildSchedulerExpr(actor, resolved.config));
  if (!out || out.ok !== true) return out || { ok: false, error: 'Không gọi được tab nhân vật' };
  // Report the scheduler state read back from the tab, not the request.
  return {
    ok: true,
    actor: String(out.actor || actor),
    action: String(action),
    preset: action === 'preset' ? String(preset) : null,
    config: resolved.config,
    scheduler: normalizeSchedulerFull(out.scheduler)
  };
}

function buildTraceResponse(status, actor, override) {
  const who = actor === undefined || actor === null || actor === '' ? '*' : String(actor);
  if (who !== '*' && !ACTOR_RE.test(who)) {
    return { ok: false, invalid: true, error: 'Mã nhân vật không hợp lệ' };
  }
  const rows = Array.isArray(status?.rows) ? status.rows : [];
  const scopedRows = who === '*' ? rows : rows.filter(row => String(row?.actor) === who);
  if (who !== '*' && !scopedRows.length) {
    return { ok: false, notFound: true, error: 'Không tìm thấy nhân vật ' + who + ' trong snapshot hiện tại' };
  }
  const at = Number.isFinite(status?.at) ? status.at : Date.now();
  const scoped = { ...status, rows: scopedRows };
  const fromV2 = safeV2('buildTraceBundle', [scoped, { actor: who, at }], override);
  const bundle = fromV2 && typeof fromV2 === 'object' ? fromV2 : {
    kind: 'kvpv-trace',
    version: 1,
    at,
    actor: who,
    ok: status?.ok === true,
    latestBuildId: status?.latestBuildId || '',
    diag: status?.diag || null,
    ops: status?.ops || null,
    rows: scopedRows
  };
  return {
    ok: true,
    actor: who,
    filename: 'kvpv-trace-' + (who === '*' ? 'all' : who) + '-' + at + '.json',
    bundle: redactTrace(bundle, override)
  };
}

const ALERT_CHANNELS = Object.freeze(['none', 'windows', 'telegram']);
function evaluateAlerts(status, config, override) {
  const cfg = config && typeof config === 'object' ? config : {};
  // Channel choice only: a token/chat id must never be typed into this
  // dashboard, so any extra key is rejected instead of stored or forwarded.
  const extra = Object.keys(cfg).filter(key => key !== 'channel');
  if (extra.length) {
    return { ok: false, invalid: true, error: 'Chỉ nhận kênh cảnh báo, không nhận token/khóa (' + extra.join(', ') + ')' };
  }
  const channel = String(cfg.channel || 'none');
  if (!ALERT_CHANNELS.includes(channel)) {
    return { ok: false, invalid: true, error: 'Kênh cảnh báo không hợp lệ (chỉ none/windows/telegram)' };
  }
  const clean = { channel };
  const validation = safeV2('validateAlertConfig', [clean], override);
  const validationOk = validation === null ? null
    : validation === true ? true
      : typeof validation === 'object' ? validation.ok !== false && !(Array.isArray(validation.errors) && validation.errors.length)
        : Boolean(validation);
  if (validationOk === false) {
    const errs = Array.isArray(validation?.errors) ? validation.errors.map(String).slice(0, 5) : [];
    return { ok: false, invalid: true, error: 'Cấu hình cảnh báo chưa hợp lệ' + (errs.length ? ': ' + errs.join('; ') : ''), validation };
  }
  const center = safeV2('alertCenter', [status, clean], override);
  return {
    ok: true,
    config: clean,
    validation,
    alerts: center,
    configured: channel !== 'none' && Boolean(center && center.configured === true),
    sent: false,
    note: 'Chưa cấu hình gửi thật — lựa chọn kênh chỉ lưu trên trình duyệt này, không gửi cảnh báo, không nhập token.'
  };
}

async function healActor(actor) {
  if (!/^[1-9]\d{4,24}$/.test(String(actor))) return { ok: false, error: 'Mã nhân vật không hợp lệ' };
  return runInActorTab(actor, buildHealExpr(actor));
}

// Manual skill cast from the dashboard. Goes through KVPV_SKILL_HOTKEY.press()
// in the actor's own tab, so every gate (actor/halt, dead/UI, ENTRY_POLICY.manual,
// EVENT_PRIORITY, gap, Tuyet Hoc cooldown, native target/range, manual lane,
// sweep commit) runs exactly as it does for a direct API call. No key event is
// synthesised and nothing is sent to the server from here.
async function pressActorSkill(actor, code) {
  if (!/^[1-9]\d{4,24}$/.test(String(actor))) return { ok: false, error: 'Mã nhân vật không hợp lệ' };
  if (!/^(Digit[1-5]|KeyQ)$/.test(String(code))) return { ok: false, error: 'Mã chiêu không hợp lệ' };
  return runInActorTab(actor, buildSkillExpr(actor, code));
}

// A preset must rewrite the saved profile, not just stop the page. Stopping only
// in the tab left the profile "all on", so the next receive()/tick() (F5, edit,
// new build) restarted every module and the dashboard read BẬT again — exactly
// the "bấm Tắt tất cả mà vẫn bật" report.
function savePresetToProfile(actor, key, def) {
  const profile = readDesktopControls(__dirname).find(item => item.actor === String(actor));
  if (!profile) throw Error('Không có hồ sơ cho nhân vật này');
  const patch = {};
  if (key === 'all_off' || key === 'all_on') {
    // Every selectable module, including the ones the file never stored (93),
    // whose effective default is ON.
    for (const file of Object.keys(moduleSchema)) patch[file] = key === 'all_on';
  } else {
    for (const api of def.stop) { const file = API_FILE.get(api); if (file) patch[file] = false; }
    for (const api of def.start) { const file = API_FILE.get(api); if (file) patch[file] = true; }
  }
  let changed = 0;
  for (const [file, on] of Object.entries(patch)) {
    if ((profile.modules?.[file] !== false) !== on) changed++;
  }
  if (changed) writeModuleControls(__dirname, actor, patch, undefined, undefined, undefined, key === 'all_off' || key === 'all_on' ? 'ALL' : undefined);
  return { changed, profile: changed ? readDesktopControls(__dirname).find(item => item.actor === String(actor)) : profile };
}

async function applyPreset(actor, preset) {
  const key = String(preset);
  const def = PRESET_DEFS[key];
  if (!def) return { ok: false, error: 'Preset không hợp lệ' };
  const ids = String(actor) === '*'
    ? readDesktopControls(__dirname).map(item => item.actor)
    : [String(actor)];
  if (!ids.length) return { ok: false, error: 'Không có hồ sơ nhân vật nào' };
  // APIs no profile file owns (Skill Package, Phù Văn TH, Chấm Đỏ…) still need the direct
  // path; everything else is switched through the profile.
  const direct = {
    stop: def.stop.filter(api => !API_FILE.has(api)),
    start: def.start.filter(api => !API_FILE.has(api))
  };
  const errors = [];
  let changed = 0, actors = 0, reloadRequired = false;
  // "Tất cả" also writes the profiles of accounts whose tab is not open — the
  // saved profile is what matters for them, so a missing tab is not an error.
  const quiet = String(actor) === '*';
  const note = (id, err) => {
    const text = String(err || '');
    if (!text) return;
    if (quiet && /Không tìm thấy tab/.test(text)) return;
    errors.push(id + ': ' + text);
  };
  for (const id of ids) {
    let saved = null;
    try { saved = savePresetToProfile(id, key, def); }
    catch (e) { errors.push(id + ': ' + e.message); }
    if (saved) {
      actors++;
      changed += saved.changed;
      if (saved.profile) {
        const pushed = await runInActorTab(id, buildProfilePushExpr(id, saved.profile));
        if (pushed && pushed.error) note(id, 'tab chưa nhận — ' + pushed.error);
        if (pushed && pushed.reloadRequired === true) reloadRequired = true;
      }
    }
    if (key === 'all_off') {
      const out = await runInActorTab(id, buildAllOffExpr(id));
      if (out && out.error) note(id, out.error);
    } else if (direct.stop.length || direct.start.length) {
      const out = await runInActorTab(id, buildPresetExpr(id, direct));
      if (out && out.error) note(id, out.error);
    }
  }
  return { ok: errors.length === 0, actors, changed, reloadRequired, error: errors.join('; ') };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 4096) req.destroy(new Error('Body too large')); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KVPV Module Monitor (Local)</title>
<style>
:root{--bg:#0b1120;--panel:#111a2e;--panel2:#17223a;--line:#24324d;--fg:#e2e8f0;--mut:#94a3b8;--acc:#3b82f6;--on-bg:#0d3b26;--on-fg:#6ee7b7;--off-bg:#3b1620;--off-fg:#fda4af;--warn-bg:#3b2b0c;--warn-fg:#fcd34d}
*{box-sizing:border-box}
body{margin:0;padding:14px 16px 28px;font:13px/1.4 system-ui,"Segoe UI",sans-serif;background:var(--bg);color:var(--fg)}
.top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:10px}
h1{margin:0;font-size:18px;letter-spacing:-.01em}
.sub{color:var(--mut);font-size:12px}
.bar{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.bar input{background:var(--bg);border:1px solid var(--line);color:#f8fafc;padding:6px 10px;border-radius:7px;min-width:210px;flex:1;font:inherit}
.bar input:focus{outline:none;border-color:var(--acc)}
.bar select{background:var(--panel2);border:1px solid var(--line);color:#cbd5e1;padding:5px 8px;border-radius:7px;font:12px/1.3 inherit;cursor:pointer}
.btn{background:var(--panel2);border:1px solid var(--line);color:#cbd5e1;padding:5px 10px;border-radius:7px;cursor:pointer;font:12px/1.3 inherit;white-space:nowrap}
.btn:hover:not(:disabled){border-color:var(--acc);color:#fff}
.btn:disabled{opacity:.5;cursor:wait}
.btn.active{background:#2563eb;border-color:#3b82f6;color:#fff}
.btn.paused{background:var(--warn-bg);border-color:#92400e;color:var(--warn-fg)}
.btn.tq{border-color:#1d4ed8;color:#93c5fd}
.btn.act{border-color:#15803d;color:#86efac}
.btn.off{border-color:#991b1b;color:#fda4af;background:var(--off-bg)}
.sep{width:1px;height:20px;background:var(--line);margin:0 2px}
.all-act{display:none;gap:6px;align-items:center}
.all-act.show{display:flex}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(470px,1fr));gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:11px 12px;display:flex;flex-direction:column;gap:8px}
.card-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.who{display:flex;align-items:baseline;gap:6px;min-width:0}
.who strong{font-size:14px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.who .aid{font-size:11.5px;color:var(--mut);font-family:ui-monospace,Consolas,monospace}
.qact{display:flex;gap:5px;flex-wrap:wrap}
.qbtn{background:var(--panel2);border:1px solid var(--line);color:#e2e8f0;padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11.5px;font-weight:600}
.qbtn:hover:not(:disabled){border-color:var(--acc);background:#1e3a5f}
.qbtn.tq{border-color:#1d4ed8;color:#93c5fd}
.qbtn.act{border-color:#15803d;color:#86efac}
.qbtn.off{border-color:#991b1b;color:#fda4af;background:var(--off-bg)}
.qbtn:disabled{opacity:.5;cursor:wait}
.skillbar{display:flex;align-items:center;gap:4px;flex-wrap:wrap;background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:4px 6px}
.sk-lab{font-size:10.5px;color:var(--mut);font-weight:700;letter-spacing:.04em;text-transform:uppercase;margin-right:2px}
.skbtn{min-width:27px;height:24px;background:#1b2a45;border:1px solid var(--line);color:#e2e8f0;border-radius:6px;cursor:pointer;font:600 12px/1 system-ui,"Segoe UI",sans-serif;padding:0 5px}
.skbtn:hover:not(:disabled){border-color:var(--acc);background:#1e3a5f}
.skbtn:active:not(:disabled){transform:translateY(1px)}
.skbtn.q{border-color:#7c3aed;color:#c4b5fd}
.skbtn.auto{border-color:#b45309;color:#fcd34d;margin-left:6px;padding:0 7px;font-size:11px}
.skbtn.auto.on{background:#3b2b0c;border-color:#f59e0b;color:#fde68a;box-shadow:0 0 0 1px #f59e0b inset}
.skbtn:disabled{opacity:.5;cursor:wait}
.sk-state{font-size:10.5px;color:var(--mut);margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}
.badges{display:flex;flex-wrap:wrap;gap:5px}
.badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:600;background:var(--panel2);border:1px solid var(--line);color:#cbd5e1}
.badge.map{color:#7dd3fc;border-color:#1e3a5f}
.badge.ok{background:var(--on-bg);color:var(--on-fg);border-color:#14532d}
.badge.off{background:var(--off-bg);color:var(--off-fg);border-color:#7f1d1d}
.badge.night{background:#2e1065;color:#d8b4fe;border-color:#581c87}
.badge.warn{background:var(--warn-bg);color:var(--warn-fg);border-color:#854d0e}
.badge.boss{background:#1e1b4b;color:#a5b4fc;border-color:#3730a3}
.badge.loop{background:#0c2a22;color:#6ee7b7;border-color:#14532d}
.badge.loop.on{background:#064e3b;color:#a7f3d0;border-color:#047857}
.scroll{max-height:66vh;overflow-y:auto;padding-right:2px}
body.compact .card{padding:8px 9px;gap:5px}
body.compact td{padding:2px 5px;font-size:11.5px}
body.compact .badge{padding:1px 6px;font-size:10.5px}
.sec-title{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--mut);margin:4px 0 4px 2px;font-weight:700}
details.other{margin-top:8px;border-top:1px solid var(--line);padding-top:6px}
details.other summary{cursor:pointer;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--mut);font-weight:700;user-select:none;padding:2px}
details.other summary:hover{color:#e2e8f0}
table{width:100%;border-collapse:collapse;font-size:12px}
td{padding:4px 6px;border-top:1px solid #1b2740;vertical-align:middle}
tr:first-child td{border-top:0}
td.name{font-weight:500;color:#f1f5f9}
.star{background:none;border:0;color:#475569;cursor:pointer;padding:0 4px 0 0;font-size:12px;line-height:1}
.star:hover{color:#fbbf24}
.star.on{color:#fbbf24}
td.ctrl{width:62px;text-align:center}
.pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:10.5px;font-weight:700;border:0;min-width:44px;text-align:center}
.on{background:var(--on-bg);color:var(--on-fg)}
.off{background:var(--off-bg);color:var(--off-fg)}
button.pill{cursor:pointer}
/* Read-only pills looked identical to the switch buttons, so a module with no
   on/off of its own read as a broken button. */
span.pill.ro{opacity:.5;cursor:default;border:1px dashed currentColor;background:transparent}
button.pill:hover:not(:disabled){filter:brightness(1.2)}
button.pill:disabled{opacity:.5;cursor:wait}
.reason{color:var(--mut);font-size:11px;max-width:185px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tier{display:inline-block;padding:0 6px;border-radius:99px;font-size:10px;font-weight:800;margin-right:5px;vertical-align:1px}
.tier.p1{background:#3b2b0c;color:#fcd34d;border:1px solid #854d0e}
.tier.p2{background:#172554;color:#93c5fd;border:1px solid #1d4ed8}
.tier.p3{background:#1e293b;color:#94a3b8;border:1px solid #334155}
.lock{display:inline-block;padding:0 6px;border-radius:99px;font-size:10px;font-weight:700;background:#2e1065;color:#d8b4fe;border:1px solid #581c87;margin-left:5px}
.lease-line{font-size:11.5px;color:var(--mut);background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:5px 8px}
.lease-line b{color:#e2e8f0}
.ctx-line{font-size:11.5px;color:#cbd5e1;background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:5px 8px;overflow-wrap:anywhere}
.ctx-line b{color:#7dd3fc}
.ctx-line .miss{color:var(--warn-fg)}
.notouch-line{font-size:11px;color:#c4b5fd}
.sec-title .cnt{color:#cbd5e1;text-transform:none;letter-spacing:0}
.err{background:var(--off-bg);border:1px solid #7f1d1d;color:#fecaca;padding:12px;border-radius:8px}
.alerts{display:none;margin-bottom:10px;padding:8px 12px;border-radius:9px;background:var(--warn-bg);border:1px solid #92400e;color:var(--warn-fg);font-size:12px;gap:6px;flex-wrap:wrap;align-items:center}
.alerts.show{display:flex}
.alerts.crit{background:var(--off-bg);border-color:#991b1b;color:#fecaca}
.logbox{margin-top:12px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 12px}
.logbox summary{cursor:pointer;font-size:12px;font-weight:650;color:#cbd5e1;display:flex;justify-content:space-between;align-items:center;list-style:none}
.logbox summary::-webkit-details-marker{display:none}
.loglist{margin-top:6px;max-height:160px;overflow-y:auto;font:11.5px/1.45 ui-monospace,Consolas,monospace;color:var(--mut)}
.loglist div{padding:2px 0;border-top:1px solid #1b2740}
.loglist div:first-child{border-top:0}
.loglist b{color:#e2e8f0;font-weight:600}
.toast{position:fixed;right:16px;bottom:16px;background:var(--panel2);border:1px solid #475569;color:#f8fafc;padding:8px 14px;border-radius:8px;font-size:12.5px;display:none;box-shadow:0 8px 24px rgba(0,0,0,.4)}
.v2grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:12px;margin-bottom:12px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:11px 12px;min-width:0}
.panel h2{margin:0 0 8px;font-size:13px;color:#f8fafc}
.panel .empty{color:var(--mut);font-size:12px}
.panel select{background:var(--panel2);border:1px solid var(--line);color:#cbd5e1;padding:5px 8px;border-radius:7px;font:12px/1.3 inherit;max-width:100%}
.panel .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}
.kv{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:3px 10px;font-size:12px}
.kv dt{color:var(--mut)}
.kv dd{margin:0;color:#e2e8f0;overflow-wrap:anywhere}
.incident{border-left:3px solid var(--line);padding:5px 8px;margin:6px 0;background:var(--panel2);border-radius:0 7px 7px 0;font-size:12px}
.incident.crit{border-left-color:#ef4444}
.incident.high{border-left-color:#f97316}
.incident.warn{border-left-color:#eab308}
.incident.info{border-left-color:#38bdf8}
.incident .sev{font-weight:700}
.incident.crit .sev{color:#fda4af}
.incident.high .sev{color:#fdba74}
.incident.warn .sev{color:#fcd34d}
.incident.info .sev{color:#7dd3fc}
.chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.mini-list{margin:6px 0;padding-left:16px;font-size:12px;color:#cbd5e1}
.mini-list li{overflow-wrap:anywhere}
.spark{width:100%;height:90px;display:block;background:var(--panel2);border:1px solid var(--line);border-radius:8px}
.legend{font-size:11.5px;color:var(--mut);margin-top:5px}
.readonly-note{font-size:11.5px;color:#c4b5fd;margin-top:6px}
.liveview{margin-bottom:12px}
.liveview .lv-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:12px}
@media (max-width:900px){.liveview .lv-grid{grid-template-columns:1fr}}
.liveview img.lv-frame{width:100%;display:block;background:#020617;border:1px solid var(--line);border-radius:8px;min-height:180px;object-fit:contain}
.liveview .lv-empty{display:flex;align-items:center;justify-content:center;min-height:180px;background:#020617;border:1px dashed var(--line);border-radius:8px;color:var(--mut);font-size:12px;text-align:center;padding:12px}
.liveview .lv-console{height:320px;overflow-y:auto;background:#020617;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:11.5px/1.5 ui-monospace,Consolas,monospace;color:#cbd5e1}
.liveview .lv-console div{overflow-wrap:anywhere;white-space:pre-wrap}
.liveview .lv-console .lv-warn{color:#fcd34d}
.liveview .lv-console .lv-error{color:#fda4af}
.liveview .lv-console .lv-time{color:#64748b}
.liveview input[type=search]{background:var(--bg);border:1px solid var(--line);color:#f8fafc;padding:5px 8px;border-radius:7px;font:inherit;min-width:140px}
@media (max-width:640px){body{padding:10px}.grid{grid-template-columns:1fr}.kv{grid-template-columns:1fr}.kv dt{margin-top:4px}}
</style></head><body>
<div class="top">
  <h1>KVPV Monitor (Local)</h1>
  <div id="meta" class="sub">Đang kết nối…</div>
</div>
<div class="bar">
  <select id="actorSel" title="Lọc theo nhân vật" onchange="setActorFilter(this.value)" style="display:none"><option value="all">Tất cả nhân vật</option></select>
  <input id="q" type="search" placeholder="Tìm module (phím / · vd: 310, TQ, BOSS, DAILY, RED_DOT)..." oninput="render()">
  <button class="btn active" data-f="all" onclick="setFilter('all',this)">Tất cả</button>
  <button class="btn" data-f="toggle" onclick="setFilter('toggle',this)">Có nút bật/tắt</button>
  <button class="btn" data-f="on" onclick="setFilter('on',this)">Đang BẬT</button>
  <button class="btn" data-f="off" onclick="setFilter('off',this)">Đang TẮT</button>
  <span class="sep"></span>
  <div id="allAct" class="all-act">
    <button class="btn tq" onclick="runPreset(this,'*','tq_only','Tất cả: Chỉ TQ')">Tất cả: Chỉ TQ</button>
    <button class="btn act" onclick="runPreset(this,'*','activities_on','Tất cả: Bật hoạt động')">Tất cả: Bật hoạt động</button>
    <button class="btn off" title="Stop mọi module + tắt singularity cast + giữ vòng 305/310 trên mọi nhân vật" onclick="runPreset(this,'*','all_off','Tắt tất cả nhân vật')">Tắt tất cả nhân vật</button>
    <button class="btn act" title="Bật lại toàn bộ module trong hồ sơ (đường về sau Tắt tất cả)" onclick="runPreset(this,'*','all_on','Bật tất cả nhân vật')">Bật tất cả nhân vật</button>
    <span class="sep"></span>
  </div>
  <button id="refreshBtn" class="btn" title="Phím tắt: r" onclick="refresh(true)">Làm mới ngay</button>
  <select id="intervalSel" title="Chu kỳ tự động cập nhật" onchange="setIntervalMs(Number(this.value))">
    <option value="2000">Mỗi 2 giây</option>
    <option value="10000" selected>Mỗi 10 giây</option>
    <option value="30000">Mỗi 30 giây</option>
    <option value="60000">Mỗi 1 phút</option>
    <option value="300000">Mỗi 5 phút</option>
  </select>
  <button id="compactBtn" class="btn" title="Chế độ hiển thị gọn" onclick="toggleCompact()">Gọn</button>
  <button id="soundBtn" class="btn" title="Bíp khi có cảnh báo nghiêm trọng (chết / HP thấp)" onclick="toggleSound()">Âm tắt</button>
  <button id="autoBtn" class="btn" onclick="toggleAuto()">Tạm dừng tự động</button>
</div>
<div id="alerts" class="alerts"></div>
<div id="opsLine" class="sub" style="margin-bottom:10px"></div>
<div id="v2Panels" class="v2grid">
  <section class="panel" id="panelIncidents"><h2>Trung tâm sự cố</h2><div class="empty">chưa có</div></section>
  <section class="panel" id="panelControl"><h2>Lập lịch &amp; chụp trace</h2>
    <div class="row"><label for="v2ActorSel">Nhân vật</label><select id="v2ActorSel"><option value="">chưa có nhân vật</option></select></div>
    <div class="row">
      <button class="btn" onclick="schedulerCtl(this,'on')">Bật lập lịch</button>
      <button class="btn" onclick="schedulerCtl(this,'off')">Tắt lập lịch</button>
      <button class="btn" title="Preset smooth: ngân sách nhỏ, mượt" onclick="schedulerCtl(this,'preset','smooth')">Mượt (smooth)</button>
      <button class="btn" title="Preset balanced: mặc định" onclick="schedulerCtl(this,'preset','balanced')">Cân bằng (balanced)</button>
      <button class="btn" title="Preset fast: ngân sách lớn, nhanh" onclick="schedulerCtl(this,'preset','fast')">Nhanh (fast)</button>
    </div>
    <div class="row"><button class="btn" title="Tải JSON trace đã ẩn thông tin nhạy cảm của mọi nhân vật" onclick="captureTrace(this,'*')">Chụp trace toàn cục</button></div>
    <div id="schedulerResult" class="legend">Trạng thái lập lịch thật sẽ hiện sau khi áp.</div>
  </section>
  <section class="panel" id="panelHealth"><h2>Sức khoẻ (tick / drift / hàng đợi)</h2><div class="empty">chưa có</div></section>
  <section class="panel" id="panelRedDot"><h2>Trung tâm chấm đỏ</h2><div class="empty">chưa có</div></section>
  <section class="panel" id="panelKnb"><h2>Sổ KNB</h2><div class="empty">chưa có</div></section>
  <section class="panel" id="panelAutoUpdate"><h2>Auto-update (chỉ đọc)</h2><div class="empty">chưa có</div></section>
  <section class="panel" id="panelAlerts"><h2>Cảnh báo</h2><div class="empty">chưa có</div></section>
</div>
<section class="panel liveview" id="panelLiveView">
  <h2>Live View — màn hình game + console (chỉ xem)</h2>
  <div class="row">
    <button class="btn" id="lvToggle" onclick="lvTogglePanel(this)">Bật Live View</button>
    <label for="lvTabSel">Tab game</label><select id="lvTabSel" onchange="lvSwitchTab()"><option value="">chưa tải danh sách tab</option></select>
    <label for="lvIntervalSel">Nhịp chụp</label>
    <select id="lvIntervalSel" onchange="lvSetInterval(this.value)">
      <option value="500">0,5 giây</option>
      <option value="1000" selected>1 giây</option>
      <option value="2000">2 giây</option>
      <option value="5000">5 giây</option>
    </select>
    <label for="lvQualitySel">Chất lượng ảnh</label>
    <select id="lvQualitySel" onchange="lvSetQuality(this.value)">
      <option value="low">Thấp</option>
      <option value="medium" selected>Vừa</option>
      <option value="high">Nét</option>
    </select>
    <button class="btn" id="lvPauseBtn" onclick="lvTogglePause(this)" disabled>Tạm dừng chụp</button>
    <button class="btn" id="lvDebugBtn" onclick="lvDebugPackage(this)" title="Tải một file JSON: ảnh nét + 500 dòng console đã ẩn ID/token + trace module + sự cố + build/commit/scheduler">Gói debug cho Muse</button>
    <button class="btn" id="lvSummaryBtn" onclick="lvCopySummary(this)" title="Copy tóm tắt ngắn: sự cố + 30 dòng console KVPV/error gần nhất">Copy tóm tắt</button>
    <span id="lvStatus" class="legend">Đang tắt — không chụp, không nghe console khi panel tắt.</span>
  </div>
  <div class="lv-grid">
    <div>
      <div class="lv-empty" id="lvFrameEmpty">Chưa có ảnh. Bật Live View để xem màn hình game.</div>
      <img class="lv-frame" id="lvFrame" alt="Màn hình tab game (chỉ xem)" style="display:none">
      <div class="legend" id="lvFrameMeta"></div>
    </div>
    <div>
      <div class="row">
        <label><input type="checkbox" id="lvLvlLog" checked onchange="lvRenderConsole()"> log</label>
        <label><input type="checkbox" id="lvLvlWarn" checked onchange="lvRenderConsole()"> warn</label>
        <label><input type="checkbox" id="lvLvlError" checked onchange="lvRenderConsole()"> error</label>
        <input type="search" id="lvKeyword" placeholder="Lọc từ khóa…" oninput="lvRenderConsole()">
        <label title="Log analytics của game bị ẩn mặc định vì ngập console"><input type="checkbox" id="lvShowGame" onchange="lvRenderConsole()"> hiện log game</label>
        <label><input type="checkbox" id="lvAutoScroll" checked> tự cuộn</label>
        <button class="btn" onclick="lvClearConsole()">Xóa log</button>
      </div>
      <div class="lv-console" id="lvConsole"><div class="lv-time">Console trực tiếp sẽ hiện ở đây khi bật Live View (giữ tối đa 500 dòng, đã ẩn token/cookie/session/ID, log analytics của game ẩn mặc định).</div></div>
    </div>
  </div>
  <div class="readonly-note">Chỉ xem: panel không gửi click/phím/lệnh vào game. Tab monitor ẩn thì tự dừng chụp; đóng panel là ngắt kết nối CDP của Live View.</div>
</section>
<div id="root" class="grid"></div>
<details id="logBox" class="logbox"><summary><span id="logTitle">Nhật ký thay đổi gần đây (0)</span><span style="display:flex;gap:6px"><button class="btn" type="button" onclick="event.preventDefault();exportLogs()">Xuất log</button><button class="btn" type="button" onclick="event.preventDefault();exportAllSnapshots()">Xuất snapshot</button><button class="btn" type="button" onclick="event.preventDefault();clearLogs()">Xóa log</button></span></summary><div id="logList" class="loglist">Chưa có sự kiện nào.</div></details>
<div id="toast" class="toast"></div>
<script>
const KVPV_TOKEN='__KVPV_LOCAL_TOKEN__';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PREF_KEY='kvpv_monitor_prefs_v1';
function loadPrefs(){try{return JSON.parse(localStorage.getItem(PREF_KEY)||'{}')||{};}catch(_){return {};}}
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify({filterMode,intervalMs,compact,soundOn,openOthers:[...openOthers],userPins:[...userPins],intervalMigrated:true}));}catch(_){}}
const prefs=loadPrefs();
// One-time migration: 2 s was the old default and hammered the game main
// thread with 231 module reads every poll. Honour an explicit later choice.
if(prefs.intervalMigrated!==true&&Number(prefs.intervalMs)<=2000){
  prefs.intervalMs=10000;prefs.intervalMigrated=true;
  try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(_){}
}
let lastData=null,filterMode=['all','toggle','on','off'].includes(prefs.filterMode)?prefs.filterMode:'all',actorFilter='all',toastTimer=null,autoRefresh=true,intervalMs=Number.isFinite(Number(prefs.intervalMs))&&Number(prefs.intervalMs)>=2000?Number(prefs.intervalMs):10000,compact=prefs.compact===true,soundOn=prefs.soundOn===true,nextRefreshAt=0,inFlight=false,lastAlertSig='';
function setActorFilter(v){actorFilter=v||'all';render();}
const openOthers=new Set(Array.isArray(prefs.openOthers)?prefs.openOthers:[]);
const userPins=new Set(Array.isArray(prefs.userPins)?prefs.userPins:[]);
function togglePin(id){
  if(userPins.has(id))userPins.delete(id);else userPins.add(id);
  savePrefs();render();
}
const scrollByActor=new Map();
const castWatch=new Map();
const prevActorState=new Map();
const eventLogs=[];
function pushLog(who,msg){
  const t=new Date().toLocaleTimeString('vi-VN');
  eventLogs.unshift({t,who:String(who||'Hệ thống'),msg:String(msg||'')});
  if(eventLogs.length>20)eventLogs.length=20;
  renderLogs();
}
function clearLogs(){eventLogs.length=0;renderLogs();}
function downloadJson(name,value){
  const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function exportLogs(){
  if(!eventLogs.length){showToast('Chưa có log để xuất');return;}
  downloadJson('kvpv-monitor-log-'+Date.now()+'.json',{at:Date.now(),entries:[...eventLogs]});
  showToast('Đã xuất '+eventLogs.length+' dòng log');
}
function exportAllSnapshots(){
  const rows=lastData?.rows||[];
  if(!rows.length){showToast('Chưa có snapshot nhân vật');return;}
  const payload={at:lastData?.at||Date.now(),latestBuildId:lastData?.latestBuildId||'',rows:rows.map(row=>({actor:row.actor,name:row.name,buildId:row.buildId,map:row.map,tqStage:row.tqStage,tqLoop:row.tqLoop,dailyJob:row.dailyJob,isDead:row.isDead,hpPct:row.hpPct,targetHpPct:row.targetHpPct,range310:row.range310,skillPackage:row.skillPackage,eventHold:row.eventHold,priority:row.priority||null,nightTqOnly:row.nightTqOnly,initErrors:row.initErrors,active:row.activeCount+'/'+row.total,onModules:(row.modules||[]).filter(m=>m.on).map(m=>m.g),ctx:row.ctx||null}))};
  downloadJson('kvpv-monitor-snapshots-'+Date.now()+'.json',payload);
  showToast('Đã xuất snapshot '+rows.length+' nhân vật');
}
function renderLogs(){
  const title=document.getElementById('logTitle'),list=document.getElementById('logList');
  if(title)title.textContent='Nhật ký thay đổi gần đây ('+eventLogs.length+')';
  if(!list)return;
  if(!eventLogs.length){list.textContent='Chưa có sự kiện nào.';return;}
  list.innerHTML=eventLogs.map(e=>'<div><span>['+esc(e.t)+']</span> <b>'+esc(e.who)+'</b>: '+esc(e.msg)+'</div>').join('');
}
function trackChanges(rows){
  for(const c of (rows||[])){
    const who=c.name||('ID '+c.actor);
    const prev=prevActorState.get(c.actor);
    if(prev){
      if(prev.map!==c.map)pushLog(who,'Đổi map: '+prev.map+' → '+c.map);
      if(prev.isDead!==c.isDead)pushLog(who,c.isDead?'ĐÃ CHẾT':'Đã hồi sinh');
      if(prev.eventHold!==c.eventHold)pushLog(who,c.eventHold?('Ưu tiên sự kiện: '+c.eventHold):('Kết thúc ưu tiên: '+prev.eventHold));
      const ctxSig=c.ctx?String(c.ctx.signature||''):'';
      if(ctxSig&&prev.ctxSig&&ctxSig!==prev.ctxSig)pushLog(who,'Context: '+String(c.ctx.line||''));
    }
    prevActorState.set(c.actor,{map:c.map,isDead:c.isDead,eventHold:c.eventHold,ctxSig:c.ctx?String(c.ctx.signature||''):''});
  }
}
function initPrefsUI(){
  document.querySelectorAll('.btn[data-f]').forEach(b=>b.classList.toggle('active',b.dataset.f===filterMode));
  const sel=document.getElementById('intervalSel');if(sel)sel.value=String(intervalMs);
  document.body.classList.toggle('compact',compact);
  const cb=document.getElementById('compactBtn');if(cb)cb.classList.toggle('active',compact);
  const sb=document.getElementById('soundBtn');if(sb){sb.textContent=soundOn?'Âm bật':'Âm tắt';sb.classList.toggle('active',soundOn);}
}
function toggleCompact(){
  compact=!compact;
  document.body.classList.toggle('compact',compact);
  const cb=document.getElementById('compactBtn');if(cb)cb.classList.toggle('active',compact);
  savePrefs();
}
function toggleSound(){
  soundOn=!soundOn;
  const sb=document.getElementById('soundBtn');
  if(sb){sb.textContent=soundOn?'Âm bật':'Âm tắt';sb.classList.toggle('active',soundOn);}
  savePrefs();
  if(soundOn)beepAlert();
}
function beepAlert(){
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    const ctx=new Ctx(),o=ctx.createOscillator(),g=ctx.createGain();
    o.type='square';o.frequency.value=880;g.gain.value=0.04;o.connect(g);g.connect(ctx.destination);
    o.start();g.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.18);o.stop(ctx.currentTime+0.2);
  }catch(_){}
}
function copySnapshot(actor){
  const row=(lastData?.rows||[]).find(c=>String(c.actor)===String(actor));
  if(!row){showToast('Không tìm thấy dữ liệu nhân vật');return;}
  const snap={at:lastData?.at,actor:row.actor,name:row.name,buildId:row.buildId,map:row.map,tqStage:row.tqStage,tqLoop:row.tqLoop,dailyJob:row.dailyJob,isDead:row.isDead,hpPct:row.hpPct,targetHpPct:row.targetHpPct,range310:row.range310,skillPackage:row.skillPackage,eventHold:row.eventHold,priority:row.priority||null,nightTqOnly:row.nightTqOnly,initErrors:row.initErrors,active:row.activeCount+'/'+row.total,onModules:(row.modules||[]).filter(m=>m.on).map(m=>m.g),ctx:row.ctx||null};
  const text=JSON.stringify(snap,null,2);
  if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>showToast('Đã copy snapshot ID '+actor)).catch(()=>showToast('Không thể copy'));}
  else showToast('Trình duyệt không hỗ trợ clipboard');
}
function showToast(msg){const el=document.getElementById('toast');el.textContent=msg;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.style.display='none';},2600);}
function setFilter(f,btn){filterMode=f;document.querySelectorAll('.btn[data-f]').forEach(b=>b.classList.remove('active'));btn.classList.add('active');savePrefs();render();}
function fmtDur(ms){const s=Math.max(0,Math.ceil(ms/1000));const m=Math.floor(s/60),r=s%60;return m>0?(m+':'+String(r).padStart(2,'0')):(r+'s');}
function fmtCycle(ms){return ms>=60000?(Math.round(ms/60000)+'p'):(Math.round(ms/1000)+'s');}
function updateMeta(){
  if(!lastData)return;
  const t=new Date(lastData.at||Date.now()).toLocaleTimeString('vi-VN');
  const tail=autoRefresh?(' · Tự động '+fmtCycle(intervalMs)+(nextRefreshAt?' (còn '+fmtDur(nextRefreshAt-Date.now())+')':'')):' · Đang tạm dừng';
  // Cards keep showing the last good poll when refresh stalls/pauses;
  // name the age instead of letting stale rows read as live.
  const ageMs=Date.now()-(lastData.at||Date.now());
  const stale=ageMs>Math.max(30000,intervalMs*2)?' · ⚠ DỮ LIỆU CŨ '+fmtDur(ageMs):'';
  document.getElementById('meta').textContent='Cập nhật: '+t+' · CDP cổng '+lastData.cdpPort+(lastData.browser?.name?' ('+lastData.browser.name+(lastData.browser.version?' '+lastData.browser.version:'')+')':'')+' · Nhân vật: '+(lastData.rows?.length||0)+tail+stale;
}
function setIntervalMs(ms){
  intervalMs=Number.isFinite(ms)&&ms>=2000?ms:2000;
  if(autoRefresh)nextRefreshAt=Date.now()+intervalMs;
  savePrefs();
  updateMeta();
}
function toggleAuto(){
  autoRefresh=!autoRefresh;
  const btn=document.getElementById('autoBtn');
  btn.textContent=autoRefresh?'Tạm dừng tự động':'Tiếp tục tự động';
  btn.classList.toggle('paused',!autoRefresh);
  if(autoRefresh){nextRefreshAt=Date.now()+intervalMs;refresh(false);}
  else{nextRefreshAt=0;updateMeta();}
}
setInterval(()=>{
  if(document.hidden)return;
  if(!autoRefresh||inFlight||!nextRefreshAt){updateMeta();return;}
  if(Date.now()>=nextRefreshAt)refresh(false);
  else updateMeta();
},1000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&autoRefresh&&!inFlight)refresh(false);
});
function onOtherToggle(actor,isOpen){if((document.getElementById('q').value||'').trim())return;if(isOpen)openOthers.add(actor);else openOthers.delete(actor);savePrefs();}
async function toggleMod(btn,actor,id,nextOn){
  btn.disabled=true;
  try{
    const r=await fetch('/api/toggle',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor,id,enable:nextOn})}).then(x=>x.json());
    const label=(nextOn?'BẬT ':'TẮT ')+id+(r&&r.file?' → '+r.file:'');
    if(!r.ok)showToast('Lỗi: '+(r.error||'không rõ'));
    else if(r.reloadRequired){showToast(label+' · đã lưu hồ sơ, cần F5 tab game');pushLog('ID '+actor,label+' (cần F5)');}
    else{
      const note=r.reason==='profile_saved_wait_host'?' · đã lưu, host đẩy trong ~1s':(String(r.reason||'').startsWith('waiting')?' · chờ nhân vật/UI rảnh':'');
      showToast('Đã '+label+note);pushLog('ID '+actor,label);
    }
    await refresh(false);
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
async function runPreset(btn,actor,preset,label){
  if(preset==='all_off'){
    const who=actor==='*'?'tất cả nhân vật':('ID '+actor);
    if(!window.confirm('Tắt tất cả auto cho '+who+'?\\n(Gồm cast đệ quy, giữ vòng 305/310, Daily, Boss, chấm đỏ…)'))return;
  }
  btn.disabled=true;
  try{
    const r=await fetch('/api/preset',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor,preset})}).then(x=>x.json());
    if(!r.ok)showToast('Lỗi '+label+': '+(r.error||'không rõ'));
    else{showToast(label+' · đã cập nhật '+(r.changed||0)+' module'+(actor==='*'?' ('+(r.actors||0)+' acc)':' (ID '+actor+')')+(r.reloadRequired?' · cần F5 tab game':''));pushLog(actor==='*'?'Tất cả acc':'ID '+actor,label+' ('+(r.changed||0)+' module)');}
    await refresh(false);
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
const RP63_REASON={
  manual_dispatched:'đã gửi lệnh rã, chờ server xác nhận (bag ACK)',
  red_dot_clear:'chấm đỏ 63 không sáng — không có phù văn đủ điều kiện rã',
  red_dot_disabled:'module Chấm Đỏ đang TẮT',
  not_manual_handler:'handler rp63 không khả dụng ở build này',
  run_manual_missing:'tab build cũ, thiếu runManual — F5 tab game',
  not_loaded:'chưa nạp KVPV trong tab'
};
async function runRedDot63(btn,actor){
  if(!window.confirm('Rã Phù Văn (rp63) cho ID '+actor+'?\\n\\n• TIÊU VẬT PHẨM: phù văn đủ điều kiện sẽ bị rã, không hoàn lại được.\\n• Guard giữ nguyên: rune thần (subtype ≥ 90) được bỏ qua, không bị rã.\\n• Chỉ chạy khi chấm đỏ 63 đang sáng; chờ server xác nhận.'))return;
  btn.disabled=true;
  try{
    const r=await fetch('/api/reddot-manual',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor})}).then(x=>x.json());
    const why=RP63_REASON[r&&r.reason]||(r&&(r.error||r.reason))||'không rõ';
    if(r&&r.ok){showToast('Rã Phù Văn: '+why);pushLog('ID '+actor,'Rã Phù Văn (rp63): '+why);}
    else{showToast('Rã Phù Văn chưa chạy: '+why);pushLog('ID '+actor,'Rã Phù Văn (rp63) chưa chạy: '+why);}
    await refresh(false);
  }catch(e){showToast('Lỗi: '+e.message);pushLog('ID '+actor,'Rã Phù Văn (rp63) lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
async function healNow(btn,actor){
  btn.disabled=true;
  try{
    const r=await fetch('/api/heal',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor})}).then(x=>x.json());
    if(!r.ok)showToast('Sửa đơ: '+(r.error||'không rõ'));
    else{showToast('Sửa đơ: '+(r.summary||'đã chạy'));pushLog('ID '+actor,'Sửa đơ: '+(r.summary||''));}
    await refresh(false);
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
async function pressSkill(btn,actor,code){
  btn.disabled=true;
  try{
    const r=await fetch('/api/skill',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor,code})}).then(x=>x.json());
    if(!r.ok)showToast('Chiêu: '+(r.reason||r.error||'không rõ'));
    else{showToast('Đã tung chiêu #'+(r.id||'?'));pushLog('ID '+actor,'Tung chiêu #'+(r.id||'?'));}
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
// ---- Dashboard v2 panels (tầng 1+2). Dữ liệu do server tính qua
// live/dashboard-v2.cjs; panel nào thiếu dữ liệu hiện "chưa có", không bịa số.
const healthSamples=[];
let alertOverride=null;
const ALERT_CHANNEL_KEY='kvpv_alert_channel_v1';
function alertChannel(){try{const v=localStorage.getItem(ALERT_CHANNEL_KEY);return ['none','windows','telegram'].includes(v)?v:'none';}catch(_){return 'none';}}
function numOrNull(v){if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isFinite(n)?n:null;}
function fmtV2(v){
  if(v===null||v===undefined||v==='')return 'chưa có';
  if(v===true)return 'BẬT';
  if(v===false)return 'TẮT';
  if(typeof v==='number')return Number.isInteger(v)?v.toLocaleString('vi-VN'):String(Math.round(v*10)/10);
  if(Array.isArray(v))return v.length?v.map(fmtV2).join(', '):'không có';
  if(typeof v==='object'){
    // Never print raw JSON/object on the UI: human key: value pairs only.
    const parts=Object.entries(v)
      .filter(([k,val])=>k!=='available'&&val!==null&&val!==undefined&&typeof val!=='object')
      .map(([k,val])=>k+': '+fmtV2(val));
    return parts.length?parts.join(' · ').slice(0,240):'chưa có';
  }
  return String(v);
}
function fmtAgeMs(ms){
  const n=numOrNull(ms);if(n===null||n<0)return '';
  if(n<60000)return Math.round(n/1000)+' giây';
  if(n<3600000)return Math.round(n/60000)+' phút';
  return (Math.round(n/360000)/10)+' giờ';
}
function kvHtml(pairs){
  const rows=pairs.filter(p=>p&&p[0]&&p[1]!==null&&p[1]!==undefined&&p[1]!=='')
    .map(p=>'<dt>'+esc(p[0])+'</dt><dd>'+esc(fmtV2(p[1]))+'</dd>').join('');
  return rows?'<dl class="kv">'+rows+'</dl>':'<div class="empty">chưa có</div>';
}
function scalarPairs(obj,labels){
  if(!obj||typeof obj!=='object')return [];
  const seen=new Set(),out=[];
  for(const key of Object.keys(labels||{})){
    // Objects/nulls never render as raw JSON or "chưa có" noise rows;
    // panels that need them (watchdog) render a human label explicitly.
    if(key in obj&&obj[key]!==null&&obj[key]!==undefined&&typeof obj[key]!=='object'){
      seen.add(key);out.push([labels[key],obj[key]]);
    }
  }
  for(const [key,value] of Object.entries(obj)){
    if(seen.has(key)||key==='available'||value===null||typeof value==='object')continue;
    out.push([key,value]);
    if(out.length>=14)break;
  }
  return out;
}
function itemLabel(item){
  if(item===null||item===undefined)return 'chưa có';
  if(typeof item!=='object')return fmtV2(item);
  const head=item.name||item.label||item.title||item.id||item.redId||item.module||item.file||item.kind||item.type||'mục';
  const bits=[];
  if(item.id!==undefined&&String(item.id)!==String(head))bits.push('id '+item.id);
  for(const key of ['mode','status','state','reason','costMs','ms','p95Ms','count','amount','knb','at']){
    if(item[key]!==undefined&&item[key]!==null&&item[key]!=='')bits.push(key+': '+fmtV2(item[key]));
  }
  return String(head)+(bits.length?' · '+bits.join(' · '):'');
}
function listHtml(items,limit){
  if(!Array.isArray(items)||!items.length)return '';
  return '<ul class="mini-list">'+items.slice(0,limit||12).map(item=>'<li>'+esc(itemLabel(item))+'</li>').join('')+'</ul>'
    +(items.length>(limit||12)?'<div class="legend">… còn '+(items.length-(limit||12))+' mục</div>':'');
}
function asList(value,keys){
  if(Array.isArray(value))return value;
  if(value&&typeof value==='object'){
    for(const key of keys||['items','list','entries','rows','alerts','incidents']){
      if(Array.isArray(value[key]))return value[key];
    }
  }
  return null;
}
const SEV_LABEL={critical:'Nghiêm trọng',fatal:'Nghiêm trọng',severe:'Nghiêm trọng',high:'Cao',error:'Cao',warn:'Trung bình',warning:'Trung bình',medium:'Trung bình',low:'Thấp',info:'Thông tin',ok:'Ổn'};
function sevClass(sev){
  const s=String(sev||'').toLowerCase();
  if(['critical','fatal','severe'].includes(s))return 'crit';
  if(['high','error'].includes(s))return 'high';
  if(['warn','warning','medium'].includes(s))return 'warn';
  return 'info';
}
function renderIncidents(v2){
  const el=document.getElementById('panelIncidents');if(!el)return;
  const items=asList(v2&&v2.incidents,['incidents','items','list']);
  let body='';
  if(!items)body='<div class="empty">chưa có'+(v2&&v2.error?' ('+esc(v2.error)+')':'')+'</div>';
  else if(!items.length)body='<div class="empty">Không có sự cố nào.</div>';
  else body=items.slice(0,20).map(item=>{
    const it=item&&typeof item==='object'?item:{reason:String(item)};
    const sev=String(it.severity||it.level||'info');
    const title=it.title||it.label||it.kind||it.type||'Sự cố';
    const reason=it.reasonVi||it.reason||it.message||it.detail||it.description||'';
    const who=it.actorName||it.name||(it.actor||it.actorId?('ID '+(it.actor||it.actorId)):'');
    const count=numOrNull(it.count)||1;
    const moduleNames=Array.isArray(it.modules)&&it.modules.length
      ?it.modules
      :(it.moduleName||it.module?[it.moduleName||it.module]:[]);
    let stuck=numOrNull(it.stuckMs??it.durationMs??it.ageMs??it.elapsedMs);
    const since=numOrNull(it.since??it.startedAt??it.sinceMs);
    if(stuck===null&&since!==null&&since>0)stuck=Date.now()-since;
    const hint=it.suggestion||it.hint||it.action||'';
    return '<div class="incident '+sevClass(sev)+'"><span class="sev">'+esc(SEV_LABEL[sev.toLowerCase()]||sev)+'</span> · <b>'+esc(title)+'</b>'
      +(count>1?' <b>×'+count+'</b>':'')
      +(who?' · '+esc(who):'')
      +(reason?'<div>'+esc(reason)+'</div>':'')
      +(moduleNames.length?'<div class="legend">Module: '+esc(moduleNames.join(', '))+'</div>':'')
      +(stuck!==null&&stuck>=0?'<div class="legend">Đã kẹt: '+esc(fmtAgeMs(stuck))+'</div>':'')
      +(hint?'<div class="legend">Gợi ý: '+esc(hint)+'</div>':'')
      +'</div>';
  }).join('');
  const rawTotal=items?items.reduce((n,it)=>n+(numOrNull(it&&it.count)||1),0):0;
  el.innerHTML='<h2>Trung tâm sự cố'+(items?' ('+rawTotal+' · '+items.length+' nhóm)':'')+'</h2>'+body;
}
function healthPoint(){
  const s=lastData&&lastData.v2?lastData.v2.healthSample:null;
  let p95=numOrNull(s&&(s.tickP95Ms??s.p95Ms??s.p95??s.tickP95));
  let drift=numOrNull(s&&(s.probeDriftMs??s.driftMs??s.drift??s.probeDriftEmaMs));
  let queue=numOrNull(s&&(s.queueDepth??s.queue));
  for(const row of (lastData&&lastData.rows)||[]){
    if(p95===null)p95=numOrNull(row.scheduler&&row.scheduler.tickP95Ms);
    if(drift===null)drift=numOrNull(row.perf&&row.perf.probeDrift);
    if(queue===null)queue=numOrNull(row.scheduler&&row.scheduler.queueDepth);
  }
  return {at:(lastData&&lastData.at)||Date.now(),p95,drift,queue};
}
function collectHealthSample(){
  if(!lastData)return;
  const point=healthPoint();
  if(healthSamples.length&&healthSamples[healthSamples.length-1].at===point.at)return;
  healthSamples.push(point);
  if(healthSamples.length>120)healthSamples.splice(0,healthSamples.length-120);
}
function drawSparkline(){
  const canvas=document.getElementById('healthSpark');
  if(!canvas||!canvas.getContext)return;
  const ctx=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const series=[['p95','#38bdf8'],['drift','#f59e0b'],['queue','#a78bfa']];
  for(const [key,color] of series){
    const values=healthSamples.map(s=>s[key]).filter(v=>v!==null);
    if(values.length<2)continue;
    const max=Math.max.apply(null,values.concat([1]));
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1.6;
    let started=false;
    healthSamples.forEach((sample,i)=>{
      if(sample[key]===null){started=false;return;}
      const x=healthSamples.length<2?0:i*(w-8)/(healthSamples.length-1)+4;
      const y=h-6-(sample[key]/max)*(h-14);
      if(!started){ctx.moveTo(x,y);started=true;}else ctx.lineTo(x,y);
    });
    ctx.stroke();
  }
}
function renderHealth(v2){
  const el=document.getElementById('panelHealth');if(!el)return;
  const latest=healthSamples.length?healthSamples[healthSamples.length-1]:null;
  const top=asList(v2&&v2.topExpensive,['items','modules','list','rows']);
  const hasSample=latest&&(latest.p95!==null||latest.drift!==null||latest.queue!==null);
  let body='';
  if(!hasSample&&!top)body='<div class="empty">chưa có mẫu sức khoẻ</div>';
  else{
    body='<canvas id="healthSpark" class="spark" width="640" height="90"></canvas>'
      +'<div class="legend">tick p95: '+esc(latest?fmtV2(latest.p95):'chưa có')+'ms · drift: '+esc(latest?fmtV2(latest.drift):'chưa có')+'ms · hàng đợi: '+esc(latest?fmtV2(latest.queue):'chưa có')
      +' · '+healthSamples.length+'/120 mẫu trong bộ nhớ trang</div>'
      +(top&&top.length?'<div class="sec-title">Module đắt nhất</div>'+listHtml(top,5):'<div class="legend">Module đắt nhất: chưa có</div>');
  }
  el.innerHTML='<h2>Sức khoẻ (tick / drift / hàng đợi)</h2>'+body;
  drawSparkline();
}
function renderRedDot(v2){
  const el=document.getElementById('panelRedDot');if(!el)return;
  const data=v2&&v2.redDot;
  let body='';
  if(!data||typeof data!=='object')body='<div class="empty">chưa có</div>';
  else{
    const groups=[['lit','Đang sáng'],['sang','Đang sáng'],['on','Đang sáng'],['automatic','Tự động'],['auto','Tự động'],['manual','Thủ công'],['catalogOnly','Chỉ catalog'],['catalog_only','Chỉ catalog'],['waitingTrace','Chờ trace'],['waiting_trace','Chờ trace'],['pendingTrace','Chờ trace']];
    const chips=[],seenLabel=new Set();
    for(const [key,label] of groups){
      if(!(key in data)||seenLabel.has(label))continue;
      const value=data[key];
      const count=Array.isArray(value)?value.length:numOrNull(value);
      if(count===null)continue;
      seenLabel.add(label);
      chips.push('<span class="badge'+(label==='Đang sáng'&&count>0?' warn':'')+'">'+esc(label)+': '+count+'</span>');
    }
    const counts=data.counts&&typeof data.counts==='object'?data.counts:null;
    if(counts)for(const [key,value] of Object.entries(counts).slice(0,8)){
      if(numOrNull(value)!==null)chips.push('<span class="badge">'+esc(key)+': '+esc(fmtV2(value))+'</span>');
    }
    const items=asList(data,['items','list','entries','dots']);
    body=(chips.length?'<div class="chips">'+chips.join('')+'</div>':'')
      +kvHtml(scalarPairs(data,{lit:'Đang sáng',automatic:'Tự động',manual:'Thủ công',catalogOnly:'Chỉ catalog',waitingTrace:'Chờ trace',total:'Tổng'}))
      +(items?listHtml(items,12):'');
  }
  el.innerHTML='<h2>Trung tâm chấm đỏ</h2>'+body
    +'<div class="readonly-note">Rã Phù Văn (rp63) giữ thủ công — nút ở thẻ nhân vật, panel này không tự chạy.</div>';
}
function renderKnb(v2){
  const el=document.getElementById('panelKnb');if(!el)return;
  const data=v2&&v2.knb;
  let body='';
  if(!data||typeof data!=='object')body='<div class="empty">chưa có</div>';
  else{
    const watchdog=data.watchdog&&typeof data.watchdog==='object'?data.watchdog:null;
    const items=asList(data,['entries','transactions','ledger','items','list']);
    const watchdogLabel=watchdog
      ?(watchdog.label||(watchdog.enabled===true?'BẬT':watchdog.enabled===false?'Tắt':'Tắt (chưa có API điều khiển)'))
      :null;
    body=kvHtml([['Tiêu hôm nay',data.spentToday??'chưa có']]
        .concat(scalarPairs(data,{balance:'Số dư KNB',knb:'KNB',spent:'Đã tiêu',earned:'Đã nhận'})))
      +(watchdogLabel?'<div class="sec-title">Watchdog chi tiêu</div>'+kvHtml([
        ['Trạng thái',watchdogLabel],
        ['Lý do',watchdog.reason&&watchdog.reason!=='disabled'?watchdog.reason:null],
        ['Hạn mức',watchdog.limit],
        ['Đã tiêu',watchdog.spent],
      ]):'<div class="legend">Watchdog: chưa có</div>')
      +(items?listHtml(items,10):'');
  }
  el.innerHTML='<h2>Sổ KNB (chỉ đọc)</h2>'+body
    +'<div class="readonly-note">Chỉ đọc: chưa có API an toàn để bật/tắt watchdog từ dashboard nên không có nút điều khiển, và dashboard không tự bật watchdog.</div>';
}
function renderAutoUpdate(){
  const el=document.getElementById('panelAutoUpdate');if(!el)return;
  const ops=lastData&&lastData.ops;
  let body='';
  if(!ops)body='<div class="empty">chưa có snapshot ops</div>';
  else{
    const ageMs=numOrNull(ops.ageMs);
    const git=ops.lastGitCheck;
    body=kvHtml([
      ['Commit',ops.commit],
      ['Build trên đĩa',ops.diskBuild||(lastData&&lastData.latestBuildId)||null],
      ['Auto-update',ops.autoOptIn===true?'bật':ops.autoOptIn===false?'TẮT (kill-switch)':null],
      ['Chờ duyệt (pending)',ops.pending?(ops.pending+(ops.pendingAt?' · '+ops.pendingAt:'')):null],
      ['Quarantine',ops.failed?(ops.failed+(ops.failedCount?' · '+ops.failedCount+' lần':'')+(ops.failedReason?' · '+ops.failedReason:'')):null],
      ['Git check',git&&git.status?(git.status+(git.at?' · '+new Date(git.at).toLocaleTimeString('vi-VN'):'')):null],
      ['Tuổi snapshot',ageMs===null?null:fmtAgeMs(Math.max(0,ageMs))+' trước'],
      ['Health',ops.health?ops.health.line:null]
    ]);
  }
  el.innerHTML='<h2>Auto-update (chỉ đọc)</h2>'+body;
}
function renderAlerts(v2){
  const el=document.getElementById('panelAlerts');if(!el)return;
  const channel=alertChannel();
  const state=alertOverride||(v2?{alerts:v2.alerts,configured:false}:null);
  const center=state&&state.alerts;
  const items=asList(center,['alerts','items','pending','list']);
  const configured=Boolean(state&&state.configured)||Boolean(center&&center.configured===true&&channel!=='none');
  let body='<div class="row"><label for="alertChannelSel">Kênh</label>'
    +'<select id="alertChannelSel" onchange="setAlertChannel(this.value)">'
    +'<option value="none"'+(channel==='none'?' selected':'')+'>Không gửi (none)</option>'
    +'<option value="windows"'+(channel==='windows'?' selected':'')+'>Windows</option>'
    +'<option value="telegram"'+(channel==='telegram'?' selected':'')+'>Telegram</option>'
    +'</select></div>'
    +'<div class="legend">'+(configured?'Đã chọn kênh '+esc(channel):'chưa cấu hình')+' — không gửi thật, không nhập token; lựa chọn chỉ lưu trên trình duyệt này.</div>';
  if(state&&state.error)body+='<div class="legend">'+esc(state.error)+'</div>';
  if(center&&typeof center==='object')body+=kvHtml(scalarPairs(center,{channel:'Kênh',configured:'Đã cấu hình',pending:'Đang chờ',count:'Số cảnh báo',message:'Thông báo',reason:'Lý do'}));
  else body+='<div class="empty">chưa có dữ liệu cảnh báo</div>';
  if(items&&items.length)body+=listHtml(items,10);
  el.innerHTML='<h2>Cảnh báo</h2>'+body;
}
function renderV2ActorOptions(){
  const sel=document.getElementById('v2ActorSel');if(!sel)return;
  // Actors come from every status source on the page — rows first (they
  // carry names), then incidents and the daily report — so the selector
  // never says "chưa có nhân vật" while incidents already carry an ID.
  const byActor=new Map();
  const add=(actor,name)=>{
    const id=String(actor??'');
    if(!/^[1-9]\d{4,24}$/.test(id))return;
    if(!byActor.has(id))byActor.set(id,{actor:id,name:name||''});
    else if(name&&!byActor.get(id).name)byActor.get(id).name=name;
  };
  for(const c of (lastData&&lastData.rows)||[])add(c.actor,c.name);
  const v2=lastData?lastData.v2:null;
  for(const it of asList(v2&&v2.incidents,['incidents','items','list'])||[]){
    if(it&&typeof it==='object')add(it.actor||it.actorId,it.actorName||it.name);
  }
  const reportActors=v2&&v2.dailyReport&&Array.isArray(v2.dailyReport.actors)?v2.dailyReport.actors:[];
  for(const a of reportActors)add(a.actor||a.actorId,a.name);
  const rows=[...byActor.values()];
  const current=sel.value;
  sel.innerHTML=rows.length
    ?rows.map(c=>'<option value="'+esc(c.actor)+'">'+esc((c.name?c.name+' · ':'')+'ID '+c.actor)+'</option>').join('')
    :'<option value="">chưa có nhân vật</option>';
  if(rows.some(c=>String(c.actor)===current))sel.value=current;
}
function renderV2(){
  const v2=lastData?lastData.v2:null;
  renderIncidents(v2);
  renderHealth(v2);
  renderRedDot(v2);
  renderKnb(v2);
  renderAutoUpdate();
  renderAlerts(v2);
  renderV2ActorOptions();
}
async function schedulerCtl(btn,action,preset){
  const sel=document.getElementById('v2ActorSel');
  const actor=sel?sel.value:'';
  if(!actor){showToast('Chưa có nhân vật để điều khiển lập lịch');return;}
  btn.disabled=true;
  try{
    const payload={actor,action};
    if(action==='preset')payload.preset=preset;
    const r=await fetch('/api/scheduler',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify(payload)}).then(x=>x.json());
    const out=document.getElementById('schedulerResult');
    if(!r.ok){showToast('Lập lịch: '+(r.error||'không rõ'));if(out)out.textContent='Lập lịch: '+(r.error||'không rõ');}
    else{
      const sch=r.scheduler||{};
      const text='Lập lịch ID '+actor+': '+(sch.enabled===false?'TẮT':sch.enabled===true?'BẬT':'chưa có')
        +' · ngân sách '+fmtV2(sch.effectiveBudgetMs??sch.budgetMs)+'ms'
        +' · hàng đợi '+fmtV2(sch.queueDepth)
        +' · p95 '+fmtV2(sch.tickP95Ms)+'ms'
        +(r.preset?' · preset '+r.preset:'');
      showToast(text);pushLog('ID '+actor,text);
      if(out)out.textContent=text;
    }
    await refresh(false);
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
async function captureTrace(btn,actor){
  btn.disabled=true;
  try{
    const r=await fetch('/api/trace',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({actor})}).then(x=>x.json());
    if(!r.ok){showToast('Chụp trace: '+(r.error||'không rõ'));return;}
    downloadJson(r.filename||('kvpv-trace-'+Date.now()+'.json'),r.bundle);
    let copied=false;
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){
        await navigator.clipboard.writeText(JSON.stringify(r.bundle,null,2));
        copied=true;
      }
    }catch(_){}
    showToast('Đã chụp trace '+(actor==='*'?'toàn cục':'ID '+actor)+' (đã ẩn thông tin nhạy cảm)'+(copied?', đã copy':''));
    pushLog(actor==='*'?'Tất cả acc':'ID '+actor,'Chụp trace '+(r.filename||''));
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
async function setAlertChannel(channel){
  try{localStorage.setItem(ALERT_CHANNEL_KEY,channel);}catch(_){}
  try{
    const r=await fetch('/api/alerts',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify({config:{channel}})}).then(x=>x.json());
    alertOverride=r;
    if(!r.ok)showToast('Cảnh báo: '+(r.error||'không rõ'));
    else showToast('Kênh cảnh báo: '+channel+' (chưa cấu hình gửi thật)');
  }catch(e){
    alertOverride={ok:false,error:e.message};
    showToast('Lỗi: '+e.message);
  }
  renderAlerts(lastData?lastData.v2:null);
}
const REASON_LABEL={
  ring_self_recovery_too_close:'Đang tự lùi ra vòng 305 (sát boss quá)',
  ring_self_recovery_too_far:'Đang tự về vòng 305 (xa boss quá)',
  far_scope_backoff:'Đang về đúng vòng 305',
  centre_tap_owner:'Đang lao vào tâm boss rồi bật ra xa',
  stage_auto_rearmed_wave:'Thiên Quan: đã gài lại Tự Vượt trong đợt này',
  stage_auto_maintained_wave:'Thiên Quan: đang giữ Tự Vượt',
  stage_auto_final_wave_armed:'Thiên Quan: đợt cuối, chờ tự lên ải kế',
  stage_auto_rewrite_final_wave:'Thiên Quan: đã kích Tự Vượt lên ải kế',
  stage_auto_overshoot_challenge:'Thiên Quan: tự khiêu chiến ải kế',
  manual_stage_auto_off:'Thiên Quan: Tự Vượt đang tắt tay',quest_first_unfinished_quest:'Chặn TQ/Linh Lung/Phù Văn — làm nhiệm vụ trước',quest_first_unknown_remaining_work:'Chặn TQ/Linh Lung/Phù Văn — chưa rõ còn nhiệm vụ không',quest_first_gate_unavailable:'Chặn TQ/Linh Lung/Phù Văn — cổng nhiệm vụ chưa sẵn',
};
function humanReason(r){
  const t=String(r||'');
  if(REASON_LABEL[t])return REASON_LABEL[t];
  return t.replace(/waiting_priority_tier([123])_([A-Za-z0-9._-]+)/g,'Chờ P$1 · $2 đang giữ quyền')
    .replace(/waiting_priority_clear/g,'Đang giữ quyền')
    .replace(/priority_clear/g,'Đang giữ quyền');
}
const TIER_LABEL={1:'P1 · Tất cả module (xếp theo rank trong P1)',2:'P2 · Daily / boss',3:'P3 · Nền / quà / nâng cấp'}; // 2/3 only for old-build tabs
function tierCounts(c){
  const out={1:{on:0,total:0},2:{on:0,total:0},3:{on:0,total:0}};
  for(const m of c.modules||[]){if(out[m.tier]){out[m.tier].total++;if(m.on)out[m.tier].on++;}}
  return out;
}
function leaseLine(c){
  const leases=c.priority&&c.priority.leases?Object.entries(c.priority.leases):[];
  if(!c.priority)return '<div class="lease-line">⚠ Tab đang chạy bản cũ (chưa có ưu tiên P1) — F5 tab game để nạp bản mới.</div>';
  if(!leases.length)return '';
  const parts=leases.map(([res,l])=>'<b>'+esc(res)+'</b> → <span class="tier p'+esc(l.tier)+'">P'+esc(l.tier)+'</span>'+esc(l.file)+(Number.isFinite(l.expiresInMs)?' (còn '+Math.ceil(l.expiresInMs/1000)+'s)':''));
  return '<div class="lease-line">Đang giữ quyền: '+parts.join(' · ')+'</div>';
}
function contextCard(c){
  const ctx=c.ctx;
  if(!ctx||!ctx.line)return '<div class="ctx-line"><b>Context:</b> ? (context_brain_unavailable — tab build cũ, cần F5)</div>';
  const miss=Array.isArray(ctx.missing)&&ctx.missing.length
    ?' <span class="miss" title="'+esc(ctx.missing.map(m=>m.field+': '+m.reason).join('\\n'))+'">thiếu '+ctx.missing.length+' mục</span>':'';
  const hb=ctx.heartbeat&&ctx.heartbeat.reason&&ctx.heartbeat.reason!=='sampling'
    ?' <span class="miss">heartbeat: '+esc(ctx.heartbeat.reason)+'</span>':'';
  return '<div class="ctx-line"><b>Context:</b> '+esc(ctx.line)+miss+hb+'</div>';
}
function renderRows(actor,list){
  return list.map(m=>{
    const pillText=m.alwaysOn?'LUÔN BẬT':(m.manualOff?'TẮT TAY':(m.on?'BẬT':'TẮT'));
    const ctrl=!m.canToggle
      ?'<span class="pill ro '+(m.on?'on':'off')+'" title="'+(m.alwaysOn?'Skill package chủ cast — luôn bật, hồ sơ cũ không tắt được':'Chỉ xem — API nội bộ, không có bật/tắt')+'">'+pillText+'</span>'
      :'<button class="pill '+(m.on?'on':'off')+'" title="'+(m.manualOff?'Tắt tay trong hồ sơ — cấp ưu tiên không tự bật lại. ':'' )+(m.file?('Ghi hồ sơ '+m.file):'Gọi trực tiếp trong tab')+'" onclick="toggleMod(this,\\''+esc(actor)+'\\',\\''+esc(m.id)+'\\','+(!m.on)+')">'+pillText+'</button>';
    const starred=userPins.has(m.id);
    const starBtn=m.pinned?'':'<button class="star'+(starred?' on':'')+'" title="'+(starred?'Bỏ ghim khỏi Chính':'Ghim lên Chính')+'" onclick="togglePin(\\''+esc(m.id)+'\\')">'+(starred?'★':'☆')+'</button>';
    const tierChip=m.tier?'<span class="tier p'+m.tier+'" title="'+esc(TIER_LABEL[m.tier]||'')+'">P'+m.tier+'</span>':'';
    const lockChip=m.noTouch?'<span class="lock" title="Bảy hệ cấm chạm — chấm đỏ ở đây cố ý để sáng, automation không đụng">🔒 KHÓA</span>':'';
    return '<tr><td class="name" title="'+esc(m.g+(m.file?' · '+m.file:''))+'">'+starBtn+tierChip+esc(m.k)+lockChip+'</td><td class="ctrl">'+ctrl+'</td><td class="reason" title="'+esc(m.r)+'">'+esc(humanReason(m.r)||'—')+'</td></tr>';
  }).join('');
}
function renderOpsLine(){
  const el=document.getElementById('opsLine');if(!el)return;
  const r=lastData,o=r&&r.ops;
  if(!o){el.textContent='⚠ Ops: chưa có snapshot — native host chưa chạy/ghi trên máy này, không kết luận được auto-update.';return;}
  const ageMs=Number.isFinite(o.ageMs)?o.ageMs+Math.max(0,Date.now()-(r.at||Date.now())):null;
  const age=ageMs===null?'tuổi không rõ':ageMs<0?'từ tương lai '+Math.round(-ageMs/1000)+'s (đồng hồ lệch)':'cách đây '+(ageMs<90000?Math.round(ageMs/1000)+'s':Math.round(ageMs/60000)+' phút');
  const h=o.health||{level:'warn',line:'không đọc được health'};
  const bits=['Ops '+(h.level==='ok'?'ổn':h.level==='bad'?'LỖI':'cảnh báo')+': '+h.line,
    'snapshot '+age,
    'auto-update '+(o.autoOptIn===true?'bật':o.autoOptIn===false?'TẮT (kill-switch)':'chưa rõ')];
  if(o.pending)bits.push('chờ duyệt '+o.pending);
  if(o.failed)bits.push('quarantine '+o.failed);
  if(o.lastGitCheck&&o.lastGitCheck.status)bits.push('git check '+o.lastGitCheck.status);
  if(o.spawnError)bits.push('spawn lỗi '+o.spawnError);
  el.textContent=(h.level==='ok'?'':'⚠ ')+bits.join(' · ');
}
function render(){
  const r=lastData;if(!r)return;
  renderOpsLine();
  renderV2();
  const root=document.getElementById('root');
  root.querySelectorAll('.scroll[data-actor]').forEach(el=>{scrollByActor.set(el.dataset.actor,el.scrollTop);});
  const allAct=document.getElementById('allAct');
  const loadedCount=(r.rows||[]).filter(c=>c.loaded!==false).length;
  if(allAct)allAct.classList.toggle('show',r.ok&&loadedCount>=2);
  const alertsEl=document.getElementById('alerts');
  if(!r.ok){
    if(alertsEl){alertsEl.className='alerts';alertsEl.innerHTML='';}
    document.title='✕ KVPV Monitor';
    root.innerHTML='<div class="err">'+esc(r.error)+'</div>';return;
  }
  if(!r.rows.length){
    if(alertsEl){alertsEl.className='alerts';alertsEl.innerHTML='';}
    document.title='(0) KVPV Monitor';
    const d=r.diag||{};
    root.innerHTML='<div class="sub">Chưa thấy nhân vật nào. CDP cổng '+esc(r.cdpPort)+': '+esc(d.targets??'?')+' target, '+esc(d.gamePages??'?')+' tab game. '
      +((d.gamePages||0)===0
        ? 'Không có tab game (play.choingay.vn/1046) trên cổng CDP này — trình duyệt game có thể đang chạy không có --remote-debugging-port, hoặc game mở ở profile/cửa sổ khác. Đóng hết cửa sổ trình duyệt game rồi mở bằng MO_CHROME_CHONG_THROTTLE.bat (Chrome) hoặc MO_EDGE_CHONG_THROTTLE.bat (Edge).'
        : 'Có tab game nhưng chưa đọc được nhân vật — đợi game load xong, F5 tab, và kiểm tra extension đã attach (popup hiện build).')
      +'</div>';return;
  }
  const q=(document.getElementById('q').value||'').trim().toLowerCase();
  const rowsSorted=[...r.rows].filter(c=>/^[1-9]\d{4,24}$/.test(String(c.actor))).sort((a,b)=>String(a.actor).localeCompare(String(b.actor)));
  const actorSel=document.getElementById('actorSel');
  if(actorSel){
    if(rowsSorted.length>=2){
      actorSel.style.display='';
      if(actorFilter!=='all'&&!rowsSorted.some(c=>String(c.actor)===actorFilter))actorFilter='all';
      actorSel.innerHTML='<option value="all">Tất cả nhân vật ('+rowsSorted.length+')</option>'+rowsSorted.map(c=>'<option value="'+esc(c.actor)+'">'+esc((c.name?c.name+' · ':'')+'ID '+c.actor)+'</option>').join('');
      actorSel.value=actorFilter;
    }else{
      actorSel.style.display='none';
      actorFilter='all';
    }
  }
  const visibleRows=actorFilter==='all'?rowsSorted:rowsSorted.filter(c=>String(c.actor)===actorFilter);
  const now=Date.now();
  const alertItems=[];
  let hasCrit=false;
  root.innerHTML=visibleRows.map(c=>{
    const activeCount=Number.isFinite(c.activeCount)?c.activeCount:(c.modules||[]).filter(m=>m.on).length;
    const total=Number.isFinite(c.total)?c.total:(c.modules||[]).length;
    const rk=c.range310;
    const rkText=rk?('Vòng: '+(rk.on?'BẬT':'TẮT')+' · '+(rk.distance!==null&&rk.distance!==undefined?rk.distance:'? (distance_unknown)')+'/'+(rk.goal!==null&&rk.goal!==undefined?rk.goal:'? (goal_unknown)')):'Vòng: ? (range_keeper_unknown)';
    const rkCls=rk?(rk.on?'ok':'off'):'';
    const rkTitle=rk&&rk.reason?(' title="'+esc(rk.reason)+'"'):'';
    const th=c.skillPackage;
    const thBadge=th?'<span class="badge '+(th.on?'ok':'off')+'"'+(th.reason?' title="'+esc(th.reason)+'"':'')+'>Skill Package: '+(th.on?'BẬT':'TẮT')+(th.casts!==null?' · '+th.casts:'')+(th.ready!==null?' · TH '+th.ready+'/'+(th.minDur?th.minDur+'ms':'--'):'')+'</span>':'';
    let stallSec=0;
    if(th&&th.casts!==null&&Number.isFinite(c.targetHpPct)&&!c.isDead&&!c.eventHold){
      const prev=castWatch.get(c.actor);
      if(!prev||th.casts!==prev.casts){castWatch.set(c.actor,{casts:th.casts,at:now});}
      else if(now-prev.at>=30000){
        stallSec=Math.round((now-prev.at)/1000);
        alertItems.push((c.name||('ID '+c.actor))+': chậm cast '+stallSec+'s');
      }
    }else{castWatch.delete(c.actor);}
    const fh=c.freezeHeal,fhState=String(fh?.state||''),pf=c.perf;
    // One health badge: gameplay stall (freeze-heal) + frame-budget stall
    // (renderer) + cast slowdown, deduped into a single line.
    const drift=Number(pf?.probeDrift)||0;
    const frameStall=drift>=250||Number(pf?.level)>=2;
    const gameStall=fh&&fhState&&!['healthy','idle','starting','stopped'].includes(fhState);
    const healthBits=[];
    if(frameStall)healthBits.push('render level '+(pf?.level||0)+' drift '+Math.round(drift)+'ms');
    if(gameStall)healthBits.push('Đơ '+fhState+(fh.idleMs>0?' '+Math.round(fh.idleMs/1000)+'s':''));
    if(stallSec)healthBits.push('Chậm cast '+stallSec+'s');
    const healthBadge=healthBits.length
      ?'<span class="badge '+(frameStall||fhState==='map_frozen'||fhState==='error'?'off':'warn')+'" title="'+esc(healthBits.join(' · ')+(fh?.nativeCasts!==undefined?' · cast thật '+fh.nativeCasts+' / watchdog '+fh.healCasts:'')+(fh?.lastError?' · '+fh.lastError:'')+(pf?' · frame '+pf.frameCount+' · '+(pf.coalesced||0)+' coalesced':''))+'">'+esc(healthBits.join(' · '))+'</span>'
      :'';
    if(frameStall)alertItems.push((c.name||('ID '+c.actor))+': renderer đình trệ (drift '+Math.round(drift)+'ms)');
    if(gameStall)alertItems.push((c.name||('ID '+c.actor))+': đơ '+fhState+' '+(fh.idleMs>0?Math.round(fh.idleMs/1000)+'s':''));
    if(c.isDead){hasCrit=true;alertItems.push((c.name||('ID '+c.actor))+': ĐÃ CHẾT');}
    else if(Number.isFinite(c.hpPct)&&c.hpPct<=30){hasCrit=true;alertItems.push((c.name||('ID '+c.actor))+': HP thấp '+c.hpPct+'%');}
    const errCount=Array.isArray(c.initErrors)?c.initErrors.length:0;
    if(errCount){hasCrit=true;alertItems.push((c.name||('ID '+c.actor))+': '+errCount+' lỗi init');}
    if(c.buildId&&r.latestBuildId&&c.buildId!==r.latestBuildId)alertItems.push((c.name||('ID '+c.actor))+': bản cũ #'+c.buildId+' (đĩa #'+r.latestBuildId+', tab sẽ tự tải lại để nạp)');
    const hpBadge=c.isDead
      ?'<span class="badge off">ĐÃ CHẾT</span>'
      :(Number.isFinite(c.hpPct)?'<span class="badge '+(c.hpPct<=30?'off':(c.hpPct<=65?'warn':'ok'))+'">HP '+c.hpPct+'%</span>':'');
    const bossBadge=Number.isFinite(c.targetHpPct)?'<span class="badge boss">Boss '+c.targetHpPct+'%</span>':'';
    const evBadge=c.eventHold?'<span class="badge warn" title="KVPV_EVENT_PRIORITY đang giữ ưu tiên">Event: '+esc(c.eventHold)+'</span>':'';
    const errBadge=errCount?'<span class="badge off" title="'+esc(c.initErrors.join('\\n'))+'">'+errCount+' lỗi init</span>':'';
    const badges=[
      c.degraded?'<span class="badge warn" title="Đọc status nặng bị timeout; tab vẫn kết nối, chỉ hiện thông tin nhẹ">kết nối nhẹ · status timeout</span>':'',
      '<span class="badge map">'+esc(c.map||'? (map_unknown)')+'</span>',
      c.tqStage?'<span class="badge map">'+esc(c.tqStage)+'</span>':'',
      (function(){const L=c.tqLoop;if(!L)return '';
        const rounds=Math.min(L.stages,L.exits);
        const tip='Vòng TQ: '+rounds+' xong · '+L.stages+' ải xong · '+L.exits+' lần thoát · '+L.enters+' lần vào · latch gỡ '+L.latchClears+' · '+L.reason;
        return '<span class="badge loop'+(L.inside?' on':'')+'" title="'+esc(tip)+'">↻ '+rounds+'</span>';})(),
      c.dailyJob?'<span class="badge" title="KVPV_DAILY đang chạy">Daily: '+esc(c.dailyJob)+'</span>':'',
      c.redDotPending?'<span class="badge" title="KVPV_RED_DOT_MODULE đang xử lý">Chấm đỏ: '+esc(c.redDotPending)+'</span>':'',
      (c.buildId&&r.latestBuildId&&c.buildId!==r.latestBuildId)
        ?'<span class="badge warn" title="Tab chạy bản cũ — F5 tab game để nạp #'+esc(r.latestBuildId)+'">⚠ bản cũ #'+esc(c.buildId)+' → #'+esc(r.latestBuildId)+' · F5</span>':'',
      '<span class="badge '+rkCls+'"'+rkTitle+'>'+esc(rkText)+'</span>',
      (Number.isFinite(c.askGapMs)&&c.askGapMs!==100)?'<span class="badge" title="KVPV_ASK_GAP_MS">Gap '+c.askGapMs+'ms</span>':'',
      thBadge,
      (function(){const P=c.pkgInfo;if(!P||!P.basicIds.length||!P.thIds.length)return '';
        const bad=P.cadence!==2||!P.cooldownZero||P.rejectBackoff!==0||P.basicBias!==0;
        const tip='Gói skill: '+P.basicIds.length+' thường ['+P.basicIds.join(',')+'] + '+P.thIds.length+' TH ['+P.thIds.join(',')+'] · 1 thường / 1 TH · cadence '+P.cadence+' (weave '+P.weave+') · bias '+P.basicBias+' · damageFirst '+(P.damageFirst?'BẬT':'TẮT')+' · cooldown TH '+(P.cooldownZero?'TẮT':'BẬT')+' · basic khi TH hồi '+P.cooldownFills+' · backoff '+P.rejectBackoff+' · strict '+(P.strict?'BẬT':'TẮT')+' · '+(P.healthy?'healthy':'drift');
        return '<span class="badge'+(bad?' warn':'')+'" title="'+esc(tip)+'">⟳ '+P.basicIds.length+'+'+P.thIds.length+'</span>';
      })(),
      healthBadge,
      c.schedulerPill?'<span class="badge '+(c.schedulerPill.cls==='ok'?'ok':c.schedulerPill.cls==='off'?'off':'warn')+'" title="'+esc(c.schedulerPill.title||'')+'">'+esc(c.schedulerPill.text)+'</span>':'',
      hpBadge,
      bossBadge,
      '<span class="badge">'+activeCount+'/'+total+' đang BẬT</span>',
      (function(){const tc=tierCounts(c);const tt=c.priority&&c.priority.tiers?c.priority.tiers:null;
        return [1,2,3].filter(t=>t===1||tc[t].total>0).map(t=>'<span class="badge" title="'+esc(TIER_LABEL[t])+(tt?' · tổng '+tt[t]+' module trong cấp':'')+'"><span class="tier p'+t+'">P'+t+'</span>'+tc[t].on+'/'+tc[t].total+' BẬT</span>').join('');})(),
      evBadge,
      c.nightTqOnly?'<span class="badge night">Đêm chỉ TQ</span>':'',
      errBadge,
      c.loaded===false?'<span class="badge warn">CHƯA NẠP KVPV</span>':''
    ].filter(Boolean).join('');
    const list=(c.modules||[]).filter(m=>{
      if(filterMode==='toggle'&&!m.canToggle)return false;
      if(filterMode==='on'&&!m.on)return false;
      if(filterMode==='off'&&m.on)return false;
      if(q&&!(m.k+' '+m.g+' '+m.r).toLowerCase().includes(q))return false;
      return true;
    });
    const tcAll=tierCounts(c);
    const byPin=(a,b)=>((b.pinned||userPins.has(b.id))?1:0)-((a.pinned||userPins.has(a.id))?1:0);
    const tierSection=t=>{
      const rows=list.filter(m=>m.tier===t).sort(byPin);
      if(!rows.length&&!tcAll[t].total)return '';
      const head=esc(TIER_LABEL[t])+' <span class="cnt">· '+tcAll[t].on+'/'+tcAll[t].total+' BẬT'+(rows.length!==tcAll[t].total?' · hiện '+rows.length:'')+'</span>';
      const body='<table>'+(rows.length?renderRows(c.actor,rows):'<tr><td class="reason">Không có module nào trong cấp này khớp bộ lọc.</td></tr>')+'</table>';
      // All P1 now; a P3 section only appears for an old-build tab and folds away.
      if(t===3)return '<details class="other"'+((q||openOthers.has(c.actor))?' open':'')+' ontoggle="onOtherToggle(\\''+esc(c.actor)+'\\',this.open)"><summary>'+head+'</summary>'+body+'</details>';
      return '<div class="sec-title">'+head+'</div>'+body;
    };
    const unranked=list.filter(m=>!m.tier).sort(byPin);
    // Internal APIs are diagnostics only: one folded line, opened by search.
    // Old-build tabs have no tiers at all, so their rows stay a plain table
    // under the F5 warning instead of vanishing into the fold.
    const unrankedHtml=!unranked.length?''
      :!c.priority?'<div class="sec-title">Module <span class="cnt">· '+unranked.filter(m=>m.on).length+'/'+unranked.length+' BẬT</span></div><table>'+renderRows(c.actor,unranked)+'</table>'
      :'<details class="other"'+(q?' open':'')+'><summary>API nội bộ · '+unranked.filter(m=>m.on).length+'/'+unranked.length+' BẬT (chỉ xem — không cần bật/tắt)</summary><table>'+renderRows(c.actor,unranked)+'</table></details>';
    const mainHtml=[1,2,3].filter(t=>t===1||tcAll[t].total>0).map(tierSection).join('')+unrankedHtml;
    const otherHtml='';
    const standoffBtn=rk&&rk.canToggleStandoff?'<button class="qbtn" title="Đổi tầm giữ vòng xa (305 ↔ 240)" onclick="toggleMod(this,\\''+esc(c.actor)+'\\',\\'standoff310\\','+(!rk.standoff310)+')">'+(rk.standoff310?'305→240':'240→305')+'</button>':'';
    // Only draw the self-firing switch when the tab actually reports auto state,
    // otherwise an old build would accept configure({auto:true}) and do nothing.
    const autoBtn=c.skill?.auto?'<button class="skbtn auto'+(c.skill.auto.on?' on':'')+'" title="Tự gọi press() liên tục theo cooldown native (không lưu qua F5)" onclick="toggleMod(this,\\''+esc(c.actor)+'\\',\\'skillauto\\','+(!c.skill.auto.on)+')">TỰ</button>':'';
    const skillBar=c.loaded===false||!c.skill||c.skill.api!==true?'':'<div class="skillbar"><span class="sk-lab" title="Gọi KVPV_SKILL_HOTKEY.press() trong tab — không dùng bàn phím">Chiêu</span>'
      +'<button class="skbtn" title="Basic 1 (8001)" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'Digit1\\')">1</button>'
      +'<button class="skbtn" title="Basic 2 (8002)" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'Digit2\\')">2</button>'
      +'<button class="skbtn" title="Basic 3 (8003)" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'Digit3\\')">3</button>'
      +'<button class="skbtn" title="Basic 4 (8004)" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'Digit4\\')">4</button>'
      +'<button class="skbtn" title="Basic 5 (8005)" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'Digit5\\')">5</button>'
      +'<button class="skbtn q" title="Tuyệt Học đang hồi xong" onclick="pressSkill(this,\\''+esc(c.actor)+'\\',\\'KeyQ\\')">Q</button>'
      +autoBtn
      +'<span class="sk-state" title="apiSent / apiBlocked · lý do lần cuối">'+(c.skill.sent||0)+'/'+(c.skill.blocked||0)+(c.skill.reason?' · '+esc(c.skill.reason):'')+(c.skill.auto&&c.skill.auto.on?' · tự '+(c.skill.auto.casts||0):'')+'</span>'
      +'</div>';
    const actions=c.loaded===false?'':'<div class="qact">'
      +'<button class="qbtn tq" onclick="runPreset(this,\\''+esc(c.actor)+'\\',\\'tq_only\\',\\'Chỉ Thiên Quan\\')">Chỉ Thiên Quan</button>'
      +'<button class="qbtn act" onclick="runPreset(this,\\''+esc(c.actor)+'\\',\\'activities_on\\',\\'Bật lại hoạt động\\')">Bật lại hoạt động</button>'
      +'<button class="qbtn off" title="Stop mọi module + tắt singularity cast + giữ vòng 305/310" onclick="runPreset(this,\\''+esc(c.actor)+'\\',\\'all_off\\',\\'Tắt tất cả\\')">Tắt tất cả</button>'
      +'<button class="qbtn act" title="Bật lại toàn bộ module trong hồ sơ" onclick="runPreset(this,\\''+esc(c.actor)+'\\',\\'all_on\\',\\'Bật tất cả\\')">Bật tất cả</button>'
      +standoffBtn
      +'<button class="qbtn" title="Sửa ngay đơ cast / treo map (dùng API của module sở hữu)" onclick="healNow(this,\\''+esc(c.actor)+'\\')">Sửa đơ</button>'
      +'<button class="qbtn" title="Rã Phù Văn thủ công (rp63) — tiêu vật phẩm, guard rune thần giữ nguyên, hỏi xác nhận trước" onclick="runRedDot63(this,\\''+esc(c.actor)+'\\')">Rã Phù Văn (rp63)</button>'
      +'<button class="qbtn" title="Copy JSON trạng thái nhân vật" onclick="copySnapshot(\\''+esc(c.actor)+'\\')">Copy</button>'
      +'<button class="qbtn" title="Chụp trace 1 click: tải + copy JSON đã ẩn thông tin nhạy cảm" onclick="captureTrace(this,\\''+esc(c.actor)+'\\')">Chụp trace</button>'
      +'</div>';
    return '<div class="card">'
      +'<div class="card-head"><div class="who"><strong>'+esc(c.name||'Nhân vật')+'</strong><span class="aid">ID '+esc(c.actor)+'</span></div>'+actions+'</div>'
      +'<div class="badges">'+badges+'</div>'
      +leaseLine(c)
      +contextCard(c)
      +(c.noTouchLabel?'<div class="notouch-line">🔒 7 hệ khóa, không đụng: '+esc(c.noTouchLabel)+'</div>':'')
      +skillBar
      +'<div class="scroll" data-actor="'+esc(c.actor)+'">'+mainHtml+otherHtml+'</div>'
      +'</div>';
  }).join('');
  root.querySelectorAll('.scroll[data-actor]').forEach(el=>{
    const prev=scrollByActor.get(el.dataset.actor);
    if(prev)el.scrollTop=prev;
  });
  if(alertsEl){
    if(alertItems.length){
      alertsEl.className='alerts show'+(hasCrit?' crit':'');
      alertsEl.innerHTML='<strong>Cảnh báo ('+alertItems.length+'):</strong> '+alertItems.map(t=>'<span>'+esc(t)+'</span>').join(' · ');
      const sig=alertItems.join('|');
      if(soundOn&&hasCrit&&sig!==lastAlertSig)beepAlert();
      lastAlertSig=sig;
    }else{
      alertsEl.className='alerts';
      alertsEl.innerHTML='';
      lastAlertSig='';
    }
  }
  document.title=(alertItems.length?'⚠ ('+alertItems.length+') ':'('+rowsSorted.length+') ')+'KVPV Monitor';
}
async function refresh(manual){
  if(inFlight)return;
  inFlight=true;
  const btn=document.getElementById('refreshBtn');
  if(manual&&btn)btn.disabled=true;
  try{
    lastData=await fetch('/api/status').then(x=>x.json());
    collectHealthSample();
    if(lastData?.ok)trackChanges(lastData.rows);
    if(autoRefresh)nextRefreshAt=Date.now()+intervalMs;
    updateMeta();
    render();
  }catch(e){document.getElementById('meta').textContent='Lỗi: '+e.message;if(autoRefresh)nextRefreshAt=Date.now()+intervalMs;}
  finally{inFlight=false;if(manual&&btn)btn.disabled=false;}
}
document.addEventListener('keydown',e=>{
  const inp=document.getElementById('q');
  if(e.key==='/'&&document.activeElement!==inp){e.preventDefault();inp.focus();inp.select();}
  else if(e.key==='Escape'&&document.activeElement===inp){inp.value='';inp.blur();render();}
  else if((e.key==='r'||e.key==='R')&&document.activeElement!==inp&&!e.ctrlKey&&!e.metaKey&&!e.altKey){refresh(true);}
});
// Live View client: off by default, zero cost until enabled. Frame loop
// is self-paced (next capture scheduled only after the previous response
// returns, so captures never stack) and stops while the monitor tab is
// hidden; console polls by sequence number and keeps at most 500 lines.
const lv={on:false,paused:false,intervalMs:1000,quality:'medium',qualityLabel:'',tabId:'',entries:[],since:0,frameTimer:null,consoleTimer:null,frameInFlight:false,frameAt:0};
async function lvApi(payload){
  return fetch('/api/liveview',{method:'POST',headers:{'Content-Type':'application/json','X-KVPV-Token':KVPV_TOKEN},body:JSON.stringify(payload)}).then(x=>x.json());
}
function lvSetStatus(text){const el=document.getElementById('lvStatus');if(el)el.textContent=text;}
function lvFrameMeta(){
  const el=document.getElementById('lvFrameMeta');if(!el)return;
  if(!lv.frameAt){el.textContent='';return;}
  const age=Math.max(0,Math.round((Date.now()-lv.frameAt)/1000));
  el.textContent='Ảnh chụp lúc '+new Date(lv.frameAt).toLocaleTimeString('vi-VN')+' · tuổi ảnh '+age+'s'+(lv.qualityLabel?' · chất lượng '+lv.qualityLabel:'')+(lv.paused?' · đang tạm dừng chụp':'')+(document.hidden?' · tab monitor đang ẩn, đã dừng chụp':'');
}
async function lvLoadTabs(){
  const r=await lvApi({action:'tabs'});
  const sel=document.getElementById('lvTabSel');
  const tabs=(r&&r.tabs)||[];
  if(sel){
    sel.innerHTML=tabs.length?tabs.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title||'Tab game')+'</option>').join(''):'<option value="">không thấy tab game</option>';
    if(lv.tabId&&tabs.some(t=>t.id===lv.tabId))sel.value=lv.tabId;
    lv.tabId=sel.value||'';
  }
  if(r&&r.error)lvSetStatus(r.error);
  return tabs;
}
async function lvStart(){
  const r=await lvApi({action:'start',tabId:lv.tabId});
  if(r&&r.tabId)lv.tabId=r.tabId;
  lvSetStatus(r&&r.connected?('Đang xem: '+(r.tabTitle||'tab game')):((r&&r.error)||'Chưa nối được tab game.'));
  return r;
}
async function lvFrameLoop(){
  if(!lv.on)return;
  if(document.hidden||lv.paused){lvFrameMeta();lv.frameTimer=setTimeout(lvFrameLoop,500);return;}
  if(lv.frameInFlight){lv.frameTimer=setTimeout(lvFrameLoop,200);return;}
  lv.frameInFlight=true;
  try{
    const r=await lvApi({action:'frame',intervalMs:lv.intervalMs,paused:lv.paused,hidden:document.hidden,quality:lv.quality});
    if(r&&r.frame){
      const img=document.getElementById('lvFrame'),empty=document.getElementById('lvFrameEmpty');
      if(img){img.src='data:image/jpeg;base64,'+r.frame;img.style.display='block';}
      if(empty)empty.style.display='none';
      if(r.frameAt)lv.frameAt=r.frameAt;
      if(r.quality)lv.qualityLabel=r.quality+(r.jpegQuality?' q'+r.jpegQuality:'')+(r.qualityDowngraded?' (tự hạ vì nhịp nhanh/ảnh lớn)':'');
    }
    if(r&&r.error)lvSetStatus(r.error);
    else if(r&&r.connected)lvSetStatus('Đang xem: '+(r.tabTitle||'tab game'));
    lvFrameMeta();
  }catch(e){lvSetStatus('Lỗi Live View: '+e.message);}
  finally{lv.frameInFlight=false;}
  if(lv.on)lv.frameTimer=setTimeout(lvFrameLoop,lv.intervalMs);
}
async function lvConsoleLoop(){
  if(!lv.on)return;
  if(!document.hidden){
    try{
      const r=await lvApi({action:'console',since:lv.since});
      const fresh=(r&&r.entries)||[];
      if(fresh.length){
        lv.entries=lv.entries.concat(fresh).slice(-500);
        lv.since=fresh[fresh.length-1].seq;
        lvRenderConsole();
      }
      if(r&&r.error&&!r.connected)lvSetStatus(r.error);
    }catch(_){}
  }
  if(lv.on)lv.consoleTimer=setTimeout(lvConsoleLoop,1000);
}
function lvRenderConsole(){
  const box=document.getElementById('lvConsole');if(!box)return;
  const levels={log:document.getElementById('lvLvlLog')?.checked,warn:document.getElementById('lvLvlWarn')?.checked,error:document.getElementById('lvLvlError')?.checked};
  const kw=(document.getElementById('lvKeyword')?.value||'').trim().toLowerCase();
  const showGame=document.getElementById('lvShowGame')?.checked===true;
  const shown=lv.entries.filter(e=>(showGame||!e.noise)&&levels[e.level]!==false&&(!kw||String(e.text||'').toLowerCase().includes(kw)));
  box.innerHTML=shown.length?shown.map(e=>'<div class="lv-'+esc(e.level)+'"><span class="lv-time">['+esc(new Date(e.at).toLocaleTimeString('vi-VN'))+']</span> '+esc(e.level.toUpperCase())+' '+esc(e.text)+'</div>').join(''):'<div class="lv-time">Không có dòng nào khớp bộ lọc.</div>';
  if(document.getElementById('lvAutoScroll')?.checked)box.scrollTop=box.scrollHeight;
}
function lvClearConsole(){lv.entries=[];lvRenderConsole();}
function lvSetInterval(v){lv.intervalMs=[500,1000,2000,5000].includes(Number(v))?Number(v):1000;}
function lvSetQuality(v){lv.quality=['low','medium','high'].includes(v)?v:'medium';}
function lvDebugActor(){const sel=document.getElementById('v2ActorSel');return sel&&sel.value?sel.value:'*';}
async function lvDebugPackage(btn){
  if(btn)btn.disabled=true;
  lvSetStatus('Đang đóng gói debug (chụp ảnh nét + console + trace + sự cố)…');
  try{
    const r=await lvApi({action:'debug',actor:lvDebugActor()});
    if(!r||!r.ok||!r.package)throw new Error((r&&r.error)||'Không tạo được gói debug');
    const blob=new Blob([JSON.stringify(r.package,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=r.filename||'kvpv-debug.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    lvSetStatus('Đã tải '+(r.filename||'gói debug')+' — gửi file này cho Muse để debug.');
  }catch(e){lvSetStatus('Lỗi gói debug: '+e.message);}
  finally{if(btn)btn.disabled=false;}
}
async function lvCopySummary(btn){
  if(btn)btn.disabled=true;
  try{
    const r=await lvApi({action:'summary',actor:lvDebugActor()});
    if(!r||!r.ok||!r.summary)throw new Error((r&&r.error)||'Không tạo được tóm tắt');
    try{await navigator.clipboard.writeText(r.summary);lvSetStatus('Đã copy tóm tắt debug — dán vào chat cho Muse.');}
    catch(_){window.prompt('Copy tóm tắt debug:',r.summary);}
  }catch(e){lvSetStatus('Lỗi tóm tắt: '+e.message);}
  finally{if(btn)btn.disabled=false;}
}
function lvTogglePause(btn){
  lv.paused=!lv.paused;
  if(btn){btn.textContent=lv.paused?'Tiếp tục chụp':'Tạm dừng chụp';btn.classList.toggle('paused',lv.paused);}
  lvFrameMeta();
}
async function lvSwitchTab(){
  const sel=document.getElementById('lvTabSel');
  lv.tabId=sel?sel.value:'';
  lv.entries=[];lv.since=0;lv.frameAt=0;lvRenderConsole();
  if(lv.on)await lvStart();
}
async function lvTogglePanel(btn){
  lv.on=!lv.on;
  if(btn){btn.textContent=lv.on?'Tắt Live View':'Bật Live View';btn.classList.toggle('active',lv.on);}
  const pauseBtn=document.getElementById('lvPauseBtn');if(pauseBtn)pauseBtn.disabled=!lv.on;
  if(lv.on){
    lvSetStatus('Đang nối tab game…');
    try{await lvLoadTabs();await lvStart();}catch(e){lvSetStatus('Lỗi Live View: '+e.message);}
    lvFrameLoop();lvConsoleLoop();
  }else{
    clearTimeout(lv.frameTimer);clearTimeout(lv.consoleTimer);
    lvSetStatus('Đang tắt — không chụp, không nghe console khi panel tắt.');
    try{await lvApi({action:'stop'});}catch(_){}
  }
}
document.addEventListener('visibilitychange',()=>{if(lv.on)lvFrameMeta();});
initPrefsUI();refresh(false);
</script></body></html>`;

const JSON_HEADERS = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff'
});

function reject(res, guardError) {
  res.writeHead(guardError.status, JSON_HEADERS);
  res.end(JSON.stringify({ ok: false, error: guardError.error }));
}

// Coalesce /api/status: each call runs EVAL_EXPR (231 module status() reads)
// over CDP on every game tab (~0.5 s, ~117 KB). A short cache keeps multiple
// monitor tabs / rapid refreshes from hammering the game main thread.
let statusCache=null,statusInFlight=null;const STATUS_CACHE_MS=4000;
async function cachedPollCharacters(){
  if(statusCache&&Date.now()-statusCache.at<STATUS_CACHE_MS)return statusCache.data;
  if(statusInFlight)return statusInFlight;
  statusInFlight=pollCharacters().then(data=>{statusCache={at:Date.now(),data};return data;})
    .finally(()=>{statusInFlight=null;});
  return statusInFlight;
}
const server = http.createServer(async (req, res) => {
  const pathname = String(req.url || '').split('?')[0];
  const hostError = guard.checkHost(req, PORT);
  if (hostError) { reject(res, hostError); return; }
  if (req.method === 'POST') {
    const postError = guard.checkPost(req, PORT);
    if (postError) { reject(res, postError); return; }
  }
  if (pathname === '/api/status' && req.method === 'GET') {
    const data=await cachedPollCharacters(); // cache stamped after the CDP poll; one shared in-flight sweep
    const status={...data,ops:readOpsStatus()};
    status.v2=buildV2Panels(status);
    res.writeHead(200, JSON_HEADERS);
    res.end(JSON.stringify(status));
    return;
  }
  if (pathname === '/api/trace' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const data=await cachedPollCharacters();
      const status={...data,ops:readOpsStatus()};
      const out = buildTraceResponse(status, body.actor);
      res.writeHead(out.ok ? 200 : out.notFound ? 404 : 400, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/scheduler' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const out = await controlScheduler(body.actor, body.action, body.preset);
      res.writeHead(out.invalid ? 400 : 200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/alerts' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const data=await cachedPollCharacters();
      const status={...data,ops:readOpsStatus()};
      const out = evaluateAlerts(status, body.config);
      res.writeHead(out.invalid ? 400 : 200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/liveview' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const needsStatus = body && (body.action === 'debug' || body.action === 'summary');
      const status = needsStatus ? { ...(await cachedPollCharacters()), ops: readOpsStatus() } : undefined;
      const out = await handleLiveView(body, status);
      res.writeHead(out.invalid ? 400 : 200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/toggle' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      if (typeof body.enable !== 'boolean') throw Error('enable must be boolean');
      const out = await toggleModule(body.actor, body.id, body.enable);
      res.writeHead(200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/heal' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const out = await healActor(body.actor);
      res.writeHead(200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/skill' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const out = await pressActorSkill(body.actor, body.code);
      res.writeHead(200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/reddot-manual' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      // Only rp63 exists on this route; any other id is a client bug or a
      // probe, never forwarded to runManual.
      if (body.id !== undefined && body.id !== RED_DOT_MANUAL_ID) throw Error('Chỉ hỗ trợ Rã Phù Văn (rp63)');
      const out = await redDotManual(body.actor);
      res.writeHead(200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (pathname === '/api/preset' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const out = await applyPreset(body.actor, body.preset);
      res.writeHead(200, JSON_HEADERS);
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, JSON_HEADERS);
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "frame-ancestors 'none'", 'Cross-Origin-Resource-Policy': 'same-origin', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    res.end(guard.embedToken(HTML));
    return;
  }
  res.writeHead(404, JSON_HEADERS);
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

if (require.main === module) {
  server.on('error', (e) => { console.error('[KVPV Monitor] Không mở được cổng ' + PORT + ': ' + e.message + ' (cổng đang bị process khác chiếm?)'); process.exitCode = 1; });
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[KVPV Monitor] http://127.0.0.1:${PORT} (CDP port ${CDP_PORT})`);
  });
}

// Bridge (bridge/server.cjs) reuses these frozen expressions and control paths
// instead of duplicating CDP logic. Exporting them changes no monitor behavior.
module.exports = {
  isCandidatePage, isLocalCdpWs, parseBrowserVersion, cdpErrorMessage, server, guard,
  CDP_PORT, PRESET_DEFS, EVAL_EXPR,
  fetchJson, evalExprInTab, pollCharacters, cachedPollCharacters, runInActorTab,
  toggleModule, applyPreset, pressActorSkill, healActor, redDotManual, RED_DOT_MANUAL_ID,
  overBudgetBaseline, buildAllOffExpr, buildToggleExpr, buildProfilePushExpr, buildHealExpr, buildSkillExpr, buildPresetExpr, buildRedDotManualExpr, readLatestBuildId, readOpsStatus, normalizeScheduler, schedulerPill, applyProfileState, NO_TOUCH_FILE, NO_TOUCH_LABEL,
  buildV2Panels, buildTraceResponse, redactTrace, localRedact, controlScheduler, buildSchedulerExpr, resolveSchedulerConfig, normalizeSchedulerConfig, normalizeSchedulerFull, evaluateAlerts, SCHEDULER_PRESETS, ALERT_CHANNELS,
  liveView, handleLiveView, listLiveTabs, buildDebugPackage
};
