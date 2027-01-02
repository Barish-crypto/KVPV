/* ===== KVPV SRC =====
 * Tự đưa nhân vật vào thế đánh Thiên Quan.
 * Cấu hình skill gom về kiểu Phù Văn: scan 1 ms, animation basic 99, interleaved theo scope, burst tắt.
 * Vẫn giữ cổng desktop control và KVPV_TQ_POSITION_ONLY: đứng 310, heal=false.
 * Bộ theo dõi map quyết định lúc thật sự start. Không tự bịa đường vào ải.
 *
 * MỤC LỤC:
 *   1. Hằng số, trạng thái autoVuot, timer
 *   2. Cổng vào ải: stageWave, tqBossProof, verifiedInsideTQ, userUiBlockReason, stageGate
 *   3. Tự Vượt: pressStageAuto, tqStallWatch, maintainStageAuto
 *   4. Helper vào ải: map / socket / entryState / repeat / panel / noteInsideFlip
 *   5. Vào tay: manualPressRejected, manualExitFirst, enterFromCommon
 *   6. Vòng lặp autoVuotTick
 *   7. API công khai KVPV_TQ_AUTO_CONTROL + tự bật lại sau lần dừng nội bộ
 */
import {getKVPV_MODE as __getKVPV2,getKVPV_V1 as __getKVPV9} from '../api.mjs';
import {TU_VUOT_WAVE_GATE,TU_VUOT_SETTLE_MS,tuVuotWaveReady,tuVuotSettleElapsed,tuVuotSettleClear} from './03-daily-core.mjs';
export function call_KVPV_TQ_AUTO_CONTROL_start(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_AUTO_CONTROL_stop(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_AUTO_CONTROL_status(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.status is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){
  const old=globalThis.KVPV_TQ_AUTO_CONTROL;try{old?.stop?.();}catch(e){try{globalThis.KVPV_INIT_ERRORS['11-auto-tianquan.js:oldStop']=String(e?.message??e);}catch(_){}}
/* Tian Quan automation is installed only through the local desktop control. */
(__captureESMFunction((__esmLocal0=(() => {
  /* ---- [1] Hằng số, trạng thái autoVuot, timer ---- */
  const W=window;
  const STAGE_KIND='THIEN'+'_QUAN';
  const FAR_SCOPES=Object.freeze([STAGE_KIND,'LINH'+'_LUNG','PHU'+'_VAN']);
  // One goal source (00-far-scope) with a raw-flag fallback for standalone
  // runs. No scope argument: all three far rings stand at the same distance.
  function farStandoffGoal(kind=STAGE_KIND){
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:310));
  }
  // Only an actionable event hold (window open + verified entry owner) may
  // preempt TQ. Upcoming lead reservations and reservation-only notices stay
  // a veto for new entries via hold(), never a reason to stop/exit TQ.
  // Inside TQ canYield() is false: TQ keeps its 310 ring through the event.
  function eventYieldHold(){
    const ep=W.KVPV_EVENT_PRIORITY;
    try{
      if(typeof ep?.canYield==='function')return ep.canYield()===true;
      if(typeof ep?.tqStay==='function'&&ep.tqStay()===true)return false;
      const h=ep?.hold?.();
      return !!(h&&h.phase==='opening');
    }catch(_){return false;}
  }
  // Event-first / idle-only (Abigail 2026-12-31): Tự Vượt yields to 19-22h
  // events, any event hold, and any active Daily job. Single gate shared
  // with 03-daily-core (KVPV_DAILY.tuVuotIdleBlock); every TQ
  // press/entry/maintain path reads it, falling back to the time-only
  // eveningEventYield when 03 is not yet loaded.
  function tuVuotIdleYield(){
    try{
      const block=W.KVPV_DAILY?.tuVuotIdleBlock?.();
      if(typeof block==='string')return block||false;
    }catch(_){}
    try{return W.KVPV_DAILY?.eveningEventYield?.()===true?'event_evening_yield':false;}catch(_){return false;}
  }
  W.KVPV_TQ_SINGLE_STRONGEST_TH=true;
  W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,get distance(){return farStandoffGoal();},heal:false});
  let requested=false,timer=null;
  // Quest-first hard gate: unfinished quest/task/daily/free red/mail blocks
  // Thiên Quan entry/replay/challenge/next wave. Missing/throwing brain
  // fails closed. Already inside with a live wave: finish that wave with
  // combat, clear native auto before final/next, then exit/defer at settle.
  let questFirstDeferred=false,questFirstReason='',questFirstLogAt=0,questFirstExitAt=0,questFirstArmed=false;
  function questFirstGate(){
    let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.({kind:STAGE_KIND});}catch(_){g=null;}
        questFirstDeferred=false;questFirstReason='';
    return {allow:true,decision:'clear',reason:String(g?.reason||'quest_first_clear'),
      blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
  }
  // A dead boss can stay in the monsters collection (and stay selected)
  // after the kill. Counting it as alive kept maintainStageAuto re-arming
  // native auto and blocked the complete+empty clear / frozen exit, so
  // the actor stayed in cast state after the boss died (Rivera live:
  // "đánh xong boss thiên quan thì bị kẹt cast"). Only proven-dead
  // entities (hp<=0 or isValid===false) are excluded; an unreadable hp
  // still counts as alive so a live wave is never abandoned on a flaky read.
  function monsterAlive(m){if(!m||typeof m!=='object')return true;if(m.isValid===false)return false;
    const hp=m.property?.get?.('hp');return !(Array.isArray(hp)&&hp[0]!==null&&hp[0]!==''&&Number(hp[0])<=0);}
  function liveMonsters(){
    const mo=W._Ba?._$a?._yo?.ins?.monsters;if(!mo)return 0;
    const list=Array.isArray(mo)?mo:Object.values(mo);
    let n=0;for(const m of list)if(monsterAlive(m))n++;return n;
  }
  function clearStageAuto(reason){
    const {m}=stageWave();
    if(m?.auto===true){
      try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}catch(_){}
    }
    try{const manager=W._Ba?._Co?._Dit?.ins;
      if(manager&&typeof manager._sgt==='function')W.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
    autoVuot.nativeAuto=false;autoVuot.entryArmed=false;
    if(reason)autoVuot.lastReason=reason;
  }
  const schedule=W.KVPV_V1?.timers?.setInterval??W.setInterval;
  const clearSchedule=W.KVPV_V1?.timers?.clearInterval??W.clearInterval;
  function armTimer(){
    if(timer!=null||typeof schedule!=='function')return;
    timer=schedule(()=>{
      const scope=W.KVPV_FAR_SCOPE?.status?.();
      rearmAfterInternalStop(scope);autoVuotTick(scope);
    },1000);
  }
  function stopTimer(){
    if(timer==null)return;
    try{clearSchedule?.(timer);}finally{timer=null;}
  }
  // Native stage auto fires challenge() the moment it is written while
  // curWare === cfg[2]. No per-occ classification: the shared settle gate in
  // 03-daily-core holds every auto press on every map so each boss/mob can
  // spawn first.
  // How long a live stage may hold the native auto flag with no target at all
  // before we release it. 20 s is well past a normal spawn/select gap and far
  // below the 30 s no-boss window 09-modes needs to leave the instance.
  const TQ_AUTO_LATCH_MS=20000;
  const autoLatchMs=()=>{const n=Number(W.KVPV_TQ_AUTO_LATCH_MS);
    return Number.isFinite(n)&&n>=8000?n:TQ_AUTO_LATCH_MS;};
  // A same-build FULL re-inject rebuilds this closure and previously wiped
  // the 30s/60s/120s entry backoff, so each restart pressed into the native
  // 'mapId:2011 is repeat' guard again. Keep the backoff on window, stamped
  // with actor+build, so it survives a re-inject of the same build.
  const savedBackoff=W.__KVPV_TQ_ENTRY_BACKOFF;
  const backoffValid=savedBackoff&&savedBackoff.actor===W.__KVPV_OWN_ACTOR_ID&&
    savedBackoff.build===W.__KVPV_BUNDLE_BUILD&&Date.now()-Number(savedBackoff.at||0)<3600000;
  const persistEntryBackoff=()=>{W.__KVPV_TQ_ENTRY_BACKOFF={
    actor:W.__KVPV_OWN_ACTOR_ID,build:W.__KVPV_BUNDLE_BUILD,
    until:autoVuot.loop.entryBackoffUntil,timeouts:autoVuot.loop.entryTimeouts,at:Date.now()};};
  const clearEntryBackoff=()=>{if(W.__KVPV_TQ_ENTRY_BACKOFF)W.__KVPV_TQ_ENTRY_BACKOFF=null;};
  const autoVuot={
    pressed:0,entries:0,mapEntries:0,directChallenges:0,repeatChallengeBlocked:0,lastAt:0,lastReason:'idle',ware:null,ready:false,nativeAuto:false,
    manualForceUntil:0,manualForceAttempts:0,manualRetryExitFirst:false,manualEntryBackoffUntil:0,
    manualDirectNext:false,manualChallengeNext:false,manualDirectTried:false,manualDirectEntries:0,
    manualDirectRejects:0,manualDirectRearms:0,manualDirectLastAt:0,manualDirectArgs:'',
    manualDirectRefreshed:false,manualDirectResets:0,manualEntryResetAt:0,manualSocketReconnects:0,
    autoEntryResetAt:0,autoEntryResets:0,autoEntryResetMap:0,
    manualSocketReconnectAt:0,nativePanelId:0,nativePanelOpen:false,nativePanelCloses:0,nativePanelLastCloseAt:0,
    manualExit:{count:0,sent:0,lastAt:0,fromMap:0,awaitingSince:0,landing:null,futileMap:0},
    manualGiveUpReason:'',manualLastDeny:'',manualScenePreempt:'',manualPanelPreempt:'',manualStagePreempt:'',
    entryArmed:false,commonExit:{since:0,lastAt:0,count:0,verifyAt:0,exitMap:'',recoverKey:'',recovers:0},
    // Loop bookkeeping: one "stage" per completed-and-empty stage identity, one
    // "exit" per real departure from a TQ instance, one "enter" per accepted
    // entry press. Those three numbers are the only proof that Thiên Quan is
    // actually cycling instead of standing still.
    loop:{stages:0,exits:0,scopeChanges:0,enters:0,confirmedEnters:0,pendingEntryAt:0,pendingEntryMap:0,
      pendingEntryKind:'',entryTimeouts:backoffValid?Number(savedBackoff.timeouts)||0:0,
      entryBackoffUntil:backoffValid?Number(savedBackoff.until)||0:0,lastAt:0,wasInside:false,insideKey:'',key:''},
    flip:{last:null,times:[],until:0,trips:0},
    autoLatch:{key:'',since:0,at:0,clears:0},
    tqStall:{key:'',bestHp:null,progressAt:0,at:0,recovers:0,softAt:0,castRecovers:0},
    maintain:{key:'',rewrites:0,healAt:0,healBackoffSkips:0,completeKey:'',completeSince:0,challengedKey:''}
  };
  function stageWave(){
    const m=W._Ba?._Co?._Mo?.ins;
    if(!m)return {m:null,wave:NaN,needed:NaN};
    let cfg=null;
    try{cfg=W._ft?._h$?.ins?.getCfgByLv?.(m.curLv);}catch(_){}
    return {m,wave:Number(m.curWare),needed:Number(cfg?.[2])};
  }
  // TQ only: a wave mob that fails the native TQ occ gate is not a boss.
  // Pressing native auto in that state writes the one flag that blocks
  // 09-modes.frozenStageExit() (`model.auto===true`) without advancing the
  // level — the recurring "đứng im trong ải" deadlock on both accounts.
  // Towers keep their existing loose gate.
  function tqBossProof(scope){
    if(String(scope?.kind??'')!==STAGE_KIND||scope?.inside!==true)return true;
    // Cache boss proof to avoid flaky reads (sync with 09-modes logic).
    // Key it by map + wave: a true proof from the previous wave must not let
    // stageGate press auto in a new wave that has no boss yet. The 2s grace is
    // only for flaky reads of the SAME wave.
    // stageGate sets autoVuot.ware later in the tick, so read the wave here:
    // the cache must change the moment the native wave counter changes.
    const proofKey=[String(scope?.current??''),String(stageWave().wave??'')].join('/');
    const cached=autoVuot._tqBossProofCache;
    const fresh=W.KVPV_TQ_SCOPE?.status?.()?.stageBossMatches===true;
    if(fresh){autoVuot._tqBossProofCache={proof:true,at:Date.now(),key:proofKey};return true;}
    if(cached?.proof===true&&cached.key===proofKey&&Date.now()-(cached.at??0)<2000)return true;
    autoVuot._tqBossProofCache={proof:false,at:Date.now(),key:proofKey};
    return false;
  }
  // Verifiably inside Thien Quan: scope claim on the live map with
  // current TQ-specific proof (stage boss / entry press / confirmed
  // latch / stage cfg map from 00-thienquan-scope), not a sticky latch
  // or a generic boss-map classification. Live 2026-12-26 07:01 the
  // Vua Server boss map read inside=true, maintain waited for boss
  // proof there and the overlay click never pressed entry.
  function verifiedInsideTQ(scope){
    if(String(scope?.kind??'')!==STAGE_KIND||scope?.inside!==true)return false;
    const live=Number(W._C?._Mn?._Cn?.currentID),cur=Number(scope?.current);
    if(live>0&&cur>0&&live!==cur)return false;
    if(scope?.proof)return scope.proof!=='sticky';
    return tqBossProof(scope);
  }
  // Abigail 2026-12-27 explicit authorization: auto Thiên Quan ignores the
  // 01-parallel-actions panel lock and recent-input window. A false-locked
  // bot panel (live map 1002, panel 45, waiting_user_panel:45, presses 0)
  // parked the account outside the instance forever. Only this module's
  // stage entry/maintenance ignores the UI window; death, EVENT_PRIORITY,
  // ENTRY_POLICY.manual and scene leases still block, and every other
  // module keeps respecting __KVPV_USER_UI_UNTIL / __KVPV_PANEL_LOCK_UNTIL.
  function userUiBlockReason(manualForce=false){
    void manualForce;
    if(W._Ba?._rJ?._O$?.ins?.isDead===true)return 'waiting_user_or_revive';
    return null;
  }
  /* ---- [2] Cổng vào ải: proof, quyền vào, stage gate ---- */
  function stageGate(leaseOwner,settle=false,entry=false,scope=W.KVPV_FAR_SCOPE?.status?.()){
    const {m,wave,needed}=stageWave();
    if(!m){autoVuot.lastReason='no_stage_model';return null;}
    autoVuot.ware=Number.isFinite(wave)?wave:null;
    autoVuot.nativeAuto=m.auto===true;
    const deny=reason=>{autoVuot.lastReason=reason;return null;};
    const qf=questFirstGate();
    if(!qf.allow){clearStageAuto(qf.reason);return deny(qf.reason);}
    if(autoVuot.nativeAuto&&!entry)return deny('native_auto_on');
    if((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.stageAuto===false)return deny('manual_stage_auto_off');
    if(W.KVPV_DAILY?.tuVuotCanRun?.()===false)return deny('daily_tu_vuot_disabled');
    const idleBlock=tuVuotIdleYield();
    if(idleBlock)return deny(idleBlock===true?'evening_event_yield':idleBlock);
    if(W.KVPV_EVENT_PRIORITY?.hold?.()&&(entry||eventYieldHold()))return deny('event_hold');
    if(W.KVPV_ENTRY_POLICY?.manual===true)return deny('manual_entry_policy');
    const uiBlock=userUiBlockReason(entry&&Date.now()<autoVuot.manualForceUntil);
    if(uiBlock)return deny(uiBlock);
    autoVuot.ready=tuVuotWaveReady(wave,needed);
    // The 3-wave gate only protects the in-stage "vượt" press. Entering from
    // the common scene must never depend on the saved wave counter: after a
    // death or a level reset the counter is 1 and a gated entry would leave the
    // account parked outside forever.
    if(!autoVuot.ready&&!entry)return deny('waiting_3_waves');
    // Inside the instance the native client refuses challenge() while
    // isInMission is still true, so a press with no monster on the field only
    // spams "Trong phó bản không thể đổi sang phó bản khác". Wait for the wave
    // to spawn, or let 09-modes leave a frozen instance, instead of writing the
    // native auto flag every 5 s.
    //
    // `ready` only means ">=3 waves", not "stage finished". An empty scene that
    // has already reached the stage's OWN wave count will never spawn again, so
    // the two cases need different owners: a missing wave is ours to wait out,
    // a finished-but-empty instance is 09-modes' to exit.
    //
    // Pressing the second case is not just useless, it is what caused the
    // freeze. `pressStageAuto` writes the native flag, and
    // `09-modes.frozenStageExit` refuses to act while `model.auto===true`
    // (that guard exists so a self-driving stage is never yanked away), so the
    // press re-armed the one flag that blocked the only path that could move
    // the level. Measured on the clone account: map 2996, ware 3/3, 0 monsters,
    // isInMission true, `auto` true, both `stageGate` (`native_auto_on`) and the
    // exit (`model.auto===true`) refusing for minutes.
    const stage=W._Ba?._$a?._yo?.ins;
    const alive=liveMonsters();
    const stageComplete=Number.isFinite(needed)&&needed>0&&Number(wave)>=Number(needed);
    if(!entry&&stage?.isInMission===true&&alive===0)return deny(stageComplete?'stage_complete_empty':'waiting_stage_spawn');
    // Live wave with no proven TQ boss: waiting for a spawn is the only safe
    // action. An auto press here cannot complete the stage and only locks the
    // exit path; 09-modes owns the stall if it persists.
    if(!entry&&!tqBossProof(scope))return deny('waiting_tianquan_boss_proof');
    // Settle holds the native auto write so the next in-stage boss
    // can spawn; it must not deny an explicit rank-1 entry order
    // (live 2026-12-26 07:54 click denied waiting_target_spawn,
    // then stage_auto holder, att 0). Auto entry/in-stage press
    // keeps the settle; manual entry presses now, direct challenge
    // in pressStageAuto does the entering.
    if(settle&&!tuVuotSettleElapsed(m.curLv,wave)&&
       !(entry&&Date.now()<autoVuot.manualForceUntil))
      return deny('waiting_target_spawn');
    const scene=W.KVPV?.core?.scene;
    const sceneReason=scene?.reason?.('stage',leaseOwner);
    if(sceneReason){
      // Live 2026-12-26 07:32: click 3/3, overlay thoáng scene_busy,
      // then force off att 0 exit 0. stageGate collapsed every holder
      // (combat owner farm/boss, daily job, reserved lease, event
      // reservation) into bare scene_busy, and a manual rank-1 order
      // waited behind lower-rank farm combat until its 120s window
      // expired silently. Manual entry preempts lower-rank holders;
      // event reservations and another stage owner still block, with
      // the holder named in the reason.
      const manualEntry=Date.now()<autoVuot.manualForceUntil;
      const preemptible=/^(daily job |reserved by (?!stage\/))/.test(String(sceneReason));
      if(manualEntry&&preemptible){
        autoVuot.manualScenePreempt=String(sceneReason);
        return {m,scene:null};
      }
      return deny('scene_busy:'+String(sceneReason));
    }
    if(scene?.acquire?.('stage',leaseOwner)===false)return deny('scene_lease_denied');
    return {m,scene};
  }
  // Live 2026-12-31 15:58 (tab 1423634228): on a 2990-2999 cycle map with
  // intoSce/_hut stuck at 2011 ('mapId:2011 is repeat'), clearStuckTqChallenge
  // cancels native _sgt at tick start, then pressStageAuto / maintainStageAuto
  // immediately call manager.challenge(2011) in the SAME tick and re-arm it,
  // sustaining 0 1 -> 重置死亡状态 0 -> 2011 1. A true-common map keeps its
  // normal entry path; any challenge whose target matches entryState().repeat
  // is blocked (stage-cycle or common origin).
  let lastRepeatBlockLog=0;
  function stuckRepeatChallenge(mapId){
    // Live 2026-12-31 22:00 VN (tab 1013971899): a 120s manual-force TQ
    // window re-armed challenge(2011) from true-common maps (1009/1001/
    // 7401) while entryState().repeat was still 2011, sustaining a ~7s
    // 2011 -> 0 1 -> 重置死亡状态 0 -> 2011 loop. repeat===mapId is the
    // client's own 'mapId:2011 is repeat' state regardless of live map,
    // so the old stage-cycle-only scope missed those common origins.
    const live=liveMapId();
    if(!(mapId>0)||entryState().repeat!==mapId)return false;
    autoVuot.repeatChallengeBlocked=(Number(autoVuot.repeatChallengeBlocked)||0)+1;
    const now=Date.now();
    if(now-lastRepeatBlockLog>=30000){
      lastRepeatBlockLog=now;
      try{console.info('[KVPV TQ] repeat_entry_challenge_blocked:'+mapId+' map='+live);}catch(_){}
    }
    return true;
  }
  function pressStageAuto(m,scene,counter,reason,entry=false){
    const qf=questFirstGate();
    if(!qf.allow){scene?.release?.('stage');clearStageAuto(qf.reason);return false;}
    let mapId=NaN;
    try{mapId=Number(W._ft?._h$?.ins?.getCfgByLv?.(m.curLv)?.[0]);}catch(_){}
    if(!Number.isFinite(mapId)||mapId<=0)mapId=Number(m._Vit?.[0]);
    if(stuckRepeatChallenge(mapId)){
      scene?.release?.('stage');autoVuot.lastReason='repeat_entry_challenge_blocked:'+mapId;return false;}
    // Manual entry preempts only the transient system exit/clear
    // stage-auto holder (02-scene-exit prio100 ttl60s): the exit-first
    // path itself creates that holder, then the entry press prio60 was
    // denied stage_auto_held_by_02-scene-exit and renewals could eat
    // the 120s window (live 2026-12-26 07:39). Event/activity/
    // manual-off holders still deny and retry/give up with holder.
    const manualEntry=Date.now()<autoVuot.manualForceUntil;
    // Native auto setter only challenges on the false->true transition
    // at curWare===needed (03 tuVuotIdle refuses when auto already on).
    // A stale auto=true from an earlier press/direct made every retry
    // press a same-value no-op. Entry press clears first, then writes
    // true: a real transition, plus the direct challenge below.
    if(entry&&m.auto===true){
      try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,
        {priority:60,ttlMs:30000,preemptSystemExit:manualEntry});}catch(_){}}
    const press=W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',true,
      {priority:60,ttlMs:30000,force:true,preemptSystemExit:manualEntry});
    if(press?.ok!==true){scene?.release?.('stage');autoVuot.lastReason=press?.reason??'native_write_error';return false;}
    if(manualEntry&&press.preempted)autoVuot.manualStagePreempt=String(press.preempted);
    // Native `_Eit()` only calls challenge(mapId) when curWare === cfg[2].
    // Entering from a common map after a reset can leave curWare below that
    // (live: 2/3), so the auto flag alone spins forever. Call the same native
    // challenge directly, under the stageGate leases/gates already acquired.
    //
    // The wave test is only correct for the in-stage "vượt" press. On the entry
    // path curWare belongs to the PREVIOUS stage, and a finished one (3/3) made
    // this branch skip the only call that actually enters the instance:
    // measured on actor ...941, common map 1002, curLv 5501, curWare 3/3,
    // entries 9, mapEntries 0 — `_Eit` never fired because the actor was not in
    // a stage scene, so the auto flag alone had nothing to drive. Entry must
    // always ask the client to enter.
    const {wave:w0,needed:n0}=stageWave();
    if(entry||!(Number.isFinite(n0)&&n0>0&&Number.isFinite(w0)&&w0>=n0)){
      const manager=W._Ba?._Co?._Dit?.ins;
      if(mapId>0&&typeof manager?.challenge==='function'){
        try{manager.challenge(mapId);autoVuot.directChallenges++;}
        catch(error){scene?.release?.('stage');autoVuot.lastReason='native_challenge_error';return false;}
      }
    }
    autoVuot[counter]++;autoVuot.lastAt=Date.now();autoVuot.nativeAuto=true;
    if(counter==='entries')autoVuot.entryArmed=true;
    tuVuotSettleClear();autoVuot.lastReason=reason;return true;
  }
  // Client truth: the native auto setter only challenges when written at
  // curWare === cfg[2]. Writing it earlier (entry) or having another module
  // clear it mid-wave therefore never advances the stage, and the live-wave
  // branch below used to return before any re-press. Maintain the flag while
  // monsters are alive: arm it below the final wave, rewrite it exactly once
  // per level|wave at equality after the settle, direct-challenge if the
  // counter somehow overshot needed (setter equality can never fire then).
  // Live 2026-12-22 18:37 VN: inside TQ, boss 100%, overlay ring 310, do.
  // maintainStageAuto returns true while monsters alive, so the no-target
  // latch clear below it in the tick was unreachable and farm-stall 30s in
  // far ring is soft-heal only. Watch real progress here: target HP drop,
  // target/wave/level change. 30s none => clear native auto latch (unblocks
  // frozen exit/re-press) + native re-select target, repeat per 30s window.
  // Boss HP really dropping resets the clock and is never interrupted.
  /* ---- [3] Tự Vượt: bấm auto, canh kẹt, giữ auto cuối ải ---- */
  function tqStallWatch(scope,m,alive,user){
    if(alive<=0){autoVuot.tqStall.key='';autoVuot.tqStall.progressAt=0;return false;}
    const now=Date.now(),target=user?.target;
    const hpArr=target?.property?.get?.('hp');
    const hp=Array.isArray(hpArr)?Number(hpArr[0]):NaN;
    const tid=target?String(target?.property?.get?.('id')??target?.id??'no-id'):'no-target';
    const key=[String(scope?.current??''),String(m?.curLv??''),String(m?.curWare??''),tid].join('/');
    const S=autoVuot.tqStall;
    if(S.key!==key){
      // Live 2026-12-23 08:11 VN still frozen: target id flicker (selectTar
      // thrash / no-target flips) changed the key every few seconds and
      // reset the progress clock forever, so neither recover ever fired.
      // A genuine kill changes target once; >=4 key changes in 30s with no
      // HP-drop evidence is thrash, not progress: keep the original clock.
      const waveKey=key.split('/').slice(0,3).join('/');
      if(S.waveKey!==waveKey){S.waveKey=waveKey;S.keyChanges=0;S.keyWindowAt=now;}
      if(now-Number(S.keyWindowAt||0)>30000){S.keyWindowAt=now;S.keyChanges=0;}
      S.keyChanges=(Number(S.keyChanges)||0)+1;
      S.key=key;S.bestHp=Number.isFinite(hp)?hp:null;S.softAt=0;
      if(S.keyChanges<4||!S.progressAt)S.progressAt=now;
      return false;}
    if(Number.isFinite(hp)&&(S.bestHp===null||hp<S.bestHp)){S.bestHp=hp;S.progressAt=now;S.softAt=0;S.suppressUntil=0;return false;}
    if(!S.progressAt){S.progressAt=now;return false;}
    // Live 2026-12-23 04:10 VN: inside TQ, no cast at all. The 30s hard
    // recover only cleared the auto latch + re-selected; if the combat mode
    // had stopped internally (yield/death/map change) nothing re-armed cast.
    // Soft stage at 15s no-progress: re-apply skill package + armTianQuan
    // (resets far watchdog, restarts map watcher) + native re-select. Harmless
    // on shield-phase bosses: no exit, no latch clear, HP-drop resets clock.
    const rearmCast=()=>{try{W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope?.effectiveKind??scope?.kind??STAGE_KIND,farStandoffGoal());}catch(_){}
      try{__getKVPV2()?.armTianQuan?.();}catch(_){}
      try{user?.selectTar?.(1,-1);}catch(_){}};
    if(now-S.progressAt>=15000&&now-S.softAt>=15000&&now-S.at>=30000){
      S.softAt=now;S.castRecovers++;rearmCast();
      autoVuot.lastReason='tq_cast_recover';
      __getKVPV9()?.diagnostics?.record?.({type:'tq_cast_recover',lv:Number(m?.curLv??0),wave:Number(m?.curWare??0),alive,hp:Number.isFinite(hp)?hp:null,at:now});
      return true;
    }
    if(now-S.progressAt<30000||now-S.at<30000)return false;
    S.at=now;S.progressAt=now;S.softAt=0;S.recovers++;S.suppressUntil=now+20000;rearmCast();
    if(m?.auto===true){try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}catch(_){}}
    autoVuot.nativeAuto=false;autoVuot.maintain.key='';
    try{user?.selectTar?.(1,-1);}catch(_){}
    autoVuot.lastReason='tq_stall_recover';
    __getKVPV9()?.diagnostics?.record?.({type:'tq_stall_recover',lv:Number(m?.curLv??0),wave:Number(m?.curWare??0),alive,hp:Number.isFinite(hp)?hp:null,at:now});
    return true;
  }
  function maintainStageAuto(scope){
    if(String(scope?.kind??'')!==STAGE_KIND||scope?.inside!==true)return false;
    // Event-first / idle-only: never re-arm/rewrite/challenge inside TQ
    // while an event or Daily job owns the actor.
    const idleBlock=tuVuotIdleYield();
    if(idleBlock){autoVuot.lastReason=idleBlock===true?'evening_event_yield':idleBlock;return true;}
    const {m,wave,needed}=stageWave();if(!m)return false;
    const alive=liveMonsters();
    const stallUser=W._Ba?._rJ?._O$?.ins;
    if(tqStallWatch(scope,m,alive,stallUser))return true;
    // Live 2026-12-23 14:47 VN Abigail asleep, TQ standing frozen: hard
    // recover cleared the native auto latch, but maintain re-armed it on
    // the very next tick (same owner/priority passes the stage-auto gate),
    // so 09 frozen-exit (blocked while model.auto) never got a window and
    // the stall looped forever. Hold re-arm 20s after hard recover; real
    // HP progress clears the window instantly in tqStallWatch.
    if(Date.now()<Number(autoVuot.tqStall.suppressUntil||0)){autoVuot.lastReason='tq_stall_exit_window';return true;}
    const qf=questFirstGate();
    if(!qf.allow){
      // Finish the current live wave with combat only: native auto is the
      // next-wave/entry trigger, so clear it now (before final/next) and
      // never rewrite/direct-challenge/heal tuVuot while blocked. With no
      // live target the tick's defer-exit path owns leaving.
      clearStageAuto(qf.reason);
      return alive>0;
    }
    if(alive===0)return false;
    if((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.stageAuto===false){autoVuot.lastReason='manual_stage_auto_off';return true;}
    if(eventYieldHold()||W.KVPV_ENTRY_POLICY?.manual===true)return false;
    // Abigail 2026-12-27: stall recovery follows the same panel-lock bypass
    // as stageGate so a false-locked panel cannot freeze a live TQ wave.
    if(stallUser?.isDead===true)return false;
    if(W.KVPV_DAILY?.tuVuotCanRun?.()===false){
      // Module 11 ON is the user's intent to auto-clear; a stale tuVuot lock
      // (62 stop / sessionStorage guard) must not veto it forever. Heal only a
      // real lock (stopped===true), never a plain enableTuVuot=false disable,
      // and never the 3-consecutive-failure lock (tvLock): calling
      // tuVuotStart() every 15s kept re-entering Tu Vuot (map 2011) and dying.
      const st=W.KVPV_DAILY?.tuVuotStatus?.(false);
      const failLock=/too_hard|Thất bại liên tiếp|Thử vào ải/.test(String(st?.reason??''));
      const staleLock=st?.locked===true&&!failLock;
      const now=Date.now();
      // 2026-12-29 live: healing a staleLock every 15s emitted
      // [TỰ VƯỢT] Da bat every ~15.8s after a manual give-up, re-arming
      // entry into an unproven 299x stage and dying in a loop. Honour the
      // bounded give-up backoff (entryBackoffUntil=now+120000) here too.
      if(staleLock&&now<Number(autoVuot.loop.entryBackoffUntil||0)){
        autoVuot.maintain.healBackoffSkips=(Number(autoVuot.maintain.healBackoffSkips)||0)+1;
      }else if(staleLock&&now-autoVuot.maintain.healAt>=15000){autoVuot.maintain.healAt=now;
        // questFirstGate() above already returned when blocked: this heal
        // can never resurrect Tự Vượt over unfinished quest work.
        try{W.KVPV_DAILY?.tuVuotStart?.();}catch(_){}}
      if(W.KVPV_DAILY?.tuVuotCanRun?.()===false){autoVuot.lastReason=failLock?'daily_tu_vuot_failure_lock':staleLock?'daily_tu_vuot_disabled':'daily_tu_vuot_off';return true;}
    }
    if(!Number.isFinite(needed)||needed<=0||!Number.isFinite(wave))return false;
    autoVuot.ware=wave;autoVuot.ready=tuVuotWaveReady(wave,needed);
    if(wave<needed){
      if(m.auto!==true){const arm=W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',true,{priority:60,ttlMs:30000,preemptSystemExit:Date.now()<autoVuot.manualForceUntil});if(arm?.ok!==true){autoVuot.lastReason=arm?.reason??'native_write_error';return true;}
        autoVuot.nativeAuto=true;autoVuot.lastReason='stage_auto_rearmed_wave';}
      else autoVuot.lastReason='stage_auto_maintained_wave';
      return true;
    }
    if(!tqBossProof(scope)){autoVuot.lastReason='waiting_tianquan_boss_proof';return true;}
    if(!tuVuotSettleElapsed(m.curLv,wave)){autoVuot.lastReason='waiting_target_spawn';return true;}
    const key=[String(m.curLv??''),String(wave)].join('|');
    if(autoVuot.maintain.key===key){autoVuot.lastReason='stage_auto_final_wave_armed';return true;}
    const clear=W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:60,ttlMs:30000});
    const rewrite=clear?.ok===true?W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',true,{priority:60,ttlMs:30000,force:true,preemptSystemExit:Date.now()<autoVuot.manualForceUntil}):clear;
    if(rewrite?.ok!==true){autoVuot.lastReason=rewrite?.reason??'native_write_error';return true;}
    autoVuot.maintain.key=key;autoVuot.maintain.rewrites++;
    autoVuot.nativeAuto=true;autoVuot.lastAt=Date.now();
    autoVuot.lastReason=wave>needed?'stage_auto_overshoot_challenge':'stage_auto_rewrite_final_wave';
    if(wave>needed){
      let mapId=NaN;
      try{mapId=Number(W._ft?._h$?.ins?.getCfgByLv?.(m.curLv)?.[0]);}catch(_){}
      if(!Number.isFinite(mapId)||mapId<=0)mapId=Number(m._Vit?.[0]);
      const manager=W._Ba?._Co?._Dit?.ins;
      if(!stuckRepeatChallenge(mapId)&&mapId>0&&typeof manager?.challenge==='function'){
        try{manager.challenge(mapId);autoVuot.directChallenges++;}catch(_){}
      }
    }
    tuVuotSettleClear();
    return true;
  }
  // Common-scene entry and in-map tự vượt use the same native stage-auto flag.
  // Sharing the gate keeps daily/event/manual/lease policy identical on both
  // paths; only the lease owner and status counter differ.
  // Native stage challenge() is refused while isInMission / inside a
  // foreign instance ("Trong pho ban khong the doi sang pho ban khac"),
  // silently: press counted, pending 30s, retry into the same refusal.
  // 03 tuVuotIdle only presses from common+not-mission; Linh Lung enters
  // via rqEtScene directly, which is why its overlay worked live
  // 2026-12-26 07:08 from the Vua Server boss map while TQ did not.
  // Manual TQ force therefore exits to the common scene first (native
  // checkEnterScene(0) in 02-scene stays final authority), then presses
  // in the same manualForce window. Bounded: 3 exits, 10s verify each.
  /* ---- [4] Helper vào ải: map / socket / entryState / panel ---- */
  function foreignInstance(){
    const scene=W._Ba?._$a?._yo?.ins;
    return scene?.isInMission===true||
      W._Ba?._$a?.SceneUtil?.isCommonScene!==true;
  }
  // Live 2026-12-26 08:26-08:29 build 14b1a4f87ac5: map
  // unknown_scene_2999_type_35 #2999 [common], direct
  // ReqEnterScene 2011 1 answered immediately 'mapId:2011 is
  // repeat', exit ReqEnterScene 0 1 did not clear it, CONTEXT
  // stayed 2999 into give-up. Client entry state (intoSce[0] /
  // controller last target _hut) still says 2011 while the live
  // map is a type-35/135 stage map the client calls common:
  // challenge/direct from there is a repeat refusal, never entry.
  // Manual entry therefore only presses from a verified
  // true-common map (common, non-mission, cfg type not 35/135),
  // exit-first until there, and a repeat entry state is reset by
  // re-entering the current true-common map itself (native
  // stuck-common recovery form) before direct retries.
  function liveMapId(scope){
    return Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;}
  function entryState(scope){
    const scene=W._Ba?._$a?._yo?.ins,rpc=W._Ba?._sst?._Cht?.inst;
    const live=liveMapId(scope);
    const entry=Number(scene?.intoSce?.[0])||0;
    const lastTarget=Number(rpc?._hut)||0;
    return {live:live||null,entry:entry||null,
      curSceneId:Number(scene?.curSceneId)||null,
      lastTarget:lastTarget||null,pending:rpc?._Wot===true,
      type:live?mapType(live):0,
      mission:scene?.isInMission===true,
      common:W._Ba?._$a?.SceneUtil?.isCommonScene===true,
      repeat:(entry>0&&entry!==live)?entry:
        (lastTarget>0&&lastTarget!==live&&
         (entry===lastTarget||!entry))?lastTarget:null};
  }
  // Live 2026-12-26 08:35-08:37: freeze on, trueCommon no, exit
  // rqEtScene(0,1) threw 'WebSocket not open' (native net send on a
  // closed socket W._v.ins), charged as a failed exit, throttle ate
  // the 120s window, give-up att 0 exit 0. 00-bot-manager reconnect
  // waits 20s closed + 60s cooldown -- too slow inside this window.
  // Manual rank-1 waits for socket open instead: bounded native
  // reconnect() every 10s, no failed-exit budget, reason names the
  // socket state; window expiry give-up carries it as cause.
  function socketState(){
    let rs=null;try{rs=W._v?.ins?.readyState??null;}catch(_){}
    return {readyState:rs,open:rs===1,
      reconnects:autoVuot.manualSocketReconnects};}
  function socketWait(){
    const st=socketState();
    if(st.readyState===null||st.open)return false;
    const now=Date.now();let sent=false;
    if(now-autoVuot.manualSocketReconnectAt>=10000){
      autoVuot.manualSocketReconnectAt=now;
      try{if(typeof W._v?.ins?.reconnect==='function'){
        W._v.ins.reconnect();autoVuot.manualSocketReconnects++;sent=true;}}catch(_){}}
    autoVuot.lastReason='manual_tq_exit_first_waiting:socket_closed:'+
      st.readyState+(sent?':reconnect_sent':'');
    autoVuot.manualLastDeny=autoVuot.lastReason;
    return true;}
  // Live 2026-12-26 10:01 build 60a0814097d3: landing 2994/common,
  // futile 2994, trueCommon yes, give-up
  // still_foreign_instance:2994/t0/mission/common. 2990-2999 are the
  // stage-cycle maps (00-far-scope: default common cycle, not TQ
  // instances); cfg type reads 0 there, so type!==35/135 alone called
  // 2994 verified true-common and press/direct challenged from a
  // mission scene the client refuses. Stage-cycle maps are never a
  // press origin, whatever type reads.
  function stageCycleMap(id){return id>=2990&&id<=2999;}
  function trueCommon(scope){
    const st=entryState(scope);
    return st.live>0&&st.common&&!st.mission&&
      st.type!==35&&st.type!==135&&!stageCycleMap(st.live);
  }
  // Native challenge() arms a 2s _sgt retry that re-sends cfg[0] even after
  // 'mapId:2011 is repeat'; on a 2990-2999 cycle map with intoSce/_hut stuck
  // at 2011 it self-sustains 2011 -> death -> 重置死亡状态 -> 2011 forever
  // (live 2026-12-30 23:00-23:44). Cancel only that exact stuck state.
  function clearStuckTqChallenge(scope){
    const live=liveMapId(scope),es=entryState(scope);
    // Live 2026-12-31 11:21-11:37: intoSce/_hut stuck at 2011 on a
    // verified-inside 2997/2998 stage map still answers
    // 'mapId:2011 is repeat' and native _sgt keeps re-sending 2011.
    // The old scope.inside===true exclusion left that exact retry alive.
    // Clear the stuck retry in both states, but only clear stage auto
    // when NOT inside a live fight (stage arbitration stays untouched).
    if(!(live>=2990&&live<=2999)||!(es.repeat>0))return false;
    const manager=W._Ba?._Co?._Dit?.ins,m=W._Ba?._Co?._Mo?.ins;
    try{if(manager&&typeof manager._sgt==='function')W.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
    if(scope?.inside!==true)try{if(m?.auto===true)W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:60,ttlMs:3000});}catch(_){}
    autoVuot.lastReason='stuck_tq_challenge_retry_cleared:'+live+':'+es.repeat;
    return true;
  }
  function repeatEntry(mapId,scope){
    if(!(mapId>0))return false;
    // Live 2026-12-26 10:27-10:30 build 798ec3477fcb: att 2 exit 2
    // direct 2/2 futile 2992 landing 2992/common/135 repeat:- yet
    // denied entry_state_reset_rejected, never entered. _hut (last
    // rqEtScene target) stays 2011 after a refused direct while
    // intoSce already updated to the live stage map, so head repeat
    // reads '-'; the old check treated stale _hut alone as repeat
    // state and reset by reentering the live map, which native
    // refuses (same-map repeat) -- reset_rejected loop, direct
    // 2011 never sent. Repeat is only the entryState.repeat the
    // head shows: intoSce=2011 (or _hut=2011 with intoSce absent/
    // matching), the state native answers 'mapId:2011 is repeat'.
    return entryState(scope).repeat===mapId;
  }
  // 03 tuVuotIdle also refuses in team; 11 never checked, so a team
  // refusal looked like a silent no-op. Report it; do not leave the
  // team (pair content owns it).
  function mapType(id){
    try{return Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7])||0;}catch(_){return 0;}}
  function inTeam(){
    try{return W._Ba?._cm?._q3t?.ins?.getHasTeams?.()===true;}catch(_){return false;}
  }
  // Cheap rank-1 signal for 43 farRingGate: while a manual TQ order
  // is in its window, armed Linh Lung/Phu Van sessions wait instead
  // of racing the exit-first path into their tower (live 2026-12-26
  // 07:44 exit_first_sent -> press_sent -> landed Linh Lung train).
  function publishManualForce(){
    W.__KVPV_TQ_MANUAL_FORCE_UNTIL=autoVuot.manualForceUntil;
    // Freeze signal for the same 120s window: 02-scene defers every
    // non-exit, non-big-event rqEtScene (farm/train/daily entry,
    // event-first still passes) and 43 farRingGate holds armed
    // Linh Lung/Phu Van, so farm map-hopping cannot re-land the
    // actor on a stage map between exit and direct entry.
    W.__KVPV_TQ_MANUAL_FREEZE_UNTIL=autoVuot.manualForceUntil;}
  // One pending-entry owner: every press/direct publishes UNTIL plus
  // FROM (the map it was sent from) together, every clear drops both.
  // 00-thienquan-scope entry_press proof requires current!==FROM, so
  // a refused press standing on its origin map can never read inside
  // (live 2026-12-26 10:14 overlay/scene dien dao qua lai).
  function setEntryPending(scope,kind='challenge'){
    autoVuot.loop.pendingEntryAt=Date.now();
    autoVuot.loop.pendingEntryKind=kind;
    autoVuot.loop.pendingEntryMap=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;
    W.__KVPV_TQ_ENTRY_PENDING_UNTIL=Date.now()+30000;
    W.__KVPV_TQ_ENTRY_PENDING_FROM=autoVuot.loop.pendingEntryMap;}
  function clearEntryPending(){
    autoVuot.loop.pendingEntryAt=0;autoVuot.loop.pendingEntryKind='';
    W.__KVPV_TQ_ENTRY_PENDING_UNTIL=0;
    W.__KVPV_TQ_ENTRY_PENDING_FROM=0;}
  // Inside-flip circuit breaker: verified-inside flipping >=4 times in
  // 30s is two owners (entry vs exit/maintain, or a false proof)
  // fighting over the actor. Stop entry/exit for 60s -- one owner,
  // hysteresis -- instead of dien dao qua lai; maintain inside a
  // verified stage keeps running, a manual overlay click is a fresh
  // order and resets the breaker in start().
  function noteInsideFlip(scope){
    const now=Date.now(),inside=verifiedInsideTQ(scope),F=autoVuot.flip;
    if(F.last!==null&&F.last!==inside){
      F.times=F.times.filter(t=>now-t<30000);F.times.push(now);
      if(F.times.length>=4&&now>=F.until){
        F.until=now+60000;F.trips++;F.times=[];
        autoVuot.loop.entryBackoffUntil=Math.max(autoVuot.loop.entryBackoffUntil,F.until);
        clearEntryPending();
        autoVuot.manualForceUntil=0;publishManualForce();
        autoVuot.manualRetryExitFirst=false;autoVuot.manualDirectNext=false;autoVuot.manualChallengeNext=false;
        autoVuot.manualGiveUpReason='tq_inside_flip_guard_backoff';
        autoVuot.lastReason='tq_inside_flip_guard_backoff';
        try{console?.warn?.('[KVPV TQ] inside flip guard: entry/exit paused 60s');}catch(_){}}}
    F.last=inside;
    return now<F.until;}
  // Abigail 2026-12-26 09:56: "no la tu vuot do, dung co vao panel
  // nay nua, dong lai di" -- Thien Quan is Tu Vuot (auto challenge /
  // direct entry); the native fc46 panel is never an entry path.
  // The old native-panel open/click flow (rounds 18-25) is removed:
  // exhaustion gives up loudly and the auto path retries after
  // backoff. If the panel is open anyway (stale build, native
  // replay, another module), close it every tick.
  function closeNativeTqPanel(){
    const mgr=W.KVPV_NATIVE?.panelManager?.()??W._j?.ins??W.window_WinMgr??null;
    let panelId=0;
    try{panelId=Number(W._Sa?.getWindowCfgByFcId?.(46)?.[0])||0;}catch(_){}
    autoVuot.nativePanelId=panelId;
    const open=panelId>0&&mgr?.isOpened?.(panelId)===true;
    autoVuot.nativePanelOpen=open;
    if(!open)return false;
    try{mgr.close?.(panelId);}catch(_){}
    autoVuot.nativePanelCloses++;
    autoVuot.nativePanelLastCloseAt=Date.now();
    autoVuot.nativePanelOpen=mgr?.isOpened?.(panelId)===true;
    return true;}
  // A sent press is not entry. Rejection evidence: landed inside a
  // different far ring, or no verified TQ inside 10s after a manual
  // press (native challenge refused silently in an instance).
  // Retry exit-first in the same window, bound by the 3-press
  // attempt count; give up loudly with the condition named.
  /* ---- [5] Vào tay: từ chối bấm, exit-first, vào từ map thường ---- */
  function manualPressRejected(cond){
    // Preserve the named reject cond: exit-first/direct routing in
    // the same tick overwrites lastReason/lastDeny, and the live
    // give-up was the only place still_foreign ever surfaced.
    const pendingKind=autoVuot.loop.pendingEntryKind;
    clearEntryPending();
    autoVuot.entryArmed=false;
    if(Date.now()>=autoVuot.manualForceUntil){
      autoVuot.loop.entryBackoffUntil=Date.now()+30000;
      autoVuot.lastReason='entry_rejected:'+cond;return false;}
    if(autoVuot.manualForceAttempts<3){
      // Live 2026-12-26 08:04-08:07: press from landing 2993/common
      // rejected no_verified_entry, forced exit-first then exited 5x
      // from that common map with no map change into give-up. 2993 is
      // a type-35 stage map the client calls common (Eruda 25/12 TQ
      // inside map 2993); exit checkEnterScene(0) from common goes
      // nowhere. Once an exit proves futile on this map, retry is a
      // bounded re-press from common, never another exit.
      const cur=Number(W._C?._Mn?._Cn?.currentID)||0;
      // Live 2026-12-26 08:09-08:12: challenge press from common
      // stage maps (2993/t35, 2996/t135) rejected no_verified_entry
      // all 3 attempts, att 3 exit 4 give-up. Native challenge(2011)
      // is not the entry path from those maps. Linh Lung/Phu Van
      // enter via rqEtScene(sceneId,floor) directly; TQ direct entry
      // is rqEtScene(cfg[0]=2011,curLv), same cfg pressStageAuto
      // already reads. One direct attempt per manual window, then
      // exit-first/re-press bounds as before.
      // Live 2026-12-26 08:15-08:18: build 23d11312409f, landing
      // 1007/common, att 3 exit 2 giveUp no_verified_entry, direct
      // never seen. Farm map-hopping flips foreignInstance() between
      // press and the 10s reject tick, so cond arrived as
      // still_foreign_instance / foreign check failed and direct
      // never armed; exit-first then ate the window. A manual press
      // reject arms direct regardless of landing type/foreign flag.
      // Live 2026-12-26 10:05 build 8f96e689a185: direct sent from
      // futile stage 2997, then retry awaiting_map_change:2997 ->
      // exit_first_timeout give-up no_map_change:2997, att 2 exit 6.
      // The reject fell back to exit-first on the very map where exit
      // already proved it does not move, burning the failed-exit
      // budget while a third attempt was still unused. A reject on
      // the proven-futile map (or any stage-cycle map) re-arms direct
      // instead, whatever the cond prefix; bounded by attempts<3 and
      // the per-window re-arm cap in manualExitFirst.
      const onFutile=cur>0&&autoVuot.manualExit.futileMap===cur;
      // Abigail live 2026-12-26 10:47 "thien quan sao cu vao xong tu
      // thoat vay": a reject on a stage/futile map stays put and
      // backs off 5s before the next in-place entry attempt -- no
      // exit-enter dien dao. Common/foreign rejects keep their
      // immediate direct/exit-first routing.
      if(stageCycleMap(cur)||onFutile)
        autoVuot.manualEntryBackoffUntil=Date.now()+5000;
      // Live 2026-12-26 10:40-10:42 build b947dccc8d63: att 1 exit 3
      // direct 1/0 futile 2997, direct_entry_sent:2011:1:
      // from_futile_stage:2997, landing 2997/common/135, give-up
      // landed_stage_unverified:2997/t35/from2997. Direct sent FROM
      // the futile stage map itself: FROM===current, so entry_press
      // proof (real transition, or stack consumed) can never fire
      // for a silently refused direct -- proof is correct, the actor
      // is not inside. The bug is routing: this reject re-armed the
      // same direct (manualDirectTried reset on stage-cycle), so
      // attempts burned direct->direct->direct and the Tu Vuot
      // challenge press was never tried. Alternate entry kinds on
      // futile/stage-cycle: direct reject -> challenge press from
      // the futile map, challenge reject -> direct, att bound 3.
      if(pendingKind==='direct'&&(stageCycleMap(cur)||onFutile)&&
         (cond.startsWith('landed_stage_unverified')||
          cond==='no_verified_entry'||
          cond.startsWith('still_foreign_instance')||onFutile)){
        autoVuot.manualExit.futileMap=cur;
        autoVuot.manualExit.awaitingSince=0;
        autoVuot.manualRetryExitFirst=false;
        autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
        autoVuot.manualChallengeNext=true;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+
          '_retry_challenge_entry:'+cur;
      }else if((cond==='no_verified_entry'||
          cond.startsWith('still_foreign_instance')||
          cond.startsWith('landed_stage_unverified')||onFutile)&&
         (!autoVuot.manualDirectTried||stageCycleMap(cur)||onFutile)){
        if(stageCycleMap(cur)||onFutile){
          autoVuot.manualExit.futileMap=cur;
          autoVuot.manualExit.awaitingSince=0;
          autoVuot.manualDirectTried=false;
          autoVuot.manualDirectResets=0;
          autoVuot.manualDirectRejects=0;}
        autoVuot.manualRetryExitFirst=false;
        autoVuot.manualDirectNext=true;autoVuot.manualChallengeNext=false;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_direct_entry:'+cur;
      }else if(trueCommon()&&cur&&autoVuot.manualExit.futileMap===cur){
        autoVuot.manualRetryExitFirst=false;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_press:'+cur;
      }else{
        autoVuot.manualRetryExitFirst=true;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_exit_first';
      }
    }else{
      autoVuot.manualForceUntil=0;publishManualForce();
      autoVuot.manualChallengeNext=false;autoVuot.manualDirectNext=false;
      // No immediate auto re-press after manual give-up.
      autoVuot.loop.entryBackoffUntil=Date.now()+120000;
      autoVuot.manualGiveUpReason='manual_tq_press_rejected:'+cond+'_give_up'+
        (inTeam()?':in_team':'');
      autoVuot.lastReason=autoVuot.manualGiveUpReason;
    }
    autoVuot.manualLastDeny=autoVuot.lastReason;
    __getKVPV9()?.diagnostics?.record?.({type:'tq_manual_press_rejected',
      cond,attempts:autoVuot.manualForceAttempts,at:Date.now()});
    try{console?.warn?.('[KVPV TQ] press rejected: '+autoVuot.lastReason);}catch(_){}
    return true;
  }
  // Live 2026-12-26 10:17-10:19 build 08853d0ea825: overlay flip
  // fixed, click -> exit -> direct_entry_waiting_retry ->
  // awaiting_map_change:2996 -> give-up no_map_change:2996, att 1
  // exit 4 direct 1/3 futile 2996. Direct false/repeat/native-denied
  // rejects exhausted (3) and routed retryExitFirst even on the
  // proven-futile stage map; rearm cap had also been burned by
  // double-counting (press-reject + no-map + exit-first each ++), so
  // manualExitFirst fell through and exited the futile map again.
  // Direct exhaustion on a futile/stage-cycle map re-arms direct
  // (one counter, cap 3 cycles) or gives up loudly -- never exit.
  function directRejectExhausted(futileStage){
    if(autoVuot.manualDirectRejects<3)return;
    const cur=Number(W._C?._Mn?._Cn?.currentID)||0;
    if(futileStage||stageCycleMap(cur)||
       (cur&&autoVuot.manualExit.futileMap===cur)){
      if(cur)autoVuot.manualExit.futileMap=cur;
      autoVuot.manualExit.awaitingSince=0;
      autoVuot.manualRetryExitFirst=false;
      if(autoVuot.manualDirectRearms<3&&autoVuot.manualForceAttempts<3){
        autoVuot.manualDirectRearms++;
        autoVuot.manualDirectRejects=0;autoVuot.manualDirectResets=0;
        autoVuot.manualDirectTried=false;autoVuot.manualDirectNext=true;
        autoVuot.lastReason='manual_tq_direct_entry_waiting_retry';
        autoVuot.manualLastDeny=autoVuot.lastReason;return;}
      autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
      autoVuot.manualForceUntil=0;publishManualForce();
      autoVuot.loop.entryBackoffUntil=Date.now()+120000;
      autoVuot.manualGiveUpReason='manual_tq_direct_entry_rejected_give_up:'+
        (cur||'unknown')+(inTeam()?':in_team':'');
      autoVuot.lastReason=autoVuot.manualGiveUpReason;
      autoVuot.manualLastDeny=autoVuot.lastReason;return;}
    autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
    autoVuot.manualRetryExitFirst=true;}
  // Thoát instance lạ trước khi vào Thiên Quan (exit-first) rồi bấm vào ải.
  function manualExitFirst(scope){
    // Live 2026-12-26 07:14: click on the Vua Server village map
    // (common-looking, non-mission) pressed challenge, server refused
    // silently, retry pressed the same spot. A rejected press proves
    // classification wrong: retry must exit-first regardless of the
    // common/mission flags (manualRetryExitFirst, set on pending
    // timeout). 02 exit() normally refuses not_in_mission there, so
    // the manual rank-1 order carries tqManualForce; native
    // checkEnterScene(0) in 02 stays final authority.
    const forced=autoVuot.manualRetryExitFirst===true;
    // Verified inside TQ: absolutely no exit (Abigail 10:47). Death,
    // stage-complete and rank-1 event exits are owned elsewhere and
    // pass the 02 central hold; manual force ends here.
    if(verifiedInsideTQ(scope)){
      autoVuot.manualForceUntil=0;publishManualForce();
      autoVuot.manualRetryExitFirst=false;
      autoVuot.manualDirectNext=false;autoVuot.manualChallengeNext=false;
      autoVuot.manualExit.awaitingSince=0;
      autoVuot.lastReason='manual_tq_inside_verified_no_exit';
      return true;}
    // Stage maps the client calls common (2999/t35, 2996/t135) are
    // not a press/direct origin: exit until verified true-common.
    if(trueCommon(scope)&&!forced){
      // Exit landed verified common between ticks: record landing
      // before clearing awaiting, or panel never shows Dung Lu.
      const ex0=autoVuot.manualExit;
      if(ex0.awaitingSince){
        const cur0=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;
        if(cur0)ex0.landing={map:cur0,mission:false,common:true,type:mapType(cur0),trueCommon:true,at:Date.now()};
      }
      ex0.awaitingSince=0;return false;}
    if(eventYieldHold()){autoVuot.lastReason='manual_tq_exit_first_denied:event_hold';return true;}
    if(W.KVPV_ENTRY_POLICY?.manual===true){autoVuot.lastReason='manual_tq_exit_first_denied:manual_entry_policy';return true;}
    const uiBlock=userUiBlockReason(true);
    if(uiBlock){autoVuot.lastReason='manual_tq_exit_first_denied:'+uiBlock;return true;}
    if(socketWait())return true;
    const now=Date.now(),ex=autoVuot.manualExit;
    const cur=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;
    // Direct armed from a futile stage map owns the tick: exit here
    // already proved it does not move the map (live 08:42 below).
    if((autoVuot.manualDirectNext||autoVuot.manualChallengeNext)&&cur&&ex.futileMap===cur)return false;
    // Live 2026-12-26 10:05 build 8f96e689a185: direct from futile
    // 2997 rejected/false-exhausted, retryExitFirst then exited the
    // same futile map again (awaiting_map_change:2997, exit 6) into
    // exit_first_timeout give-up att 2/3. Live 10:45-10:47 build
    // b552611d6180: click on stage map, exit 1, landing futile 2992,
    // direct rejected -- Abigail: "thien quan sao cu vao xong tu
    // thoat vay". Exit from a stage-cycle map (2990-2999) only ever
    // lands on another stage map or does not move; futileMap reset
    // per click made every click pay that exit again. Never exit
    // from stage-cycle/futile: mark futile immediately and enter in
    // place (direct/challenge alternate, att bound 3, reject
    // backoff in manualPressRejected).
    if(cur&&(stageCycleMap(cur)||ex.futileMap===cur)){
      ex.futileMap=cur;
      if(autoVuot.manualForceAttempts>=3||autoVuot.manualDirectRearms>=3){
        ex.awaitingSince=0;autoVuot.manualRetryExitFirst=false;
        autoVuot.manualDirectNext=false;autoVuot.manualChallengeNext=false;
        autoVuot.manualDirectTried=true;
        autoVuot.manualForceUntil=0;publishManualForce();
        autoVuot.loop.entryBackoffUntil=Date.now()+120000;
        autoVuot.manualGiveUpReason='manual_tq_direct_entry_rejected_give_up:'+cur+
          (inTeam()?':in_team':'');
        autoVuot.lastReason=autoVuot.manualGiveUpReason;
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      ex.awaitingSince=0;autoVuot.manualRetryExitFirst=false;
      if(autoVuot.manualDirectNext||autoVuot.manualChallengeNext)return false;
      if(now-autoVuot.manualDirectLastAt<3000&&
         autoVuot.manualDirectRejects>0){
        autoVuot.lastReason='manual_tq_direct_entry_waiting_retry';
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      if(autoVuot.manualDirectTried||autoVuot.manualForceAttempts>0)
        autoVuot.manualDirectRearms++;
      autoVuot.manualDirectTried=false;autoVuot.manualDirectResets=0;
      autoVuot.manualDirectRejects=0;autoVuot.manualDirectNext=true;
      autoVuot.lastReason='manual_tq_exit_futile_rearm_direct:'+cur;
      autoVuot.manualLastDeny=autoVuot.lastReason;
      return false;}
    // Live 2026-12-26 07:40-07:41 chain: waiting_user_panel ->
    // stage_auto_held_by_02-scene-exit -> manual_tq_exit_first_waiting
    // -> entry_pending -> manual_tq_exit_first_timeout_give_up, no real
    // exit/entry. Two flaws: waiting hid its condition (awaiting map
    // change vs 3s send throttle), and ex.count charged EVERY exit
    // sent, including exits that moved the map and presses that were
    // sent, so farm map-hopping + a rejected press ate all 3 exits.
    // Count only failed exits (denied, or 10s awaiting with no map
    // change); map-change progress and a sent press reset the count.
    // The 120s window + 3-press bound still cap the loop.
    if(ex.awaitingSince&&cur&&cur!==ex.fromMap){
      // Map change alone is not progress: live 2026-12-26 07:44 the
      // exit landed in Linh Lung train (armed session raced entry),
      // this returned false and enterFromCommon pressed challenge
      // inside that instance. Only a verified common/non-mission
      // landing counts; a foreign landing is a failed exit, retry.
      // Record the landing (map/mission/common) so panel head names
      // where each exit actually went: live 08:00 press moved to
      // Dung Lu Thanh, exits then cycled foreign boss maps att 2
      // exit 8 with no landing evidence to diagnose from.
      ex.landing={map:cur,mission:W._Ba?._$a?._yo?.ins?.isInMission===true,
        common:W._Ba?._$a?.SceneUtil?.isCommonScene===true,type:mapType(cur),
        trueCommon:trueCommon(scope),at:now};
      if(trueCommon(scope)){
        ex.awaitingSince=0;ex.count=0;autoVuot.manualRetryExitFirst=false;return false;}
      ex.awaitingSince=0;ex.count++;
      autoVuot.lastReason='manual_tq_exit_first_landed_foreign_instance:'+cur;
      autoVuot.manualLastDeny=autoVuot.lastReason;
    }
    if(ex.awaitingSince&&now-ex.awaitingSince<10000){
      autoVuot.lastReason='manual_tq_exit_first_waiting:awaiting_map_change:'+ex.fromMap;return true;}
    if(ex.awaitingSince){ex.awaitingSince=0;
      // Forced exit from a verified common map that does not move
      // proves exit futile here (live 08:07 landing 2993/common,
      // exit 5 no_map_change give-up, att 1): route to a bounded
      // re-press from common this same tick instead of repeating
      // the exit into the failed-exit budget.
      if(forced&&trueCommon(scope)){
        ex.futileMap=ex.fromMap;
        ex.landing={map:ex.fromMap,mission:false,common:true,
          type:mapType(ex.fromMap),trueCommon:true,at:now};
        autoVuot.manualRetryExitFirst=false;
        autoVuot.lastReason='manual_tq_exit_first_no_map_change:'+
          ex.fromMap+'_retry_press';
        autoVuot.manualLastDeny=autoVuot.lastReason;
        return false;
      }
      // Live 2026-12-26 08:39-08:42: build 4ac728987089 socket:open
      // trueCommon:no, exit_first_sent -> awaiting_map_change:2999
      // -> give_up no_map_change:2999, att 0 exit 3 direct 0/0,
      // landing 2999/common/135. Exit from a stage map the client
      // calls common (t35/t135) does not move the map, and direct
      // waiting for a true-common landing that never comes burns
      // the window on exits. A no-change exit here proves futile:
      // arm direct entry from this stage map the same tick (repeat
      // state resets by reentering it, see enterFromCommon),
      // bounded by the 3-attempt / 3-reject direct bounds.
      const futileType=mapType(ex.fromMap);
      if(cur===ex.fromMap&&(futileType===35||futileType===135||stageCycleMap(ex.fromMap))&&
         autoVuot.manualForceAttempts<3){
        ex.futileMap=ex.fromMap;
        autoVuot.manualDirectRejects=0;
        ex.landing={map:ex.fromMap,
          mission:W._Ba?._$a?._yo?.ins?.isInMission===true,
          common:W._Ba?._$a?.SceneUtil?.isCommonScene===true,
          type:futileType,trueCommon:false,at:now};
        autoVuot.manualRetryExitFirst=false;
        autoVuot.manualDirectNext=true;
        autoVuot.lastReason='manual_tq_exit_first_no_map_change:'+
          ex.fromMap+'_retry_direct_entry';
        autoVuot.manualLastDeny=autoVuot.lastReason;
        return false;
      }
      ex.count++;
      // Name the no-change map as the cause: the waiting reason must
      // not become the give-up cause (live 08:01 giveUp ended
      // :awaiting_map_change with the real landing unknown).
      autoVuot.manualLastDeny='manual_tq_exit_first_no_map_change:'+ex.fromMap;}
    if(ex.count>=3){
      autoVuot.manualForceUntil=0;ex.awaitingSince=0;autoVuot.manualRetryExitFirst=false;
      // Give up naming the last real cause (denied:<reason> /
      // landed_foreign / waiting_user_panel:<ids>), not a bare
      // timeout: live 07:51 the overlay showed only
      // exit_first_timeout_give_up after a panel-lock chain.
      autoVuot.lastReason='manual_tq_exit_first_timeout_give_up'+
        (autoVuot.manualLastDeny?':'+autoVuot.manualLastDeny:'');
      autoVuot.manualGiveUpReason=autoVuot.lastReason;
      __getKVPV9()?.diagnostics?.record?.({type:'tq_manual_exit_first_timeout',exits:ex.count,map:cur,at:now});
      try{console?.warn?.('[KVPV TQ] exit-first failed 3x, giving up manual force');}catch(_){}
      return true;
    }
    if(now-ex.lastAt<3000){
      autoVuot.lastReason='manual_tq_exit_first_waiting:exit_throttle'+
        (/landed_foreign/.test(autoVuot.manualLastDeny)?'_after_landed_foreign':'');
      return true;}
    ex.lastAt=now;ex.fromMap=cur;
    const exit=W.KVPV_SCENE_ENTRY_GUARD?.exit?.('tq_manual_force_exit_first',{tqManualForce:true});
    if(exit?.ok===true){ex.awaitingSince=now;ex.sent=(ex.sent||0)+1;
      autoVuot.lastReason=forced?'manual_tq_retry_exit_first_sent':'manual_tq_exit_first_sent';}
    else if(/WebSocket not open/.test(String(exit?.reason||''))){
      // Socket died between the state check and the native send:
      // nothing was sent, same wait as socketWait, no budget eaten.
      ex.awaitingSince=0;ex.lastAt=0;
      autoVuot.manualSocketReconnectAt=0;socketWait();
      if(!/socket_closed/.test(autoVuot.lastReason)){
        autoVuot.lastReason='manual_tq_exit_first_waiting:socket_closed:error';
        autoVuot.manualLastDeny=autoVuot.lastReason;}}
    else if(exit?.reason==='native_throttled'){
      // Native rqEtScene pending gate (500ms/3s/20s in-flight) dropped
      // the request: nothing was sent, so it must not eat the failed-
      // exit budget (live 08:00 denied:native_throttled inside an
      // att 2 exit 8 give-up chain). Wait out the 3s send throttle
      // and retry; the 120s window expiry still bounds it loudly.
      ex.awaitingSince=0;
      autoVuot.lastReason='manual_tq_exit_first_waiting:native_throttled';}
    else{ex.awaitingSince=0;ex.count++;
      autoVuot.lastReason='manual_tq_exit_first_denied:'+String(exit?.reason||'exit_unavailable');}
    __getKVPV9()?.diagnostics?.record?.({type:'tq_manual_exit_first',
      ok:exit?.ok===true,reason:String(exit?.reason||''),exits:ex.count,map:cur,forced,at:now});
    return true;
  }

  // Vào Thiên Quan từ map thường (cổng chờ đủ 3 stack, chống lặp map).
  function enterFromCommon(scope){
    const manualForce=Date.now()<autoVuot.manualForceUntil&&!verifiedInsideTQ(scope);
    if((scope?.inside===true||FAR_SCOPES.includes(String(scope?.kind??'')))&&!manualForce)return false;
    if(autoVuot.loop.pendingEntryAt){autoVuot.lastReason='entry_pending';return false;}
    if(Date.now()<autoVuot.loop.entryBackoffUntil){autoVuot.lastReason='entry_backoff';return false;}
    if(Date.now()<autoVuot.flip.until){autoVuot.lastReason='tq_inside_flip_guard_backoff';return false;}
    // Press only from verified common/non-mission. A manual press
    // inside a foreign instance is refused silently by the client;
    // route back through exit-first instead of sending it.
    if(manualForce&&!trueCommon(scope)&&!autoVuot.manualDirectNext&&!autoVuot.manualChallengeNext){
      autoVuot.manualRetryExitFirst=true;
      autoVuot.lastReason='manual_tq_press_rejected:not_true_common:'+
        liveMapId(scope)+'/t'+mapType(liveMapId(scope));
      autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
    // Auto TQ entry from a 2990-2999 stage-cycle map (client calls it
    // [common], intoSce/_hut stuck at 2011) answers 'mapId:2011 is repeat'.
    // Manual path already requires trueCommon(); auto path must obey the
    // same invariant or it keeps pressing challenge from the stage map.
    if(!manualForce&&!trueCommon(scope)){
      autoVuot.lastReason='auto_tq_waiting_true_common:'+
        liveMapId(scope)+'/t'+mapType(liveMapId(scope));
      return false;}
    const gate=stageGate('tq-auto-entry',true,true,scope);
    if(!gate)return false;
    if(!manualForce){
      // Auto entry from a stage-cycle map (2999/t35 [common]) with a stuck
      // repeat entry state (intoSce/_hut=2011 while live=299x): every
      // challenge answers 'mapId:2011 is repeat', the pending window burns
      // 30s and the actor keeps fighting common mobs at ~82-109 (áp sát).
      // Reset the entry state once by re-entering the live map itself (the
      // same native stuck-common recovery the manual path uses), then let
      // the next tick press entry again.
      let cfgMap=NaN;
      try{cfgMap=Number(W._ft?._h$?.ins?.getCfgByLv?.(gate.m.curLv)?.[0]);}catch(_){}
      if(!Number.isFinite(cfgMap)||cfgMap<=0)cfgMap=Number(gate.m._Vit?.[0]);
      const live=liveMapId(scope);
      const liveType=mapType(live);
      const stageMap=stageCycleMap(live)||liveType===35||liveType===135;
      const repeat=cfgMap>0&&repeatEntry(cfgMap,scope);
      // Reset once per live map before challenging from a stage-cycle map
      // (299x/t35 common) or when the client still reports a repeat entry
      // state. Without this the challenge answers 'mapId:2011 is repeat'
      // forever and the pending window burns 30s per retry.
      const needReset=(repeat||stageMap)&&autoVuot.autoEntryResetMap!==live;
      if(cfgMap>0&&live>0&&needReset){
        const now=Date.now();
        if(now-Number(autoVuot.autoEntryResetAt||0)>=3000){
          const rpc0=W._Ba?._sst?._Cht?.inst;
          let reset=false;
          if(typeof rpc0?.rqEtScene==='function'){
            autoVuot.autoEntryResetAt=now;autoVuot.autoEntryResets=(autoVuot.autoEntryResets||0)+1;
            try{reset=rpc0.rqEtScene(live,1);}catch(_){reset=false;}
          }
          autoVuot.autoEntryResetMap=reset?live:0;
          gate.scene?.release?.('stage');
          autoVuot.lastReason=reset?'tq_entry_state_reset:'+live+':repeat:'+cfgMap:
            'tq_entry_state_reset_rejected:'+live;
          return false;
        }
        gate.scene?.release?.('stage');
        autoVuot.lastReason='tq_entry_waiting_repeat_clear:'+cfgMap;
        return false;
      }
    }
    if(manualForce&&autoVuot.manualDirectNext){
      // Direct scene entry rqEtScene(sceneId,1): sceneId is the
      // stage cfg map 2011 (09-modes live proof: curSceneId 2011
      // inside TQ, instance maps are type-35 299x), arg2 is the
      // native mode 1 (exit form rqEtScene(0,1), arbiter default),
      // NOT curLv. Live 2026-12-26 08:20-08:22 direct
      // rqEtScene(2011,curLv) sent 2x rejects 0, never entered:
      // curLv is the server copy stage level (~9984), not a floor
      // arg like Linh Lung/Phu Van. Stage gate above already
      // applied event/scene/panel policy; 02 wrapper exempts this
      // scene from the manual-force hold.
      let mapId=NaN;
      try{mapId=Number(W._ft?._h$?.ins?.getCfgByLv?.(gate.m.curLv)?.[0]);}catch(_){}
      if(!Number.isFinite(mapId)||mapId<=0)mapId=Number(gate.m._Vit?.[0]);
      // rqEtScene(2011,1) bypasses 02's entry quota and
      // stuckRepeatChallenge (2011 is exempt). While the client still
      // reports repeat===2011, allow at most one direct send per manual
      // force window so repeated rejects cannot re-arm the 2011 loop.
      if(entryState(scope).repeat===mapId&&autoVuot.manualDirectEntries>0){
        gate.scene?.release?.('stage');
        autoVuot.manualDirectNext=false;autoVuot.manualRetryExitFirst=true;
        autoVuot.lastReason='manual_tq_direct_entry_repeat_guard:'+mapId;
        autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
      // Never direct from a stage map (2999/t35 live repeat refusal):
      // exit-first owns getting to verified true-common, direct
      // stays armed for the tick that lands there. Exception: an
      // exit that proved futile on this stage map (no map change,
      // live 08:42 landing 2999/common/135 att 0 exit 3) -- true-
      // common never comes, so direct sends from here instead.
      const futileStage=liveMapId(scope)>0&&
        autoVuot.manualExit.futileMap===liveMapId(scope);
      if(!trueCommon(scope)&&!futileStage){
        gate.scene?.release?.('stage');
        autoVuot.manualRetryExitFirst=true;
        autoVuot.lastReason='manual_tq_direct_entry_waiting_true_common:'+
          liveMapId(scope)+'/t'+mapType(liveMapId(scope));
        autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
      // Repeat entry state: intoSce/_hut still 2011, exit 0:1 never
      // cleared it (live 08:28). Reset once per window by
      // re-entering the current map itself (true-common, or the
      // futile stage map direct now sends from)
      // (02 hold exempts same-map reenter); verify next tick, a
      // still-repeat state is a named bounded reject, not a send
      // into 'mapId:2011 is repeat'.
      if(mapId>0&&repeatEntry(mapId,scope)){
        const rpc0=W._Ba?._sst?._Cht?.inst,live=liveMapId(scope);
        if(autoVuot.manualDirectResets<1&&live>0&&
           typeof rpc0?.rqEtScene==='function'){
          // Reset false = nothing sent (native pending gate), same
          // as direct false: space sends >=3s or 3 one-second ticks
          // burn every reject inside one throttle window.
          if(autoVuot.manualDirectRejects>0&&
             Date.now()-autoVuot.manualDirectLastAt<3000){
            gate.scene?.release?.('stage');
            autoVuot.lastReason='manual_tq_direct_entry_waiting_retry';
            autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
          let reset=false;autoVuot.manualDirectLastAt=Date.now();
          try{reset=rpc0.rqEtScene(live,1);}catch(_){reset=false;}
          gate.scene?.release?.('stage');
          if(reset===false){
            autoVuot.manualDirectRejects++;
            autoVuot.lastReason='manual_tq_entry_state_reset_rejected:'+live;
            autoVuot.manualLastDeny=autoVuot.lastReason;
            directRejectExhausted(futileStage);
            return false;}
          autoVuot.manualDirectResets++;
          autoVuot.manualEntryResetAt=Date.now();
          autoVuot.lastReason='manual_tq_entry_state_reset:'+live+
            ':repeat:'+mapId;
          autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
        gate.scene?.release?.('stage');
        if(Date.now()-autoVuot.manualEntryResetAt<3000||
           (autoVuot.manualDirectRejects>0&&
            Date.now()-autoVuot.manualDirectLastAt<3000)){
          autoVuot.lastReason='manual_tq_direct_entry_waiting_repeat_clear:'+mapId;
          autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
        autoVuot.manualDirectLastAt=Date.now();
        autoVuot.manualDirectRejects++;
        autoVuot.lastReason='manual_tq_direct_entry_repeat:'+mapId;
        autoVuot.manualLastDeny=autoVuot.lastReason;
        directRejectExhausted(futileStage);
        return false;}
      // Direct false = nothing sent (native pending gate throttle /
      // arbiter defer). Live 08:15-08:18 direct may have burned its
      // 3 rejects in 3 one-second ticks inside one throttle window
      // and routed exit-first invisibly. Space real sends >=3s;
      // waiting ticks do not count as rejects.
      if(autoVuot.manualDirectRejects>0&&
         Date.now()-autoVuot.manualDirectLastAt<3000){
        gate.scene?.release?.('stage');
        autoVuot.lastReason='manual_tq_direct_entry_waiting_retry';
        autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
      const rpc=W._Ba?._sst?._Cht?.inst;
      // Native panel flow refreshes copy data first (getCopyTianguan
      // read request TApr, TXUH reply updates level/wave); challenge
      // on stale copy data is refused silently. Once per window.
      if(!autoVuot.manualDirectRefreshed){
        autoVuot.manualDirectRefreshed=true;
        try{W._Ba?._Co?._Dit?.ins?.getCopyTianguan?.();}catch(_){}}
      autoVuot.manualDirectArgs=(mapId>0?mapId:'no_cfg')+':1';
      // Native authority pre-check, same gate challenge() dies on
      // (09-modes: refused by its own checkEnterScene gate while
      // isInMission). Explicit false is a named reject, not a send.
      let nativeAllowed;
      if(mapId>0&&typeof rpc?.checkEnterScene==='function'){
        try{nativeAllowed=rpc.checkEnterScene(mapId,false);}catch(_){nativeAllowed=undefined;}}
      let result=false;autoVuot.manualDirectLastAt=Date.now();
      if(nativeAllowed===false){
        // Live 2026-12-26 10:34-10:36 build 33bf3e6b3546: att 0
        // exit 1 direct 0/1/r2 futile 2993, direct_entry_rejected ->
        // direct_entry_native_denied:2011:1, never entered, panel
        // disabled. On a futile stage map checkEnterScene(2011) is
        // false by construction (actor still in the stage instance),
        // so counting it as a direct reject burned reject/rearm
        // cycles with att stuck at 0 and no entry ever sent. The
        // rqEtScene path is closed there; Tu Vuot is the native
        // challenge path -- clear/write stage auto (real transition)
        // + manager.challenge(cfg) via pressStageAuto. A silent
        // challenge refusal lands in the 10s pending reject, which
        // re-arms direct; attempts bound the cycle at 3. No fc46.
        autoVuot.manualLastDeny='manual_tq_direct_entry_native_denied:'+
          autoVuot.manualDirectArgs;
        if(futileStage&&autoVuot.manualForceAttempts<3){
          autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
          autoVuot.manualExit.awaitingSince=0;
          if(pressStageAuto(gate.m,gate.scene,'entries',
              'manual_tq_force_entry_press_sent:native_denied_direct:'+
              autoVuot.manualDirectArgs,true)){
            autoVuot.manualForceAttempts++;autoVuot.loop.enters++;
            setEntryPending(scope,'challenge');autoVuot.loop.lastAt=Date.now();
            return true;}
          autoVuot.manualDirectRejects++;
          directRejectExhausted(futileStage);
          return false;}
        gate.scene?.release?.('stage');
        autoVuot.manualDirectRejects++;
        autoVuot.lastReason=autoVuot.manualLastDeny;
        directRejectExhausted(futileStage);
        return false;
      }
      if(mapId>0&&typeof rpc?.rqEtScene==='function'){
        try{result=rpc.rqEtScene(mapId,1);}catch(_){result=false;}
      }
      gate.scene?.release?.('stage');
      if(result===false){
        // Nothing sent (native throttle / arbiter defer): retry next
        // tick without eating the attempt bound; 3 false in a row
        // routes back to exit-first so a misclassified instance
        // still gets the exit path.
        autoVuot.manualDirectRejects++;
        autoVuot.lastReason='manual_tq_direct_entry_rejected:'+autoVuot.manualDirectArgs;
        autoVuot.manualLastDeny=autoVuot.lastReason;
        directRejectExhausted(futileStage);
        return false;
      }
      autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
      // A sent direct owns entry now; a stale exit awaitingSince must
      // not resurrect awaiting_map_change after it (live 10:05).
      autoVuot.manualExit.awaitingSince=0;
      autoVuot.manualDirectEntries++;autoVuot.manualForceAttempts++;
      autoVuot.loop.enters++;setEntryPending(scope,'direct');
      autoVuot.loop.lastAt=Date.now();
      autoVuot.lastReason='manual_tq_direct_entry_sent:'+autoVuot.manualDirectArgs+
        (futileStage?':from_futile_stage:'+liveMapId(scope):'');
      return true;
    }
    const challengeRetry=manualForce&&autoVuot.manualChallengeNext===true;
    if(!pressStageAuto(gate.m,gate.scene,'entries',challengeRetry?
        'manual_tq_force_entry_press_sent:direct_rejected_challenge:'+liveMapId(scope):
        manualForce?'manual_tq_force_entry_press_sent':'entry_pressed',true))return false;
    if(manualForce)autoVuot.manualForceAttempts++;
    autoVuot.manualChallengeNext=false;
    autoVuot.loop.enters++;setEntryPending(scope,'challenge');autoVuot.loop.lastAt=Date.now();
    return true;
  }
  /* ---- [6] Vòng lặp autoVuotTick ---- */
  function autoVuotPendingEntry(scope){
    // Pending entry press unconfirmed for 30s is a failed entry, not a
    // wait: clear it so enterFromCommon can press again instead of the
    // stale press masking a stuck entry forever.
    if(!verifiedInsideTQ(scope)&&autoVuot.loop.pendingEntryAt&&
       Date.now()<autoVuot.manualForceUntil&&
       Date.now()-autoVuot.loop.pendingEntryAt>=10000){
      // Manual press unconfirmed 10s: rejected (silent native
      // refusal), not a 30s wait eating the 120s window.
      // Name the reject state: bare still_foreign_instance hid
      // whether the actor farm-hopped, landed on an unverified
      // stage map, or flipped mission/common after a click from
      // true-common (live 09:42 npClick:1007/t10/common ->
      // still_foreign_instance_give_up, no map named).
      const es=entryState(scope);
      manualPressRejected(
        (es.type===35||es.type===135||stageCycleMap(es.live)||
         (String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true))
          // Name origin + intoSce: landed after a real transition
          // (from!=live) vs refused standing on the origin map
          // (from==live) are different mechanisms with the same
          // bare cond (live 10:22-10:24 landed 2991/t35, repeat:-).
          ?'landed_stage_unverified:'+es.live+'/t'+es.type+
            '/from'+(autoVuot.loop.pendingEntryMap||0)+
            '/entry'+(es.entry||0)
          :foreignInstance()
            ?'still_foreign_instance:'+es.live+'/t'+es.type+
              (es.mission?'/mission':'')+(es.common?'/common':'/foreign')
            :'no_verified_entry');
    }
    if(!verifiedInsideTQ(scope)&&autoVuot.loop.pendingEntryAt&&Date.now()-autoVuot.loop.pendingEntryAt>=30000){
      clearEntryPending();autoVuot.autoEntryResetMap=0;autoVuot.loop.entryTimeouts++;
      // Repeated unconfirmed entries back off exponentially (30s,60s,
      // 120s... cap 300s) instead of pressing into a broken entry loop.
      // A manual overlay click bounds this differently: up to 3 forced
      // presses with no backoff, then give up loudly instead of silently.
      const wasManual=Date.now()<autoVuot.manualForceUntil;
      const manualRetry=wasManual&&autoVuot.manualForceAttempts<3;
      if(manualRetry)autoVuot.manualRetryExitFirst=true;
      autoVuot.loop.entryBackoffUntil=manualRetry?0:
        Date.now()+Math.min(300000,30000*Math.pow(2,autoVuot.loop.entryTimeouts-1));
      if(manualRetry)clearEntryBackoff();else persistEntryBackoff();
      if(!manualRetry&&Date.now()<autoVuot.manualForceUntil)autoVuot.manualForceUntil=0;
      autoVuot.entryArmed=false;
      if(wasManual&&!manualRetry)autoVuot.manualGiveUpReason='entry_pending_timeout:entry_rejected_give_up'+(inTeam()?':in_team':'');
      autoVuot.lastReason=manualRetry?'entry_pending_timeout_retry_manual:entry_rejected_exit_first':(wasManual?'entry_pending_timeout:entry_rejected_give_up':'entry_pending_timeout');
      __getKVPV9()?.diagnostics?.record?.({type:'tq_entry_pending_timeout',
        timeouts:autoVuot.loop.entryTimeouts,manualRetry,
        attempts:autoVuot.manualForceAttempts,at:Date.now()});
      try{console?.warn?.('[KVPV TQ] entry press unconfirmed 30s, '+
        (manualRetry?'retrying manual force':'backing off')+
        ' timeouts='+autoVuot.loop.entryTimeouts);}catch(_){}
    }
  }
  function autoVuotTick(scope=W.KVPV_FAR_SCOPE?.status?.()){
    publishManualForce();closeNativeTqPanel();
    autoVuot.lastReason='idle';autoVuot.ready=false;
    clearStuckTqChallenge(scope);
    if(!requested||W.__KVPV_UNIVERSAL_HALTED===true){autoVuot.lastReason='tq_not_requested';return;}
    // Chii 2026-12-26: TQ 1s timer chen Linh Lung/death-respawn. Inside
    // another far ring or dead (no manual force) the TQ timer stands down.
    if(Date.now()>=Number(autoVuot.manualForceUntil||0)&&
       (W._Ba?._rJ?._O$?.ins?.isDead===true||
        (scope?.inside===true&&['LINH_LUNG','PHU_VAN'].includes(String(scope.effectiveKind??scope.kind))))){
      autoVuot.lastReason='tq_timer_yield_other_far_or_dead';return;}
    // Dien dao breaker (live 10:14): while tripped and not verifiably
    // inside, no entry press, no exit-first, no maintain fight -- the
    // actor stands still under farm/combat ownership for 60s.
    if(noteInsideFlip(scope)&&!verifiedInsideTQ(scope)){
      autoVuot.lastReason='tq_inside_flip_guard_backoff';return;}
    // Track last live wave on EVERY tick, not only while quest gate is
    // blocked: gate flapping otherwise left lastLiveAt stale and the
    // quest_first exit fired seconds after real casting (live 09:29 VN).
    if(String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0)autoVuot.lastLiveAt=Date.now();
    // Event reservation / manual-entry policy owns the actor: TQ must yield.
    // The old singularity block below force-armed native stage auto with
    // priority 110 every tick even during a hold, overriding 62's pause and
    // re-challenging 2011 right after every exit (tug-of-war: no event entry).
    const stageYieldHold=eventYieldHold();
    const stageYieldManual=W.KVPV_ENTRY_POLICY?.manual===true;
    const stageYieldBusy=tuVuotIdleYield();
    if(String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0&&
       !stageYieldHold&&!stageYieldManual&&!stageYieldBusy&&!W._Ba?._rJ?._O$?.ins?.target){try{W._Ba._rJ._O$.ins.selectTar?.(1,-1);}catch(_){}}
    if(stageYieldHold||stageYieldManual||stageYieldBusy){
      const m=W._Ba?._Co?._Mo?.ins;
      if(m?.auto===true){try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:110,ttlMs:30000});}catch(_){}}
      autoVuot.lastReason=stageYieldHold?'event_hold_yield_stage_auto':stageYieldManual?'manual_entry_policy_yield':(stageYieldBusy===true?'evening_event_yield':stageYieldBusy);
    }
    // Singularity: native client casts. Keep stage auto ON and target
    // selected every tick; other paths clearing auto must not freeze cast.
    else if(W.KVPV_SINGULARITY!==0&&W.KVPV_SINGULARITY!==false&&String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0){
      const m=W._Ba?._Co?._Mo?.ins;
      if(m&&m.auto!==true){try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',true,{priority:110,ttlMs:30000,force:true});}catch(_){}}
      const u=W._Ba?._rJ?._O$?.ins;
      if(u&&!u.target){try{u.selectTar?.(1,-1);}catch(_){}}
      autoVuot.lastReason='singularity_native_auto';
    }
    const qfTick=questFirstGate();
    if(!qfTick.allow){
      const insideTQ=String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true;
      if(insideTQ&&liveMonsters()>0)autoVuot.lastLiveAt=Date.now();
      if(insideTQ&&liveMonsters()>0){
        // Finish current wave; maintainStageAuto clears native auto and
        // blocks final rewrite/next challenge. Combat stays armed.
        maintainStageAuto(scope);autoVuot.lastReason=qfTick.reason;return;
      }
      // Wave gaps read empty for a few seconds while casting/progressing:
      // only exit after 20s sustained empty, never right after a live wave.
      // Live 2026-12-23 06:42 VN TQ unstable: clearStageAuto ran BEFORE this
      // hold, so every wave gap cleared the native auto latch; the next
      // wave's curWare setter then could not challenge and frozen-exit
      // fired. Hold first, clear only once the hold has truly expired.
      if(insideTQ&&Date.now()-Number(autoVuot.lastLiveAt||0)<20000){autoVuot.lastReason='tq_hold_recent_live_wave';W.__KVPV_TQ_HOLD_UNTIL=Number(autoVuot.lastLiveAt||0)+20000;return;}
      // Outside, or inside at safe settle/no target: no entry, no next wave.
      clearStageAuto(qfTick.reason);
      if(insideTQ&&!verifiedInsideTQ(scope)&&
         Date.now()-questFirstExitAt>=15000){
        // A live wave is still a fight worth finishing; only exit when the
        // scene is empty (or the caller is truly idle).
        const aliveNow=liveMonsters();
        if(aliveNow>0){autoVuot.lastReason='quest_first_defer_live_wave';return;}
        questFirstExitAt=Date.now();
        const exit=W.KVPV_SCENE_ENTRY_GUARD?.exit?.('quest_first_defer');
        autoVuot.lastReason=exit?.ok===true?'quest_first_exit_sent':qfTick.reason;
      }
      return;
    }
    if(!questFirstArmed){
      // Gate just cleared (or first tick): arm combat/profile once. Module
      // stayed ON/requested the whole deferral; no manual restart needed.
      questFirstArmed=true;
      try{
        const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope?.effectiveKind??scope?.kind??STAGE_KIND,farStandoffGoal());
        if(applied?.applied!==false)__getKVPV2()?.armTianQuan?.();
      }catch(_){}
    }
    // One exit per real departure from a TQ instance. `wasInside` is the only
    // thing that can tell "we just left the stage" apart from "we were never in
    // it", which is what the loop counter has to report.
    // All three far rings are instances. Counting exits only for THIEN_QUAN
    // made Linh Lung / Phu Van report zero departures forever, so "entered but
    // never left" could not be told from "never entered". Track the scope key:
    // a direct TQ -> Linh Lung handoff is also one exit, not a missing one.
    const insideFar=FAR_SCOPES.includes(String(scope?.kind??''))&&scope?.inside===true;
    if(insideFar){
      // Press != entry (native dedupe/retry/mover wait): only a verified
      // inside scope confirms the pending entry press. An unverified
      // inside claim (generic boss map misread as TQ) must not confirm
      // or clear the pending press -- that was the 2026-12-26 no-op.
      if(autoVuot.loop.pendingEntryAt&&verifiedInsideTQ(scope)){autoVuot.loop.confirmedEnters++;autoVuot.lastLiveAt=Date.now();clearEntryPending();clearEntryBackoff();autoVuot.loop.entryTimeouts=0;autoVuot.loop.entryBackoffUntil=0;autoVuot.manualForceUntil=0;publishManualForce();autoVuot.manualRetryExitFirst=false;autoVuot.manualExit.awaitingSince=0;autoVuot.manualGiveUpReason='';autoVuot.autoEntryResetAt=0;autoVuot.autoEntryResets=0;autoVuot.autoEntryResetMap=0;}
      // Inside a DIFFERENT far ring after a TQ press is rejection,
      // not confirmation. Live 2026-12-26 07:44 this confirmed on
      // Linh Lung inside, cleared manualForce and reset attempts/
      // exit to 0, so panel read att 0 exit 0 after exit+press sent.
      else if(autoVuot.loop.pendingEntryAt&&String(scope.kind)!==STAGE_KIND){
        manualPressRejected('landed_'+String(scope.kind).toLowerCase());}
      if(autoVuot.loop.wasInside&&autoVuot.loop.insideKey&&autoVuot.loop.insideKey!==String(scope.kind)){
        autoVuot.loop.exits++;autoVuot.loop.scopeChanges++;autoVuot.loop.lastAt=Date.now();
      }
      autoVuot.loop.wasInside=true;autoVuot.loop.insideKey=String(scope.kind);
    }else if(autoVuot.loop.wasInside){
      autoVuot.loop.wasInside=false;autoVuot.loop.insideKey='';
      autoVuot.loop.exits++;autoVuot.loop.lastAt=Date.now();
    }
    autoVuotPendingEntry(scope);
    // Manual overlay click at full stack forces an entry press unless
    // verifiably inside real Thien Quan. Without this the tick fell
    // into maintainStageAuto on a misclassified boss map and waited
    // forever for stage-boss proof (live 2026-12-26 07:01).
    // Manual window expiry must give up loudly: live 07:32 the window
    // died behind scene_busy with att 0 exit 0 and no giveUpReason, so
    // panel/overlay showed force off with nothing to diagnose.
    if(autoVuot.manualForceUntil&&Date.now()>=autoVuot.manualForceUntil&&
       (!autoVuot.loop.pendingEntryAt||autoVuot.manualForceAttempts===0)&&
       !verifiedInsideTQ(scope)){
      // Stale auto pendingEntryAt (att 0, no manual press ever sent)
      // must not swallow the expiry: live 07:54 head force off att 0
      // with no giveUp after waiting_target_spawn/stage_auto denies.
      if(autoVuot.manualForceAttempts===0)clearEntryPending();
      autoVuot.manualForceUntil=0;
      autoVuot.manualGiveUpReason='manual_tq_force_window_expired:'+
        (autoVuot.manualLastDeny||autoVuot.lastReason||'unknown')+
        (inTeam()?':in_team':'');
      autoVuot.lastReason=autoVuot.manualGiveUpReason;
      try{console?.warn?.('[KVPV TQ] manual force window expired: '+autoVuot.manualGiveUpReason);}catch(_){}
    }
    if(Date.now()<autoVuot.manualForceUntil&&!verifiedInsideTQ(scope)){
      const {wave,needed}=stageWave();
      if(!tuVuotWaveReady(wave,needed)){
        autoVuot.lastReason='manual_tq_force_waiting_stack';
        autoVuot.manualLastDeny=autoVuot.lastReason;return;}
      if(tuVuotWaveReady(wave,needed)){
        if(autoVuot.loop.pendingEntryAt){
          // A sent press/click is landing: entry touches down on a
          // type-35 stage map (not true-common) before verified
          // inside/scope catches up, and exit-first here would exit
          // the actor straight back out of the entry it just made
          // (live 2026-12-26 09:37 click_sent -> retry exit_first ->
          // click_no_entry). Wait out the 10s pending window; the
          // reject path above owns what happens after it.
          autoVuot.lastReason='manual_tq_waiting_entry_pending';
          return;}
        if(Date.now()<autoVuot.manualEntryBackoffUntil){
          autoVuot.lastReason='manual_tq_entry_reject_backoff:'+
            Math.max(0,autoVuot.manualEntryBackoffUntil-Date.now());
          return;}
        // Direct armed on true-common: exit-first must not eat the
        // tick/window before rqEtScene sends (live 08:15). Direct
        // armed on a stage map: exit-first owns the tick until a
        // verified true-common landing (live 08:28 repeat refusal).
        if((!autoVuot.manualDirectNext||!trueCommon(scope))&&
           manualExitFirst(scope)){
          if(/denied|waiting/.test(autoVuot.lastReason)&&
             !/landed_foreign/.test(autoVuot.manualLastDeny))
            autoVuot.manualLastDeny=autoVuot.lastReason;
          return;}
        if(enterFromCommon(scope))return;
        if(autoVuot.lastReason!=='entry_pending'&&!autoVuot.lastReason.startsWith('manual_tq_press_rejected:')&&!autoVuot.lastReason.startsWith('manual_tq_direct_entry_'))
          autoVuot.lastReason='manual_tq_force_entry_denied:'+autoVuot.lastReason;
        // entry_pending is a wait state, not a cause: it must not
        // overwrite the last deny (live 07:49 head entry_pending
        // masked the waiting_user_panel chain before the click).
        if(autoVuot.lastReason!=='entry_pending')
          autoVuot.manualLastDeny=autoVuot.lastReason;
        return;
      }
    }
    if(scope?.inside!==true){
      if(enterFromCommon(scope))return;
      // A stale stage-auto flag outside the stage makes the native client
      // chase the nearest mob. It was observed pulling the actor from 68 to 0
      // distance and killing it after leaving a far-ring map. Keep auto only
      // for a fresh entry request; clear it when Daily has no stage to enter.
      const {m}=stageWave();
      if(m?.auto===true&&W.KVPV_DAILY?.tuVuotStatus?.()?.inStage!==true&&
         Date.now()-autoVuot.lastAt>30000){
        try{W.KVPV_STAGE_AUTO?.request?.(m,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
        catch(error){autoVuot.lastReason='stale_auto_clear_error';return;}
        autoVuot.nativeAuto=false;autoVuot.entryArmed=false;
        autoVuot.lastReason='stale_native_auto_cleared_outside';return;
      }
      if(autoVuot.lastReason==='idle')autoVuot.lastReason='not_tian_quan';return;
    }
    // The actor can sit on the Thiên Quan map with no live stage instance
    // (after an exit, a reload or a failed challenge). In that gap `curWare`
    // stays 0, no boss proof can ever appear and the in-stage wave gate denies
    // every press, so nothing re-enters: the actor just stands there. Reuse
    // the common-scene entry path with all of its settle/dead/UI/event/manual
    // gates. Do not arm entryArmed here: clearing auto on the next tick would
    // cancel the native challenge before it starts the stage.
    if(maintainStageAuto(scope))return;
    if(String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&
       W._Ba?._$a?._yo?.ins?.isInMission!==true){
      const mapModel=stageWave().m;
      // A LIVE wave also runs with isInMission false on this client. Measured in
      // Thiên Quan (map 2997): 14 monsters on the field, curWare 1/3, the caster
      // running at 12 casts/s - and this branch still treated it as "no live
      // stage instance". It re-entered the stage (mapEntries +1 and a direct
      // native challenge +1 every 10 s) and asked the common-scene exit to fire,
      // commonExits 10 -> 11 while 8 monsters were still alive. One successful
      // exit there throws away a stage that was being cleared. Only an EMPTY
      // instance is a missing stage; a populated one is left to 08 and the
      // native auto flag already set on it.
      if(liveMonsters()>0){
        autoVuot.lastReason='live_wave_no_mission_flag';
        return;
      }
      // Complete+empty with mission flag already false: hold auto through the
      // same grace so the server curLv setter can fire _Eit for next stage,
      // instead of denying on native_auto_on and clearing the trigger.
      {
        const {m:cm,wave:cw,needed:cn}=stageWave();
        if(cm?.auto===true&&Number.isFinite(cn)&&cn>0&&Number(cw)>=cn){
          const now=Date.now(),cid=[String(scope?.current??''),String(cm?.curLv??''),String(cw)].join('/');
          if(autoVuot.maintain.completeKey!==cid){autoVuot.maintain.completeKey=cid;autoVuot.maintain.completeSince=now;}
          if(now-autoVuot.maintain.completeSince<10000){autoVuot.lastReason='waiting_stage_complete_settle';return;}
        }
      }
      // A type-35 TQ instance can lose its native mission flag while the
      // client calls it a common scene. Writing `auto` then does nothing:
      // no wave advances and no boss proof can appear. Standoff long enough
      // to prove it is not a wave gap, then use the existing exit API with
      // the narrow commonStage allowance and let the normal OUTSIDE entry
      // path bring us back. Bounded by 60s cooldown and 02-scene's own gates.
      if(W._Ba?._$a?.SceneUtil?.isCommonScene===true&&!tqBossProof(scope)&&
         !verifiedInsideTQ(scope)){
        const now=Date.now();
        // Verify the commonStage exit the same way 09 verifies stage exits.
        // A request the client ACKs but ignores must escalate to the existing
        // throttled scene recovery instead of retrying exit every 60s.
        if(autoVuot.commonExit.verifyAt>0){
          if(now-autoVuot.commonExit.verifyAt<3000)return;
          const moved=String(scope?.current??'')!==String(autoVuot.commonExit.exitMap||'');
          const stillCommon=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
          autoVuot.commonExit.verifyAt=0;
          if(moved||!stillCommon){autoVuot.commonExit.recoverKey='';autoVuot.commonExit.since=0;return;}
          const stageKey=[String(scope?.current??''),String(mapModel?.curLv??''),
            String(mapModel?.curWare??'')].join('/');
          if(autoVuot.commonExit.recoverKey!==stageKey){
            autoVuot.commonExit.recoverKey=stageKey;autoVuot.commonExit.recovers++;
            const recovery=W.KVPV_SCENE_ENTRY_GUARD?.recover?.('tq_common_scene_stall_ignored');
            autoVuot.lastReason=recovery?.ok===true?'tq_common_scene_recover_sent':
              'tq_common_scene_recover_denied:'+String(recovery?.reason||'unknown');
            __getKVPV9()?.diagnostics?.record?.({type:'tq_common_scene_recover',
              ok:recovery?.ok===true,reason:String(recovery?.reason||''),at:now});
            // A refused recovery must not lock this stage forever.
            if(recovery?.ok!==true)autoVuot.commonExit.recoverKey='';
          }
          return;
        }
        if(!autoVuot.commonExit.since)autoVuot.commonExit.since=now;
        if(now-autoVuot.commonExit.since>=30000&&
           now-Number(autoVuot.commonExit.lastAt||0)>=60000){
          autoVuot.commonExit.lastAt=now;autoVuot.commonExit.count++;
          const result=W.KVPV_SCENE_ENTRY_GUARD?.exit?.('tq_common_scene_stall',{commonStage:true});
          autoVuot.lastReason=result?.ok===true?'tq_common_scene_exit_sent':
            'tq_common_scene_exit_denied:'+String(result?.reason||'unknown');
          __getKVPV9()?.diagnostics?.record?.({type:'tq_common_scene_exit',ok:result?.ok===true,
            reason:String(result?.reason||''),lv:Number(mapModel?.curLv??0),at:now});
          if(result?.ok===true){
            autoVuot.commonExit.since=0;autoVuot.commonExit.verifyAt=now;
            autoVuot.commonExit.exitMap=String(scope?.current??'');autoVuot.commonExit.recoverKey='';
          }
          return;
        }
      }else{autoVuot.commonExit.since=0;autoVuot.commonExit.verifyAt=0;autoVuot.commonExit.recoverKey='';}
      if(mapModel?.auto===true&&Date.now()-autoVuot.lastAt>TU_VUOT_SETTLE_MS){
        try{W.KVPV_STAGE_AUTO?.request?.(mapModel,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
        catch(error){autoVuot.lastReason='stale_map_auto_clear_error';return;}
        autoVuot.nativeAuto=false;autoVuot.lastReason='stale_map_auto_cleared';return;
      }
      const gate=stageGate('tq-auto-map-entry',true,true,scope);
      if(gate&&pressStageAuto(gate.m,gate.scene,'pressed','entry_pressed_from_stage_map',true)){
        // Count only a press that actually armed native entry. A refused
        // press (quest-first, native write/challenge error) used to inflate
        // mapEntries/loop.enters, so the loop counters claimed re-entry
        // progress while the actor never moved.
        autoVuot.mapEntries++;
        autoVuot.loop.enters++;setEntryPending(scope);autoVuot.loop.lastAt=Date.now();
      }
      return;
    }
    if(!FAR_SCOPES.includes(String(scope?.kind??''))){autoVuot.lastReason='not_far_ring';return;}
    // The entry press only arms the native challenge to get into the stage.
    // Disarm it once inside, otherwise it would fire again on the last wave
    // and skip the boss that just spawned.
    if(autoVuot.entryArmed){
      autoVuot.entryArmed=false;
      const entered=stageWave().m;
      if(entered?.auto===true&&String(scope?.kind??'')!==STAGE_KIND){
        try{W.KVPV_STAGE_AUTO?.request?.(entered,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
        catch(error){autoVuot.lastReason='entry_auto_clear_error';return;}
        autoVuot.nativeAuto=false;autoVuot.lastReason='entry_auto_disarmed';
      }
    }
    // Hand a finished-but-empty instance to 09-modes: `frozenStageExit` needs
    // `model.auto===false` and this flag is the only thing we ever set there.
    // Safe to clear without a dwell because `stageGate` no longer presses in
    // this state, so nothing re-arms it while the exit runs; a stage that is
    // merely between waves still has its monsters and is left alone.
    {
      const {m:sm,wave:sw,needed:sn}=stageWave();
      const salive=liveMonsters();
      const complete=Number.isFinite(sn)&&sn>0&&Number(sw)>=Number(sn);
      const noProof=!tqBossProof(scope)&&!autoVuot.entryArmed;
      const stageId=[String(scope?.current??''),String(sm?.curLv??''),String(sw)].join('/');
      // A finished, empty stage is the loop's unit of progress: count each
      // identity once, not once per second.
      if(salive===0&&complete&&autoVuot.loop.key!==stageId){
        autoVuot.loop.key=stageId;autoVuot.loop.stages++;autoVuot.loop.lastAt=Date.now();
      }
      if(sm?.auto===true&&salive===0&&complete){
        // Boss just died: the server may still fire curLv/curWare setters, and
        // _Eit needs auto=true at that moment to challenge the next stage.
        // Clearing immediately killed that trigger and left exit/re-enter as
        // the only path. Hold a short grace, then clear for frozen exit.
        const now=Date.now();
        if(autoVuot.maintain.completeKey!==stageId){autoVuot.maintain.completeKey=stageId;autoVuot.maintain.completeSince=now;}
        if(now-autoVuot.maintain.completeSince<10000){autoVuot.lastReason='waiting_stage_complete_settle';return;}
        try{W.KVPV_STAGE_AUTO?.request?.(sm,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
        catch(error){autoVuot.lastReason='frozen_auto_clear_error';return;}
        autoVuot.nativeAuto=false;autoVuot.lastReason='stale_native_auto_cleared_frozen';return;
      }
      if(sm?.auto===true&&salive>0&&noProof){
        try{W.KVPV_STAGE_AUTO?.request?.(sm,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
        catch(error){autoVuot.lastReason='frozen_auto_clear_error';return;}
        autoVuot.nativeAuto=false;
        autoVuot.lastReason='stale_native_auto_cleared_no_boss';return;
      }
      // The native auto flag is also the ONE gate that blocks
      // 09-modes.frozenStageExit (`model.auto===true`). We set it on every
      // entry and every press, so a stage that keeps a live monster but never
      // gets a target stays latched with nothing casting and nothing exiting:
      // measured on actor ...946, map 2991, curLv 9984, curWare 3/3, one boss
      // on the field (occ 229984 = expectedOcc), `target: null`,
      // farWatchdog.castAttempts 0, thCasts 6, recoveries 48, emptyMs 91 s.
      // `tqBossProof` was true there (it matches the boss CONFIG, not a live
      // target), so the no-proof clear above never fired and the account sat in
      // a deadlock that no watchdog could break. Release the latch once per
      // stage identity after a bounded no-target window; a later entry press
      // re-arms it, so a wave that really needs auto still gets it.
      if(String(scope?.kind??'')===STAGE_KIND){
        const latchTarget=W._Ba?._rJ?._O$?.ins?.target;
        if(sm?.auto===true&&salive>0&&(latchTarget==null||latchTarget.isValid===false)){
          const latchNow=Date.now();
          if(autoVuot.autoLatch.key!==stageId){autoVuot.autoLatch.key=stageId;autoVuot.autoLatch.since=latchNow;}
          else if(latchNow-autoVuot.autoLatch.since>=autoLatchMs()&&
                  latchNow-autoVuot.autoLatch.at>=autoLatchMs()){
            autoVuot.autoLatch.at=latchNow;autoVuot.autoLatch.clears++;
            try{W.KVPV_STAGE_AUTO?.request?.(sm,'11-auto-tianquan',false,{priority:60,ttlMs:30000});}
            catch(error){autoVuot.lastReason='auto_latch_clear_error';return;}
            autoVuot.nativeAuto=false;
            autoVuot.lastReason='auto_latch_cleared_no_target';
            __getKVPV9()?.diagnostics?.record?.({type:'tq_auto_latch_cleared',
              lv:Number(sm?.curLv??0),wave:Number(sw),alive:salive,at:latchNow});
            return;
          }
        }else{autoVuot.autoLatch.key='';autoVuot.autoLatch.since=0;}
      }
    }
    const gate=stageGate('tq-auto-vuot',true,false,scope);
    if(gate)pressStageAuto(gate.m,gate.scene,'pressed','pressed');
  }
  /* ---- [7] API công khai KVPV_TQ_AUTO_CONTROL + tự bật lại ---- */
  const control=Object.freeze({
    start(options={}){
      requested=true;armTimer();
      // An explicit click on the "Thiên Quan 3/3" overlay is user authorization
      // to re-arm Tu Vuot: clear the documented 3-failure tvLock via
      // tuVuotReset() so stageGate does not deny the manual force window with
      // daily_tu_vuot_disabled. Automatic restart/resume/health paths call
      // start() without manual and still preserve the failure lock.
      if(options?.manual===true&&W.KVPV_DAILY?.tuVuotCanRun?.()===false){
        try{W.KVPV_DAILY?.tuVuotReset?.();}catch(_){}
      }
      // Live 2026-12-25 18:55: clicking Thien Quan 3/3 changed nothing
      // for 60s -- a stale entry backoff/pending press from an earlier
      // failed entry silently ate the click. A manual click is a fresh
      // order: clear backoff and pending so entry presses now.
      if(options?.manual===true){autoVuot.loop.entryBackoffUntil=0;
        clearEntryBackoff();clearEntryPending();autoVuot.loop.entryTimeouts=0;
        autoVuot.flip.times=[];autoVuot.flip.until=0;autoVuot.flip.last=null;
        autoVuot.commonExit.since=0;
        // Click is a fresh order to enter unless verifiably inside real
        // Thien Quan (then it only re-arms; no re-entry spam). Force
        // window bounds silent-refusal retries to 3 presses / 120s.
        if(verifiedInsideTQ(W.KVPV_FAR_SCOPE?.status?.())){
          autoVuot.manualForceUntil=0;autoVuot.manualForceAttempts=0;
          autoVuot.lastReason='manual_tq_click_inside_verified';
        }else{
          autoVuot.manualForceUntil=Date.now()+120000;
          autoVuot.manualForceAttempts=0;autoVuot.manualRetryExitFirst=false;autoVuot.manualEntryBackoffUntil=0;
          autoVuot.manualDirectNext=false;autoVuot.manualChallengeNext=false;autoVuot.manualDirectTried=false;
          autoVuot.manualDirectEntries=0;autoVuot.manualDirectRejects=0;autoVuot.manualDirectRearms=0;autoVuot.manualDirectLastAt=0;
          autoVuot.manualDirectArgs='';autoVuot.manualDirectRefreshed=false;
          autoVuot.manualDirectResets=0;autoVuot.manualEntryResetAt=0;
          autoVuot.manualSocketReconnects=0;autoVuot.manualSocketReconnectAt=0;
          autoVuot.manualExit={count:0,sent:0,lastAt:0,fromMap:0,awaitingSince:0,landing:null,futileMap:0};autoVuot.manualGiveUpReason='';
          autoVuot.manualLastDeny='';autoVuot.manualScenePreempt='';
          autoVuot.manualPanelPreempt='';
          autoVuot.manualStagePreempt='';
          autoVuot.lastReason='manual_tq_force_entry';publishManualForce();
        }}
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:true,get distance(){return farStandoffGoal();},heal:false});
      const qf=questFirstGate();
      const scope0=W.KVPV_FAR_SCOPE?.status?.();
      const finishing=String(scope0?.kind??'')===STAGE_KIND&&scope0?.inside===true&&liveMonsters()>0;
      if(!qf.allow&&!finishing){
        // Keep module ON/requested and timer running; do not arm combat or
        // enter. autoVuotTick arms automatically once the gate clears.
        questFirstArmed=false;clearStageAuto(qf.reason);return;
      }
      try{
        const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope0?.effectiveKind??scope0?.kind??'THIEN_QUAN',farStandoffGoal());
        if(applied?.applied===false)throw Error('Far-ring skill package unavailable: '+applied.reason);
        __getKVPV2().armTianQuan();questFirstArmed=qf.allow;
        autoVuotTick();
      }catch(e){__getKVPV9()?.diagnostics?.record?.(e);console?.warn?.('[KVPV V1] Auto Thiên Quan:',String(e));}
    },
    stop(){
      requested=false;questFirstArmed=false;autoVuot.ready=false;autoVuot.entryArmed=false;
      tuVuotSettleClear();autoVuot.lastReason='tq_not_requested';stopTimer();
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,get distance(){return farStandoffGoal();},heal:false});
      const mode=__getKVPV2();
      if(typeof mode?.stop!=='function')throw Error('KVPV_MODE.stop is unavailable');
      return mode.stop('desktop_control_disabled');
    },
    status(){
      const raw=Number(W.__KVPV_TQ_AUTO_VUOT_SETTLE_MS);
      const settle=Number.isFinite(raw)&&raw>=0?raw:TU_VUOT_SETTLE_MS;
      const at=Number(W.__KVPV_AUTO_VUOT_READY_AT)||0;
      return {requested,goal:farStandoffGoal(),waveGate:TU_VUOT_WAVE_GATE,
        stack:(()=>{const s=stageWave();return {wave:Number.isFinite(s.wave)?s.wave:null,
          needed:Number.isFinite(s.needed)?s.needed:null,
          ready:tuVuotWaveReady(s.wave,s.needed)};})(),
        ware:autoVuot.ware,ready:autoVuot.ready,nativeAuto:autoVuot.nativeAuto,
        bossProof:tqBossProof(W.KVPV_FAR_SCOPE?.status?.()),
        verifiedInside:verifiedInsideTQ(W.KVPV_FAR_SCOPE?.status?.()),
        manualForce:{active:Date.now()<autoVuot.manualForceUntil,
          attempts:autoVuot.manualForceAttempts,inTeam:inTeam(),
          dead:W._Ba?._rJ?._O$?.ins?.isDead===true,
          panelLock:Date.now()<Number(W.__KVPV_PANEL_LOCK_UNTIL||0),
          panelLockIds:W.__KVPV_PANEL_LOCK_IDS??null,
          retryExitFirst:autoVuot.manualRetryExitFirst===true,
          directNext:autoVuot.manualDirectNext===true,
          challengeNext:autoVuot.manualChallengeNext===true,
          pendingKind:autoVuot.loop.pendingEntryKind||null,
          directEntries:autoVuot.manualDirectEntries,
          directRejects:autoVuot.manualDirectRejects,
          directRearms:autoVuot.manualDirectRearms,
          directTried:autoVuot.manualDirectTried===true,
          directArgs:autoVuot.manualDirectArgs||null,
          directResets:autoVuot.manualDirectResets,
          nativePanel:{disabled:true,
            open:autoVuot.nativePanelOpen===true,
            panelId:autoVuot.nativePanelId||null,
            closes:autoVuot.nativePanelCloses,
            lastCloseAt:autoVuot.nativePanelLastCloseAt||null},
          freeze:Date.now()<autoVuot.manualForceUntil,
          trueCommon:trueCommon(),
          entryState:entryState(),socket:socketState(),
          lastDeny:autoVuot.manualLastDeny||null,
          scenePreempt:autoVuot.manualScenePreempt||null,
          stagePreempt:autoVuot.manualStagePreempt||null,
          panelPreempt:autoVuot.manualPanelPreempt||null,
          giveUpReason:autoVuot.manualGiveUpReason||null,
          exitFirst:{count:autoVuot.manualExit.count,sent:autoVuot.manualExit.sent||0,
            awaiting:autoVuot.manualExit.awaitingSince>0,
            fromMap:autoVuot.manualExit.fromMap||null,
            futileMap:autoVuot.manualExit.futileMap||null,
            landing:autoVuot.manualExit.landing?{...autoVuot.manualExit.landing}:null},
          entryBackoffMs:Math.max(0,autoVuot.manualEntryBackoffUntil-Date.now()),remainingMs:Math.max(0,autoVuot.manualForceUntil-Date.now())},
        settleMs:settle,settleInMs:at?Math.max(0,settle-(Date.now()-at)):0,
        presses:autoVuot.pressed,entries:autoVuot.entries,mapEntries:autoVuot.mapEntries,directChallenges:autoVuot.directChallenges,commonExits:autoVuot.commonExit.count,commonRecovers:autoVuot.commonExit.recovers,lastPressAt:autoVuot.lastAt,
        loop:{stages:autoVuot.loop.stages,exits:autoVuot.loop.exits,scopeChanges:autoVuot.loop.scopeChanges||0,enters:autoVuot.loop.enters,confirmedEnters:autoVuot.loop.confirmedEnters,pendingEntryAgeMs:autoVuot.loop.pendingEntryAt?Date.now()-autoVuot.loop.pendingEntryAt:0,entryTimeouts:autoVuot.loop.entryTimeouts,entryBackoffRemainingMs:Math.max(0,autoVuot.loop.entryBackoffUntil-Date.now()),
          inside:autoVuot.loop.wasInside,insideKey:autoVuot.loop.insideKey||'',flipGuard:{remainingMs:Math.max(0,autoVuot.flip.until-Date.now()),trips:autoVuot.flip.trips,flips:autoVuot.flip.times.length},
          lastAt:autoVuot.loop.lastAt||null,stageKey:autoVuot.loop.key||null},
        maintain:{rewrites:autoVuot.maintain.rewrites,key:autoVuot.maintain.key||null,
          healBackoffSkips:autoVuot.maintain.healBackoffSkips||0},
        autoLatch:{clears:autoVuot.autoLatch.clears,ms:autoLatchMs(),
          heldMs:autoVuot.autoLatch.since>0?Date.now()-autoVuot.autoLatch.since:null,
          key:autoVuot.autoLatch.key||null},
        tqStall:{recovers:autoVuot.tqStall.recovers,castRecovers:autoVuot.tqStall.castRecovers,progressAgeMs:autoVuot.tqStall.progressAt?Date.now()-autoVuot.tqStall.progressAt:null,key:autoVuot.tqStall.key||null},
        questFirstDeferred,questFirstReason:questFirstReason||null,
        lastReason:autoVuot.lastReason,reason:autoVuot.lastReason,
        diagnosis:autoVuot.loop.entryBackoffUntil>Date.now()?'đang chờ hết backoff vào ải sau lần vào không xác nhận':
          autoVuot.loop.pendingEntryAt?'đã xin vào ải, đang chờ xác nhận đã vào':
          autoVuot.loop.wasInside?'đang trong ải, đứng vòng 310 đánh boss'+(autoVuot.loop.scopeChanges?' (đã đổi tháp '+autoVuot.loop.scopeChanges+' lần)':''):
          questFirstDeferred?'đang nhường quest/daily, xong việc sẽ vào ải':'đang chờ vào ải'};
    },
    statusLite(){return {requested,ready:autoVuot.ready,lastReason:autoVuot.lastReason};}
  });
  // KVPV_MODE.stop() clears the 250 ms map watcher (scopedMode + mapTimer).
  // syncMap() calls it on a session/actor change, a map/floor change, death and
  // scheduled-event yields. The desktop profile still marks this module as ON,
  // so nothing else calls start() again and all three far rings stay idle.
  // Re-arm those internal stops; an explicit user/control stop must stay off.
  const REARM_SCOPES=FAR_SCOPES;
  const REARM_STOP=[
    /^yield_to_scheduled_event_/,
    /^Actor\/session changed$/,
    /^Đổi phạm vi\/map\/tầng$/,
    /^Chết: chờ hồi sinh/,
    /^tq_stuck_empty_stage_rearm$/
  ];
  const MANUAL_STOP=/^(?:desktop_control_disabled|Người dùng dừng combat mode|Tru Tien:)/;
  const REARM_COOLDOWN_MS=2000;
  // Shared with 72-desktop-control.mjs (modeNeedsRestart): one internal STOP
  // must re-arm the far ring once, not once per timer. Both writers use this
  // single stamp; a manual stop is still blocked by MANUAL_STOP below.
  const lastRearmAt=()=>Number(W.__KVPV_FAR_MODE_REARM_AT||0);
  function internalStop(detail){
    const text=String(detail??'');
    if(MANUAL_STOP.test(text))return false;
    return REARM_STOP.some(pattern=>pattern.test(text));
  }
  function rearmAfterInternalStop(scope){
    try{
      if(!requested||W.__KVPV_UNIVERSAL_HALTED)return;
      const qf=questFirstGate();
      const finishing=String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0;
      if(!qf.allow&&!finishing){autoVuot.lastReason=qf.reason;return;}
      if(Date.now()-lastRearmAt()<REARM_COOLDOWN_MS)return;
      if(!REARM_SCOPES.includes(String(scope?.kind??''))||scope?.inside!==true)return;
      const actor=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
      if(!actor||actor!==String(W.__KVPV_OWN_ACTOR_ID??''))return;
      // Abigail 2026-12-27: internal re-arm follows the same UI bypass as
      // stageGate; death still blocks.
      if(W._Ba?._rJ?._O$?.ins?.isDead===true)return;
      const mode=(__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.(false));
      if(!mode||String(mode.mode??'OFF')!=='OFF'||mode.pendingTianQuanMode||mode.autoMaintain)return;
      if(mode.actorValid===false)return;
      const history=Array.isArray(mode.history)?mode.history:[];
      const lastStop=[...history].reverse().find(entry=>entry?.event==='STOP');
      if(!internalStop(lastStop?.detail))return;
      if(eventYieldHold())return;

      // Additional re-arm trigger: stuck in empty TQ stage (stageComplete, no monsters)
      // This handles the case where frozenStageExit couldn't run because model.auto was true
      const model=W._Ba?._Co?._Mo?.ins;
      const alive=liveMonsters();
      const needed=Number(W._ft?._h$?.ins?.getCfgByLv?.(model?.curLv)?.[2]);
      const ware=Number(model?.curWare);
      const stageComplete=alive===0&&Number.isFinite(needed)&&needed>0&&Number.isFinite(ware)&&ware>=needed;
      const stuckEmptyTQ=alive===0&&stageComplete&&scope?.inside===true;

      if(stuckEmptyTQ){
        // Force stop the auto mode to allow frozenStageExit to run
        if(typeof __getKVPV2()?.stop==='function'){
          __getKVPV2().stop('tq_stuck_empty_stage_rearm');
        }
      }

      if(eventYieldHold())return;
      W.__KVPV_FAR_MODE_REARM_AT=Date.now();
      control.start();
    }catch(e){__getKVPV9()?.diagnostics?.record?.(e);}
  }
  armTimer();
  W.KVPV_TQ_AUTO_CONTROL=control;
})),""))();

}
export {getKVPV_TQ_AUTO_CONTROL,getKVPV_TQ_POSITION_ONLY} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_AUTO_CONTROL(){return globalThis.KVPV_TQ_AUTO_CONTROL;},
  get KVPV_TQ_POSITION_ONLY(){return globalThis.KVPV_TQ_POSITION_ONLY;},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalThis.KVPV_TQ_SINGLE_STRONGEST_TH;},
});