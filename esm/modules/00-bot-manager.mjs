/* KVPV V1 - internal manager bot.
 * Chuyên gia đăng ký vai trò hẹp; manager chỉ phân việc và chống quá tải.
 * Không gọi combat(), selectSkill(), moveTo(), RPC, không chọn target, không giữ lane.
 * Không tạo timer; hết hạn được dọn lazily khi delegate/status/finish được gọi.
 */
'use strict';
const W = globalThis;
const MAX_ROLES = 24;
const MAX_HISTORY = 24;
const STALE_MS = 30000;
const MAX_OWNS = 12;
const MAX_KIND = 160;
const registry = new Map();
const inflight = new Map();
const counters = {accepted: 0, rejected: 0, completed: 0, failed: 0, stale: 0};
let seq = 0;
let history = [];
function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}
function kindOf(task) {
  const kind = typeof task === 'string' ? task : task?.kind;
  return typeof kind === 'string' && kind.trim() ? kind.trim().slice(0, MAX_KIND) : '';
}
function ownsOf(spec) {
  if (!Array.isArray(spec.owns)) return [];
  return spec.owns.filter(value => typeof value === 'string' && value.trim())
    .slice(0, MAX_OWNS).map(value => value.trim().slice(0, MAX_KIND));
}
function snapshot(spec) {
  return {id: spec.id, role: spec.role, owns: [...spec.owns], capacity: spec.capacity,
    minIntervalMs: spec.minIntervalMs, active: spec.active, done: spec.done,
    failed: spec.failed, rejected: spec.rejected, registeredAt: spec.registeredAt};
}
function record(entry) {
  history.push({at: Date.now(), ...entry});
  if (history.length > MAX_HISTORY) history.splice(0,history.length-MAX_HISTORY);
}
function expireStale(now) {
  for (const [taskId, item] of inflight) {
    if (now - item.startedAt < STALE_MS) continue;
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    inflight.delete(taskId);
    counters.stale++;
    record({taskId, by: item.id, role: item.role, kind: item.kind, ok: false, reason: 'stale'});
  }
}
// --- Module priority tiers (Abigail, 2026-12-15) ---------------------------
// Every module belongs to exactly one tier so enabling ALL modules cannot
// conflict: P1 safety / timed events / combat / movement owns shared
// resources first, P2 daily / boss progression next, P3
// background rewards / upgrades / scans last. Unknown files fail safe to
// P3. Manual profile off always wins: tiers order work, they never start
// a module the user turned off, and the seven no-touch systems stay locked
// in their own handlers regardless of tier.
const MODULE_TIERS = Object.freeze({
  1: Object.freeze([
    '00-account-policy.js','00-boss-recovery.js','00-bot-manager.js','00-daily-clock.js','00-native-adapter.js',
    '00-far-scope.js','00-manual-entry-policy.js','00-material-reserve.js','00-preflight.js',
    '00-skill-async-observer.js','00-skill-pacing.js','00-spending-policy.js','00-thienquan-scope.js',
    '00-tq-basic-profile.js','01-parallel-actions.js','01-quest-priority.js','02-scene.js','03-daily-core.js','06-range.js',
    '07-hitrun-compat.js','07-tuyet-hoc.js','08-range-evidence.js','09-combat-engine.js',
    '09-modes.js','09-range-keeper310.js','09-tq-ma-than.js','11-auto-tianquan.js',
    '12-basic-outside.js','13-transform-skills.js','16-phu-van-th.js','17-linh-lung-th.js','20-daily-trial.js',
    '18-supervisors.js','22-confirm-popups.js','32-combat-stall.js','32-xa-menh-lv2-cd0.js',
    '43-context-brain.js','44-red-navigator.js','50-companion-combat.js','51-demon-king-recovery.js','59-road-cadence.js',
    '62-event-priority.js','71-kiem-khieu-basic.js','86-xianfu-tasks.js','88-lilian-team-rewards.js','71-kiem-khieu.js','72-desktop-control.js',
    '73-frame-click.js','74-tien-ton-native-auto.js','75-dragon-boat-auto.js','79-mathan-rage.js',
    '82-move-visual99.js','83-movement-observer.js','84-basic310-universal.js','86-dinh-cao-basic-combo.js',
    '90-self-invincibility.js','93-freeze-heal.js','99-manual-entry.js',
    // Daily activities are P1 (Abigail 2026-12-19): everything that
    // resets/runs daily outranks background upgrades and scans.
    '14-eight-floor.js','15-honor-targets.js','16-strongest-team.js','23-beast-island.js',
    '24-summon-boss.js','25-rune-boss.js','34-co-bao-native.js','48-guild-boss.js',
    '49-adventure.js','55-crystal-capture.js','58-idle-daily.js','63-peak-completion.js',
    '65-marry-arena.js','79-honghoang-map-ready.js','80-diet-tho-hao-auto.js','85-le-hoi-khu-thu-boss.js',
    '86-tien-duyen-dai-chien.js','99-z-pb-boss-daily.js','31-cuu-tieu-lenh.js','41-season-rewards.js',
    '56-free-treasure.js','57-free-daily-bag.js','60-quiz-auto.js','61-peak-chest.js',
    '64-eight-chest.js','66-pet-travel.js','67-login-streak.js','68-festival-free.js',
    '69-marry-rewards.js','70-four-worship.js','89-free-daily-sign.js','91-free-tq-rewards.js',
  ]),
  2: Object.freeze([
    '03-timeline.js',
    '04-engine.js','05-event-manager.js','09-boss-unified.js',
    '38-reborn-executors.js',
    '45-monster-plate.js','46-team-coordinator.js','47-boss-team.js',
    '62-resume-stage.js',
  ]),
  3: Object.freeze([
    // Red-dot demoted to P3 (Abigail 2026-12-19): its scan/dispatch load
    // was causing lag; daily/quest/cast work outranks it now.
    '01-red-dot-module.js',
    '00-boss-session.js','00-combat-metrics.js','00-territory-loot.js','10-experimental-boost.js',
    '19-account-features.js','21-quick-use.js','26-fabao-fast.js','27-craft-low.js',
    '28-appearance-auto.js','29-quest-goals.js','30-tienvi-goals.js',
    '31-four-async-scans.js','31-map-task-radar.js','31-skill-rewards.js','33-progress-planner.js',
    '34-fabao-treasure.js','35-equipment-treasure.js','37-reborn-goals.js','40-soul-stone-fast.js',
    '42-world-eye.js','52-item-trace.js',
    '72-bag-open-session.js','87-crossserver-achievements.js',
    '00-module-scenarios.js',
  ]),
});
const TIER_OF = new Map();
for (const [tier, files] of Object.entries(MODULE_TIERS))
  for (const file of files) TIER_OF.set(file, Number(tier));
