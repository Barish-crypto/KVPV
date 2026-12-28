/* ===== KVPV SRC =====
 * Đồng hành đánh theo hồi chiêu và animation gốc. KVPV companion.
 * follow() cho Linh Thú type 2, Phúc Oa type 9, Ngự Thú type 7, mansion type 12.
 * Pet/Phúc Oa có đường approach riêng: chỉ gọi native mover.moveTo của chính companion
 * khi còn xa target đã xác thực, và chưa cast cho tới khi vào castDistance.
 * Pet/Phúc Oa tiến sát boss trên mọi map để tối ưu cast. Riêng nhân vật chính
 * đang cưỡi và Ngự Thú vẫn do range keeper giữ xa ở 3 map far-ring; module này
 * không move player/ride.
 * Không teleport, không đổi speed/RPC/cooldown.
 * scanMates để trống. ensureScanMates xóa timer và đặt KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES=false. Module này không nhường pet, phúc oa, thú cưỡi cho cờ scan đó.
 * Phi Phong không có nhịp hỏi riêng. Không có người gửi skill người chơi thứ hai ở đây.
 * Trước selectSkill phải đọc trạng thái selector của đúng companion, đặt target, qua tầm và hồi gốc. selectSkill một lần. Kết quả khác bản xem trước thì không cast. Đúng thì combat() của cùng companion ngay trong lần gọi đồng bộ đó.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo: trạng thái S, refreshActor
 *   2. Gói skill hiệu lực + chọn mục tiêu
 *   3. Mansion, tầm ngắm, thứ tự companion
 *   4. Tiếp cận mục tiêu (approachTarget — native moveTo)
 *   5. Chẩn đoán stack lỗi
 *   6. Xoay chiêu theo loại companion (Linh Thú / Phúc Oa / Ngự Thú / mansion)
 *   7. Hồi chiêu + chọn skill (cooldownWaitMs, companionSkillPick)
 *   8. Phòng thủ + hạn mức tốc độ (rateAllow, adaptiveRateTick)
 *   9. Hồi phục stack (scheduleStackRecovery, blockOnStackError)
 *   10. Tín hiệu cast người chơi + preview native
 *   11. Nhịp quét + tín hiệu cưỡi / mansion
 *   12. Gửi đòn: dispatchNativeCompanions + dispatchRoad
 *   13. Giữ máu + follow / followBurst
 *   14. Hủy đăng ký + sync
 *   15. Cấu hình (validateConfigure, configure)
 *   16. Trạng thái + start / stop
 *   17. Gói skill người chơi: kiểm tra, drift, áp dụng, chẩn đoán
 *   18. KVPV_SKILL_PACKAGE + api công khai
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: companion cast (Linh Thú 2, Phúc Oa 9, Ngự Thú 7, mansion 12) theo
 *   cooldown/animation gốc, có đường approach riêng bằng native moveTo.
 * Never: không move player hoặc thú cưỡi, không teleport/đổi speed/RPC/cooldown;
 *   không giao companion cho cờ scanMates; không cast khi preview bị lệch.
 * Watch: S={enabled,timer,dispatching,reason,lastError}; rate là budget 3 lane;
 *   stackRecovery / S.stackBlocked sửa native stack khi bị lỗi.
 * Debug: KVPV_COMPANION_COMBAT.status() -> enabled, reason, lastError,
 *   nativeStackGuard, attempts, castRate.
 * Trap: KVPV_SKILL_PACKAGE.applyToScope() là gói skill chung DUY NHẤT — đừng
 *   tạo bản thay thế ở module khác.
 */
import {getKVPV_COMPANION_COMBAT as __getKVPV0,getKVPV_DESKTOP_CONTROL as __getKVPV1,getKVPV_FAR_SCOPE as __getKVPV2,getKVPV_ROAD_CADENCE as __getKVPV3,getKVPV_V1 as __getKVPV4} from '../api.mjs';
export function call_KVPV_COMPANION_COMBAT_sync(...args){const target=globalThis["KVPV_COMPANION_COMBAT"];const fn=globalThis["KVPV_COMPANION_COMBAT"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_COMPANION_COMBAT.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMPANION_COMBAT_status(...args){const target=globalThis["KVPV_COMPANION_COMBAT"];const fn=globalThis["KVPV_COMPANION_COMBAT"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_COMPANION_COMBAT.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMPANION_COMBAT_stop(...args){const target=globalThis["KVPV_COMPANION_COMBAT"];const fn=globalThis["KVPV_COMPANION_COMBAT"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_COMPANION_COMBAT.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMPANION_COMBAT__handoff(...args){const target=globalThis["KVPV_COMPANION_COMBAT"];const fn=globalThis["KVPV_COMPANION_COMBAT"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_COMPANION_COMBAT._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal6;
let __esmLocal7;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_prop_1};
export {__esmLocal2 as local_types_2};
export {__esmLocal3 as local_component_3};
export {__esmLocal4 as local_identity_4};
export {__esmLocal5 as local_owned_5};
export {__esmLocal6 as local_inRoad_6};
export {__esmLocal7 as local_scope_7};
export {__esmLocal8 as local_settings_8};
export {__esmLocal9 as local_live_9};
export {__esmLocal10 as local_playerSkill_10};
export {__esmLocal11 as local_anonymous_37_143_11};
export {__esmLocal12 as local_rideSignal_12};
export {__esmLocal13 as local_setRide_13};
export {__esmLocal14 as local_setMansion_14};
export {__esmLocal15 as local_onPlayerCast_15};
export {__esmLocal16 as local_dispatchNativeCompanions_16};
export {__esmLocal17 as local_dispatchRoad_17};
export {__esmLocal18 as local_follow_18};
export {__esmLocal19 as local_unbind_19};
export {__esmLocal20 as local_sync_20};
export {__esmLocal21 as local_status_21};
export {__esmLocal22 as local_anonymous_158_39_22};
export {__esmLocal23 as local_anonymous_158_259_23};
export {__esmLocal24 as local_stop_24};
export {__esmLocal25 as local__handoff_25};
export {__esmLocal26 as local_anonymous_164_76_26};
/* ---- [1] Khởi tạo: trạng thái S, refreshActor ---- */
export function initialize(){







(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV0(),carry=old?._handoff?.();

  try{old?.stop?.();}catch(e){__getKVPV4()?.diagnostics?.record?.(e);}
  let actor=String(W.__KVPV_OWN_ACTOR_ID??'');const allowed=new Set();
  // Actor may not be frozen yet when this module installs (selectable-module
  // boot / actor appears after login). Capturing '' once made owned() false
  // forever: scan timer never started and all five companions stayed silent.
  // Adopt the live actor only when no owner is frozen or it matches the frozen
  // owner; a frozen different owner stays fail-closed (account changed).
  function refreshActor(){const owner=String(W.__KVPV_OWN_ACTOR_ID??''),live=String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'');if(owner&&owner===live)actor=owner;else if(!owner&&/^[1-9]\d{4,24}$/.test(live))actor=live;return actor;}
  const tempo={scanMs:16,readyWindowMs:32,boostFactor:0.35,castsPerPoll:16};
  // Continuous mode removes the client cooldown from the selector, but replaces
  // it with a conservative global send budget. Server cooldown stays authoritative;
  // exceeding this budget is what produced the disconnect. The per-second window
  // is shared, but minGapMs is per companion: one pet cast must not delay fuwa/ride.
  // 2026-12-10: the shared window was 120/s, i.e. ~8.5x the character cap, and the
  // companion lane is a SEPARATE budget from the character one, so the server could
  // see 14 + 120 sends/s from the same actor. backoffMs cannot protect against this
  // class of failure: it only reacts to an explicit rejection, while the disconnect
  // is a silent socket death from a sustained cooldown state. The ceiling is the
  // only real guard, so it now mirrors the character cap (14/s). Per-lane caps stay
  // at 120 on purpose: they are clamped by the shared window, and leaving them high
  // means no single companion is throttled below the global budget.
  // Runtime override: KVPV.combatCompanion.configure({rate:{maxPerSec:1..120}}).
  // Pet is the exception the user called out: a pet cast is not part of the
  // character cast budget, so its plain attack (8012) gets its own fast lane gap
  // (petBasicGapMs, 10ms = the same floor as fuwa/minGapMs) instead of the pet
  // skill gap (petMinGapMs). Pet *skills* stay on their own native cooldown -
  // see cooldownWaitMs(). At this floor rate.backoffMs is the whole safety net:
  // every server rejection adds +30ms (cap 300) and every accepted cast removes
  // 5ms, so the effective gap converges on whatever the server really accepts.
  const rate={windowStart:0,windowCount:0,lastAt:0,maxPerSec:18,minGapMs:10,backoffMs:0,
    petMaxPerSec:120,petMinGapMs:10,petBasicGapMs:10,fuwaMaxPerSec:120,fuwaMinGapMs:10,
    rideMaxPerSec:120,rideMinGapMs:10,thanThuMaxPerSec:120,thanThuMinGapMs:10,mansionMaxPerSec:120,mansionMinGapMs:10,lanes:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0,other:0},laneCounts:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0,other:0}};
  // Adaptive companion budget. The observer's 1012 source flags are the only
  // authoritative damage signal for pet/fuwa/ride/Thần Thú. Move each lane's
  // gap inside a bounded range toward the lanes with the best damage per cast;
  // package drift ignores these four keys so a 2s re-apply cannot reset them.
  const ADAPTIVE_GAP_KEYS=new Set(['petMinGapMs','fuwaMinGapMs','rideMinGapMs','thanThuMinGapMs']);
  const adaptiveLanes={enabled:true,intervalMs:2000,lastAt:0,lastCounts:Object.create(null),
    score:Object.create(null),gaps:{pet:10,fuwa:10,ride:10,than_thu:10},
    bounds:{pet:[10,320],fuwa:[10,200],ride:[10,320],than_thu:[10,200]},
    gapKey:{pet:'petMinGapMs',fuwa:'fuwaMinGapMs',ride:'rideMinGapMs',than_thu:'thanThuMinGapMs'},
    ticks:0,lastReason:'waiting_damage',history:[]};
  // Per-skill UCB shares the lane telemetry: 1012 tells us the damage, and
  // our own accepted cast counters tell us the attempt count. Curated order
  // and native cooldown are the prior; measured damage/cast is the mean.
  const SKILL_UCB={explore:0.35,pseudoCasts:4,minCasts:2};
  const COMPANION_UCB_LANES=['pet','fuwa','ride','than_thu','mansion','other'];
  const skillUcb={enabled:true,score:Object.create(null),casts:Object.create(null),
    lastCounts:Object.create(null),lastDamage:Object.create(null),rank:Object.create(null),lastReason:'waiting_damage'};
  // Instead of forcing every companion row ready forever, gate each skill by
  // a fraction of its catalog cooldown. Native animation/target/server gates remain.
  const HOLY_RELIC_SKILLS=Object.freeze({
    passive:[3021,3031,3041,3051,3061],
    proc:[3022,3032]
  });
  // Thánh Trang passive/proc rows only feed native procs. They have no cast
  // animation of their own (3022/3032/3061 even have CD 0), so leaving them in
  // the generic rotation spends cast tokens on rows that cannot land damage.
  const HOLY_RELIC_NON_CAST=new Set([...HOLY_RELIC_SKILLS.passive,...HOLY_RELIC_SKILLS.proc]);
  // Client passive/proc rows (pet 4002-4008, Than Thu 7704-7707/7709-7712,
  // Tien Phu 9281): no cast animation, generic rotation must never spend a
  // cast token on them.
  const COMPANION_PASSIVE_NON_CAST=new Set([4002,4003,4004,4005,4006,4007,4008,7704,7705,7706,7707,7709,7710,7711,7712,9281]);
  const COMPANION_CD_MS=Object.freeze({
    8012:200,4001:5000,
    5611:4000,5612:10000,5613:18000,5614:14000,
    7701:30000,7702:45000,7703:60000,7708:30000,
    9208:1500,
    // Thánh Trang: passive rows only feed native procs; 3022/3032 are the
    // active variety-2 proc rows and must not be spammed as normal skills.
    3021:30000,3022:0,3031:35000,3032:0,3041:40000,3051:120000,3061:0
  });
  const companionCooldown={enabled:true,scale:0.05,thanThuScale:0.05,lastAt:Object.create(null),nativeDuration:Object.create(null)};
  // Experiment: drop only the Thần Thú client cooldown gate. Animation gate,
  // the 4/s Thần Thú lane and the global budget still limit actual sends.
  const thanThuNoCooldown={enabled:false};
  const rideNoCooldown={enabled:false};
  // A native Maximum-call-stack error used to stop companion casts forever.
  // Pause briefly, then re-arm at a reduced burst so one long-tab wake cannot
  // permanently disarm the skill block. No cooldown/server gate is relaxed.
  const stackRecovery={enabled:true,delayMs:3000,reducedMs:8000,timer:null,recoveries:0,reducedUntil:0,lastAt:0};
  // Detection only: record where a native Maximum-call-stack error came from
  // instead of keeping just its message. Sampling is throttled and never
  // changes dispatch, cooldown, animation, RPC, target or server behavior.
  const stackDiag={enabled:true,frames:12,last:null,events:[],samples:0,maxDepth:0,lastDepth:0,lastSampleAt:0,reentries:0};
  // One named runtime preset for the whole tuned skill set. It is descriptive
  // by default: call apply()/reset() only when explicitly requested.
  const SKILL_PACKAGE=Object.freeze({
    name:'KVPV_FINAL_SKILL_PACKAGE',
    version:'2026-12-08.32',
    companions:Object.freeze({pet:true,fuwa:true,ride:true,than_thu:true,mansion:true}),
    tempo:Object.freeze({scanMs:16,readyWindowMs:32,boostFactor:0.35,castsPerPoll:16}),
    rate:Object.freeze({maxPerSec:18,minGapMs:10,petMaxPerSec:120,petMinGapMs:10,petBasicGapMs:10,fuwaMaxPerSec:120,fuwaMinGapMs:10,rideMaxPerSec:120,rideMinGapMs:10,thanThuMaxPerSec:120,thanThuMinGapMs:10,mansionMaxPerSec:120,mansionMinGapMs:10}),
    approach:Object.freeze({enabled:true,distance:240,castDistance:240,stopDistance:30,minGapMs:300,maxWaitMs:3000,nonBlockingFarRing:true}),
    focus:Object.freeze({petBasic:8012,petBasicCooldownMs:0,phucOaBasicCooldownMs:0,phucOaSkill5614:false}),
    cooldown:Object.freeze({enabled:true,scale:0.05,thanThuScale:0.05}),
    thanThuNoCooldown:false,
    rideNoCooldown:true,
    farSupport:true,
    // weave = the ult interleave frequency, pushed to comboPolicy.cadence and
    // read by both weave paths (08:2924 player sweep, 08:4381 tower).
    // 2026-12-10 user order: "5 đòn thường + 1 skill tuyệt học" - five normal
    // casts, then one Tuyet Hoc.
    // READ THE GATE BEFORE CHANGING THIS NUMBER. Both gates are written as
    // `basicStreak+1>=cadence` and both reset the streak with `next>=cadence`,
    // so the observed pattern is (cadence-1) normal casts followed by one ult,
    // not cadence. 6 is therefore the value that produces 5+1; writing 5 here
    // would give 4+1. That off-by-one is old (the literal 3 this replaced also
    // produced 2 basics, not 3) and is left alone on purpose: `cadence` is a
    // documented runtime knob (configure({cadence:1..60}), 08:2263) and changing
    // its meaning would silently re-tune every existing script. The status line
    // in skillPackageDiagnosis() reports the real ratio, not this number.
    // Damage context from the same recorded window (1bef0165b197, 357 s): ults
    // 11.8..32.4B per attempt against basic 8001 at 7.51B, but 8005 measured
    // 42.36B per cast - i.e. the basic head is worth more per slot than most
    // ults, which is what makes a 5:1 basic-heavy weave the damage-positive
    // side of the trade. thWorthSlot (08:2909) still promotes an ult ahead of
    // the cadence when it measures >=1.5x the head basic per cast, so the
    // pattern is 5+1 unless the evidence says the ult is worth more.
    // User order 2026-12-14: "Xả tuyệt học trước thường sau" — weave 11 -> 1.
    // Both gates are `basicStreak+1>=cadence`, so 1 makes a castable TH take
    // EVERY slot and the basic becomes pure filler after it. The old 11 was
    // 10 basics + 1 ult, the exact opposite of this order.
    // Real TH cooldown is explicit here (2026-12-14): cooldownZero:false +
    // a bounded 4000ms reject-backoff base, restored by the drift check after
    // a profile or a stray configure. Zeroing hid the 7-30s timer and burned
    // weave slots on server-refused ults; basics fill while TH cools.
    // 2026-12-14 final user order: drop the stream experiment. The package is
    // just five basics (8001..8005) and eight ults (1001..1008) alternating.
    // Both gates are `basicStreak+1>=cadence`, so cadence 2 = exactly one basic
    // then one ult, not two basics. Damage bias is OFF so the five basics walk
    // their native order instead of one head taking every slot.
    tuyetHoc:Object.freeze({priority:true,paceMs:1,visualSpeed:99,basicVisualSpeed:99,truTienBasicOnly:true,weave:1,cooldownZero:false,rejectBackoffMs:2000}),
    rotation:Object.freeze({strict:true,basicIds:Object.freeze([8001,8002,8003,8004,8005]),thIds:Object.freeze([1001,1002,1003,1004,1005,1006,1007,1008])}),
    // Target-HP gate (logic đợt 3), read by the 08 sweep and the companion
    // lane below exactly like rotation. hpPct: hold a Tuyet Hoc / strong
    // companion skill while the target is at/below this % of max HP (a basic
    // finishes it instead). holdCapMs: hard bound on that hold per target -
    // past it the skill casts anyway, so a wrong guess never parks an ult.
    // basicKillFactor: with a trusted measured basic estimate, hold when
    // remaining HP <= estimate x factor (0.9 = conservative) even above hpPct.
    // companionStrongCdMs: companion skills at/above this native cooldown
    // count as "strong" for the gate. Live override: window.KVPV_HP_GATE.
    hpGate:Object.freeze({enabled:true,hpPct:5,holdCapMs:1200,basicKillFactor:0.9,companionStrongCdMs:10000}),
    jump:Object.freeze({towers:false,instantRetreatMs:1200}),
    // basicStreak 0 = the ult never needs a basic in between, i.e. every slot a
    // ready Tuyet Hoc can take is its slot and the basic is pure filler (user
    // order 2026-12-09 "tuyet hoc phai dam bao day du trong slot"). minGapMs 10
    // still separates two ults, and the native cooldown stays authoritative.
    thPolicy:Object.freeze({base:Object.freeze({minGapMs:10,basicStreak:0}),towers:Object.freeze({minGapMs:10,basicStreak:0})}),
    cloakIllusion:Object.freeze({enabled:true}),
    nativeCooldown:Object.freeze({scale:1}),
    animation:Object.freeze({factor:99,actorFactor:99,governor:false}),
    // Stop a basic's pose as soon as its own damage has landed, so the animation
    // tail never gates the next cast. Owned by Skill Package; listed here so apply/drift
    // keep it consistent with the rest of the package.
    confirmedTailCut:true,
    // Upper bound on the damage bias of the basic rotation: the strongest
    // measured basic may take one slot in N. 0 = plain round-robin. It is a cap,
    // never a filter, so all five basics stay in the rotation.
    // 2026-12-08 max-damage order: damage dominance ON. The 2026-12-07 "y nhu
    // binh thuong" order kept 0/0 (plain round-robin), and live telemetry shows
    // what that cost: 8005 measured 42.36B per cast against 17.31B for 8004,
    // 13.04B 8002, 12.92B 8003 and 5.67B 8001, yet round-robin still handed it
    // one slot in five. At those numbers round-robin averages 18.26B per cast
    // and 5-of-6 on the head averages 38.19B, so the old setting left roughly
    // half the basic damage on the table. fairEvery 12 keeps one slot in twelve
    // for the runner-up so the ranking can still be re-measured.
    // 2026-12-15 speed order: damage dominance back ON (bias 1, fair 12).
    // Client: 8005 dmg 1.70x vs 8001-8004 0.45x, CD 0; measured 8005
    // 28-42B/cast vs runner-up ~13-17B. Fair slot keeps re-ranking honest.
    basicBiasEvery:1,
    basicFairEvery:12,
    basicNativeOrder:true,
    askDedupeMs:0,
    // User order 2026-12-09: "basic 500ms, Tuyet Hoc uu tien xa truoc". This is
    // the gap between BASIC casts only - a castable Tuyet Hoc always passes and
    // takes the slot first (skillPriority 'tuyet_hoc_first'). Owned by Skill Package via
    // setBasicRetry({askMs}); listed here so apply/drift keep it consistent.
    basicAskMs:280,
    // Cap on the ult pose wait (user order 2026-12-09 "phai doi xong animation
    // moi sang skill 2"). The ask path holds every cast - ult and basic - until
    // the Tuyet Hoc animation ends; this is the self-heal bound if isPlaying ever
    // sticks true. 0 disables the wait (the 400ms thHold still applies).
    thAnimMaxMs:2000,
    // Same skill package on every map, not only the three far rings.
    anyMap:true,
    damageFirst:Object.freeze({enabled:false,fairEvery:8}),
    // Auto Ma Thần + Biến Thân are packaged here for drift/apply/status. The
    // two owning modules stay authoritative: no direct Transforming() call.
    maThan:Object.freeze({enabled:true}),
    transform:Object.freeze({enabled:true}),
    holyRelicSkills:HOLY_RELIC_SKILLS
  });
  // Clone tab mirrors the main module list. The 10ms experiment uses the same
  // gaps/caps on both tabs; the secondary account is still the first one to
  // watch for server disconnect.
  const CLONE_SAFE=Object.freeze({
    tempo:Object.freeze({scanMs:16,readyWindowMs:32,boostFactor:0.35,castsPerPoll:16}),
    rate:Object.freeze({maxPerSec:18,minGapMs:10,petMaxPerSec:120,petMinGapMs:10,petBasicGapMs:10,fuwaMaxPerSec:120,fuwaMinGapMs:10,rideMaxPerSec:120,rideMinGapMs:10,thanThuMaxPerSec:120,thanThuMinGapMs:10,mansionMaxPerSec:120,mansionMinGapMs:10})
  });
  // On far-ring maps the companion may never close to the 90-unit band while
  // the player walks the 310 ring. Cast from the first scan there instead of
  // waiting for the normal 3s approach timeout.
  const FAR_CAST_APPROACH=Object.freeze({enabled:true,distance:240,castDistance:240,stopDistance:30,minGapMs:300,maxWaitMs:3000,nonBlockingFarRing:true});
  // The 10ms experiment uses the same budget on every map and both roles.
  // The named far-ring preset is kept so rollback can restore it separately.
  const FAR_FAST=Object.freeze({
    tempo:Object.freeze({scanMs:16,readyWindowMs:32,boostFactor:0.35,castsPerPoll:16}),
    rate:Object.freeze({maxPerSec:18,minGapMs:10,petMaxPerSec:120,petMinGapMs:10,petBasicGapMs:10,fuwaMaxPerSec:120,fuwaMinGapMs:10,rideMaxPerSec:120,rideMinGapMs:10,thanThuMaxPerSec:120,thanThuMinGapMs:10,mansionMaxPerSec:120,mansionMinGapMs:10})
  });
  // 2026-12-09 user order: the secondary account runs the SAME policy as main.
  // CLONE_SAFE is kept (and still reachable with configure({cloneSafe:true}))
  // but is no longer the default. Its rate/tempo already matched SKILL_PACKAGE
  // field for field, so this changes no number today - it removes the separate
  // clone profile so a later edit of CLONE_SAFE cannot silently downgrade the
  // clone again.
  const packageRuntime={cloneSafe:false,actorRole:'main',maThan:true,transform:true};
  // Trừ Tiên is a basic-only PvP map: forcing Tuyệt Học there makes the server
  // reject the cast with "tham số vô hiệu". The rest of the package still applies.
/* ---- [2] Gói skill hiệu lực + chọn mục tiêu ---- */
  function isTruTien(){return String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'')==='TRU_TIEN';}
  function effectivePackage(){
    const control=(W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())??{};
    const source=String(control.profileSource??'');
    const cloneId=String(W.KVPV_DAILY?.config?.tinhThanCloneId??'');
    // Only explicit signals qualify: a profile inherited from main, or this
    // actor being the configured clone. Never infer a clone from an unset
    // main/clone pair — two mirrored tabs would both downgrade to CLONE_SAFE.
    const inherited=source.includes('fallback')||source.includes('from_main');
    const explicitClone=!!cloneId&&cloneId===actor;
    // An explicit per-actor profile role wins over profileSource. A clone that
    // owns a full profile reports "own" and must not silently inherit the main
    // 80/s budget; two active actors would otherwise both run the main rate.
    const role=String(control.companionRole??'').toLowerCase();
    const explicitRole=role==='clone'||role==='main'?role:'';
    packageRuntime.actorRole=explicitRole||((inherited||explicitClone)?'clone':'main');
    // Auto Ma Thần / Biến Thân follow the same runtime override on the main and
    // clone budgets and on every map, including the far ring. PvP dodge rides
    // the same object: it is a runtime switch of the one dodge owner (75), not
    // a second dodge implementation, so the package can carry and repair it.
    const autoSkills={maThan:{enabled:packageRuntime.maThan},transform:{enabled:packageRuntime.transform}};
    const base=(packageRuntime.actorRole==='clone'&&packageRuntime.cloneSafe)
      ?{...SKILL_PACKAGE,...autoSkills,tempo:CLONE_SAFE.tempo,rate:CLONE_SAFE.rate}
      :{...SKILL_PACKAGE,...autoSkills};
    if(farRingScope())return {...base,approach:FAR_CAST_APPROACH,
      tempo:packageRuntime.actorRole==='main'?FAR_FAST.tempo:base.tempo,
      rate:packageRuntime.actorRole==='main'?FAR_FAST.rate:base.rate};
    return base;
  }
  // Separate from the cast budget: moving a companion is a native path request,
  // not a skill send. Keep it sparse so it cannot restart pathfinding every scan.
  const approach={enabled:true,distance:240,castDistance:240,stopDistance:30,minGapMs:300,maxWaitMs:3000,nonBlockingFarRing:true};
  // Native Dinh Thự only shows its avatar while a skill is playing. Re-assert
  // visibility every scan when the native context still exists. This is visual
  // only: no fake context, no target/cooldown/RPC/server change.
  const mansionVisual={enabled:true,checks:0,restored:0,lastReason:'not_checked'};


  const S={enabled:true,timer:null,timerMs:tempo.scanMs,role:null,ride:null,mansion:null,mansionAttempts:0,dispatching:false,reason:'starting',lastError:'',
    farSupport:true,farSupportSkips:0,lastFarSupport:false,continuous:true,companionCursor:0,approachAt:{pet:-Infinity,fuwa:-Infinity},approachSince:{pet:0,fuwa:0},approachMoves:{pet:0,fuwa:0},approachThrottled:{pet:0,fuwa:0},approachRunning:{pet:0,fuwa:0},approachTimeouts:{pet:0,fuwa:0},approachReason:{pet:'not_checked',fuwa:'not_checked'},approachDistance:{pet:null,fuwa:null},approachFallbackUntil:{pet:0,fuwa:0},lastApproach:null,

    attempts:carry?.actor===actor?Number(carry.attempts)||0:0,nativeCastSignals:carry?.actor===actor?Number(carry.nativeCastSignals)||0:0,castRejected:carry?.actor===actor?Number(carry.castRejected)||0:0,selectionRetargets:carry?.actor===actor?Number(carry.selectionRetargets)||0:0,lastSkill:null,lastSkillByCompanion:{pet:null,fuwa:null,ride:null,than_thu:null,mansion:null},skillCastsByCompanion:{pet:Object.create(null),fuwa:Object.create(null),ride:Object.create(null),than_thu:Object.create(null),mansion:Object.create(null),other:Object.create(null)},lastTarget:null,nativeAutoAttempts:0,perCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},lastCompanion:null,companionTurn:0,phucOaCursor:0,thanThuCursor:0,rideCursor:0,mansionCursor:0,reasonByCompanion:{pet:'not_checked',fuwa:'not_checked',ride:'not_checked',than_thu:'not_checked',mansion:'not_checked'},rejectedByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},rejectedBySkillByCompanion:{pet:{},fuwa:{},ride:{},than_thu:{},mansion:{}},
    sources:{pet:true,fuwa:true,ride:true,than_thu:true,cloak:true,mansion:true},stackBlocked:W.__KVPV_COMPANION_STACK_BLOCKED===true,stackRecoveries:0,stackRecoveredAt:0,
    lastCastAtByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},
    attemptedByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},attemptsBySkillByCompanion:{pet:{},fuwa:{},ride:{},than_thu:{},mansion:{}},
    dispatchedByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},
    lastAttemptAtByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},
    pendingCastByCompanion:{},
    signalLatencyByCompanion:{pet:null,fuwa:null,ride:null,than_thu:null,mansion:null},
    selectionMismatchesByCompanion:Object.fromEntries(['pet','fuwa','ride','than_thu','mansion'].map(key=>[key,carry?.actor===actor?Math.max(0,Number(carry.selectionMismatchesByCompanion?.[key])||0):0])),errorsByCompanion:{pet:0,fuwa:0,ride:0,than_thu:0,mansion:0},
    lastSelectionMismatchByCompanion:{pet:null,fuwa:null,ride:null,than_thu:null,mansion:null},
    inRangeByCompanion:{pet:null,fuwa:null,ride:null,than_thu:null,mansion:null},
    cooldownWaitByCompanion:{pet:null,fuwa:null,ride:null,than_thu:null,mansion:null}};

  const prop=__captureESMFunction((__esmLocal1=((r,k)=>r?.property?.get?.(k))),"prop"),types=__captureESMFunction((__esmLocal2=(()=>W._d?._Yct)),"types");

  const component=__captureESMFunction((__esmLocal3=((r,k)=>types()?.[k]?r?.getComponent?.(types()[k]):null)),"component");

