/* ===== KVPV SRC =====
 * Bật và tắt kiểu đánh theo map. KVPV_MODE.
 * Vào map xa thì start bộ đánh. Ra map thì trả về mặc định và syncMap.
 * Thiếu HitRun, actor chết, thiếu RANGE281 hoặc Skill Package thì ghi START-BLOCKED và trả status lỗi, không ném ra ngoài làm gãy cả bundle.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + helper trạng thái (S, cờ far-ring, khóa entry)
 *   2. Trạng thái S + phân loại chế độ (isFarRingKind, isSkillMode, isTowerKind, isBossMode)
 *   3. Mốc thời gian thoát Thiên Quan / far-ring
 *   4. Bằng chứng Thiên Quan (lưu / đọc localStorage)
 *   5. Khóa di chuyển vào cảnh (guardEntryMove)
 *   6. Đồng bộ chế độ: Tháp / Thiên Quan / map
 *   7. Theo dõi map + reacquire target
 *   8. Cứu ải đóng băng (frozenStageExit)
 *   9. Cứu far-ring + canh cast (observeFarCastWatchdog)
 *   10. Chữa halt giả + refreshActor
 *   11. Dọn chủ sở hữu + cleanState
 *   12. status + choose
 *   13. stop / start
 *   14. armTianQuan + KVPV_PLAYER_ASK_AT / KVPV_MODE
 *   15. api công khai
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: một chủ duy nhất bật/tắt mode đánh (BOSS, BOSS_TH, BOSS_SKILL, SCAN),
 *   làm handoff boss ở vòng xa và chạy watchdog khi không có cast.
 * Never: không RPC trực tiếp và không thoát map khi đơ cast. Không cho
 *   hai combat owner chạy cùng lúc; reselect chỉ dùng native selectTar(1,-1).
 *   stop() có latch modeStopping chống đệ quy.
 * Watch: towerAttempt / lastTianQuanKey là generation key theo cặp (id, occ);
 *   lastFarRecoveryKey/At/Blocked chặn recovery lặp; farWatchdog* đếm lần sửa.
 *   no-cast lấy
 *   Skill Package.fastCasts (chỉ dispatch thật có tín hiệu 1039) — chỉ đếm cast của nhân
 *   vật chính, pet/thần thú/ngự thú không làm watchdog tưởng còn sống.
 * Debug: KVPV_MODE.status() -> actorValid, bossAutoBlocked,
 *   farWatchdog.{thCasts,castAttempts,lastReason,exits,lastExitReason}.
 * Trap: stub HitRun ở 07-hitrun-compat KHÔNG có bossId. Guard stale boss
 *   chỉ có tác dụng sau khi 04-engine thay stub bằng HitRun thật (profile mặc định).
 */