function tierOf(file) {
  return TIER_OF.get(String(file ?? '')) ?? 3;
}
// Rank inside P1 (client-first audit + module-order audit, 2026-12-17):
// quest-first is a hard gate, so its owners must outrank the far-ring/farm
// scene holders they gate. Before: quest/daily/trial/red-navigator were P2
// while 11/12/16/17 were P1, so a farm/tower lease could never be preempted
// by the work that was supposed to run first (live: farm held ~12min).
// After (rank bands): safety/context 0 < timed/popup 10 < cast 08/50 20 <
// remaining-work owners quest/daily/trial/red/mail/parallel/88/04/team 30
// (44 same priority as red/parallel: first-come ui lease, not preempted)
// < far-ring/farm 40 < supervisors 45 < misc 50. 59 before 12, 83 before 82.
// Timed events still preempt quest/daily/red-dot. 08/50 always-on.
const MODULE_RANK = new Map([
  ['43-context-brain.js', 0], ['02-scene.js', 0], ['72-desktop-control.js', 0],
  ['22-confirm-popups.js', 10], ['00-spending-policy.js', 0],
  ['00-account-policy.js', 0], ['00-preflight.js', 0],
  ['62-event-priority.js', 10], ['75-dragon-boat-auto.js', 10],
  ['74-tien-ton-native-auto.js', 10],
  ['08-range-evidence.js', 20], ['50-companion-combat.js', 20],
  ['01-quest-priority.js', 30], ['03-daily-core.js', 30],
  ['20-daily-trial.js', 30], ['01-red-dot-module.js', 30],
  ['44-red-navigator.js', 30], ['01-parallel-actions.js', 30],
  ['88-lilian-team-rewards.js', 30], ['86-xianfu-tasks.js', 30], ['04-engine.js', 30],
  ['46-team-coordinator.js', 30],
  ['14-eight-floor.js', 30], ['15-honor-targets.js', 30], ['16-strongest-team.js', 30],
  ['23-beast-island.js', 30], ['24-summon-boss.js', 30], ['25-rune-boss.js', 30],
  ['34-co-bao-native.js', 30], ['48-guild-boss.js', 30], ['49-adventure.js', 30],
  ['55-crystal-capture.js', 30], ['58-idle-daily.js', 30], ['63-peak-completion.js', 30],
  ['65-marry-arena.js', 30], ['79-honghoang-map-ready.js', 30], ['80-diet-tho-hao-auto.js', 30],
  ['85-le-hoi-khu-thu-boss.js', 30], ['86-tien-duyen-dai-chien.js', 30], ['99-z-pb-boss-daily.js', 30],
  ['31-cuu-tieu-lenh.js', 30], ['41-season-rewards.js', 30], ['56-free-treasure.js', 30],
  ['57-free-daily-bag.js', 30], ['60-quiz-auto.js', 30], ['61-peak-chest.js', 30],
  ['64-eight-chest.js', 30], ['66-pet-travel.js', 30], ['67-login-streak.js', 30],
  ['68-festival-free.js', 30], ['69-marry-rewards.js', 30], ['70-four-worship.js', 30],
  ['89-free-daily-sign.js', 30], ['91-free-tq-rewards.js', 30],
  ['59-road-cadence.js', 39],
  ['11-auto-tianquan.js', 40], ['12-basic-outside.js', 40],
  ['16-phu-van-th.js', 40], ['17-linh-lung-th.js', 40],
  ['18-supervisors.js', 45],
  ['83-movement-observer.js', 49], ['82-move-visual99.js', 50],
  ['07-tuyet-hoc.js', 50], ['09-combat-engine.js', 50],
  ['09-range-keeper310.js', 50], ['84-basic310-universal.js', 50],
]);
function rankOf(file) {
  return MODULE_RANK.get(String(file ?? '')) ?? 50;
}
function priorityOf(file) {
  return tierOf(file) * 100 + rankOf(file);
}
function tiers() {
  return {1: [...MODULE_TIERS[1]], 2: [...MODULE_TIERS[2]], 3: [...MODULE_TIERS[3]]};
}
// Stable tier ordering for start (P1 first) / stop (P3 first) sequences.
function orderByTier(files, descending = false) {
  const sign = descending ? -1 : 1;
  return [...files].sort((a, b) => sign * (priorityOf(a) - priorityOf(b)));
}
// Shared-resource leases: one holder per resource ('scene', 'movement',
// 'ui', 'progression', ...). A higher tier preempts a lower-tier holder;
// same tier is first-come until expiry. No timer: expiry is lazy on read,
// matching the rest of this manager.
// Aging + EDF (Abigail 2026-12-19): a waiter denied a lease gains
// effective priority the longer it waits (-5 per minute, capped -35), so no
// daily module starves behind same-rank peers. A caller with a deadline
// (timed event/expiring reward) passes deadlineMs; the closer the deadline,
// the larger the EDF boost (up to -30 inside 10 minutes). Boosts only
// reorder the queue; nothing is blocked or throttled. The boost floor is
// 111 for modules below the timed band (rank 10 = priority 110), so an aged
// or near-deadline daily can preempt cast/same-rank holders but never a
// timed-event or safety holder; safety/timed modules keep their own base
// priority as floor (never raised). Aging credit needs continuous waiting:
// a waiter that stops polling for over 2 minutes loses its credit instead
// of returning hours later with a full boost.
const waiters = new Map();
const WAITER_CREDIT_MS = 120000;
function waiterKey(resource, file) {
  return String(resource ?? '').trim() + '|' + String(file ?? '').trim();
}
function effectivePriority(file, resource = 'scene', deadlineMs = null, now = Date.now()) {
  const base = priorityOf(String(file ?? '').trim());
  let priority = base;
  const key = waiterKey(resource, file);
  const waiter = waiters.get(key);
  if (waiter) {
    if (now - waiter.lastSeen > WAITER_CREDIT_MS) waiters.delete(key);
    else priority -= Math.min(35, Math.floor((now - waiter.since) / 60000) * 5);
  }
  const deadline = Number(deadlineMs);
  if (Number.isFinite(deadline) && deadline > 0) {
    const minutesLeft = (deadline - now) / 60000;
    if (minutesLeft >= 0 && minutesLeft <= 10)
      priority -= Math.max(0, Math.round(30 - minutesLeft * 3));
  }
  return Math.max(base <= 110 ? base : 111, priority);
}
function noteWaiting(resource, file, now) {
  const key = waiterKey(resource, file);
  const waiter = waiters.get(key);
  if (waiter && now - waiter.lastSeen <= WAITER_CREDIT_MS) waiter.lastSeen = now;
  else waiters.set(key, {since: now, lastSeen: now});
  if (waiters.size > 512) {
    const oldest = [...waiters.entries()].sort((a, b) => a[1].lastSeen - b[1].lastSeen);
    for (const [k] of oldest.slice(0, 256)) waiters.delete(k);
  }
}
function clearWaiting(resource, file) { waiters.delete(waiterKey(resource, file)); }
const leases = new Map();
const LEASE_RESOURCES = new Set(['scene', 'ui', 'progression', 'movement', 'cast']);
let leaseGeneration = 0;
function liveLease(resource, now) {
  const lease = leases.get(resource);
  if (!lease) return null;
  if (lease.until <= now) { leases.delete(resource); return null; }
  return lease;
}
function acquire(resource, file, ttlMs = 15000, deadlineMs = null) {
  const name = String(resource ?? '').trim().slice(0, 64);
  const owner = String(file ?? '').trim().slice(0, 80);
  if (!LEASE_RESOURCES.has(name) || !owner) return {ok: false, reason: 'invalid-resource'};
  const now = Date.now();
  const ttl = clampInt(ttlMs, 250, 300000, 15000);
  const current = liveLease(name, now);
  // Resolve the boosted priority before clearing the waiter entry, and
  // store that boosted value in the lease: clearing first lost the aging
  // credit (holder stored at base rank, stealable back within a minute),
  // while an EDF boost frozen below the timed band blocked timed reclaim.
  const eff = effectivePriority(owner, name, deadlineMs, now);
  if (current && current.file !== owner && eff >= (current.priority ?? current.tier * 100 + 50)) {
    noteWaiting(name, owner, now);
    return {ok: false, reason: `waiting_priority_tier${current.tier}_${current.file}`,
      holder: current.file, tier: current.tier};
  }
  clearWaiting(name, owner);
  const preempted = current && current.file !== owner ? current.file : null;
  const renewing = current && current.file === owner;
  const generation = renewing ? current.generation : ++leaseGeneration;
  const priority = renewing ? Math.min(current.priority ?? eff, eff) : eff;
  leases.set(name, {file: owner, tier: tierOf(owner), priority, until: now + ttl, generation});
  try{attrRecord({kind:'lease.acquire',module:owner,reason:preempted?'preempt_'+preempted:'acquire',target:name,result:'ok'});}catch(_){}
  return {ok: true, resource: name, file: owner, tier: tierOf(owner), preempted, generation};
}
function release(resource, file, generation = null) {
  const name = String(resource ?? '').trim();
  const current = liveLease(name, Date.now());
  if (!current || current.file !== String(file ?? '').trim()) return false;
  // Generation fencing: a late release from an older lease of the same
  // file must not drop the lease it acquired since. Callers that do not
  // pass a generation keep the legacy file-only behavior.
  if (generation !== null && generation !== undefined && generation !== current.generation)
    return false;
  leases.delete(name);
  try{attrRecord({kind:'lease.release',module:current.file,reason:'release',target:name,result:'ok'});}catch(_){}
  return true;
}
function holder(resource) {
  const current = liveLease(String(resource ?? '').trim(), Date.now());
  return current ? {...current, expiresInMs: Math.max(0, current.until - Date.now())} : null;
}
// May `file` act on `resource` now? Yes when free, held by itself, or its
// tier outranks the holder (it will preempt on acquire). Otherwise the
// caller yields with a named reason instead of fighting the holder.
function canRun(file, resource = 'scene', deadlineMs = null) {
  const name = String(resource ?? '').trim();
  const owner = String(file ?? '').trim();
  if (!LEASE_RESOURCES.has(name))
    return {ok: false, reason: 'invalid-resource', tier: tierOf(owner)};
  const current = holder(name);
  if (!current || current.file === owner) {
    // Not waiting anymore: drop aging credit so it cannot be spent hours
    // later. When ok only via boost against a live holder, keep the
    // credit until acquire() consumes it.
    clearWaiting(name, owner);
    return {ok: true, reason: 'priority_clear', tier: tierOf(owner)};
  }
  if (effectivePriority(owner, name, deadlineMs) < (current.priority ?? current.tier * 100 + 50)) {
    if (priorityOf(owner) >= (current.priority ?? current.tier * 100 + 50))
      noteWaiting(name, owner, Date.now());
    return {ok: true, reason: 'priority_clear', tier: tierOf(owner)};
  }
  noteWaiting(name, owner, Date.now());
  return {ok: false, tier: tierOf(owner), holder: current.file, holderTier: current.tier,
    reason: `waiting_priority_tier${current.tier}_${current.file}`};
}
function leaseStatus() {
  const now = Date.now(), out = {};
  for (const name of [...leases.keys()]) {
    const current = liveLease(name, now);
    if (current) out[name] = {file: current.file, tier: current.tier,
      generation: current.generation, expiresInMs: Math.max(0, current.until - now)};
  }
  return out;
}
// --- Attribution ring + reward-choice guard (2026-12-17 live audit) -------
// Extension transitions must name their owner. Ring is bounded (300 events,
// each field truncated) and unknown/native events stay unknown — never
// guessed. Modules wrap dispatches with attribution.with(module, reason, fn);
// native chokepoints (02-scene) read attribution.current() for the caller.
const ATTR_MAX=300;
let attrSeq=0, attrRing=[], attrCurrent=null;
const attrLogSeen=new Map();
function attrTrunc(v,n=120){return v==null?null:String(v).slice(0,n);}
function attrSnapshot(){
  let map=null,panels=[];
  try{map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0])||null;}catch(_){}
  try{const m=W._ft?._Y4n?.ins||W._j?.ins;const t=m?.openTable||m?._H$t||{};
    panels=Object.keys(t).map(Number).filter(id=>{try{return m.isOpened?.(id)===true;}catch(_){return false;}}).slice(0,40);}catch(_){}
  let stageAuto=null;try{stageAuto=W.KVPV_STAGE_AUTO?.status?.()?.holder??null;}catch(_){}
  return {map,panels,stageAuto:attrTrunc(stageAuto,80)};
}
function attrRecord(entry={}){
  const ev={seq:++attrSeq,at:Date.now(),build:attrTrunc(W.KVPV_V1?.build??W.KVPV_V1?.id,40),
    actor:attrTrunc(W._Ba?._rJ?._O$?.ins?.actorId,40),kind:attrTrunc(entry.kind,60)||'event',
    module:attrTrunc(entry.module??attrCurrent?.module,80),reason:attrTrunc(entry.reason??attrCurrent?.reason,120),
    corr:entry.corr??attrCurrent?.corr??null,
    confidence:['direct','inferred','native_unknown'].includes(entry.confidence)?entry.confidence:(attrCurrent?'direct':'native_unknown'),
    before:entry.before??null,after:entry.after??null,target:attrTrunc(entry.target,80),
    result:attrTrunc(entry.result,80),leases:leaseStatus(),
    userUiUntil:Number(W.__KVPV_USER_UI_UNTIL||0)||null};
  attrRing.push(ev);if(attrRing.length>ATTR_MAX)attrRing.splice(0,attrRing.length-ATTR_MAX);
  if(['scene.request','scene.observed','panel.close','claim','stageAuto','gather.request','gather.interrupt','auction.blocked','spend.knb_decrease','spend.halt'].includes(ev.kind)){
    // Console dedupe: identical ATTR lines at most once per minute (ring
    // still records every event). Spammy scene.request repeats were
    // flooding the console and costing main-thread time.
    const logKey=ev.kind+'|'+(ev.module||'')+'|'+(ev.reason||''); // target excluded: auction_rpc ids are random per call
    if(!attrLogSeen.has(logKey)||ev.at-attrLogSeen.get(logKey)>=60000){
      attrLogSeen.set(logKey,ev.at);
      if(attrLogSeen.size>256)for(const k of [...attrLogSeen.keys()].slice(0,128))attrLogSeen.delete(k);
      try{W.console?.info?.('[KVPV ATTR]',ev.kind,ev.module||'native_unknown',ev.reason||'',ev.target||'',ev.result||'');}catch(_){}
    }
  }
  return ev;
}
function attrWith(module,reason,fn){
  const prev=attrCurrent;attrCurrent={module:String(module||'unknown'),reason:String(reason||''),corr:++attrSeq};
  try{return fn();}finally{attrCurrent=prev;}
}
const attribution=Object.freeze({record:attrRecord,with:attrWith,snapshot:attrSnapshot,
  current:()=>attrCurrent?{...attrCurrent}:null,
  recent:(n=30)=>attrRing.slice(-Math.max(1,Math.min(ATTR_MAX,Number(n)||30))).map(e=>({...e})),
  export:()=>JSON.stringify(attrRing.slice(-30),null,2)});