/* ---- [3] Mansion, tầm ngắm, thứ tự companion ---- */
  function mansionAvatar(context){return prop(context,'avatar')??component(context,'_Het')?._Qrt??null;}
  function keepMansionVisible(context){
    if(mansionVisual.enabled!==true){mansionVisual.lastReason='visual_disabled';return false;}
    if(!context){mansionVisual.lastReason='no_context';return false;}
    mansionVisual.checks++;
    const avatar=mansionAvatar(context);
    if(!avatar){mansionVisual.lastReason='no_avatar';return false;}
    if(typeof avatar.visible==='boolean'&&avatar.visible===false){
      avatar.visible=true;mansionVisual.restored++;mansionVisual.lastReason='visible_restored';return true;
    }
    mansionVisual.lastReason=typeof avatar.visible==='boolean'?'visible':'visibility_unavailable';
    return false;
  }

  const identity=__captureESMFunction((__esmLocal4=(r=>String(r?.id??prop(r,'id')??''))),"identity");

  const owned=__captureESMFunction((__esmLocal5=(()=>{refreshActor();return !!actor&&actor===String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED;})),"owned");

  const inRoad=__captureESMFunction((__esmLocal6=(()=>Number(W._ft?._po?.ins?.getCfgById?.(Number(W._C?._Mn?._Cn?.currentID))?.[7])===41&&W._Ba?._cm?._q3t?.ins?.getHasTeamByType?.(1)===true&&__getKVPV3()?.enabled!==false)),"inRoad");
  const scope=__captureESMFunction((__esmLocal7=(()=>{if(inRoad())return true;const s=__getKVPV2()?.status?.();return s?.inside===true&&allowed.has(s.kind);})),"scope");
  function targetEligible(target){const hp=prop(target,'hp');return live(target)&&Number(prop(target,'type'))===1&&(!Array.isArray(hp)||Number(hp[0])>0);}
  // On far-ring maps the native isValidTarget() gate uses the player's 250-unit
  // cast band and rejects a verified boss at 310. Companion dispatch must still
  // run there; native SelectSkill/combat/server remain the real authorities.
  function hasTarget(role){const master=component(role,'_Het'),target=master?.target;return targetEligible(target)&&(farRingScope()||master?.isValidTarget?.()===true);}
  function globalScope(role){return !inRoad()&&owned()&&hasTarget(role);}

  const settings=__captureESMFunction((__esmLocal8=(()=>__getKVPV1()?.scopeProfile?.(__getKVPV2()?.status?.()?.kind)??{})),"settings");
  // The skill blocks are mandatory on every map. These three far-ring maps are
  // additionally required to keep the fight at long range: pet/fuwa must not
  // walk into the boss there, and ride/mansion must still cast from the ring.
  const FAR_SUPPORT_SCOPES=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  function farRingScope(){const s=__getKVPV2()?.status?.();return FAR_SUPPORT_SCOPES.includes(String(s?.effectiveKind??s?.kind??''));}
  // Round-robin the dispatch order. With a shared send budget a fixed pet-first
  // order starved the ride companion; every companion now gets a first turn.
  function orderedCompanions(p,forceAll=false){
    const rideOn=forceAll||S.sources.ride!==false;
    const thanThuOn=forceAll||S.sources.than_thu!==false;
    const mansionOn=forceAll||S.sources.mansion!==false||p.mansionFollow===true;
    const base=[['pet',2,forceAll||S.sources.pet!==false],['fuwa',9,forceAll||S.sources.fuwa!==false],['ride',7,rideOn],['than_thu',4,thanThuOn],['mansion',12,mansionOn]];
    const turn=((Number(S.companionTurn)||0)%base.length+base.length)%base.length;
    S.companionTurn=(turn+1)%base.length;
    return [...base.slice(turn),...base.slice(0,turn)];
  }

  const live=__captureESMFunction((__esmLocal9=(r=>{const hp=prop(r,'hp');return !!r&&r.isValid!==false&&Number(prop(r,'status'))!==1024&&(!Array.isArray(hp)||Number(hp[0])>0);})),"live");

  function actorPosition(actor){const p=prop(actor,'position');const x=Number(p?.x),y=Number(p?.y);return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;}
  // Phúc Oa / Linh Thú follow the player. At a 310 ring the companion can sit
  // outside its own attack band even though the player target is verified.
  // Use the companion's own native mover and stop short of the boss; cast gates
  // and the server still decide whether any skill lands.
/* ---- [4] Tiếp cận mục tiêu (approachTarget — native moveTo) ---- */
  function approachTarget(key,context,target){
    if(key!=='pet'&&key!=='fuwa')return false;
    if(approach.enabled!==true){S.approachReason[key]='approach_disabled';return false;}
    if(!live(context)||!live(target)){S.approachReason[key]='invalid_companion_or_target';S.approachSince[key]=0;S.approachFallbackUntil[key]=0;S.approachKey=S.approachKey||{};S.approachKey[key]='';return false;}
    S.approachKey=S.approachKey||{};
    const approachKey=String((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]??'')+'/'+String(prop(target,'id')??target.id??'')+'/'+String(prop(target,'occ')??'');
    if(S.approachKey[key]!==approachKey){S.approachKey[key]=approachKey;S.approachSince[key]=0;S.approachFallbackUntil[key]=0;S.approachAt[key]=-Infinity;}
    // Abigail 2026-12-15: pet/fuwa must enter their own cast range of the boss
    // in Linh Lung/Thien Quan/Phu Van. Player stands at 310, pet follows the
    // player, native pet range ~250, so holding the ring starved pet casts.
    const farRing=farRingScope();
    const a=actorPosition(context),b=actorPosition(target);
    if(!a||!b){S.approachReason[key]='position_unavailable';return false;}
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);S.approachDistance[key]=Math.round(d);
    const castAt=Number(approach.castDistance)||Number(approach.stopDistance)||30;
    // Far-ring maps keep casting while the companion walks toward the boss, and
    // that case already returned above. Every path below is non-far-ring, so the
    // old non-blocking branch could never apply: the answer is always "block".
    // Dropping the closure also stops it from re-probing farRingScope() on every
    // return (six status() probes per approach check before this).
    // Only hold the cast when we can see both positions and a native mover
    // exists. Without that information, keep the previous farSupport behavior.
    if(!Number.isFinite(d)||d<=castAt){S.approachReason[key]='cast_distance_reached';S.approachSince[key]=0;if(S.approachTimeouts)S.approachTimeouts[key]=Math.floor((Number(S.approachTimeouts[key])||0)/2);return false;}
    // A follower may never reach the small cast band from the 310 ring. Do not
    // block casts forever: after a bounded native move attempt, fall back to
    // farSupport and let SelectSkill/combat/server decide the hit.
    const nowFallback=Date.now();
    if(!Number(S.approachSince[key]))S.approachSince[key]=nowFallback;
    const baseMaxWait=Number(approach.maxWaitMs);
    const timeouts=Number(S.approachTimeouts?.[key])||0;
    // Repeated approach timeouts mean the follower cannot close: shrink
    // the cast-blocking wait (floor 1000ms) instead of paying 3s forever.
    const maxWaitMs=Number.isFinite(baseMaxWait)?Math.max(1000,baseMaxWait-Math.max(0,timeouts-2)*250):baseMaxWait;
    if(Number.isFinite(maxWaitMs)&&maxWaitMs>=0&&nowFallback-S.approachSince[key]>=maxWaitMs){
      // Latch the fallback: resetting approachSince alone re-blocked casting
      // for another maxWaitMs on the very next tick, so a companion that
      // could not close (player dragged, path blocked) cast ~1 tick per 3s.
      // Keep issuing the native move, but do not hold casts for 10s.
      S.approachTimeouts[key]=(Number(S.approachTimeouts[key])||0)+1;S.approachReason[key]='approach_timeout_fallback';S.approachSince[key]=0;
      S.approachFallbackUntil[key]=nowFallback+10000;return false;
    }
    if(Number(S.approachFallbackUntil[key]||0)>0){
      // Same target still out of band after the latch: renew instead of
      // re-blocking casts for another maxWaitMs. Native move keeps issuing.
      if(nowFallback>=Number(S.approachFallbackUntil[key]))S.approachFallbackUntil[key]=nowFallback+10000;
      const mover2=component(context,'_zet');
      if(typeof mover2?.moveTo==='function'&&mover2.running?.()!==true&&nowFallback-(Number(S.approachAt[key])||-Infinity)>=(Number(approach.minGapMs)||0)){
        const stop2=farRing?Math.max(Number(approach.stopDistance)||30,castAt-20):Number(approach.stopDistance)||30,travel2=d-stop2;
        if(travel2>5){S.approachAt[key]=nowFallback;try{mover2.moveTo(Math.round(a.x+dx/d*travel2),Math.round(a.y+dy/d*travel2));S.approachMoves[key]=(Number(S.approachMoves[key])||0)+1;}catch(_){}}
      }
      S.approachReason[key]='approach_fallback_casting';return false;
    }
    const mover=component(context,'_zet');
    if(typeof mover?.moveTo!=='function'){S.approachReason[key]='companion_mover_unavailable';return false;}
    S.approachReason[key]='waiting_companion_approach';S.lastApproach=key;
    const trigger=Number(approach.distance)||240,stop=farRing?Math.max(Number(approach.stopDistance)||30,castAt-20):Number(approach.stopDistance)||30;
    if(d<=trigger)return true;
    const now=Date.now(),gapMs=Number(approach.minGapMs)||0;
    if(now-(Number(S.approachAt[key])||-Infinity)<gapMs){S.approachThrottled[key]=(Number(S.approachThrottled[key])||0)+1;S.approachReason[key]='approach_throttled';return true;}
    if(mover.running?.()===true){S.approachRunning[key]=(Number(S.approachRunning[key])||0)+1;S.approachReason[key]='companion_mover_running';return true;}
    const travel=d-stop;
    if(!Number.isFinite(travel)||travel<=5){S.approachReason[key]='approach_destination_too_close';return true;}
    S.approachAt[key]=now;
    try{mover.moveTo(Math.round(a.x+dx/d*travel),Math.round(a.y+dy/d*travel));}
    catch(e){S.approachReason[key]='native_move_error';S.lastError=String(e?.message??e);return true;}
    S.approachMoves[key]=(Number(S.approachMoves[key])||0)+1;S.approachReason[key]='moving_to_target';
    return true;
  }

/* ---- [5] Chẩn đoán stack lỗi ---- */
  function isStackError(e){return e instanceof RangeError||/Maximum call stack|stack size/i.test(String(e?.message??e));}
  function stackFrameLines(e){const raw=String(e?.stack??'');if(!raw)return [];return raw.split('\n').slice(1,1+Math.max(1,Math.min(40,Number(stackDiag.frames)||12))).map(line=>String(line).trim()).filter(Boolean);}
  function sampleStackDepth(force=false){if(!stackDiag.enabled)return 0;const now=Date.now();if(!force&&now-stackDiag.lastSampleAt<250)return stackDiag.lastDepth;stackDiag.lastSampleAt=now;const raw=String(new Error().stack??'');const depth=raw?Math.max(0,raw.split('\n').length-1):0;stackDiag.lastDepth=depth;if(depth>stackDiag.maxDepth)stackDiag.maxDepth=depth;stackDiag.samples++;return depth;}
  function probeStack(){const depth=sampleStackDepth(true);return {enabled:stackDiag.enabled,depth,maxDepth:stackDiag.maxDepth,samples:stackDiag.samples,last:stackDiag.last?{...stackDiag.last,frames:stackDiag.last.frames.slice()}:null,events:stackDiag.events.slice(),reentries:stackDiag.reentries,guardActive:S.stackBlocked,reason:S.reason,lastError:S.lastError};}
  function captureStackDiag(e,source){if(!stackDiag.enabled)return;const now=Date.now();const name=e?.name??(e instanceof RangeError?'RangeError':'Error');const message=String(e?.message??e);const frames=stackFrameLines(e);const depth=sampleStackDepth(true);const record={at:now,name,message,source:String(source??S.reason??'unknown'),depth,frames};stackDiag.last=record;stackDiag.events.push(record);if(stackDiag.events.length>5)stackDiag.events.shift();}
  // Tiên Kỹ Phúc Oa lives on the companion's own _rtt rows. The native
  // selector can run with onlyCommon=true, which hides those rows from both
  // previewNativeSkill() and selectSkill() even when their cooldown is over.
  const PHUCOA_SKILL_ORDER=Object.freeze([5611,5612,5613,5614]);
  const PHUCOA_SKILL_IDS=new Set(PHUCOA_SKILL_ORDER);
  // User-approved: client-side cooldown rows for Phúc Oa's own Tiên Kỹ skills
  // are zeroed before each native selection, so the rotation never waits for
  // 4/10/14/18s. This cannot override the server's own skill cooldown check.
  const PHUCOA_FORCE_COOLDOWN=true;
  // Tài Quyết Vạn Vật (5614) is the user-requested continuous focus skill.
  // Client rows are still forced ready, but our own 14s gate matches the
  // catalog cooldown so we do not spam the server between real cooldowns.
  const phucOaFocus={skillId:0,cooldownMs:14000,readyAt:0,casts:0};
  // Phúc Oa has no separate basic row in the catalog: all four Tiên Kỹ IDs
  // are active. Use the native common/basic row (_wet) as the basic attack,
  // with _rtt[0] only as fallback. Self-gate is 1ms; global rate still applies.
  const phucOaBasicFocus={enabled:true,skillId:0,cooldownMs:0,readyAt:0,casts:0};
  // Pet basic 8012 (Thú Cưng Đánh Thường) has no self-gate: the pet lane gap
  // (rate.petBasicGapMs) is the throttle, and a pet cast does not consume the
  // character cast budget. Pet skills keep the native cooldown instead.
  const petBasicFocus={skillId:8012,cooldownMs:0,readyAt:0,casts:0};
