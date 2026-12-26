/* ===== KVPV SRC =====
 * Tự đưa nhân vật vào thế đánh Thiên Quan.
 * Cấu hình skill gom về kiểu Phù Văn: scan 1 ms, animation basic 99, interleaved theo scope, burst tắt.
 * Vẫn giữ cổng desktop control và KVPV_TQ_POSITION_ONLY: đứng 305, heal=false.
 * Bộ theo dõi map quyết định lúc thật sự start. Không tự bịa đường vào ải.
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
  const W=window;
  const STAGE_KIND='THIEN'+'_QUAN';
  const FAR_SCOPES=Object.freeze([STAGE_KIND,'LINH'+'_LUNG','PHU'+'_VAN']);
  // One goal source (00-far-scope) with a raw-flag fallback for standalone
  // runs. No scope argument: all three far rings stand at the same distance.
  function farStandoffGoal(kind=STAGE_KIND){
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:305));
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
  function liveMonsters(){
    const mo=W._Ba?._$a?._yo?.ins?.monsters;
    return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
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
  const autoVuot={pressed:0,entries:0,mapEntries:0,directChallenges:0,lastAt:0,lastReason:'idle',ware:null,ready:false,nativeAuto:false,
    manualForceUntil:0,manualForceAttempts:0,manualRetryExitFirst:false,manualDirectNext:false,manualDirectTried:false,manualDirectEntries:0,manualDirectRejects:0,manualDirectLastAt:0,manualDirectArgs:'',manualDirectRefreshed:false,manualDirectResets:0,manualEntryResetAt:0,manualSocketReconnects:0,manualSocketReconnectAt:0,manualNativePanelNext:false,manualNativePanelTried:false,manualNativePanelOpens:0,manualNativePanelClicks:0,manualNativePanelLastAt:0,manualNativePanelOpenedAt:0,manualNativePanelId:0,manualNativePanelBtn:'',manualNativePanelLabels:[],manualNativePanelExitDone:false,manualNativePanelResetDone:false,manualNativePanelClickState:null,manualNativePanelReopen:false,manualExit:{count:0,sent:0,lastAt:0,fromMap:0,awaitingSince:0,landing:null,futileMap:0},manualGiveUpReason:'',manualLastDeny:'',manualScenePreempt:'',manualPanelPreempt:'',manualStagePreempt:'',
    entryArmed:false,commonExit:{since:0,lastAt:0,count:0,verifyAt:0,exitMap:'',recoverKey:'',recovers:0},
    // Loop bookkeeping: one "stage" per completed-and-empty stage identity, one
    // "exit" per real departure from a TQ instance, one "enter" per accepted
    // entry press. Those three numbers are the only proof that Thiên Quan is
    // actually cycling instead of standing still.
    loop:{stages:0,exits:0,scopeChanges:0,enters:0,confirmedEnters:0,pendingEntryAt:0,entryTimeouts:0,entryBackoffUntil:0,lastAt:0,wasInside:false,insideKey:'',key:''},
    autoLatch:{key:'',since:0,at:0,clears:0},tqStall:{key:'',bestHp:null,progressAt:0,at:0,recovers:0,softAt:0,castRecovers:0},maintain:{key:'',rewrites:0,healAt:0,completeKey:'',completeSince:0,challengedKey:''}};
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
  // Live 2026-12-26 07:23: panel head `TQ waiting_user_or_revive`,
  // manual click denied `manual_tq_exit_first_denied:waiting_user_or_revive`
  // while alive fighting a boss. Root: the overlay click itself is
  // trusted input, so 01-parallel-actions extends __KVPV_USER_UI_UNTIL
  // +5s (panel opens renew it) and the manual rank-1 order blocks
  // itself; the hand playing the tab renews it every click. A manual
  // force order therefore ignores the recent-input window while
  // alive; death still blocks, with reason.
  function userUiBlockReason(manualForce=false){
    if(W._Ba?._rJ?._O$?.ins?.isDead===true)return 'waiting_user_or_revive';
    if(Date.now()<Number(W.__KVPV_PANEL_LOCK_UNTIL||0)){
      // Live 2026-12-26 07:38-07:51, three builds: click denied
      // waiting_user_panel with the module panel closed >6s, again
      // after 15s no-click, again on re-click. 01 false-locks any
      // game panel the bot opens within 15s of trusted input (the
      // hand playing + red-dot panels renew it constantly, baseline
      // only relearns after 15s quiet, trusted input renews the
      // 10min cap), so lockedIds stayed non-empty and the stale-
      // grace '' never published. The round-6 bounded-10s wait also
      // never fired: the lock flickers expired between 01 renewals
      // and each gap reset manualPanelSince, and every re-click
      // reset it too, while flicker gaps sent exits that ate the
      // failed-exit budget into exit_first_timeout_give_up. An
      // explicit Thiên Quan overlay click is the clearest rank-1
      // order there is: it preempts panel-lock immediately, ids
      // recorded. Auto (no manual order) keeps the panel gate, now
      // naming the locked panel ids.
      const ids=W.__KVPV_PANEL_LOCK_IDS;
      if(!manualForce)return 'waiting_user_panel:'+(ids||'unknown');
      if(ids!=='')
        autoVuot.manualPanelPreempt='waiting_user_panel:'+(ids||'unknown');
      return null;
    }
    if(!manualForce&&Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))
      return 'waiting_user_or_revive';
    return null;
  }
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
    if(W.KVPV_EVENT_PRIORITY?.hold?.())return deny('event_hold');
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
    const stage=W._Ba?._$a?._yo?.ins,monsters=stage?.monsters;
    const alive=monsters?(Array.isArray(monsters)?monsters.length:Object.keys(monsters).length):0;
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
      // (HitRun farm/boss, daily job, reserved lease, event
      // reservation) into bare scene_busy, and a manual rank-1 order
      // waited behind lower-rank farm combat until its 120s window
      // expired silently. Manual entry preempts lower-rank holders;
      // event reservations and another stage owner still block, with
      // the holder named in the reason.
      const manualEntry=Date.now()<autoVuot.manualForceUntil;
      const preemptible=/^(HitRun active|daily job |reserved by (?!stage\/))/.test(String(sceneReason));
      if(manualEntry&&preemptible){
        autoVuot.manualScenePreempt=String(sceneReason);
        return {m,scene:null};
      }
      return deny('scene_busy:'+String(sceneReason));
    }
    if(scene?.acquire?.('stage',leaseOwner)===false)return deny('scene_lease_denied');
    return {m,scene};
  }
  function pressStageAuto(m,scene,counter,reason,entry=false){
    const qf=questFirstGate();
    if(!qf.allow){scene?.release?.('stage');clearStageAuto(qf.reason);return false;}
    // Manual entry preempts only the transient system exit/clear
    // stage-auto holder (02-scene-exit prio100 ttl60s): the exit-first
    // path itself creates that holder, then the entry press prio60 was
    // denied stage_auto_held_by_02-scene-exit and renewals could eat
    // the 120s window (live 2026-12-26 07:39). Event/activity/
    // manual-off holders still deny and retry/give up with holder.
    const manualEntry=Date.now()<autoVuot.manualForceUntil;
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
      let mapId=NaN;
      try{mapId=Number(W._ft?._h$?.ins?.getCfgByLv?.(m.curLv)?.[0]);}catch(_){}
      if(!Number.isFinite(mapId)||mapId<=0)mapId=Number(m._Vit?.[0]);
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
  // Live 2026-12-22 18:37 VN: inside TQ, boss 100%, overlay ring 305, do.
  // maintainStageAuto returns true while monsters alive, so the no-target
  // latch clear below it in the tick was unreachable and farm-stall 30s in
  // far ring is soft-heal only. Watch real progress here: target HP drop,
  // target/wave/level change. 30s none => clear native auto latch (unblocks
  // frozen exit/re-press) + native re-select target, repeat per 30s window.
  // Boss HP really dropping resets the clock and is never interrupted.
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
    const rearmCast=()=>{try{W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope?.kind??STAGE_KIND,farStandoffGoal());}catch(_){}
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
    const {m,wave,needed}=stageWave();if(!m)return false;
    const monsters=W._Ba?._$a?._yo?.ins?.monsters;
    const alive=monsters?(Array.isArray(monsters)?monsters.length:Object.keys(monsters).length):0;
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
    if(W.KVPV_EVENT_PRIORITY?.hold?.()||W.KVPV_ENTRY_POLICY?.manual===true)return false;
    if(stallUser?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return false;
    if(W.KVPV_DAILY?.tuVuotCanRun?.()===false){
      // Module 11 ON is the user's intent to auto-clear; a stale tuVuot lock
      // (62 stop / sessionStorage guard) must not veto it forever.
      const now=Date.now();
      if(now-autoVuot.maintain.healAt>=15000){autoVuot.maintain.healAt=now;
        // questFirstGate() above already returned when blocked: this heal
        // can never resurrect Tự Vượt over unfinished quest work.
        try{W.KVPV_DAILY?.tuVuotStart?.();}catch(_){}}
      if(W.KVPV_DAILY?.tuVuotCanRun?.()===false){autoVuot.lastReason='daily_tu_vuot_disabled';return true;}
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
      if(mapId>0&&typeof manager?.challenge==='function'){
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
  function trueCommon(scope){
    const st=entryState(scope);
    return st.live>0&&st.common&&!st.mission&&
      st.type!==35&&st.type!==135;
  }
  function repeatEntry(mapId,scope){
    if(!(mapId>0))return false;
    const st=entryState(scope);
    return st.live!==mapId&&(st.entry===mapId||st.lastTarget===mapId);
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
  // Native panel (fc 46) is the last manual entry path, armed once
  // per manual window before any real give-up. Live 2026-12-26
  // 08:51-08:52: att 1 exit 5 direct 1/3 futile 2992, exit timeout
  // no_map_change give-up with nativePanel 0/0/- -- panel only armed
  // at att 3, but direct rejects + exit timeout burned the window
  // before att 3 ever arrived. Every mechanism-exhaustion path
  // (press rejected att 3, exit timeout/no_map_change, direct
  // rejects exhausted) arms it here instead of giving up.
  function armNativePanel(cause){
    if(autoVuot.manualNativePanelTried)return false;
    autoVuot.manualNativePanelTried=true;
    autoVuot.manualNativePanelNext=true;
    autoVuot.manualRetryExitFirst=false;autoVuot.manualDirectNext=false;
    autoVuot.manualExit.count=0;autoVuot.manualExit.awaitingSince=0;
    // Panel click still needs a clean entry state (live 2026-12-26
    // 09:18 hand click 'Vuot ai' Ai 10103: panel vanished, no entry,
    // farm resumed -- native challenge dies on the same
    // isInMission/repeat gate as press/direct). Unless exit already
    // proved futile/exhausted on this map, nativePanelFlow exits to
    // true-common first, then resets repeat state, then clicks.
    autoVuot.manualNativePanelExitDone=
      /exit_first_timeout|no_map_change/.test(cause)||
      (autoVuot.manualExit.futileMap>0&&
       autoVuot.manualExit.futileMap===liveMapId());
    autoVuot.manualNativePanelResetDone=false;
    autoVuot.manualForceUntil=Date.now()+120000;publishManualForce();
    autoVuot.lastReason=cause+'_retry_native_panel';
    autoVuot.manualLastDeny=autoVuot.lastReason;
    return true;}
  // A sent press is not entry. Rejection evidence: landed inside a
  // different far ring, or no verified TQ inside 10s after a manual
  // press (native challenge refused silently in an instance).
  // Retry exit-first in the same window, bound by the 3-press
  // attempt count; give up loudly with the condition named.
  function manualPressRejected(cond){
    // Preserve the named reject cond: exit-first/direct routing in
    // the same tick overwrites lastReason/lastDeny, and the live
    // give-up was the only place still_foreign ever surfaced.
    if(autoVuot.manualNativePanelClicks>0&&
       autoVuot.manualNativePanelClickState)
      autoVuot.manualNativePanelClickState.rejectCond=cond;
    autoVuot.loop.pendingEntryAt=0;W.__KVPV_TQ_ENTRY_PENDING_UNTIL=0;
    autoVuot.entryArmed=false;
    if(Date.now()>=autoVuot.manualForceUntil){
      autoVuot.loop.entryBackoffUntil=Date.now()+30000;
      autoVuot.lastReason='entry_rejected:'+cond;return false;}
    if(autoVuot.manualForceAttempts<3){
      // Panel armed early (exit timeout) and its click already
      // failed: routing back to press/direct must hand the tick
      // back, or manualNativePanelNext keeps priority in the tick
      // and click 2 fires immediately, direct/exit never runs.
      if(autoVuot.manualNativePanelClicks>0)
        autoVuot.manualNativePanelNext=false;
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
      if((cond==='no_verified_entry'||
          cond.startsWith('still_foreign_instance')||
          cond.startsWith('landed_stage_unverified'))&&
         !autoVuot.manualDirectTried){
        autoVuot.manualRetryExitFirst=false;
        autoVuot.manualDirectNext=true;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_direct_entry:'+cur;
      }else if(trueCommon()&&cur&&autoVuot.manualExit.futileMap===cur){
        autoVuot.manualRetryExitFirst=false;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_press:'+cur;
      }else{
        autoVuot.manualRetryExitFirst=true;
        autoVuot.lastReason='manual_tq_press_rejected:'+cond+'_retry_exit_first';
      }
    }else if(autoVuot.manualNativePanelNext&&
             autoVuot.manualNativePanelClicks>0&&
             autoVuot.manualNativePanelClicks<2){
      // First native click unconfirmed 10s (live 2026-12-26
      // 09:31-09:33 open_sent:46 -> panel Ai10103 -> give-up
      // native_panel_clicked): the bounded second click the flow
      // allows never happened because pending-reject gave up here.
      // Reopen/re-click once inside the same window.
      publishManualForce();
      autoVuot.manualNativePanelOpenedAt=0;
      // Live 2026-12-26 09:42-09:44: opens 1 clicks 2, panel never
      // closed/reopened between clicks (hand click 09:18 closed
      // it). A stale/detached button instance from the first open
      // can swallow click 2; reopen for a fresh panel/button.
      autoVuot.manualNativePanelReopen=true;
      autoVuot.lastReason='manual_tq_press_rejected:'+cond+
        '_retry_native_panel_click';
    }else if(armNativePanel('manual_tq_press_rejected:'+cond)){
      // Live 2026-12-26 08:44-08:47: direct rqEtScene(2011,1) sent
      // 3x rejects 0, att 3 exit 6, give-up no_verified_entry.
      // Challenge press and direct scene entry are both silent
      // refusals; the untried native path is the player's own panel.
    }else{
      autoVuot.manualForceUntil=0;publishManualForce();
      // No immediate auto re-press after manual give-up.
      autoVuot.loop.entryBackoffUntil=Date.now()+120000;
      autoVuot.manualGiveUpReason='manual_tq_press_rejected:'+cond+'_give_up'+
        (autoVuot.manualNativePanelClicks>0?':native_panel_clicked':'')+
        (inTeam()?':in_team':'');
      autoVuot.lastReason=autoVuot.manualGiveUpReason;
    }
    autoVuot.manualLastDeny=autoVuot.lastReason;
    __getKVPV9()?.diagnostics?.record?.({type:'tq_manual_press_rejected',
      cond,attempts:autoVuot.manualForceAttempts,at:Date.now()});
    try{console?.warn?.('[KVPV TQ] press rejected: '+autoVuot.lastReason);}catch(_){}
    return true;
  }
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
    if(W.KVPV_EVENT_PRIORITY?.hold?.()){autoVuot.lastReason='manual_tq_exit_first_denied:event_hold';return true;}
    if(W.KVPV_ENTRY_POLICY?.manual===true){autoVuot.lastReason='manual_tq_exit_first_denied:manual_entry_policy';return true;}
    const uiBlock=userUiBlockReason(true);
    if(uiBlock){autoVuot.lastReason='manual_tq_exit_first_denied:'+uiBlock;return true;}
    if(socketWait())return true;
    const now=Date.now(),ex=autoVuot.manualExit;
    const cur=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;
    // Direct armed from a futile stage map owns the tick: exit here
    // already proved it does not move the map (live 08:42 below).
    if(autoVuot.manualDirectNext&&cur&&ex.futileMap===cur)return false;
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
      if(cur===ex.fromMap&&(futileType===35||futileType===135)&&
         autoVuot.manualForceAttempts<3&&autoVuot.manualDirectRejects<3){
        ex.futileMap=ex.fromMap;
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
      // Exit budget exhausted is not give-up yet: arm the native
      // panel once (live 08:51 att 1 direct 1/3 exit timeout
      // no_map_change:2992 died here, panel never tried).
      if(armNativePanel('manual_tq_exit_first_timeout_give_up'+
         (autoVuot.manualLastDeny?':'+autoVuot.manualLastDeny:''))){
        __getKVPV9()?.diagnostics?.record?.({type:'tq_manual_exit_first_timeout',exits:ex.count,map:cur,at:now});
        return true;}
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

  // Native panel flow: fc 46 is the Thien Quan/Thien Kiep panel
  // (04 thienKiepActionId, 01 coBaoThienKiepPanel: window cfg
  // _Sa.getWindowCfgByFcId(46)[0], WinMgr isOpened/getPanelById).
  // No button field name is in code evidence, so scan the open
  // panel tree for a visible enabled clickable whose label reads
  // challenge/vuot, excluding claim/buy labels; click it the way
  // 04 click() does (btn.event(Laya.Event.CLICK)). Bounded: 2
  // opens, 2 clicks, labels found exposed for diagnosis.
  function nativePanelFlow(scope){
    if(W.KVPV_EVENT_PRIORITY?.hold?.()){autoVuot.lastReason='manual_tq_native_panel_denied:event_hold';return true;}
    if(W.KVPV_ENTRY_POLICY?.manual===true){autoVuot.lastReason='manual_tq_native_panel_denied:manual_entry_policy';return true;}
    const uiBlock=userUiBlockReason(true);
    if(uiBlock){autoVuot.lastReason='manual_tq_native_panel_denied:'+uiBlock;return true;}
    if(socketWait())return true;
    const now=Date.now();
    // Clean entry state before open/click (hand-click proof above):
    // exit to verified true-common first unless exit already proved
    // futile/exhausted here; then clear a repeat 2011 entry state by
    // re-entering the live map once, like direct entry does.
    if(!trueCommon(scope)&&!autoVuot.manualNativePanelExitDone){
      if(manualExitFirst(scope)){
        if(autoVuot.manualForceUntil===0){
          // Exit budget exhausted inside manualExitFirst: restore
          // the panel window, click becomes the bounded last resort.
          autoVuot.manualForceUntil=now+120000;publishManualForce();
          autoVuot.manualNativePanelExitDone=true;
        }else{
          autoVuot.lastReason='manual_tq_native_panel_exit_first:'+
            autoVuot.lastReason;
          autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      }else autoVuot.manualNativePanelExitDone=true;
    }
    let cfgMap=0;
    try{cfgMap=Number(W._ft?._h$?.ins?.getCfgByLv?.(stageWave().m.curLv)?.[0])||0;}catch(_){}
    if(cfgMap>0&&repeatEntry(cfgMap,scope)&&
       !autoVuot.manualNativePanelResetDone){
      autoVuot.manualNativePanelResetDone=true;
      const rpc=W._Ba?._sst?._Cht?.inst,live=liveMapId(scope);
      let reset=false;
      if(live>0&&typeof rpc?.rqEtScene==='function'){
        try{reset=rpc.rqEtScene(live,1);}catch(_){reset=false;}}
      autoVuot.manualNativePanelOpens=0;
      autoVuot.manualNativePanelLastAt=now;
      autoVuot.lastReason='manual_tq_native_panel_entry_state_reset:'+
        live+':repeat:'+cfgMap+(reset===false?':rejected':'');
      autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
    const mgr=W.KVPV_NATIVE?.panelManager?.()??W._j?.ins??W.window_WinMgr??null;
    let panelId=0;
    try{panelId=Number(W._Sa?.getWindowCfgByFcId?.(46)?.[0])||0;}catch(_){}
    autoVuot.manualNativePanelId=panelId;
    const open=panelId>0&&mgr?.isOpened?.(panelId)===true;
    // Handler-reached evidence: hand click closed the panel
    // (09:18); bot clicks leaving it open never reached the
    // handler, closed-but-no-entry means challenge refused.
    if(autoVuot.manualNativePanelClicks>0&&
       autoVuot.manualNativePanelClickState&&
       autoVuot.manualNativePanelClickState.panelClosedAfter==null)
      autoVuot.manualNativePanelClickState.panelClosedAfter=!open;
    if(autoVuot.manualNativePanelReopen){
      autoVuot.manualNativePanelReopen=false;
      if(open){
        try{mgr.close?.(panelId);}catch(_){}
        autoVuot.manualNativePanelLastAt=0;
        autoVuot.lastReason='manual_tq_native_panel_reopen_for_click:'+panelId;
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
    }
    if(!open){
      if(autoVuot.manualNativePanelOpens>=2){
        autoVuot.manualNativePanelNext=false;autoVuot.manualForceUntil=0;
        publishManualForce();
        autoVuot.manualGiveUpReason='manual_tq_native_panel_open_failed:46'+
          (inTeam()?':in_team':'');
        autoVuot.lastReason=autoVuot.manualGiveUpReason;
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      if(now-autoVuot.manualNativePanelLastAt<3000){
        autoVuot.lastReason='manual_tq_native_panel_waiting_open:46';return true;}
      if(typeof mgr?.openByActionId!=='function'){
        autoVuot.lastReason='manual_tq_native_panel_denied:no_openByActionId';
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      autoVuot.manualNativePanelLastAt=now;
      autoVuot.manualNativePanelOpenedAt=now;
      autoVuot.manualNativePanelOpens++;
      try{W._Ba?._Co?._Dit?.ins?.getCopyTianguan?.();}catch(_){}
      try{mgr.openByActionId(46);}catch(_){}
      autoVuot.lastReason='manual_tq_native_panel_open_sent:46';
      autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
    const ui=mgr.getPanelById?.(panelId)||mgr.getDialogById?.(panelId)||null;
    // Live 2026-12-26 08:55-08:58: panel really showed Ai 10103
    // with a visible 'Vuot ai' button (plus 'Treo May Nhanh',
    // 'Can Cuu', tabs) yet scan reported no_button:19 twice.
    // Mock-shaped scan missed the real tree: children may live
    // under _childs (42/44 pattern _children??_childs), the label
    // may sit on a child text node (title/text, not button.label),
    // and ui may be a logic object holding button fields
    // (_uPn.item.rpImg) rather than the display root. Scan all
    // child containers + ui object fields, collect every label
    // (clickable or not) for status/head, and accept a clickable
    // ancestor whose descendant text within 2 levels matches.
    const labels=[];let btn=null,btnLabel='',btnScore=Infinity,btnLeaf=null;
    const seen=new Set();let scanned=0;
    const want=/thử thách|khiêu chiến|tự vượt|vượt ải|vào ải|chiến đấu|challenge/i;
    const ban=/nhận|thưởng|mua|nạp|quay lại|đóng|trèo mây|cần cứu|nhanh/i;
    const labelOf=node=>{
      for(const k of ['label','title','text','_text','txt']){
        const v=node?.[k];
        if(typeof v==='string'&&v.trim())
          return v.replace(/<[^>]*>/g,'').trim().slice(0,40);}
      return '';};
    const kidsOf=node=>{
      const out=[];
      for(const k of ['_children','_childs','children','childs'])
        if(Array.isArray(node?.[k]))out.push(...node[k]);
      if(typeof node?.getChildAt==='function'&&
         Number.isSafeInteger(node.numChildren))
        for(let i=0;i<Math.min(node.numChildren,60);i++){
          try{out.push(node.getChildAt(i));}catch(_){}}
      return out;};
    const walk=(node,depth)=>{
      if(!node||typeof node!=='object'||depth>10||seen.has(node)||
         scanned>600)return null;
      seen.add(node);scanned++;
      const label=labelOf(node);
      if(label&&labels.length<40&&!labels.includes(label))labels.push(label);
      const kids=kidsOf(node);
      let child=null;
      for(const k of kids){
        const m=walk(k,depth+1);
        if(m&&(!child||m.dist<child.dist))child=m;}
      const clickable=typeof node.event==='function'&&
        node.visible!==false&&node.gray!==true&&node.grayed!==true&&
        node.disabled!==true&&node.touchable!==false;
      const own=label&&want.test(label)&&!ban.test(label)?label:'';
      // Match propagates up at most 2 levels: the button container
      // holding the text child is the click target (manual
      // event('click') on the text leaf does not bubble to the
      // button handler), panel ancestors further up never qualify.
      const hit=own?{label:own,dist:0,node}
        :child&&child.dist<2?{label:child.label,dist:child.dist+1,node:child.node}:null;
      if(clickable&&hit&&depth>0){
        // Own-label node WITH children is the Laya Button itself
        // (label prop + internal text child): it must outrank its
        // parent, whose propagated dist-1 hit previously won and
        // dispatched click on a handler-less container (live
        // 09:42 opens 1 clicks 2, panel never closed). A bare text
        // leaf (own label, no kids) still loses to its container.
        const score=(hit.dist===0&&kids.length?0:hit.dist===1?1:
          hit.dist===2?2:3)*100+depth;
        if(score<btnScore){btn=node;btnLabel=hit.label;btnScore=score;btnLeaf=hit.node;}}
      return hit;
    };
    if(ui){
      walk(ui,0);
      // Logic-object ui: button fields are own enumerable values.
      if(!btn)for(const v of Object.values(ui))
        if(v&&typeof v==='object')walk(v,1);
    }
    autoVuot.manualNativePanelLabels=labels.slice(0,12);
    if(!btn){
      if(now-autoVuot.manualNativePanelOpenedAt>15000&&
         autoVuot.manualNativePanelOpens>=2){
        autoVuot.manualNativePanelNext=false;autoVuot.manualForceUntil=0;
        publishManualForce();
        autoVuot.manualGiveUpReason='manual_tq_native_panel_no_button:'+panelId;
        autoVuot.lastReason=autoVuot.manualGiveUpReason;
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      if(now-autoVuot.manualNativePanelOpenedAt>15000){
        // Panel open but no challenge button found: reopen once.
        autoVuot.manualNativePanelOpenedAt=now;
        autoVuot.manualNativePanelLastAt=0;
        try{mgr.close?.(panelId);}catch(_){}
        autoVuot.lastReason='manual_tq_native_panel_no_button_retry:'+panelId;
        autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
      autoVuot.lastReason='manual_tq_native_panel_waiting_button:'+panelId;
      return true;}
    if(autoVuot.manualNativePanelClicks>=2){
      autoVuot.manualNativePanelNext=false;autoVuot.manualForceUntil=0;
      publishManualForce();
      autoVuot.manualGiveUpReason='manual_tq_native_panel_click_no_entry:'+panelId;
      autoVuot.lastReason=autoVuot.manualGiveUpReason;
      autoVuot.manualLastDeny=autoVuot.lastReason;return true;}
    if(now-autoVuot.manualNativePanelLastAt<3000){
      autoVuot.lastReason='manual_tq_native_panel_waiting_click';return true;}
    autoVuot.manualNativePanelLastAt=now;
    autoVuot.manualNativePanelClicks++;
    autoVuot.manualNativePanelBtn=btnLabel;
    // Native Vuot ai handler enters the stage instance (299x),
    // not scene 2011: 02's manual-force hold + scene arbiter must
    // not defer the very entry this click requests (live
    // 2026-12-26 09:25 click sent, no entry, give-up clicked).
    W.__KVPV_TQ_NATIVE_PANEL_CLICK_UNTIL=now+20000;
    // Entry-pending BEFORE the click: farm/movement owners defer
    // during the synchronous native handler, not after it.
    autoVuot.loop.pendingEntryAt=now;
    autoVuot.loop.pendingEntryMap=liveMapId(scope);
    W.__KVPV_TQ_ENTRY_PENDING_UNTIL=now+30000;
    const cs=entryState(scope);
    // Native auto setter only challenges on a real false->true
    // transition at curWare===needed (03 tuVuotIdle refuses when
    // auto already true). Press/direct paths left auto=true, so a
    // panel handler writing auto=true again is a same-value no-op
    // and the click dies silently from true-common (live 09:42
    // npClick:1007/t10/common, still no entry). Clear it first so
    // the handler's write transitions; recorded either way.
    const stageModel=stageWave().m;
    const autoBefore=stageModel?.auto===true;
    let autoCleared=false;
    if(autoBefore){
      try{autoCleared=W.KVPV_STAGE_AUTO?.request?.(stageModel,
        '11-auto-tianquan',false,{priority:60,ttlMs:30000})?.ok===true;}
      catch(_){autoCleared=false;}
      if(autoCleared)autoVuot.nativeAuto=false;
    }
    autoVuot.manualNativePanelClickState={live:cs.live,type:cs.type,
      mission:cs.mission,common:cs.common,repeat:cs.repeat,
      click:autoVuot.manualNativePanelClicks,
      autoBefore,autoCleared,panelClosedAfter:null};
    // A stale pre-v8 guard wrapper stacked under a foreign wrapper
    // never splices out and does not know the click-exempt flag: its
    // hold defers rqEtScene(299x) while manual-force is published.
    // Unpublish force/freeze ONLY for the synchronous dispatch --
    // the native handler sends challenge/rqEtScene inside it -- then
    // republish immediately: leaving them unpublished until the next
    // 1s tick opened a floodgate where farm/daily entries (no longer
    // deferred by the hold) could hop the actor out from under the
    // pending entry (live 2026-12-26 09:37 click_sent -> retry
    // exit_first -> click_no_entry, panel still 10103).
    W.__KVPV_TQ_MANUAL_FORCE_UNTIL=0;W.__KVPV_TQ_MANUAL_FREEZE_UNTIL=0;
    try{
      const CLICK=W.Laya?.Event?.CLICK||'click';
      // Manual event() does not bubble in Laya; a real mouse click
      // bubbles leaf -> button -> container, and the handler may
      // sit on any of them. Dispatch the whole chain on EVERY
      // bounded click (live 09:42: click 1 container-only and
      // click 2 chain both left the panel open, opens 1 clicks 2;
      // waiting for click 2 to try the chain wastes a 10s pending
      // window). A duplicate challenge is refused as repeat.
      const chain=[];
      for(const n of [btnLeaf,btn,btn.parent||btn._parent||null])
        if(n&&typeof n.event==='function'&&!chain.includes(n))chain.push(n);
      for(const n of chain)try{n.event(CLICK);}catch(_){}
    }catch(_){}
    publishManualForce();
    autoVuot.loop.enters++;
    autoVuot.lastReason='manual_tq_native_panel_click_sent:'+btnLabel;
    autoVuot.manualLastDeny=autoVuot.lastReason;return true;
  }
  function enterFromCommon(scope){
    const manualForce=Date.now()<autoVuot.manualForceUntil&&!verifiedInsideTQ(scope);
    if((scope?.inside===true||FAR_SCOPES.includes(String(scope?.kind??'')))&&!manualForce)return false;
    if(autoVuot.loop.pendingEntryAt){autoVuot.lastReason='entry_pending';return false;}
    if(Date.now()<autoVuot.loop.entryBackoffUntil){autoVuot.lastReason='entry_backoff';return false;}
    // Press only from verified common/non-mission. A manual press
    // inside a foreign instance is refused silently by the client;
    // route back through exit-first instead of sending it.
    if(manualForce&&!trueCommon(scope)&&!autoVuot.manualDirectNext){
      autoVuot.manualRetryExitFirst=true;
      autoVuot.lastReason='manual_tq_press_rejected:not_true_common:'+
        liveMapId(scope)+'/t'+mapType(liveMapId(scope));
      autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
    const gate=stageGate('tq-auto-entry',true,true,scope);
    if(!gate)return false;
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
          let reset=false;
          try{reset=rpc0.rqEtScene(live,1);}catch(_){reset=false;}
          gate.scene?.release?.('stage');
          if(reset===false){
            autoVuot.manualDirectRejects++;
            autoVuot.lastReason='manual_tq_entry_state_reset_rejected:'+live;
            autoVuot.manualLastDeny=autoVuot.lastReason;
            if(autoVuot.manualDirectRejects>=3){
              autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
              if(!armNativePanel(autoVuot.lastReason))
                autoVuot.manualRetryExitFirst=true;}
            return false;}
          autoVuot.manualDirectResets++;
          autoVuot.manualEntryResetAt=Date.now();
          autoVuot.lastReason='manual_tq_entry_state_reset:'+live+
            ':repeat:'+mapId;
          autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
        gate.scene?.release?.('stage');
        if(Date.now()-autoVuot.manualEntryResetAt<3000){
          autoVuot.lastReason='manual_tq_direct_entry_waiting_repeat_clear:'+mapId;
          autoVuot.manualLastDeny=autoVuot.lastReason;return false;}
        autoVuot.manualDirectRejects++;
        autoVuot.lastReason='manual_tq_direct_entry_repeat:'+mapId;
        autoVuot.manualLastDeny=autoVuot.lastReason;
        if(autoVuot.manualDirectRejects>=3){
          autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
          if(!armNativePanel(autoVuot.lastReason))
            autoVuot.manualRetryExitFirst=true;}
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
        gate.scene?.release?.('stage');
        autoVuot.manualDirectRejects++;
        autoVuot.lastReason='manual_tq_direct_entry_native_denied:'+autoVuot.manualDirectArgs;
        autoVuot.manualLastDeny=autoVuot.lastReason;
        if(autoVuot.manualDirectRejects>=3){
          autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
          if(!armNativePanel(autoVuot.lastReason))
            autoVuot.manualRetryExitFirst=true;}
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
        if(autoVuot.manualDirectRejects>=3){
          autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
          if(!armNativePanel(autoVuot.lastReason))
            autoVuot.manualRetryExitFirst=true;}
        return false;
      }
      autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=true;
      autoVuot.manualDirectEntries++;autoVuot.manualForceAttempts++;
      autoVuot.loop.enters++;autoVuot.loop.pendingEntryAt=Date.now();
      autoVuot.loop.pendingEntryMap=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;
      autoVuot.loop.lastAt=Date.now();W.__KVPV_TQ_ENTRY_PENDING_UNTIL=Date.now()+30000;
      autoVuot.lastReason='manual_tq_direct_entry_sent:'+autoVuot.manualDirectArgs+
        (futileStage?':from_futile_stage:'+liveMapId(scope):'');
      return true;
    }
    if(!pressStageAuto(gate.m,gate.scene,'entries',manualForce?'manual_tq_force_entry_press_sent':'entry_pressed',true))return false;
    if(manualForce)autoVuot.manualForceAttempts++;
    autoVuot.loop.enters++;autoVuot.loop.pendingEntryAt=Date.now();autoVuot.loop.pendingEntryMap=Number(W._C?._Mn?._Cn?.currentID)||Number(scope?.current)||0;autoVuot.loop.lastAt=Date.now();W.__KVPV_TQ_ENTRY_PENDING_UNTIL=Date.now()+30000;
    return true;
  }
  function autoVuotTick(scope=W.KVPV_FAR_SCOPE?.status?.()){
    publishManualForce();
    autoVuot.lastReason='idle';autoVuot.ready=false;
    if(!requested||W.__KVPV_UNIVERSAL_HALTED===true){autoVuot.lastReason='tq_not_requested';return;}
    // Track last live wave on EVERY tick, not only while quest gate is
    // blocked: gate flapping otherwise left lastLiveAt stale and the
    // quest_first exit fired seconds after real casting (live 09:29 VN).
    if(String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0)autoVuot.lastLiveAt=Date.now();
    if(String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0&&!W._Ba?._rJ?._O$?.ins?.target){try{W._Ba._rJ._O$.ins.selectTar?.(1,-1);}catch(_){}}
    // Singularity: native client casts. Keep stage auto ON and target
    // selected every tick; other paths clearing auto must not freeze cast.
    if(W.KVPV_SINGULARITY!==0&&W.KVPV_SINGULARITY!==false&&String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true&&liveMonsters()>0){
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
      if(insideTQ&&Date.now()-questFirstExitAt>=15000){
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
        const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope?.kind??STAGE_KIND,farStandoffGoal());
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
      if(autoVuot.loop.pendingEntryAt&&verifiedInsideTQ(scope)){autoVuot.loop.confirmedEnters++;autoVuot.lastLiveAt=Date.now();autoVuot.loop.pendingEntryAt=0;W.__KVPV_TQ_ENTRY_PENDING_UNTIL=0;autoVuot.loop.entryTimeouts=0;autoVuot.loop.entryBackoffUntil=0;autoVuot.manualForceUntil=0;publishManualForce();autoVuot.manualRetryExitFirst=false;autoVuot.manualExit.awaitingSince=0;autoVuot.manualGiveUpReason='';}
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
        (es.type===35||es.type===135||
         (String(scope?.kind??'')===STAGE_KIND&&scope?.inside===true))
          ?'landed_stage_unverified:'+es.live+'/t'+es.type
          :foreignInstance()
            ?'still_foreign_instance:'+es.live+'/t'+es.type+
              (es.mission?'/mission':'')+(es.common?'/common':'/foreign')
            :'no_verified_entry');
    }
    if(!verifiedInsideTQ(scope)&&autoVuot.loop.pendingEntryAt&&Date.now()-autoVuot.loop.pendingEntryAt>=30000){
      autoVuot.loop.pendingEntryAt=0;autoVuot.loop.entryTimeouts++;
      // Repeated unconfirmed entries back off exponentially (30s,60s,
      // 120s... cap 300s) instead of pressing into a broken entry loop.
      // A manual overlay click bounds this differently: up to 3 forced
      // presses with no backoff, then give up loudly instead of silently.
      const wasManual=Date.now()<autoVuot.manualForceUntil;
      const manualRetry=wasManual&&autoVuot.manualForceAttempts<3;
      if(manualRetry)autoVuot.manualRetryExitFirst=true;
      autoVuot.loop.entryBackoffUntil=manualRetry?0:
        Date.now()+Math.min(300000,30000*Math.pow(2,autoVuot.loop.entryTimeouts-1));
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
      if(autoVuot.manualForceAttempts===0)autoVuot.loop.pendingEntryAt=0;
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
        if(autoVuot.manualNativePanelNext){
          nativePanelFlow(scope);return;}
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
      const liveMonsters=()=>{
        const mo=W._Ba?._$a?._yo?.ins?.monsters;
        return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
      };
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
      if(W._Ba?._$a?.SceneUtil?.isCommonScene===true&&!tqBossProof(scope)){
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
        autoVuot.loop.enters++;autoVuot.loop.pendingEntryAt=Date.now();autoVuot.loop.lastAt=Date.now();W.__KVPV_TQ_ENTRY_PENDING_UNTIL=Date.now()+30000;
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
      const smon=W._Ba?._$a?._yo?.ins?.monsters;
      const salive=smon?(Array.isArray(smon)?smon.length:Object.keys(smon).length):0;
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
  const control=Object.freeze({
    start(options={}){
      requested=true;armTimer();
      // Live 2026-12-25 18:55: clicking Thien Quan 3/3 changed nothing
      // for 60s -- a stale entry backoff/pending press from an earlier
      // failed entry silently ate the click. A manual click is a fresh
      // order: clear backoff and pending so entry presses now.
      if(options?.manual===true){autoVuot.loop.entryBackoffUntil=0;
        autoVuot.loop.pendingEntryAt=0;autoVuot.loop.entryTimeouts=0;
        autoVuot.commonExit.since=0;
        // Click is a fresh order to enter unless verifiably inside real
        // Thien Quan (then it only re-arms; no re-entry spam). Force
        // window bounds silent-refusal retries to 3 presses / 120s.
        if(verifiedInsideTQ(W.KVPV_FAR_SCOPE?.status?.())){
          autoVuot.manualForceUntil=0;autoVuot.manualForceAttempts=0;
          autoVuot.lastReason='manual_tq_click_inside_verified';
        }else{
          autoVuot.manualForceUntil=Date.now()+120000;
          autoVuot.manualForceAttempts=0;autoVuot.manualRetryExitFirst=false;
          autoVuot.manualDirectNext=false;autoVuot.manualDirectTried=false;
          autoVuot.manualDirectEntries=0;autoVuot.manualDirectRejects=0;autoVuot.manualDirectLastAt=0;
          autoVuot.manualDirectArgs='';autoVuot.manualDirectRefreshed=false;
          autoVuot.manualDirectResets=0;autoVuot.manualEntryResetAt=0;
          autoVuot.manualSocketReconnects=0;autoVuot.manualSocketReconnectAt=0;
          autoVuot.manualNativePanelNext=false;autoVuot.manualNativePanelTried=false;
          autoVuot.manualNativePanelOpens=0;autoVuot.manualNativePanelClicks=0;
          autoVuot.manualNativePanelLastAt=0;autoVuot.manualNativePanelOpenedAt=0;
          autoVuot.manualNativePanelId=0;autoVuot.manualNativePanelBtn='';
          autoVuot.manualNativePanelLabels=[];
          autoVuot.manualNativePanelExitDone=false;
          autoVuot.manualNativePanelResetDone=false;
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
        const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(scope0?.kind??'THIEN_QUAN',farStandoffGoal());
        if(applied?.applied===false)throw Error('Far-ring skill package unavailable: '+applied.reason);
        __getKVPV2().armTianQuan();questFirstArmed=qf.allow;
        autoVuotTick();
      }catch(e){__getKVPV9()?.diagnostics?.record?.(e);console?.warn?.('[KVPV V1] Auto Thiên Quan:',String(e));throw e;}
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
          directEntries:autoVuot.manualDirectEntries,
          directRejects:autoVuot.manualDirectRejects,
          directTried:autoVuot.manualDirectTried===true,
          directArgs:autoVuot.manualDirectArgs||null,
          directResets:autoVuot.manualDirectResets,
          nativePanel:{next:autoVuot.manualNativePanelNext===true,
            tried:autoVuot.manualNativePanelTried===true,
            opens:autoVuot.manualNativePanelOpens,
            clicks:autoVuot.manualNativePanelClicks,
            panelId:autoVuot.manualNativePanelId||null,
            btn:autoVuot.manualNativePanelBtn||null,
            labels:autoVuot.manualNativePanelLabels,
            exitDone:autoVuot.manualNativePanelExitDone===true,
            clickState:autoVuot.manualNativePanelClickState},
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
          remainingMs:Math.max(0,autoVuot.manualForceUntil-Date.now())},
        settleMs:settle,settleInMs:at?Math.max(0,settle-(Date.now()-at)):0,
        presses:autoVuot.pressed,entries:autoVuot.entries,mapEntries:autoVuot.mapEntries,directChallenges:autoVuot.directChallenges,commonExits:autoVuot.commonExit.count,commonRecovers:autoVuot.commonExit.recovers,lastPressAt:autoVuot.lastAt,
        loop:{stages:autoVuot.loop.stages,exits:autoVuot.loop.exits,scopeChanges:autoVuot.loop.scopeChanges||0,enters:autoVuot.loop.enters,confirmedEnters:autoVuot.loop.confirmedEnters,pendingEntryAgeMs:autoVuot.loop.pendingEntryAt?Date.now()-autoVuot.loop.pendingEntryAt:0,entryTimeouts:autoVuot.loop.entryTimeouts,entryBackoffRemainingMs:Math.max(0,autoVuot.loop.entryBackoffUntil-Date.now()),
          inside:autoVuot.loop.wasInside,insideKey:autoVuot.loop.insideKey||'',
          lastAt:autoVuot.loop.lastAt||null,stageKey:autoVuot.loop.key||null},
        maintain:{rewrites:autoVuot.maintain.rewrites,key:autoVuot.maintain.key||null},
        autoLatch:{clears:autoVuot.autoLatch.clears,ms:autoLatchMs(),
          heldMs:autoVuot.autoLatch.since>0?Date.now()-autoVuot.autoLatch.since:null,
          key:autoVuot.autoLatch.key||null},
        tqStall:{recovers:autoVuot.tqStall.recovers,castRecovers:autoVuot.tqStall.castRecovers,progressAgeMs:autoVuot.tqStall.progressAt?Date.now()-autoVuot.tqStall.progressAt:null,key:autoVuot.tqStall.key||null},
        questFirstDeferred,questFirstReason:questFirstReason||null,
        lastReason:autoVuot.lastReason,reason:autoVuot.lastReason,
        diagnosis:autoVuot.loop.entryBackoffUntil>Date.now()?'đang chờ hết backoff vào ải sau lần vào không xác nhận':
          autoVuot.loop.pendingEntryAt?'đã xin vào ải, đang chờ xác nhận đã vào':
          autoVuot.loop.wasInside?'đang trong ải, đứng vòng 305 đánh boss'+(autoVuot.loop.scopeChanges?' (đã đổi tháp '+autoVuot.loop.scopeChanges+' lần)':''):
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
      if(W._Ba?._rJ?._O$?.ins?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return;
      const mode=(__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.(false));
      if(!mode||String(mode.mode??'OFF')!=='OFF'||mode.pendingTianQuanMode||mode.autoMaintain)return;
      if(mode.actorValid===false)return;
      const history=Array.isArray(mode.history)?mode.history:[];
      const lastStop=[...history].reverse().find(entry=>entry?.event==='STOP');
      if(!internalStop(lastStop?.detail))return;
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return;

      // Additional re-arm trigger: stuck in empty TQ stage (stageComplete, no monsters)
      // This handles the case where frozenStageExit couldn't run because model.auto was true
      const model=W._Ba?._Co?._Mo?.ins;
      const stage=W._Ba?._$a?._yo?.ins;
      const monsters=stage?.monsters;
      const alive=monsters?(Array.isArray(monsters)?monsters.length:Object.keys(monsters).length):0;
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

      if(W.KVPV_EVENT_PRIORITY?.hold?.())return;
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