import {getKVPV_BASIC10 as __getKVPV0,getKVPV_EXPERIMENTAL_BOOST as __getKVPV1,getKVPV_FAR_SCOPE as __getKVPV2,getKVPV_HITRUN1 as __getKVPV3,getKVPV_HITRUN_AUTO as __getKVPV4,getKVPV_MODE as __getKVPV5,getKVPV_RANGE281 as __getKVPV6,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV7,getKVPV_TH_FAR as __getKVPV8,getKVPV_TQ_POSITION_ONLY as __getKVPV9,getKVPV_TQ_SCOPE as __getKVPV10,getKVPV_V1 as __getKVPV12} from '../api.mjs';
import {call_KVPV_FAR_SCOPE_eligible as __callKVPV0} from "./00-far-scope.mjs";
import {call_KVPV_FAR_SCOPE_eligible as __callKVPV1} from "./00-far-scope.mjs";
import {call_KVPV_HITRUN1_stop as __callKVPV2} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN1_start as __callKVPV3} from "./07-hitrun-compat.mjs";
import {call_KVPV_FAR_SCOPE_eligible as __callKVPV4} from "./00-far-scope.mjs";
import {call_KVPV_HITRUN_AUTO_rearm as __callKVPV5} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN1_status as __callKVPV6} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN1_start as __callKVPV7} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN_AUTO_stop as __callKVPV8} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN1_stop as __callKVPV9} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN1_stop as __callKVPV10} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN_AUTO_rearm as __callKVPV11} from "./07-hitrun-compat.mjs";
import {call_KVPV_HITRUN_AUTO_status as __callKVPV12} from "./07-hitrun-compat.mjs";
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
export {__esmLocal0 as local_anonymous_14_1_0};
export {__esmLocal1 as local_inFarMap_1};
export {__esmLocal2 as local_tqNoHeal_2};
export {__esmLocal3 as local_tqDistance_3};
export {__esmLocal4 as local_releaseEntryMove_4};
export {__esmLocal5 as local_guardEntryMove_5};
export {__esmLocal6 as local_fn_6};
export {__esmLocal7 as local_syncTowerBoss_7};
export {__esmLocal8 as local_syncTianQuanBoss_8};
export {__esmLocal9 as local_syncMap_9};
export {__esmLocal10 as local_watchMap_10};
export {__esmLocal11 as local_actorNow_11};
export {__esmLocal12 as local_valid_12};
export {__esmLocal13 as local_log_13};
export {__esmLocal14 as local_inspect_14};
export {__esmLocal15 as local_stopTqHealing_15};
export {__esmLocal16 as local_stopOwners_16};
export {__esmLocal17 as local_cleanState_17};
export {__esmLocal18 as local_status_18};
export {__esmLocal19 as local_choose_19};
export {__esmLocal20 as local_stop_20};
export {__esmLocal21 as local_start_21};
export {__esmLocal22 as local_armTianQuan_22};
export {__esmLocal23 as local_history_23};
/* ---- [1] Khởi tạo + helper trạng thái (S, cờ far-ring, khóa entry) ---- */
export function initialize(){

/* ================================================================
 * KVPV V12.9.4 — MANUAL COMBAT MODES / CLIENT-ONLY COORDINATOR
 * start('BOSS') -> native Boss combo and 35/100 recovery, no range experiment.
 * start('BOSS_TH') -> only native Tuyet Hoc 1001..1008, far 280.4; no basic fallback.
 * stop() -> no active owner. Auto Daily jobs remain independent.
 * No RPC. All mode switching is explicit; only one combat owner.
 * ================================================================ */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window, TAG='[KVPV V12.9.4 MODES]';
  const numOf=v=>Number(v);
  const strRaw=v=>String(v);
  const isArr=v=>Array.isArray(v);
  const isFn=v=>typeof v==='function';
  const isObj=v=>typeof v==='object';
  const nowMs=()=>Date.now();
  const lenOf=v=>v?.length??0;
  const minNum=(a,b)=>Math.min(a,b);
  const maxNum=(a,b)=>Math.max(a,b);
  const pushTo=(list,v)=>list.push(v);
  const isFiniteNum=v=>Number.isFinite(v);
  const absNum=v=>Math.abs(v);
  const hypotNum=(x,y)=>Math.hypot(x,y);
  const freezeObj=v=>Object.freeze(v);
  const clearTimer=t=>(__getKVPV12()?.timers?.clearInterval??W.clearInterval)?.(t);
  const setTimer=(fn,ms)=>(__getKVPV12()?.timers?.setInterval??W.setInterval)(fn,ms);
  const setOnce=(fn,ms)=>(__getKVPV12()?.timers?.setTimeout??W.setTimeout)(fn,ms);
  const tableConsole=v=>console.table(v);
  const throwErr=m=>{throw Error(m);};
  const jsonStr=v=>JSON.stringify(v);
  const jsonParse=v=>JSON.parse(v);
  const trimStr=v=>v.trim();
  const upperStr=v=>v.toUpperCase();
  const startsStr=(v,pre)=>v?.startsWith(pre);
  const defineProp=(o,k,d)=>Object.defineProperty(o,k,d);
  const descOf=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
  const hasOwn=(o,k)=>Object.hasOwn(o,k);
  const deleteProp=(o,k)=>delete o[k];
  const storeSet=(k,v)=>W.sessionStorage?.setItem?.(k,v);
  const storeGet=k=>W.sessionStorage?.getItem?.(k);
  const joinList=(list,sep)=>list.join(sep);
  const shiftList=list=>list.shift();
  const copyObj=o=>({...o});
  const applyFn=(fn,self,args)=>fn.apply(self,args);
  const errStr=e=>strRaw(e?.message||e);
  const ownActorId=()=>strRaw(W.__KVPV_OWN_ACTOR_ID??'');
  const halted=()=>W.__KVPV_UNIVERSAL_HALTED===true;
  const combatIns=()=>W._Ba?._rJ?._O$?.ins;
  const liveActorId=()=>strRaw(combatIns()?.actorId??'');
  const actorDead=()=>combatIns()?.isDead===true;
  const userUiUntil=()=>numOf(W.__KVPV_USER_UI_UNTIL||0);
  const stageIns=()=>W._Ba?._$a?._yo?.ins;
  const tqModelIns=()=>W._Ba?._Co?._Mo?.ins;
  const tqNeededWare=lv=>numOf(W._ft?._h$?.ins?.getCfgByLv?.(lv)?.[2]);
  const tqCurLv=()=>tqModelIns()?.curLv;
  const tqCurWare=()=>tqModelIns()?.curWare;
  const gathering=()=>!!W._Ba?._K_t?._Z7t?.ins?.gathering;
  const farStandoffOff=()=>W.__KVPV_FAR_STANDOFF_OFF===true;
  const farGoal=(kind,fb)=>numOf(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??fb);
  // Far-ring identity survives a scope flicker: 00-far-scope keeps physical
  // THIEN_QUAN/LINH_LUNG/PHU_VAN while kind drops to OUTSIDE for a tick.
  const farKindOf=sc=>strRaw(sc?.effectiveKind??sc?.kind??'');
  const inFarScope=sc=>sc?.inside===true||!!sc?.physical||isFarRingKind(farKindOf(sc));
  const farCastBand=()=>{const n=numOf(W.KVPV_FAR_STANDOFF?.castBand);return isFiniteNum(n)&&n>=0&&n<=20?n:7;};
  const scopeLockTq=()=>strRaw((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.scopeLock??'ALL')==='THIEN_QUAN';
  const ringRecovery=()=>W.KVPV_MOVE_ATTACK?.ringRecovery?.()===true;
  const hookChain=()=>W.KVPV_HOOK_CHAIN;
  const hitrunStatus=()=>(__getKVPV3()?.statusLite?.()??__getKVPV3()?.status?.(false));
  const skillPkgStatus=()=>(__getKVPV7()?.statusLite?.()??__getKVPV7()?.status?.(false));
  const moveStandStill=()=>W.KVPV_MOVE_ATTACK?.standStill?.()===true;
  const entryManual=()=>W.KVPV_ENTRY_POLICY?.manual===true;
  const eventHold=()=>!!W.KVPV_EVENT_PRIORITY?.hold?.();
  const docHidden=()=>W.document?.hidden===true;
  const sceneEntryGuard=()=>W.KVPV_SCENE_ENTRY_GUARD;
  const tqRequested=()=>(W.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??W.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested===true;
  const tqNoHeal=__captureESMFunction((__esmLocal2=(()=>__getKVPV9()?.enabled===true&&farKindOf(__getKVPV2()?.status?.())==='THIEN'+'_QUAN')),"tqNoHeal");

  const MODE=freezeObj({OFF:'OFF',BOSS:'BOSS',BOSS_TH:'BOSS_TH',BOSS_SKILL:'BOSS_SKILL',BOSS_SKILL_SCAN:'BOSS_SKILL_SCAN'});
  const MODE_ALIASES=freezeObj({BOSS:'BOSS',BOSS_281:'BOSS',
    BOSS_TH:'BOSS_TH',TH:'BOSS_TH',TUYETHOC:'BOSS_TH',TUYET_HOC:'BOSS_TH',
    BOSS_SKILL:'BOSS_SKILL',BOSS_SKILL_SCAN:'BOSS_SKILL_SCAN',
    OFF:'OFF',STOP:'OFF'});

  let initialActor=ownActorId()||liveActorId();

/* ---- [2] Trạng thái S + phân loại chế độ ---- */
  const S={mode:'OFF',reason:'Chưa chọn mode',switches:0,errors:0,lastError:'',lastChangedAt:null,

    history:[],statusErrors:{}};

  let scopedMode=null,mapTimer=null,towerAttempt=null,lastScopeKey=null,lastMaintenanceAt=-Infinity,lastTianQuanKey=null,lastTruAcquire=-Infinity,lastTowerRetryAt=-Infinity,lastTqRetryAt=-Infinity;
  // A lost/dead native target used to freeze all three far rings: Skill Package waits
  // on `not_tianquan_boss`, HitRun yields to Skill Package, and the only native target
  // search lived in the Tru Tien branch. Keep one bounded re-acquire path.
  function isFarRingKind(kind){return kind==='THIEN'+'_QUAN'||kind==='LINH'+'_LUNG'||kind==='PHU'+'_VAN';}
  function isSkillMode(mode){return mode===MODE.BOSS_SKILL||mode===MODE.BOSS_SKILL_SCAN;}
  function isTowerKind(kind){return kind==='LINH'+'_LUNG'||kind==='PHU'+'_VAN'||kind==='TRU_TIEN';}
  function isBossMode(mode){return mode===MODE.BOSS||mode===MODE.BOSS_TH||isSkillMode(mode);}
  function tailHistory(n){const h=S.history,len=lenOf(h),start=maxNum(0,len-n),out=new Array(len-start);
    for(let i=start;i<len;i++)out[i-start]=h[i];return out;}
  function copyHistory(){return [...S.history];}
  let lastFarTargetSearchAt=-Infinity,farTargetSearches=0,lastFarForcedKey='';
  // A target that never becomes eligible used to get a fresh re-select key on
  // every watchdog pass (`/farWatchdogRecoveries`) and spun forever. Bound the
  // attempts per target generation so a genuine stall reaches the exit ladder.
  const FAR_SELECT_MAX_PER_STAGE=3;
  let farSelectKey='',farSelectCount=0;
  // A controller can also stop while the old target still passes the loose
  // scope gate. Watch the shared caster counter and run one bounded recovery
  // instead of leaving the actor parked at 310 with no skill sender.
  const FAR_NO_CAST_WATCHDOG_MS=4000,FAR_WATCHDOG_COOLDOWN_MS=5000;
  // If the map was just entered and nothing casts for this long, leave it
  // instead of parking at 310 forever. The bound starts from the first
  // observation and only fires after the normal recovery path had two turns.
  const FAR_FROZEN_EXIT_MS=30000; // Abigail 2026-12-21: farm/train hang cap 30s
  // A Thiên Quan instance can also enter with no selectable Boss at all. The
  // old frozen exit only handled "last wave + empty scene", so an early wave
  // with zero eligible target parked forever while the watchdog kept calling
  // selectTar(). Give that blind state its own bounded clock. Read-only
  // override: ??= would pin a stale value across rebuilds.
  const TQ_NO_BOSS_EXIT_MS=30000;
/* ---- [3] Mốc thời gian thoát Thiên Quan / far-ring ---- */
  const tqNoBossExitMs=()=>{const n=numOf(W.KVPV_TQ_NO_BOSS_EXIT_MS);
    return isFiniteNum(n)&&n>=FAR_STAGE_EXIT_FAST_MS?n:TQ_NO_BOSS_EXIT_MS;};
  // The 30s no-boss window exists to absorb a slow SERVER SPAWN: a wave that is
  // still coming must not be mistaken for a frozen instance. That reasoning does
  // not apply once every wave of the stage is already done (curWare >= needed),
  // because no further wave will ever spawn. Charging the spawn window there was
  // the last big idle block on a completed stage: measured 59 of 90 one-second
  // samples with `alive=0`, curWare 3/3 and castAttempts flat, i.e. a minute of
  // pure standing per stage. Keep a short dwell so a transient zero-monster read
  // or a death animation still cannot trigger an exit.
  const TQ_STAGE_COMPLETE_EXIT_MS=5000;
  const tqStageCompleteExitMs=()=>{const n=numOf(W.KVPV_TQ_STAGE_COMPLETE_EXIT_MS);
    return isFiniteNum(n)&&n>=1500?n:TQ_STAGE_COMPLETE_EXIT_MS;};
  if(W.KVPV_FAR_FROZEN_EXIT_MS===60000)W.KVPV_FAR_FROZEN_EXIT_MS=FAR_FROZEN_EXIT_MS; // migrate old 60s default pinned in-tab
  W.KVPV_FAR_FROZEN_EXIT_MS ??= FAR_FROZEN_EXIT_MS;
  const farFrozenExitMs=()=>{const n=numOf(W.KVPV_FAR_FROZEN_EXIT_MS);
    return isFiniteNum(n)&&n>=FAR_NO_CAST_WATCHDOG_MS?n:FAR_FROZEN_EXIT_MS;};
  let lastFarCastCount=0,lastFarCastAt=-Infinity,lastFarWatchdogAt=-Infinity,farWatchdogRecoveries=0,lastFarWatchdogReason='';
  let lastTqBlindAt=0,tqBlindKey='',tqBlindAccumMs=0,tqBlindMarkAt=0;
  let farEntryRecoveries=0,farExitSentKey='',farExitSentAt=-Infinity,farExitCount=0,lastFarExitReason='';  // A Thiên Quan instance can sit at the last wave with an empty scene. The
  // native client still reports isInMission, so challenge() is refused by its
  // own checkEnterScene gate and every tự vượt press dies client-side. Leave
  // that instance once, then let the normal entry path re-enter it.
  // The window is deliberately long: a normal server spawn can take tens of
  // seconds, and only a real freeze must pay for an instance exit.
  const FAR_STAGE_EXIT_COOLDOWN_MS=10000,FAR_STAGE_EXIT_MAX_PER_LEVEL=2,FAR_STAGE_EXIT_MAX_UNVERIFIED_PER_LEVEL=2,FAR_STAGE_EXIT_FAST_MS=12000,FAR_STAGE_EXIT_VERIFY_MS=3000;
  // An exit the client sent, the server answered and the map never changed is
  // not a retry candidate: nothing in the client can leave that instance.
  // Live proof on the main actor: 7 exits, 2 unverified, emptyMs 137 s, curWare
  // 3/3, zero monsters, and rqEtScene(0,1), ToCh, TdKN and model.auto all
  // refused. Count the ignores per stage key, stop sending, and hand the tab to
  // the bounded scene recovery instead of churning every slow window forever.
  const FAR_STAGE_EXIT_MAX_IGNORED=3;
  // The per-level budget above used to be permanent, and that deadlocked the
  // account: the level only changes when the stage advances, so "2 exits at
  // this level" became "never leave again" while the instance stayed empty.
  // Live proof on both accounts: lastExitReason `level_cap`, stageExit
  // {exits:2, cap:2, unverified:0, emptyMs 149 s / 174 s}, curWare 3 of 3,
  // zero monsters, no cast for 148 s / 176 s. Keep the anti-thrash budget but
  // release one slot after this window, so a real freeze still has an escape.
  // Read-only override, never written back to window: pinning the default with
  // ??= made the knob survive a rebuild, so a changed default silently kept the
  // old value (live: slowMs stayed 600000 after the source said 300000).
  // Same value as the post-exit cooldown, which stays the real rate limit: the
  // budget only decides whether an exit is allowed at all, not how often.
  const FAR_STAGE_EXIT_SLOW_MS=FAR_STAGE_EXIT_COOLDOWN_MS;
  // Same short window for the post-exit cooldown and the cap-release budget.
  // Read-only override so tuning never needs a bundle rebuild.
  const farStageExitCooldownMs=()=>{const n=numOf(W.KVPV_FAR_STAGE_EXIT_COOLDOWN_MS);
    return isFiniteNum(n)&&n>=1000?n:FAR_STAGE_EXIT_COOLDOWN_MS;};
  const farStageExitSlowMs=()=>{const n=numOf(W.KVPV_FAR_STAGE_EXIT_SLOW_MS);
    return isFiniteNum(n)&&n>=FAR_STAGE_EXIT_FAST_MS?n:FAR_STAGE_EXIT_SLOW_MS;};
  let lastFarStageExitAt=-Infinity,farStageExitLv='',farStageExitLvExits=0,farStageUnverifiedExits=0,stageLevelUpAt=0,stageLevelUpMap='',lastFrozenCheckAt=0,lastStagePopulatedAt=0,stageExitCheckAt=0,stageExitMap='';
  // Clock for "this stage has been observed complete AND empty". lastStagePopulatedAt
  // answers a different question (when a monster was last seen) and can be stale by
  // a whole wave, so using it to gate a short exit dwell could fire during the spawn
  // gap of the final wave. This stamp starts the moment both facts hold together.
  let tqEmptyCompleteSince=0;
  // When the budget ran out, not when it was first used: the release window is
  // measured from the last exit that filled the budget.
  let farStageCapAt=0,farStageUnverifiedCapAt=0;
  // Consecutive verified-ignored exits at one stage key, and the key that was
  // declared unrecoverable. Both reset the moment the stage key moves.
  let farStageIgnoredKey='',farStageIgnored=0,farStageStalledKey='',farStageStalledAt=0;
  // One identity for a frozen instance, shared by blind clock, exit sends,
  // ignored counts and recovery. All earlier versions used different keys
  // (map/lv/wave, lv only, scope floor), so evidence from one gate could not
  // unblock another and every hot reload restarted the ladder at zero.
/* ---- [4] Bằng chứng Thiên Quan (lưu / đọc localStorage) ---- */
  const tqStageKey=(scope,model,ware)=>strRaw(scope?.kind??'')+'/'+strRaw(scope?.current??'')+
    '/'+strRaw(model?.curLv??'')+'/'+strRaw(ware);
  // Persist the "exit swallowed / stage recovered" evidence per actor. Bundle
  // injection resets every module-local `let`; a reload resets window state.
  // sessionStorage survives both inside the same browser tab/profile.
  const TQ_EXIT_EVIDENCE_KEY='kvpv.tq.exit.evidence';
  const tqEvidenceStoreKey=()=>TQ_EXIT_EVIDENCE_KEY+':'+(ownActorId()||initialActor||'actor');
  function saveTqEvidence(){try{
    storeSet(tqEvidenceStoreKey(),jsonStr({ignoredKey:farStageIgnoredKey,
      ignored:farStageIgnored,stalledKey:farStageStalledKey,stalledAt:farStageStalledAt}));
  }catch(_){ }}
  function loadTqEvidence(){try{
    const e=jsonParse(storeGet(tqEvidenceStoreKey())||'{}');
    if(!e||!isObj(e))return;
    farStageIgnoredKey=strRaw(e.ignoredKey??'');farStageIgnored=numOf(e.ignored)||0;
    farStageStalledKey=strRaw(e.stalledKey??'');farStageStalledAt=numOf(e.stalledAt)||0;
  }catch(_){ }}
  loadTqEvidence();
  // The main actor can cast through Skill Package, transform mode or another sender.
  // Skill Package.castAttempts is counted on the owned actor's combat component only;
  // companion/pet/thần thú/ngự thú casts use their own components and cannot
  // advance it. The 1039 observer is reinitialised periodically, so its
  // counter is deliberately not used here.
  let farThCastCount=0,farCastAttempts=0;
  // Legacy status keys stay on the public status object, but they now map
  // straight to the main-actor counters below; no mirrored locals to drift.
  let lastFarRecoveryKey='',lastFarRecoveryAt=0,lastFarRecoveryBlocked=false;
  // Skill Package.stop() calls back into KVPV_MODE.stop() to release the guarded
  // combat hook. Without this latch the two stop() paths recurse forever.
  let modeStopping=false;

  const inFarMap=__captureESMFunction((__esmLocal1=(()=>(__getKVPV2()??__getKVPV10())?.inside?.()!==false)),"inFarMap");
  const tqDistance=__captureESMFunction((__esmLocal3=((kind)=>farGoal(kind,farStandoffOff()?240:310))),"tqDistance");

  let entryMoveHook=null,farRingRecoveryPasses=0;
  // Bounded confirmation window for healing a spurious universal halt. Two
  // consecutive polls must both see the frozen owner id before the latch is
  // released, so a real account change can never be un-halted.
  let haltSpuriousSince=0,haltHealTimer=null;
  const HALT_HEAL_MS=1500;

/* ---- [5] Khóa di chuyển vào cảnh (guardEntryMove) ---- */
  function releaseEntryMove(){const h=entryMoveHook;
    if(h&&!hookChain()?.remove?.(h.m,'moveTo','KVPV_MODES')&&h.m.moveTo===h.fn){
      if(h.own)defineProp(h.m,'moveTo',h.own);else deleteProp(h.m,'moveTo');}
    entryMoveHook=null;}
__esmLocal4=releaseEntryMove;

  function guardEntryMove(){

    const me=W._C?._Ba?.instance?.getRole?.(numOf(initialActor)),m=me?.getComponent?.(W._d?._Yct?._zet);

    if(!m||!isFn(m.moveTo)||entryMoveHook?.m===m)return;

    releaseEntryMove();const own=descOf(m,'moveTo'),native=m.moveTo;

    if(own&&!own.configurable)return;

    const fn=__captureESMFunction((__esmLocal6=(function(next,x,y,...args){
      // Every guard below needs an armed scoped mode inside a far map, a valid
      // actor and a live HP bar; anything else is a plain native pass-through.
      // Probing HitRun/centre-tap/expedition before those gates taxed every
      // native moveTo in ordinary maps.
      const farScope=__getKVPV2(),scope=farScope?.status?.();
      if(!scopedMode||!valid()||!inFarScope(scope))return next(x,y,...args);
      const combat=me?.getComponent?.(W._d?._Yct?._Het);
      const target=combat?.target,hp=me?.property?.get?.('hp');
      if(!isArr(hp)||numOf(hp[1])<=0||numOf(hp[0])<=0)return next(x,y,...args);
      const kind=farKindOf(scope);
      const a=me?.property?.get?.('position');
      // A bounded centre probe (post-boss or undetected-boss) is a deliberate
      // waypoint, not a native chase. It must pass even when the native client
      // has not selected a boss yet, so no target position is required here.
      if(a&&isFiniteNum(x)&&isFiniteNum(y)){
        const centreTap=W.KVPV_MOVE_ATTACK?.centerTap?.();
        if(centreTap&&hypotNum(x-centreTap.x,y-centreTap.y)<=0.001){
          log('TQ-STAND','centre tap waypoint');return next(x,y,...args);
        }
      }
      const expeditionBoss=kind==='EXPEDITION'&&farScope?.expeditionFinalBoss?.(target)===true;
      // Chỉ 3 map far-ring giữ khoảng cách; wave mob cũng không được kéo ra khỏi vòng.
      const farStandStill=isFarRingKind(kind)&&moveStandStill();
      let tianQuanRing=false;
      if(kind==='THIEN'+'_QUAN'&&__getKVPV7()?.basicRangeProbeGoal?.()==null){
        // tqNoHeal() re-reads far-scope status; kind is already known here.
        if(__getKVPV9()?.enabled===true)tianQuanRing=true;
        else{const hr=hitrunStatus();tianQuanRing=!hr?.running||hr.phase==='FIGHT';}
      }
      if(!farStandStill&&!tianQuanRing&&!expeditionBoss)return next(x,y,...args);
      // stageHold was farStandStill && inside; inside is already proven above.
      const eligibleTarget=farStandStill||(!expeditionBoss&&farScope?.eligible?.(target));
      const ringRec=farStandStill&&ringRecovery();
      if(farStandStill&&!ringRec&&eligibleTarget){
        log('TQ-STAND','blocked native movement');return;
      }
      const b=target?.property?.get?.('position');
      // Ring recovery can stay armed while the boss keeps closing, so the
      // blanket standstill block above is not enough. Once the actor is at
      // 310, every inward waypoint is a chase and must be dropped. Off goal,
      // only the single radial correction back to exact 310 may move inward;
      // a too-close actor may only correct outward.
      if(farStandStill&&a&&b&&eligibleTarget&&isFiniteNum(x)&&isFiniteNum(y)){
        const goal=farGoal(kind,310);
        const dNow=hypotNum(a.x-b.x,a.y-b.y),dWay=hypotNum(x-b.x,y-b.y);
        const onBand=absNum(dNow-goal)<=0.5;
        // Skill Package radial recovery targets 310 on all three far rings.
        // A recovery waypoint already at exact 310 must pass untouched.
        if(ringRec&&isFiniteNum(goal)&&absNum(dWay-goal)<=0.001){
          farRingRecoveryPasses++;log('TQ-STAND','radial recovery waypoint');
          return next(x,y,...args);
        }
        if(isFiniteNum(goal)&&isFiniteNum(dNow)&&isFiniteNum(dWay)&&
           dWay<dNow-0.5&&(onBand||absNum(dWay-goal)>0.5)){
          log('TQ-STAND','blocked inward waypoint');return;
        }
      }
      if((tianQuanRing||expeditionBoss)&&a&&b&&isFiniteNum(x)&&isFiniteNum(y)){
        const entryGoal=expeditionBoss?numOf(farScope?.expeditionCastDistance?.(target)):tqDistance(kind);
        const closeLimit=expeditionBoss?entryGoal-2:entryGoal-0.5;
        if((expeditionBoss||eligibleTarget)&&isFiniteNum(entryGoal)&&entryGoal>0&&
           hypotNum(x-b.x,y-b.y)<closeLimit){
          const d=hypotNum(a.x-b.x,a.y-b.y);
          if(d>0){
            // At the established 310 ring, an attempted basic melee approach
            // must not start a path. Keep the already-working position.
            if(absNum(d-entryGoal)<=0.5){log('ENTRY-310','blocked native close-range approach');return;}
            x=b.x+(a.x-b.x)/d*entryGoal;
            y=b.y+(a.y-b.y)/d*entryGoal;
            log('ENTRY-310','redirect native inward path');
          }
        }
      }
      return next(x,y,...args);
    })),"fn");

    const chain=hookChain();
    const token=chain?.install?.(m,'moveTo','KVPV_MODES',
      (next,self,args)=>fn(next,...args));
    if(token){entryMoveHook={m,own,fn:m.moveTo,native};return;}
    defineProp(fn,'__KVPV_HOOK_OWNER',{value:'KVPV_MODES'});
    const legacy=function(x,y,...args){const self=this;return fn((...a)=>applyFn(native,self,a),x,y,...args);};
    defineProp(m,'moveTo',{configurable:true,writable:true,enumerable:own?.enumerable??false,value:legacy});entryMoveHook={m,own,fn:legacy,native};

  }
__esmLocal5=guardEntryMove;

  

/* ---- [6] Đồng bộ chế độ: Tháp / Thiên Quan / map ---- */
  function syncTowerBoss(scopeSnap){

    const scope=scopeSnap??__getKVPV2()?.status?.();
    if(!isTowerKind(scope?.kind))return;
    if(scopeLockTq())return;

    if(!valid()||actorDead())return;

    const me=W._C?._Ba?.instance?.getRole?.(numOf(initialActor));

    const combat=me?.getComponent?.(W._d?._Yct?._Het);let target=combat?.target;

    if(scope.kind==='TRU_TIEN'&&!__callKVPV0(target)){

      

      

      const currentHitrun=hitrunStatus(),now=nowMs();

      if(currentHitrun?.running&&currentHitrun.phase!=='FIGHT'||now<userUiUntil()||gathering())return;

      towerAttempt=null;S.reason='Tru Tiên: chờ mục tiêu quái';

      const user=combatIns();

      if(isFn(user?.selectTar)&&now-lastTruAcquire>=1000){

        lastTruAcquire=now;user.selectTar(1,-1);target=combat?.target;log('TRU-TARGET-SEARCH','native monsters only');

      }

    }

    // A new floor/wave is a new target generation. Force one native re-select
    // before trusting the loose Linh Lung / Phù Văn eligibility gate.
    // A Linh Lung wave can spawn a new boss without changing the floor. The
    // loose tower/rune eligibility gate still accepts the old type-1 monster,
    // so the key must include the native boss identity as Thiên Quan does.
    const targetId=strRaw(target?.property?.get?.('id')??target?.id??'');
    const generationKey=scope.kind+'/'+strRaw(scope.current??'')+'/'+strRaw(scope.floor??'')+
      '/'+strRaw(target?.property?.get?.('occ')??'')+'/'+targetId;
    if(reacquireFarTarget(scope,target,'floor_changed',{force:true,forceKey:generationKey}))return;
    if(reacquireFarTarget(scope,target,'tower'))return;
    if(!__callKVPV1(target))return;
    const playerPosition=me?.property?.get?.('position'),targetPosition=target?.property?.get?.('position');
    // numOf(null)===''==0 would pass as a fake (0,y) position.
    let positionsOk=!!playerPosition&&!!targetPosition;
    if(positionsOk)for(const value of [playerPosition.x,playerPosition.y,targetPosition.x,targetPosition.y])
      if(value===null||value===''||!isFiniteNum(numOf(value))){positionsOk=false;break;}
    if(!positionsOk){
      towerAttempt=null;S.reason='HitRun: chờ tọa độ nhân vật và Boss';return;
    }

    // HITRUN1 ctx().boss = combat.target and start() rejects a player target.
    // In PvP maps (e.g. Tu La weak-player targeting) the native target may now
    // be a player (type 3/4/8). Never hand that to the boss-only HitRun engine.
    const targetType=numOf(target.property?.get?.('type'));
    if(targetType!==1){S.reason='HitRun: native target is not a boss/monster';return;}

    const id=targetId;if(!id)return;

    const key=scope.current+'/'+scope.floor+'/'+id;
    // A native boss/HitRun controller may stop while the same monster stays
    // selected. Previous code treated this as completed forever and froze PvE.
    // Re-arm only after a bounded delay, never every map-watcher tick.
    const hr=hitrunStatus(),now=nowMs();
    const towerFighting=hr?.running===true&&
      (hr?.phase===undefined||hr.phase==='FIGHT');
    if(towerAttempt===key&&towerFighting)return;
    if(towerAttempt===key&&now-lastTowerRetryAt<750)return;

    towerAttempt=key;lastTowerRetryAt=now;S.lastError='';

    try{

      if(hr?.running)__callKVPV2('Chuyển Boss phó bản: '+id);
      const pkg=__getKVPV7();

      __callKVPV3();pkg.sync?.();log('TOWER-HITRUN',key);
      rearmFarRing('tower/'+key,'tower_handoff');
      rearmFarSkillPackage(scope);

    }catch(e){S.lastError=errStr(e);log('TOWER-HANDOFF-BLOCKED',S.lastError);}

  }
__esmLocal7=syncTowerBoss;

  

  

  function syncTianQuanBoss(scopeSnap){

    const scope=scopeSnap??__getKVPV2()?.status?.();
    if(scope?.kind!=='THIEN'+'_QUAN'||scope.inside!==true)return;

    if(!valid()||actorDead())return;

    const me=W._C?._Ba?.instance?.getRole?.(numOf(initialActor));

    const target=me?.getComponent?.(W._d?._Yct?._Het)?.target;

    // Same target-generation rule for Thiên Quan: a new wave/curLv must not
    // inherit the previous wave's native selection.
    const curLv=strRaw(tqCurLv()??''),targetId=strRaw(target?.property?.get?.('id')??target?.id??'');
    // Wave generation only: the target id/occ changing inside one wave is a
    // transient native selection flicker (boss -> wave mob -> boss), not a new
    // wave. Including it here force-stopped HitRun and re-selected on every
    // flicker, which is what kept losing the boss target.
    const generationKey=scope.kind+'/'+strRaw(scope.current??'')+'/'+curLv+
      '/'+strRaw(tqCurWare()??'');
    if(reacquireFarTarget(scope,target,'wave_changed',{force:true,forceKey:generationKey}))return;
    if(reacquireFarTarget(scope,target,'tian_quan'))return;
    if(!__callKVPV4(target))return;

    const id=targetId,occ=numOf(target.property?.get?.('occ'));

    const key=scope.current+'/'+curLv+'/'+occ+'/'+id;
    if(!id)return;

    const hr=hitrunStatus(),now=nowMs();
    const tqFighting=hr?.running===true&&hr.phase==='FIGHT';
    // A boss can stop HitRun during a wave (event yield, retreat or floor
    // transition) without changing id/occ. The old same-key return left the
    // actor parked at the far ring forever; re-arm after a bounded cooldown.
    if(lastTianQuanKey===key&&tqFighting)return;
    if(lastTianQuanKey===key&&now-lastTqRetryAt<750)return;

    // tqNoHeal() re-reads far-scope status on every call; one verdict per handoff.
    const noHeal=tqNoHeal();
    if(!noHeal&&lastTianQuanKey===null&&hr?.running&&strRaw(hr.bossId)===id){lastTianQuanKey=key;return;}

    lastTianQuanKey=key;lastTqRetryAt=now;

    try{

      const range281=__getKVPV6(),pkg=__getKVPV7();
      range281.setTrialRange(tqDistance('THIEN'+'_QUAN')+farCastBand());range281.enable(true);

      pkg.start('SCAN');S.mode=MODE.BOSS_SKILL_SCAN;scopedMode=MODE.BOSS_SKILL_SCAN;

      if(W.KVPV?.combat?.config)W.KVPV.combat.config.autoArm=!noHeal;

      if(noHeal)stopTqHealing('TQ 310 distance only');
      else __callKVPV5();

      if(!noHeal&&__callKVPV6(false)?.running!==true)__callKVPV7();

      pkg.sync?.();S.lastError='';S.switches++;S.lastChangedAt=new Date().toISOString();log('TQ-BOSS-HANDOFF',key);
      rearmFarRing('tq/'+key,'tq_handoff');
      rearmFarSkillPackage(scope);

    }catch(e){S.lastError=errStr(e);log('TQ-HANDOFF-BLOCKED',S.lastError);}

  }
__esmLocal8=syncTianQuanBoss;

  

  function syncMap(){

    // A relogin while the mode is already OFF must adopt the new owned actor
    // too; otherwise 11/72 keep seeing actorValid:false and never re-arm.
    if(S.mode===MODE.OFF)refreshActor('syncMap');
    if(!scopedMode)return;

    if(!valid()){
      // Transient empty live actor (scene switch/relogin) pauses in place
      // keeping scopedMode+mapTimer; stop() here killed both and relied on
      // 11/72 re-arm. A different actor or a halt still stops for real.
      if(actorNow()===''&&!halted()){S.reason='waiting_actor';return;}
      stop('Actor/session changed');return;
    }

    guardEntryMove();

    const scope=__getKVPV2()?.status?.();
    if(scope?.inside===true&&scope?.kind!=='THIEN_QUAN'&&scopeLockTq()){
      const z=inspect();
      if(S.mode!==MODE.OFF||z.long?.running||z.boss?.running||z.auto?.enabled){
        stopOwners('Scope lock: chỉ Thiên Quan');S.mode=MODE.OFF;towerAttempt=null;
      }
      releaseEntryMove();resetFarWatchdog('scope_lock');
      S.reason='Scope lock: chỉ Thiên Quan';S.lastError=S.reason;
      lastScopeKey=scope.kind+'/'+scope.current+'/'+(scope.floor??'');
      return;
    }
    // Skill Package SCAN is the active skill sender. Its restored mixed profile is
    // configured at activation, not overwritten on every map poll.
    // In particular, forcing basic 8005 alone at distance 310 can leave the
    // character stationary without any ranged skill available to cast.
    // A PvP observer waits for player targets; dungeon auto must own monsters.
    // Keep an explicitly armed Tru Tien PvP module independent from PvE owners.
    if(scope?.inside===true&&scope.kind==='TRU_TIEN'){
      // Release only dungeon owners; the dedicated PvP mode owns player combat.
      const z=inspect();
      if(S.mode!==MODE.OFF||z.long?.running||z.boss?.running||z.auto?.enabled){
        stopOwners('Tru Tien: restore native combat');
        S.mode=MODE.OFF;towerAttempt=null;
      }
      releaseEntryMove();
      S.reason='Tru Tien: native combat only';
      lastScopeKey=scope.kind+'/'+scope.current+'/'+(scope.floor??'');
      return;
    }

    if(startsStr(lastScopeKey,'TRU_TIEN/')&&scope?.kind!=='TRU_TIEN')
      __getKVPV7()?.setClientPace?.(1); // restore original default for other modes
    if(scope){const key=scope.kind+'/'+scope.current+'/'+(scope.floor??'');

      if(lastScopeKey!==null&&lastScopeKey!==key){stopOwners('Đổi phạm vi/map/tầng');S.mode=MODE.OFF;towerAttempt=null;lastTianQuanKey=null;lastTqRetryAt=-Infinity;resetFarWatchdog('scope_changed');}

      lastScopeKey=key;}

    if(!inFarMap()){

      __getKVPV1()?.sync?.();

    }

    

    const me=W._C?._Ba?.instance?.getRole?.(numOf(initialActor));

    const hp=me?.property?.get?.('hp');

    const dead=actorDead()||(isArr(hp)&&hp[0]!==null&&hp[0]!==''&&numOf(hp[0])<=0);

    if(dead){

      const z=inspect();if(S.mode!==MODE.OFF||z.auto?.enabled||z.boss?.running||z.long?.running)stopOwners('Chết: chờ hồi sinh, giữ chế độ tự động');

    }

    

    if(S.mode!==MODE.OFF&&nowMs()-lastMaintenanceAt>=2000){
      // Stamp first: this was never assigned, so the 2s maintenance ran on
      // every 250ms syncMap tick (full inspect + possible start() spam).
      lastMaintenanceAt=nowMs();
      const z=inspect();
      if(z.long?.running!==true||(z.auto?.enabled===false&&z.auto?.lastMode==='session-unavailable'&&!z.boss?.running)){

        log('AUTO-RESUME','Khôi phục bộ đánh trong map sau khi gián đoạn');try{start(scopedMode);}catch(e){S.lastError=errStr(e);S.reason=S.lastError;}return;

      }

      if(z.auto?.enabled===true&&z.auto?.timerActive===false)__getKVPV4()?.repairPolling?.();

      __getKVPV7()?.repairPolling?.();

    }

    

    if(S.mode===MODE.BOSS_SKILL){

      const evidence=skillPkgStatus();

      if(evidence?.running&&((evidence.confirmedSkillCount??lenOf(evidence.confirmedSkills??evidence.confirmedOver300??[]))===0)){

        log('RESCAN','Boss hiện tại chưa có chiêu xác nhận');try{start(MODE.BOSS_SKILL_SCAN);}catch(e){S.lastError=errStr(e);S.reason=S.lastError;}return;

      }

    }

    if(S.mode===MODE.OFF&&!actorDead()){try{start(scopedMode);}catch(e){S.lastError=errStr(e);S.reason=S.lastError;}}

    // Far-ring liveness must not depend on KVPV_MODE still being non-OFF.
    // Another force-enabled sender can stop the shared mode; the watchdog
    // then has to keep repairing the physical ring from the scope alone.
    // One scope snapshot for the whole tick; the three syncs used to each
    // re-read far-scope status() (plus their own probes) every 250 ms.
    syncTowerBoss(scope);syncTianQuanBoss(scope);observeFarCastWatchdog(scope);

  }
__esmLocal9=syncMap;

  

/* ---- [7] Theo dõi map + reacquire target ---- */
  function watchMap(mode){scopedMode=mode;

    if(mapTimer==null)mapTimer=setTimer(syncMap,250);

  }
__esmLocal10=watchMap;

  const actorNow=__captureESMFunction((__esmLocal11=(()=>liveActorId())),"actorNow");

  const valid=__captureESMFunction((__esmLocal12=(()=>!!initialActor && actorNow()===initialActor && !halted())),"valid");

  let logIsoMs=-1,logIso='';
  const log=__captureESMFunction((__esmLocal13=((event,detail='')=>{
    const ms=nowMs();
    if(ms!==logIsoMs){logIsoMs=ms;logIso=new Date(ms).toISOString();}
    pushTo(S.history,{at:logIso,event,detail});
    if(lenOf(S.history)>40)shiftList(S.history);})),"log");

  // Native-only target recovery. selectTar(1,-1) is the same monsters-only call
  // already used for Tru Tien and the generic combat engine; it does not touch
  // RPC, cooldown, range or server state. The scope eligibility gate is the
  // authority: a stale live monster from the previous wave is not a valid Boss
  // target and must not freeze the ring forever.
  function reacquireFarTarget(scope,target,reason,options){
    const kindStr=farKindOf(scope);
    if(!scope||!isFarRingKind(kindStr)||(scope.inside!==true&&!scope.physical))return false;
    const force=options?.force===true,forcedKey=strRaw(options?.forceKey??'');
    // A floor/wave change is a new target generation. Linh Lung / Phù Văn only
    // have a loose type-1 gate, so a leftover live monster would otherwise stay
    // "eligible" and freeze the ring. Force one native re-select per key.
    if(force&&forcedKey!==''&&forcedKey===lastFarForcedKey)return false;
    // Keep the current target only when this scope still accepts it. On Thiên
    // Quan the gate checks the config occ for the active wave, so a leftover
    // live monster from the prior wave correctly falls through to native re-selection.
    if(!force&&__callKVPV1(target))return false;
    const now=nowMs();
    // TQ target re-selection is throttled to ~1.2s: 250ms thrash re-picked a
    // mob/boss several times a second during a wave and dropped the boss cast.
    if(now-lastFarTargetSearchAt<(kindStr==='THIEN'+'_QUAN'?1200:250))return false;
    if(actorDead()||now<userUiUntil())return false;
    const user=combatIns();
    if(!isFn(user?.selectTar))return false;
    lastFarTargetSearchAt=now;farTargetSearches++;
    if(force&&forcedKey!=='')lastFarForcedKey=forcedKey;
    // HITRUN treats a target id change as "Target changed" and safety-stops
    // with a console error before the new wave can be handed off. Release the
    // old boss first; the next handoff/watchdog pass starts HitRun on the new
    // native target without an error or a stale bossId latch.
    if(force){
      try{
        const hr=hitrunStatus();
        if(hr?.running)__callKVPV2('Far-ring target generation change');
      }catch(error){S.lastError=errStr(error);}
    }
    try{user.selectTar(1,-1);log('FAR-TARGET-SEARCH',kindStr+'/'+strRaw(reason||'no_eligible_target'));}
    catch(error){S.lastError=errStr(error);log('FAR-TARGET-ERROR',S.lastError);}
    S.reason='Far ring: đang chọn lại Boss';
    return true;
  }

  function resetFarWatchdog(reason=''){
    lastFarCastCount=0;lastFarCastAt=-Infinity;lastFarWatchdogAt=-Infinity;lastFarForcedKey='';
    lastFarWatchdogReason='';lastFarRecoveryKey='';lastFarRecoveryAt=0;lastFarRecoveryBlocked=false;
    farEntryRecoveries=0;farExitSentKey='';farExitSentAt=-Infinity;lastTqBlindAt=0;tqBlindKey='';tqBlindAccumMs=0;tqBlindMarkAt=0;
    S._cachedBossProof=false;S._cachedBossProofKey='';S._bossProofAt=0;
    farSelectKey='';farSelectCount=0;
    lastStagePopulatedAt=0;stageLevelUpAt=0;stageExitCheckAt=0;stageExitMap='';tqEmptyCompleteSince=0;
    if(reason)log('FAR-WATCHDOG-RESET',strRaw(reason));
  }

  // One bounded ring re-arm per scope/floor/wave handoff. Entry already
  // reacquires the native target and HitRun; this also clears any sticky
  // positioning state inside Skill Package before the first no-cast watchdog window.
  function rearmFarRing(key,reason){
    const lockedScope=__getKVPV2()?.status?.();
    if(lockedScope?.inside===true&&lockedScope.kind!=='THIEN_QUAN'&&scopeLockTq())return false;
    const now=nowMs();
    // A blocked handoff (e.g. the new wave's boss was not selectable yet)
    // must retry quickly; a successful recovery still keeps the 3s guard.
    const wait=lastFarRecoveryBlocked?600:750;
    if(key===lastFarRecoveryKey&&now-lastFarRecoveryAt<wait)return false;
    lastFarRecoveryKey=key;lastFarRecoveryAt=now;
    try{
      const result=__getKVPV7()?.recoverFarRing?.(reason);
      const active=result===true||result?.active===true;
      lastFarRecoveryBlocked=!active;
      return active;
    }catch(_){lastFarRecoveryBlocked=true;return false;}
  }

  // One canonical package re-assert for every far-ring handoff and no-cast
  // recovery. Linh Lung can freeze with a valid boss and a non-obvious Skill Package
  // reason; re-applying the package keeps the basic/Tuyet Hoc cycle continuous
  // instead of depending on the exact stall reason seen by the watchdog.
  function rearmFarSkillPackage(scope,actions){
    const kind=farKindOf(scope);
    if(!scope||!isFarRingKind(kind))return false;
    const goal=farGoal(kind,310);
    try{
      const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(kind,goal);
      if(applied?.applied===false)throwErr('skill package: '+applied.reason);
      if(isArr(actions))pushTo(actions,'skill_package_rearm');
      return true;
    }catch(error){S.lastError=errStr(error);if(isArr(actions))pushTo(actions,'skill_profile_error');return false;}
  }

  // One bounded scene recovery per frozen stage identity. The exit ladder can
  // be spent (2 exits/level) or swallowed (rqEtScene answered, map unchanged)
  // while the level cap and the 3-ignore threshold still hold; the clone then
  // sits in a completed empty stage with no boss and no cast. The relogin path
  // is already throttled for 10 minutes inside KVPV_SCENE_ENTRY_GUARD.
/* ---- [8] Cứu ải đóng băng (frozenStageExit) ---- */
  function recoverFrozenStage(stageKey,reason,now){
    if(farStageStalledKey===stageKey)return false;
    farStageStalledKey=stageKey;farStageStalledAt=now;farStageIgnored=0;saveTqEvidence();
    let recovery=null;
    // User-approved option A: when the TQ instance is verified type-35 but
    // its boss no longer matches, ordinary recovery is throttled for 10 min
    // and the actor can sit in an empty stage. Ask 02-scene for its separate
    // 2-minute bossless budget instead; C (plain throttle) remains untouched.
    const tqNow=W.KVPV_TQ_SCOPE?.status?.();
    const bossless=tqNow?.inside===true&&numOf(tqNow?.type)===35&&
      tqNow?.stageBossMatches===false;
    try{recovery=sceneEntryGuard()?.recover?.(reason,bossless?{bossless:true}:undefined);}
    catch(error){S.lastError=errStr(error);}
    const detail=strRaw(recovery?.reason??'no_recover_api');
    // A recent relogin must not turn this stage into a permanent give-up.
    // Any refused attempt (throttled, hidden, UI, dead, no API) must release
    // the one-shot key too: otherwise the tab is backgrounded for one tick and
    // line 877 below blocks every later exit/recovery for this stage key.
    if(recovery?.ok!==true){farStageStalledKey='';farStageStalledAt=0;}
    saveTqEvidence();
    lastFarExitReason='recover:'+reason+':'+detail;
    log('FAR-STAGE-EXIT','recover '+stageKey+':'+reason+':'+detail);
    return recovery?.ok===true;
  }

  // Thiên Quan only: the instance is still flagged isInMission, the wave
  // counter already reached the last wave, the scene holds no monster at all.
  // Native challenge(2011) is refused by the client itself, so tự vượt can
  // never advance and there is no boss to walk to.
  // Two triggers:
  //  - fast: curLv just changed (the previous stage is done) and the new
  //    instance stayed empty for FAR_STAGE_EXIT_FAST_MS. That state has no
  //    legitimate fight in it, so waiting the full idle window only wastes time.
  //  - slow: unchanged level and the scene has held no monster for
  //    farFrozenExitMs(). The clock is the last time a monster existed, not the
  //    last cast: a stale caster keeps bumping castAttempts with no target and
  //    used to reset the no-cast window forever.
  function frozenStageExit(scope,now,obs={}){
    // Runs from the 250 ms map watcher; one evaluation per second is enough
    // and keeps the stage config lookup out of the tight path.
    if(now-lastFrozenCheckAt<1000)return false;
    lastFrozenCheckAt=now;
    if(scope?.inside!==true||strRaw(scope?.kind??'')!=='THIEN'+'_QUAN')return false;
    // Past this gate the scope is always Thiên Quan; cache the identity parts
    // and window knobs instead of re-reading them at every branch below.
    const curMap=strRaw(scope.current??''),noBossMs=tqNoBossExitMs();
    const model=tqModelIns(),stage=stageIns();
    const monsters=stage?.monsters;
    let alive=0;
    if(isArr(monsters))alive=lenOf(monsters);
    else if(monsters){for(const k in monsters){alive=1;break;}}
    const needed=tqNeededWare(model?.curLv);
    const ware=numOf(model?.curWare);
    const stageComplete=alive===0&&isFiniteNum(needed)&&needed>0&&isFiniteNum(ware)&&ware>=needed;
    // Start the complete-and-empty clock only when both hold at the same read,
    // and drop it as soon as either does not. A finished stage can never spawn
    // again, so the short dwell is enough; a wave that has not spawned yet is
    // not complete and never reaches this branch.
    if(stageComplete){if(!tqEmptyCompleteSince)tqEmptyCompleteSince=now;}
    else tqEmptyCompleteSince=0;
    // Three distinct stuck states can leave a TQ instance parked. The old
    // helper only covered stageComplete. A boss that never becomes selectable
    // is "blind"; a live boss with no owned-actor cast after repeated watchdog
    // passes is "noCastStuck". Both use the same exit/verify/recovery ladder.
    // Tiền ích cũ: far ring chờ 60s. Với TQ, stageComplete (đã đủ wave và
    // không còn quái) hay target chết lặp 2 lượt watchdog là chắc kẹt; chờ
    // 60s chỉ làm user đứng yên thêm nửa phút. Dùng chung cửa sổ 30s của
    // no-boss, vẫn có verify/cap/recover như cũ.
    const exitWaitMs=noBossMs;
    // FAR_SCOPE.eligible() chấp nhận một generation mới trong TQ để xử lý
    // boss thăng cấp occ khác cfg. Khi stage không còn quái mà target vẫn
    // "eligible", đó là entity lỗi — không được làm blind Clock bị reset.
    // Cache bossProof to avoid flaky reads from Skill Package status. Key it by
    // map+level+wave: a true proof from the previous wave must not suppress
    // the blind clock in a new wave that has no boss. The 2s grace is only for
    // flaky reads of the SAME wave.
    const lvStr=strRaw(model?.curLv??'');
    const proofKey=curMap+'/'+lvStr+'/'+strRaw(model?.curWare??'');
    if(S._cachedBossProofKey!==proofKey){
      S._cachedBossProofKey=proofKey;S._cachedBossProof=false;S._bossProofAt=0;
    }
    // Fresh proof counts on THIS pass: the cache resets to false (not
    // nullish) each wave, so `cached ?? fresh` never used fresh and the
    // blind clock accrued a spurious first pass with a live boss.
    const freshProof=__getKVPV10()?.status?.()?.stageBossMatches===true;
    const bossProof=S._cachedBossProof===true||freshProof;
    // Update cache only when true (boss confirmed); when false, keep previous true for 2s grace
    if(freshProof){S._cachedBossProof=true;S._bossProofAt=now;}
    else if(now-(S._bossProofAt??0)>2000){S._cachedBossProof=false;}
    // Live 2026-12-23: cast a few skills then self-exited. Blind counted
    // target flicker even with live monsters and recent casts, so the
    // blind clock expired mid-fight. Blind exit is only for no monsters
    // or genuinely stale casting.
    const castRecent=lastFarCastAt>0&&now-lastFarCastAt<noBossMs;
    // A recent real cast proves the fight is progressing: never accrue the
    // blind clock while casting. The old second term ignored castRecent, so a
    // brief target flicker with a live wave still auto-exited after 30s.
    const blind=alive===0&&!castRecent&&(obs.targetOk!==true||!bossProof);
    const castChanged=isFiniteNum(numOf(obs.casts))&&numOf(obs.casts)!==lastFarCastCount;
    // Never exit a live TQ wave on no-cast alone: 08's cast-stall watchdog
    // re-arms the caster; auto-exiting here throws away a stage mid-fight
    // (the 'đánh một lúc ngắn rồi tự thoát ra ngoài' loop).
    const noCastStuck=alive===0&&!castChanged&&lastFarCastAt>0&&farEntryRecoveries>=2&&now-lastFarCastAt>=exitWaitMs;
    const stuck=stageComplete||blind||noCastStuck;
    // Blind accumulation BEFORE the policy/auto gates below: it used to sit
    // after them, so while model.auto=true blocked the exit the clock never
    // ran and blind/no-cast with a live boss deadlocked forever.
    const blindKeyNow=tqStageKey(scope,model,ware);
    if(blindKeyNow!==tqBlindKey){tqBlindKey=blindKeyNow;tqBlindAccumMs=0;tqBlindMarkAt=now;}
    if(blind)tqBlindAccumMs+=minNum(2000,maxNum(0,now-tqBlindMarkAt));
    tqBlindMarkAt=now;
    lastTqBlindAt=blind&&tqBlindAccumMs>0?now-tqBlindAccumMs:0;
    // Track clocks before the policy gates: a tab that was hidden or a tự
    // vượt toggle that was off must not leave a stale stamp that makes the
    // next pass look frozen for hours.
    if(alive>0){
      if(!stuck){
        lastStagePopulatedAt=now;
        // A fresh wave ends the frozen identity: a later freeze on this same
        // level/map deserves its own bounded exit/recovery attempt.
        farStageStalledKey='';farStageStalledAt=0;farStageIgnored=0;farStageIgnoredKey='';saveTqEvidence();
      }
      stageLevelUpAt=0;
      // The verify stamp belongs to the empty scene that triggered the exit.
      // A new wave ends that scene: carrying the stamp into a later, different
      // freeze would charge an old successful exit as unverified and steal a
      // retry slot. Still in the instance here means the exit was swallowed;
      // drop its cooldown so the next genuine freeze can retry immediately.
      if(stageExitCheckAt>0){
        if(stage?.isInMission===true&&curMap===stageExitMap){
          // Match the unverified path: the cooldown AND the key dedupe must
          // both go, otherwise the next genuine freeze is still held back by
          // farExitSentKey for farFrozenExitMs().
          lastFarStageExitAt=-Infinity;
          farExitSentKey='';farExitSentAt=-Infinity;
        }
        stageExitCheckAt=0;stageExitMap='';
      }
      if(!stuck)return false;
    }else if(!(lastStagePopulatedAt>0))lastStagePopulatedAt=now;
    // The exit landed only when the actor actually left the instance map.
    // isInMission alone flips with every wave and can read false while the
    // actor is still parked in the same broken scene (curSceneId 2011).
    if(stageExitCheckAt>0&&stage?.isInMission!==true&&curMap!==stageExitMap){stageExitCheckAt=0;stageExitMap='';}
    if(!tqRequested())return false;
    if(!valid()||actorDead()||now<userUiUntil())return false;
    if(docHidden()||entryManual()||eventHold())return false;
    // Allow exit when stuck AND stageComplete (empty scene, finished waves) even if model.auto===true
    // This breaks the deadlock: 11-auto-tianquan sets m.auto=true, which blocked frozenStageExit
    const stageCompleteAllowExit=stuck&&stageComplete&&alive===0;
    const blindAllowExit=stuck&&((blind&&tqBlindAccumMs>=noBossMs)||noCastStuck);
    // Live 2026-12-23 08:11 VN: frozen TQ with live boss but isInMission
    // false (flips per wave) never exited. Blind/no-cast stuck past its
    // window may exit regardless; stageComplete still needs isInMission.
    if(!stuck||(model?.auto===true&&!stageCompleteAllowExit&&!blindAllowExit)||(stage?.isInMission!==true&&!blindAllowExit))return false;
    // One level must not be exited over and over: after the cap the instance
    // stays, the target search keeps running and the caller sees the reason.
    const lv=lvStr;
    // One identity for "this exact frozen stage", now shared with the blind
    // clock, the swallowed-exit counter and the persisted recovery evidence.
    const stageKey=blindKeyNow; // same identity the blind clock just keyed on
    if(farStageStalledKey!==''&&farStageStalledKey!==stageKey){farStageStalledKey='';farStageStalledAt=0;farStageIgnored=0;farStageIgnoredKey='';saveTqEvidence();}
    else if(farStageIgnoredKey!==''&&farStageIgnoredKey!==stageKey){farStageIgnored=0;farStageIgnoredKey='';saveTqEvidence();}
    if(lv!==farStageExitLv){
      // Only a real level change arms the fast trigger; the first observation
      // of a level must not look like one.
      if(farStageExitLv!==''){stageLevelUpAt=now;stageLevelUpMap=curMap;}
      farStageExitLv=lv;farStageExitLvExits=0;farStageUnverifiedExits=0;farStageCapAt=0;farStageUnverifiedCapAt=0;
    }
    // A level-up that also moved the actor to a new instance is the normal
    // flow; only a level-up stuck on the old map is the freeze signature.
    if(stageLevelUpAt>0&&curMap!==stageLevelUpMap)stageLevelUpAt=0;
    // Verify before the cap: a capped request that never landed must not
    // leave the watcher reporting `verifying` forever. A failed attempt gives
    // its slot back, but unverified retries are bounded separately.
    if(stageExitCheckAt>0){
      if(now-stageExitCheckAt<FAR_STAGE_EXIT_VERIFY_MS)return false;
      stageExitCheckAt=0;
      if(stage?.isInMission!==true&&curMap!==stageExitMap){farStageUnverifiedExits=0;stageExitMap='';return false;}
      lastFarStageExitAt=-Infinity;lastFarExitReason='exit_unverified';
      farStageExitLvExits=maxNum(0,farStageExitLvExits-1);
      farStageUnverifiedExits++;
      if(farStageUnverifiedExits>=FAR_STAGE_EXIT_MAX_UNVERIFIED_PER_LEVEL)farStageUnverifiedCapAt=now;
      farExitSentKey='';farExitSentAt=-Infinity;
      log('FAR-STAGE-EXIT','unverified retry '+farStageUnverifiedExits);
      // The map did not move after a real send: count it against this stage.
      // This is the one signal that separates "the server is slow" from "the
      // client cannot leave", and it is what ends the endless retry.
      if(stageKey===farStageIgnoredKey)farStageIgnored++;
      else{farStageIgnoredKey=stageKey;farStageIgnored=1;}
      saveTqEvidence();
      if(farStageIgnored>=FAR_STAGE_EXIT_MAX_IGNORED){
        lastFarExitReason='exit_ignored';
        log('FAR-STAGE-EXIT','stalled '+stageKey);
        recoverFrozenStage(stageKey,'far_stage_stalled',now);
      }
    }
    // TQ finished all waves but the scene stayed empty after an exit that the
    // server swallowed. Waiting for 2 exits/level + 3 ignored exits kept the
    // clone parked for minutes (live: blindMs 124s, exits 17, level_cap).
    // After one swallowed exit, give the same 30s dwell then use the bounded
    // scene recovery once for this frozen stage identity. A throttled relogin
    // releases the key instead of ending all exits for this level.
    const exitSwallowed=farStageIgnored>0||farStageExitLvExits>=FAR_STAGE_EXIT_MAX_PER_LEVEL||
      lastFarExitReason==='exit_unverified';
    // A swallowed exit budget must not park the actor for the full 180s cap
    // window. The empty-stage case was already handled; the other live shape
    // is a blind TQ wave with a foreign monster and no boss proof. After the
    // same bounded 30s clock, spend the single throttled scene recovery once
    // for this stage identity instead of waiting out the cap idle.
    const blindCapStuck=blind&&!stageComplete&&
      now-lastTqBlindAt>=noBossMs;
    const completeMs=tqStageCompleteExitMs();
    if(exitSwallowed&&((stageComplete&&tqEmptyCompleteSince>0&&now-tqEmptyCompleteSince>=completeMs)||blindCapStuck)){
      recoverFrozenStage(stageKey,stageComplete?'tq_stage_exit_no_progress':'tq_no_boss_cap',now);
      return false;
    }
    // Declared unrecoverable at this stage key: stop spending exits on it. The
    // key changes as soon as the actor really moves or the stage advances, and
    // the recovery above already got one bounded shot at the tab.
    if(farStageStalledKey===stageKey)return false;
    // A spent budget is a throttle, not a life sentence: give one slot back
    // after the slow window so a frozen instance can still be left. Without
    // this the account stood in an empty stage forever with no way out.
    const slowMs=farStageExitSlowMs();
    if(farStageExitLvExits>=FAR_STAGE_EXIT_MAX_PER_LEVEL){
      if(farStageCapAt>0&&now-farStageCapAt<slowMs){lastFarExitReason='level_cap';return false;}
      farStageExitLvExits=FAR_STAGE_EXIT_MAX_PER_LEVEL-1;farStageCapAt=0;
      log('FAR-STAGE-EXIT','level_cap released');
    }
    if(farStageUnverifiedExits>=FAR_STAGE_EXIT_MAX_UNVERIFIED_PER_LEVEL){
      if(farStageUnverifiedCapAt>0&&now-farStageUnverifiedCapAt<slowMs){lastFarExitReason='unverified_cap';return false;}
      farStageUnverifiedExits=FAR_STAGE_EXIT_MAX_UNVERIFIED_PER_LEVEL-1;farStageUnverifiedCapAt=0;
      log('FAR-STAGE-EXIT','unverified_cap released');
    }
    // A level-up fast exit still belongs only to the original finished-empty
    // state; a blind early wave must not be treated as a completed stage.
    const levelUpFrozen=stageComplete&&stageLevelUpAt>0&&now-stageLevelUpAt>=FAR_STAGE_EXIT_FAST_MS;
    if(!levelUpFrozen){
      if(blind&&!stageComplete&&!noCastStuck){
        // No selectable Boss, including a live monster that fails the TQ occ
        // gate. The empty-scene clock is irrelevant while a monster exists.
        // Live 2026-12-23 09:29 VN: cast a few skills then self-exited.
        // Blind clock accrued while bossProof flickered, and this branch
        // never checked cast recency. Recent real cast = progressing:
        // never exit a live boss that is being cast at.
        if(alive>0&&now-lastFarCastAt<exitWaitMs)return false;
        if(now-lastTqBlindAt<noBossMs)return false;
      }else if(stageComplete){
        // Empty-scene clock, not the cast clock: a stale caster with no target
        // keeps bumping castAttempts and would reset a no-cast window forever.
        // A finished stage can never spawn another wave, so it does not owe the
        // spawn window; only the short complete-and-empty dwell.
        if(!(tqEmptyCompleteSince>0)||now-tqEmptyCompleteSince<completeMs)return false;
      }else if(now-lastFarCastAt<exitWaitMs)return false;
      // Cooldown protects a new stage after a real exit. If we are still in
      // the very map we asked to leave, the exit was ineffective: retrying is
      // bounded by the per-level cap, not by a 3-minute cooldown.
      if(curMap!==stageExitMap&&now-lastFarStageExitAt<farStageExitCooldownMs())return false;
    }
    const key=curMap+'/'+lvStr+'/'+strRaw(ware);
    if(key===farExitSentKey&&now-farExitSentAt<farFrozenExitMs())return false;
    lastFarStageExitAt=now;farExitSentKey=key;farExitSentAt=now;
    const exitReason=stageComplete?'far_stage_frozen':blind?'tq_no_boss':'tq_no_cast_stuck';
    let result=null;
    try{result=sceneEntryGuard()?.exit?.(exitReason);}
    catch(error){S.lastError=errStr(error);}
    lastFarExitReason=strRaw(result?.reason??'no_exit_api');
    if(result?.ok!==true)return false;
    farStageExitLvExits++;farExitCount++;stageLevelUpAt=0;
    if(farStageExitLvExits>=FAR_STAGE_EXIT_MAX_PER_LEVEL)farStageCapAt=now;
    log('FAR-STAGE-EXIT',key+':'+exitReason+':'+lastFarExitReason+(levelUpFrozen?':level_up':''));
    resetFarWatchdog(exitReason);
    stageExitCheckAt=now;stageExitMap=curMap;
    return true;
  }

/* ---- [9] Cứu far-ring + canh cast (observeFarCastWatchdog) ---- */
  function recoverFarRingInto(reason,actions){
    try{
      const recovery=__getKVPV7()?.recoverFarRing?.(reason);
      if(recovery){
        S.lastFarRecovery=recovery;
        pushTo(actions,recovery.active
          ? 'far_recover:'+(joinList(recovery.actions,'+')||'noop')
          : 'far_recover_blocked:'+recovery.reason);
      }
    }catch(error){pushTo(actions,'far_recover_error');S.lastError=errStr(error);}
  }

  // Last-resort recovery for the shared "stands at 310 but casts nothing"
  // state. It only runs after a real no-cast window, never on entry, and it
  // keeps every user/UI/death/event/manual gate. The earlier version only
  // called the handoff helpers, which could stay blocked by their own 3s
  // cooldowns while the caster/timer was already dead. Restore the caster,
  // owner and native target directly, bounded by the watchdog cooldown.
  function observeFarCastWatchdog(scopeSnap){
    const scope=scopeSnap??__getKVPV2()?.status?.();
    const farKind=farKindOf(scope);
    if(!scope||!(scope.inside===true||scope.physical)||!isFarRingKind(farKind))return;
    if(farKind!=='THIEN_QUAN'&&scopeLockTq()){
      resetFarWatchdog('scope_lock');return;
    }
    const st=skillPkgStatus();
    const thCasts=numOf(st?.fastCasts??0);
    const attempts=numOf(st?.castAttempts??0);
    farThCastCount=isFiniteNum(thCasts)?thCasts:0;
    farCastAttempts=isFiniteNum(attempts)?attempts:0;
    // fastCasts counts only REAL dispatches (native 1039 signal in 08);
    // castAttempts also bumps for combat() calls the HitRun phase guard
    // silently swallows, so max() let a wedged phase look like continuous
    // casting and this watchdog never fired. Measure real casts only.
    const casts=farThCastCount;
    const now=nowMs();
    // The frozen/blind/no-cast exit must not wait for the 4 s watchdog: a
    // stale caster can keep bumping castAttempts with no target. But the exit
    // helper only evaluates once a second, and a progressing caster needs no
    // target read at all — defer getRole/eligible until one of them is due
    // instead of paying both on every 250 ms tick.
    let combat=null,target=null,targetOk=false,targetRead=false;
    if(now-lastFrozenCheckAt>=1000){
      combat=W._C?._Ba?.instance?.getRole?.(numOf(initialActor))?.getComponent?.(W._d?._Yct?._Het);
      target=combat?.target;targetRead=true;
      try{targetOk=__callKVPV1(target)===true;}catch(_){targetOk=false;}
      if(frozenStageExit(scope,now,{casts,targetOk}))return;
    }
    // First observation arms the window even when the caster has never cast.
    if(lastFarCastAt<0){lastFarCastCount=casts;lastFarCastAt=now;return;}
    if(casts!==lastFarCastCount){lastFarCastCount=casts;lastFarCastAt=now;return;}
    if(now-lastFarCastAt<FAR_NO_CAST_WATCHDOG_MS)return;
    if(now-lastFarWatchdogAt<FAR_WATCHDOG_COOLDOWN_MS)return;
    if(!valid()||actorDead()||now<userUiUntil()||
       docHidden()||entryManual()||eventHold())return;
    if(!targetRead){
      combat=W._C?._Ba?.instance?.getRole?.(numOf(initialActor))?.getComponent?.(W._d?._Yct?._Het);
      target=combat?.target;
      try{targetOk=__callKVPV1(target)===true;}catch(_){targetOk=false;}
    }
    lastFarWatchdogAt=now;farWatchdogRecoveries++;
    const castReason=strRaw(st?.lastReason??''),castBlock=strRaw(st?.castBlock??'');
    // A live native target can still fail the native isValidTarget gate. Treat
    // that as a target stall so the same pass reselects instead of waiting 5s.
    if(!targetOk||castReason==='native_target_invalid'||castReason==='not_tianquan_boss')targetOk=false;
    const reason=targetOk?'no_cast_rearm':'no_cast_target',actions=[];
    // A pure target miss must not manufacture the `farEntryRecoveries>=2`
    // precondition of the no-cast exit: reselecting is not a cast recovery.
    if(targetOk)farEntryRecoveries++;

    // "Stands still and casts nothing" reasons that are not fixed by restarting
    // the controller: a stalled ask gate or a stale lower-priority lane owner.
    // Resetting the ask timestamp only re-opens our own 100ms pacer; it never
    // touches native cooldowns, server casts or the TH policy.
    if(reason==='no_cast_rearm'||castReason==='waiting_ready_skill_thuong_or_tuyet_hoc'||castReason==='dungeon_finish_waiting_pace'){
      W.KVPV_PLAYER_ASK_AT=0;W.KVPV_PLAYER_ASK_OPEN=false;
      rearmFarSkillPackage(scope,actions);
    }
    if(castReason==='combat_dispatch_wait'){
      const dispatcher=W.KVPV?.core?.scene?.combat;
      const dispatch=dispatcher?.status?.();
      const rows=isArr(dispatch?.lanes?.player?.candidates)?dispatch.lanes.player.candidates:[];
      const owner=strRaw(dispatch?.lanes?.player?.owner??'');
      let ownerRow=null;for(const row of rows)
        if(strRaw(row?.sender??'')===owner){ownerRow=row;break;}
      // A live owner at this priority or above already outranks the emergency
      // claim. Clearing it here stripped priority-100 PVP senders for one tick.
      const liveHigherOwner=owner&&owner!=='08-range-evidence'&&ownerRow&&
        numOf(ownerRow.priority)>=80&&numOf(ownerRow.expiresInMs)>0;
      if(!liveHigherOwner){
        for(const row of rows){
          if(strRaw(row?.sender??'')==='08-range-evidence'||!isFn(dispatcher?.withdraw))continue;
          try{dispatcher.withdraw(row.sender,'player');pushTo(actions,'lane_clear:'+row.sender);}catch(_){ }
        }
        try{dispatcher?.forceClaim?.('08-range-evidence',80,'player');pushTo(actions,'lane_claim');}catch(_){ }
      }
    }
    if(!targetOk){
      // Bound re-selection by target generation, not by the ever-growing
      // recovery counter. Cap=3 then the normal exit/recovery ladder decides;
      // an unselectable boss can no longer spin selectTar() forever.
      //
      // The cap only means something when there IS an entity to bound. With no
      // target at all the old key degenerated to `THIEN_QUAN/<map>///` and never
      // changed for the rest of the stage, so three early misses locked target
      // acquisition until the stage ended: measured in Thiên Quan on 2998,
      // targetSelect 3/3, 8 monsters alive on the field, castAttempts frozen at
      // 4531 for the full 180 s window and lastExitReason 'target_select_cap'.
      // Reset the budget when there is nothing to bound, and give every wave its
      // own budget so a new spawn is never starved by the previous wave's misses.
      const selTarget=target
        ?strRaw(target?.property?.get?.('occ')??'')+'/'+strRaw(target?.property?.get?.('id')??target?.id??'')
        :'';
      const selKey=strRaw(scope.kind)+'/'+strRaw(scope.current??'')+'/'+strRaw(scope.floor??'')+
        '/'+strRaw(tqCurWare()??'')+'/'+selTarget;
      if(!target||selKey!==farSelectKey){farSelectKey=selKey;farSelectCount=0;}
      // A vanished target (boss dead/transition or native target dropped) must
      // be re-acquired softly: selectTar(1,-1) with force:false, throttled,
      // without stopping HitRun and without consuming the 3-per-stage budget.
      // The old forced reselect stopped HitRun on every flicker and then
      // capped out, leaving the actor target-less until auto-exit.
      const noTarget=!target;
      const canSelect=noTarget
        ? (now-lastFarTargetSearchAt>=2000)
        : (farSelectCount<FAR_SELECT_MAX_PER_STAGE);
      if(canSelect){
        if(!noTarget)farSelectCount++;
        const key=selKey+'/'+(noTarget?('t'+Math.floor(now/2000)):farSelectCount);
        if(reacquireFarTarget(scope,target,'watchdog_'+reason,{force:!noTarget,forceKey:key}))pushTo(actions,'target_select');
      }else{
        lastFarExitReason='target_select_cap';
        pushTo(actions,'target_select_cap');
      }
      // selectTar() is native and synchronous; re-read once so the same
      // recovery pass can cast/move instead of waiting another 5s cycle.
      target=combat?.target;
      try{targetOk=__callKVPV1(target)===true;}catch(_){targetOk=false;}
      // A fresh wave can stay type-1 but fail the scope gate for a moment.
      // Waiting for the next 5s watchdog while parked near the core is the
      // intermittent "đơ cast" the user sees. recoverFarRing deliberately
      // accepts a live ineligible boss for the radial waypoint, and the shared
      // package re-assert never grants a cast by itself.
      rearmFarSkillPackage(scope,actions);
      recoverFarRingInto('no_cast_target_recovery',actions);
    }

    if(st?.running!==true){
      try{__getKVPV7()?.start?.('SCAN');pushTo(actions,'skillPackage_start');}
      catch(error){pushTo(actions,'skillPackage_start_error');S.lastError=errStr(error);}
    }else if(st?.timerActive===false||(isFiniteNum(st?.tickAgeMs)&&st.tickAgeMs>2500)){
      try{if(__getKVPV7()?.repairPolling?.()===true)pushTo(actions,'skillPackage_poll_repair');}
      catch(error){pushTo(actions,'skillPackage_repair_error');S.lastError=errStr(error);}
    }

    if(targetOk){
      // Target re-acquired: clear the per-generation select budget so a later
      // wave/boss flicker gets a fresh bounded budget instead of staying capped.
      farSelectCount=0;
      const hr=hitrunStatus();
      if(!tqNoHeal()&&!(hr?.running===true&&hr.phase==='FIGHT')){
        // A stopped HitRun keeps its old bossId. Starting again without
        // clearing that latch immediately safety-stops on "Boss target lost".
        const targetId=strRaw(target.property?.get?.('id')??target.id??'');
        if(strRaw(hr?.bossId??'')!==''&&strRaw(hr.bossId)!==targetId){
          try{__callKVPV2('watchdog stale boss');pushTo(actions,'hitrun_stop_stale');}
          catch(error){pushTo(actions,'hitrun_stop_error');S.lastError=errStr(error);}
        }
        try{__callKVPV3();pushTo(actions,'hitrun_start');}catch(error){pushTo(actions,'hitrun_start_error');S.lastError=errStr(error);}
        try{__callKVPV5();pushTo(actions,'auto_rearm');}catch(error){pushTo(actions,'auto_rearm_error');S.lastError=errStr(error);}
      }
      if(scope.kind==='THIEN'+'_QUAN')syncTianQuanBoss();else syncTowerBoss();
      try{__getKVPV7()?.sync?.();pushTo(actions,'skillPackage_sync');}catch(error){pushTo(actions,'skillPackage_sync_error');S.lastError=errStr(error);}
      // Force the ring state machine itself to recover. Controller re-arms
      // alone cannot clear a sticky positioning/moveGoal state inside Skill Package.
      recoverFarRingInto(reason,actions);
    }

    lastFarWatchdogReason=reason+'/'+(joinList(actions,'+')||'no_action');
    log('FAR-WATCHDOG',strRaw(scope.kind)+'/'+lastFarWatchdogReason);
  }

/* ---- [10] Chữa halt giả + refreshActor ---- */
  function healSpuriousHalt(reason=''){
    if(W.__KVPV_UNIVERSAL_HALTED!==true)return false;
    // Lane 20 safety: only an explicit actor_changed halt is spurious.
    // A spend halt (02-scene watchdog) latches for the session; healing
    // it after 1.5s resumed automation right after an unexplained
    // KNB/Tien Ngoc drop. Untagged halts fail closed too.
    if(W.__KVPV_SPEND_HALTED===true||W.__KVPV_HALT_REASON!=='actor_changed'){haltSpuriousSince=0;return false;}
    const actor=actorNow(),owner=ownActorId();
    if(owner===''||actor!==owner){haltSpuriousSince=0;return false;}
    const now=nowMs();
    if(!haltSpuriousSince)haltSpuriousSince=now;
    if(now-haltSpuriousSince<HALT_HEAL_MS){
      // Independent retry: stop() clears mapTimer, so without this the
      // second confirming call never happens and halt deadlocks forever.
      if(haltHealTimer==null)haltHealTimer=setOnce(()=>{
        haltHealTimer=null;refreshActor('halt_heal_retry');
      },HALT_HEAL_MS+100);
      return false;
    }
    W.__KVPV_UNIVERSAL_HALTED=false;haltSpuriousSince=0;
    log('HALT-HEALED','actor matched frozen owner: '+actor+'/'+strRaw(reason||''));
    return true;
  }

  // A relogin changes actorId mid-session. The old frozen initialActor made
  // valid() false forever, so 11/72 treated the actor as invalid and refused
  // to re-arm. Adopt the new actor only from a settled OFF state and only when
  // it is non-empty, owned by this tab and the session is not halted. This
  // writes a dedicated event: it never adds a STOP entry nor changes S.reason.
  //
  // The halt check is also the only recovery path for a halt that was armed
  // wrongly. __KVPV_UNIVERSAL_HALTED has two setters, tagged in
  // __KVPV_HALT_REASON: actor_changed (04-engine scheduler, healable here)
  // and spend_decrease_* (02-scene watchdog, latched, never healed).
  // When the scheduler armed it on an unreadable
  // frame it also stopped rescheduling, so nothing could undo it and every
  // controller stayed frozen. The latch is only provably spurious when the live
  // actor equals the frozen owner: no account change can have happened, because
  // the owner id is non-writable for the life of the tab. That case is healed
  // after a bounded confirmation window; a genuinely different actor never
  // matches the owner and stays halted.
  function refreshActor(reason=''){
    const actor=actorNow();
    if(!actor)return false;
    healSpuriousHalt(reason);
    const owner=ownActorId();
    if(halted())return false;
    if(actor===initialActor)return false;
    if(owner!==actor)return false;
    initialActor=actor;
    log('ACTOR_REFRESH',strRaw(reason||actor));
    return true;
  }

  const readStatus=__captureESMFunction((controller,name)=>{try{

    const result=controller()?.status?.(false);if(hasOwn(S.statusErrors,name))deleteProp(S.statusErrors,name);return result??null;

  }catch(e){const error=errStr(e);if(S.statusErrors[name]!==error)log('STATUS-READ-ERROR',name+': '+error);

    S.statusErrors[name]=error;return null;

  }},"readStatus");

  var inspectMemoAt=-1,inspectMemo=null;
  const inspect=__captureESMFunction((__esmLocal14=(()=>{
    const nowAt=nowMs();
    if(inspectMemo&&nowAt===inspectMemoAt)return inspectMemo;
    inspectMemo=inspectInner();inspectMemoAt=nowAt;
    return inspectMemo;
  })),"inspect");
  const inspectInner=__captureESMFunction((()=>({boss:readStatus(__getKVPV3,'boss'),

    auto:readStatus(__getKVPV4,'auto'),

    range:readStatus(__getKVPV6,'range'),

    th:readStatus(__getKVPV8,'th'),

    long:readStatus(__getKVPV7,'long'),

    farScope:readStatus(__getKVPV2,'farScope'),

    mapScope:readStatus(__getKVPV10,'mapScope')})),"inspectInner");
  

/* ---- [11] Dọn chủ sở hữu + cleanState ---- */
  function stopTqHealing(reason){
    if(!tqNoHeal())return;
    // Stop only the HP-retreat owner; the far-range controller remains running.
    try{if(__getKVPV4()?.status?.(false)?.enabled===true)__callKVPV8(true);}catch(e){log('tq-auto-stop-error',strRaw(e));}
    try{if(hitrunStatus()?.running===true)__callKVPV9(reason);}catch(e){log('tq-hitrun-stop-error',strRaw(e));}
    try{if(W.KVPV?.combat?.config)W.KVPV.combat.config.autoArm=false;}catch(e){log('tq-autoarm-error',strRaw(e));}
  }
__esmLocal15=stopTqHealing;

  function stopOwners(reason){

    // Release temporary HitRun wrappers before removing the skill hook beneath.

    try{__getKVPV4()?.stop?.(true);}catch(e){log('auto-stop-error',strRaw(e));}

    try{if(hitrunStatus()?.running)__callKVPV10(reason);}catch(e){log('boss-stop-error',strRaw(e));}

    try{__getKVPV7()?.stop?.(reason);}catch(e){log('long-stop-error',strRaw(e));}

    try{__getKVPV8()?.stop?.(reason);}catch(e){log('th-stop-error',strRaw(e));}

    // Do not attempt to stop a controller that has not been installed.

    try{__getKVPV6()?.enable?.(false);}catch(e){log('range-stop-error',strRaw(e));}

    // Disable any other auto-arm repair watcher until manual BOSS start.

    try{if(W.KVPV?.combat?.config)W.KVPV.combat.config.autoArm=false;}catch(e){log('flag-stop-error',strRaw(e));}

  }
__esmLocal16=stopOwners;

  

  function cleanState(){

    return S.reason;

  }
__esmLocal17=cleanState;

  

/* ---- [12] status + choose ---- */
  function status(show=true){

    const z=inspect(),now=nowMs(),noHeal=tqNoHeal();
    const noBossMs=tqNoBossExitMs(),frozenMs=farFrozenExitMs(),slowMs=farStageExitSlowMs();

    const out={version:'1.0.0',mode:S.mode,actorId:initialActor,actorValid:valid(),

      tianQuanOnly:!!scopedMode&&!__getKVPV2(),farMapsOnly:!!scopedMode,insideTianQuan:__getKVPV10()?.inside?.()??false,farScope:z.farScope,pendingTianQuanMode:scopedMode,mapScope:z.mapScope,statusErrors:copyObj(S.statusErrors),

      tianQuanBossKey:lastTianQuanKey,autoMaintain:!!scopedMode,manualStopCommand:'KVPV_MODE.stop()',reason:cleanState(),switched:S.switches,lastChangedAt:S.lastChangedAt,

      combatOwner:z.long?.combatOwner??'HITRUN',combatRunning:z.long?.running?z.long?.combatRunning===true:z.boss?.running===true,combatPhase:z.long?.running?z.long?.combatPhase:z.boss?.phase,

      distanceOnly305:noHeal,healingEnabled:!noHeal,
      bossRunning:z.boss?.running===true,bossPhase:z.boss?.phase??null,

      bossAutoEnabled:z.auto?.enabled===true,stand281Enabled:false,

      bossAutoState:z.auto?.lastMode??null,bossAutoBlocked:z.auto?.lastBlocked??null,bossAutoError:z.auto?.lastError??'',

      bossDistanceTarget:isSkillMode(S.mode)?z.long?.goalDistance??null:S.mode===MODE.BOSS_TH?z.th?.goalDistance??null:null,

      tuyetHocOnly:S.mode===MODE.BOSS_TH&&z.th?.enabled===true||(z.long?.running===true&&!z.long?.interleavedBasic&&!z.long?.basicOnly&&!z.long?.tianQuanFiveBasics?.enabled),tuyetHocConfirmed:z.th?.confirmedTH??0,

      longRangeProof:z.long?.confirmedSkills||z.long?.confirmedOver300||[],longScan:z.long?.operation==='SCAN',

      range281Enabled:z.range?.enabled===true && z.range?.hookAttached===true,
      farTargetSearches,farForcedKey:lastFarForcedKey,farRingRecoveryPasses,outsideRetreats:0,outsideRangeSteps:0,outsideStepAngle:0,
      farWatchdog:{recoveries:farWatchdogRecoveries,noCastMs:FAR_NO_CAST_WATCHDOG_MS,
        cooldownMs:FAR_WATCHDOG_COOLDOWN_MS,castCount:lastFarCastCount,
        lastCastAt:lastFarCastAt<0?null:lastFarCastAt,
        sinceCastMs:lastFarCastAt<0?null:now-lastFarCastAt,
        lastRecoveryAt:lastFarWatchdogAt<0?null:lastFarWatchdogAt,
        lastReason:lastFarWatchdogReason||null,lastRecovery:S.lastFarRecovery??null,
        exitAfterMs:strRaw(z.farScope?.kind??'')==='THIEN'+'_QUAN'?noBossMs:frozenMs,entryRecoveries:farEntryRecoveries,
        exits:farExitCount,exitSentAt:farExitSentAt<0?null:farExitSentAt,
        lastExitReason:lastFarExitReason||null,
        targetSelect:{key:farSelectKey||null,count:farSelectCount,cap:FAR_SELECT_MAX_PER_STAGE},
        blindExitMs:noBossMs,blindKey:tqBlindKey||null,
        stageCompleteExitMs:tqStageCompleteExitMs(),
        emptyCompleteMs:tqEmptyCompleteSince>0?now-tqEmptyCompleteSince:null,
        blindMs:lastTqBlindAt>0?now-lastTqBlindAt:null,
        blindAccumMs:tqBlindAccumMs>0?tqBlindAccumMs:null,
        stuckReason:lastTqBlindAt>0?'tq_no_boss':(lastFarCastAt>0&&now-lastFarCastAt>=frozenMs?'tq_no_cast_stuck':null),
        stageExit:{level:farStageExitLv||null,exits:farStageExitLvExits,cap:FAR_STAGE_EXIT_MAX_PER_LEVEL,
          unverified:farStageUnverifiedExits,unverifiedCap:FAR_STAGE_EXIT_MAX_UNVERIFIED_PER_LEVEL,
          slowMs,cooldownMs:farStageExitCooldownMs(),
          capReleaseInMs:farStageCapAt>0?maxNum(0,slowMs-(now-farStageCapAt)):0,
          emptyMs:lastStagePopulatedAt>0?now-lastStagePopulatedAt:null,
          levelUpAgeMs:stageLevelUpAt>0?now-stageLevelUpAt:null,
          verifying:stageExitCheckAt>0,
          ignored:farStageIgnored,ignoredCap:FAR_STAGE_EXIT_MAX_IGNORED,
          stalled:farStageStalledKey!=='',stalledKey:farStageStalledKey||null,
          stalledMs:farStageStalledAt>0?now-farStageStalledAt:null},
        thCasts:farThCastCount,castAttempts:farCastAttempts,
        rotationCasts:farCastAttempts,rotationAttached:lastFarCastAt>=0},

      errors:S.errors,lastError:S.lastError,history:tailHistory(8),

      note:'BOSS_SKILL_SCAN probes native Tuyet Hoc at the configured distance (default 302) to measure cast+hit; BOSS_SKILL only uses independently confirmed skills at the configured distance. If none verified, it waits. Range override never guarantees server reach.'};

    if(show){tableConsole([{mode:out.mode,valid:out.actorValid,boss:out.bossRunning,

      phase:out.bossPhase,stand281:out.stand281Enabled,

      distance:out.bossDistanceTarget,thOnly:out.tuyetHocOnly,lastError:out.lastError}]);}

    return out;

  }
__esmLocal18=status;

  

  function choose(input){

    const name=upperStr(trimStr(strRaw(input??'')));

    if(!hasOwn(MODE_ALIASES,name))

      throwErr('Chọn BOSS | BOSS_TH | BOSS_SKILL_SCAN | BOSS_SKILL | OFF');

    return MODE_ALIASES[name];

  }
__esmLocal19=choose;

  

/* ---- [13] stop / start ---- */
  function stop(reason='Người dùng dừng combat mode'){
    // A nested stop from Skill Package's hook release must not unwind into another
    // stopOwners() pass (the two modules call each other by design).
    if(modeStopping){
      S.reason=strRaw(reason||S.reason);
      return {mode:MODE.OFF,reason:S.reason,switches:S.switches,nestedStop:true};
    }
    modeStopping=true;
    try{

      releaseEntryMove();

      scopedMode=null;lastTianQuanKey=null;lastTqRetryAt=-Infinity;resetFarWatchdog('stop');if(mapTimer!=null){clearTimer(mapTimer);mapTimer=null;}

      stopOwners(reason);S.mode=MODE.OFF;S.reason=reason;S.switches++;

      S.lastChangedAt=new Date().toISOString();log('STOP',reason);
      // Keep the original STOP detail intact for the whitelist re-arm in 11/72,
      // but adopt the new owned actor right away so actorValid turns true.
      if(S.mode===MODE.OFF&&startsStr(strRaw(reason||''),'Actor/session changed'))refreshActor(reason);
      try{return status(false);}catch(reportError){
        S.errors++;S.lastError=strRaw(reportError?.message||reportError);
        S.reason='Đã dừng mode; lỗi khi đọc trạng thái: '+S.lastError;
        log('STOP-REPORT-ERROR',S.lastError);
        return {mode:S.mode,reason:S.reason,lastError:S.lastError};
      }
    }finally{modeStopping=false;}

  }
__esmLocal20=stop;

  

  function failStart(message){
    S.errors++;S.lastError=message;S.reason=message;log('START-BLOCKED',message);
    try{return status(false);}catch(_){return {mode:S.mode,reason:S.reason,lastError:S.lastError};}
  }

  function start(modeName,verbose=false){

    let target;try{target=choose(modeName);}catch(e){return failStart(errStr(e));}

    if(target===MODE.OFF)return stop();

    if(scopeLockTq()){
      const sc=__getKVPV2()?.status?.();
      if(sc?.inside===true&&sc?.kind!=='THIEN_QUAN')return failStart('Scope lock: chỉ Thiên Quan');
    }

    if(actorDead())return failStart('Nhân vật đã chết; hồi sinh rồi START lại');

    // START is the only entry point when no watcher is installed yet, so the
    // bounded halt heal has to run here as well: a halt armed before any mode
    // was ever armed left no syncMap loop alive to clear it.
    refreshActor('start');

    if(!valid())return failStart('Sai game-frame hoặc nhân vật chưa sẵn sàng');

    const range281=__getKVPV6(),pkg=__getKVPV7(),thFar=__getKVPV8();
    const skillTarget=isSkillMode(target);

    if(target===MODE.BOSS_TH && (!range281?.enable||!range281?.setTrialRange))

      return failStart('Thiếu RANGE281 cho mode Tuyệt Học thử nghiệm');

    if(target===MODE.BOSS_TH && !thFar?.start)return failStart('Thiếu TUYET HOC FAR');

    if(skillTarget && !pkg?.start)return failStart('Thiếu bộ điều khiển Skill Package');

    if(target===MODE.BOSS_SKILL){

      const evidence=pkg.status(false);

      if(lenOf(evidence.confirmedSkills??evidence.confirmedOver300??[])===0){

        target=MODE.BOSS_SKILL_SCAN;log('RESCAN','STRICT chưa có bằng chứng cho Boss hiện tại');

      }

    }

    if(skillTarget){

      watchMap(target);

    }else{scopedMode=null;if(mapTimer!=null){clearTimer(mapTimer);mapTimer=null;}}

    const previous=S.mode;

    // Release the outside-map basic selector before installing stage hooks.

    __getKVPV0()?.release?.();

    // An idempotent command never destroys an active session.

    const z=inspect(),noHeal=tqNoHeal();

    if(previous===target &&

       (target===MODE.BOSS || (target===MODE.BOSS_TH && z.th?.enabled===true) ||

        (skillTarget&&z.long?.running===true)) &&

       (z.auto?.enabled||z.boss?.running||noHeal&&z.long?.running===true)){
      // Re-arming an already started mode must never stop the live owners.
      // With the legacy combat facade present, the old branch only flipped a
      // flag and left HitRun OFF, so maintenance called start() again every
      // 2s and printed a console.table each time.
      if(skillTarget&&!noHeal&&!(z.boss?.running===true&&z.boss?.phase==='FIGHT')){
        try{__callKVPV11();}catch(e){log('AUTO-REARM-ERROR',errStr(e));}
      }
      return status(false);
    }

    stopOwners('Chuyển combat mode '+previous+' → '+target);

    S.mode=MODE.OFF;

    try{

      if(isBossMode(target)){

        // All Boss safety decisions remain with the original HitRun controller.

        if(target!==MODE.BOSS&&range281?.enable){

          if(isFn(range281.setTrialRange)){
            // One scope probe + one 08 status instead of 2+2 full calls.
            const scopeKind=farKindOf(__getKVPV2()?.status?.());
            const farRing=isFarRingKind(scopeKind);
            const pkgStatus=skillTarget&&!farRing
              ?pkg.status(false):null;
            range281.setTrialRange(skillTarget
              ?(farRing?tqDistance(scopeKind)+farCastBand()
                :numOf(pkgStatus?.requestedDistance??pkgStatus?.goalDistance??302)+10):281);
          }

          range281.enable(true);

        }

        if(target===MODE.BOSS_TH)thFar.start();

        if(target===MODE.BOSS_SKILL_SCAN)pkg.start('SCAN');

        if(target===MODE.BOSS_SKILL)pkg.start('STRICT');

        // The V10 combat facade exposes config, but flipping that flag alone
        // never calls HITRUN_AUTO.rearm(). HitRun stayed OFF while Skill Package kept
        // starting, which made canFight() reject every cast. Always rearm the
        // existing owner for Skill Package modes, regardless of the facade shape.
        if(W.KVPV?.combat?.config)W.KVPV.combat.config.autoArm=!noHeal;
        else if(noHeal)stopTqHealing('TQ 310 distance only');
        else if(!__getKVPV4()||!__getKVPV3())throwErr('Thiếu module combat trong V1');

        if(skillTarget&&!noHeal&&__getKVPV4()){
          try{__callKVPV11();}catch(e){log('AUTO-REARM-ERROR',errStr(e));}
          const ar=__callKVPV12(false);
          if(ar?.enabled!==true)throwErr('Boss auto-arm chưa bật');
        }

        if(skillTarget)pkg.sync?.();

        S.reason=target===MODE.BOSS_SKILL_SCAN?'Skill Package SCAN: thử kỹ năng native ở khoảng cách cấu hình, ghi nhận sát thương':target===MODE.BOSS_SKILL?'Skill Package STRICT: chỉ dùng chiêu có >=2 hit xác nhận ở khoảng cách đã đo, không có thì chờ':target===MODE.BOSS_TH?'Boss chỉ dùng Tuyệt Học 1001..1008, đứng xa 280.4 khi FIGHT':'Boss combo gốc; HP <=35% chạy vòng ngoài tầm, đầy 100% mới đánh tiếp';

      }

      S.mode=target;S.switches++;S.lastChangedAt=new Date().toISOString();

      S.lastError='';log('START',target);
      // Startup has succeeded at this point. A status/report walk may inspect
      // native game objects and must never tear down the active combat owner.
      try{return status(verbose===true);}catch(reportError){
        S.errors++;S.lastError=strRaw(reportError?.message||reportError);
        S.reason='Đã bật '+target+'; lỗi khi đọc trạng thái: '+S.lastError;
        log('START-REPORT-ERROR',S.lastError);
        return {mode:S.mode,reason:S.reason,lastError:S.lastError};
      }

    }catch(e){

      S.errors++;S.lastError=errStr(e);log('START-ERROR',S.lastError);

      stopOwners('Start '+target+' thất bại: '+S.lastError);S.mode=MODE.OFF;S.reason='Không khởi động được '+target+': '+S.lastError;

      console?.warn?.(TAG,S.lastError);return status(verbose===true);

    }

  }
__esmLocal21=start;

  

/* ---- [14] armTianQuan + KVPV_PLAYER_ASK_AT / KVPV_MODE ---- */
  function armTianQuan(){lastTianQuanKey=null;lastTqRetryAt=-Infinity;resetFarWatchdog('arm');watchMap(MODE.BOSS_SKILL_SCAN);syncMap();return status(false);}
__esmLocal22=armTianQuan;

  const api=freezeObj({version:'1.0.0',start,stop,status,
    // Gate checks only need mode/history/combatRunning; full status()
    // inspect()s seven sub-controllers' full status trees.
    statusLite:()=>({mode:S.mode,pendingTianQuanMode:scopedMode,autoMaintain:!!scopedMode,
      actorValid:valid(),reason:cleanState(),history:tailHistory(8),
      combatRunning:(__getKVPV7()?.statusLite?.()?.running===true)||
        (hitrunStatus()?.running===true)}),
    syncMap,armTianQuan,

    modes:MODE,history:__captureESMFunction((__esmLocal23=(()=>copyHistory())),"history")});

  try{__getKVPV5()?.stop?.('Reload integrated FULL');}catch(_){__getKVPV12()?.diagnostics?.record(_);}

  W.KVPV_MODE=api;

  // The base FULL used to auto-start Boss. V12.9.4 requires explicit selection.

  stopOwners('Khởi tạo: chờ chọn mode');

  console?.info?.(TAG,'READY/OFF. Chạy KVPV_MODE.start("BOSS") | .start("BOSS_TH") | .start("BOSS_SKILL_SCAN") | .start("BOSS_SKILL") | .stop()');

})),""))();

}
export {getKVPV_MODE} from '../api.mjs';
/* ---- [15] api công khai ---- */
export const api=Object.freeze({
  get KVPV_MODE(){return globalThis.KVPV_MODE;},
});