/* ---- [6] Xoay chiêu theo loại companion ---- */
  function rotatePhucOaSkill(selector){
    const rows=Array.isArray(selector?._rtt)?selector._rtt.filter(row=>
      PHUCOA_SKILL_IDS.has(Number(row?.[0]))):[];
    if(!rows.length)return null;
    if(phucOaFocus.skillId>0){
      if(Date.now()<Number(phucOaFocus.readyAt||0))return null;
      const focusRow=rows.find(row=>Number(row?.[0])===phucOaFocus.skillId);
      if(focusRow){
        if(PHUCOA_FORCE_COOLDOWN)focusRow[1]=0;
        return {id:phucOaFocus.skillId,row:focusRow,focus:true};
      }
    }
    const ids=rows.map(row=>Number(row[0])),start=((Number(S.phucOaCursor)||0)%ids.length+ids.length)%ids.length;
    const picked=companionSkillPick('fuwa',ids,start);
    const row=picked?rows.find(candidate=>Number(candidate?.[0])===picked.id):null;
    if(row){
      if(PHUCOA_FORCE_COOLDOWN)row[1]=0;
      return {id:picked.id,row,cursorKey:'phucOaCursor',cursorValue:picked.cursor};
    }
    return null;
  }
  function rotatePhucOaBasic(selector){
    if(phucOaBasicFocus.enabled!==true)return null;
    if(Date.now()<Number(phucOaBasicFocus.readyAt||0))return {blocked:true};
    const common=Array.isArray(selector?._wet)?selector._wet:[];
    const source=common.find(row=>Number(row?.[0])>0&&!PHUCOA_SKILL_IDS.has(Number(row[0])));
    if(!source)return null;
    const id=Number(source[0]);phucOaBasicFocus.skillId=id;
    return {id,row:[source[0],0,source[2]]};
  }
  function rotatePetBasicSkill(selector){
    if(petBasicFocus.skillId<=0)return null;
    const target=petBasicFocus.skillId;
    const readyRows=Array.isArray(selector?._rtt)?selector._rtt:null;
    const commonRows=Array.isArray(selector?._wet)?selector._wet:null;
    let source=null,petSkill=null;
    // One pass over both row lists: find the basic row and remember every pet
    // row's own duration. A pet skill missing from COMPANION_CD_MS had cd=0,
    // i.e. it was asked on every scan; the row length is the only cooldown the
    // client publishes, so cooldownWaitMs() needs it to gate pet skills
    // natively. No spread/filter allocation per call.
    for(let pass=0;pass<2;pass++){
      const rows=pass===0?readyRows:commonRows;
      if(!rows)continue;
      for(const row of rows){
        const id=Number(row?.[0]);
        if(!(id>0))continue;
        const len=Number(row?.[2]);
        if(len>0)companionCooldown.nativeDuration[id]=len;
        if(source===null&&id===target)source=row;
        if(petSkill===null&&id===4001)petSkill=row;
      }
    }
    // Mang Chang 4001 (client: up to 5.7x dmg, CD 5s) outranks basic 8012
    // whenever its native row is due and our full-CD gate has elapsed.
    // Previously basic focus shadowed it forever, so pet never cast it.
    if(petSkill&&Number(petSkill[1])<=Date.now()&&cooldownWaitMs(4001,'pet')<=0)
      return {id:4001,row:[petSkill[0],0,petSkill[2]]};
    if(!source)return null;
    if(Date.now()<Number(petBasicFocus.readyAt||0))return {blocked:true};
    return {id:target,row:[source[0],0,source[2]]};
  }
  // User-approved upgrade: the four Thần Thú IDs with an active client action
  // (7701/7702/7703/7708), the 5402..5419 Thú Cưỡi / Điển Tàng basic block
  // ordered by damage, and the three Ảo Hóa skills. All are targetKind 0 with
  // a 1300ms client cooldown, so the 25-skill cycle can stay ahead of a single
  // skill's cooldown. The remaining 77xx IDs are passive/support in the client
  // config and were producing server-rejected requests; they stay out.
  const THAN_THU_SKILL_ORDER=Object.freeze([7701,7702,7703,7708]);
  const THAN_THU_SKILL_IDS=new Set(THAN_THU_SKILL_ORDER);
  const MOUNT_BASIC_SKILL_ORDER=Object.freeze([
    5423,5424,5425,5426,5427,5428,5429,5430,5431,5406,5407,5408,5409,5410,5411,5418,5419,5405,5417,5404,5416,5403,5415,5402,5412,5413,5414
  ]);
  const MOUNT_ILLUSION_SKILL_ORDER=Object.freeze([5420,5421,5422]);
  const MOUNT_SKILL_ORDER=Object.freeze([...MOUNT_BASIC_SKILL_ORDER,...MOUNT_ILLUSION_SKILL_ORDER]);
  const RIDE_SKILL_ORDER=Object.freeze([...THAN_THU_SKILL_ORDER,...MOUNT_SKILL_ORDER]);
  const MOUNT_SKILL_IDS=new Set(MOUNT_SKILL_ORDER);
  // Client bundle evidence (modo.bin, rideContext creation): the type-7
  // context gets selector _Eet with common=[] and filter
  // cfg[4]===1 && cfg[5]===2 (type=active, action=2). Its _rtt is built
  // from the player's learned skills matching that filter, so the rows are
  // the action-2 family (3614 + 3801..3874, CD 30s), never mount basics
  // 54xx (type0/action0) and never Than Thu 77xx (type1/action0 = player
  // selector; 7703 is RescueSkillId). That mismatch was why ride/than_thu
  // waited forever with waiting_native_*_skills.
  const RIDE_NATIVE_SKILL_ORDER=Object.freeze([3614,
    ...Array.from({length:74},(_,i)=>3801+i).filter(id=>id!==3807&&id!==3811)]);
  const RIDE_LANE_SKILL_IDS=new Set([...MOUNT_SKILL_ORDER,...RIDE_NATIVE_SKILL_ORDER]);
  const RIDE_FORCE_COOLDOWN=true;
  function rotateRideSkill(selector,family='ride'){
    const thanThu=family==='than_thu';
    const ids=thanThu?THAN_THU_SKILL_IDS:RIDE_LANE_SKILL_IDS;
    const cursorKey=thanThu?'thanThuCursor':'rideCursor';
    // Client combat() hard-blocks ride skills 3812/3835 in scene 2403
    // (silent return): picking them burns attempt/cooldown for nothing.
    const scene2403=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID)===2403;
    const existing=[...(Array.isArray(selector?._rtt)?selector._rtt:[]),...(Array.isArray(selector?._wet)?selector._wet:[])].filter(row=>ids.has(Number(row?.[0]))&&!(scene2403&&(Number(row?.[0])===3812||Number(row?.[0])===3835)));
    if(!existing.length)return null;
    const candidates=existing.map(row=>Number(row[0]));
    const cursor=((Number(S[cursorKey])||0)%candidates.length+candidates.length)%candidates.length;
    const picked=companionSkillPick(thanThu?'than_thu':'ride',candidates,cursor);
    if(!picked)return null;
    const id=picked.id;
    const source=existing.find(candidate=>Number(candidate?.[0])===id);
    // Keep native duration fresh like pet/generic lanes: catalog CD can
    // drift on game updates, row[2] is the client's own duration.
    if(Number(source?.[2])>0)companionCooldown.nativeDuration[id]=Number(source[2]);
    const row=[...source];
    if(RIDE_FORCE_COOLDOWN)row[1]=0;
    return {id,row,cursorKey,cursorValue:picked.cursor};
  }
  // Any companion row can be cloned to ready for the selector without mutating
  // the native cooldown table. The global rate limiter below is the real gate.
  function rotateGenericSkill(selector,key='other'){
    const rows=[...(Array.isArray(selector?._rtt)?selector._rtt:[]),...(Array.isArray(selector?._wet)?selector._wet:[])]
      .filter(row=>Number(row?.[0])>0&&!HOLY_RELIC_NON_CAST.has(Number(row[0]))&&!COMPANION_PASSIVE_NON_CAST.has(Number(row[0])));
    if(!rows.length)return null;
    const cursorKey=key==='mansion'?'mansionCursor':'companionCursor';
    const ids=rows.map(row=>Number(row[0])),start=((Number(S[cursorKey])||0)%ids.length+ids.length)%ids.length;
    const lane=['pet','fuwa','ride','than_thu','mansion'].includes(key)?key:'other';
    const picked=companionSkillPick(lane,ids,start);
    const source=picked?rows.find(row=>Number(row[0])===picked.id):null;
    if(!source)return null;
    const id=picked.id,len=Number(source[2]),due=Number(source[1]),now=Date.now();
    // The sweep forces row[1]=0, so the native selector never advances this
    // timestamp. Keep the row's own duration and infer the last cast from a
    // future native due time (same contract as TH row[2] in 08): otherwise an
    // unknown id has cd=0 and every cooldown-locked ask still goes to server.
    if(Number.isFinite(len)&&len>0){
      companionCooldown.nativeDuration[id]=len;
      if(Number.isFinite(due)&&due>now){
        const castAt=due-len;
        if(!Object.prototype.hasOwnProperty.call(companionCooldown.lastAt,id)||castAt>Number(companionCooldown.lastAt[id]))
          companionCooldown.lastAt[id]=castAt;
      }
    }
    return {id,row:[id,0,len>0?len:0],cursorKey,cursorValue:picked.cursor};
  }
/* ---- [7] Hồi chiêu + chọn skill ---- */
  function skillCooldownMs(id){
    const n=Number(id);
    if(Object.prototype.hasOwnProperty.call(COMPANION_CD_MS,n))return COMPANION_CD_MS[n];
    if(n>=5402&&n<=5431)return 1300;
    if(n===3614)return 10000;
    if(n>=3801&&n<=3874)return 30000;
    return 0;
  }
  function companionSkillOrder(lane,ids){
    if(lane==='ride')return MOUNT_SKILL_ORDER;
    if(lane==='than_thu')return THAN_THU_SKILL_ORDER;
    if(lane==='fuwa')return PHUCOA_SKILL_ORDER;
    if(lane==='mansion')return Array.isArray(ids)?ids:[];
    return Array.isArray(ids)?ids:[];
  }
  function companionSkillPrior(lane,id,order){
    const index=order.indexOf(id),total=order.length||1;
    const orderPrior=index>=0?(total-index)/total:0.5;
    const cd=skillCooldownMs(id),cdPrior=cd>0?Math.min(1,1500/cd):1;
    return Math.max(0.05,0.7*orderPrior+0.3*cdPrior);
  }
  function skillUcbReady(lane,ids){
    const casts=skillUcb.casts[lane]||Object.create(null),score=skillUcb.score[lane]||Object.create(null);
    return ids.some(id=>(Number(casts[id])||0)>=SKILL_UCB.minCasts&&(Number(score[id])||0)>0);
  }
  function companionSkillRank(lane,ids){
    const order=companionSkillOrder(lane,ids),scores=skillUcb.score[lane]||Object.create(null);
    const casts=skillUcb.casts[lane]||Object.create(null);
    let total=0;for(const id of ids)total+=Number(casts[id])||0;
    return ids.map((id,index)=>{
      const prior=companionSkillPrior(lane,id,order.length?order:ids);
      const n=Number(casts[id])||0,mean=Number(scores[id])||0;
      const base=mean>0?mean:prior;
      const bonus=SKILL_UCB.explore*Math.max(mean,prior)*Math.sqrt(Math.log(total+2)/(n+SKILL_UCB.pseudoCasts+1));
      return {id,score:base+bonus,mean,prior,n,index};
    }).sort((a,b)=>b.score-a.score||a.index-b.index);
  }
  let statsScene=null,statsDecayAt=0;
  function halveSkillStats(){
    for(const lane of ['pet','fuwa','ride','than_thu','mansion']){
      for(const id of Object.keys(S.attemptsBySkillByCompanion[lane]||{}))
        S.attemptsBySkillByCompanion[lane][id]=Math.floor(S.attemptsBySkillByCompanion[lane][id]/2);
      const casts=S.skillCastsByCompanion[lane]||{};
      for(const id of Object.keys(casts))casts[id]=Math.floor(casts[id]/2);
      const rejected=S.rejectedBySkillByCompanion?.[lane]||{};
      for(const id of Object.keys(rejected))rejected[id]=Math.floor(rejected[id]/2);
      if(S.errorsByCompanion)S.errorsByCompanion[lane]=Math.floor((Number(S.errorsByCompanion[lane])||0)/2);
    }
  }
  function decaySkillStatsOnSceneChange(){
    const now=Date.now();
    if(!statsDecayAt)statsDecayAt=now;
    // Long same-map sessions: evidence halves every 10 minutes so a
    // deprioritized skill periodically re-proves itself.
    if(now-statsDecayAt>=600000){statsDecayAt=now;halveSkillStats();}
    const scene=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID);
    if(!Number.isFinite(scene)||scene===statsScene)return;
    const first=statsScene===null;statsScene=scene;if(first)return;
    // Scene rules (allowlist, blocked ids) differ per map: halve the
    // evidence so a deprioritized skill can recover instead of being
    // banned forever by another scene's failures.
    halveSkillStats();
  }
  function companionSkillPick(lane,ids,cursor){
    decaySkillStatsOnSceneChange();
    const list=[...new Set(ids.map(Number).filter(id=>Number.isSafeInteger(id)&&id>0))];
    if(!list.length)return null;
    const start=((Number(cursor)||0)%list.length+list.length)%list.length;
    const ready=list.filter(id=>cooldownWaitMs(id,lane)<=0);
    // Measured confirm-rate: a skill attempted >=5 times with <20% 1039
    // confirmation is being swallowed by native; deprioritize it while a
    // healthier alternative exists (never block the only candidate).
    const healthy=ready.filter(id=>{const att=S.attemptsBySkillByCompanion[lane]?.[id]||0;
      if(att<5)return true;const conf=Number(S.skillCastsByCompanion[lane]?.[id])||0;return conf/att>=0.2;});
    const pool=healthy.length?healthy:(ready.length?ready:list);
    const picked=skillUcb.enabled&&skillUcbReady(lane,pool)?companionSkillRank(lane,pool)[0]?.id:null;
    const id=picked??pool[start%pool.length];
    // Telemetry rank was a second full map+sort per pick (62.5 scans/s x lanes).
    // Refresh it at most every 2s; the pick above is unchanged.
    if(Date.now()-(skillUcb.rankAt?.[lane]||0)>=2000){(skillUcb.rankAt??={})[lane]=Date.now();
    skillUcb.rank[lane]=companionSkillRank(lane,list).map(r=>({id:r.id,
      score:Math.round(r.score*1000)/1000,mean:Math.round(r.mean*1000)/1000,
      prior:Math.round(r.prior*1000)/1000,n:r.n}));
    try{const shadowPick=W.KVPV_LEARNING?.pick('companion',lane,list.map(String));
      if(shadowPick&&skillUcb.rank[lane][0]){const sh=skillUcb.shadow??(skillUcb.shadow={compared:0,diverged:0,lastLane:null,lastShadow:null,lastActual:null});
        sh.compared++;sh.lastLane=lane;sh.lastShadow=shadowPick.arm;sh.lastActual=skillUcb.rank[lane][0].id;
        if(String(shadowPick.arm)!==String(skillUcb.rank[lane][0].id))sh.diverged++;}}catch(_){}}
    return {id,cursor:((list.indexOf(id)+1)%list.length+list.length)%list.length};
  }
  // 7703 (team revive + 5s invincible shield + heal, CD 60s) and 5613
  // (pure damage-reduction 3s, CD 18s, dmg 0) are defensive: casting them
  // on rotation at full HP burns the real server cooldown before the
  // moment they matter. Hold until own HP drops (or unreadable = cast,
  // fail-open so a missing hp property never disables the skill).
  const DEFENSIVE_HOLD_PCT=Object.freeze({7703:50,5613:70});
/* ---- [8] Phòng thủ + hạn mức tốc độ ---- */
  function defensiveHold(id){
    const pct=DEFENSIVE_HOLD_PCT[Number(id)];if(!pct)return false;
    const hp=prop((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins),'hp');
    if(!Array.isArray(hp)||!(Number(hp[1])>0))return false;
    return Number(hp[0])/Number(hp[1])*100>pct;
  }
  function cooldownWaitMs(id,lane){
    if(defensiveHold(id))return 1000;
    if(thanThuNoCooldown.enabled&&THAN_THU_SKILL_IDS.has(Number(id)))return 0;
    if(rideNoCooldown.enabled&&MOUNT_SKILL_IDS.has(Number(id)))return 0;
    // Pet plain attack (8012): its lane gap is the only throttle. It carries a
    // 200ms row that the selector is already forced past, so a cooldown gate
    // here would only stack a second throttle on the cast the user asked to
    // speed up. Pet *skills* keep the native duration below.
    if(lane==='pet'&&petBasicFocus.skillId>0&&Number(id)===petBasicFocus.skillId)return 0;
    if(companionCooldown.enabled!==true)return 0;
    // Generic rows carry their real native duration; the 5% tuned gate below
    // only applies to the curated table. For an unlisted id the old code had
    // cd=0 and spammed a cast the server could not process until its full cd.
    if(Object.prototype.hasOwnProperty.call(companionCooldown.nativeDuration,id)){
      const cd=Number(companionCooldown.nativeDuration[id]);
      if(cd>0)return Math.max(0,cd-(Date.now()-(Number(companionCooldown.lastAt[id])||0)));
    }
    const cd=skillCooldownMs(id);
    if(cd<=0)return 0;
    // Thần Thú has its own scale so it can be tuned without disabling the
    // server-respecting gate globally or using the rejected full bypass.
    // A pet skill is never scaled: the policy is "pet basic fast, pet skill on
    // its native cooldown", so the full catalog duration applies.
    const scale=lane==='pet'?1:(THAN_THU_SKILL_IDS.has(Number(id))?companionCooldown.thanThuScale:companionCooldown.scale);
    const gate=Math.max(1,Math.round(cd*scale));
    return Math.max(0,gate-(Date.now()-(Number(companionCooldown.lastAt[id])||0)));
  }
  function cooldownObserve(id){companionCooldown.lastAt[id]=Date.now();}

  // Adaptive ceiling (2026-12-15 speed order): start at 18/s, each reject
  // step (+30ms backoff) also drops the ceiling 1/s down to a 10/s floor;
  // accepted casts decay backoff so the ceiling recovers on its own. This
  // probes faster than the old fixed 14/s without holding the disconnect
  // zone when the server starts refusing.
  function effectiveMaxPerSec(){const cap=Math.max(1,Number(rate.maxPerSec)||1);return Math.max(1,Math.min(cap,Math.max(10,cap-Math.floor((Number(rate.backoffMs)||0)/30))));}
  function rateAllow(key,burst=false,id=0){
    const now=Date.now();
    if(now-rate.windowStart>=1000){
      rate.windowStart=now;rate.windowCount=0;
      for(const lane of ['pet','fuwa','ride','than_thu','mansion','other'])rate.laneCounts[lane]=0;
    }
    if(rate.windowCount>=effectiveMaxPerSec())return false;
    if(!rate.lanes||typeof rate.lanes!=='object'||Array.isArray(rate.lanes))rate.lanes={pet:0,fuwa:0,ride:0,than_thu:0,mansion:0,other:0};
    if(!rate.laneCounts||typeof rate.laneCounts!=='object'||Array.isArray(rate.laneCounts))rate.laneCounts={pet:0,fuwa:0,ride:0,than_thu:0,mansion:0,other:0};
    const lane=Object.prototype.hasOwnProperty.call(rate.lanes,key)?key:'other';
    const laneCaps={pet:rate.petMaxPerSec,fuwa:rate.fuwaMaxPerSec,ride:rate.rideMaxPerSec,than_thu:rate.thanThuMaxPerSec,mansion:rate.mansionMaxPerSec};
    const laneGaps={pet:rate.petMinGapMs,fuwa:rate.fuwaMinGapMs,ride:rate.rideMinGapMs,than_thu:rate.thanThuMinGapMs,mansion:rate.mansionMinGapMs};
    const laneCapRaw=laneCaps[lane];
    const laneCap=laneCapRaw===undefined?effectiveMaxPerSec():Math.max(0,Math.min(effectiveMaxPerSec(),Number(laneCapRaw)||0));
    if((Number(rate.laneCounts[lane])||0)>=laneCap)return false;
    const configuredGap=laneGaps[lane];
    const baseGap=configuredGap===undefined?rate.minGapMs:Number(configuredGap)||0;
    // A pet cast is not part of the character cast budget, so the pet plain
    // attack (8012) runs on its own lane gap instead of the pet skill gap.
    // rate.backoffMs is still added below and grows +30ms per rejected cast
    // (cap 300ms), so if the server refuses a faster basic the floor corrects
    // itself upward without another policy change.
    const petBasicGap=Number(rate.petBasicGapMs);
    const laneGap=key==='pet'&&petBasicFocus.skillId>0&&Number(id)===petBasicFocus.skillId&&Number.isFinite(petBasicGap)&&petBasicGap>=0
      ?petBasicGap:baseGap;
    // Lanes are already independent (rate.lanes[lane] holds its own stamp), so
    // there is no lockstep to break. The old (S.attempts*7)%9 term was derived
    // from a global counter, i.e. not jitter but a 0..8ms tax on every gated
    // cast. backoffMs is the real, rejection-driven throttle.
    // Pet now has the same animation bypass as ride, so its per-lane gap must
    // apply to every burst slot too; otherwise 4 casts fire inside one poll.
    const gap=laneGap+rate.backoffMs;
    if(now-(Number(rate.lanes[lane])||0)<gap)return false;
    rate.lanes[lane]=now;rate.lastAt=now;rate.windowCount++;rate.laneCounts[lane]=(Number(rate.laneCounts[lane])||0)+1;
    return true;
  }
  function rateObserve(result){
    if(!S.continuous)return;
    if(result===false)rate.backoffMs=Math.min(300,rate.backoffMs+30);
    else if(rate.backoffMs>0)rate.backoffMs=Math.max(0,rate.backoffMs-5);
  }
  function updateSkillUcb(obs){
    if(!skillUcb.enabled)return;
    const skillRows=obs?.skills||Object.create(null);
    let samples=0;
    for(const lane of COMPANION_UCB_LANES){
      const casts=S.skillCastsByCompanion[lane]||Object.create(null),bySkill=skillRows[lane]||Object.create(null);
      const score=skillUcb.score[lane]||(skillUcb.score[lane]=Object.create(null));
      const totals=skillUcb.casts[lane]||(skillUcb.casts[lane]=Object.create(null));
      const counted=skillUcb.lastCounts[lane]||(skillUcb.lastCounts[lane]=Object.create(null));
      const lastDamage=skillUcb.lastDamage[lane]||(skillUcb.lastDamage[lane]=Object.create(null));
      const ids=new Set([...Object.keys(casts),...Object.keys(bySkill)]);
      const order=Array.from(ids,Number).filter(id=>Number.isSafeInteger(id)&&id>0);
      const priorOrder=companionSkillOrder(lane,order);
      for(const raw of ids){
        const id=Number(raw);
        if(!Number.isSafeInteger(id)||id<=0)continue;
        const total=Number(casts[raw])||0,delta=Math.max(0,total-(Number(counted[raw])||0));
        counted[raw]=total;
        if(delta<=0)continue;
        const damage=Number(bySkill[raw]?.damage)||0,seen=Number(lastDamage[raw])||0;
        const gained=damage>=seen?damage-seen:damage;
        lastDamage[raw]=damage;
        const perCast=gained/delta;
        const prev=Number(score[id])>0?Number(score[id]):companionSkillPrior(lane,id,priorOrder);
        score[id]=prev>0?prev*0.6+perCast*0.4:perCast;
        totals[id]=(Number(totals[id])||0)+delta;
        // Lane 14 shadow consumer: same server-confirmed 1012 damage feeds
        // KVPV_LEARNING; SKILL_UCB still owns the pick until divergence is
        // measured. Optional-chained so learning can never break combat.
        try{W.KVPV_LEARNING?.observe({domain:'companion',context:lane,arm:String(id),reward:perCast,confirmed:true});
          const mapId=W.KVPV_LEARNING?.perception?.()?.mapId;
          if(Number.isFinite(Number(mapId)))W.KVPV_LEARNING.observe({domain:'companion',context:lane+':map'+mapId,arm:String(id),reward:perCast,confirmed:true});}catch(_){}
        samples++;
      }
    }
    skillUcb.lastReason=samples?'learning':'waiting_damage';
  }
  function adaptiveRateTick(){
    if(!adaptiveLanes.enabled)return;
    const now=Date.now();
    if(now-adaptiveLanes.lastAt<adaptiveLanes.intervalMs)return;
    const elapsed=adaptiveLanes.lastAt?now-adaptiveLanes.lastAt:adaptiveLanes.intervalMs;
    adaptiveLanes.lastAt=now;
    const obs=(W.KVPV_SKILL_ASYNC_OBSERVER?.statusLite?.()??W.KVPV_SKILL_ASYNC_OBSERVER?.status?.())?.companionLanes;
    if(!obs||obs.enabled!==true){adaptiveLanes.lastReason='observer_unavailable';return;}
    updateSkillUcb(obs);
    const lanes=['pet','fuwa','ride','than_thu'],scores=Object.create(null),castsByLane=Object.create(null);
    for(const lane of lanes){
      const casts=Math.max(0,(S.perCompanion[lane]||0)-(Number(adaptiveLanes.lastCounts[lane])||0));
      adaptiveLanes.lastCounts[lane]=S.perCompanion[lane]||0;castsByLane[lane]=casts;
      const cps=casts*1000/elapsed,dps=Number(obs.damagePerSec?.[lane])||0;
      const perCast=cps>0?dps/cps:0,prev=Number(adaptiveLanes.score[lane])||0;
      scores[lane]=perCast>0?(prev>0?prev*0.6+perCast*0.4:perCast):prev;
      adaptiveLanes.score[lane]=scores[lane];
    }
    const best=Math.max(...lanes.map(l=>scores[l]||0));
    if(best<=0){adaptiveLanes.lastReason='no_damage_sample';return;}
    adaptiveLanes.ticks++;
    for(const lane of lanes){
      const ratio=(scores[lane]||0)/best,bounds=adaptiveLanes.bounds[lane],key=adaptiveLanes.gapKey[lane];
      let target=Number(adaptiveLanes.gaps[lane])||bounds[0];
      if(castsByLane[lane]<=0)target=Math.max(bounds[0],target-20);
      else if(ratio>=0.75)target-=20;else if(ratio<=0.35)target+=20;
      const health=laneHealthScore(lane);
      if(health<60)target+=20;
      target=Math.max(bounds[0],Math.min(bounds[1],target));
      if(target!==rate[key])rate[key]=target;
      adaptiveLanes.gaps[lane]=target;
    }
    adaptiveLanes.lastReason='adjusted';
    adaptiveLanes.history.push({at:now,scores:{...scores},gaps:{...adaptiveLanes.gaps}});
    if(adaptiveLanes.history.length>16)adaptiveLanes.history.shift();
  }