// Exact-ID reward-choice guard: manual-choice box 39950155 is the only
// client item whose options are the seven no-touch materials. Name checks
// leak (rename/locale), so IDs are primary; option structures (tPackage
// rows) are scanned recursively, unreadable manual options fail closed.
const NO_TOUCH_REWARD_IDS=new Map([[39950155,'choice_box'],[11430001,'than_binh'],
  [11930001,'linh_duc'],[12430001,'thoi_trang'],[14230001,'linh_ti'],
  [10930001,'ngu_thu'],[10530001,'linh_thu'],[11430003,'phi_phong']]);
function collectRewardIds(value,depth=0,out=new Set()){
  if(depth>4||value==null)return out;
  if(typeof value==='number'||typeof value==='string'){
    const n=Number(value);if(Number.isSafeInteger(n)&&NO_TOUCH_REWARD_IDS.has(n))out.add(n);return out;}
  if(Array.isArray(value)){for(const v of value.slice(0,64))collectRewardIds(v,depth+1,out);return out;}
  if(typeof value==='object'){for(const v of Object.values(value).slice(0,64))collectRewardIds(v,depth+1,out);}
  return out;
}
function rewardGuardCheck(itemId,options){
  const id=Number(itemId);
  if(NO_TOUCH_REWARD_IDS.has(id))return {blocked:true,itemId:id,system:NO_TOUCH_REWARD_IDS.get(id),reason:'no_touch_reward_choice_id'};
  if(options!==undefined){
    const found=[...collectRewardIds(options)];
    if(found.length)return {blocked:true,itemId:Number.isSafeInteger(id)?id:null,optionId:found[0],system:NO_TOUCH_REWARD_IDS.get(found[0]),reason:'no_touch_reward_choice_option'};
    if(options===null||(typeof options==='object'&&!Array.isArray(options)&&Object.keys(options).length===0))
      return {blocked:true,itemId:Number.isSafeInteger(id)?id:null,reason:'no_touch_reward_choice_options_unreadable'};
  }
  return {blocked:false,itemId:Number.isSafeInteger(id)?id:null,reason:'reward_allowed'};
}
const rewardGuard=Object.freeze({check:rewardGuardCheck,ids:Object.freeze([...NO_TOUCH_REWARD_IDS.keys()]),
  panels:Object.freeze([138,1766])});