/* ---- [9] Hồi phục stack ---- */
  function clearStackRecoveryTimer(){
    if(stackRecovery.timer===null)return;
    (W.clearTimeout??clearTimeout).call(W,stackRecovery.timer);
    stackRecovery.timer=null;
  }
  function scheduleStackRecovery(){
    clearStackRecoveryTimer();
    if(!stackRecovery.enabled)return;
    const delay=Math.max(0,Math.min(60000,Number(stackRecovery.delayMs)||0));
    stackRecovery.timer=(W.setTimeout??setTimeout).call(W,()=>{
      stackRecovery.timer=null;
      if(!owned()){S.stackBlocked=false;W.__KVPV_COMPANION_STACK_BLOCKED=false;scheduleScan(250);return;}
      S.stackBlocked=false;W.__KVPV_COMPANION_STACK_BLOCKED=false;
      stackRecovery.recoveries++;S.stackRecoveries=stackRecovery.recoveries;
      stackRecovery.reducedUntil=Date.now()+Math.max(0,Math.min(60000,Number(stackRecovery.reducedMs)||0));
      stackRecovery.lastAt=Date.now();S.stackRecoveredAt=stackRecovery.lastAt;
      S.reason='recovered_from_stack_guard';S.lastError='';
      try{scheduleScan(Math.max(250,tempo.scanMs));}
      catch(e){S.lastError=String(e?.message??e);}
    },delay);
  }
  function blockOnStackError(e,source){
    if(!isStackError(e))return false;
    captureStackDiag(e,source);
    S.stackBlocked=true;W.__KVPV_COMPANION_STACK_BLOCKED=true;
    S.reason='native_stack_guard';S.lastError=String(e?.message??e);
    if(stackRecovery.enabled)clearScanTimer();
    scheduleStackRecovery();
    return true;
  }

/* ---- [10] Tín hiệu cast người chơi + preview native ---- */
  function playerSkill(role,id){const s=component(role,'_Eet');if(!Number.isSafeInteger(id)||id<=0)return false;const hit=__captureESMFunction((__esmLocal11=(r=>Number(r?.[0])===id)),"");return (s?._rtt??[]).some(hit)||(s?._wet??[]).some(hit);}