function register(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {ok: false, reason: 'invalid-spec'};
  const id = String(spec.id ?? '').trim().slice(0, 80);
  const role = String(spec.role ?? '').trim().slice(0, 80);
  if (!id || !role || typeof spec.handle !== 'function') return {ok: false, reason: 'invalid-spec'};
  const existing = registry.get(id);
  if (!existing && registry.size >= MAX_ROLES) return {ok: false, reason: 'role-limit'};
  registry.set(id, {
    id, role, owns: ownsOf(spec),
    capacity: clampInt(spec.capacity, 1, 4, 1),
    minIntervalMs: clampInt(spec.minIntervalMs, 0, 60000, 0),
    handle: spec.handle,
    registeredAt: existing?.registeredAt ?? Date.now(),
    lastStartAt: existing?.lastStartAt ?? -Infinity,
    active: existing?.active ?? 0,
    done: existing?.done ?? 0,
    failed: existing?.failed ?? 0,
    rejected: existing?.rejected ?? 0
  });
  return {ok: true, updated: Boolean(existing), id, role};
}
function delegate(roleOrId, task) {
  const now = Date.now();
  expireStale(now);
  const kind = kindOf(task);
  if (!kind) {
    counters.rejected++;
    return {ok: false, reason: 'missing-kind'};
  }
  const role = String(roleOrId ?? '').trim();
  const candidates = [...registry.values()].filter(spec => spec.id === role || spec.role === role);
  if (!candidates.length) {
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'no-specialist'});
    return {ok: false, reason: 'no-specialist', role};
  }
  const eligible = candidates.filter(spec => !spec.owns.length || spec.owns.includes(kind));
  if (!eligible.length) {
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'out-of-role'});
    return {ok: false, reason: 'out-of-role', role};
  }
  eligible.sort((a, b) => (a.active / a.capacity) - (b.active / b.capacity) || a.lastStartAt - b.lastStartAt);
  let chosen = null;
  for (const spec of eligible) {
    if (spec.active >= spec.capacity) continue;
    if (now - spec.lastStartAt < spec.minIntervalMs) continue;
    chosen = spec;
    break;
  }
  if (!chosen) {
    for (const spec of eligible) spec.rejected++;
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'specialist-busy'});
    return {ok: false, reason: 'specialist-busy', role};
  }
  const taskId = ++seq;
  chosen.lastStartAt = now;
  // Reserve capacity before running the handler: a handler that delegates
  // re-entrantly must see this task as active, not slip past capacity.
  chosen.active++;
  inflight.set(taskId, {id: chosen.id, role: chosen.role, kind, startedAt: now});
  let result;
  try {
    result = chosen.handle(task);
  } catch (error) {
    if (inflight.delete(taskId)) chosen.active = Math.max(0, chosen.active - 1);
    chosen.failed++;
    counters.failed++;
    record({taskId, by: chosen.id, role: chosen.role, kind, ok: false, reason: 'handler-error'});
    return {ok: false, reason: 'handler-error', role: chosen.role, by: chosen.id,
      error: String(error?.message ?? error)};
  }
  counters.accepted++;
  if (result && typeof result === 'object' && result.deferred === true && inflight.has(taskId)) {
    record({taskId, by: chosen.id, role: chosen.role, kind, deferred: true, ok: true});
    return {ok: true, accepted: true, deferred: true, by: chosen.id, role: chosen.role, kind, taskId};
  }
  if (inflight.delete(taskId)) chosen.active = Math.max(0, chosen.active - 1);
  chosen.done++;
  counters.completed++;
  record({taskId, by: chosen.id, role: chosen.role, kind, deferred: false, ok: result?.ok !== false});
  return {ok: true, accepted: true, deferred: false, by: chosen.id, role: chosen.role,
    kind, taskId, result};
}
function finish(taskId, result) {
  expireStale(Date.now());
  const item = inflight.get(taskId);
  if (!item) return {ok: false, reason: 'unknown-task'};
  const spec = registry.get(item.id);
  if (spec) spec.active = Math.max(0, spec.active - 1);
  inflight.delete(taskId);
  const ok = result?.ok !== false;
  if (spec) {
    if (ok) spec.done++; else spec.failed++;
  }
  if (ok) counters.completed++; else counters.failed++;
  record({taskId, by: item.id, role: item.role, kind: item.kind, deferred: false, ok});
  return {ok: true, by: item.id, role: item.role, kind: item.kind, result};
}
function revoke(id) {
  const spec = registry.get(String(id ?? ''));
  if (!spec) return {ok: false, reason: 'unknown-specialist'};
  for (const [taskId, item] of inflight) {
    if (item.id !== spec.id) continue;
    inflight.delete(taskId);
    counters.stale++;
  }
  registry.delete(spec.id);
  return {ok: true, id: spec.id};
}
// --- Health watchdog: full automation baseline (Abigail 2026-12-20) -----
// Infrastructure modules heartbeat from their own periodic tick and
// register a restart callback. Any surviving module's tick drives
// healthSweep() (throttled here), so a dead/stuck timer is restarted by a
// peer without a human. The manager still creates no timer of its own.
// Restart only fires while check() says the module is desired-on: a
// manual/profile-off module is never resurrected, and the seven no-touch
// systems / spend guards are untouched by this mechanism. Repeated
// failures back off exponentially (90s doubling, cap 10min) instead of
// restart-looping; every restart is attributed.
const health = new Map();
let lastHealthSweepAt = 0;
function registerHealth(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {ok: false, reason: 'invalid-spec'};
  const file = String(spec.file ?? '').trim().slice(0, 80);
  if (!file || typeof spec.restart !== 'function') return {ok: false, reason: 'invalid-spec'};
  const existing = health.get(file);
  if (!existing && health.size >= 32) return {ok: false, reason: 'health-limit'};
  health.set(file, {
    file,
    restart: spec.restart,
    check: typeof spec.check === 'function' ? spec.check : null,
    staleMs: clampInt(spec.staleMs, 1000, 600000, 30000),
    lastBeatAt: Date.now(),
    restarts: existing?.restarts ?? 0,
    failures: existing?.failures ?? 0,
    lastRestartAt: existing?.lastRestartAt ?? null,
    backoffUntil: existing?.backoffUntil ?? 0,
    lastError: existing?.lastError ?? '',
  });
  return {ok: true, updated: Boolean(existing), file};
}
function unregisterHealth(file) {
  return {ok: health.delete(String(file ?? '').trim())};
}
function heartbeat(file) {
  const entry = health.get(String(file ?? '').trim());
  if (!entry) return false;
  entry.lastBeatAt = Date.now();
  entry.failures = 0;
  entry.backoffUntil = 0;
  return true;
}
// Disconnect self-recovery (full-automation baseline): the native socket
// singleton W._v.ins shows a human-click reconnect dialog on close, which
// leaves the bot stuck until someone clicks. Watch readyState from the
// same peer-driven sweep: a socket that was OPEN in this session and has
// been CLOSED for 20s+ gets a native reconnect() (session resume, queues
// kept; relogin stays with 02-scene's gated recovery). Login-phase
// sockets (never seen OPEN), universal halt and manual entry policy are
// never touched. Cooldown 60s between attempts.
const netWatch = {seenOpen: false, closedSince: 0, lastReconnectAt: 0, attempts: 0, lastError: ''};
function netStatus() {
  let readyState = null;
  try { readyState = W._v?.ins?.readyState ?? null; } catch (_) {}
  return {readyState, seenOpen: netWatch.seenOpen, attempts: netWatch.attempts,
    closedForMs: netWatch.closedSince ? Math.max(0, Date.now() - netWatch.closedSince) : 0,
    lastReconnectAt: netWatch.lastReconnectAt || null, lastError: netWatch.lastError};
}
function sweepNet(now) {
  let ins = null;
  try { ins = W._v?.ins ?? null; } catch (_) {}
  if (!ins || typeof ins.reconnect !== 'function') return;
  const readyState = ins.readyState;
  if (readyState === 1) {
    netWatch.seenOpen = true;
    netWatch.closedSince = 0;
    netWatch.attempts = 0;
    return;
  }
  if (readyState !== 3 || !netWatch.seenOpen) return;
  if (!netWatch.closedSince) { netWatch.closedSince = now; return; }
  if (now - netWatch.closedSince < 20000) return;
  if (now - netWatch.lastReconnectAt < 60000) return;
  if (W.__KVPV_UNIVERSAL_HALTED === true || W.KVPV_ENTRY_POLICY?.manual === true) return;
  netWatch.lastReconnectAt = now;
  netWatch.attempts++;
  let ok = true;
  try { ins.reconnect(); netWatch.lastError = ''; }
  catch (error) { ok = false; netWatch.lastError = String(error?.message ?? error).slice(0, 160); }
  try { attrRecord({kind: 'net.reconnect', module: '00-bot-manager.js',
    reason: 'socket_closed_20s', target: 'W._v.ins', result: ok ? 'ok' : 'error'}); } catch (_) {}
}
function healthSweep(now = Date.now()) {
  if (now - lastHealthSweepAt < 4000) return [];
  lastHealthSweepAt = now;
  try { sweepNet(now); } catch (_) {}
  const swept = [];
  for (const entry of health.values()) {
    let desired = true;
    try { desired = entry.check ? entry.check() !== false : true; } catch (_) { desired = true; }
    if (!desired) { entry.lastBeatAt = now; continue; }
    if (now - entry.lastBeatAt <= entry.staleMs || now < entry.backoffUntil) continue;
    entry.failures++;
    entry.restarts++;
    entry.lastRestartAt = now;
    entry.lastBeatAt = now;
    entry.backoffUntil = now + Math.min(600000, 90000 * 2 ** (entry.failures - 1));
    let ok = true;
    try { entry.restart(); entry.lastError = ''; }
    catch (error) { ok = false; entry.lastError = String(error?.message ?? error).slice(0, 160); }
    try { attrRecord({kind: 'health.restart', module: entry.file,
      reason: 'stale_heartbeat', target: entry.file, result: ok ? 'ok' : 'error'}); } catch (_) {}
    swept.push({file: entry.file, ok, restarts: entry.restarts, failures: entry.failures});
  }
  return swept;
}
function healthStatus() {
  const now = Date.now();
  return [...health.values()].map(entry => ({file: entry.file, staleMs: entry.staleMs,
    beatAgeMs: Math.max(0, now - entry.lastBeatAt), restarts: entry.restarts,
    failures: entry.failures, lastRestartAt: entry.lastRestartAt,
    backoffMs: Math.max(0, entry.backoffUntil - now), lastError: entry.lastError}));
}
function status() {
  expireStale(Date.now());
  return {registered: [...registry.values()].map(snapshot), activeTasks: inflight.size,
    tiers: {1: MODULE_TIERS[1].length, 2: MODULE_TIERS[2].length, 3: MODULE_TIERS[3].length},
    leases: leaseStatus(), health: healthStatus(), net: netStatus(),
    counters: {...counters}, history: history.map(entry => ({...entry})), attribution: attribution.recent(30),
    limits: {maxRoles: MAX_ROLES, maxHistory: MAX_HISTORY, staleMs: STALE_MS}};
}
function stop() {
  for (const taskId of inflight.keys()) {
    const item = inflight.get(taskId);
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    counters.stale++;
  }
  inflight.clear();
  leases.clear();
  waiters.clear();
  health.clear();
  netWatch.seenOpen = false; netWatch.closedSince = 0;
  netWatch.lastReconnectAt = 0; netWatch.attempts = 0; netWatch.lastError = '';
  history = [];
  return status();
}
export function initialize() {
  const stamp=String(W.__KVPV_BUNDLE_BUILD||W.KVPV_V1?.build?.id||W.KVPV_V1?.id||'');
  if (W.KVPV_BOT_MANAGER&&W.__KVPV_BOT_MANAGER_STAMP===stamp&&stamp!=='') return;
  // Hot reload with a new build: stale leases/registry from the old bundle
  // must not block the new one. Same-build re-init keeps live state.
  if(W.KVPV_BOT_MANAGER&&stamp!==''){try{W.KVPV_BOT_MANAGER.stop?.();}catch(_){}leases.clear();}
  W.__KVPV_BOT_MANAGER_STAMP=stamp;
  W.KVPV_ATTRIBUTION=attribution;W.KVPV_REWARD_GUARD=rewardGuard;
  W.KVPV_BOT_MANAGER = Object.freeze({register, delegate, finish, revoke, status, stop, attribution, rewardGuard,
    tierOf, rankOf, priorityOf, effectivePriority, tiers, orderByTier, acquire, release, holder, canRun,
    registerHealth, unregisterHealth, heartbeat, healthSweep, healthStatus, netStatus,
    buildStamp:stamp});
}
export {getKVPV_BOT_MANAGER} from '../api.mjs';
export const api = Object.freeze({
  get KVPV_BOT_MANAGER() { return globalThis.KVPV_BOT_MANAGER; },
});