__esmLocal10=playerSkill;

  function previewNativeSkill(selector){
    if(Number(prop(selector,'type'))===4){
      const forced=Number((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skillIdIsPlayBySer);
      if(forced)return {id:forced,boundary:false,forced:true};
    }
    let ready=Array.isArray(selector?._rtt)?selector._rtt:[],common=Array.isArray(selector?._wet)?selector._wet:[],mode=1;
    const transform=W._Ba?._s3?._ZJ?.ins;
    if(transform&&transform.curShowId!=0&&selector?._Net===0){
      const skills=transform.getTransformingSkills();
      ready=Array.isArray(skills?.skills)?skills.skills:[];common=Array.isArray(skills?.comSkills)?skills.comSkills:[];mode=2;
    }else if(selector?._Net===3)mode=3;
    else if(selector?._Net===4)mode=4;
    else if(selector?._Net===7)mode=5;
    const now=Date.now();
    let id=-1,nextReady=null,nextReadyAt=null,pickedRow=null;
    if(!selector?._Cet)for(const row of ready){
      const rowId=Number(row?.[0]);if(!Number.isSafeInteger(rowId)||rowId<=0)continue;
      const readyAt=Number(row?.[1]);
      if(readyAt<now){id=rowId;pickedRow=row;break;}
      if(nextReady===null&&Number.isFinite(readyAt)&&readyAt<=now+tempo.readyWindowMs){nextReady=rowId;nextReadyAt=readyAt;}
    }
    if(id===-1&&common.length){
      let index;const tet=Number(selector?._Tet);
      if(!Number.isFinite(tet)||tet===-1){
        const exterior=prop(selector,'exterior');
        index=mode!==1||Number(exterior?.[5])>0?0:1;
        if(index>=common.length)index=0;
        const row=common[index],readyAt=Number(row?.[1]);
        if(row&&readyAt<now){id=Number(row[0]);pickedRow=row;}
        else if(Number.isFinite(readyAt)&&readyAt<=now+tempo.readyWindowMs)return {id:Number(row?.[0]??-1),boundary:true,waitMs:Math.max(0,readyAt-now)};
      }else{
        index=(tet+1)%common.length;
        if(mode===1&&index===0)index=Number(prop(selector,'exterior')?.[5])>0?0:1;
        if(index>=common.length)index=0;
        id=Number(common[index]?.[0]??-1);pickedRow=common[index]??null;
      }
    }
    if(id===-1&&nextReady!==null)return {id:nextReady,boundary:true,waitMs:Math.max(0,nextReadyAt-now)};
    const row=pickedRow??ready.find(r=>Number(r?.[0])===id)??common.find(r=>Number(r?.[0])===id);
    const readyAt=Number(row?.[1]);
    const boundary=Number.isFinite(readyAt)&&readyAt>now&&readyAt<=now+tempo.readyWindowMs;
    return {id,boundary,waitMs:boundary?readyAt-now:null,forced:false};
  }

  // Context slot names are fixed, so keep them module-scope instead of building
  // "key + 'Context'" for every selector on every scan tick.
  const SCAN_CONTEXT_KEYS=['petContext','fuwaContext','rideContext','mansionContext'];
/* ---- [11] Nhịp quét + tín hiệu cưỡi / mansion ---- */
  function nextScanInterval(){try{
    const now=Date.now();
    let nearestReadyMs=Infinity;
    for(const key of SCAN_CONTEXT_KEYS){
      const selector=component(prop(S.role,key),'_Eet');
      if(!selector)continue;
      let preview;try{preview=previewNativeSkill(selector);}catch(_){continue;}
      if(preview?.boundary&&Number.isFinite(preview.waitMs)&&preview.waitMs>=0)
        nearestReadyMs=Math.min(nearestReadyMs,preview.waitMs);
    }
    // Exact-expiry wake: a skill due inside the ready window wakes the scan
    // at its due instant (floor 1ms), not at the next 16ms poll phase. The
    // old Math.max(scanMs,...) made the boost dead code at scanMs=100.
    const floor=Number(W.__KVPV_PERF_GOVERNOR?.scanFloorMs)||0;
    if(!S.role)return Math.max(250,floor);
    return Math.max(floor,nearestReadyMs<=tempo.readyWindowMs
      ?Math.max(1,Math.min(tempo.scanMs,Math.ceil(nearestReadyMs)))
      :tempo.scanMs);
    }catch(_){return S.role?tempo.scanMs:250;}
  }

  function clearScanTimer(){
    if(S.timer===null)return;
    const timers=__getKVPV4()?.timers;
    (timers?.clearTimeout??W.clearTimeout)(S.timer);
    (timers?.clearInterval??W.clearInterval)(S.timer);
    S.timer=null;
  }
  let scanCallbackDepth=0;
  function scheduleScan(ms){
    if(!S.enabled)return;
    // Timeout chain, not setInterval: each delay is measured from the end of
    // the previous scan, so an exact-expiry wake (nextScanInterval) lands on
    // the due instant instead of the next fixed poll phase. The chain must
    // self-heal: a throwing probe/sync never leaves companion without a scan.
    clearScanTimer();
    S.timerMs=Number.isFinite(Number(ms))&&Number(ms)>=0?Number(ms):tempo.scanMs;
    try{
      S.timer=(__getKVPV4()?.timers?.setTimeout??W.setTimeout)(()=>{
        S.timer=null;scanCallbackDepth++;
        try{sync(false);}
        catch(e){S.lastError=String(e?.message??e);}
        finally{scanCallbackDepth--;if(S.enabled&&!S.stackBlocked)scheduleScan(nextScanInterval());}
      },S.timerMs);
    }catch(e){S.timer=null;S.lastError=String(e?.message??e);}
  }

  function rideSignal(){if(S.enabled)S.nativeCastSignals++;}
  // combat() returns undefined on a silent native noop, so a cast is only
  // DISPATCHED when the matching 1039 (targetId,skillId) arrives on that
  // companion context. Attempts are stamped separately as bot-gate proof.
  function companionCastSignal(key,targetId,skillId){
    if(!S.enabled)return;S.nativeCastSignals++;
    const pending=S.pendingCastByCompanion[key];
    if(pending&&Date.now()-Number(pending.at||0)>5000){delete S.pendingCastByCompanion[key];return;}
    if(!pending||Number(skillId)!==pending.skillId||String(targetId)!==pending.targetId)return;
    delete S.pendingCastByCompanion[key];
    const latency=Math.max(0,Date.now()-Number(pending.at||Date.now()));
    const lat=S.signalLatencyByCompanion[key]||(S.signalLatencyByCompanion[key]={last:null,total:0,count:0});
    lat.last=latency;lat.total+=latency;lat.count++;
    S.dispatchedByCompanion[key]=(S.dispatchedByCompanion[key]||0)+1;
    S.lastCastAtByCompanion[key]=Date.now();
    S.lastSkill=pending.skillId;S.lastSkillByCompanion[key]=pending.skillId;
    if(key in S.perCompanion)S.perCompanion[key]++;
    const bucket=S.skillCastsByCompanion[key]||(S.skillCastsByCompanion[key]=Object.create(null));
    bucket[pending.skillId]=(Number(bucket[pending.skillId])||0)+1;
  }
  const signalBound=new Map();
  function bindCastSignal(key,ctx){
    if(signalBound.get(key)===ctx)return;
    const old=signalBound.get(key);
    try{if(old&&signalBound.get(key+'Handler'))old.off?.(1039,S,signalBound.get(key+'Handler'));}catch(_){}
    if(!ctx||typeof ctx.on!=='function'){signalBound.delete(key);signalBound.delete(key+'Handler');return;}
    const handler=(targetId,skillId)=>companionCastSignal(key,targetId,skillId);
    // 1039 binding is dispatched-telemetry only: a native on() failure must
    // not starve casts. Leave unbound so the next sync retries (self-heal).
    try{ctx.on(1039,S,handler);signalBound.set(key,ctx);signalBound.set(key+'Handler',handler);}
    catch(e){signalBound.delete(key);signalBound.delete(key+'Handler');S.lastError=String(e?.message??e);}
  }
__esmLocal12=rideSignal;


  function setRide(ride){if(ride===S.ride)return;try{S.ride?.off?.(1039,S,rideSignal);}catch(_){}S.ride=ride;try{ride?.on?.(1039,S,rideSignal);}catch(e){S.lastError=String(e?.message??e);}}
__esmLocal13=setRide;


  function setMansion(context){if(context===S.mansion)return;try{S.mansion?.off?.(1039,S,rideSignal);}catch(_){}S.mansion=context;try{context?.on?.(1039,S,rideSignal);}catch(e){S.lastError=String(e?.message??e);}}
__esmLocal14=setMansion;



  function onPlayerCast(targetId,skillId){try{

    // The 16ms sync chain does the same dispatch; a cast event landing
    // right after a burst only duplicates synchronous work in the event
    // handler. Skip bursts closer than one sync period.
    if(Date.now()-Number(S.lastBurstAt||0)<16)return;
    S.lastBurstAt=Date.now();
    if(S.dispatching)stackDiag.reentries++;
    if(!S.enabled||S.dispatching||S.stackBlocked||!owned()||!(scope()||globalScope(S.role)))return;

    const role=S.role,master=component(role,'_Het'),target=master?.target,id=Number(skillId);

    if(!live(role)||Number(prop(role,'type'))!==4||!playerSkill(role,id)||!live(target)||identity(target)!==String(targetId)||
      !hasTarget(role))return;

    if(inRoad()){dispatchRoad(role,target);return;}
    const p=settings();
    const companionOrder=orderedCompanions(p);
    S.dispatching=true;try{for(const [key,type,on] of companionOrder){if(!on)continue;try{followBurst(key,type,role,target);}catch(e){if(!blockOnStackError(e,'player_cast_burst')){S.errorsByCompanion[key]=(S.errorsByCompanion[key]||0)+1;S.lastError=String(e?.message??e);S.reason='error';}}if(S.stackBlocked)break;}}finally{S.dispatching=false;}

  }catch(e){if(!blockOnStackError(e,'player_cast')){S.lastError=String(e?.message??e);S.reason='error';}}}
__esmLocal15=onPlayerCast;


  // Pet / Fuwa / Ride native selector autonomously chooses normal attacks
  // and special skills; only native readiness, animation and range admit casts.
/* ---- [12] Gửi đòn: dispatchNativeCompanions + dispatchRoad ---- */
  function dispatchNativeCompanions(role,target){
    if(S.dispatching)stackDiag.reentries++;
    if(!S.enabled||S.dispatching||S.stackBlocked||!owned()||!(scope()||globalScope(role))||inRoad()||
      (W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true||!live(role)||Number(prop(role,'type'))!==4||
      !live(target)||Number(prop(target,'type'))!==1||
      !hasTarget(role))return;
    const p=settings();
    const companionOrder=orderedCompanions(p);
    S.dispatching=true;
    try{
      for(const [key,type,on] of companionOrder){
        if(!on)continue;
        try{
          S.nativeAutoAttempts+=followBurst(key,type,role,target);
        }
        catch(e){if(!blockOnStackError(e,'native_companion_dispatch')){S.errorsByCompanion[key]=(S.errorsByCompanion[key]||0)+1;S.lastError=String(e?.message??e);S.reason='error';}}
        if(S.stackBlocked)break;
      }
    }finally{S.dispatching=false;}
  }
__esmLocal16=dispatchNativeCompanions;

  let lastRoadDispatch=-Infinity;
  function dispatchRoad(role,target){if(S.dispatching)stackDiag.reentries++;if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true||S.dispatching||S.stackBlocked||Date.now()-lastRoadDispatch<1||!live(role)||Number(prop(role,'type'))!==4||!live(target)||Number(prop(target,'type'))!==1||component(role,'_Het')?.isValidTarget?.()!==true)return;lastRoadDispatch=Date.now();S.dispatching=true;try{const p=settings();for(const [key,type,on] of orderedCompanions(p,true)){if(!on)continue;try{followBurst(key,type,role,target);}catch(e){if(!blockOnStackError(e,'road_dispatch')){S.errorsByCompanion[key]=(S.errorsByCompanion[key]||0)+1;S.lastError=String(e?.message??e);S.reason='error';}}if(S.stackBlocked)break;}}finally{S.dispatching=false;}}
__esmLocal17=dispatchRoad;

  // Target-HP gate, companion lane (logic đợt 3): same package config as the
  // player sweep (SKILL_PACKAGE.hpGate, window.KVPV_HP_GATE overrides live).
  // A strong companion skill (native cooldown >= companionStrongCdMs) aimed
  // at the enemy (targetKind 0; self-targeted kind 1 is never held) waits
  // while the target is at/below hpPct, bounded per lane+skill+target by
  // holdCapMs. The lane just does not cast that tick - player basics and the
  // other lanes keep finishing the target - and the skill fires on the first
  // ask after the cap, a target switch, or HP rising back above hpPct. No
  // basic-kill estimate on this lane: skill UCB is damage/cast per companion
  // skill, not a trusted finisher estimate, so HP% + cap is the whole rule.
  const hpGateHolds=new Map(),hpGateStats={holds:0,capReleases:0,lastReason:'idle'};
  // Client skill table: 7701/7702/7708 deal % of target max HP (15-35% /
  // 10-22% all bosses / 25% all targets) — they are finishers, holding them
  // because the target is nearly dead wastes exactly their best window.
  const PCT_HP_FINISHER_IDS=new Set([7701,7702,7708]);
/* ---- [13] Giữ máu + follow / followBurst ---- */
  function hpGateCompanionHold(key,id,target,targetKind){
    if(targetKind!==0||PCT_HP_FINISHER_IDS.has(Number(id)))return false;
    const over=W.KVPV_HP_GATE;
    const src={...SKILL_PACKAGE.hpGate,...(over&&typeof over==='object'?over:null)};
    if(src.enabled===false)return false;
    const num=(v,d,lo,hi)=>{const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;};
    const hpPct=num(src.hpPct,5,0,50),holdCapMs=num(src.holdCapMs,1200,0,30000),
      strongCdMs=num(src.companionStrongCdMs,10000,0,120000);
    const strongCd=Math.max(skillCooldownMs(id),Number(companionCooldown.nativeDuration[id])||0);
    if(strongCd<strongCdMs)return false;
    const hp=prop(target,'hp'),cur=Array.isArray(hp)?Number(hp[0]):NaN,max=Array.isArray(hp)?Number(hp[1]):NaN;
    if(!(cur>0)||!(max>0))return false;
    const holdKey=key+':'+id+':'+identity(target),now=Date.now();
    if(cur/max*100>hpPct){hpGateHolds.delete(holdKey);return false;}
    let entry=hpGateHolds.get(holdKey);
    if(!entry){
      if(hpGateHolds.size>=64)hpGateHolds.clear();
      entry={since:now,counted:false};hpGateHolds.set(holdKey,entry);hpGateStats.holds++;
    }
    if(now-entry.since>=holdCapMs){
      if(!entry.counted){entry.counted=true;hpGateStats.capReleases++;}
      hpGateStats.lastReason='hold_cap';return false;
    }
    hpGateStats.lastReason='hp_pct';return true;
  }
  function follow(key,type,role,target,burst=false){
    let selector=null,onlyCommonRestore=null,rttRestore=null,forcedPreview=false,focusCooldown=false;
    // Context-diagnostic stamps only (43-context-brain): null = not observed
    // this tick, reported as unknown instead of a stale value. No gate reads
    // these fields.
    let diagInRange=null,diagCooldownWaitMs=null;
    try{

    // Abigail 2026-12-25: Than Thu 77xx casts through the PLAYER selector
    // (role itself, type 4) - the only place 77xx rows exist. 08 excludes
    // 77xx from its Tuyet Hoc pool, so this lane is the single 77xx sender;
    // the scene combat claim below arbitrates against the skill package.
    const context=key==='than_thu'?role:key==='ride'?prop(role,'rideContext'):(key==='mansion'?prop(role,'mansionContext'):prop(role,key+'Context'));
    if(key==='ride')setRide(context);else if(key==='mansion')setMansion(context);

    if(!context||!live(context)||Number(prop(context,'type'))!==type){S.reason='waiting_native_'+key;return;}

    const combat=component(context,'_Het');selector=component(context,'_Eet');

    if(typeof combat?.combat!=='function'||typeof combat?.setTarget!=='function'||typeof selector?.selectSkill!=='function'){S.reason='waiting_native_components';return;}

    // Pet, Thần Thú and Ngự Thú may start their next native-ready skill at this
    // floor even while the previous pose is still playing; Phúc Oa/mansion keep
    // the animation gate. The pet basic (8012) is throttled by
    // rate.petBasicGapMs instead of the pet skill gap, and pet skills by their
    // own native cooldown (cooldownWaitMs). Selector/cooldown/target/range and
    // the shared send budget stay authoritative.
    if((key!=='pet'&&key!=='than_thu'&&key!=='ride'&&key!=='mansion'&&combat._jh?.isPlaying===true)||(!S.continuous&&(typeof combat.isCooldown!=='function'||combat.isCooldown()!==false))){S.reason='native_companion_cooldown';return;}

    const claimFn=W.KVPV?.core?.scene?.combat?.claim;if(typeof claimFn==='function'&&claimFn('50-companion-combat',10,'companion')!==true){S.reason='combat_dispatch_wait';return;}

    // Bring support companions inside their own attack band before asking the
    // native selector for a skill. Do not spend a cast token while the native
    // move is still pending; otherwise the skill fires from the old position.
    if(approachTarget(key,context,target)){diagInRange=false;S.reason='approach_in_progress';return;}

    let preview=previewNativeSkill(selector);
    // Phúc Oa basic focus: prefer the native common row with a 1ms self-gate.
    // On far-ring maps the common row is often a self-buff, not the four
    // Tiên Kỹ attacks. Use the full attack rotation there like normal maps.
    if(key==='fuwa'&&selector&&phucOaBasicFocus.enabled===true&&(!Array.isArray(selector._rtt)||!selector._rtt.some(row=>PHUCOA_SKILL_IDS.has(Number(row?.[0])))||(phucOaFocus.skillId>0&&Date.now()<Number(phucOaFocus.readyAt||0)))){
      const basic=rotatePhucOaBasic(selector);
      if(basic?.blocked){focusCooldown=true;S.reason='phucOa_basic_focus_cooldown';}
      else if(basic){
        try{
          if(rttRestore===null)rttRestore=selector._rtt;
          selector._rtt=[basic.row,...(rttRestore??[]).filter(row=>row!==basic.row)];
          if(onlyCommonRestore===null)onlyCommonRestore=selector.onlyCommon===true;selector.onlyCommon=false;
          forcedPreview=true;
          preview={id:basic.id,boundary:false,waitMs:null,forced:true};
        }catch(e){
          if(rttRestore!==null&&selector)selector._rtt=rttRestore;
          rttRestore=null;S.lastError=String(e?.message??e);
        }
      }
    }
    if(focusCooldown)return;
    // Phúc Oa's own Tiên Kỹ rows are hidden while the native selector is in
    // onlyCommon mode. Borrow that mode for one native selection, and put the
    // next skill in the rotation first so _f7t() cannot keep returning 5613.
    // Both the selector flag and _rtt order are restored in finally below.
    if(key==='fuwa'&&selector&&!forcedPreview){
      const own=rotatePhucOaSkill(selector);
      if(own){
        try{
          rttRestore=selector._rtt;
          selector._rtt=[own.row,...(rttRestore??[]).filter(row=>row!==own.row)];
          if(onlyCommonRestore===null)onlyCommonRestore=selector.onlyCommon===true;selector.onlyCommon=false;
          forcedPreview=true;
          preview={id:own.id,boundary:false,waitMs:null,forced:true,cursorKey:own.cursorKey,cursorValue:own.cursorValue};
        }catch(e){
          if(rttRestore!==null&&selector)selector._rtt=rttRestore;
          rttRestore=null;S.lastError=String(e?.message??e);
        }
      }else if(phucOaFocus.skillId>0){focusCooldown=true;S.reason='phucOa_focus_cooldown';}
    }
    if(focusCooldown)return;
    // Linh Thú basic focus: when the row exists, keep casting 8012 on the fast
    // pet basic lane gap instead of rotating through mixed basic/active rows.
    if(key==='pet'&&selector){
      const basic=rotatePetBasicSkill(selector);
      if(basic?.blocked){S.reason='pet_basic_focus_cooldown';return;}
      if(basic){
        try{
          if(rttRestore===null)rttRestore=selector._rtt;
          selector._rtt=[basic.row,...(rttRestore??[]).filter(row=>row!==basic.row)];
          if(onlyCommonRestore===null)onlyCommonRestore=selector.onlyCommon===true;selector.onlyCommon=false;
          forcedPreview=true;
          preview={id:basic.id,boundary:false,waitMs:null,forced:true};
        }catch(e){
          if(rttRestore!==null&&selector)selector._rtt=rttRestore;
          rttRestore=null;S.lastError=String(e?.message??e);
        }
      }
    }
    // Ngự Thú and Thần Thú share the native rideContext but have separate
    // skill families and separate rate lanes now.
    if((key==='ride'||key==='than_thu')&&selector){
      const own=rotateRideSkill(selector,key);
      if(!own){S.reason=key==='than_thu'?
        // 77xx rows live in the player selector; absent there means not
        // learned / scene-filtered, name that instead of a native wait.
        'than_thu_no_77xx_rows_in_player_selector':'waiting_native_'+key+'_skills';return;}
      try{
        if(rttRestore===null)rttRestore=selector._rtt;
        selector._rtt=[own.row,...(rttRestore??[]).filter(row=>row!==own.row)];
        if(onlyCommonRestore===null)onlyCommonRestore=selector.onlyCommon===true;selector.onlyCommon=false;
        forcedPreview=true;
        preview={id:own.id,boundary:false,waitMs:null,forced:true,cursorKey:own.cursorKey,cursorValue:own.cursorValue};
      }catch(e){
        if(rttRestore!==null&&selector)selector._rtt=rttRestore;
        rttRestore=null;S.lastError=String(e?.message??e);
      }
    }
    // Continuous mode: any other companion row is cloned to ready as well.
    if(S.continuous&&!forcedPreview&&selector){
      const own=rotateGenericSkill(selector,key);
      if(own){
        try{
          if(rttRestore===null)rttRestore=selector._rtt;
          selector._rtt=[own.row,...(rttRestore??[]).filter(row=>row!==own.row)];
          if(onlyCommonRestore===null)onlyCommonRestore=selector.onlyCommon===true;selector.onlyCommon=false;
          forcedPreview=true;
          preview={id:own.id,boundary:false,waitMs:null,forced:true,cursorKey:own.cursorKey,cursorValue:own.cursorValue};
        }catch(e){
          if(rttRestore!==null&&selector)selector._rtt=rttRestore;
          rttRestore=null;S.lastError=String(e?.message??e);
        }
      }
    }
    if(preview?.boundary){S.reason='native_selection_boundary';return;}
    if(!Number.isSafeInteger(preview?.id)||preview.id<=0){S.reason='no_ready_native_skill';return;}
    if(HOLY_RELIC_NON_CAST.has(preview.id)||COMPANION_PASSIVE_NON_CAST.has(preview.id)){S.reason='native_passive_skill';return;}
    const cfg=W._Ba?._Jtt?._ant?.ins?.getCfgById?.(10000*preview.id+1);
    if(!cfg){S.reason='waiting_native_skill_config';return;}
    const targetKind=Number(cfg[15]);
    if(!Number.isFinite(targetKind)){S.reason='waiting_native_skill_target_config';return;}
    if(hpGateCompanionHold(key,preview.id,target,targetKind)){if(preview.cursorKey)S[preview.cursorKey]=preview.cursorValue;S.reason='hp_gate_hold';return;}
    const destination=(targetKind===1||targetKind===2)?role:target;

      combat.setTarget(destination,targetKind);

      if(combat.target!==destination||combat.isValidTarget?.(targetKind)!==true){S.reason='native_target_rejected';return;}

      // Every companion skill block is mandatory on every map. Native range is
      // only a client hint: SelectSkill, target validity, cooldown, animation
      // and the server still decide whether any hit lands.
      const farSupport=S.farSupport!==false&&(scope()||globalScope(role));
      if(typeof combat.isValidRange==='function'){
        diagInRange=combat.isValidRange()===true;
        if(!diagInRange){
          if(!farSupport){S.reason='native_companion_range';return;}
          S.farSupportSkips++;
        }
      }
      S.lastFarSupport=farSupport;

    if(!owned()||!(scope()||globalScope(role))||!live(role)||!live(target)||identity(component(role,'_Het')?.target)!==identity(target)){
      S.reason='combat_context_changed';return;
    }
    const selected=Number(selector.selectSkill());
    // Preview/select contract: only the exact previewed skill may cast. A
    // different return means the live ready list moved (or the shared
    // rideContext selector returned the other lane's family), so drop this
    // ask and re-preview next tick instead of spending this lane's budget.
    const castKind=targetKind;
    if(selected!==preview?.id){
      const selectedCfg=W._Ba?._Jtt?._ant?.ins?.getCfgById?.(10000*selected+1);
      S.reason=!selectedCfg?'native_selection_unknown':(HOLY_RELIC_NON_CAST.has(selected)||COMPANION_PASSIVE_NON_CAST.has(selected))?'native_selection_passive':'native_selection_changed';
      S.selectionMismatchesByCompanion[key]=(S.selectionMismatchesByCompanion[key]||0)+1;
      S.lastSelectionMismatchByCompanion[key]={preview:preview.id,selected,at:Date.now(),reason:S.reason};
      return;
    }
    const cooldownWait=cooldownWaitMs(selected,key);
    diagCooldownWaitMs=cooldownWait;
    if(cooldownWait>0){S.reason='companion_cooldown_half';S.lastError='wait '+cooldownWait+'ms';return;}
    if(S.continuous&&!rateAllow(key,burst,selected)){S.reason='safe_rate_wait';return;}
    if(preview.cursorKey)S[preview.cursorKey]=preview.cursorValue;
    let castResult;
    try{if(typeof combat?.combat==='function')castResult=combat.combat(selected,0,castKind);}
    catch(e){if(blockOnStackError(e,'native_combat_'+key+'_'+selected))return;throw e;}
    rateObserve(castResult);
    if(castResult!==false){
      // Attempted (bot gate / cooldownObserve) != dispatched (1039).
      S.attemptedByCompanion[key]=(S.attemptedByCompanion[key]||0)+1;
      const attBySkill=S.attemptsBySkillByCompanion[key];attBySkill[selected]=(attBySkill[selected]||0)+1;
      S.lastAttemptAtByCompanion[key]=Date.now();
      S.pendingCastByCompanion[key]={skillId:selected,targetId:identity(destination),at:Date.now()};
      cooldownObserve(selected);
    }
    if(key==='fuwa'&&phucOaFocus.skillId>0&&selected===phucOaFocus.skillId&&castResult!==false){
      phucOaFocus.readyAt=Date.now()+(Number.isFinite(Number(phucOaFocus.cooldownMs))?Number(phucOaFocus.cooldownMs):14000);
      phucOaFocus.casts++;
    }
    if(key==='fuwa'&&phucOaBasicFocus.enabled===true&&phucOaBasicFocus.skillId>0&&selected===phucOaBasicFocus.skillId&&castResult!==false){
      phucOaBasicFocus.readyAt=Date.now()+(Number.isFinite(Number(phucOaBasicFocus.cooldownMs))?Number(phucOaBasicFocus.cooldownMs):0);
      phucOaBasicFocus.casts++;
    }
    if(key==='pet'&&petBasicFocus.skillId>0&&selected===petBasicFocus.skillId&&castResult!==false){
      petBasicFocus.readyAt=Date.now()+(Number.isFinite(Number(petBasicFocus.cooldownMs))?Number(petBasicFocus.cooldownMs):0);
      petBasicFocus.casts++;
    }

      if(key==='mansion')S.mansionAttempts++;if(castResult===false){S.castRejected++;if(key in S.rejectedByCompanion){S.rejectedByCompanion[key]++;const bySkill=S.rejectedBySkillByCompanion[key];bySkill[selected]=(bySkill[selected]||0)+1;}}S.attempts++;S.lastSkill=selected;S.lastSkillByCompanion[key]=selected;S.lastTarget=identity(destination);

      S.lastCompanion=key;
      S.reason=castResult===false?key+'_cast_rejected':key+'_cast_attempted_awaiting_1039';

    }finally{
      if(key in S.reasonByCompanion)S.reasonByCompanion[key]=S.reason;
      if(key in S.inRangeByCompanion)S.inRangeByCompanion[key]=diagInRange;
      if(key in S.cooldownWaitByCompanion)S.cooldownWaitByCompanion[key]=diagCooldownWaitMs;
      if(rttRestore!==null&&selector){try{selector._rtt=rttRestore;}catch(_){__getKVPV4()?.diagnostics?.record?.(_);}}
      if(onlyCommonRestore!==null&&selector){try{selector.onlyCommon=onlyCommonRestore;}catch(_){__getKVPV4()?.diagnostics?.record?.(_);}}
    }
  }
__esmLocal18=follow;

  // One claim can admit a short bounded burst. Animation, target, claim and
  // the global send budget still decide each cast, so a blocked follow ends
  // the burst immediately instead of spinning into the server.
  function followBurst(key,type,role,target){
    const configured=Math.max(1,Math.min(4,Math.floor(Number(tempo.castsPerPoll)||1)));
    const recovering=Date.now()<Number(stackRecovery.reducedUntil||0);
    const governorLevel=Number(W.__KVPV_PERF_GOVERNOR?.level)||0;
    const limit=(recovering||governorLevel>=2)?1:Math.min(4,(S.continuous||key==='fuwa'||key==='ride')?configured:1);
    let casts=0;
    for(let index=0;index<limit;index++){
      const before=S.attempts;
      follow(key,type,role,target,index>0);
      if(S.attempts<=before)break;
      casts++;
      if(S.stackBlocked)break;
    }
    return casts;
  }

/* ---- [14] Hủy đăng ký + sync ---- */
  function unbind(){S.pendingCastByCompanion={};S.role?.off?.(1039,S,onPlayerCast);S.role=null;setRide(null);setMansion(null);for(const [k,ctx] of [...signalBound]){if(k.endsWith('Handler'))continue;const h=signalBound.get(k+'Handler');try{ctx?.off?.(1039,S,h);}catch(_){}}signalBound.clear();}
__esmLocal19=unbind;


  

  // When a sync-level gate stops every lane, mirror that reason onto all five
  // lanes so context readers never see a stale per-lane cast reason.
  function stampSyncReason(reason){for(const key of ['pet','fuwa','ride','than_thu','mansion'])
    S.reasonByCompanion[key]=reason||S.reason;}
  // Light context diagnostic for KVPV_CONTEXT_BRAIN.context(): maintained
  // per-lane fields only, no status() rebuild, no selector row scans.
  const noRowsSinceByCompanion={};
  function silentLane(k){const a=Object.values(S.attemptsBySkillByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0);const c=Object.values(S.skillCastsByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0);return a>=10&&c===0;}
  function laneHealthScore(key){return Math.max(0,100-Math.min(40,(S.errorsByCompanion[key]||0)*5)-Math.min(30,(S.rejectedByCompanion[key]||0)*2)-Math.min(30,(S.selectionMismatchesByCompanion[key]||0)*3));}
  function contextDiag(){
    const lanes={};
    for(const [key,type,ctxKey] of [['pet',2,'petContext'],['fuwa',9,'fuwaContext'],
        ['ride',7,'rideContext'],['than_thu',4,null],['mansion',12,'mansionContext']]){
      let present=null;
      try{const ctx=ctxKey?prop(S.role,ctxKey):S.role;present=S.role?live(ctx)&&Number(prop(ctx,'type'))===type:null;}
      catch(_){present=null;}
      let selectorRowIds=null,familyIds=null,candidateRowIds=null;
      try{const ctx=ctxKey?prop(S.role,ctxKey):S.role,sel=component(ctx,'_Eet');
        selectorRowIds=[...new Set([...(Array.isArray(sel?._rtt)?sel._rtt:[]),...(Array.isArray(sel?._wet)?sel._wet:[])].map(r=>Number(r?.[0])).filter(id=>id>0))].slice(0,32);
        familyIds=key==='fuwa'?[...PHUCOA_SKILL_IDS]:key==='ride'?[...RIDE_LANE_SKILL_IDS]:
          key==='than_thu'?[...THAN_THU_SKILL_IDS]:key==='pet'?[8012,4001]:selectorRowIds;
        // Shadow discovery only: unknown rows are listed for the rows[...]
        // diagnosis, never cast. Known sibling family (ride<->than_thu share
        // rideContext) and passive/proc rows are excluded as noise.
        const knownOther=key==='ride'?THAN_THU_SKILL_IDS:key==='than_thu'?RIDE_LANE_SKILL_IDS:null;
        candidateRowIds=selectorRowIds.filter(id=>!familyIds.includes(id)&&!knownOther?.has(id)&&
          !HOLY_RELIC_NON_CAST.has(id)&&!COMPANION_PASSIVE_NON_CAST.has(id));
      }catch(_){selectorRowIds=null;}
      const noRowsReason=present===false?'context_absent':
          selectorRowIds&&familyIds&&!selectorRowIds.some(id=>familyIds.includes(id))?
            'no_rows_for_family':null;
      if(noRowsReason){if(!noRowsSinceByCompanion[key])noRowsSinceByCompanion[key]=Date.now();}
      else delete noRowsSinceByCompanion[key];
      // Ride no-rows cause, measured from the native learned list
      // (_Ba._rJ._O$.ins.skills [[id,lv]]): selector _c7t() drops rows by
      // scene allowlist cfg[17], so learned-but-absent means scene filter,
      // absent-from-learned means the action-2 skill was never learned.
      let learnedAction2Ids=null,noRowsCause=null;
      if(key==='ride'){
        try{const learned=W._Ba?._rJ?._O$?.ins?.skills;
          learnedAction2Ids=Array.isArray(learned)?[...new Set(learned.map(r=>Number(r?.[0])).filter(id=>RIDE_NATIVE_SKILL_ORDER.includes(id)))].sort((a,b)=>a-b):null;
        }catch(_){learnedAction2Ids=null;}
        noRowsCause=noRowsReason!=='no_rows_for_family'?null:
          learnedAction2Ids===null?'unknown':learnedAction2Ids.length?'scene_allowlist_filtered':'action2_not_learned';
      }
      const lat=S.signalLatencyByCompanion[key];
      lanes[key]={type,present,enabled:S.sources[key]!==false,
        casts:S.dispatchedByCompanion[key]||0,attempted:S.attemptedByCompanion[key]||0,
        dispatched:S.dispatchedByCompanion[key]||0,
        selectorRowIds,familyIds,candidateRowIds,
        selectionMismatches:S.selectionMismatchesByCompanion[key]||0,
        lastSelectionMismatch:S.lastSelectionMismatchByCompanion[key]?{...S.lastSelectionMismatchByCompanion[key]}:null,
        noRowsReason,noRowsCause,learnedAction2Ids,
        scene2403:key==='ride'&&Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID)===2403,
        noRowsSince:noRowsSinceByCompanion[key]||null,
        noRowsMs:noRowsSinceByCompanion[key]?Math.max(0,Date.now()-noRowsSinceByCompanion[key]):0,
        lastSignalLatencyMs:lat?lat.last:null,
        avgSignalLatencyMs:lat&&lat.count?Math.round(lat.total/lat.count):null,
        nativeDue:'unknown',serverCooldown:'unknown',botGate:S.reasonByCompanion[key]||null,
        rejected:S.rejectedByCompanion[key]||0,healthScore:laneHealthScore(key),
        lastSkill:S.lastSkillByCompanion[key]??null,
        lastCastAt:Number(S.lastCastAtByCompanion[key])||null,
        lastAttemptAt:Number(S.lastAttemptAtByCompanion[key])||null,
        reason:S.reasonByCompanion[key]||null,
        inRange:S.inRangeByCompanion[key]??null,
        cooldownWaitMs:S.cooldownWaitByCompanion[key]??null,
        approachDistance:(key==='pet'||key==='fuwa')?(S.approachDistance[key]??null):null,
        approachReason:(key==='pet'||key==='fuwa')?(S.approachReason[key]||null):null};
    }
    // Phi Phong cloak: owner6 / type13 cloakContext rows, never the
    // player selector. Absent context vs present-with-no-3901..3925 rows
    // are different reasons.
    try{const ctx=prop(S.role,'cloakContext'),sel=component(ctx,'_Eet');
      const rows=[...new Set([...(Array.isArray(sel?._rtt)?sel._rtt:[]),...(Array.isArray(sel?._wet)?sel._wet:[])].map(r=>Number(r?.[0])).filter(id=>id>0))];
      const ids=rows.filter(id=>id>=3901&&id<=3925);
      if(ids.length)noRowsSinceByCompanion.cloak=0;
      else if(ctx&&!noRowsSinceByCompanion.cloak)noRowsSinceByCompanion.cloak=Date.now();
      lanes.cloak={type:13,present:S.role?live(ctx)&&Number(prop(ctx,'type'))===13:null,
        enabled:S.sources.cloak!==false,selectorRowIds:rows.slice(0,32),ids,
        noRowsMs:noRowsSinceByCompanion.cloak?Math.max(0,Date.now()-noRowsSinceByCompanion.cloak):0,
        reason:!ctx?'cloak_context_absent':!ids.length?'cloak_context_no_3901_3925_rows':'cloak_rows_present',
        lastSkill:null,lastCastAt:null};
    }catch(_){lanes.cloak={type:13,present:null,ids:[],reason:'cloak_context_unknown'};}
    // Warcraft (Ma Than) context: client filter type0/1 action7, rows
    // 7901..7924. Diagnostic only until live evidence shows native AI is
    // not already casting them; a second sender would double-spend.
    try{const ctx=prop(S.role,'warcraftContext'),sel=component(ctx,'_Eet');
      const rows=[...new Set([...(Array.isArray(sel?._rtt)?sel._rtt:[]),...(Array.isArray(sel?._wet)?sel._wet:[])].map(r=>Number(r?.[0])).filter(id=>id>0))];
      const ids=rows.filter(id=>id>=7901&&id<=7924);
      if(ids.length)noRowsSinceByCompanion.warcraft=0;
      else if(ctx&&!noRowsSinceByCompanion.warcraft)noRowsSinceByCompanion.warcraft=Date.now();
      lanes.warcraft={present:S.role?live(ctx):null,selectorRowIds:rows.slice(0,32),ids,
        noRowsMs:noRowsSinceByCompanion.warcraft?Math.max(0,Date.now()-noRowsSinceByCompanion.warcraft):0,
        reason:!ctx?'warcraft_context_absent':!ids.length?'warcraft_context_no_7901_7924_rows':'warcraft_rows_present',
        lastSkill:null,lastCastAt:null};
    }catch(_){lanes.warcraft={present:null,selectorRowIds:null,ids:[],reason:'warcraft_context_unknown',lastSkill:null,lastCastAt:null};}
    const noRows=Object.entries(lanes).map(([k,v])=>[k,Number(v?.noRowsMs)||0]).sort((a,b)=>b[1]-a[1]);
    return {enabled:S.enabled===true,reason:S.reason||null,lastError:S.lastError||'',
      continuous:S.continuous===true,
      summary:{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:['pet','fuwa','ride','than_thu','mansion'].some(k=>silentLane(k)),healthy:!['pet','fuwa','ride','than_thu','mansion'].some(k=>silentLane(k)),grade:['pet','fuwa','ride','than_thu','mansion'].some(k=>silentLane(k))?'weak':'ok',worstLane:Object.entries(lanes).map(([k,v])=>[k,Number(v?.healthScore??100)]).reduce((a,b)=>b[1]<a[1]?b:a)[0],silentCount:['pet','fuwa','ride','than_thu','mansion'].filter(k=>silentLane(k)).length},
      worstNoRows:noRows[0]&&noRows[0][1]>0?{lane:noRows[0][0],ms:noRows[0][1]}:null,silentLanes:['pet','fuwa','ride','than_thu','mansion'].filter(k=>silentLane(k)),silentCount:['pet','fuwa','ride','than_thu','mansion'].filter(k=>silentLane(k)).length,lanes};
  }
  function sync(withStatus=true){try{

    sampleStackDepth();
    if(!S.enabled){stampSyncReason(S.reason==='starting'?'companion_combat_disabled':S.reason);return withStatus?status():undefined;}

    packageScopeCheck();
    packageAutoCheck();
    adaptiveRateTick();
    if(S.stackBlocked){S.reason='native_stack_guard';stampSyncReason();return withStatus?status():undefined;}
    // Self-heal: an external sync/start after the scan chain died (timer
    // creation failure, hot reload) re-arms it without waiting for a human.
    if(scanCallbackDepth===0&&S.timer===null)scheduleScan(nextScanInterval());

    if(!owned()){unbind();S.reason='wrong_actor_or_halted';stampSyncReason();return withStatus?status():undefined;}

    const role=W._C?._Ba?.instance?.getRole?.(Number(actor));

    if(role!==S.role){unbind();S.role=role;try{role?.on?.(1039,S,onPlayerCast);}catch(e){S.lastError=String(e?.message??e);}}

    const rideContext=prop(role,'rideContext')??null;
    setRide(rideContext);const mansionContext=prop(role,'mansionContext')??null;setMansion(mansionContext);keepMansionVisible(mansionContext);
    bindCastSignal('pet',prop(role,'petContext')??null);
    bindCastSignal('fuwa',prop(role,'fuwaContext')??null);
    bindCastSignal('ride',rideContext);
    bindCastSignal('than_thu',rideContext);
    bindCastSignal('mansion',mansionContext);
    const inScope=scope()||globalScope(role);
    if(inRoad()&&owned()&&(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead!==true)dispatchRoad(role,component(role,'_Het')?.target);
    else if(!withStatus&&inScope&&owned())dispatchNativeCompanions(role,component(role,'_Het')?.target);

    if(S.stackBlocked){stampSyncReason();return withStatus?status():undefined;}

    if(!role){S.reason='waiting_player';stampSyncReason();}
    else if(!inScope){S.reason='outside_supported_dungeons';stampSyncReason();}

    else if(!S.ride){S.reason='waiting_native_ride';stampSyncReason();}

    else if(['starting','outside_supported_dungeons','waiting_player','waiting_native_ride'].includes(S.reason))S.reason='waiting_player_cast';

  }catch(e){if(!blockOnStackError(e,'sync')){S.lastError=String(e?.message??e);S.reason='error';stampSyncReason();}}return withStatus?status():undefined;}
__esmLocal20=sync;



  // Atomic configure: validate the whole config before any mutation, so a
  // late invalid field cannot leave earlier fields half-applied (a stale
  // half-config is a stuck state nobody can see). Mirrors configure()'s
  // throw conditions; apply code below stays the single mutation path.
/* ---- [15] Cấu hình (validateConfigure, configure) ---- */
  function validateConfigure(config){
    const bad=(field,rule)=>{throw Error('Combat companion '+field+' must be '+rule);};
    const bool=(v,f)=>{if(v!==undefined&&typeof v!=='boolean')bad(f,'boolean');};
    const int=(v,f,lo,hi)=>{if(v!==undefined&&(!Number.isSafeInteger(v)||v<lo||v>hi))bad(f,lo+'..'+hi);};
    const obj=(v,f)=>{if(v!==undefined&&(!v||typeof v!=='object'||Array.isArray(v)))bad(f,'an object');};
    for(const key of ['pet','fuwa','ride','cloak','mansion','mansionVisual','thanThuNoCooldown','rideNoCooldown','farSupport','continuous','adaptiveLanes','skillUcb'])bool(config[key],key);
    bool(config.than_thu!==undefined?config.than_thu:config.thanThu,'than_thu');
    if(config.companionCooldown!==undefined){const c=config.companionCooldown;
      if(c!==false&&c!==null&&typeof c!=='boolean'){obj(c,'companionCooldown');
        bool(c.enabled,'companionCooldown.enabled');
        for(const k of ['scale','thanThuScale'])if(c[k]!==undefined&&(typeof c[k]!=='number'||!Number.isFinite(c[k])||c[k]<0.01||c[k]>1))bad('companionCooldown.'+k,'0.01..1');}}
    if(config.stackRecovery!==undefined&&typeof config.stackRecovery!=='boolean'){obj(config.stackRecovery,'stackRecovery');
      bool(config.stackRecovery.enabled,'stackRecovery.enabled');
      int(config.stackRecovery.delayMs,'stackRecovery.delayMs',0,60000);
      int(config.stackRecovery.reducedMs,'stackRecovery.reducedMs',0,60000);}
    if(config.stackDiag!==undefined&&typeof config.stackDiag!=='boolean'){obj(config.stackDiag,'stackDiag');
      bool(config.stackDiag.enabled,'stackDiag.enabled');
      int(config.stackDiag.frames,'stackDiag.frames',1,40);}
    for(const f of ['phucOaFocus','petBasicFocus'])if(config[f]!==undefined){const v=config[f];
      if(v!==false&&v!==null&&!(Number.isSafeInteger(v)&&v>=0&&v<=99999)){obj(v,f);
        int(v.skillId,f+'.skillId',0,99999);int(v.cooldownMs,f+'.cooldownMs',0,60000);}}
    if(config.phucOaBasicFocus!==undefined){const v=config.phucOaBasicFocus;
      if(v!==false&&v!==null&&typeof v!=='boolean'){obj(v,'phucOaBasicFocus');
        bool(v.enabled,'phucOaBasicFocus.enabled');
        int(v.cooldownMs,'phucOaBasicFocus.cooldownMs',0,60000);}}
    if(config.approach!==undefined){obj(config.approach,'approach');const a=config.approach;
      const next={...approach};for(const k of ['enabled','distance','castDistance','stopDistance','minGapMs','maxWaitMs','nonBlockingFarRing'])if(a[k]!==undefined)next[k]=a[k];
      bool(next.enabled,'approach.enabled');bool(next.nonBlockingFarRing,'approach.nonBlockingFarRing');
      int(next.distance,'approach.distance',60,600);int(next.castDistance,'approach.castDistance',20,600);
      int(next.stopDistance,'approach.stopDistance',10,500);int(next.minGapMs,'approach.minGapMs',0,10000);
      int(next.maxWaitMs,'approach.maxWaitMs',0,60000);
      if(next.stopDistance>=next.distance)bad('approach.stopDistance','below distance');
      if(next.stopDistance>=next.castDistance)bad('approach.stopDistance','below castDistance');}
    if(config.rate!==undefined){obj(config.rate,'rate');const r=config.rate;
      int(r.maxPerSec,'rate.maxPerSec',1,120);int(r.minGapMs,'rate.minGapMs',0,2000);
      for(const k of ['petMaxPerSec','fuwaMaxPerSec','rideMaxPerSec','thanThuMaxPerSec','mansionMaxPerSec'])int(r[k],'rate.'+k,0,120);
      for(const k of ['petMinGapMs','petBasicGapMs','fuwaMinGapMs','rideMinGapMs','thanThuMinGapMs','mansionMinGapMs'])int(r[k],'rate.'+k,0,2000);}
    if(config.tempo!==undefined){obj(config.tempo,'tempo');const t=config.tempo;
      int(t.scanMs,'tempo.scanMs',1,200);int(t.readyWindowMs,'tempo.readyWindowMs',1,200);
      int(t.castsPerPoll,'tempo.castsPerPoll',1,16);
      if(t.boostFactor!==undefined&&(typeof t.boostFactor!=='number'||!Number.isFinite(t.boostFactor)||t.boostFactor<0.25||t.boostFactor>1))bad('tempo.boostFactor','0.25..1');}
  }
  function configure(config={}){if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Combat companion config must be an object');validateConfigure(config);const thanThuConfig=config.than_thu!==undefined?config.than_thu:config.thanThu;for(const key of ['pet','fuwa','ride','cloak','mansion'])if(config[key]!==undefined){if(typeof config[key]!=='boolean')throw Error('Combat companion '+key+' must be boolean');S.sources[key]=config[key];}if(thanThuConfig!==undefined){if(typeof thanThuConfig!=='boolean')throw Error('Combat companion than_thu must be boolean');S.sources.than_thu=thanThuConfig;}
    if(config.mansionVisual!==undefined){if(typeof config.mansionVisual!=='boolean')throw Error('Combat companion mansionVisual must be boolean');mansionVisual.enabled=config.mansionVisual;}
    if(config.companionCooldown!==undefined){const c=config.companionCooldown,before=[companionCooldown.enabled,companionCooldown.scale,companionCooldown.thanThuScale];
      if(c===false||c===null)companionCooldown.enabled=false;
      else if(typeof c==='boolean')companionCooldown.enabled=c;
      else if(c&&typeof c==='object'&&!Array.isArray(c)){
        if(c.enabled!==undefined&&typeof c.enabled!=='boolean')throw Error('Combat companion companionCooldown.enabled must be boolean');
        if(c.scale!==undefined&&(typeof c.scale!=='number'||!Number.isFinite(c.scale)||c.scale<0.01||c.scale>1))throw Error('Combat companion companionCooldown.scale must be 0.01..1');
        if(c.thanThuScale!==undefined&&(typeof c.thanThuScale!=='number'||!Number.isFinite(c.thanThuScale)||c.thanThuScale<0.01||c.thanThuScale>1))throw Error('Combat companion companionCooldown.thanThuScale must be 0.01..1');
        if(c.enabled!==undefined)companionCooldown.enabled=c.enabled;
        if(c.scale!==undefined)companionCooldown.scale=c.scale;
        if(c.thanThuScale!==undefined)companionCooldown.thanThuScale=c.thanThuScale;
      }else throw Error('Combat companion companionCooldown must be boolean, false, or an object');
      if(before[0]!==companionCooldown.enabled||before[1]!==companionCooldown.scale||before[2]!==companionCooldown.thanThuScale)companionCooldown.lastAt=Object.create(null);}
    if(config.thanThuNoCooldown!==undefined){
      if(typeof config.thanThuNoCooldown!=='boolean')throw Error('Combat companion thanThuNoCooldown must be boolean');
      if(thanThuNoCooldown.enabled!==config.thanThuNoCooldown)companionCooldown.lastAt=Object.create(null);
      thanThuNoCooldown.enabled=config.thanThuNoCooldown;}
    if(config.rideNoCooldown!==undefined){
      if(typeof config.rideNoCooldown!=='boolean')throw Error('Combat companion rideNoCooldown must be boolean');
      if(rideNoCooldown.enabled!==config.rideNoCooldown)companionCooldown.lastAt=Object.create(null);
      rideNoCooldown.enabled=config.rideNoCooldown;}
    if(config.stackRecovery!==undefined){const r=config.stackRecovery;
      if(typeof r==='boolean')stackRecovery.enabled=r;
      else if(r&&typeof r==='object'&&!Array.isArray(r)){
        if(r.enabled!==undefined&&typeof r.enabled!=='boolean')throw Error('Combat companion stackRecovery.enabled must be boolean');
        for(const key of ['delayMs','reducedMs'])if(r[key]!==undefined&&(!Number.isSafeInteger(r[key])||r[key]<0||r[key]>60000))throw Error('Combat companion stackRecovery.'+key+' must be 0..60000');
        if(r.enabled!==undefined)stackRecovery.enabled=r.enabled;
        if(r.delayMs!==undefined)stackRecovery.delayMs=r.delayMs;
        if(r.reducedMs!==undefined)stackRecovery.reducedMs=r.reducedMs;
      }else throw Error('Combat companion stackRecovery must be boolean or an object');
      if(!stackRecovery.enabled)clearStackRecoveryTimer();
      else if(S.stackBlocked)scheduleStackRecovery();}
    if(config.stackDiag!==undefined){const d=config.stackDiag;
      if(typeof d==='boolean')stackDiag.enabled=d;
      else if(d&&typeof d==='object'&&!Array.isArray(d)){
        if(d.enabled!==undefined&&typeof d.enabled!=='boolean')throw Error('Combat companion stackDiag.enabled must be boolean');
        if(d.frames!==undefined&&(!Number.isSafeInteger(d.frames)||d.frames<1||d.frames>40))throw Error('Combat companion stackDiag.frames must be 1..40');
        if(d.enabled!==undefined)stackDiag.enabled=d.enabled;
        if(d.frames!==undefined)stackDiag.frames=d.frames;
      }else throw Error('Combat companion stackDiag must be boolean or an object');
      if(!stackDiag.enabled){stackDiag.last=null;stackDiag.events.length=0;}}
    if(config.phucOaFocus!==undefined){const f=config.phucOaFocus;
      if(f===false||f===null){phucOaFocus.skillId=0;}
      else if(Number.isSafeInteger(f)&&f>=0&&f<=99999){phucOaFocus.skillId=f;}
      else if(f&&typeof f==='object'&&!Array.isArray(f)){
        if(f.skillId!==undefined&&(!Number.isSafeInteger(f.skillId)||f.skillId<0||f.skillId>99999))throw Error('Combat companion phucOaFocus.skillId must be 0..99999');
        if(f.cooldownMs!==undefined&&(!Number.isSafeInteger(f.cooldownMs)||f.cooldownMs<0||f.cooldownMs>60000))throw Error('Combat companion phucOaFocus.cooldownMs must be 0..60000');
        if(f.skillId!==undefined)phucOaFocus.skillId=f.skillId;
        if(f.cooldownMs!==undefined)phucOaFocus.cooldownMs=f.cooldownMs;
      }else throw Error('Combat companion phucOaFocus must be a skill id, false, or an object');
      phucOaFocus.readyAt=0;}
    if(config.phucOaBasicFocus!==undefined){const b=config.phucOaBasicFocus;
      if(b===false||b===null)phucOaBasicFocus.enabled=false;
      else if(typeof b==='boolean')phucOaBasicFocus.enabled=b;
      else if(b&&typeof b==='object'&&!Array.isArray(b)){
        if(b.enabled!==undefined&&typeof b.enabled!=='boolean')throw Error('Combat companion phucOaBasicFocus.enabled must be boolean');
        if(b.cooldownMs!==undefined&&(!Number.isSafeInteger(b.cooldownMs)||b.cooldownMs<0||b.cooldownMs>60000))throw Error('Combat companion phucOaBasicFocus.cooldownMs must be 0..60000');
        if(b.enabled!==undefined)phucOaBasicFocus.enabled=b.enabled;
        if(b.cooldownMs!==undefined)phucOaBasicFocus.cooldownMs=b.cooldownMs;
      }else throw Error('Combat companion phucOaBasicFocus must be boolean, false, or an object');
      phucOaBasicFocus.readyAt=0;}
    if(config.petBasicFocus!==undefined){const b=config.petBasicFocus;
      if(b===false||b===null){petBasicFocus.skillId=0;}
      else if(Number.isSafeInteger(b)&&b>=0&&b<=99999){petBasicFocus.skillId=b;}
      else if(b&&typeof b==='object'&&!Array.isArray(b)){
        if(b.skillId!==undefined&&(!Number.isSafeInteger(b.skillId)||b.skillId<0||b.skillId>99999))throw Error('Combat companion petBasicFocus.skillId must be 0..99999');
        if(b.cooldownMs!==undefined&&(!Number.isSafeInteger(b.cooldownMs)||b.cooldownMs<0||b.cooldownMs>60000))throw Error('Combat companion petBasicFocus.cooldownMs must be 0..60000');
        if(b.skillId!==undefined)petBasicFocus.skillId=b.skillId;
        if(b.cooldownMs!==undefined)petBasicFocus.cooldownMs=b.cooldownMs;
      }else throw Error('Combat companion petBasicFocus must be a skill id, false, or an object');
      petBasicFocus.readyAt=0;}
    if(config.farSupport!==undefined){if(typeof config.farSupport!=='boolean')throw Error('Combat companion farSupport must be boolean');S.farSupport=config.farSupport;}
    if(config.approach!==undefined){const a=config.approach;if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Combat companion approach must be an object');
      const next={...approach};for(const key of ['enabled','distance','castDistance','stopDistance','minGapMs','maxWaitMs','nonBlockingFarRing'])if(a[key]!==undefined)next[key]=a[key];
      if(typeof next.enabled!=='boolean')throw Error('Combat companion approach.enabled must be boolean');
      if(next.nonBlockingFarRing!==undefined&&typeof next.nonBlockingFarRing!=='boolean')throw Error('Combat companion approach.nonBlockingFarRing must be boolean');
      for(const key of ['distance','castDistance','stopDistance','minGapMs','maxWaitMs'])if(!Number.isSafeInteger(next[key]))throw Error('Combat companion approach.'+key+' must be an integer');
      if(next.distance<60||next.distance>600)throw Error('Combat companion approach.distance must be 60..600');
      if(next.castDistance<20||next.castDistance>600)throw Error('Combat companion approach.castDistance must be 20..600');
      if(next.stopDistance<10||next.stopDistance>500)throw Error('Combat companion approach.stopDistance must be 10..500');
      if(next.minGapMs<0||next.minGapMs>10000)throw Error('Combat companion approach.minGapMs must be 0..10000');
      if(next.maxWaitMs<0||next.maxWaitMs>60000)throw Error('Combat companion approach.maxWaitMs must be 0..60000');
      if(next.stopDistance>=next.distance)throw Error('Combat companion approach.stopDistance must be below distance');
      if(next.stopDistance>=next.castDistance)throw Error('Combat companion approach.stopDistance must be below castDistance');
      Object.assign(approach,next);}
    if(config.continuous!==undefined){if(typeof config.continuous!=='boolean')throw Error('Combat companion continuous must be boolean');S.continuous=config.continuous;}
    if(config.rate!==undefined){const r=config.rate;if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Combat companion rate must be an object');
      if(r.maxPerSec!==undefined&&(!Number.isSafeInteger(r.maxPerSec)||r.maxPerSec<1||r.maxPerSec>120))throw Error('Combat companion rate.maxPerSec must be 1..120');
      if(r.minGapMs!==undefined&&(!Number.isSafeInteger(r.minGapMs)||r.minGapMs<0||r.minGapMs>2000))throw Error('Combat companion rate.minGapMs must be 0..2000');
      for(const key of ['petMaxPerSec','fuwaMaxPerSec','rideMaxPerSec','thanThuMaxPerSec','mansionMaxPerSec'])if(r[key]!==undefined&&(!Number.isSafeInteger(r[key])||r[key]<0||r[key]>120))throw Error('Combat companion rate.'+key+' must be 0..120');
      for(const key of ['petMinGapMs','petBasicGapMs','fuwaMinGapMs','rideMinGapMs','thanThuMinGapMs','mansionMinGapMs'])if(r[key]!==undefined&&(!Number.isSafeInteger(r[key])||r[key]<0||r[key]>2000))throw Error('Combat companion rate.'+key+' must be 0..2000');
      const rateKeys=['maxPerSec','minGapMs','petMaxPerSec','petMinGapMs','petBasicGapMs','fuwaMaxPerSec','fuwaMinGapMs','rideMaxPerSec','rideMinGapMs','thanThuMaxPerSec','thanThuMinGapMs','mansionMaxPerSec','mansionMinGapMs'];
      const capKeys=['maxPerSec','petMaxPerSec','fuwaMaxPerSec','rideMaxPerSec','thanThuMaxPerSec','mansionMaxPerSec'];
      const capsChanged=capKeys.some(key=>r[key]!==undefined&&r[key]!==rate[key]);
      for(const key of rateKeys)if(r[key]!==undefined)rate[key]=r[key];
      // Re-applying the same package must not hand back a fresh send budget.
      if(capsChanged){rate.windowStart=Date.now();rate.windowCount=0;
        for(const lane of ['pet','fuwa','ride','than_thu','mansion','other'])rate.laneCounts[lane]=0;}
      for(const [lane,key] of Object.entries(adaptiveLanes.gapKey))if(r[key]!==undefined)adaptiveLanes.gaps[lane]=rate[key];}
    if(config.adaptiveLanes!==undefined){if(typeof config.adaptiveLanes!=='boolean')throw Error('Combat companion adaptiveLanes must be boolean');
      adaptiveLanes.enabled=config.adaptiveLanes;
      if(!adaptiveLanes.enabled)for(const [lane,key] of Object.entries(adaptiveLanes.gapKey)){
        rate[key]=Number(SKILL_PACKAGE.rate[key])||rate[key];adaptiveLanes.gaps[lane]=rate[key];
      }}
    if(config.skillUcb!==undefined){if(typeof config.skillUcb!=='boolean')throw Error('Combat companion skillUcb must be boolean');
      skillUcb.enabled=config.skillUcb;skillUcb.lastReason=config.skillUcb?'waiting_damage':'disabled';}
    if(config.tempo!==undefined){const t=config.tempo;if(!t||typeof t!=='object'||Array.isArray(t))throw Error('Combat companion tempo must be an object');
      for(const key of ['scanMs','readyWindowMs'])if(t[key]!==undefined&&(!Number.isSafeInteger(t[key])||t[key]<1||t[key]>200))throw Error('Combat companion tempo.'+key+' must be 1..200');
      if(t.castsPerPoll!==undefined&&(!Number.isSafeInteger(t.castsPerPoll)||t.castsPerPoll<1||t.castsPerPoll>16))throw Error('Combat companion tempo.castsPerPoll must be 1..16');
      if(t.boostFactor!==undefined&&(typeof t.boostFactor!=='number'||!Number.isFinite(t.boostFactor)||t.boostFactor<0.25||t.boostFactor>1))throw Error('Combat companion tempo.boostFactor must be 0.25..1');
      for(const key of ['scanMs','readyWindowMs','castsPerPoll','boostFactor'])if(t[key]!==undefined)tempo[key]=t[key];if(!S.stackBlocked)scheduleScan(nextScanInterval());}
    return status();}
  let statusCache={at:0,value:null};
/* ---- [16] Trạng thái + start / stop ---- */
  function status(){
    if(statusCache.value&&Number(W.__KVPV_PERF_GOVERNOR?.level)>=1&&Date.now()-statusCache.at<250)return statusCache.value;
    const value=statusImpl();statusCache={at:Date.now(),value};return value;
  }
  function statusImpl(){return {

    appliedScopeKey,
    sources:{...S.sources},coverage:'global_verified_monster_target',farSupport:S.farSupport!==false,farSupportAllMaps:S.farSupport!==false,farSupportScopes:[...FAR_SUPPORT_SCOPES],farRingMapsMandatory:true,currentFarRing:farRingScope(),farSupportSkips:S.farSupportSkips,lastFarSupport:S.lastFarSupport,approach:{...approach,farRingHold:false},farRingHoldTargets:['player','ride'],approachMoves:{...S.approachMoves},shadow:skillUcb.shadow?{...skillUcb.shadow,divergenceRate:skillUcb.shadow.compared?skillUcb.shadow.diverged/skillUcb.shadow.compared:null}:null,approachStats:Object.fromEntries(['pet','fuwa'].map(k=>[k,{kind:'approachStats',lane:k,version:1,schema:1,moves:Number(S.approachMoves[k])||0,throttled:Number(S.approachThrottled?.[k])||0,moverRunning:Number(S.approachRunning?.[k])||0,timeouts:Number(S.approachTimeouts?.[k])||0,effectiveMaxWaitMs:Math.max(1000,(Number(approach.maxWaitMs)||3000)-Math.max(0,(Number(S.approachTimeouts?.[k])||0)-2)*250)}])),approachSummary:{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date.now(),silent:((Number(S.approachTimeouts?.pet)||0)+(Number(S.approachTimeouts?.fuwa)||0))>5,healthy:((Number(S.approachTimeouts?.pet)||0)+(Number(S.approachTimeouts?.fuwa)||0))<=5,timeouts:(Number(S.approachTimeouts?.pet)||0)+(Number(S.approachTimeouts?.fuwa)||0),moves:(Number(S.approachMoves?.pet)||0)+(Number(S.approachMoves?.fuwa)||0),throttled:(Number(S.approachThrottled?.pet)||0)+(Number(S.approachThrottled?.fuwa)||0),moverRunning:(Number(S.approachRunning?.pet)||0)+(Number(S.approachRunning?.fuwa)||0),grade:((Number(S.approachTimeouts?.pet)||0)+(Number(S.approachTimeouts?.fuwa)||0))>5?'weak':'ok'},approachReason:{...S.approachReason},approachDistance:{...S.approachDistance},approachFallbackUntil:{...S.approachFallbackUntil},lastApproach:S.lastApproach,nativeStackGuard:S.stackBlocked,stackRecoveries:S.stackRecoveries,stackRecoveredAt:S.stackRecoveredAt,stackRecovery:{enabled:stackRecovery.enabled,delayMs:stackRecovery.delayMs,reducedMs:stackRecovery.reducedMs,recoveries:stackRecovery.recoveries,reduced:Date.now()<Number(stackRecovery.reducedUntil||0)},stackDiag:{enabled:stackDiag.enabled,frames:stackDiag.frames,lastDepth:stackDiag.lastDepth,maxDepth:stackDiag.maxDepth,samples:stackDiag.samples,reentries:stackDiag.reentries,last:stackDiag.last?{...stackDiag.last,frames:stackDiag.last.frames.slice()}:null,events:stackDiag.events.map(e=>({...e,frames:e.frames.slice()}))},mansionAttempts:S.mansionAttempts,rideFollow:settings().rideFollow!==false,rideForced:S.sources.ride!==false,thanThuForced:S.sources.than_thu!==false,thanThuPresent:!!S.ride,mansionFollow:settings().mansionFollow===true,mansionForced:S.sources.mansion!==false,mansionPresent:!!S.mansion,mansionVisual:{...mansionVisual},mansionNativeRangeGate:S.farSupport!==true,enabled:S.enabled,actor,owned:owned(),scanTimerAlive:S.timer!==null,mode:'pet_fuwa_ride_than_thu_mansion_native_basic_and_skills',reason:S.reason,lastError:S.lastError,tempo:{...tempo},scanMs:tempo.scanMs,pollIntervalMs:S.timerMs,clientSkillCooldownMs:null,nativeAutoAttempts:S.nativeAutoAttempts,perCompanion:{...S.perCompanion},lastCompanion:S.lastCompanion,continuous:S.continuous,companionTurn:S.companionTurn,companionCursor:S.companionCursor,castRate:{...rate,effectiveMaxPerSec:effectiveMaxPerSec(),lanes:{...rate.lanes},laneCounts:{...rate.laneCounts}},adaptiveLanes:{enabled:adaptiveLanes.enabled,intervalMs:adaptiveLanes.intervalMs,lastAt:adaptiveLanes.lastAt,ticks:adaptiveLanes.ticks,lastReason:adaptiveLanes.lastReason,gaps:{...adaptiveLanes.gaps},bounds:{...adaptiveLanes.bounds},scores:{...adaptiveLanes.score},history:adaptiveLanes.history.map(h=>({...h,scores:{...h.scores},gaps:{...h.gaps}}))},skillUcb:{enabled:skillUcb.enabled,explore:SKILL_UCB.explore,pseudoCasts:SKILL_UCB.pseudoCasts,minCasts:SKILL_UCB.minCasts,lastReason:skillUcb.lastReason,scores:Object.fromEntries(Object.entries(skillUcb.score).map(([lane,row])=>[lane,{...row}])),casts:Object.fromEntries(Object.entries(skillUcb.casts).map(([lane,row])=>[lane,{...row}])),rank:Object.fromEntries(Object.entries(skillUcb.rank).map(([lane,row])=>[lane,row.map(r=>({...r}))]))},parallelLanes:true,nativeCooldownGate:S.continuous!==true,phucOaCursor:S.phucOaCursor,phucOaForceCooldown:PHUCOA_FORCE_COOLDOWN,hpGate:{...SKILL_PACKAGE.hpGate,holds:hpGateStats.holds,capReleases:hpGateStats.capReleases,lastReason:hpGateStats.lastReason},companionCooldown:{enabled:companionCooldown.enabled,scale:companionCooldown.scale,thanThuScale:companionCooldown.thanThuScale,lastAt:{...companionCooldown.lastAt},nativeDuration:{...companionCooldown.nativeDuration}},thanThuNoCooldown:thanThuNoCooldown.enabled,holyRelicSkills:{passive:[...HOLY_RELIC_SKILLS.passive],proc:[...HOLY_RELIC_SKILLS.proc]},phucOaFocus:{skillId:phucOaFocus.skillId,cooldownMs:phucOaFocus.cooldownMs,readyAt:phucOaFocus.readyAt,casts:phucOaFocus.casts},phucOaBasicFocus:{...phucOaBasicFocus,farRingUsesTienKy:true},petBasicFocus:{skillId:petBasicFocus.skillId,cooldownMs:petBasicFocus.cooldownMs,readyAt:petBasicFocus.readyAt,casts:petBasicFocus.casts},thanThuCursor:S.thanThuCursor,rideCursor:S.rideCursor,rideSkillCursor:S.rideCursor,thanThuSkillOrder:[...THAN_THU_SKILL_ORDER],rideSkillOrder:[...MOUNT_SKILL_ORDER],nativeRideSkillIds:[...RIDE_NATIVE_SKILL_ORDER],mountBasicSkillIds:[...MOUNT_BASIC_SKILL_ORDER],mountIllusionSkillIds:[...MOUNT_ILLUSION_SKILL_ORDER],rideForceCooldown:RIDE_FORCE_COOLDOWN,

    attempts:S.attempts,nativeCastSignals:S.nativeCastSignals,castRejected:S.castRejected,castAccepted:S.attempts-S.castRejected,selectionRetargets:S.selectionRetargets,selectionMismatchesByCompanion:{...S.selectionMismatchesByCompanion},lastSkill:S.lastSkill,lastSkillByCompanion:{...S.lastSkillByCompanion},lastTarget:S.lastTarget,
    // Pet split telemetry: basicGapMs is the throttle for 8012, petSkills
    // counts accepted non-basic pet casts (those stay on native cooldown).
    petBasic:{skillId:petBasicFocus.skillId,gapMs:Number(rate.petBasicGapMs)||0,cooldownMs:Number(petBasicFocus.cooldownMs)||0,casts:petBasicFocus.casts,backoffMs:rate.backoffMs,lastId:Number(S.lastSkillByCompanion.pet)||0},

    nativeRangeGate:true,rangePolicy:'same_verified_master_target',nativeAnimationGate:true,thanThuAnimationBypass:true,rideAnimationBypass:true,rideNoCooldown:rideNoCooldown.enabled,clientSkillWaitMs:null,

    summary:(()=>{const lanes=['pet','fuwa','ride','than_thu','mansion'];const worst=lanes.map(k=>[k,laneHealthScore(k)]).reduce((a,b)=>b[1]<a[1]?b:a);const silent=lanes.some(k=>silentLane(k));return {owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date.now(),silent,healthy:worst[1]>=60&&!silent,grade:silent?'weak':worst[1]>=90?'excellent':worst[1]>=60?'ok':worst[1]>=30?'weak':'critical',worstLane:worst[0],worstHealth:worst[1],avgHealth:Math.round(lanes.reduce((a,k)=>a+laneHealthScore(k),0)/lanes.length),casts:lanes.reduce((a,k)=>a+(S.perCompanion[k]||0),0),rejected:lanes.reduce((a,k)=>a+(S.rejectedByCompanion[k]||0),0),errors:lanes.reduce((a,k)=>a+(S.errorsByCompanion[k]||0),0),approachTimeouts:(S.approachTimeouts?.pet||0)+(S.approachTimeouts?.fuwa||0),mismatches:lanes.reduce((a,k)=>a+(S.selectionMismatchesByCompanion?.[k]||0),0),
confirmed:(()=>{const c=lanes.reduce((a,k)=>a+Object.values(S.skillCastsByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0),0);const t=lanes.reduce((a,k)=>a+Object.values(S.attemptsBySkillByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0),0);return c;})(),
attempts:lanes.reduce((a,k)=>a+Object.values(S.attemptsBySkillByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0),0),
silentLanes:lanes.filter(k=>silentLane(k)),silentCount:lanes.filter(k=>silentLane(k)).length,confirmRate:(()=>{const c=lanes.reduce((a,k)=>a+Object.values(S.skillCastsByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0),0);const t=lanes.reduce((a,k)=>a+Object.values(S.attemptsBySkillByCompanion?.[k]||{}).reduce((x,y)=>x+(Number(y)||0),0),0);return t?Math.round(c/t*1000)/1000:null;})()};})(),
    remainingWork:(()=>{const lanes=['pet','fuwa','ride','than_thu','mansion'];return lanes.map(k=>({key:'companion:'+k,lane:k,kind:'remainingWork',version:1,schema:1,rank:20,state:laneHealthScore(k)>=60&&!silentLane(k)?'ready':'degraded',health:laneHealthScore(k),ev:silentLane(k)?Math.min(2,Math.round(laneHealthScore(k)/10)):Math.round(laneHealthScore(k)/10),durationMs:1000,nextAt:Date.now()+((laneHealthScore(k)>=30&&!silentLane(k))?0:60000),actionable:laneHealthScore(k)>=30&&!silentLane(k),silent:silentLane(k),grade:silentLane(k)?'weak':(laneHealthScore(k)>=60?'ok':'critical'),healthy:!silentLane(k)&&laneHealthScore(k)>=60,owner:'companion'}));})(),
    laneHealth:(()=>{const lanes=['pet','fuwa','ride','than_thu','mansion'].map(k=>[k,laneHealthScore(k)]);const worst=lanes.reduce((a,b)=>b[1]<a[1]?b:a);return {owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:lanes.some(([k])=>silentLane(k)),healthy:worst[1]>=60&&!lanes.some(([k])=>silentLane(k)),grade:lanes.some(([k])=>silentLane(k))?'weak':(worst[1]>=60?'ok':'critical'),worst:worst[0],worstScore:worst[1],silentCount:lanes.filter(([k])=>silentLane(k)).length,avg:Math.round(lanes.reduce((a,b)=>a+b[1],0)/lanes.length)};})(),
    companions:Object.fromEntries([['pet',2,'petContext'],['fuwa',9,'fuwaContext'],['ride',7,'rideContext'],['than_thu',4,null],['mansion',12,'mansionContext']].map(([key,type,ctxKey])=>{const ctx=ctxKey?prop(S.role,ctxKey):S.role,sel=component(ctx,'_Eet');const rows=[...(Array.isArray(sel?._rtt)?sel._rtt:[]),...(Array.isArray(sel?._wet)?sel._wet:[])].map(r=>Number(r?.[0])).filter(id=>id>0&&!HOLY_RELIC_NON_CAST.has(id)&&!COMPANION_PASSIVE_NON_CAST.has(id));return [key,{type,present:live(ctx)&&Number(prop(ctx,'type'))===type,enabled:S.sources[key]!==false,casts:S.perCompanion[key]||0,rejected:S.rejectedByCompanion[key]||0,rejectedBySkill:{...S.rejectedBySkillByCompanion[key]},skillStats:Object.fromEntries(Object.entries(S.attemptsBySkillByCompanion[key]).map(([id,attempts])=>{const confirmed=Number(S.skillCastsByCompanion[key]?.[id])||0;return [id,{attempts,confirmed,rate:attempts?Math.round(confirmed/attempts*1000)/1000:null}];})),selectionMismatches:S.selectionMismatchesByCompanion[key]||0,errors:S.errorsByCompanion[key]||0,healthScore:laneHealthScore(key),lastSelectionMismatch:S.lastSelectionMismatchByCompanion[key]?{...S.lastSelectionMismatchByCompanion[key]}:null,lastSkill:S.lastSkillByCompanion[key],reason:S.reasonByCompanion[key],skillIds:[...new Set(rows)].slice(0,32)}];})),
    contexts:['pet','fuwa','ride','mansion'].map(__captureESMFunction((__esmLocal22=(key=>{const ctx=prop(S.role,key+'Context'),sel=component(ctx,'_Eet'),cc=component(ctx,'_Het');return {kind:key,present:live(ctx),target:identity(cc?.target),onlyCommon:sel?.onlyCommon===true,position:actorPosition(ctx),mover:typeof component(ctx,'_zet')?.moveTo==='function',skills:[...(Array.isArray(sel?._rtt)?sel._rtt:[]),...(Array.isArray(sel?._wet)?sel._wet:[])].slice(0,12).map(__captureESMFunction((__esmLocal23=(r=>Array.isArray(r)?r.slice(0,3):[Number(r?.[0])||0])),""))};})),"")),otherCompanions:'independent_native_basics_and_skills'};}
__esmLocal21=status;


  function stop(){S.enabled=false;clearStackRecoveryTimer();clearScanTimer();unbind();S.reason='stopped';return status();}
  function start(){S.enabled=true;refreshActor();if(S.stackBlocked)scheduleStackRecovery();else scheduleScan(nextScanInterval());sync(false);return status();}
__esmLocal24=stop;


  W.KVPV_COMPANION_COMBAT=Object.freeze({sync,status,contextDiag,start,stop,statusLite:()=>({enabled:S.enabled,running:S.enabled,reason:S.reason||null,lastError:S.lastError||''}),configure,probeStack,_handoff:__captureESMFunction((__esmLocal25=(()=>({actor,attempts:S.attempts,nativeCastSignals:S.nativeCastSignals,castRejected:S.castRejected,selectionRetargets:S.selectionRetargets,selectionMismatchesByCompanion:{...S.selectionMismatchesByCompanion}}))),"_handoff")});

  let skillPackageAppliedAt=0;
  // The preset is the global skill policy for every in-game map. Re-check it
  // periodically so a map-specific profile or manual configure cannot leave
  // one map running with stale companion/Tuyệt Học settings.
  const packageAuto={enabled:true,intervalMs:2000,lastAt:0,applies:0,applying:false};
  let appliedScopeKey='',appliedScopeRetryKey='',appliedScopeRetryAt=0;
  // applyToScope() used to be called only by the three far-ring installers,
  // so normal maps and event maps kept the companion half of the package but
  // not the Skill Package basic/Tuyet Hoc profile. Re-apply the full package whenever
  // map or far-scope kind changes, on every map including events.
/* ---- [17] Gói skill người chơi: kiểm tra, drift, áp dụng, chẩn đoán ---- */
  function packageScopeCheck(){
    const sc=W.KVPV_FAR_SCOPE?.status?.();const kind=String(sc?.effectiveKind??sc?.kind??'OUTSIDE');
    const map=Number((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID??0);
    const key=map+'/'+kind;
    if(key===appliedScopeKey)return;
    if(key===appliedScopeRetryKey&&Date.now()<appliedScopeRetryAt)return;
    try{const result=applyToScope(kind,W.KVPV_FAR_STANDOFF?.goalFor?.(kind));
      if(result?.applied===false){appliedScopeRetryKey=key;appliedScopeRetryAt=Date.now()+2000;return;}
      appliedScopeKey=key;appliedScopeRetryKey='';appliedScopeRetryAt=0;
    }catch(e){appliedScopeRetryKey=key;appliedScopeRetryAt=Date.now()+2000;S.lastError=String(e?.message??e);}
  }
  function packageAutoCheck(){
    if(!packageAuto.enabled||packageAuto.applying)return;
    const now=Date.now();
    if(now-packageAuto.lastAt<packageAuto.intervalMs)return;
    packageAuto.lastAt=now;
    if(Object.values(packageDrift()).every(value=>!value))return;
    packageAuto.applying=true;
    try{applySkillPackage();packageAuto.applies++;}finally{packageAuto.applying=false;}
  }
  function configureSkillPackage(config={}){
    if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Skill package config must be an object');
    if(config.autoApply!==undefined){
      if(typeof config.autoApply!=='boolean')throw Error('Skill package autoApply must be boolean');
      packageAuto.enabled=config.autoApply;
    }
    if(config.intervalMs!==undefined){
      if(!Number.isSafeInteger(config.intervalMs)||config.intervalMs<250||config.intervalMs>60000)throw Error('Skill package intervalMs must be 250..60000');
      packageAuto.intervalMs=config.intervalMs;
    }
    if(config.cloneSafe!==undefined){
      if(typeof config.cloneSafe!=='boolean')throw Error('Skill package cloneSafe must be boolean');
      packageRuntime.cloneSafe=config.cloneSafe;
    }
    for(const key of ['maThan','transform']){
      if(config[key]===undefined)continue;
      const value=config[key];
      const enabled=typeof value==='boolean'?value:(value&&typeof value==='object'&&!Array.isArray(value)?value.enabled:undefined);
      if(typeof enabled!=='boolean')throw Error('Skill package '+key+' must be boolean or {enabled:boolean}');
      packageRuntime[key]=enabled;
    }

    return {autoApply:packageAuto.enabled,intervalMs:packageAuto.intervalMs,cloneSafe:packageRuntime.cloneSafe,actorRole:packageRuntime.actorRole,
      maThan:{enabled:packageRuntime.maThan},transform:{enabled:packageRuntime.transform},
      };
  }
  // Drift only reads these fields; building the full companion status tree
  // (adaptive lanes, skill UCB, stack diag) every 2s was pure overhead.
  function driftSnapshot(){
    return {sources:{...S.sources},tempo:{...tempo},castRate:{...rate},
      approach:{...approach,farRingHold:false},
      petBasicFocus:{skillId:petBasicFocus.skillId,cooldownMs:petBasicFocus.cooldownMs},
      phucOaBasicFocus:{...phucOaBasicFocus,farRingUsesTienKy:true},
      phucOaFocus:{skillId:phucOaFocus.skillId,cooldownMs:phucOaFocus.cooldownMs},
      companionCooldown:{enabled:companionCooldown.enabled,scale:companionCooldown.scale,thanThuScale:companionCooldown.thanThuScale},
      thanThuNoCooldown:thanThuNoCooldown.enabled,rideNoCooldown:rideNoCooldown.enabled,
      farSupport:S.farSupport!==false,
      holyRelicSkills:{passive:[...HOLY_RELIC_SKILLS.passive],proc:[...HOLY_RELIC_SKILLS.proc]}};
  }
  function packageDrift(P=effectivePackage()){
    const cc=driftSnapshot(),th=(W.KVPV_SKILL_PACKAGE_PLAYER?.statusLite?.()??W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false))??null,far=W.KVPV_FAR_SCOPE?.status?.()??null;
    const maThanDrift=()=>{const s=W.KVPV_TQ_MA_THAN?.status?.();return s?s.enabled!==P.maThan.enabled:false;};
    // TRANSFORM10.status() builds matchedSkills(), skillCoordinators() and a
    // native transformed() probe: measured 1.125 ms per call, the single most
    // expensive item inside drift. The package only needs the boolean, and the
    // module already publishes a cheap isEnabled() accessor - use it and fall
    // back to status() only if that accessor is absent.
    const transformDrift=()=>{const api=W.KVPV_TRANSFORM10;if(!api)return false;
      const live=typeof api.isEnabled==='function'?api.isEnabled():api.status?.()?.enabled;
      return typeof live==='boolean'?live!==P.transform.enabled:false;};
    // 75 owns the only dodge observer. If it is not loaded there is nothing to
    // drift: reporting true would make packageAuto re-apply forever on a tab
    // that never loaded the PvP module.
        if(!cc)return {companion:true,tuyetHoc:true,maThan:maThanDrift(),transform:transformDrift()};
    const matches=(expected,live)=>Object.entries(expected).every(([key,value])=>live?.[key]===value);
    // Adaptive lane gaps are owned by adaptiveRateTick(), not by the static
    // package, so a drift re-apply must not reset them every two seconds.
    const matchesRate=(expected,live)=>Object.entries(expected).every(([key,value])=>ADAPTIVE_GAP_KEYS.has(key)?true:live?.[key]===value);
    // tqFive owns the real "Tuyệt Học is allowed in the tower" gate. Skill Package
    // status always publishes it; fixtures without the field stay neutral.
    const thFive=th?.tianQuanFiveBasics;
    const thFiveOk=!thFive||(isTruTien()
      ? thFive.tuyetHocEnabled!==true
      : thFive.tuyetHocEnabled===true&&thFive.enabled!==false&&
        JSON.stringify(thFive.ids)===JSON.stringify(P.rotation.basicIds));
    return {
      companions:!matches(P.companions,cc.sources),
      tempo:!matches(P.tempo,cc.tempo),
      rate:!matchesRate(P.rate,cc.castRate),
      approach:!matches(P.approach,cc.approach),
      focus:cc.petBasicFocus?.skillId!==P.focus.petBasic||
        cc.petBasicFocus?.cooldownMs!==P.focus.petBasicCooldownMs||
        cc.phucOaBasicFocus?.cooldownMs!==P.focus.phucOaBasicCooldownMs||
        cc.phucOaFocus?.skillId!==(Number(P.focus.phucOaSkill5614)||0),
      cooldown:cc.companionCooldown?.enabled!==P.cooldown.enabled||cc.companionCooldown?.scale!==P.cooldown.scale||cc.companionCooldown?.thanThuScale!==P.cooldown.thanThuScale,
      thanThuNoCooldown:cc.thanThuNoCooldown!==P.thanThuNoCooldown,
      rideNoCooldown:cc.rideNoCooldown!==P.rideNoCooldown,
      farSupport:cc.farSupport!==P.farSupport,
      jump:(()=>{const j=W.KVPV_COMBO_POLICY?.towerJumpStatus?.();return j?j.enabled!==P.jump.towers||j.retreatMs!==P.jump.instantRetreatMs:false;})(),
      thPolicy:(()=>{const s=window.KVPV_TH_POLICY?.status?.();return s?s.tower?.minGapMs!==P.thPolicy.towers.minGapMs||s.tower?.basicStreak!==P.thPolicy.towers.basicStreak||s.baseMinGapMs!==P.thPolicy.base.minGapMs||s.baseBasicStreak!==P.thPolicy.base.basicStreak:false;})(),
      cloakIllusion:(()=>{const s=W.KVPV_CLOAK_ILLUSION_SKILLS?.status?.();return s?s.enabled!==P.cloakIllusion.enabled:false;})(),
      nativeCooldown:(()=>{const s=W.KVPV_NATIVE_COOLDOWN?.status?.();return s?s.scale!==P.nativeCooldown.scale:false;})(),
      animation:(()=>{const s=W.KVPV_COMBAT_VISUAL?.status?.();return s?(s.factor!==P.animation.factor||s.actorFactor!==P.animation.actorFactor||s.unlimited!==false||s.governor?.enabled!==P.animation.governor):false;})(),
      damageFirst:(()=>{const s=W.KVPV_DAMAGE_FIRST?.status?.();return s?s.enabled!==P.damageFirst.enabled||s.fairEvery!==P.damageFirst.fairEvery:false;})(),
      // Everything below reads the snapshot taken at the top of this function.
      // Each field used to call W.KVPV_SKILL_PACKAGE_PLAYER.status(false) again, so one drift
      // built that whole object seven times: measured 4.03 ms per call on
      // build 27449b3e738d against 0.29 ms for a single status(). packageAutoCheck
      // runs drift every 2 s on a 1 ms scan loop, i.e. a 4 ms stall every two
      // seconds - a quarter of a 60 fps frame, which is the rhythmic hitch.
      confirmedTailCut:th?!!th.confirmedBasicTailCut!==P.confirmedTailCut:false,
      basicBiasEvery:th?Number(th.basicBiasEvery)!==P.basicBiasEvery:false,
      basicFairEvery:th?Number(th.basicFairEvery)!==P.basicFairEvery:false,
      anyMap:far?!!far.anyMap!==P.anyMap:false,
      askDedupeMs:th?Number(th.askDedupeMs)!==P.askDedupeMs:false,
      basicAskMs:th?Number(th.basicAskMs)!==P.basicAskMs:false,
      basicNativeOrder:th?(th.basicNativeOrder===true)!==P.basicNativeOrder:false,
      maThan:maThanDrift(),
      transform:transformDrift(),
        holyRelic:JSON.stringify(cc.holyRelicSkills)!==JSON.stringify(P.holyRelicSkills),
      tuyetHoc:th?((isTruTien()?th.skillPriority==='tuyet_hoc_first':th.tqThPaceMs!==P.tuyetHoc.paceMs||th.skillPriority!=='tuyet_hoc_first'||
        th.tqTuyetHocVisualSpeed!==P.tuyetHoc.visualSpeed||th.tqBasicVisualSpeed!==P.tuyetHoc.basicVisualSpeed||
        // hitRotate must be OFF (see applySkillPackage): it is inert in the tower
        // and it switches off the damage-per-attempt ranking elsewhere.
        th.hitRotate?.enabled===true||
        (()=>{const c=(W.KVPV_COMBO_POLICY?.statusLite?.()??W.KVPV_COMBO_POLICY?.status?.());return c?Number(c.cadence)!==P.tuyetHoc.weave:false;})()||
        // The package owns BOTH halves: the real-cooldown gate and the
        // bounded reject backoff. Checked every apply.
        ((W.KVPV_TH_COOLDOWN_ZERO===true)!==P.tuyetHoc.cooldownZero||Number(W.KVPV_TH_REJECT_BACKOFF_MS)!==P.tuyetHoc.rejectBackoffMs))||!thFiveOk):false
    };
  }
  function applySkillPackage(){
    const cc=W.KVPV_COMPANION_COMBAT;
    if(!cc)return false;
    const P=effectivePackage(),drift=packageDrift(P);
    // Jump 8006 is part of this package on the two 30s tower maps.
    // Tuyệt Học real cooldown, explicitly: no zeroing, bounded reject backoff.
    W.KVPV_TH_COOLDOWN_ZERO=P.tuyetHoc.cooldownZero===true;W.KVPV_TH_REJECT_BACKOFF_MS=P.tuyetHoc.rejectBackoffMs;
    W.KVPV_COMBO_POLICY?.configureTowerJump?.({enabled:P.jump.towers,instantRetreatMs:P.jump.instantRetreatMs});
    window.KVPV_TH_POLICY?.configure?.({minGapMs:P.thPolicy.base.minGapMs,basicStreak:P.thPolicy.base.basicStreak,tower:{...P.thPolicy.towers}});
    W.KVPV_CLOAK_ILLUSION_SKILLS?.configure?.({enabled:P.cloakIllusion.enabled});
    W.KVPV_NATIVE_COOLDOWN?.configure?.({scale:P.nativeCooldown.scale});
    W.KVPV_COMBAT_VISUAL?.configure?.({enabled:true,factor:P.animation.factor,actorFactor:P.animation.actorFactor,governor:P.animation.governor});
    W.KVPV_DAMAGE_FIRST?.configure?.({...P.damageFirst});
    W.KVPV_SKILL_PACKAGE_PLAYER?.setConfirmedTailCut?.(P.confirmedTailCut);
    W.KVPV_SKILL_PACKAGE_PLAYER?.setBasicBias?.(P.basicBiasEvery);
    W.KVPV_SKILL_PACKAGE_PLAYER?.setBasicFair?.(P.basicFairEvery);
    // The scope gate is the other half of "package on every map": without it the
    // controller never engages outside the three far rings and every setter above
    // writes settings nothing reads.
    W.KVPV_FAR_SCOPE?.setAnyMap?.(P.anyMap);
    W.KVPV_SKILL_PACKAGE_PLAYER?.setAskDedupe?.(P.askDedupeMs);
    // Basic gap is basic-only: Skill Package applies it to basic casts, and a castable
    // Tuyet Hoc bypasses it entirely (thFirst), so "uu tien xa truoc" survives
    // the 500ms pacing.
    W.KVPV_SKILL_PACKAGE_PLAYER?.setBasicRetry?.({askMs:P.basicAskMs,animMaxMs:P.thAnimMaxMs});
    W.KVPV_SKILL_PACKAGE_PLAYER?.setBasicNativeOrder?.(P.basicNativeOrder);
    // PvP dodge policy only: setDodgeBasic flips "also step away from a basic"
    // on the single dodge owner. It never starts the observer — the arena
    // modules (76/78/80/81) arm it, and 75 still gates every step behind
    // arena membership, threat band, movement and per-class gap.
    // Re-arm the two auto-owners even when every other field is clean. They
    // keep their own gating: start() only re-arms a stopped module, never casts
    // Transforming() and never bypasses the native rage/target/cooldown rules.
    if(P.maThan.enabled)W.KVPV_TQ_MA_THAN?.start?.();
    else W.KVPV_TQ_MA_THAN?.stop?.('skill_package_disabled');
    if(P.transform.enabled)W.KVPV_TRANSFORM10?.start?.();
    else W.KVPV_TRANSFORM10?.stop?.();
    // Restore the tower Tuyệt Học gate on every apply, even when companion
    // fields look clean. tqFive.tuyetHoc is map state another controller can
    // switch off without touching this package; the old early return skipped it.
    const th=W.KVPV_SKILL_PACKAGE_PLAYER;
    if(P.tuyetHoc.truTienBasicOnly&&isTruTien()){
      th?.setTuyetHocPriority?.(false);
      th?.setHitRotate?.(false);
      th?.setTianQuanTuyetHoc?.(false);
    }else{
      if(P.tuyetHoc.priority)th?.setTuyetHocPriority?.(true,P.tuyetHoc.paceMs);
      // 2026-12-10: the interleave lives in the tower weave (comboPolicy.cadence),
      // NOT in hitRotate. hitRotate is the non-tower rotation controller and it is
      // inert while tqFive is active - measured on build d3281a3eccc8 it reported
      // hits 38 / switches 0 / thCasts 0 for a whole tower session. Leaving it on
      // also disabled the damage-per-attempt comparator in ranked() (:4352), which
      // neutralised damageFirst:true and basicBiasEvery:1 on every normal map. It
      // stays off; the weave owns the order and the max-damage ranking stays live.
      th?.setHitRotate?.(false);
      // Publish the exact roster too, so `status()` and the dashboard show the
      // same five basics / eight ults that 08 filters by. `source` stays native:
      // these are fallback orders, the native rows remain authoritative.
      W.KVPV_COMBO_POLICY?.configure?.({cadence:P.tuyetHoc.weave,
        basicOrder:P.rotation.basicIds.slice(),thOrder:P.rotation.thIds.slice()});
      // Pin the exact five-basic roster (8001..8005) so every 08 gate uses the
      // same five skills as the sweep, not the whole catalog basic order.
      // Only reconfigure on an enabled/roster mismatch: rebuilding on every
      // apply resets the cursor and can drop the next cast.
      const fiveNow=(th?.statusLite?.()??th?.status?.(false))?.tianQuanFiveBasics;
      const fiveRosterOk=Array.isArray(fiveNow?.ids)&&
        JSON.stringify(fiveNow.ids)===JSON.stringify(P.rotation.basicIds);
      if(P.tuyetHoc.priority&&(fiveNow?.enabled!==true||!fiveRosterOk))
        th?.setTianQuanFiveBasics?.(true,0,P.rotation.basicIds.slice());
      th?.setTianQuanTuyetHoc?.(true);
      th?.setTianQuanTuyetHocVisualSpeed?.(P.tuyetHoc.visualSpeed);
      th?.setTianQuanBasicVisualSpeed?.(P.tuyetHoc.basicVisualSpeed);
      th?.setBasicAnimationSpeed?.(P.tuyetHoc.basicVisualSpeed);
    }
    // Only a companion-owned field needs the full companion configure. That call
    // resets rate.windowStart/windowCount and zeroes every laneCount, so running
    // it because of a Tuyet Hoc or Ma Than drift handed the companion a fresh
    // burst budget every two seconds and defeated the cast-rate limiter — the
    // exact guard that keeps the clone from disconnecting. The setters above
    // already repaired those fields, so they must not drag the companion along.
    const companionKeys=['companions','tempo','rate','approach','focus','cooldown','thanThuNoCooldown','rideNoCooldown','farSupport'];
    if(!companionKeys.some(key=>drift[key]===true)){skillPackageAppliedAt=Date.now();return true;}
    cc.configure({
      ...P.companions,
      tempo:{...P.tempo},
      rate:{...P.rate},
      approach:{...P.approach},
      farSupport:P.farSupport,
      phucOaFocus:P.focus.phucOaSkill5614,
      phucOaBasicFocus:{enabled:true,cooldownMs:P.focus.phucOaBasicCooldownMs},
      petBasicFocus:{skillId:P.focus.petBasic,cooldownMs:P.focus.petBasicCooldownMs},
      companionCooldown:{enabled:P.cooldown.enabled,scale:P.cooldown.scale,thanThuScale:P.cooldown.thanThuScale},
      thanThuNoCooldown:P.thanThuNoCooldown,
      rideNoCooldown:P.rideNoCooldown
    });
    skillPackageAppliedAt=Date.now();
    return true;
  }
  // One pasteable Vietnamese line for "the package is on but nothing casts".
  // Diagnostics only: it reads the same gates the dispatcher uses and never
  // relaxes ask gap, rate, native range, cooldown, or stack guard.
  function skillPackageDiagnosis(P=effectivePackage(),drift=packageDrift(P)){
    if(!W.KVPV_COMPANION_COMBAT)return 'gói skill chưa có KVPV_COMPANION_COMBAT để áp dụng';
    const cc=W.KVPV_COMPANION_COMBAT?.status?.()??null,th=W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false)??null;
    if(!cc)return 'gói skill chưa đọc được trạng thái companion';
    const ask=Number(W.KVPV_ASK_GAP_MS??50),lines=[];
    lines.push(packageRuntime.actorRole==='clone'?'actor clone: '+P.rate.maxPerSec+' cast/s':'actor chính: '+P.rate.maxPerSec+' cast/s');
    if(Number.isFinite(ask)&&ask>=1500)lines.push('sàn hỏi skill '+ask+'ms (~'+(1000/ask).toFixed(1)+' lượt/s)');
    if(cc.enabled!==true)lines.push('companion combat đang tắt');
    if(cc.nativeStackGuard===true)lines.push('đang khóa do Maximum call-stack');
    if(cc.reason==='safe_rate_wait')lines.push('đang chờ nhịp cast an toàn');
    if(cc.reason==='native_companion_range')lines.push('bị cổng tầm native chặn');
    const five=th?.tianQuanFiveBasics,truTien=isTruTien();
    if(!truTien&&five?.tuyetHocEnabled===false)lines.push('tuyệt học đang tắt trong profile 5 skill');
    else if(!truTien&&five?.enabled===false)lines.push('profile 5 skill đang tắt');
    // The skill caster has its own reason and it is the one that answers "the
    // package is on but nothing casts": cc.reason only covers the companion
    // half. not_tianquan_boss, ring_recovery_in_progress and
    // waiting_ready_skill_thuong_or_tuyet_hoc all live there, and every past
    // "sao acc không cast" round started by reading this field.
    if(th?.lastReason)lines.push('skill: '+String(th.lastReason));
    // The ult pose is the only gate that blocks both kinds for seconds at a
    // time; without this the line looks identical to a dead actor.
    if(th&&th.thGate?.animWait===true)lines.push('đang chờ pose TH (cap '+Math.round(Number(th.thGate.animCapMs)||2500)+'ms)');
    // The basic floor is the only knob that can throttle the best damage source
    // in the bundle, and it used to be invisible: nobody could tell whether the
    // 500 ms gap ever bit. Only report it when it actually costs time, so the
    // line stays quiet on a healthy actor instead of adding noise every read.
    const gapMs=Number(th?.basicGapMsPerCast)||0;
    if(gapMs>=100)lines.push('khe basic '+Math.round(Number(th?.basicAskMs)||0)+'ms đang chặn ~'+Math.round(gapMs)+'ms/cú');
    // readyCount comes from the client rows, which the forced cooldown patch
    // zeroes every tick, so it can read 8/8 while every ult is cooling. Without
    // this line that looks exactly like "the weave is broken".
    if(Number(th?.thGate?.readyCount)>0&&Number(th?.thGate?.effectiveReady)===0){
      const d=th?.thGate?.thRealDur||{},vals=Object.values(d).filter(v=>Number(v)>0);
      lines.push('ult: '+th.thGate.readyCount+' báo ready nhưng đang giữ hết'+(vals.length?' (cooldown thật '+Math.min(...vals)+'-'+Math.max(...vals)+'ms)':''));
    }
    // Report the ratio the gates actually produce, not the raw cadence value:
    // both weave gates are `basicStreak+1>=cadence`, so the observed pattern is
    // (cadence-1) normal casts per ult. Printing `weave` here claimed one extra
    // normal cast per ult on every package since the weave existed.
    if(th&&th.skillPriority==='tuyet_hoc_first')lines.push('xoay: 1 TH mỗi '+Math.max(0,(Number(P.tuyetHoc.weave)||1)-1)+' skill thường');
    const drifted=Object.keys(drift).filter(key=>drift[key]===true);
    if(drifted.length)lines.push('drift: '+drifted.join(','));
    lines.push('reason='+String(cc.reason||''));
    return lines.join('; ');
  }
  function skillPackageStatus(){
    const cc=W.KVPV_COMPANION_COMBAT?.status?.()??null,th=W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false)??null;
    const P=effectivePackage(),drift=packageDrift(P);
    return {...P,drift,healthy:Object.values(drift).every(value=>!value),diagnosis:skillPackageDiagnosis(P,drift),lastApplyAt:skillPackageAppliedAt,actorRole:packageRuntime.actorRole,cloneSafe:packageRuntime.cloneSafe,tuyetHocScope:isTruTien()?'tru_tien_basic_only':'default',autoApply:{enabled:packageAuto.enabled,intervalMs:packageAuto.intervalMs,applies:packageAuto.applies,lastAt:packageAuto.lastAt},applied:{
      companion:cc?{sources:cc.sources,tempo:cc.tempo,castRate:cc.castRate,approach:cc.approach,companionCooldown:cc.companionCooldown,holyRelicSkills:cc.holyRelicSkills}:null,
      tuyetHoc:th?{tqThPaceMs:th.tqThPaceMs,skillPriority:th.skillPriority,tqTuyetHocVisualSpeed:th.tqTuyetHocVisualSpeed,tqBasicVisualSpeed:th.tqBasicVisualSpeed,
        tianQuanFiveBasics:th.tianQuanFiveBasics??null,allowsTuyetHoc:th.tianQuanFiveBasics?.active===true&&th.tianQuanFiveBasics?.tuyetHocEnabled===true,
        cooldownZero:W.KVPV_TH_COOLDOWN_ZERO===true,rejectBackoffMs:Number(W.KVPV_TH_REJECT_BACKOFF_MS??2000)||0}:null,
      jump:W.KVPV_COMBO_POLICY?.towerJumpStatus?.()??null,
      thPolicy:window.KVPV_TH_POLICY?.status?.()??null,
      cloakIllusion:W.KVPV_CLOAK_ILLUSION_SKILLS?.status?.()??null,
      nativeCooldown:W.KVPV_NATIVE_COOLDOWN?.status?.()??null,
      animation:W.KVPV_COMBAT_VISUAL?.status?.()??null,
      damageFirst:W.KVPV_DAMAGE_FIRST?.status?.()??null,
      maThan:W.KVPV_TQ_MA_THAN?.status?.(false)??null,
      transform:(W.KVPV_TRANSFORM10?.statusLite?.()??W.KVPV_TRANSFORM10?.status?.(false))??null,
    }};
  }
  // One package for every map. The per-map installers (11/16/17) and the
  // far-ring recovery/watchdog must all call this entry point instead of
  // carrying their own copies of the basic/Tuyet Hoc/interleaved profile.
  function applyToScope(kind=W.KVPV_FAR_SCOPE?.status?.()?.kind??'',goal=undefined){
    const th=W.KVPV_SKILL_PACKAGE_PLAYER,scope=String(kind??'');
    if(!th)return {applied:false,reason:'skillPackage_unavailable',scope};
    const allowTuyetHoc=scope!=='TRU_TIEN';
    const P=effectivePackage();
    const standoff=Number(goal??W.KVPV_FAR_STANDOFF?.goalFor?.(scope)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:310));
    // Re-applying the package is required on every handoff, but rebuilding the
    // five-basics profile resets its ready/cursor state and can drop the first
    // cast after an otherwise clean recovery. Only rebuild when it is not
    // already in the package's zero-wait state.
    const five=(th.statusLite?.()??th.status?.(false))?.tianQuanFiveBasics;
    const fiveReady=five?.enabled===true&&five.waitClientMs===0;
    const fiveRosterOk=Array.isArray(five?.ids)&&
      JSON.stringify(five.ids)===JSON.stringify(P.rotation.basicIds);
    const profile=(fiveReady&&fiveRosterOk)?five:th.setTianQuanFiveBasics?.(true,0,P.rotation.basicIds.slice());
    if(profile?.available===false||profile?.enabled===false)
      return {applied:false,reason:'basic_profile_unavailable',scope};
    th.setTianQuanMpackExtras?.(true);
    th.setTianQuanTuyetHoc?.(allowTuyetHoc);
    th.setTuyetHocPriority?.(allowTuyetHoc,1);
    // Read the speed from the package instead of a literal 1. The literal was a
    // second writer for the same three fields and silently overrode the package
    // on every handoff: CFG defaults them to 99 (instant pose), so a package
    // tuned to 99 would have been reset to full-length animation here, and every
    // cast would then sit behind the thAnimMaxMs pose wait.
    const speeds=effectivePackage().tuyetHoc;
    th.setTianQuanTuyetHocVisualSpeed?.(speeds.visualSpeed);
    th.setTianQuanBasicVisualSpeed?.(speeds.basicVisualSpeed);
    th.setBasicAnimationSpeed?.(speeds.basicVisualSpeed);
    th.setScanInterval?.(1);
    th.setInterleaved?.(true,standoff);
    th.setBurst?.(false);
    // A manual console opt-in must survive floor/map handoffs. Automatic
    // installers still disarm burst explicitly; package apply never arms it.
    if((W.KVPV_COMBO_POLICY?.statusLite?.()??W.KVPV_COMBO_POLICY?.status?.())?.burst30s?.manual!==true){
      try{W.KVPV_COMBO_POLICY?.configure?.({burst:{enabled:false}});}catch(_){__getKVPV4()?.diagnostics?.record?.(_);}
    }
    applySkillPackage();
    return {applied:true,scope,goal:standoff,allowTuyetHoc};
  }
/* ---- [18] KVPV_SKILL_PACKAGE + api công khai ---- */
  W.KVPV_SKILL_PACKAGE=Object.freeze({...SKILL_PACKAGE,apply:applySkillPackage,reset:applySkillPackage,applyToScope,drift:packageDrift,status:skillPackageStatus,diagnosis:skillPackageDiagnosis,configure:configureSkillPackage});

  // Apply the packaged skill policy on every map by default. Later map modules
  // do not need to call apply(); users can still override via configure().
  applySkillPackage();sync();scheduleScan(nextScanInterval());

})),""))();


}
export {getKVPV_COMPANION_COMBAT} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_COMPANION_COMBAT(){return globalThis.KVPV_COMPANION_COMBAT;},
});