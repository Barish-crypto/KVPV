/* ===== KVPV SRC =====
 * Chọn loại việc theo trạng thái gốc. activity() trả kind và direct.
 * Sai actor, halt, hoặc session không sẵn thì kind UNAVAILABLE.
 * Không tạo RPC mới, không click UI, không mua, không chat. Chỉ Tự Vượt và executor đã có được thực thi PvE.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Auto PvE + profile theo actor (autoPve, observeStageProgress, blankProfile...)
 *   2. M1 State Analysis Engine (snapshot / analyse, read-only)
 *   3. Bối cảnh + heartbeat + overlay far-ring (nút Thiên Quan / Linh Lung / Phù Văn)
 *   4. M2 rule engine, M3 decision, M5 budget, M6 planner, M7 gate, M4 observation, M10 safety
 *   5. Bảng ⚙ Module (bật/tắt, preset chế độ, lưu lựa chọn trong localStorage)
 *   6. Debug tools (Eruda / Chii, mặc định tắt)
 */
import {getKVPV_DAILY as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_RED_DOT_MODULE as __getKVPV4,getKVPV_V1 as __getKVPV5,getKVPV_WORLD_EYE as __getKVPV6} from '../api.mjs';
export function call_KVPV_CONTEXT_BRAIN_activity(...args){const target=globalThis["KVPV_CONTEXT_BRAIN"];const fn=globalThis["KVPV_CONTEXT_BRAIN"]?.["activity"];if(typeof fn!=='function')throw Error("KVPV_CONTEXT_BRAIN.activity is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONTEXT_BRAIN_plan(...args){const target=globalThis["KVPV_CONTEXT_BRAIN"];const fn=globalThis["KVPV_CONTEXT_BRAIN"]?.["plan"];if(typeof fn!=='function')throw Error("KVPV_CONTEXT_BRAIN.plan is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONTEXT_BRAIN_status(...args){const target=globalThis["KVPV_CONTEXT_BRAIN"];const fn=globalThis["KVPV_CONTEXT_BRAIN"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_CONTEXT_BRAIN.status is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_activity_1};
export {__esmLocal2 as local_plan_2};
export function initialize(){
  const old=globalThis.KVPV_CONTEXT_BRAIN;try{old?.stopAutoPve?.();}catch(e){try{globalThis.KVPV_INIT_ERRORS['43-context-brain.js:oldStop']=String(e?.message??e);}catch(_){}}

/* Context decisions use native state; only the existing stage controller executes PvE. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');
  const profileKey='KVPV_CONTEXT_BRAIN_PROFILE_V1:'+encodeURIComponent(actor);
  const maxContexts=1000,maxActionsPerContext=30,maxProfileChars=2000000;
  const profileState={status:'not_loaded',error:'',recoveredFrom:'',errorAt:0};
  let savedProfile=null,profileLoaded=false;
  /* ---- [1] Auto PvE controller + profile storage -------------------------- */
  const autoPve={enabled:false,timer:null,initTimer:null,initToken:0,startedAt:0,ownedStage:false,attempts:0,reason:'starting',lastError:''};
  const stageProgress={key:'',map:null,level:null,samples:0,lastChangeAt:0,completed:0,mapChanges:0};

  function observeStageProgress(now=Date.now()){
    const stage=W._Ba?._Co?._Mo?.ins;
    if(stage?.auto!==true){stageProgress.key='';stageProgress.samples=0;return;}
    const map=Number((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]),level=Number(stage.curLv);
    if(!Number.isSafeInteger(map)||map<1||!Number.isSafeInteger(level)||level<1)return;
    const key=map+':'+level;
    if(!stageProgress.key){
      stageProgress.key=key;stageProgress.map=map;stageProgress.level=level;
      stageProgress.samples=1;stageProgress.lastChangeAt=now;return;
    }
    if(key!==stageProgress.key){
      if(map===stageProgress.map&&level>stageProgress.level)stageProgress.completed+=level-stageProgress.level;
      if(map!==stageProgress.map)stageProgress.mapChanges++;
      stageProgress.key=key;stageProgress.map=map;stageProgress.level=level;
      stageProgress.samples=1;stageProgress.lastChangeAt=now;return;
    }
    stageProgress.samples=Math.min(1000000,stageProgress.samples+1);
  }

  function progressSnapshot(now=Date.now()){
    const stage=W._Ba?._Co?._Mo?.ins,active=stage?.auto===true&&!!stageProgress.key;
    const unchangedMs=active?Math.max(0,now-stageProgress.lastChangeAt):0;
    return {active,map:active?stageProgress.map:null,level:active?stageProgress.level:null,
      samples:active?stageProgress.samples:0,unchangedMs,
      possibleStall:active&&stageProgress.samples>=4&&unchangedMs>=60000,
      confidence:'low',completedStages:stageProgress.completed,mapChanges:stageProgress.mapChanges};
  }

  function autoPveStatus(){
    const daily=__getKVPV1(),stage=W._Ba?._Co?._Mo?.ins;
    return {enabled:autoPve.enabled,scope:'native_stage_progression_only',executor:'KVPV_DAILY.tuVuotIdle',
      ownedStage:autoPve.ownedStage,gameAuto:stage?.auto===true,attempts:autoPve.attempts,
      startedAt:autoPve.startedAt||null,reason:autoPve.reason,lastError:autoPve.lastError,
      controllerEnabled:daily?.tuVuotCanRun?.()===true,progress:progressSnapshot()};
  }

  function autoPveTick(){
    if(!autoPve.enabled)return autoPveStatus();
    // Context heartbeat rides this existing 1 s tick (throttled inside);
    // sampled before the actor/dead gates so those states are reported too.
    try{heartbeatSample();}catch(_){}
    const daily=__getKVPV1();
    try{
      if(!actor||actor!==String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED){
        autoPve.reason='actor_or_session';return autoPveStatus();
      }
      if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true){autoPve.reason='actor_dead';return autoPveStatus();}
      observeStageProgress();
      // M4 shadow sample: lỗi ở đây bị nuốt riêng, không được rơi vào catch
      // của auto-PvE (nếu rơi sẽ đổi reason thành executor_error).
      try{shadowSample();}catch(_){}
      if(__getKVPV2()?.manual===true){autoPve.reason='manual_entry_policy';return autoPveStatus();}
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){autoPve.reason='user_ui_active';return autoPveStatus();}
            if(__getKVPV4()?.ownsProgression?.()===true){autoPve.reason='red_dot_progression_owner';return autoPveStatus();}
      const questGate=farRingGate();
      if(!questGate.allow){autoPve.reason=questGate.reason;autoPve.ownedStage=false;return autoPveStatus();}
      const eventHold=__getKVPV3()?.hold?.();
      if(eventHold){autoPve.reason='event_reservation_'+String(eventHold.key??'active');return autoPveStatus();}
      const scene=W.KVPV?.core?.scene;
      if(typeof scene?.can!=='function'||typeof scene?.acquire!=='function'){
        autoPve.reason='scene_arbiter_unavailable';return autoPveStatus();
      }
      if(scene.can('stage')!==true){
        autoPve.reason=String(scene.reason?.('stage')??'scene_reserved');return autoPveStatus();
      }
      if(daily?.tuVuotCanRun?.()!==true){autoPve.reason='stage_controller_disabled';return autoPveStatus();}
      if(typeof daily?.tuVuotIdle!=='function')throw Error('KVPV_DAILY.tuVuotIdle is unavailable');
      if(autoPve.ownedStage){
        if(typeof daily.tuVuotProgressTick==='function')daily.tuVuotProgressTick();
        if(W._Ba?._Co?._Mo?.ins?.auto===true){
          autoPve.reason='native_stage_running';autoPve.lastError='';return autoPveStatus();
        }
        autoPve.ownedStage=false;
      }
      if(daily.tuVuotIdle()===true){
        autoPve.ownedStage=true;autoPve.attempts++;autoPve.reason='native_stage_started';
      }else autoPve.reason='waiting_native_stage_condition';
      autoPve.lastError='';
    }catch(error){
      autoPve.lastError=String(error?.message??error).slice(0,200);
      autoPve.reason='executor_error';
      console.error('[KVPV CONTEXT BRAIN] PvE executor tick failed:',error);
    }
    return autoPveStatus();
  }

  function startAutoPve({resumeController=false}={}){
    if(autoPve.enabled)return autoPveStatus();
    if(!actor||actor!==String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)
      return { ...autoPveStatus(), enabled:false, reason:'actor_or_session' };
    const daily=__getKVPV1();
    // Timer must exist before resuming the native controller, else a
    // timer failure leaves it running with ownedStage=false (unreclaimable).
    const schedule=__getKVPV5()?.timers?.setInterval??W.setInterval;
    if(typeof schedule!=='function')return { ...autoPveStatus(), reason:'timer_unavailable' };
    let resumed=false;
    if(resumeController&&daily?.tuVuotCanRun?.()!==true){
      if(typeof daily?.tuVuotStart!=='function')return { ...autoPveStatus(), reason:'stage_controller_unavailable' };
      if(W.KVPV_EVENT_PRIORITY?.canStageNow?.('stage:auto_pve')===false)return { ...autoPveStatus(), reason:'event_stage_hold' };
      const questGate=farRingGate();
      if(!questGate.allow)return { ...autoPveStatus(), reason:questGate.reason };
      daily.tuVuotStart();resumed=true;
    }
    autoPve.enabled=true;autoPve.startedAt=Date.now();autoPve.reason='starting';autoPve.lastError='';
    try{autoPve.timer=schedule(autoPveTick,1000);}
    catch(error){
      if(resumed)try{daily.tuVuotStop?.();}catch(_){}
      autoPve.enabled=false;autoPve.startedAt=0;autoPve.reason='timer_error';
      autoPve.lastError=String(error?.message??error).slice(0,200);
      console.error('[KVPV CONTEXT BRAIN] Cannot start PvE scheduler:',error);
      return autoPveStatus();
    }
    autoPveTick();
    return autoPveStatus();
  }

  function stopAutoPve(){
    // Invalidate any pending initializeAutoPve retry first: its closure used
    // to resurrect this instance after stop/hot-reload, running two ticks.
    autoPve.initToken++;
    if(autoPve.initTimer!==null){
      const cancelInit=__getKVPV5()?.timers?.clearTimeout??W.clearTimeout;
      if(typeof cancelInit==='function')cancelInit(autoPve.initTimer);
      autoPve.initTimer=null;
    }
    try{
      if(autoPve.timer!==null){
        const cancel=__getKVPV5()?.timers?.clearInterval??W.clearInterval;
        if(typeof cancel!=='function')throw Error('PvE brain timer cannot be cancelled');
        cancel(autoPve.timer);autoPve.timer=null;
      }
      if(autoPve.ownedStage){
        const daily=__getKVPV1();
        if(typeof daily?.tuVuotStop!=='function')throw Error('Owned native stage controller cannot be stopped');
        daily.tuVuotStop();autoPve.ownedStage=false;
      }
    }finally{
      // A throw above must not leave enabled:true with no timer: startAutoPve
      // early-returns on enabled, so the zombie could never restart.
      autoPve.enabled=false;autoPve.startedAt=0;autoPve.reason='stopped';
    }
    return autoPveStatus();
  }

  function initializeAutoPve(){
    if(!actor||actor!==String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return;
    // Defer until remaining-work owners exist: autoPve starting in
    // initialize before quest/daily/red owners made its first gate reads
    // unknown and could arm stage progression ahead of quest-first.
    let tries=0;
    const token=++autoPve.initToken;
    const attempt=()=>{
      if(token!==autoPve.initToken)return; // stopped/reloaded meanwhile
      autoPve.initTimer=null;
      const ownersReady=!!W.KVPV_QUEST_PRIORITY&&!!__getKVPV1()&&!!__getKVPV4();
      if(ownersReady||++tries>60){startAutoPve();return;}
      autoPve.reason='waiting_remaining_work_owners';
      const schedule=__getKVPV5()?.timers?.setTimeout??W.setTimeout;
      if(typeof schedule==='function')autoPve.initTimer=schedule(attempt,2000);
    };
    attempt();
  }

  function blankProfile(){return {version:1,actor,updatedAt:0,contexts:[]};}

  function storageError(status,error){
    profileState.status=status;profileState.errorAt=Date.now();
    profileState.error=String(error?.message??error??status).slice(0,200);
    console.warn('[KVPV CONTEXT BRAIN] profile storage '+status+': '+profileState.error);
  }

  function validProfile(value){
    if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1||value.actor!==actor||
      !Array.isArray(value.contexts)||value.contexts.length>maxContexts)return false;
    return value.contexts.every(c=>c&&typeof c==='object'&&!Array.isArray(c)&&
      Number.isSafeInteger(c.map)&&c.map>0&&typeof c.target==='string'&&c.target.length<=80&&
      typeof c.activity==='string'&&c.activity.length<=40&&
      typeof c.job==='string'&&c.job.length<=40&&Number.isSafeInteger(c.observations)&&c.observations>=0&&
      Number.isFinite(c.lastObservedAt)&&Array.isArray(c.actions)&&c.actions.length<=maxActionsPerContext&&
      c.actions.every(a=>a&&typeof a==='object'&&Number.isSafeInteger(a.panel)&&a.panel>=0&&
        typeof a.kind==='string'&&a.kind.length<=32&&Number.isSafeInteger(a.seen)&&a.seen>=0&&
        Number.isSafeInteger(a.ready)&&a.ready>=0&&a.ready<=a.seen&&Number.isFinite(a.lastSeen)));
  }

  function loadProfile(){
    // A transient storage error must not lock the profile for the whole
    // session: retry the load after a 30s backoff.
    if(profileLoaded&&(savedProfile||(profileState.status!=='error'&&
      profileState.status!=='unavailable')))return savedProfile;
    if(profileLoaded&&Date.now()-profileState.errorAt<30000)return savedProfile;
    profileLoaded=false;
    if(!actor){storageError('unavailable','actor identity is unavailable');profileLoaded=true;return null;}
    try{
      const storage=W.localStorage;
      if(typeof storage?.getItem!=='function'){storageError('unavailable','localStorage.getItem is not available');profileLoaded=true;return null;}
      const raw=storage.getItem(profileKey);
      if(raw===null){savedProfile=blankProfile();profileState.status='ready';profileState.error='';profileState.recoveredFrom='';profileLoaded=true;return savedProfile;}
      const resetProfile=reason=>{
        console.warn('[KVPV CONTEXT BRAIN] profile storage corrupt: '+reason+'; resetting');
        try{storage.removeItem(profileKey);}catch(_){}
        savedProfile=blankProfile();profileState.status='ready';profileState.error='';profileState.recoveredFrom=reason;profileLoaded=true;
        return savedProfile;
      };
      if(typeof raw!=='string'||raw.length>maxProfileChars)return resetProfile('stored profile exceeds its size limit');
      let parsed=null;
      try{parsed=JSON.parse(raw);}catch(error){return resetProfile('stored profile invalid JSON');}
      if(!validProfile(parsed))return resetProfile('stored profile failed validation');
      savedProfile=parsed;profileState.status='ready';profileState.error='';profileState.recoveredFrom='';profileLoaded=true;
      return savedProfile;
    }catch(error){storageError('error',error);profileLoaded=true;return null;}
  }

  function persistProfile(){
    if(!savedProfile||profileState.status==='corrupt'||profileState.status==='unavailable')return false;
    if(profileState.status==='error'&&Date.now()-profileState.errorAt<30000)return false;
    try{
      const storage=W.localStorage;
      if(typeof storage?.setItem!=='function')throw Error('localStorage.setItem is not available');
      storage.setItem(profileKey,JSON.stringify(savedProfile));
      profileState.status='ready';profileState.error='';return true;
    }catch(error){storageError('error',error);return false;}
  }

  function profileSnapshot(){
    const data=loadProfile();
    return {enabled:true,status:profileState.status,error:profileState.error,recoveredFrom:profileState.recoveredFrom,actorScoped:true,
      maxContexts,maxActionsPerContext,contexts:data?data.contexts.map(c=>({...c,actions:c.actions.map(a=>({...a}))})):[]};
  }

  function clearProfile(){
    try{
      if(!actor)throw Error('actor identity is unavailable');
      const storage=W.localStorage;
      if(typeof storage?.removeItem!=='function')throw Error('localStorage.removeItem is not available');
      storage.removeItem(profileKey);
      savedProfile=blankProfile();profileLoaded=true;profileState.status='ready';profileState.error='';profileState.recoveredFrom='';
      return {ok:true,profile:profileSnapshot()};
    }catch(error){storageError('error',error);return {ok:false,status:profileState.status,error:profileState.error};}
  }

  function activity(){

    if(!actor||actor!==String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return {kind:'UNAVAILABLE',direct:false,reason:'actor_or_session'};

    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true)return {kind:'DEAD',direct:false,reason:'wait_revive'};

    const q=__getKVPV1()?.quickState?.();

    if(['entering','exiting','matching','result'].includes(q?.step))return {kind:'TRANSITION',direct:false,reason:q.step};

    const ui=(W.KVPV_NATIVE?.panelManager()??W._ft?._Y4n?.ins),Type=W._Ba?._We?._p9i,p=ui?.getPanelById?.(297),m=W._Ba?._We?._eJ?.inst;

    const mission=(W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.isInMission===true;

    if(mission&&typeof Type==='function'&&p instanceof Type&&p.parent&&p.visible!==false&&ui?.isOpened?.(297)===true&&Number(m?.cpInfo?.[0])>0)

      return {kind:'TRAN_MA',direct:q?.running===true,reason:'native_panel_and_active_timer',remainingMs:Number(m.cpInfo[0]),damage:String(m.ht??'').slice(0,80)};

    if(q?.running===true&&q.step==='fighting')return {kind:'DAILY_FIGHT',direct:true,reason:String(q.job??'').slice(0,80)};

    if(!mission&&W._Ba?._$a?.SceneUtil?.isCommonScene===true)return {kind:'COMMON',direct:false,reason:'idle_rules_apply'};

    return {kind:'OTHER_MAP',direct:false,reason:'use_existing_combat_scope_rules'};

  }
__esmLocal1=activity;

  /* ---- M1 State Analysis Engine (read-only) -------------------------------
   * snapshot()/analyse() chỉ đọc: không combat, không RPC, không moveTo, không
   * timer, không ghi model, không gọi recover(). Nguồn nào không đọc được thì
   * ghi vào missing[] kèm lý do thay vì đoán.
   * Cache 250 ms khoá theo actor: đổi actor thì bỏ cache, không phục vụ dữ liệu
   * của phiên trước. Tắt bằng stateEngine.setEnabled(false).
   */
  const stateEngine={enabled:true,cacheMs:250,maxBlockers:16,maxHints:8,maxMissing:16};
  const snapCache={at:0,actor:'',skip:false,value:null};
  const analyseCache={at:0,actor:'',skip:false,value:null};
  const quotaCache={at:0,actor:'',value:null};

  const finiteOrNull=value=>{const n=Number(value);return Number.isFinite(n)?n:null;};
  const textOf=(value,max=120)=>value==null?'':String(value).slice(0,max);
  const sessionActor=()=>String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'');
  const ownedNow=()=>!!actor&&actor===sessionActor()&&W.__KVPV_UNIVERSAL_HALTED!==true;
  const cacheTtl=()=>{const n=Number(stateEngine.cacheMs);return Number.isFinite(n)?Math.max(100,Math.min(5000,n)):250;};

  function cloneSnapshot(value){
    if(!value||typeof value!=='object')return null;
    const resources=value.resources||{},goals=value.goals||{};
    return {...value,
      map:value.map?{...value.map}:null,scope:value.scope?{...value.scope}:null,
      activity:value.activity?{...value.activity}:null,
      resources:{...resources,
        materialReserve:resources.materialReserve?{...resources.materialReserve}:null,
        dailyTrial:resources.dailyTrial?{...resources.dailyTrial}:null},
      goals:{...goals,
        event:goals.event?{...goals.event}:null,planner:goals.planner?{...goals.planner}:null,
        quest:goals.quest?{...goals.quest,
          task:goals.quest.task?{...goals.quest.task}:null,
          levelGoal:goals.quest.levelGoal?{...goals.quest.levelGoal}:null}:null,
        redDot:goals.redDot?{...goals.redDot}:null},
      blockers:(value.blockers||[]).map(item=>({...item})),
      missing:(value.missing||[]).map(item=>({...item}))};
  }

  function readMap(){
    const live=finiteOrNull(W._C?._Mn?._Cn?.currentID);
    const into=finiteOrNull((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]);
    const liveOk=live!==null&&live>0,intoOk=into!==null&&into>0;
    const id=liveOk?live:intoOk?into:null;
    // Scene proof (client audit): isCommonScene fail-opens when cfg is
    // missing and isInMission is a sticky latch, so neither alone proves
    // the scene. Proof = cfg exists + currentID=intoSce[0]=curSceneId +
    // switchState 3; common/mission derive from cfg type (0/35 common),
    // and a flag/type disagreement is a named stale anomaly.
    let cfg=null;try{cfg=id?W._ft?._po?.ins?.getCfgById?.(id):null;}catch(_){cfg=null;}
    const cfgType=cfg?finiteOrNull(cfg[7]):null;
    const curSceneId=finiteOrNull((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.curSceneId);
    const switchState=finiteOrNull(W._Ba?._$a?.SceneUtil?.switchState??
      (W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.switchState);
    const proof=!!cfg&&liveOk&&intoOk&&live===into&&curSceneId===into&&switchState===3;
    const typeCommon=cfgType===0||cfgType===35;
    const flagMission=(W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.isInMission===true;
    const anomaly=cfg&&cfgType!==null&&flagMission===typeCommon&&switchState===3
      ?'mission_flag_stale_vs_cfg_type':null;
    return {id,
      scene:finiteOrNull(W._Ba?._$a?.SceneUtil?.curScene),
      name:typeof cfg?.[1]==='string'&&cfg[1]?cfg[1]:null,
      cfgName:typeof cfg?.[1]==='string'&&cfg[1]?cfg[1]:null,
      cfgType,curSceneId,switchState,proof,
      proofReason:proof?'scene_proof_ok':!cfg?'scene_cfg_missing':
        !(liveOk&&intoOk&&live===into)?'scene_id_mismatch':
        curSceneId!==into?'cur_scene_id_mismatch':'switch_state_not_3',
      anomaly,
      common:cfg&&cfgType!==null?typeCommon:
        W._Ba?._$a?.SceneUtil?.isCommonScene===true,
      mission:cfg&&cfgType!==null?!typeCommon:flagMission,
      source:liveOk?'currentID':intoOk?'intoSce':null};
  }

  function readScope(){
    let raw=null;
    try{raw=W.KVPV_FAR_SCOPE?.status?.();}catch(_){raw=null;}
    if(!raw||typeof raw!=='object')return {inside:null,kind:null,effectiveKind:null,
      physical:null,current:null,floor:null,
      anyMap:null,stageBossMatches:null,source:'unavailable'};
    return {inside:raw.inside===true,kind:raw.kind==null?null:textOf(raw.kind,32),
      effectiveKind:raw.effectiveKind==null?null:textOf(raw.effectiveKind,32),
      physical:raw.physical==null?null:textOf(raw.physical,32),
      proof:raw.proof==null?null:textOf(raw.proof,32),
      current:finiteOrNull(raw.current),floor:finiteOrNull(raw.floor),
      anyMap:raw.anyMap===true?true:null,
      stageBossMatches:typeof raw.stageBossMatches==='boolean'?raw.stageBossMatches:null,
      source:'KVPV_FAR_SCOPE'};
  }

  function readResources(missing){
    const out={knbAllowed:false,materialReserve:null,dailyTrial:null};
    try{out.knbAllowed=W.KVPV_SPENDING_POLICY?.allowKNB===true;}
    catch(_){missing.push({field:'resources.knbAllowed',reason:'spending_policy_error'});}
    try{
      const reserve=W.KVPV_MATERIAL_RESERVE?.status?.();
      if(reserve&&typeof reserve==='object')out.materialReserve={active:reserve.active===true,
        applications:finiteOrNull(reserve.applications)};
      else missing.push({field:'resources.materialReserve',reason:'material_reserve_unavailable'});
    }catch(_){missing.push({field:'resources.materialReserve',reason:'material_reserve_error'});}
    // daily-trial status dựng danh sách ứng viên nên cache riêng 2000 ms để
    // snapshot vẫn rẻ khi được gọi 4 lần/giây.
    const now=Date.now();
    if(quotaCache.actor===actor&&now-quotaCache.at<2000&&quotaCache.value){
      out.dailyTrial={...quotaCache.value};
    }else{
      try{
        const trial=(W.KVPV_DAILY_TRIAL?.statusLite?.()??W.KVPV_DAILY_TRIAL?.status?.());
        if(trial&&typeof trial==='object'){
          out.dailyTrial={enabled:trial.enabled===true,inFlight:trial.inFlight===true,
            phase:textOf(trial.phase,40),knbInspireAllowed:trial.knbInspireAllowed===true};
          quotaCache.at=now;quotaCache.actor=actor;quotaCache.value={...out.dailyTrial};
        }else missing.push({field:'resources.dailyTrial',reason:'daily_trial_unavailable'});
      }catch(_){missing.push({field:'resources.dailyTrial',reason:'daily_trial_error'});}
    }
    return out;
  }

  function readGoals(missing,options){
    const out={dailyJob:null,dailyStep:null,dailyRunning:null,dailyOwner:null,
      event:null,eventSource:'not_read',
      planner:null,quest:null,redDot:null};
    try{
      const quick=__getKVPV1()?.quickState?.();
      if(quick){out.dailyJob=textOf(quick.job,40)||null;out.dailyStep=textOf(quick.step,40)||null;
        out.dailyRunning=typeof quick.running==='boolean'?quick.running:null;
        out.dailyOwner=textOf(quick.owner,24)||null;}
      else missing.push({field:'goals.dailyJob',reason:'daily_quick_state_unavailable'});
    }catch(_){missing.push({field:'goals.dailyJob',reason:'daily_quick_state_error'});}
    // hold() có thể ghi history (60 phần tử) khi hold key đổi. Caller chỉ đọc
    // thuần (constraints) bỏ qua nó bằng skipEventHold thay vì tự gọi lại.
    if(options?.skipEventHold===true)out.eventSource='skipped_by_caller';
    else try{
      const hold=__getKVPV3()?.hold?.();
      out.eventSource='KVPV_EVENT_PRIORITY';
      if(hold&&hold.key)out.event={key:textOf(hold.key,60),phase:textOf(hold.phase,20),
        mode:textOf(hold.mode,16),minutesUntil:finiteOrNull(hold.minutesUntil),
        priority:finiteOrNull(hold.priority),requiresManualEntry:hold.requiresManualEntry===true};
    }catch(_){missing.push({field:'goals.event',reason:'event_priority_error'});}
    try{
      const planner=W.KVPV_PROGRESS_PLANNER?.status?.();
      if(planner&&typeof planner==='object')out.planner={reason:textOf(planner.reason,60),
        selected:planner.plan?.selected??null,goalSource:planner.plan?.goal?.source??null};
    }catch(_){missing.push({field:'goals.planner',reason:'progress_planner_error'});}
    try{
      const quest=(W.KVPV_QUEST_PRIORITY?.statusLite?.()??W.KVPV_QUEST_PRIORITY?.status?.());
      if(quest&&typeof quest==='object'){
        const task=quest.task&&typeof quest.task==='object'?{id:textOf(quest.task.id,24)||null,
          state:finiteOrNull(quest.task.state),name:textOf(quest.task.name,80)||null,
          action:finiteOrNull(quest.task.action)}:null;
        const goal=quest.levelGoal&&typeof quest.levelGoal==='object'?{
          target:finiteOrNull(quest.levelGoal.target),current:finiteOrNull(quest.levelGoal.current),
          name:textOf(quest.levelGoal.name,80)||null}:null;
        out.quest={priority:quest.priority===true,reason:textOf(quest.reason,60),task,levelGoal:goal};
      }
    }catch(_){missing.push({field:'goals.quest',reason:'quest_priority_error'});}
    try{
      out.redDot={ownsProgression:__getKVPV4()?.ownsProgression?.()===true,blockingIds:null,
        blockingIdsNote:'not_read_in_snapshot'};
    }catch(_){missing.push({field:'goals.redDot',reason:'red_dot_error'});}
    return out;
  }

  function readBlockers(act,scope,map){
    const out=[];
    const push=(id,reason,source)=>{if(out.length<stateEngine.maxBlockers)
      out.push({id,reason:textOf(reason,120),source});};
    if(W.__KVPV_UNIVERSAL_HALTED===true)push('halted','universal_halted','window');
    if(!actor)push('actor','owner_actor_missing','window');
    else if(actor!==sessionActor())push('actor','actor_or_session_mismatch','window');
    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true)push('dead','actor_dead','window');
    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))push('user_ui','user_ui_active','window');
    try{if(__getKVPV2()?.manual===true)push('manual_entry','manual_entry_policy','KVPV_ENTRY_POLICY');}catch(_){}
    try{
      const scene=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.());
      if(scene?.owner)push('scene_owner',textOf(scene.owner,32)+'/'+textOf(scene.tag,32),'KVPV.core.scene');
      if(scene?.stage?.auto===true)push('native_stage_auto','native_auto_on','KVPV.core.scene');
    }catch(_){}
    if(act.kind==='TRANSITION')push('transition',act.reason,'activity');
    if(act.kind==='DEAD'&&!out.some(item=>item.id==='dead'))push('dead',act.reason,'activity');
    if(map.id===null)push('map_unknown','map_id_unreadable','snapshot.map');
    if(scope.inside===true&&!scope.kind)push('scope_kind_missing','far_scope_kind_missing','snapshot.scope');
    return out;
  }

  function snapshot(options){
    const at=Date.now();
    if(stateEngine.enabled!==true)return {version:1,actor,at,ageMs:0,quality:'unavailable',
      reason:'state_engine_disabled',map:null,scope:null,activity:null,resources:null,
      goals:null,blockers:[],missing:[]};
    const current=sessionActor(),skipHold=options?.skipEventHold===true;
    if(snapCache.value&&snapCache.actor===current&&current===actor&&
       W.__KVPV_UNIVERSAL_HALTED!==true&&
       snapCache.skip===skipHold&&at-snapCache.at<cacheTtl()&&options?.force!==true){
      const cached=cloneSnapshot(snapCache.value);
      if(cached){cached.ageMs=Math.max(0,at-snapCache.at);return cached;}
    }
    const missing=[],map=readMap();
    if(map.id===null)missing.push({field:'map.id',reason:'map_id_unreadable'});
    const scope=readScope();
    if(scope.source==='unavailable')missing.push({field:'scope',reason:'far_scope_unavailable'});
    let act;
    try{act=activity();}
    catch(error){act={kind:'UNAVAILABLE',direct:false,reason:'activity_error'};
      missing.push({field:'activity',reason:textOf(error?.message??error,80)});}
    const resources=readResources(missing),goals=readGoals(missing,options);
    const blockers=readBlockers(act,scope,map);
    const quality=!ownedNow()?'unavailable':missing.length?'partial':'ok';
    const value={version:1,actor:current,at,ageMs:0,quality,
      reason:quality==='unavailable'?'actor_or_session':missing.length?'partial_sources':'ok',
      map,scope,
      activity:{kind:textOf(act.kind,24),direct:act.direct===true,reason:textOf(act.reason,80)},
      resources,goals,blockers,missing:missing.slice(0,stateEngine.maxMissing)};
    if(quality!=='unavailable'){snapCache.at=at;snapCache.actor=current;
      snapCache.skip=skipHold;snapCache.value=value;}
    return cloneSnapshot(value);
  }

  function analyse(options){
    const at=Date.now();
    const state=snapshot(options);
    if(stateEngine.enabled!==true||state.quality==='unavailable')
      return {version:1,actor:state.actor,at,ageMs:0,quality:'unavailable',reason:state.reason,
        state,progress:null,combat:null,anomalies:[],confidence:'none'};
    const current=state.actor;
    if(analyseCache.value&&analyseCache.actor===current&&
       analyseCache.skip===(options?.skipEventHold===true)&&
       at-analyseCache.at<cacheTtl()&&options?.force!==true){
      return {...analyseCache.value,ageMs:Math.max(0,at-analyseCache.value.at),
        state:cloneSnapshot(analyseCache.value.state),
        anomalies:analyseCache.value.anomalies.map(item=>({...item,evidence:item.evidence.slice()}))};
    }
    let progress=null;
    try{progress=progressSnapshot(at);}catch(_){progress=null;}
    let combat=null;
    try{
      const stall=W.KVPV_COMBAT_STALL?.status?.();
      if(stall&&typeof stall==='object')combat={state:textOf(stall.progress?.state,32)||null,
        diagnosis:textOf(stall.diagnosis?.code,48)||null,
        confidence:textOf(stall.diagnosis?.confidence,16)||null,
        actorMatches:stall.actorMatches===true,
        hints:Array.isArray(stall.hints)?stall.hints.slice(0,stateEngine.maxHints)
          .map(hint=>textOf(hint,48)):[]};
    }catch(_){combat=null;}
    const anomalies=[];
    if(progress?.possibleStall)anomalies.push({id:'stage_progress_stall',confidence:'low',
      evidence:['samples:'+String(progress.samples),'unchangedMs:'+String(progress.unchangedMs)]});
    if(combat?.state==='possible_stall')anomalies.push({id:'combat_possible_stall',
      confidence:textOf(combat.confidence,16)||'low',evidence:combat.hints.slice(0,4)});
    if(state.map.id===null)anomalies.push({id:'map_unknown',confidence:'high',
      evidence:['map_id_unreadable']});
    if(state.scope.inside===true&&!state.scope.kind)anomalies.push({id:'scope_kind_missing',
      confidence:'medium',evidence:['far_scope_inside_without_kind']});
    if(state.activity.kind==='TRANSITION')anomalies.push({id:'transition_in_progress',
      confidence:'high',evidence:[state.activity.reason]});
    const value={version:1,actor:current,at,ageMs:0,quality:state.quality,
      reason:anomalies.length?'anomalies_present':'nominal',
      state,progress,combat,anomalies,confidence:anomalies.length?'reduced':'nominal'};
    analyseCache.at=at;analyseCache.actor=current;
    analyseCache.skip=options?.skipEventHold===true;
    // state/anomalies are cloned per read; progress/combat are shared —
    // freeze them instead of cloning more (measured: 0 extra allocation).
    if(progress)Object.freeze(progress);
    if(combat){if(Array.isArray(combat.hints))Object.freeze(combat.hints);
      Object.freeze(combat);}
    analyseCache.value=value;
    return {...value,state:cloneSnapshot(state),
      anomalies:value.anomalies.map(item=>({...item,evidence:item.evidence.slice()}))};
  }

  /* ---- Context awareness (Abigail, mandatory) -----------------------------
   * context() là ảnh chụp đọc được liên tục: map/scene, việc/quest, mục tiêu,
   * bản thân, vòng, chiêu thường/Tuyệt Học/Phi Phong, 5 lane companion,
   * lease, panel đang mở, pending chấm đỏ/daily, build. Chỉ đọc field các
   * module đã maintain (contextDiag nhẹ của 08/50) + snapshot() cache 250 ms;
   * không gọi status() nặng (08/50/red-dot) trong đường này. Nguồn nào không
   * đọc được thì null + missing[] kèm lý do, dòng đọc hiện "? (lý do)" —
   * không bao giờ đoán (không mặc định vòng 310, không mặc định OUTSIDE).
   * Heartbeat lấy mẫu trong autoPveTick sẵn có, tiết chế 5 s, ring 60,
   * console.info khi signature đổi hoặc mỗi 30 s. Tắt: contextEngine.enabled
   * (toàn bộ) hoặc heartbeat.setEnabled(false) (chỉ lấy mẫu/log).
   */
  const contextEngine={enabled:true,heartbeat:true,sampleMs:5000,logMs:60000,minLogMs:20000,maxSamples:60};
  const contextCache={at:0,actor:'',value:null};
  let panelsCache={at:0,actor:'',value:null,firstSeen:{}};
  const heartbeatRing=[];
  const heartbeatState={samples:0,lastAt:0,lastLogAt:0,lastSignature:''};
  const MAP_LABELS=Object.freeze({THIEN_QUAN:'Thiên Quan',LINH_LUNG:'Linh Lung',
    PHU_VAN:'Phù Văn',TRU_TIEN:'Tru Tiên',EXPEDITION:'Viễn Chinh',ALL_BOSS:'Boss'});
  // Event/dungeon scene ids verified in source/live whose cfg name is
  // missing or unproven, so context printed unknown_scene_<id>_type_<t>
  // (Abigail live 2026-12-20: inside Dao Nguyen Dao Tri 2141 type22).
  const KNOWN_SCENE_LABELS=Object.freeze({2091:'Phó Bản Nhóm EXP',
    2141:'Đào Nguyên Dao Trì',2151:'BOSS Chiến Tuyến',2152:'BOSS Chiến Tuyến',
    2161:'Tranh Bá Đỉnh Cao',2162:'Chiến Trường Vinh Dự',2164:'Lãnh Địa BOSS',
    2171:'Tiên Tôn Đấu Kỹ',
    2181:'Hồng Hoang Bí Bảo',2191:'Tiên Ma Quyết Chiến',2192:'Tiên Ma Quyết Chiến',
    2193:'Tiên Ma Quyết Chiến',2194:'Tiên Ma Quyết Chiến',2241:'Tiên Phủ',
    2411:'Diệt Thổ Hào',2412:'Diệt Thổ Hào',2641:'Đua Thuyền Rồng',
    2711:'Boss Ma Thần',2811:'Tiên Duyên Tác Chiến',2813:'Tiên Duyên Tác Chiến',
    3001:'Chúa Tể Thiên Mộ',3002:'Chúa Tể Thiên Mộ',
    8501:'Kiếm Khiếu Quần Hùng'}); // 8501 live 2026-12-20; 3001/3002 type62
    // live 2026-12-21, client death panel cfg 3001 for scene type 62 and
    // type-62 boss is Thien Mo (red-dot 825), so the label is verified.
  const COMPANION_LABELS=Object.freeze({pet:'Linh Thú',fuwa:'Phúc Oa',ride:'Ngự Thú',
    than_thu:'Thần Thú',mansion:'Dinh Thự'});
  const COMPANION_KEYS=Object.freeze(['pet','fuwa','ride','than_thu','mansion']);
  // Static labels for panel ids verified in code/live; unknown ids stay
  // unlabeled rather than guessed. Module const: rebuilt per context()
  // before, pure allocation churn on the heartbeat path.
  const PANEL_LABELS=Object.freeze({12:'xac-nhan',22:'ket-qua-thang',23:'ket-qua-thua',
    31:'online-reward',49:'ket-qua',50:'ket-qua',92:'showcase',96:'loi-ich-roi-mang',
    118:'nap-dau',138:'chon-thuong',212:'chuc-mung',372:'quick-buy',675:'mat-ket-noi',
    676:'ket-noi-lai',802:'quick-buy',903:'auction',904:'auction',905:'auction',
    1293:'ket-qua',1766:'chon-thuong',2013:'ket-qua'});
  const unk=reason=>'? ('+reason+')';
  const agoText=(at,now)=>at?Math.max(0,Math.round((now-at)/100)/10)+'s trước':
    '? (cast_time_unknown)';
  const hpOf=raw=>Array.isArray(raw)&&Number(raw[1])>0?
    {hp:finiteOrNull(raw[0]),hpMax:finiteOrNull(raw[1]),
     hpPct:Math.max(0,Math.min(100,Math.round(Number(raw[0])*100/Number(raw[1]))))}:
    {hp:null,hpMax:null,hpPct:null};
  const posOf=raw=>{const x=Number(raw?.x),y=Number(raw?.y);
    return Number.isFinite(x)&&Number.isFinite(y)?{x:Math.round(x),y:Math.round(y)}:null;};

  function heartbeatStatus(){
    const reason=contextEngine.enabled!==true?'context_disabled':
      contextEngine.heartbeat!==true?'heartbeat_disabled':
      !autoPve.enabled?'auto_pve_off:'+autoPve.reason:'sampling';
    return {enabled:contextEngine.heartbeat!==false,contextEnabled:contextEngine.enabled===true,
      running:autoPve.enabled===true,reason,
      sampleMs:Math.max(1000,Number(contextEngine.sampleMs)||5000),
      samples:heartbeatRing.length,totalSamples:heartbeatState.samples,
      lastAt:heartbeatState.lastAt||null,lastLogAt:heartbeatState.lastLogAt||null,
      lastSignature:heartbeatState.lastSignature||null};
  }

  function contextLine(ctx,now){
    const seg=[];
    const map=ctx.map;
    seg.push('Map: '+(map.label?map.label+
      (map.id&&!map.label.includes('#'+map.id)?' #'+map.id:''):
      unk(map.labelReason||'map_label_unknown'))+
      (map.floor?' tầng '+map.floor:'')+' ['+(map.sceneType||unk('scene_type_unknown'))+']');
    seg.push('Việc: '+ctx.activity.kind+(ctx.daily.job?' · daily '+ctx.daily.job+
      (ctx.daily.step?'/'+ctx.daily.step:''):''));
    seg.push('Quest: '+(ctx.quest.task?.name||unk(ctx.quest.unknownReason||'quest_task_unknown')));
    const t=ctx.target;
    seg.push('Mục tiêu: '+(t.present===true?
      (t.name||('#'+(t.id??unk('target_id_unknown'))))+
        (t.hpPct!==null?' HP '+t.hpPct+'%':' HP '+unk('target_hp_unknown'))+
        (t.distance!==null?' cách '+Math.round(t.distance):' cách '+unk(t.distanceReason||'distance_unknown')):
      t.present===false?'không có':unk(t.unknownReason||'target_unknown')));
    seg.push('Bản thân: '+(ctx.self.dead===true?'ĐÃ CHẾT':
      ctx.self.hpPct!==null?'HP '+ctx.self.hpPct+'%':'HP '+unk('self_hp_unknown')));
    seg.push('Vòng: '+(ctx.ring.goal!==null?ctx.ring.goal:
      ctx.ring.goalReason==='not_far_ring_scope'?'n/a (ngoài far-ring)':
      unk(ctx.ring.goalReason||'ring_goal_unknown'))+
      (ctx.ring.distance!==null?' (đang '+Math.round(ctx.ring.distance)+')':''));
    const castSeg=(label,skill,extra)=>{
      if(!skill||skill.unknownReason)return label+' '+unk(skill?.unknownReason||'skill_unknown');
      const last=skill.lastId?'#'+skill.lastId+' '+agoText(skill.lastCastAt,now):'chưa cast';
      return label+' '+last+(extra||'')+
        (skill.reasonNotCast?' · chờ: '+skill.reasonNotCast:'');
    };
    seg.push(castSeg('Thường',ctx.skills.basic));
    seg.push(castSeg('Tuyệt Học',ctx.skills.tuyetHoc,
      ctx.skills.tuyetHoc&&!ctx.skills.tuyetHoc.unknownReason?
        ' · sẵn '+(ctx.skills.tuyetHoc.readyCount??unk('th_ready_unknown')):''));
    seg.push(castSeg('Phi Phong',ctx.skills.phiPhong));
    for(const key of COMPANION_KEYS){
      const lane=ctx.companions[key];
      if(!lane||lane.unknownReason){seg.push(COMPANION_LABELS[key]+' '+unk(lane?.unknownReason||'companion_unknown'));continue;}
      seg.push(COMPANION_LABELS[key]+' '+(lane.present===false?'vắng mặt':
        lane.lastSkill?'#'+lane.lastSkill+' '+agoText(lane.lastCastAt,now):'chưa cast')+
        (lane.inRange===false?' · ngoài tầm':'')+
        (lane.cooldownWaitMs>0?' · hồi '+lane.cooldownWaitMs+'ms':'')+
        (lane.reason&&!/native_cast$/.test(lane.reason)?' · '+lane.reason:'')+
        // waiting_native_*_skills means the native selector table holds no
        // row for this family; print the actual row ids so the live log
        // itself shows which skill ids the game exposes (2026-12-19:
        // Thần Thú/Ngự Thú stuck, ids unknown, console not readable).
        (/waiting_native_\w+_skills|than_thu_no_77xx/.test(lane.reason||'')&&Array.isArray(lane.selectorRowIds)?
          ' · rows['+lane.selectorRowIds.slice(0,16).join(',')+']':''));
    }
    seg.push('Panel: '+(ctx.panels.open?ctx.panels.open.length?ctx.panels.open.join(','):'không mở':
      unk(ctx.panels.unknownReason||'panels_unknown'))+
      (ctx.panels.popupSkipped?.length?' · popup chờ: '+ctx.panels.popupSkipped.slice(0,4).join(',')+(ctx.panels.popupSkipped.length>4?' +'+(ctx.panels.popupSkipped.length-4):''):'')+
      (ctx.panels.stuck?.length?' · Panel kẹt: '+ctx.panels.stuck.slice(0,4)
        .map(s=>s.id+' '+Math.round(s.openForMs/1000)+'s'+(ctx.panels.layers?.[s.id]!=null?' L'+ctx.panels.layers[s.id]:'')+(ctx.panels.types?.[s.id]===2?' dialog':ctx.panels.types?.[s.id]===1?' panel':'')+(ctx.panels.fc?.[s.id]?' fc'+ctx.panels.fc[s.id]:'')+(ctx.panels.closeOthers?.[s.id]?' dong-khac':'')+(ctx.panels.resCount?.[s.id]?' res'+ctx.panels.resCount[s.id]:'')).join(',')+(ctx.panels.stuck.length>4?' +'+(ctx.panels.stuck.length-4):''):'')+
      ((ctx.panels.popupSkipped?.length||ctx.panels.stuck?.length)&&ctx.panels.popupGate?
        ' · '+ctx.panels.popupGate:'')+(ctx.panels.popupPlanner?' · '+ctx.panels.popupPlanner:''));
    const leaseSeg=[];
    if(ctx.leases.scene?.owner)leaseSeg.push('scene:'+ctx.leases.scene.owner);
    for(const [lane,row] of Object.entries(ctx.leases.combatLanes||{}))
      if(row?.owner)leaseSeg.push(lane+':'+row.owner);
    for(const [res,row] of Object.entries(ctx.leases.botManager||{}))
      if(row?.file)leaseSeg.push(res+':'+row.file);
    seg.push('Lease: '+(leaseSeg.length?leaseSeg.join(' '):
      ctx.leases.unknownReason?unk(ctx.leases.unknownReason):'không ai giữ'));
    seg.push('Chấm đỏ: '+(ctx.pending.redDot.ownsProgression?'đang giữ progression':'không giữ')+
      ' · pending '+(ctx.pending.redDot.items===null?
        unk(ctx.pending.redDot.unknownReason||'red_dot_pending_unknown'):
        ctx.pending.redDot.items));
    const gate=ctx.questFirst;
    seg.push('Quest-first: '+(gate?(gate.allow?'clear — được chạy TQ/Linh Lung/Phù Văn':
      'CHẶN TQ/Linh Lung/Phù Văn · '+gate.reason+
      (gate.blocking?.length?' · còn '+gate.blocking.length+' việc ('+
        gate.blocking.slice(0,3).map(b=>b.source+':'+(b.label||b.id)).join(', ')+')':'')):
      unk('quest_first_gate_unavailable')));
    seg.push('Build: '+(ctx.build.id||unk(ctx.build.unknownReason||'build_unknown')));
    if(ctx.missing.length)seg.push('Thiếu: '+ctx.missing.map(m=>m.field).join(','));
    return seg.join(' · ');
  }

  function context(options){
    const at=Date.now(),current=sessionActor();
    // stateEngine off makes snapshot() return activity/map/goals null;
    // contextLine would crash on ctx.activity.kind instead of reporting
    // unavailable, so both kill switches share this shape.
    const disabledReason=contextEngine.enabled!==true?'context_disabled':
      stateEngine.enabled!==true?'state_engine_disabled':null;
    if(disabledReason)return {version:1,actor:current,at,ageMs:0,
      quality:'unavailable',reason:disabledReason,line:unk(disabledReason),
      signature:disabledReason,map:null,activity:null,quest:null,daily:null,
      target:null,self:null,ring:null,skills:null,companions:null,leases:null,
      panels:null,pending:null,questFirst:null,build:null,heartbeat:heartbeatStatus(),blockers:[],
      missing:[{field:'context',reason:disabledReason}]};
    if(contextCache.value&&contextCache.actor===current&&current===actor&&
       W.__KVPV_UNIVERSAL_HALTED!==true&&
       at-contextCache.at<cacheTtl()&&options?.force!==true){
      // Shallow copy only: deep JSON clone of the whole context on every
      // cached read was pure main-thread churn (freeze audit 2026-12-17).
      // Callers treat context as read-only diagnostics.
      return {...contextCache.value,ageMs:Math.max(0,at-contextCache.at),heartbeat:heartbeatStatus()};
    }
    const snap=snapshot(),missing=snap.missing.map(m=>({...m}));
    const miss=(field,reason)=>{if(missing.length<32&&
      !missing.some(m=>m.field===field))missing.push({field,reason});};
    // Map / scene: label chỉ từ kind đã resolve; tên map native không có
    // nguồn nhẹ đã xác minh nên unknown + lý do, không bịa tên.
    const scope=snap.scope||{},rawKind=scope.effectiveKind||scope.physical||scope.kind||null;
    // effectiveKind/physical chỉ là gợi ý "map far-ring có thể đang live"
    // (00-far-scope: type-35 + isInMission latch) và vẫn còn khi inside=false
    // hoặc scope cũ lệch map thật — dán nhãn từ đó làm context báo đang ở
    // Thiên Quan trong khi nhân vật ở map mặc định (Abigail live 2026-12-20).
    // Nhãn far-ring chỉ khi inside thật và scope.current khớp map.id.
    const kind=scope.inside===true&&rawKind&&
      (!scope.current||!snap.map?.id||scope.current===snap.map.id)?rawKind:null;
    // Naming without guessing: far-scope label, else proven cfg name, else
    // verified known event scene id, else unknown_scene_<id>_type_<cfgType>.
    const label=(kind&&MAP_LABELS[kind])||
      (snap.map?.proof&&snap.map.name?snap.map.name+' #'+snap.map.id+' type'+(snap.map.cfgType??'?'):null)||
      (KNOWN_SCENE_LABELS[snap.map?.id]?KNOWN_SCENE_LABELS[snap.map.id]+' #'+snap.map.id+' type'+(snap.map?.cfgType??'?'):null)||
      (snap.map?.id?'unknown_scene_'+snap.map.id+'_type_'+(snap.map?.cfgType??'unknown'):null);
    if(!label)miss('map.label',kind?'scope_kind_'+kind:'scope_kind_unknown');
    if(!snap.map?.name)miss('map.name',snap.map?.proofReason||'native_map_name_not_read');
    const map={id:snap.map?.id??null,label,labelReason:label?null:
        kind?'scope_kind_'+kind:'scope_kind_unknown',
      name:snap.map?.proof?snap.map.name:null,
      cfgName:snap.map?.cfgName??null,
      nameReason:snap.map?.proof?null:'scene_transitioning_'+(snap.map?.proofReason||'unknown'),
      cfgType:snap.map?.cfgType??null,proof:snap.map?.proof===true,
      proofReason:snap.map?.proofReason||null,anomaly:snap.map?.anomaly||null,
      sceneType:snap.map?.common?'common':snap.map?.mission?'mission':kind||null,
      scene:snap.map?.scene??null,common:snap.map?.common===true,
      mission:snap.map?.mission===true,source:snap.map?.source??null,
      scopeKind:kind,scopeKindRaw:rawKind,scopeCurrent:scope.current??null,
      scopeInside:scope.inside??null,floor:scope.floor??null};
    if(!map.sceneType)miss('map.sceneType','scene_type_unknown');
    const goals=snap.goals||{};
    const quest=goals.quest?{priority:goals.quest.priority,reason:goals.quest.reason||null,
        task:goals.quest.task,levelGoal:goals.quest.levelGoal,
        unknownReason:goals.quest.task?null:'quest_task_unavailable'}:
      {priority:null,reason:null,task:null,levelGoal:null,
        unknownReason:'quest_priority_unavailable'};
    if(quest.unknownReason)miss('quest',quest.unknownReason);
    const daily={job:goals.dailyJob,step:goals.dailyStep,running:goals.dailyRunning??null,
      owner:goals.dailyOwner??null,event:goals.event||null};
    // Self / target: đọc trực tiếp prop native, rẻ và không qua status().
    const actorObj=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins);
    let role=null,targetObj=null;
    try{role=W._C?._Ba?.instance?.getRole?.(Number(actor))??null;}catch(_){role=null;}
    try{targetObj=role?.getComponent?.(W._d?._Yct?._Het)?.target??null;}catch(_){targetObj=null;}
    const propOf=(obj,key)=>{try{return obj?.property?.get?.(key);}catch(_){return undefined;}};
    const selfPos=posOf(propOf(role,'position')),selfHp=hpOf(propOf(role,'hp'));
    const self={position:selfPos,...selfHp,dead:actorObj?.isDead===true,
      level:finiteOrNull(actorObj?.level)};
    if(!selfPos)miss('self.position','self_position_unreadable');
    if(self.hpPct===null)miss('self.hp','self_hp_unreadable');
    const targetPresent=targetObj?(targetObj.isValid!==false):role?false:null;
    const targetPos=targetPresent?posOf(propOf(targetObj,'position')):null;
    const targetHp=targetPresent?hpOf(propOf(targetObj,'hp')):{hp:null,hpMax:null,hpPct:null};
    const targetName=targetPresent?textOf(propOf(targetObj,'name'),60)||null:null;
    // Skill diag (08) + companion diag (50): nhẹ, field đã maintain.
    let diag=null,compDiag=null;
    try{diag=W.KVPV_SKILL_PACKAGE_PLAYER?.contextDiag?.()||null;}catch(_){diag=null;}
    try{compDiag=W.KVPV_COMPANION_COMBAT?.contextDiag?.()||null;}catch(_){compDiag=null;}
    if(!diag||typeof diag!=='object'){diag=null;miss('skills','skill_package_context_diag_unavailable');}
    if(!compDiag||typeof compDiag!=='object'){compDiag=null;miss('companions','companion_context_diag_unavailable');}
    let distance=selfPos&&targetPos?Math.hypot(selfPos.x-targetPos.x,selfPos.y-targetPos.y):null;
    if(distance===null&&Number.isFinite(diag?.ring?.distance))distance=diag.ring.distance;
    const target={present:targetPresent,
      id:targetPresent?textOf(propOf(targetObj,'id')??targetObj.id,40)||null:null,
      type:targetPresent?finiteOrNull(propOf(targetObj,'type')):null,
      name:targetName,...targetHp,position:targetPos,distance,
      distanceReason:distance!==null?null:'distance_unreadable',
      unknownReason:targetPresent===null?'player_role_unreadable':null};
    if(targetPresent===null)miss('target','player_role_unreadable');
    if(targetPresent&&distance===null)miss('target.distance','distance_unreadable');
    if(targetPresent&&target.hpPct===null)miss('target.hp','target_hp_unreadable');
    const ring={goal:Number.isFinite(diag?.ring?.goal)?diag.ring.goal:null,
      goalReason:diag?(diag.ring?.goalReason||null):'skill_package_context_diag_unavailable',
      farRing:diag?diag.ring?.farRing===true:null,distance,
      positioning:diag?diag.positioning===true:null};
    // Outside a far-ring scope there is no ring goal by design (generic boss
    // map 2101 live 2026-12-25): not missing data, do not flag it.
    if(ring.goal===null&&ring.goalReason!=='not_far_ring_scope')
      miss('ring.goal',ring.goalReason||'ring_goal_unknown');
    const skillUnknown=reason=>({lastId:null,lastCastAt:null,reasonNotCast:null,unknownReason:reason});
    let skills;
    if(!diag)skills={basic:skillUnknown('skill_package_context_diag_unavailable'),
      tuyetHoc:skillUnknown('skill_package_context_diag_unavailable'),
      phiPhong:skillUnknown('skill_package_context_diag_unavailable')};
    else{
      const waitReason=diag.castBlock||null;
      skills={
        basic:{...diag.basic,reasonNotCast:diag.castBlock||(diag.lastReason==='error'&&diag.lastError?'error:'+diag.lastError:diag.lastReason)||null,lastReason:diag.lastReason},
        tuyetHoc:{...diag.tuyetHoc,
          reasonNotCast:diag.tuyetHoc?.readyCount===0?
            'no_ready_tuyet_hoc'+(diag.tuyetHoc.nextReadyInMs>0?
              '_next_'+diag.tuyetHoc.nextReadyInMs+'ms':''):
            diag.tuyetHoc?.animWait?'tuyet_hoc_animation':waitReason,
          lastReason:diag.lastReason},
        phiPhong:{...diag.phiPhong,
          reasonNotCast:diag.phiPhong?.enabled!==true?'cloak_disabled':
            !diag.phiPhong.ids?.length?'no_cloak_skill_ids_maintained':waitReason,
          lastReason:diag.lastReason}};
    }
    const companions={};
    for(const key of COMPANION_KEYS){
      const lane=compDiag?.lanes?.[key];
      companions[key]=lane&&typeof lane==='object'?{label:COMPANION_LABELS[key],...lane}:
        {label:COMPANION_LABELS[key],present:null,enabled:null,lastSkill:null,
         lastCastAt:null,reason:null,inRange:null,cooldownWaitMs:null,
         unknownReason:'companion_context_diag_unavailable'};
    }
    // Leases: holder() từng resource (rẻ) + scene status (lane nhỏ).
    const leases={botManager:{},scene:null,combatLanes:{},unknownReason:null};
    const bm=W.KVPV_BOT_MANAGER;
    if(typeof bm?.holder==='function'){
      for(const res of ['scene','ui','progression','movement','cast']){
        try{const row=bm.holder(res);
          leases.botManager[res]=row?{file:textOf(row.file,60),tier:finiteOrNull(row.tier),
            expiresInMs:finiteOrNull(row.expiresInMs)}:null;}
        catch(_){leases.botManager[res]=null;}
      }
    }else{leases.botManager=null;miss('leases.botManager','bot_manager_holder_unavailable');}
    try{
      const scene=W.KVPV?.core?.scene,sceneStatus=(scene?.statusLite?.()??scene?.status?.());
      if(sceneStatus&&typeof sceneStatus==='object'){
        leases.scene={owner:textOf(sceneStatus.owner,40)||null,
          tag:textOf(sceneStatus.tag,40)||null,ttlMs:finiteOrNull(sceneStatus.ttlMs)};
        const lanes=sceneStatus.combatDispatch?.lanes||scene?.combat?.status?.()?.lanes||{};
        for(const [lane,row] of Object.entries(lanes))
          leases.combatLanes[lane]={owner:textOf(row?.owner,60)||null,
            settlingMs:finiteOrNull(row?.settlingMs)};
      }else{leases.unknownReason='scene_arbiter_unavailable';
        miss('leases.scene','scene_arbiter_unavailable');}
    }catch(_){leases.unknownReason='scene_status_error';miss('leases.scene','scene_status_error');}
    // Panel đang mở: openTable của UI native, lọc isOpened, cap 20.
    const panels={open:null,unknownReason:null};
    if(panelsCache.value&&panelsCache.actor===current&&Date.now()-panelsCache.at<1000)
      panels.open=panelsCache.value.slice();
    else try{
      const ui=(W.KVPV_NATIVE?.panelManager()??W._ft?._Y4n?.ins),table=ui?.openTable??ui?._H$t;
      if(ui&&table&&typeof table==='object'){
        // Filter isOpened FIRST, cap after: openTable retains closed
        // panels, so slice(0,80) before filtering hid high-id open
        // panels (Phúc Lợi closing root cause).
        panels.open=Object.keys(table)
          .filter(id=>{try{return ui.isOpened?.(Number(id))===true;}catch(_){return false;}})
          .map(Number).filter(Number.isFinite).slice(0,20);
        const seenAt=Date.now(),firstSeen={};
        for(const id of panels.open)
          firstSeen[id]=(panelsCache.actor===current&&panelsCache.firstSeen?.[id])||seenAt;
        // WinMgr: isOpen != isShow (panel loading/atlas async). Stuck means
        // visibly showed and blocking, so record showed ids from the table.
        const showed=panels.open.filter(id=>{try{return table[id]?.isShow!==false;}catch(_){return false;}});
        // HUD panels (1,2,3,4,5,28,692 in live log) stay open permanently
        // and sit in native isPowerModeUnClose; never report them stuck.
        const unclose=panels.open.filter(id=>{try{return ui.isPowerModeUnClose?.(id)===true;}catch(_){return false;}});
        const layers={},types={},fc={},closeOthers={},resCount={};for(const id of panels.open){try{const inst=ui.getPanelById?.(id)||ui.getDialogById?.(id);
          if(Number.isFinite(inst?.layer))layers[id]=inst.layer;
          const cfg=ui.getWindowConfigById?.(id);
          if(cfg&&(cfg[1]===1||cfg[1]===2))types[id]=cfg[1];
          if(cfg&&Number.isFinite(cfg[5]))fc[id]=cfg[5];
          if(cfg&&cfg[4]===1)closeOthers[id]=true;
          if(cfg)resCount[id]=Array.isArray(cfg[3])?cfg[3].length:cfg[3]?1:0;}catch(_){}}
        panelsCache={at:seenAt,actor:current,value:panels.open.slice(),firstSeen,showed,unclose,layers,types,fc,closeOthers,resCount};
      }else{panels.unknownReason='ui_open_table_unavailable';
        miss('panels','ui_open_table_unavailable');}
    }catch(_){panels.unknownReason='ui_open_table_error';miss('panels','ui_open_table_error');}
    // Popup chờ người chơi (skip vì phí/không xác minh): statusLite rẻ của 22,
    // để dòng context tự nói panel nào kẹt vì sao thay vì chỉ liệt kê id mở.
    panels.popupSkipped=[];panels.popupReason=null;panels.popupGate=null;panels.popupPlanner=null;
    try{const lite=W.KVPV_CONFIRM_POPUPS?.statusLite?.();
      if(lite&&typeof lite==='object'){panels.popupReason=textOf(lite.reason,40)||null;
        if(Array.isArray(lite.skipped))panels.popupSkipped=lite.skipped.slice(0,8).map(s=>textOf(s,60));
        if(lite.planner?.blocking)panels.popupPlanner='planner chặn eta '+Math.ceil((lite.planner.etaMs||0)/1000)+'s';
        if(Number.isFinite(lite.ticks))panels.popupGate='gate '+(lite.gateHits||0)+'/'+(lite.gateCalls||0)+' tick '+lite.ticks;}
    }catch(_){}
    // Panel mở liên tục >60s (không phải user đang mở) = kẹt chẩn đoán:
    // chỉ nêu tên trong log, không tự đóng ngoài các nhánh 22 đã sở hữu.
    panels.stuck=[];
    if(panels.open&&panelsCache.actor===current&&
       !(()=>{try{return Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0);}catch(_){return true;}})())
      for(const id of panels.open){
        if(Array.isArray(panelsCache.showed)&&!panelsCache.showed.includes(id))continue;
        if(Array.isArray(panelsCache.unclose)&&panelsCache.unclose.includes(id))continue;
        const openForMs=Date.now()-(panelsCache.firstSeen?.[id]||Date.now());
        if(openForMs>60000)panels.stuck.push({id,openForMs});
      }
    panels.labels={};panels.openForMs={};panels.layers=panelsCache.actor===current?{...(panelsCache.layers||{})}:{};
    panels.types=panelsCache.actor===current?{...(panelsCache.types||{})}:{};
    panels.fc=panelsCache.actor===current?{...(panelsCache.fc||{})}:{};
    panels.closeOthers=panelsCache.actor===current?{...(panelsCache.closeOthers||{})}:{};
    panels.resCount=panelsCache.actor===current?{...(panelsCache.resCount||{})}:{};
    if(panels.open)for(const id of panels.open){
      if(PANEL_LABELS[id])panels.labels[id]=PANEL_LABELS[id];
      const since=panelsCache.actor===current?panelsCache.firstSeen?.[id]:null;
      if(since)panels.openForMs[id]=Math.max(0,Date.now()-since);
    }
    // Pending: chấm đỏ status() nặng (probe hàng loạt) nên không đọc ở đây;
    // monitor EVAL đã có pending[] từ status của nó. Daily từ quickState rẻ.
    const questFirst=farRingGate({force:options?.force===true});
    for(const m of questFirst.missing||[])miss(m.field,m.reason);
    const redBlocking=(questFirst.blocking||[]).filter(b=>b.source==='red_dot').length;
    const pending={redDot:{ownsProgression:goals.redDot?.ownsProgression===true,
        items:redBlocking,unknownReason:null},
      daily:{job:daily.job,step:daily.step,running:daily.running},
      remaining:questFirst};
    const buildId=textOf(W.__KVPV_BUNDLE_BUILD||W.KVPV_V1?.build||W.__KVPV_LIVE_BUILD,24)||null;
    if(!buildId)miss('build','build_id_unavailable');
    const quality=snap.quality==='ok'&&(!diag||!compDiag)?'partial':snap.quality;
    const value={version:1,actor:current,at,ageMs:0,quality,
      reason:quality==='unavailable'?snap.reason:missing.length?'partial_sources':'ok',
      line:'',signature:'',map,activity:snap.activity,quest,daily,target,self,ring,
      skills,companions,leases,panels,pending,questFirst,
      build:{id:buildId,unknownReason:buildId?null:'build_id_unavailable'},
      heartbeat:heartbeatStatus(),blockers:snap.blockers,missing};
    value.line=contextLine(value,at);
    value.signature=JSON.stringify([map.id,kind,value.activity?.kind,daily.job,
      quest.task?.id||null,target.present,target.id,ring.goal,
      skills.basic.reasonNotCast,skills.tuyetHoc.readyCount??null,
      String(skills.tuyetHoc.reasonNotCast||'').replace(/_next_\d+ms/,''),skills.phiPhong.reasonNotCast,
      ...COMPANION_KEYS.map(k=>companions[k].reason),
      leases.scene?.owner||null,
      ...Object.values(leases.combatLanes).map(r=>r.owner),
      panels.open?panels.open.join(','):null,(panels.popupSkipped||[]).join(','),
      (panels.stuck||[]).map(s=>s.id).join(','),panels.popupPlanner?1:0,
      questFirst.decision,questFirst.reason,
      (questFirst.blocking||[]).map(b=>b.source+':'+b.id).join(','),buildId,
      missing.map(m=>m.field).join(',')]);
    if(quality!=='unavailable'){contextCache.at=at;contextCache.actor=current;
      // Cached reads shallow-copy the top level; freeze the panels nest so
      // a caller mutating panels.open cannot corrupt the shared cache.
      if(panels){for(const k of ['open','stuck','popupSkipped'])
        if(Array.isArray(panels[k]))Object.freeze(panels[k]);
        for(const k of ['labels','openForMs','layers','types','fc','closeOthers','resCount'])
          if(panels[k]&&typeof panels[k]==='object')Object.freeze(panels[k]);
        Object.freeze(panels);}
      contextCache.value=value;}
    return {...value};
  }


  /* ---- Quest-first gate (Abigail, 2026-12-17) ---------------------------
   * Chưa làm xong hết nhiệm vụ thì KHÔNG chạy Thiên Quan / Linh Lung /
   * Phù Văn. Aggregator đọc remainingWork() nhẹ của từng owner; actionable
   * hoặc unknown (thiếu/stale/không phân loại được) đều chặn fail-closed.
   * Excluded (no-touch/tiêu KNB/chat/tắt tay) và deferred (có nextAt) được
   * ghi lại nhưng không chặn mãi. Không gọi status() nặng của red-dot.
   */
  const remainingCache={at:0,actor:'',value:null};
  const REMAINING_SOURCES=Object.freeze([
    ['quest',()=>W.KVPV_QUEST_PRIORITY?.remainingWork?.()],
    ['daily',()=>__getKVPV1()?.remainingWork?.()],
    // redRemainingWork alone: remainingWork() also computes the mail
    // slice, which the mail source below reads separately.
    ['red_dot',()=>{const m=__getKVPV4();
      if(typeof m?.redRemainingWork==='function')return m.redRemainingWork();
      const r=m?.remainingWork?.();
      return r&&typeof r==='object'&&r.red_dot?r.red_dot:r;}],
    ['mail',()=>{const m=__getKVPV4();if(typeof m?.mailRemainingWork==='function')
        return m.mailRemainingWork();
      const r=m?.remainingWork?.();return r&&typeof r==='object'?r.mail:null;}],
    ['parallel',()=>W.KVPV_PARALLEL_ACTIONS?.remainingWork?.()],
    ['lilian',()=>W.KVPV_LILIAN_TEAM_REWARDS?.remainingWork?.()],
  ]);
  function remainingWork(options){
    try{W.KVPV_NO_TOUCH_SCENE?.checkInside?.();}catch(_){}
    const at=Date.now(),current=sessionActor();
    if(options?.force!==true&&remainingCache.value&&
       remainingCache.actor===current&&W.__KVPV_UNIVERSAL_HALTED!==true&&
       current===actor&&at-remainingCache.at<2500){
      const hit={...remainingCache.value,ageMs:Math.max(0,at-remainingCache.at)};
      try{const pl=W.KVPV_CONFIRM_POPUPS?.statusLite?.()?.planner;
        hit.plannerBlocking=Object.freeze({rank:10,blocking:pl?.blocking===true,etaMs:pl?.etaMs||0});}catch(_){}
      return hit;
    }
    const blocking=[],deferred=[],excluded=[],missing=[],sources={};
    let doneCount=0,unknownCount=0;
    const pushItem=(bucket,item,source)=>{if(bucket.length<80)bucket.push({
      id:textOf(item?.id,60)||source,label:textOf(item?.label,100)||null,
      state:textOf(item?.state,20),reason:textOf(item?.reason,100)||null,
      nextAt:item?.nextAt==null?null:finiteOrNull(item.nextAt),owner:textOf(item?.owner,60)||source,source,
      durationMs:finiteOrNull(item?.durationMs),expectedValue:finiteOrNull(item?.expectedValue),
      deadlineMs:finiteOrNull(item?.deadlineMs),travelMs:finiteOrNull(item?.travelMs),
      policyAllowed:item?.policyAllowed===false?false:true,
      attemptsLeft:finiteOrNull(item?.attemptsLeft),
      reward:textOf(item?.reward,100)||null,
      entryCondition:textOf(item?.entryCondition,100)||null,
      rank:finiteOrNull(item?.rank)});};
    if(!ownedNow()){
      const item={id:'actor',label:null,state:'unknown',
        reason:!actor?'owner_actor_missing':'actor_or_session_mismatch',
        nextAt:null,owner:'context',source:'context'};
      blocking.push(item);unknownCount++;
      missing.push({field:'remainingWork.actor',reason:item.reason});
    }
    for(const [source,read] of REMAINING_SOURCES){
      let slice=null,error=null;
      try{slice=read();}catch(e){error=e;}
      if(!slice||typeof slice!=='object'||!Array.isArray(slice.items)){
        const reason=error?'remaining_work_error':'remaining_work_unavailable';
        sources[source]={at:null,ageMs:null,quality:'unknown',unknownReason:reason};
        pushItem(blocking,{id:source,state:'unknown',reason},source);
        unknownCount++;missing.push({field:'remainingWork.'+source,reason});
        continue;
      }
      const sliceAt=slice.at==null?null:finiteOrNull(slice.at),ageMs=sliceAt===null?null:Math.max(0,at-sliceAt);
      const ttlMs=finiteOrNull(slice.ttlMs);
      // Fail-closed slice validation: invalid ttl/at/actor/quality is
      // unknown, never ok. Future at beyond clock skew is invalid too.
      const invalid=!ttlMs||ttlMs<=0||ttlMs>120000?'invalid_ttl_'+source:
        sliceAt===null||sliceAt>at+5000?'invalid_at_'+source:
        String(slice.actor??'')!==String(current)?'actor_mismatch_'+source:
        !['ok','unknown'].includes(slice.quality)?'invalid_quality_'+source:null;
      const stale=!invalid&&(ageMs>ttlMs);
      const quality=invalid||slice.quality==='unknown'||stale?'unknown':'ok';
      const unknownReason=invalid||(stale?'stale_'+source:
        textOf(slice.unknownReason,100)||null);
      sources[source]={at:sliceAt,ageMs,quality,unknownReason,
        enabled:slice.enabled===true?true:slice.enabled===false?false:null,
        manualOff:slice.manualOff===true?true:slice.manualOff===false?false:null};
      if(quality==='unknown'){
        pushItem(blocking,{id:source,state:'unknown',
          reason:unknownReason||'remaining_work_unknown'},source);
        unknownCount++;
        missing.push({field:'remainingWork.'+source,
          reason:unknownReason||'remaining_work_unknown'});
        continue;
      }
      if(slice.items.length>120){
        pushItem(blocking,{id:source+'_truncated',state:'unknown',
          reason:'remaining_items_truncated'},source);
        unknownCount++;missing.push({field:'remainingWork.'+source,reason:'remaining_items_truncated'});
      }
      for(const item of slice.items.slice(0,120)){
        const state=textOf(item?.state,20);
        if(state==='actionable')pushItem(blocking,item,source);
        else if(state==='unknown'){pushItem(blocking,item,source);unknownCount++;}
        else if(state==='deferred'){
          if(item?.nextAt==null||finiteOrNull(item.nextAt)===null){
            pushItem(blocking,{...item,state:'unknown',
              reason:'deferred_without_next_at'},source);unknownCount++;
          }else if(finiteOrNull(item.nextAt)<=at){
            // Deferred whose nextAt already passed is due work, not a
            // reason to clear the gate.
            pushItem(blocking,{...item,state:'actionable',
              reason:'deferred_due:'+String(item?.reason||'')},source);
          }else pushItem(deferred,item,source);
        }
        else if(state==='excluded')pushItem(excluded,item,source);
        else if(state==='done')doneCount++;
        else{pushItem(blocking,{...item,state:'unknown',
          reason:'remaining_state_unclassified'},source);unknownCount++;}
      }
    }
    const decision=unknownCount?'unknown':blocking.length?'blocked':'clear';
    // Live planner (Abigail 2026-12-21): order blocking work by the
    // global plan; gate decision itself is unchanged (fail-closed).
    let plan=null;
    try{
      const planned=W.KVPV_BOT_MANAGER?.planRemainingWork?.(
        {blocking,deferred,excluded},{now:at});
      if(planned&&Array.isArray(planned.plannedOrder)){
        const rank=new Map(planned.plannedOrder.map((id,i)=>[id,i]));
        blocking.sort((a,b)=>(rank.get(a.source+':'+a.id)??1e9)-
          (rank.get(b.source+':'+b.id)??1e9));
        plan={live:true,next:planned.next,nextOnTime:planned.nextOnTime,
          plannedOrder:planned.plannedOrder.slice(0,20),
          inversions:planned.inversions,coverage:planned.coverage,
          expectedValueOnTime:planned.expectedValueOnTime,
          lateCount:planned.lateCount};
      }
    }catch(_){plan=null;}
    const value={version:1,actor:current,at,ageMs:0,decision,plan,
      allow:decision==='clear',
      reason:decision==='clear'?'quest_first_clear':
        decision==='unknown'?'quest_first_unknown_remaining_work':
        'quest_first_unfinished_quest',
      blocking,deferred,excluded,doneCount,sources,missing,
      plannerBlocking:(()=>{try{const pl=W.KVPV_CONFIRM_POPUPS?.statusLite?.()?.planner;
        return Object.freeze({rank:10,blocking:pl?.blocking===true,etaMs:pl?.etaMs||0});}
        catch(_){return Object.freeze({rank:10,blocking:false,etaMs:0});}})()};
    if(current===actor){remainingCache.at=at;remainingCache.actor=current;
      // Cached reads shallow-copy; freeze buckets so a caller mutating
      // blocking/deferred cannot corrupt the quest-first gate cache.
      for(const bucket of [blocking,deferred,excluded,missing]){
        for(const item of bucket)Object.freeze(item);
        Object.freeze(bucket);}
      Object.freeze(sources);
      remainingCache.value=value;}
    return value;
  }
  // Stack trigger (Abigail, 2026-12-20): "đủ 3 stack thì bấm tự vượt cho
  // nó vào map thiên quan, đứng xa boss 310 khoảng cách để cast; Linh
  // lung, phù văn tương tự". The Thiên Kiếp stack is the stage model's
  // curWare (client _Eit() challenges only at curWare === cfg[2]); once
  // it reaches 3 (or the stage's own smaller needed) the far rings open
  // immediately instead of waiting for every quest/daily/red-dot/mail
  // item to clear. The stack is consumed by the challenge, so this is a
  // bounded preemption, not a repeal of quest-first: below 3 stacks the
  // gate is exactly as before. Linh Lung / Phù Văn have no stack of
  // their own (floor towers), so they share this trigger and keep their
  // own entry gates (Linh Lung power gate, Phù Văn next-floor cfg).
  // Manual-off, event hold, dead, user-UI and spend halts still apply in
  // the entry modules; this only lifts the quest-first wait.
  /* ---- [3] Far-ring stack + manual overlay (Thiên Quan / Linh Lung / Phù Văn) ---- */
  function tuVuotStack(){
    try{
      const m=W._Ba?._Co?._Mo?.ins;
      if(!m)return null;
      const wave=Number(m.curWare);
      if(!Number.isFinite(wave))return null;
      let needed=NaN;
      try{needed=Number(W._ft?._h$?.ins?.getCfgByLv?.(m.curLv)?.[2]);}catch(_){}
      const gate=Number.isFinite(needed)&&needed>=0?Math.min(3,needed):3;
      return {wave,needed:Number.isFinite(needed)?needed:null,gate,
        ready:wave>=gate,level:Number(m.curLv)||null};
    }catch(_){return null;}
  }
  // Entry consumes the stack, so the gate used to slam shut the moment
  // the actor landed inside Linh Lung / Phù Văn (30s limit per floor):
  // profile/arm then waited on the "finishing" monster check plus the
  // 1-10s retry timers, and the actor stood idle for seconds. Latch the
  // stack trigger: once ready, the gate stays open while INSIDE a far
  // ring, 35s per floor key, for up to 120s after the stack was last
  // ready. Outside the ring a consumed stack opens nothing new.
  const stackLatch={armedAt:0,scopeKey:'',insideDeadline:0};
  const FAR_KINDS=['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'];
  // Manual overlay (Abigail, 2026-12-20; chốt lại 2026-12-21): 3 element
  // ở góc trên màn hình. Linh Lung / Phù Văn KHÔNG tự động bật: chỉ khi
  // bấm nút overlay mới vào train (vượt quest-first, đúng map đó thôi);
  // quest clear / đủ 3 stack không còn tự mở hai map này. Thiên Quan giữ
  // nguyên: không cần click, đủ 3 stack tự bấm Tự Vượt, trong map 310.
  // Click lại nút đang active = tắt phiên train tay.
  // Live 2026-12-25 18:55: clicking Phu Van reset Linh Lung to
  // "bam train" and vice versa -- one shared session made the two
  // trains mutually exclusive. Each kind now holds its own session;
  // both stay armed, entry runs one map at a time.
  const manualFar={sessions:{}};
  function manualFarStatus(){
    const now=Date.now();
    for(const k of Object.keys(manualFar.sessions))
      if(now>manualFar.sessions[k].until)delete manualFar.sessions[k];
    const kinds=Object.keys(manualFar.sessions);
    const first=kinds[0]?manualFar.sessions[kinds[0]]:null;
    return {kind:kinds[0]||null,kinds,at:first?.at||null,
      until:first?.until||null,sessions:manualFar.sessions,stack:tuVuotStack()};
  }
  function requestFarRing(kind){
    kind=String(kind??'');
    if(kind!=='LINH'+'_LUNG'&&kind!=='PHU'+'_VAN')return manualFarStatus();
    const now=Date.now();
    if(manualFar.sessions[kind]&&now<=manualFar.sessions[kind].until){
      delete manualFar.sessions[kind];
      try{if(kind==='LINH'+'_LUNG')W.KVPV_LINHLUNG_TH?.stop?.();
        else W.KVPV_RUNE_BOSS?.stop?.();}catch(_){}
      return manualFarStatus();
    }
    manualFar.sessions[kind]={at:now,until:now+600000};
    try{if(kind==='LINH'+'_LUNG')W.KVPV_LINHLUNG_TH?.start?.({force:true,manualOverlay:true});
      else W.KVPV_RUNE_BOSS?.start?.();}catch(_){}
    return manualFarStatus();
  }
  const overlay={root:null,timer:null,buttons:{}};
  // Verified inside: scope claim plus scope.current agreeing with the
  // live map id. Live 2026-12-26 07:01 overlay read "trong map 310" on
  // the Vua Server generic boss map; the context label already required
  // this agreement (2026-12-20 map-default fix) but overlay/gate did
  // not, so a stale/misclassified scope latched the label and blocked
  // the Linh Lung manual session as manual_overlay_wait_exit forever.
  function verifiedInsideKind(scope){
    if(scope?.inside!==true)return null;
    const kind=scope.kind||scope.effectiveKind;
    if(!FAR_KINDS.includes(kind))return null;
    const live=finiteOrNull(W._C?._Mn?._Cn?.currentID);
    if(scope.current&&live&&scope.current!==live)return null;
    // Live 2026-12-26 07:32: overlay read "trong map 310" on the lava
    // boss map again -- this check never looked at proof, so a sticky
    // or unproven inside claim latched the label. TQ inside needs
    // current non-sticky proof, same as 11 verifiedInsideTQ.
    if(kind==='THIEN'+'_QUAN'&&(!scope.proof||scope.proof==='sticky'))return null;
    return kind;
  }
  // Live 2026-12-26 07:15: panel showed no build id and no TQ
  // reason, Chii console unreachable -- a silent TQ no-op could not
  // be diagnosed live. Overlay + panel head now carry build id and
  // manualForce/exitFirst/giveUpReason straight from 11 status.
  function tqStatusLine(){
    const build=String(W.__KVPV_BUNDLE_BUILD||'?');
    try{
      const st=W.KVPV_TQ_AUTO_CONTROL?.status?.(),mf=st?.manualForce||{};
      return 'build '+build+' · TQ '+(st?.lastReason||'?')+
        ' · force '+(mf.active?'on':'off')+' att '+(mf.attempts??0)+
        ' exit '+(mf.exitFirst?.sent??mf.exitFirst?.count??0)+
        (mf.retryExitFirst?' retryExitFirst':'')+(mf.inTeam?' inTeam':'')+
        ' direct:'+(mf.directEntries??0)+'/'+(mf.directRejects??0)+
        '/r'+(mf.directRearms??0)+
        '/'+(mf.directNext?'next':mf.directTried?'tried':'-')+
        (mf.directArgs?' directArgs:'+mf.directArgs:'')+
        ' freeze:'+(mf.freeze?'on':'off')+
        ' trueCommon:'+(mf.trueCommon?'yes':'no')+
        ' repeat:'+(mf.entryState?.repeat??'-')+
        ' socket:'+(mf.socket?(mf.socket.open?'open':'closed'):'?')+
        ' futile:'+(mf.exitFirst?.futileMap??'-')+
        ' nativePanel:disabled/'+(mf.nativePanel?.open?'open':'closed')+
        '/closes'+(mf.nativePanel?.closes??0)+
        (mf.panelLock?' panelLock:'+(mf.panelLockIds??'unknown'):'')+
        (mf.panelPreempt?' panelPreempt:'+mf.panelPreempt:'')+
        (mf.exitFirst?.landing?' landing:'+mf.exitFirst.landing.map+
          (mf.exitFirst.landing.mission?'/mission':'')+
          (mf.exitFirst.landing.common?'/common':'/foreign')+
          (mf.exitFirst.landing.type?'/t'+mf.exitFirst.landing.type:''):'')+
        (mf.giveUpReason?' · giveUp '+mf.giveUpReason:'')+
        (()=>{try{const k=W.KVPV_RANGE_KEEP310?.statusLite?.()??W.KVPV_RANGE_KEEP310?.status?.();
          const b=W.KVPV_BASIC310_UNIVERSAL?.status?.();
          return ' · range310:'+(k?(k.enabled?'on':'off')+'/'+(k.scope||'?')+'/'+(k.reason||'?')+
            (k.distance!=null?' d'+Math.round(k.distance):''):'missing')+
            ' basic310:'+(b?(b.enabled?'on':'off')+'/'+(b.reason||'?'):'missing');}catch(_){return ' · range310:?';}})()+
        (()=>{try{const sm=W.KVPV_RED_DOT_MODULE?.statusLite?.()?.smelt;if(!sm)return ' · smelt:?';
          const seg=(label,t)=>label+':'+(t?(t.reason||'?')+'/r'+(t.readyItems??'?')+'/h'+(t.heldItems??0)+
            (t.pendingItems?'/p'+t.pendingItems:'')+(t.blockedItems?'/b'+t.blockedItems:''):'?');
          return ' · smelt '+seg('equip',sm.equip)+' '+seg('holy',sm.holy)+' '+seg('pet',sm.pet);
        }catch(_){return ' · smelt:?';}})();
    }catch(_){return 'build '+build+' · TQ ?';}
  }
  // Compact panel header (Abigail 2026-12-28): the old head printed the full
  // tqStatusLine every second, which buried the active mode and read like a
  // wall of diagnostics. Keep the compact line in the header and move the
  // full diagnostics into a collapsible detail block inside the panel.
  function tqPanelHead(){
    const build=String(W.__KVPV_BUNDLE_BUILD||'?');
    let tq='?';try{tq=String(W.KVPV_TQ_AUTO_CONTROL?.status?.()?.lastReason||'?');}catch(_){}
    let r310='?',b310='?';
    try{const k=W.KVPV_RANGE_KEEP310?.statusLite?.()??W.KVPV_RANGE_KEEP310?.status?.();
      r310=k?(k.enabled?'on':'off')+'/'+(k.scope||'?'):'?';}catch(_){}
    try{const b=W.KVPV_BASIC310_UNIVERSAL?.status?.();
      b310=b?(b.enabled?'on':'off')+'/'+(b.reason||'?'):'?';}catch(_){}
    let mode='tự chọn';
    try{const st=modulePanelState();const p=MODULE_PRESETS.find(x=>x.id===st.__mode);
      if(p)mode=p.label;}catch(_){}
    return 'build '+build+' · chế độ: '+mode+' · TQ '+tq+' · 310 '+r310+' · basic '+b310;
  }
  // Entry-quota ledger readout for the Module panel (2026-12-29): declared
  // maps, exhausted/locked targets, denied count and last denial reason.
  function ledgerPanelText(){
    try{const s=W.KVPV_ENTRY_LEDGER?.summary?.();if(!s)return '';
      const ld=s.lastDenied;
      return 'Sổ lượt: '+Number(s.declared||0)+' map khai báo · chặn '+Number(s.blocked||0)+
        ' · khóa '+Number(s.stats?.locked||0)+' · từ chối '+Number(s.stats?.denied||0)+
        (ld?' · cuối: '+String(ld.target)+' '+String(ld.reason):'');}catch(_){return '';}}
  function ledgerPanelDetail(){
    const text=ledgerPanelText(),locked=[];
    try{const st=W.KVPV_ENTRY_LEDGER?.status?.();
      for(const r of (st?.targets||[])){
        if(!r||r.lockedDay!==true)continue;
        locked.push({target:Number(r.target),reason:String(r.blockedReason||'entry_locked_for_day'),
          source:String(r.remainingSource||'')});}
    }catch(_){}
    return {text,locked};}
  function tqOverlayReason(){
    try{
      const st=W.KVPV_TQ_AUTO_CONTROL?.status?.(),mf=st?.manualForce||{};
      const r=mf.giveUpReason||(mf.active?st?.lastReason:null);
      return r?' · '+String(r).slice(0,64):'';
    }catch(_){return '';}
  }
  function overlayLabel(kind){
    const st=manualFarStatus(),scope=readScope();
    const inside=verifiedInsideKind(scope)===kind;
    if(kind==='THIEN'+'_QUAN'){
      const s=st.stack;
      return 'Thiên Quan '+(s?Math.min(s.wave,s.gate)+'/'+s.gate+' stack':'…')+
        (inside?' · trong map 310':s?.ready?' · Tự Vượt!':' · tự vượt khi đủ 3')+
        (inside?'':tqOverlayReason());
    }
    const name=kind==='LINH'+'_LUNG'?'Linh Lung':'Phù Văn';
    return name+(inside?' · đang train 310':st.kinds.includes(kind)?' · đang vào… (bấm tắt)':' · bấm train');
  }
  function overlayTick(){
    try{
      const doc=W.document;
      if(!doc?.createElement||!doc.body)return;
      if(!overlay.root||!doc.body.contains(overlay.root)){
        const old=doc.getElementById?.('kvpv-far-overlay');old?.remove?.();
        const rootEl=doc.createElement('div');rootEl.id='kvpv-far-overlay';
        rootEl.style.cssText='position:fixed;left:8px;top:8px;z-index:2147483647;'+
          'display:flex;flex-direction:column;gap:6px;font:13px sans-serif';
        for(const kind of ['LINH'+'_LUNG','PHU'+'_VAN','THIEN'+'_QUAN']){
          const b=doc.createElement('button');b.type='button';
          b.dataset.kvpvFarKind=kind;
          b.style.cssText='padding:8px 10px;border:1px solid #d8a93c;border-radius:8px;'+
            'background:rgba(20,16,8,.82);color:#ffe9b0;cursor:pointer;text-align:left';
          b.addEventListener('click',ev=>{
            try{ev?.stopPropagation?.();}catch(_){}
            if(kind==='THIEN'+'_QUAN'){
              // Thiên Quan: click chỉ bật lại bộ tự vượt; vào map vẫn chờ
              // đủ 3 stack, trong map keeper giữ vòng 310.
              try{W.KVPV_TQ_AUTO_CONTROL?.start?.({manual:true});}catch(_){}
            }else requestFarRing(kind);
            overlayTick();
          });
          overlay.buttons[kind]=b;rootEl.appendChild(b);
        }
        doc.body.appendChild(rootEl);overlay.root=rootEl;
      }
      const headEl=doc.getElementById?.('kvpv-module-panel-head');
      if(headEl&&doc.getElementById?.('kvpv-module-panel')?.style?.display==='block'){
        const line=tqPanelHead();
        if(headEl.textContent!==line)headEl.textContent=line;
        const ledEl=doc.getElementById?.('kvpv-module-panel-ledger-summary');
        if(ledEl){const lt=ledgerPanelText();if(ledEl.textContent!==lt)ledEl.textContent=lt;}
        const detailEl=doc.getElementById?.('kvpv-module-panel-detail');
        if(detailEl){const full=tqStatusLine();if(detailEl.textContent!==full)detailEl.textContent=full;}
      }
      for(const kind of Object.keys(overlay.buttons)){
        const b=overlay.buttons[kind],label=overlayLabel(kind);
        if(b.textContent!==label)b.textContent=label;
        const active=manualFarStatus().kinds.includes(kind);
        b.style.background=active?'rgba(120,72,0,.92)':'rgba(20,16,8,.82)';
      }
    }catch(_){}
  }
  function startFarOverlay(){
    if(overlay.timer!==null)return;
    overlayTick();
    const schedule=__getKVPV5()?.timers?.setInterval??W.setInterval;
    if(typeof schedule==='function')overlay.timer=schedule(overlayTick,1000);
  }
  function farRingGate(options){
    try{
      const work=remainingWork(options);
      const manual=manualFarStatus();
      // Rank-1 manual TQ order in flight: armed Linh Lung/Phu Van
      // sessions wait (session stays armed, resumes after) instead
      // of racing TQ exit-first into their tower. Live 2026-12-26
      // 07:44 exit_first_sent -> press_sent -> landed Linh Lung.
      const want0=options?.kind?String(options.kind):null;
      if((want0==='LINH'+'_LUNG'||want0==='PHU'+'_VAN')&&
         Date.now()<Number(W.__KVPV_TQ_MANUAL_FORCE_UNTIL||0))
        return {...work,decision:'blocked',allow:false,
          reason:'manual_overlay_wait_tq_manual_force',
          manualKind:manual.kind,manualKinds:manual.kinds,
          stack:tuVuotStack(),questFirstReason:work.reason};
      if(manual.kinds.length){
        const now=Date.now(),scope=readScope();
        const insideKind=verifiedInsideKind(scope);
        if(insideKind&&manualFar.sessions[insideKind])
          manualFar.sessions[insideKind].until=now+300000;
        const want=options?.kind?String(options.kind):null;
        // TQ at full stack always passes a manual session; a session
        // for the wanted kind passes; being inside a far map finishes
        // that map. Other kinds wait only while actually inside one.
        if(want==='THIEN'+'_QUAN'&&tuVuotStack()?.ready===true)
          return {...work,decision:'clear',allow:true,
            reason:'tu_vuot_stack_ready_over_manual',manualKind:manual.kind,
            manualKinds:manual.kinds,stack:tuVuotStack(),questFirstReason:work.reason};
        const base={...work,manualKind:manual.kind,manualKinds:manual.kinds,stack:tuVuotStack()};
        if(want&&manual.kinds.includes(want)&&(!insideKind||insideKind===want))
          return {...base,decision:'clear',allow:true,
            reason:'manual_overlay_'+want.toLowerCase(),questFirstReason:work.reason};
        if(insideKind&&want===insideKind)
          return {...base,decision:'clear',allow:true,
            reason:'manual_overlay_finish_current',questFirstReason:work.reason};
        if(insideKind&&want)
          return {...base,decision:'blocked',allow:false,
            reason:'manual_overlay_wait_exit'};
        if(!want)return {...base,decision:'blocked',allow:false,
          reason:'manual_overlay_'+manual.kind.toLowerCase()+'_active'};
        // Wanted kind has no session and we are not inside: fall
        // through to manual_overlay_required below.
      }
      // Manual-only (Abigail, 2026-12-21): no overlay session above means
      // Linh Lung / Phù Văn never open on their own — not on quest-first
      // clear, not on 3 stacks, not on the stack latch. Thiên Quan and
      // no-kind (stage/daily) callers keep the old behaviour below.
      const wantKind=options?.kind?String(options.kind):null;
      if(wantKind==='LINH'+'_LUNG'||wantKind==='PHU'+'_VAN')
        return {...work,decision:'blocked',allow:false,
          reason:'manual_overlay_required_'+wantKind.toLowerCase(),
          manualKind:null,stack:tuVuotStack(),
          questFirstReason:work.reason};
      if(work.allow===true)return work;
      const stack=tuVuotStack(),now=Date.now();
      if(stack?.ready===true){
        stackLatch.armedAt=now;
        return {...work,decision:'clear',allow:true,
          reason:'tu_vuot_stack_ready',stack,
          questFirstReason:work.reason};
      }
      if(stackLatch.armedAt&&now-stackLatch.armedAt<120000){
        const scope=readScope(),kind=verifiedInsideKind(scope);
        if(kind){
          const key=kind+'/'+String(scope.current??'')+'/'+String(scope.floor??'');
          if(stackLatch.scopeKey!==key){
            stackLatch.scopeKey=key;stackLatch.insideDeadline=now+35000;
          }
          if(now<=stackLatch.insideDeadline){
            return {...work,decision:'clear',allow:true,
              reason:'tu_vuot_stack_latch',stack,
              stackLatch:{armedAt:stackLatch.armedAt,scopeKey:key,
                insideDeadline:stackLatch.insideDeadline},
              questFirstReason:work.reason};
          }
        }
      }else if(stackLatch.armedAt){stackLatch.armedAt=0;stackLatch.scopeKey='';
        stackLatch.insideDeadline=0;}
      return {...work,stack};
    }
    catch(e){return {version:1,actor:sessionActor(),at:Date.now(),ageMs:0,
      decision:'unknown',allow:false,reason:'quest_first_gate_error',
      blocking:[{id:'gate',label:null,state:'unknown',
        reason:textOf(e?.message??e,100)||'quest_first_gate_error',
        nextAt:null,owner:'context',source:'context'}],
      deferred:[],excluded:[],doneCount:0,sources:{},
      missing:[{field:'remainingWork',reason:'quest_first_gate_error'}],
      plannerBlocking:Object.freeze({rank:10,blocking:false,etaMs:0})};}
  }

  function heartbeatSample(){
    if(contextEngine.enabled!==true||contextEngine.heartbeat!==true)return null;
    const at=Date.now();
    if(at-heartbeatState.lastAt<Math.max(1000,Number(contextEngine.sampleMs)||5000))return null;
    heartbeatState.lastAt=at;
    const ctx=context();
    const row=Object.freeze({at,signature:ctx.signature,line:ctx.line,quality:ctx.quality});
    heartbeatRing.push(row);
    const cap=Math.max(1,Math.min(600,Number(contextEngine.maxSamples)||60));
    if(heartbeatRing.length>cap)heartbeatRing.splice(0,heartbeatRing.length-cap);
    heartbeatState.samples++;
    // Live 2026-12-25: signature churn (cooldown ms, lane reasons, panels)
    // logged ~1 line/s through Chii, costing main-thread + console time.
    // Change logs are floored at minLogMs; periodic log at logMs. The ring
    // still samples every sampleMs, so debug history is not lost.
    if((ctx.signature!==heartbeatState.lastSignature&&
        at-heartbeatState.lastLogAt>=Math.max(1000,Number(contextEngine.minLogMs)||20000))||
       at-heartbeatState.lastLogAt>=Math.max(1000,Number(contextEngine.logMs)||60000)){
      heartbeatState.lastSignature=ctx.signature;heartbeatState.lastLogAt=at;
      try{console.info('[KVPV CONTEXT] '+ctx.line);}catch(_){}
    }
    return {...row};
  }

  /* ---- M2 Unified Rule Engine (read-only, explainable) --------------------
   * Tổng hợp các cổng quyền đang có thành một câu trả lời cho từng capability.
   * Không quyết định hành động, không gọi sender/RPC/combat/moveTo/recovery,
   * không gọi EVENT_PRIORITY.hold() (dùng timeline.reservation, hàm thuần),
   * không gọi blockingRedIds(), không đọc pollingGap().
   * Fail-closed: thiếu dữ liệu => unknown, không bao giờ thành allow.
   */
  const CONSTRAINT_CAPABILITIES=Object.freeze(['combat','stage','daily','side_work',
    'scene_entry','spend_knb','upgrade']);
  const constraintCache={key:'',value:null};

  function cloneConstraints(value){
    if(!value||typeof value!=='object')return null;
    const facts=value.facts||{};
    return {...value,allowed:value.allowed.slice(),
      denied:value.denied.map(item=>({...item})),
      unknown:value.unknown.map(item=>({...item})),
      rules:value.rules.map(item=>({...item})),
      facts:{...facts,
        account:facts.account?{...facts.account}:null,
        event:facts.event?{...facts.event,reservation:facts.event.reservation?{...facts.event.reservation}:null}:null,
        reserve:facts.reserve?{...facts.reserve}:null,
        scope:facts.scope?{...facts.scope}:null,
        spending:facts.spending?{...facts.spending}:null,
        entryPolicy:facts.entryPolicy?{...facts.entryPolicy}:null,
        redDot:facts.redDot?{...facts.redDot}:null}};
  }

  function readPolicyFlag(holder,key){
    try{
      const policy=W[holder];
      if(policy&&typeof policy==='object'&&typeof policy[key]==='boolean')
        return {known:true,value:policy[key]===true};
    }catch(_){}
    return {known:false,value:false};
  }

  function readEventReservation(at){
    try{
      const timeline=W.KVPV?.timeline;
      if(!timeline||typeof timeline.reservation!=='function')return {known:false,value:null};
      const flags=__getKVPV1()?.config??null;
      const row=timeline.reservation({atMs:at,flags,forTask:'stage'});
      return {known:true,value:row?{key:textOf(row.key,60),phase:textOf(row.phase,20),
        priority:finiteOrNull(row.priority),minutesUntil:finiteOrNull(row.minutesUntil),
        requiresManualEntry:row.requiresManualEntry===true}:null};
    }catch(_){return {known:false,value:null};}
  }

  function constraints(options){
    const at=Date.now();
    const state=snapshot({skipEventHold:true,force:options?.force===true});
    if(stateEngine.enabled!==true||state.quality==='unavailable'){
      const reason=stateEngine.enabled!==true?'state_engine_disabled':
        (state.reason||'snapshot_unavailable');
      return {version:1,actor:state.actor,at,ageMs:0,quality:'unavailable',allowed:[],denied:[],
        unknown:CONSTRAINT_CAPABILITIES.map(id=>({id,rule:'snapshot',reason,source:'snapshot'})),
        evaluatedCount:CONSTRAINT_CAPABILITIES.length,summary:'unavailable:'+reason,rules:[],facts:{}};
    }
    const key=state.actor+'/'+state.at;
    if(constraintCache.key===key&&constraintCache.value&&options?.force!==true){
      const cached=cloneConstraints(constraintCache.value);
      if(cached){cached.ageMs=Math.max(0,at-cached.at);return cached;}
    }
    const rules=[],allowed=[],denied=[],unknown=[],facts={};
    const decide=(capability,rule,decision,reason,source,severity)=>{
      const text=textOf(reason,120);
      rules.push({capability,rule,decision,reason:text,source:String(source||'')});
      if(decision==='allow')allowed.push(capability);
      else if(decision==='deny')denied.push({id:capability,rule,reason:text,
        source:String(source||''),severity:severity==='block'?'block':'soft'});
      else unknown.push({id:capability,rule,reason:text,source:String(source||'')});
    };
    const sessionActorNow=String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'');
    const actorOk=!!state.actor&&state.actor===sessionActorNow;
    const halted=W.__KVPV_UNIVERSAL_HALTED===true;
    const dead=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true;
    const userUi=at<Number(W.__KVPV_USER_UI_UNTIL||0);
    const accountBlock=!actorOk?'actor_or_session_mismatch':halted?'universal_halted':
      dead?'actor_dead':userUi?'user_ui_active':null;
    facts.account={actorOk,halted,dead,userUi};
    const scene=W.KVPV?.core?.scene,sceneKnown=typeof scene?.reason==='function';
    const gateOf=who=>{
      try{const reason=scene.reason(who);
        return {ok:true,reason:reason==null?null:textOf(reason,120)};}
      catch(error){return {ok:false,reason:'scene_arbiter_error:'+textOf(error?.message??error,60)};}
    };
    const event=readEventReservation(at);
    facts.event={known:event.known,reservation:event.value};
    facts.scope={inside:state.scope?.inside??null,kind:state.scope?.kind??null};
    facts.activity=state.activity?.kind??null;
    facts.redDot=state.goals?.redDot?{...state.goals.redDot}:null;
    // combat / stage / daily: một nguồn trọng tài duy nhất (02-scene conflict()).
    const arbiter=(capability,who)=>{
      if(accountBlock){decide(capability,'account','deny',accountBlock,'window','soft');return;}
      if(!sceneKnown){decide(capability,'scene_arbiter','unknown','scene_arbiter_unavailable',
        'KVPV.core.scene');return;}
      if(who==='daily'&&!event.known){decide(capability,'event_calendar','unknown',
        'event_calendar_unavailable','KVPV.timeline');return;}
      const gate=gateOf(who);
      if(!gate.ok){decide(capability,'scene_arbiter','unknown',gate.reason,'KVPV.core.scene');return;}
      if(gate.reason){decide(capability,'scene_arbiter','deny',gate.reason,'KVPV.core.scene','soft');return;}
      if(who==='daily'&&event.known&&event.value){
        // Bất biến Events > Daily: reservation còn hiệu lực thì Daily không được
        // coi là hợp lệ, kể cả khi trọng tài chưa kịp báo.
        decide(capability,'event_over_daily','unknown',
          'event_reservation_without_daily_block:'+event.value.key,'cross_check');return;}
      decide(capability,'scene_arbiter','allow','scene_arbiter_clear','KVPV.core.scene');
    };
    arbiter('combat','combat');
    arbiter('stage','stage');
    arbiter('daily','daily');
    // side_work: việc phụ (quest/planner/red-dot) phải nhường event và quest lên cấp.
    if(accountBlock)decide('side_work','account','deny',accountBlock,'window','soft');
    else if(!event.known)decide('side_work','event_calendar','unknown',
      'event_calendar_unavailable','KVPV.timeline');
    else if(event.value)decide('side_work','event_over_daily','deny',
      'event_reservation:'+event.value.key,'KVPV.timeline','soft');
    else if(!state.goals||state.goals.quest===null)decide('side_work','quest_priority','unknown',
      'quest_priority_unavailable','KVPV_QUEST_PRIORITY');
    else if(state.goals.quest.priority===true)decide('side_work','level_up_quest_priority','deny',
      state.goals.quest.reason||'level_up_quest','KVPV_QUEST_PRIORITY','soft');
    else decide('side_work','event_over_daily','allow',
      'no_event_and_no_level_up_quest','KVPV.timeline');
    // scene_entry: manual policy, activity và transition.
    const manual=readPolicyFlag('KVPV_ENTRY_POLICY','manual');
    facts.entryPolicy={known:manual.known,manual:manual.known?manual.value:null};
    if(accountBlock)decide('scene_entry','account','deny',accountBlock,'window','soft');
    else if(!manual.known)decide('scene_entry','entry_policy','unknown',
      'entry_policy_unavailable','KVPV_ENTRY_POLICY');
    else if(manual.value)decide('scene_entry','manual_entry_policy','deny',
      'manual_entry_policy','KVPV_ENTRY_POLICY','block');
    else if(!state.activity||state.activity.kind==='UNAVAILABLE')decide('scene_entry','activity',
      'unknown','activity_unavailable','snapshot');
    else if(state.activity.kind==='TRANSITION')decide('scene_entry','activity_transition','deny',
      'activity_transition:'+state.activity.reason,'snapshot','soft');
    else decide('scene_entry','entry_policy','allow','manual_policy_off_and_activity_known',
      'KVPV_ENTRY_POLICY');
    // spend_knb: không bao giờ allow. Policy bật KNB cũng là vi phạm.
    const spending=readPolicyFlag('KVPV_SPENDING_POLICY','allowKNB');
    facts.spending={known:spending.known,allowKNB:spending.known?spending.value:null};
    if(!spending.known)decide('spend_knb','spending_policy','unknown',
      'spending_policy_unavailable','KVPV_SPENDING_POLICY');
    else if(spending.value)decide('spend_knb','knb_policy','deny',
      'knb_policy_enabled_unexpected','KVPV_SPENDING_POLICY','block');
    else decide('spend_knb','knb_policy','deny','allowKNB_false','KVPV_SPENDING_POLICY','block');
    // upgrade: chỉ xét được khi policy chi tiêu và material reserve đọc được.
    const reserve=state.resources?.materialReserve??null;
    facts.reserve=reserve?{active:reserve.active===true,applications:reserve.applications}:null;
    if(accountBlock)decide('upgrade','account','deny',accountBlock,'window','soft');
    else if(!spending.known)decide('upgrade','spending_policy','unknown',
      'spending_policy_unavailable','KVPV_SPENDING_POLICY');
    else if(!reserve)decide('upgrade','material_reserve','unknown',
      'material_reserve_unavailable','KVPV_MATERIAL_RESERVE');
    else decide('upgrade','resource_gates','allow',
      reserve.active===true?'reserve_active_native_queue_owns_allowlist':'reserve_inactive',
      'KVPV_MATERIAL_RESERVE');
    const value={version:1,actor:state.actor,at,ageMs:0,quality:state.quality,
      allowed,denied,unknown,evaluatedCount:rules.length,
      summary:allowed.length+'/'+CONSTRAINT_CAPABILITIES.length+' allowed, '+
        denied.length+' denied, '+unknown.length+' unknown',rules,facts};
    constraintCache.key=key;constraintCache.value=value;
    return cloneConstraints(value);
  }

  /* ---- M3 Decision Layer (advisory, explainable) -------------------------
   * Xếp hạng ứng viên bằng tổng có trọng số trên 4 mục tiêu. constraints() là
   * cổng cứng: deny => excluded, unknown => blocked, chỉ allow mới executable.
   * Không gọi executor/sender/RPC/moveTo/timer, không đổi thứ tự ưu tiên của
   * bất kỳ module nào. Không có cache riêng: mọi object trả về đều dựng mới.
   */
  const DECISION_WEIGHTS=Object.freeze({progress:0.35,event:0.30,resource:0.20,risk:0.15});
  const DECISION_THRESHOLD=0.5;
  const decisionEngine={threshold:DECISION_THRESHOLD,weights:{...DECISION_WEIGHTS}};

  const clamp01=value=>{const n=Number(value);return Number.isFinite(n)?
    Math.max(0,Math.min(1,n)):0;};
  const round4=value=>Math.round(clamp01(value)*10000)/10000;

  function decisionWeights(input){
    const source=input&&typeof input==='object'?input:null;
    const out={progress:Number(decisionEngine.weights?.progress),
      event:Number(decisionEngine.weights?.event),
      resource:Number(decisionEngine.weights?.resource),
      risk:Number(decisionEngine.weights?.risk)};
    for(const key of ['progress','event','resource','risk'])
      if(!Number.isFinite(out[key])||out[key]<0||out[key]>1)out[key]=DECISION_WEIGHTS[key];
    if(source)for(const key of ['progress','event','resource','risk']){
      const n=Number(source[key]);
      if(Number.isFinite(n)&&n>=0&&n<=1)out[key]=n;
    }
    const total=out.progress+out.event+out.resource+out.risk;
    if(!(total>0))return {...DECISION_WEIGHTS};
    return {progress:out.progress/total,event:out.event/total,
      resource:out.resource/total,risk:out.risk/total};
  }

  // Ứng viên sinh từ dữ liệu đã có trong snapshot + facts của constraints.
  // Không đọc thêm nguồn mới, không gọi blockingRedIds()/pollingGap().
  function buildCandidates(state,gate,funds){
    const list=[];
    const add=(id,label,capability,progress,event,resource,risk,reason,preconditions)=>{
      list.push({id,label,capability,reason,
        preconditions:Array.isArray(preconditions)?preconditions:[],
        objectives:{progress:clamp01(progress),event:clamp01(event),
          resource:clamp01(resource),risk:clamp01(risk)}});
    };
    const step=(id,ok,reason,source)=>({id,ok:ok===true,reason:textOf(reason,80),
      source:String(source||'')});
    const scope=state.scope||{},activity=state.activity||{},map=state.map||{};
    const resources=state.resources||{},goals=state.goals||{};
    const eventFacts=gate.facts?.event||{known:false,reservation:null};
    const reservation=eventFacts.known?eventFacts.reservation:null;
    const riskBase=(activity.kind==='TRANSITION'?0.3:0)+(map.id==null?0.2:0);
    const neutralEvent=reservation?0.1:0.5;
    // M5: mọi ứng viên có thể tiêu tài nguyên dùng chung một hệ số từ budget().
    const spend=funds?.materialFactor!=null?clamp01(funds.materialFactor):0.7;
    const minutes=reservation&&reservation.minutesUntil!=null?
      Number(reservation.minutesUntil):null;
    const eventProgress=minutes===null?0.45:minutes<=0?0.95:minutes<=5?0.9:
      minutes<=15?0.7:0.45;
    add('event','Chạy event đang giữ','stage',eventProgress,
      reservation?1:0.1,spend,
      (reservation&&reservation.requiresManualEntry?0.8:0.3)+riskBase,
      reservation?'event_reservation:'+reservation.key:'no_event_reservation',
      [step('event_reservation',!!reservation,
          reservation?'reservation:'+reservation.key:'no_event_reservation','KVPV.timeline'),
       step('event_manual_entry',!(reservation&&reservation.requiresManualEntry===true),
          reservation&&reservation.requiresManualEntry?'requires_manual_entry':'auto_entry_ok',
          'KVPV.timeline')]);
    const trial=resources.dailyTrial;
    // inFlight: trial đã chạy rồi nên KHÔNG có việc để bắt đầu — phải khớp
    // với tiên quyết trial_idle, nếu không choose() sẽ chọn đúng thứ M6 chặn.
    add('daily_trial','Daily trial','daily',
      trial&&trial.enabled?(trial.inFlight?0.3:0.75):0,neutralEvent,spend,
      0.2+riskBase,
      trial?(trial.enabled?(trial.inFlight?'trial_in_flight':'trial_ready'):
        'trial_disabled'):'trial_unavailable',
      [step('trial_enabled',trial&&trial.enabled===true,
          trial?'trial_enabled':'trial_unavailable','KVPV_DAILY_TRIAL'),
       step('trial_idle',!(trial&&trial.inFlight===true),
          trial&&trial.inFlight?'trial_in_flight':'trial_idle','KVPV_DAILY_TRIAL')]);
    const inside=scope.inside===true;
    add('stage_progress','Vượt ải hiện tại','stage',
      inside?0.9:(map.id!=null?0.5:0.2),neutralEvent,0.8,
      (inside?(scope.stageBossMatches===false?0.5:0.3):0.6)+riskBase,
      inside?'far_scope_inside:'+textOf(scope.kind,24):'outside_far_scope',
      [step('far_scope_inside',inside,inside?'inside':'outside_far_scope','KVPV_FAR_SCOPE'),
       step('map_readable',map.id!=null,map.id!=null?'map:'+map.id:'map_id_unreadable','snapshot.map'),
       step('boss_state_known',scope.stageBossMatches!==null,
          scope.stageBossMatches===null?'boss_state_unknown':'boss_state_known','KVPV_FAR_SCOPE')]);
    const quest=goals.quest;
    add('quest_levelup','Quest lên cấp','side_work',
      quest&&quest.priority?0.8:0.2,neutralEvent,spend,
      0.2+riskBase,
      quest?(quest.priority?'level_up_quest_priority':textOf(quest.reason,60)||'quest_idle'):
        'quest_unavailable',
      [step('quest_priority',quest&&quest.priority===true,
          quest?(quest.priority?'level_up_quest_priority':textOf(quest.reason,60)||'quest_idle'):
            'quest_unavailable','KVPV_QUEST_PRIORITY')]);
    const redDot=goals.redDot;
    add('red_dot','Dọn red-dot','side_work',
      redDot&&redDot.ownsProgression===true?0.5:0.25,neutralEvent,0.9,
      0.15+riskBase,
      redDot&&redDot.ownsProgression===true?'owns_progression':'not_owner',
      [step('owns_progression',redDot&&redDot.ownsProgression===true,
          redDot&&redDot.ownsProgression===true?'owns_progression':'not_owner','red_dot')]);
    return list;
  }

  /* ---- M5 Resource Budget Layer (read-only, fail-closed) ------------------
   * Một nguồn duy nhất trả lời "được tiêu tài nguyên hay không". KNB luôn bị
   * chặn. Số lượng tiêu được theo từng item KHÔNG đọc được mà không gây side
   * effect: KVPV_UPGRADES.phongThuyCanNang() gọi console.table, nên không được
   * gọi trong hot path. Vì vậy perItemSpendable báo 'unavailable' thật thà thay
   * vì đoán, và knapsack bị hoãn cho tới khi có nguồn value thật.
   */
  // Knob runtime cho M5: chỉnh mức phạt chi tiêu mà không cần rebuild bundle.
  const budgetEngine={materialFactorActive:0.4,materialFactorIdle:0.7};
  const budgetFactor=active=>clamp01(active?budgetEngine.materialFactorActive:
    budgetEngine.materialFactorIdle);

  function budget(state){
    const resources=state?.resources||{};
    const reserve=resources.materialReserve||null;
    const active=reserve?.active===true;
    const knbAllowed=resources.knbAllowed===true;
    return {version:1,actor:state?.actor||actor,
      knbAllowed,knbBlocked:true,knbViolation:knbAllowed,
      materialReserveActive:active,
      reserveApplications:reserve?finiteOrNull(reserve.applications):null,
      materialFactor:budgetFactor(active),
      perItemSpendable:'unavailable',
      perItemSpendableReason:'upgrade_candidates_read_triggers_console_table',
      knapsack:'deferred_no_value_source',
      quality:reserve?'ok':'partial',
      missing:reserve?[]:[{field:'budget.materialReserve',
        reason:'material_reserve_unavailable'}]};
  }

  function choose(options){
    const at=Date.now();
    const weights=decisionWeights(options?.weights);
    // Threshold 0 is a real setting (always executable), not "unset".
    const rawThreshold=Number(decisionEngine.threshold);
    const threshold=Number.isFinite(rawThreshold)?clamp01(rawThreshold):
      DECISION_THRESHOLD;
    const gate=constraints({force:options?.force===true});
    const base={version:1,actor:gate.actor,at,ageMs:gate.ageMs||0,quality:gate.quality,
      weights:{...weights},threshold,constraintsSummary:gate.summary,
      // shadowSample reads decision.allowed/activity; choose() never
      // returned them, so every M4 sample threw and was swallowed.
      allowed:Array.isArray(gate.allowed)?gate.allowed.slice():[],
      activity:gate.facts?.activity??null,
      chosen:null,ranked:[],excluded:[],blocked:[],confidence:'none'};
    if(stateEngine.enabled!==true||gate.quality==='unavailable'){
      const reason=stateEngine.enabled!==true?'state_engine_disabled':
        (gate.summary||'constraints_unavailable');
      return {...base,quality:'unavailable',reason};
    }
    const state=snapshot({skipEventHold:true,force:options?.force===true});
    const funds=budget(state);
    const allowed=new Set(gate.allowed),deniedBy=new Map(),unknownBy=new Map();
    for(const item of gate.denied)deniedBy.set(item.id,item);
    for(const item of gate.unknown)unknownBy.set(item.id,item);
    const ranked=[],excluded=[],blocked=[];
    for(const candidate of buildCandidates(state,gate,funds)){
      const capability=candidate.capability;
      if(!allowed.has(capability)){
        const deny=deniedBy.get(capability),unknown=unknownBy.get(capability);
        const record={capability,id:candidate.id,label:candidate.label,
          rule:deny?.rule||unknown?.rule||'capability_not_allowed',
          reason:deny?.reason||unknown?.reason||'not_in_allowed'};
        if(deny)excluded.push(record);else blocked.push(record);
        continue;
      }
      const o=candidate.objectives;
      const score=round4(weights.progress*o.progress+weights.event*o.event+
        weights.resource*o.resource-weights.risk*o.risk);
      const executable=score>=threshold;
      ranked.push({capability,id:candidate.id,label:candidate.label,score,
        executable,verdict:executable?'executable':'below_threshold',
        reason:candidate.reason,
        preconditions:candidate.preconditions.map(item=>({...item})),
        contributions:{progress:round4(weights.progress*o.progress),
          event:round4(weights.event*o.event),
          resource:round4(weights.resource*o.resource),
          risk:-round4(weights.risk*o.risk)}});
    }
    ranked.sort((a,b)=>b.score-a.score||
      CONSTRAINT_CAPABILITIES.indexOf(a.capability)-
        CONSTRAINT_CAPABILITIES.indexOf(b.capability)||
      (a.id<b.id?-1:a.id>b.id?1:0));
    // Ứng viên tốt nhất chưa đạt ngưỡng => không chọn gì. Không "chọn đại"
    // ứng viên thứ hai chỉ để có kết quả.
    const chosen=ranked.length&&ranked[0].executable===true?ranked[0]:null;
    return {...base,quality:gate.quality,chosen,ranked,excluded,blocked,funds,
      confidence:ranked.length?(chosen?'nominal':'reduced'):'none'};
  }

  /* ---- M6 Action Planner (advisory, preconditions only) ------------------
   * Phân rã ứng viên đã chọn thành checklist điều kiện tiên quyết có thứ tự.
   * KHÔNG nêu tên API native nào để thực thi: mỗi bước chỉ là một phép kiểm
   * tra đọc được từ snapshot/constraints. Việc ánh xạ bước -> lời gọi native
   * thuộc M7 và phải xác minh chữ ký RPC trước khi viết.
   */
  function actionPlan(options){
    const at=Date.now();
    const decision=options?.decision&&typeof options.decision==='object'?
      options.decision:choose(options);
    const base={version:1,actor:decision.actor,at,ageMs:decision.ageMs,
      quality:decision.quality,threshold:decision.threshold,candidate:null,
      score:null,gate:null,steps:[],ready:false,blockedBy:[],
      confidence:decision.confidence};
    if(stateEngine.enabled!==true||decision.quality==='unavailable')
      return {...base,quality:'unavailable',
        blockedBy:[{step:'choose',reason:'decision_unavailable',source:'choose'}]};
    const entry=decision.chosen;
    if(!entry)return {...base,
      blockedBy:[{step:'choose',reason:'no_candidate_above_threshold',source:'choose'}]};
    const steps=(entry.preconditions||[]).map((item,index)=>({index,id:item.id,
      ok:item.ok===true,reason:item.reason,source:item.source}));
    const blockedBy=steps.filter(item=>!item.ok)
      .map(item=>({step:item.id,reason:item.reason,source:item.source}));
    return {...base,candidate:entry.id,score:entry.score,
      gate:{capability:entry.capability,allowed:true},
      steps,ready:blockedBy.length===0,blockedBy};
  }

  /* ---- M7 Execution Gate (hard-disabled) ---------------------------------
   * Hợp đồng thực thi: ánh xạ ứng viên -> module sở hữu executor. Chỉ ghi entry
   * point đã đọc thấy trong source và đang được dùng thật; chỗ chưa xác minh để
   * null kèm lý do. EXECUTION_ENABLED là hằng false — bật phải sửa code và có
   * chỉ đạo trực tiếp, không thể bật lúc chạy.
   */
  const EXECUTION_ENABLED=false;
  const EXECUTION_CONTRACT=Object.freeze({
    stage_progress:Object.freeze({module:'KVPV_DAILY',entry:'tuVuotIdle',
      scope:'native_stage_progression_only',verified:true}),
    event:Object.freeze({module:null,entry:null,verified:false,
      reason:'executor_not_verified_in_source'}),
    daily_trial:Object.freeze({module:null,entry:null,verified:false,
      reason:'executor_not_verified_in_source'}),
    quest_levelup:Object.freeze({module:null,entry:null,verified:false,
      reason:'executor_not_verified_in_source'}),
    red_dot:Object.freeze({module:null,entry:null,verified:false,
      reason:'executor_not_verified_in_source'})
  });

  // executed LUÔN false: đây là cổng, không phải executor. Không có nhánh nào
  // gọi RPC/sender, kể cả khi EXECUTION_ENABLED bị sửa thành true.
  function execute(plan,options){
    const at=Date.now();
    const source=plan&&typeof plan==='object'?plan:actionPlan(options);
    const candidate=source.candidate||null;
    const contract=candidate?EXECUTION_CONTRACT[candidate]||null:null;
    const ready=source.ready===true;
    const reason=EXECUTION_ENABLED!==true?'execution_disabled':
      !candidate?'no_candidate':!ready?'preconditions_blocked':
      !contract||contract.verified!==true?'executor_not_verified':'ready_to_wire';
    return {version:1,at,executed:false,candidate,ready,
      wouldCall:contract&&contract.module?{module:contract.module,
        entry:contract.entry}:null,
      reason,blockedBy:source.blockedBy||[]};
  }

  /* ---- M4 Observation harness (shadow, read-only) ------------------------
   * Lấy mẫu choose() trên timer auto-PvE sẵn có (1 s), tiết chế 5 s/lần, ghi
   * vào ring buffer có giới hạn. KHÔNG hành động theo mẫu và KHÔNG đổi kết quả
   * PvE. Đây là bước kiểm chứng M1->M3 bằng dữ liệu thật trước khi cấp quyền
   * thực thi (M7).
   */
  const shadowEngine={enabled:true,sampleMs:5000,maxSamples:60,maxLog:40};
  const shadowRing=[];
  const shadowStats={samples:0,ok:0,partial:0,unavailable:0,chosen:0,noChoice:0,
    flips:0,ready:0,notReady:0,attributed:0,agree:0,lastAt:0,lastQuality:'',
    lastChosen:'',lastError:''};
  const shadowByChoice=Object.create(null);

  function shadowOwner(){
    try{
      const state=snapshot({skipEventHold:true});
      const row=(state.blockers||[]).find(item=>item.id==='scene_owner');
      return row?textOf(row.reason,40):null;
    }catch(_){return null;}
  }

  function shadowSample(actual){
    if(shadowEngine.enabled!==true)return null;
    const at=Date.now();
    if(at-shadowStats.lastAt<Math.max(1000,Number(shadowEngine.sampleMs)||5000))return null;
    shadowStats.lastAt=at;
    let decision;
    try{decision=choose();}
    catch(error){
      shadowStats.lastError=String(error?.message??error).slice(0,160);
      guardStats.errors++;guardStats.errorStreak++;
      if(guardStats.errorStreak>=Math.max(2,Number(safetyEngine.errorLimit)||6))
        guardBackoff('error_streak:'+guardStats.errorStreak);
      return null;
    }
    guardStats.errorStreak=0;
    guardObserve(decision);
    const top=decision.ranked[0]||null,second=decision.ranked[1]||null;
    const chosenId=decision.chosen?.id??null;
    // M6: lấy checklist tiên quyết của lựa chọn tốt nhất để biết nó có thật sự
    // chạy được ngay hay không. Dùng lại decision vừa tính, không gọi choose lần 2.
    let plan=null;
    try{plan=actionPlan({decision});}catch(_){plan=null;}
    const row={at,quality:decision.quality,chosen:chosenId,
      top:top?top.score:null,second:second?second.score:null,
      gap:top&&second?round4(top.score-second.score):null,
      ready:plan?plan.ready===true:null,
      block:plan&&plan.blockedBy.length?plan.blockedBy[0].step:null,
      owner:shadowOwner(),activity:decision.activity??null,
      allowed:decision.allowed.length,denied:decision.excluded.length,
      unknown:decision.blocked.length,
      flip:!!(chosenId&&shadowStats.lastChosen&&chosenId!==shadowStats.lastChosen)};
    if(actual!==undefined&&actual!==null){
      row.actual=textOf(actual,40);
      row.agree=chosenId!==null&&row.actual===chosenId;
      shadowStats.attributed++;
      if(row.agree)shadowStats.agree++;
    }
    if(row.flip)shadowStats.flips++;
    if(row.ready===true)shadowStats.ready++;
    else if(row.ready===false)shadowStats.notReady++;
    if(decision.quality==='unavailable')shadowStats.unavailable++;
    else if(decision.quality==='partial')shadowStats.partial++;
    else shadowStats.ok++;
    if(chosenId){
      shadowStats.chosen++;
      shadowByChoice[chosenId]=(shadowByChoice[chosenId]||0)+1;
    }else shadowStats.noChoice++;
    shadowStats.samples++;
    shadowStats.lastQuality=decision.quality;
    shadowStats.lastChosen=chosenId||'';
    shadowRing.push(row);
    const shadowCap=Math.max(1,Math.min(600,Number(shadowEngine.maxSamples)||60));
    if(shadowRing.length>shadowCap)
      shadowRing.splice(0,shadowRing.length-shadowCap);
    return {...row};
  }

  function shadowStatus(){
    return {enabled:shadowEngine.enabled!==false,
      sampleMs:Math.max(1000,Number(shadowEngine.sampleMs)||5000),
      maxSamples:shadowEngine.maxSamples,samples:shadowStats.samples,
      quality:{ok:shadowStats.ok,partial:shadowStats.partial,
        unavailable:shadowStats.unavailable},
      chosen:shadowStats.chosen,noChoice:shadowStats.noChoice,flips:shadowStats.flips,
      ready:{yes:shadowStats.ready,no:shadowStats.notReady},
      attribution:{samples:shadowStats.attributed,agree:shadowStats.agree},
      byChoice:{...shadowByChoice},
      last:shadowRing.length?{...shadowRing[shadowRing.length-1]}:null,
      lastError:shadowStats.lastError};
  }

  function shadowLog(limit){
    const count=Math.max(1,Math.min(shadowEngine.maxLog,Number(limit)||20));
    return shadowRing.slice(-count).map(row=>({...row}));
  }

  function shadowReset(){
    shadowRing.length=0;
    for(const key of Object.keys(shadowStats))
      shadowStats[key]=typeof shadowStats[key]==='number'?0:'';
    shadowStats.lastAt=0;
    for(const key of Object.keys(shadowByChoice))delete shadowByChoice[key];
    return shadowStatus();
  }

  /* ---- M10 Safety / Recovery (self-throttle, never self-destruct) --------
   * Theo dõi chính engine M1->M7. Mất dữ liệu hoặc lỗi kéo dài => giảm tần suất
   * lấy mẫu (backoff) thay vì tắt, để không đốt CPU mà vẫn giữ chẩn đoán. KHÔNG
   * tự tắt stateEngine, KHÔNG gọi RPC/sender, không timer mới.
   */
  const SHADOW_DEFAULT_SAMPLE_MS=5000;
  const safetyEngine={enabled:true,unavailableLimit:12,errorLimit:6,
    backoffMs:30000,restoreSampleMs:SHADOW_DEFAULT_SAMPLE_MS,degraded:false,
    lastReason:'',backoffs:0,maxUnavailableStreak:0,recoveredAt:0};
  const guardStats={samples:0,unavailableStreak:0,errorStreak:0,errors:0};

  function guardBackoff(reason){
    if(safetyEngine.degraded===true)return;
    safetyEngine.degraded=true;safetyEngine.lastReason=reason;safetyEngine.backoffs++;
    safetyEngine.restoreSampleMs=Math.max(1000,Number(shadowEngine.sampleMs)||
      SHADOW_DEFAULT_SAMPLE_MS);
    shadowEngine.sampleMs=Math.max(1000,Number(safetyEngine.backoffMs)||30000);
  }

  function guardObserve(decision){
    if(safetyEngine.enabled!==true)return;
    guardStats.samples++;
    if(decision.quality!=='unavailable'){
      guardStats.unavailableStreak=0;
      if(safetyEngine.degraded===true){
        safetyEngine.degraded=false;safetyEngine.lastReason='';
        safetyEngine.recoveredAt=Date.now();
        shadowEngine.sampleMs=safetyEngine.restoreSampleMs||SHADOW_DEFAULT_SAMPLE_MS;
      }
      return;
    }
    guardStats.unavailableStreak++;
    if(guardStats.unavailableStreak>safetyEngine.maxUnavailableStreak)
      safetyEngine.maxUnavailableStreak=guardStats.unavailableStreak;
    if(guardStats.unavailableStreak>=Math.max(2,Number(safetyEngine.unavailableLimit)||12))
      guardBackoff('unavailable_streak:'+guardStats.unavailableStreak);
  }

  function guardStatus(){
    return {enabled:safetyEngine.enabled!==false,degraded:safetyEngine.degraded===true,
      reason:safetyEngine.lastReason||null,backoffs:safetyEngine.backoffs,
      samples:guardStats.samples,unavailableStreak:guardStats.unavailableStreak,
      maxUnavailableStreak:safetyEngine.maxUnavailableStreak,
      errors:guardStats.errors,errorStreak:guardStats.errorStreak,
      sampleMs:Math.max(1000,Number(shadowEngine.sampleMs)||SHADOW_DEFAULT_SAMPLE_MS),
      limits:{unavailable:Math.max(2,Number(safetyEngine.unavailableLimit)||12),
        errors:Math.max(2,Number(safetyEngine.errorLimit)||6),
        backoffMs:Math.max(1000,Number(safetyEngine.backoffMs)||30000)},
      recoveredAt:safetyEngine.recoveredAt||null};
  }

  function guardReset(){
    guardStats.samples=0;guardStats.unavailableStreak=0;guardStats.errorStreak=0;
    guardStats.errors=0;
    safetyEngine.degraded=false;safetyEngine.lastReason='';
    safetyEngine.backoffs=0;safetyEngine.maxUnavailableStreak=0;
    safetyEngine.recoveredAt=0;
    shadowEngine.sampleMs=safetyEngine.restoreSampleMs||SHADOW_DEFAULT_SAMPLE_MS;
    return guardStatus();
  }

  // Một lời gọi duy nhất để biết cả bảy tầng có đang sống không.
  function health(){
    const read=fn=>{try{return fn();}catch(error){
      return 'error:'+String(error?.message??error).slice(0,60);}};
    return {version:1,actor,at:Date.now(),engineEnabled:stateEngine.enabled===true,
      constraints:read(()=>constraints().quality),
      decision:read(()=>choose().quality),
      execution:{enabled:EXECUTION_ENABLED,wired:false},
      shadow:shadowStatus(),guard:guardStatus()};
  }


  function buildPlan(record){
    const context=activity(),actions=[],profile=loadProfile();
    let eye=null;try{eye=__getKVPV6()?.status?.();}catch(_){eye=null;}

    for(const a of (eye?.actions??[]).slice(0,80))actions.push({panel:a.panel,key:a.key,kind:a.kind,

      decision:a.kind==='manual_control'?'manual_only':a.kind==='paid_or_currency'?'blocked_currency':a.kind==='unknown'?'inspect_only':!a.ready?'wait_native_condition':

        a.kind==='navigate'&&context.kind!=='COMMON'?'defer_until_activity_finishes':'ready_for_review'});

    const learned=new Map();
    // Native getters can throw mid-transition; plan/status must degrade to
    // unknown context instead of throwing at the caller.
    let map=NaN,job='',targetType=NaN,targetId='';
    try{map=Number(W._C?._Mn?._Cn?.currentID??(W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]);}catch(_){}
    try{job=String(__getKVPV1()?.quickState?.()?.job??'').slice(0,40);}catch(_){}
    try{
      const role=W._C?._Ba?.instance?.getRole?.(Number(actor));
      const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;
      targetType=Number(target?.property?.get?.('type'));
      targetId=targetType===1?String(target?.property?.get?.('id')??target?.id??'').slice(0,80):'';
    }catch(_){targetType=NaN;targetId='';}
    const stableContext=Number.isSafeInteger(map)&&map>0&&targetType!==4&&context.kind!=='UNAVAILABLE'&&context.kind!=='TRANSITION'&&context.kind!=='DEAD';
    const currentProfile=profile&&stableContext?profile.contexts.find(c=>c.map===map&&c.target===targetId&&c.activity===context.kind&&c.job===job):null;
    for(const a of currentProfile?.actions??[])learned.set(a.panel+':'+a.kind,a);
    for(const a of actions){
      const panel=Number(a.panel),history=Number.isSafeInteger(panel)?learned.get(panel+':'+String(a.kind)):null;
      a.history={observations:history?.seen??0,readyRate:history?.seen?history.ready/history.seen:null};
    }

    const priority={ready_for_review:4,wait_native_condition:3,defer_until_activity_finishes:2,inspect_only:1,manual_only:0,blocked_currency:0};
    actions.sort((a,b)=>(priority[b.decision]??1)-(priority[a.decision]??1)||
      (b.history.observations>=3?(b.history.readyRate??0):-1)-(a.history.observations>=3?(a.history.readyRate??0):-1));

    if(record&&profile&&stableContext){
      let entry=profile.contexts.find(c=>c.map===map&&c.target===targetId&&c.activity===context.kind&&c.job===job);
      if(!entry){entry={map,target:targetId,activity:context.kind,job,observations:0,lastObservedAt:0,actions:[]};profile.contexts.push(entry);}
      entry.observations=Math.min(1000000,entry.observations+1);entry.lastObservedAt=Date.now();
      for(const a of (eye?.actions??[]).slice(0,80)){
        const panel=Number(a.panel),kind=String(a.kind??'').slice(0,32);
        if(!Number.isSafeInteger(panel)||panel<0||!kind)continue;
        let seen=entry.actions.find(x=>x.panel===panel&&x.kind===kind);
        if(!seen){seen={panel,kind,seen:0,ready:0,lastSeen:0};entry.actions.push(seen);}
        seen.seen=Math.min(1000000,seen.seen+1);
        if(a.ready===true)seen.ready=Math.min(seen.seen,seen.ready+1);
        seen.lastSeen=entry.lastObservedAt;
      }
      entry.actions.sort((a,b)=>b.lastSeen-a.lastSeen);
      entry.actions=entry.actions.slice(0,maxActionsPerContext);
      profile.contexts=profile.contexts.filter(c=>c!==entry);
      profile.contexts.unshift(entry);
      profile.contexts=profile.contexts.slice(0,maxContexts);
      profile.updatedAt=entry.lastObservedAt;
      persistProfile();
    }

    return {context,profile:profileSnapshot(),autoPve:autoPveStatus(),policy:{automation:'auto_existing_pve',executorCalls:'verified_native_stage_controller_only',
      gameCommands:'existing_native_controller_only',automaticNavigation:false,
      keepCurrentActivity:context.kind!=='COMMON',directRewardsAndUpgrades:context.direct,

      noKNB:true,unknownActions:'inspect_only',sceneChanges:'recommend_only'},actions};

  }
  function plan(){return buildPlan(true);}
  function status(){return buildPlan(false);}
__esmLocal2=plan;


  W.KVPV_CONTEXT_BRAIN=Object.freeze({activity,plan,status,profile:profileSnapshot,clearProfile,
    startAutoPve:()=>startAutoPve({resumeController:true}),
    stopAutoPve,autoPveStatus,
    // M1 State Analysis Engine: read-only, advisory, kill switch riêng.
    snapshot,analyse,
    // Context awareness: ảnh chụp đọc được + heartbeat ring/log, kill-switch riêng.
    context,remainingWork,farRingGate,requestFarRing,manualFarStatus,
    // One bounded line for popup/monitor, reusing the context cache.
    summary:()=>{try{return context().line.slice(0,600);}catch(_){return 'context unavailable';}},
    heartbeat:Object.freeze({config:contextEngine,status:heartbeatStatus,
      log:limit=>heartbeatRing.slice(-Math.max(1,Math.min(60,Number(limit)||20)))
        .map(row=>({...row})),
      setEnabled(value){contextEngine.heartbeat=value!==false;return heartbeatStatus();}}),
    // M2 Unified Rule Engine: chỉ trả constraints, không thực thi.
    constraints,
    // M3 Decision Layer: chỉ xếp hạng + giải thích, không gọi executor.
    choose,
    // M5 Resource Budget: một nguồn duy nhất cho "được tiêu hay không".
    budget:()=>budget(snapshot({skipEventHold:true})),
    // M6 Action Planner: checklist tiên quyết, không nêu API native.
    actionPlan,
    // M7 Execution Gate: hợp đồng thực thi, luôn executed:false.
    execute,
    execution:Object.freeze({enabled:EXECUTION_ENABLED,contract:EXECUTION_CONTRACT}),
    // M4 Observation harness: lấy mẫu choose() để kiểm chứng, không hành động.
    shadow:Object.freeze({config:shadowEngine,status:shadowStatus,log:shadowLog,
      reset:shadowReset,observe:actual=>shadowSample(actual)}),
    // M10 Safety/Recovery: tự giảm tần suất khi mất dữ liệu, không tự tắt.
    guard:Object.freeze({config:safetyEngine,status:guardStatus,reset:guardReset}),
    health,
    stateEngine:Object.freeze({
      config:stateEngine,
      // Trọng số/ngưỡng M3 chỉnh được lúc chạy, không cần rebuild bundle.
      decision:decisionEngine,
      // Hệ số phạt chi tiêu của M5, chỉnh được lúc chạy.
      budget:budgetEngine,
      setEnabled(value){stateEngine.enabled=value!==false;
        if(stateEngine.enabled!==true){snapCache.value=null;snapCache.at=0;
          analyseCache.value=null;analyseCache.at=0;quotaCache.value=null;quotaCache.at=0;
          constraintCache.key='';constraintCache.value=null;}
        return {enabled:stateEngine.enabled};},
      status(){return {enabled:stateEngine.enabled,cacheMs:cacheTtl(),
        maxBlockers:stateEngine.maxBlockers,maxMissing:stateEngine.maxMissing,
        capabilities:CONSTRAINT_CAPABILITIES.slice(),
        decisionThreshold:Number.isFinite(Number(decisionEngine.threshold))?
          clamp01(Number(decisionEngine.threshold)):DECISION_THRESHOLD,
        decisionWeights:decisionWeights(null),
        cachedActor:snapCache.actor||null,cachedAgeMs:snapCache.at?Math.max(0,Date.now()-snapCache.at):null,
        analysisAgeMs:analyseCache.at?Math.max(0,Date.now()-analyseCache.at):null,
        constraintsKey:constraintCache.key||null};}})});

  /* ---- [5] Module toggle panel (⚙ Module) --------------------------------- */
  // Module toggle panel (Abigail 2026-12-22): small top-right button opens
  // a searchable list of KVPV_* modules with start/stop; state persists in
  // localStorage and applies immediately. Safety modules stay locked on;
  // Linh Lung/Phu Van stay manual-overlay-only (toggle disabled).
  const MODULE_PANEL_KEY='kvpv_module_panel_v1';
  const modulePanelLocked=name=>false;
  const modulePanelManual=name=>false;
  function modulePanelRawState(){try{return JSON.parse(W.localStorage?.getItem(MODULE_PANEL_KEY)||'{}')||{};}catch(_){return {};}}
  // Manual-off registry (Abigail 2026-12-26: "tắt ở UI là tắt thật,
  // không tự bật lại"). This localStorage map is the ONE explicit
  // on/off source: panel writes it, mount reapplies saved-off after
  // hot-swap, range default-on and 72-desktop-control both honor it
  // over profile/always-on. Only states stamped __manualOffV2 count:
  // pre-fix entries (stale presets/bulk states that once killed
  // cast/scene on load) are migrated away once, defaults stay ON,
  // and every explicit toggle after that persists across builds.
  function modulePanelState(){const raw=modulePanelRawState();
    return raw.__manualOffV2===2?raw:{};}
  function modulePanelSave(state){try{W.localStorage?.setItem(MODULE_PANEL_KEY,JSON.stringify(state));}catch(_){}}
  function modulePanelMigrate(){try{const raw=modulePanelRawState();
    if(raw.__manualOffV2===2)return;
    const next={__manualOffV2:2};
    if(typeof raw.KVPV_DEBUG_TOOLS==='boolean')next.KVPV_DEBUG_TOOLS=raw.KVPV_DEBUG_TOOLS;
    modulePanelSave(next);}catch(_){}}
  // Panel rows are globals (KVPV_*) or FILE_<base>; 72's schema maps
  // '<base>.js' -> [globals]. Link both spellings so a toggle under
  // either name is honored by panel render, mount and 72 alike.
  function modulePanelGlobalsForFile(base){const out=[];
    const alias=MODULE_FILE_ALIAS[base];if(alias)out.push(alias);
    const names=W.__KVPV_CONTROL_SCHEMA?.[base+'.js'];
    for(const n of (Array.isArray(names)?names:names?[names]:[]))
      if(!out.includes(n))out.push(n);
    return out;}
  // Build metadata maps every module file to its public globals. The panel
  // used to add a FILE_<base> row whenever the global name did not literally
  // contain the file name (KVPV_FAR_SCOPE vs 00-far-scope), so ~120 real
  // modules showed a duplicate "chưa hỗ trợ" row. Read the metadata so a file
  // covered by an existing global row adds no fallback row.
  function modulePanelManifestApis(base){
    try{const meta=typeof __KVPV_V1_BUILD!=='undefined'?__KVPV_V1_BUILD:null;
      const rows=Array.isArray(meta?.modules)?meta.modules:[];
      const row=rows.find(x=>x&&x.file===base+'.js');
      return Array.isArray(row?.apis)?row.apis:[];}
    catch(_){return [];}}
  function modulePanelFileForGlobal(name){const schema=W.__KVPV_CONTROL_SCHEMA||{};
    for(const file of Object.keys(schema)){const names=schema[file];
      if((Array.isArray(names)?names:[names]).includes(name))
        return file.replace(/\.js$/,'');}
    for(const [base,alias] of Object.entries(MODULE_FILE_ALIAS))
      if(alias===name)return base;
    return null;}
  function modulePanelLinkedKeys(name){const keys=[name];
    if(name.startsWith('FILE_')){const base=name.slice(5);
      for(const g of modulePanelGlobalsForFile(base))if(!keys.includes(g))keys.push(g);}
    else{const base=modulePanelFileForGlobal(name);
      if(base&&!keys.includes('FILE_'+base))keys.push('FILE_'+base);}
    return keys;}
  function modulePanelExplicit(name){const st=modulePanelState();
    for(const k of modulePanelLinkedKeys(name))
      if(typeof st[k]==='boolean')return st[k];
    return undefined;}
  // One checked predicate for both individual rows and the bulk toggle,
  // so the "Bật tất cả module" box always mirrors the visible rows.
  function modulePanelRowChecked(m){return m.name==='KVPV_DEBUG_TOOLS'?debugState.enabled:(()=>{
    const explicit=modulePanelExplicit(m.name);if(typeof explicit==='boolean')return explicit;
    try{const st=W[m.name]?.statusLite?.()??W[m.name]?.status?.();
      return typeof st?.enabled==='boolean'?st.enabled:true;}catch(_){return true;}})();}
  const modulePanelBulkRows=()=>modulePanelList().filter(m=>m.name!=='KVPV_DEBUG_TOOLS');
  // Bulk "Bật tất cả module" must not silently arm modules that spend KNB
  // (20-daily-trial paidSweep buys trial sweeps with ingot). Bulk ON skips
  // them and reports which; an individual tick is the explicit opt-in.
  const MODULE_KNB_SPENDERS={KVPV_DAILY_TRIAL:'quét thí luyện trả phí (paidSweep)'};
  function modulePanelSpendReason(name){
    if(name==='KVPV_DAILY_TRIAL'){
      // paidSweep is opt-in since 2026-12-29: when it is OFF the module
      // spends nothing, so bulk ON may enable it like any other module.
      let ps=true;try{ps=(W.KVPV_DAILY_TRIAL?.statusLite?.()??W.KVPV_DAILY_TRIAL?.status?.())?.paidSweep===true;}catch(_){}
      return ps?MODULE_KNB_SPENDERS.KVPV_DAILY_TRIAL:null;}
    if(MODULE_KNB_SPENDERS[name])return MODULE_KNB_SPENDERS[name];
    try{const st=W[name]?.statusLite?.()??W[name]?.status?.();
      if(st?.paidSweep===true||st?.spendsKNB===true)return 'tiêu KNB';}catch(_){}
    return null;}
  function modulePanelBulkToggle(on){
    const rows=modulePanelBulkRows(),skipped=[];
    for(const m of rows){
      if(on===true){const why=modulePanelSpendReason(m.name);if(why){skipped.push({name:m.name,reason:why});continue;}}
      modulePanelToggle(m.name,on===true);}
    return {on:on===true,count:rows.length-skipped.length,skipped};}
  const ALL_MODULE_FILES=[
    "00-account-policy", "00-boss-recovery", "00-boss-session", "00-bot-manager", "00-combat-metrics", "00-daily-clock",
    "00-far-scope", "00-learning", "00-manual-entry-policy", "00-material-reserve", "00-module-scenarios", "00-native-adapter",
    "00-preflight", "00-skill-async-observer", "00-skill-pacing", "00-spending-policy", "00-territory-loot", "00-thienquan-scope",
    "00-tq-basic-profile", "01-parallel-actions", "01-quest-priority", "01-red-dot-module", "02-scene", "03-daily-core",
    "03-timeline", "04-engine", "05-event-manager", "06-range", "07-hitrun-compat", "07-tuyet-hoc",
    "08-range-evidence", "09-boss-unified", "09-combat-engine", "09-modes", "09-range-keeper310", "09-tq-ma-than",
    "10-experimental-boost", "11-auto-tianquan", "12-basic-outside", "13-transform-skills", "14-eight-floor", "15-honor-targets",
    "16-phu-van-th", "16-strongest-team", "17-linh-lung-th", "18-supervisors", "19-account-features", "20-daily-trial",
    "21-quick-use", "22-confirm-popups", "23-beast-island", "24-summon-boss", "25-rune-boss", "26-fabao-fast",
    "27-craft-low", "28-appearance-auto", "29-quest-goals", "30-tienvi-goals", "31-cuu-tieu-lenh", "31-four-async-scans",
    "31-map-task-radar", "31-skill-rewards", "32-combat-stall", "32-xa-menh-lv2-cd0", "33-progress-planner", "34-co-bao-native",
    "34-fabao-treasure", "35-equipment-treasure", "37-reborn-goals", "38-reborn-executors", "40-soul-stone-fast", "41-season-rewards",
    "42-world-eye", "43-context-brain", "44-red-navigator", "45-monster-plate", "46-team-coordinator", "47-boss-team",
    "48-guild-boss", "49-adventure", "50-companion-combat", "51-demon-king-recovery", "52-item-trace", "55-crystal-capture",
    "56-free-treasure", "57-free-daily-bag", "58-idle-daily", "59-road-cadence", "60-quiz-auto", "61-peak-chest",
    "62-event-priority", "62-resume-stage", "63-peak-completion", "64-eight-chest", "65-marry-arena", "66-pet-travel",
    "67-login-streak", "68-festival-free", "69-marry-rewards", "70-four-worship", "71-kiem-khieu-basic", "71-kiem-khieu",
    "72-bag-open-session", "72-desktop-control", "73-frame-click", "74-tien-ton-native-auto", "75-dragon-boat-auto", "79-honghoang-map-ready",
    "79-mathan-rage", "80-diet-tho-hao-auto", "82-move-visual99", "83-movement-observer", "84-basic310-universal", "85-le-hoi-khu-thu-boss",
    "86-dinh-cao-basic-combo", "86-tien-duyen-dai-chien", "86-xianfu-tasks", "87-crossserver-achievements", "88-lilian-team-rewards", "89-free-daily-sign",
    "90-self-invincibility", "91-free-tq-rewards", "93-freeze-heal", "99-manual-entry", "99-z-pb-boss-daily"
  ];
  // Range modules live under globals whose names do not contain the
  // file name, so the FILE_ fallback duplicated them as unsupported
  // rows and Abigail read that as 'range 300-310 deleted' (live
  // 2026-12-26 09:27). Alias file->global, dedupe, label the ring.
  const MODULE_FILE_ALIAS={'09-range-keeper310':'KVPV_RANGE_KEEP310','84-basic310-universal':'KVPV_BASIC310_UNIVERSAL'};
  const MODULE_LABEL={
    KVPV_RANGE_KEEP310:'Đứng vòng 310 (TQ/Linh Lung/Phù Văn · map thường 310)',
    KVPV_BASIC310_UNIVERSAL:'Đánh vòng 310 (map thường)',
    KVPV_TQ_AUTO_CONTROL:'Tự động Thiên Quan (vào ải + Tự Vượt)',
    KVPV_TQ_FOCUS:'Chỉ tập trung Thiên Quan (tạm dừng Linh Lung/Phù Văn)',
    KVPV_COMPANION_COMBAT:'Đồng hành: Tuyệt Học ưu tiên → 5 skill 8001-8005',
    KVPV_SKILL_PACKAGE:'Gói skill người chơi (cast đứng yên)',
    KVPV_FAR_STANDOFF:'Khoảng đứng xa 310 (TQ/Linh Lung/Phù Văn)',
    KVPV_EVENT_PRIORITY:'Ưu tiên sự kiện (event hold)'
  };
  function modulePanelList(){
    const out=[];
    try{
      for(const name of Object.keys(W).sort()){
        if(!name.startsWith('KVPV_'))continue;
        const mod=W[name];
        if(!mod||typeof mod!=='object')continue;
        out.push({name,locked:modulePanelLocked(name),manual:modulePanelManual(name),
          unsupported:typeof mod.start!=='function'&&typeof mod.stop!=='function'});
      }
    }catch(_){}
    for(const f of ALL_MODULE_FILES){
      const covered=out.some(m=>m.name.includes(f)||m.name===MODULE_FILE_ALIAS[f]||
        modulePanelManifestApis(f).includes(m.name)||modulePanelGlobalsForFile(f).includes(m.name));
      if(!covered)out.push({name:'FILE_'+f,locked:false,manual:false,unsupported:true});
    }
    const rank=n=>{
      const s=n+' '+(MODULE_LABEL[n]||'');
      if(/FAR_STANDOFF|đứng xa 310/.test(s))return 0;
      if(/RANGE_KEEP|đứng vòng 310/.test(s))return 1;
      if(/310/.test(s))return 2;
      if(/SKILL_PACKAGE|Gói skill/.test(s))return 3;
      if(/Tuyệt Học|COMPANION_COMBAT|SKILL_PACING|SKILL_ASYNC_OBSERVER|SKILL_REWARDS/.test(s))return 4;
      if(/SKILL|CAST/.test(s))return 5;
      if(/KVPV_MODE|09-modes/.test(s))return 6;
      if(/MOVE/.test(s))return 7;
      if(/MATHAN|MA_THAN|BIENTHAN/.test(s))return 8;
      if(/SMELT|DUNG/.test(n))return 9;
      if(/EVENT|BOSS|TQ|TIEN|HONG|TU_LA/.test(n))return 12;
      if(/TRIAL/.test(n))return 13;
      if(/POPUP|CONFIRM/.test(n))return 17;
      if(/COMBAT|RANGE|BASIC/.test(n))return 27;
      if(/DAILY|QUEST/.test(n))return 37;
      if(/RED_DOT/.test(n))return 42;
      if(/FARM|TRAIN/.test(n))return 47;
      return 57;};
    return out.sort((a,b)=>rank(a.name)-rank(b.name)||a.name.localeCompare(b.name));
  }
  function modulePanelToggle(name,on){if(modulePanelLocked(name)||modulePanelManual(name))return false;
    try{let p=null;
      // FILE_<base> rows have no global of their own: drive the
      // schema globals for that file so the toggle is real, and
      // persist every linked spelling for 72/mount/render.
      const globals=name.startsWith('FILE_')
        ?[...new Set([...modulePanelGlobalsForFile(name.slice(5)),...modulePanelManifestApis(name.slice(5))])]:[name];
      for(const g of globals){const mod=W[g];
        try{
          if(on&&typeof mod?.start==='function')p=mod.start();
          if(!on&&typeof mod?.stop==='function')p=mod.stop();
        }catch(_){}}
      const state=modulePanelState();state.__manualOffV2=2;
      for(const k of modulePanelLinkedKeys(name))state[k]=on===true;
      modulePanelSave(state);
      return p&&typeof p.then==='function'?p.then(()=>true,()=>true):true;}
    catch(_){return false;}}
  // Quick mode presets (Abigail 2026-12-27): one click sets the module set
  // for a play style. Each preset toggles only the rows in its ON/OFF lists
  // (no implicit "off everything else") so always-on scope/cast modules are
  // never touched by accident. TQ-only also pauses Linh Lung / Phu Van via
  // the shared TQ_FOCUS switch; the other modes restore it.
  const MODULE_PRESET_CORE=['00-far-scope','00-thienquan-scope','00-skill-pacing','00-tq-basic-profile',
    '00-manual-entry-policy','00-native-adapter','01-parallel-actions','02-scene','03-daily-core','06-range',
    '07-tuyet-hoc','08-range-evidence','09-combat-engine','09-modes','09-range-keeper310','09-tq-ma-than',
    '11-auto-tianquan','22-confirm-popups','32-combat-stall','43-context-brain','50-companion-combat',
    '62-event-priority','72-desktop-control','79-mathan-rage','82-move-visual99','83-movement-observer',
    '90-self-invincibility','93-freeze-heal'];
  const MODULE_PRESET_DAILY=['01-red-dot-module','44-red-navigator','12-basic-outside',
    '84-basic310-universal','16-phu-van-th','17-linh-lung-th','25-rune-boss','23-beast-island','24-summon-boss',
    '48-guild-boss','47-boss-team','46-team-coordinator','49-adventure','14-eight-floor','20-daily-trial',
    '99-z-pb-boss-daily','55-crystal-capture','58-idle-daily','56-free-treasure','57-free-daily-bag',
    '61-peak-chest','63-peak-completion','64-eight-chest','66-pet-travel','67-login-streak','69-marry-rewards',
    '88-lilian-team-rewards','89-free-daily-sign','91-free-tq-rewards','29-quest-goals','30-tienvi-goals',
    '31-cuu-tieu-lenh','31-four-async-scans','31-map-task-radar','31-skill-rewards','33-progress-planner',
    '37-reborn-goals','38-reborn-executors','40-soul-stone-fast','41-season-rewards','26-fabao-fast',
    '27-craft-low','28-appearance-auto','34-co-bao-native','34-fabao-treasure','35-equipment-treasure',
    '42-world-eye','52-item-trace','19-account-features','21-quick-use','15-honor-targets','62-resume-stage',
    '59-road-cadence','79-honghoang-map-ready','86-dinh-cao-basic-combo'];
  const MODULE_PRESET_EVENT=['05-event-manager','60-quiz-auto','65-marry-arena','68-festival-free',
    '70-four-worship','74-tien-ton-native-auto','75-dragon-boat-auto','86-tien-duyen-dai-chien',
    '86-xianfu-tasks','87-crossserver-achievements','85-le-hoi-khu-thu-boss','80-diet-tho-hao-auto',
    '71-kiem-khieu','71-kiem-khieu-basic'];
  const MODULE_PRESETS=[
    {id:'tq',label:'Chỉ Thiên Quan',focus:true,
      on:MODULE_PRESET_CORE,
      off:MODULE_PRESET_DAILY.concat(MODULE_PRESET_EVENT,['03-daily-core','04-engine','12-basic-outside','84-basic310-universal','16-phu-van-th','17-linh-lung-th','25-rune-boss','62-resume-stage'])},
    {id:'daily',label:'Hằng ngày',focus:false,
      on:MODULE_PRESET_CORE.concat(MODULE_PRESET_DAILY),
      off:MODULE_PRESET_EVENT},
    {id:'events',label:'Events',focus:false,
      on:MODULE_PRESET_CORE.concat(MODULE_PRESET_EVENT,['12-basic-outside','84-basic310-universal']),
      off:MODULE_PRESET_DAILY.filter(f=>f!=='12-basic-outside'&&f!=='84-basic310-universal')}
  ];
  function modulePanelRowName(list,base){
    const globals=modulePanelGlobalsForFile(base).concat(modulePanelManifestApis(base));
    for(const m of list)if(m.name==='FILE_'+base||globals.includes(m.name))return m.name;
    for(const m of list){const b=modulePanelFileForGlobal(m.name);if(b===base)return m.name;}
    return 'FILE_'+base;}
  function modulePanelApplyPreset(preset){
    const list=modulePanelList();
    for(const base of preset.on||[])modulePanelToggle(modulePanelRowName(list,base),true);
    for(const base of preset.off||[])modulePanelToggle(modulePanelRowName(list,base),false);
    try{W.KVPV_TQ_FOCUS?.configure?.({enabled:preset.focus===true,linhLung:false,phuVan:false});}catch(_){}
    const state=modulePanelState();state.__manualOffV2=2;state.__mode=preset.id;modulePanelSave(state);
    return preset.id;}
  // Hot-swap/build mới: module autostart on init, so reapply every
  // explicit saved-off after init (mount + retries). Explicit ON
  // needs no reapply: autostart/profile already start it, and 72
  // honors explicit ON over a profile-off.
  function modulePanelApplySavedOff(){try{
    const st=modulePanelState();
    for(const [name,on] of Object.entries(st)){
      if(on!==false||name.startsWith('__'))continue;
      const globals=name.startsWith('FILE_')
        ?[...new Set([...modulePanelGlobalsForFile(name.slice(5)),...modulePanelManifestApis(name.slice(5))])]:[name];
      for(const g of globals){const mod=W[g];
        if(typeof mod?.stop==='function'){
          try{const stt=mod.statusLite?.()??mod.status?.();
            if(stt?.enabled===false)continue;}catch(_){}
          try{mod.stop();}catch(_){}}}}
  }catch(_){}}
  // Range default ON, really (live 2026-12-26 09:31-09:33 build
  // 56b561782cc3: RANGE_KEEP310 checked but basic310:off). Mount
  // start loop never ran: hot-swap keeps the old panel button so
  // mount early-returned, 43 inits before 84 so start hit the old
  // stopped basic310 (no start() pre-fix). Retry after 84 inits;
  // explicit off in the manual-off registry always wins.
  function rangeDefaultOn(){try{
    // Default ON only when Abigail never explicitly toggled it.
    // An explicit off in the registry survives every build; no
    // per-build force-on stamp (that resurrected range after she
    // turned it off in the UI).
    for(const n of Object.values(MODULE_FILE_ALIAS)){
      if(modulePanelExplicit(n)!==false&&typeof W[n]?.start==='function'&&
         W[n]?.status?.()?.enabled!==true)W[n].start();}
  }catch(_){}}
  function modulePanelMount(){try{
    modulePanelMigrate();
    rangeDefaultOn();modulePanelApplySavedOff();
    for(const ms of [1500,4000,10000])
      try{W.setTimeout?.(()=>{rangeDefaultOn();modulePanelApplySavedOff();},ms);}catch(_){}
    if(!W.document?.body)return;
    // Hot-swap a new bundle keeps the old panel DOM alive; rebuild it so
    // checkbox/toggle changes reach the live tab without a page reload.
    let wasOpen=false;
    try{const oldBtn=W.document.getElementById('kvpv-module-panel-btn');
      const oldPanel=W.document.getElementById('kvpv-module-panel');
      wasOpen=oldPanel?.style?.display==='block';
      oldBtn?.remove?.();oldPanel?.remove?.();}catch(_){}
    const btn=W.document.createElement('button');btn.id='kvpv-module-panel-btn';
    btn.textContent='⚙ Module';
    btn.style.cssText='position:fixed;right:8px;top:8px;z-index:2147483646;padding:4px 8px;font:12px Arial,sans-serif;cursor:pointer;background:#fff;color:#1b1f24;border:1px solid #6b7280;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.25)';
    const panel=W.document.createElement('div');panel.id='kvpv-module-panel';
    panel.style.cssText='position:fixed;right:8px;top:40px;z-index:2147483646;width:260px;max-height:60vh;overflow:auto;background:rgba(255,255,255,.97);color:#1b1f24;font:12px Arial,sans-serif;padding:8px;border:1px solid #6b7280;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.35);color-scheme:light;display:none';
    const search=W.document.createElement('input');search.placeholder='Tìm module…';
    search.style.cssText='width:100%;box-sizing:border-box;margin-bottom:6px;padding:3px 5px;background:#fff;color:#1b1f24;border:1px solid #9ca3af;border-radius:4px';
    const list=W.document.createElement('div');
    const bulk=W.document.createElement('div');
    bulk.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px';
    const panelBtnCss='padding:2px 6px;font:11px Arial,sans-serif;cursor:pointer;background:#eef2f7;color:#1b1f24;border:1px solid #9ca3af;border-radius:4px';
    const allLabel=W.document.createElement('label');
    allLabel.style.cssText='display:flex;gap:5px;align-items:center;width:100%;margin-bottom:6px;color:#1b1f24;cursor:pointer;user-select:none;touch-action:manipulation';
    const bAll=W.document.createElement('input');bAll.type='checkbox';bAll.id='kvpv-module-panel-all';
    bAll.style.cssText='accent-color:#2563eb;cursor:pointer';
    const allText=W.document.createElement('span');allText.textContent='Bật tất cả module';
    allLabel.append(bAll,allText);
    bulk.append(allLabel);
    for(const preset of MODULE_PRESETS){
      const b=W.document.createElement('button');
      b.textContent=preset.label;b.dataset.preset=preset.id;b.style.cssText=panelBtnCss;
      b.addEventListener('click',()=>{modulePanelApplyPreset(preset);render();});
      bulk.append(b);
    }
    const head=W.document.createElement('div');
    head.id='kvpv-module-panel-head';
    head.style.cssText='margin-bottom:4px;color:#7a4b00;word-break:break-all';
    const detailBtn=W.document.createElement('button');
    detailBtn.type='button';detailBtn.textContent='▸ chi tiết';
    detailBtn.style.cssText='margin:0 0 6px;'+panelBtnCss;
    const detail=W.document.createElement('pre');
    detail.id='kvpv-module-panel-detail';
    detail.style.cssText='display:none;margin:0 0 6px;padding:4px 6px;max-height:30vh;overflow:auto;'+
      'background:#f3f4f6;border:1px solid #d1d5db;border-radius:6px;color:#374151;font-size:10px;line-height:1.35;'+
      'white-space:pre-wrap;word-break:break-all';
    detailBtn.addEventListener('click',()=>{
      const show=detail.style.display==='none';
      detail.style.display=show?'block':'none';
      detailBtn.textContent=show?'▾ chi tiết':'▸ chi tiết';
      if(show){detail.textContent=tqStatusLine();}
    });
    const ledgerBox=W.document.createElement('div');ledgerBox.id='kvpv-module-panel-ledger';
    ledgerBox.style.cssText='margin:0 0 6px;padding:4px 6px;background:#f3f4f6;border:1px solid #d1d5db;border-radius:6px;color:#374151;font-size:10px;line-height:1.4';
    const ledgerSummary=W.document.createElement('div');ledgerSummary.id='kvpv-module-panel-ledger-summary';
    ledgerBox.append(ledgerSummary);
    panel.append(head,detailBtn,detail,ledgerBox,search,bulk,list);
    function renderLedger(){
      const info=ledgerPanelDetail();
      ledgerSummary.textContent=info.text||'Sổ lượt: chưa có dữ liệu';
      try{for(const el of [...(ledgerBox.querySelectorAll?.('[data-kvpv-ledger-unlock]')||[])])el.remove();}catch(_){}
      for(const item of info.locked){
        const b=W.document.createElement('button');b.type='button';b.dataset.kvpvLedgerUnlock=String(item.target);
        b.textContent='Mở khóa '+item.target+' ('+item.reason+')';b.style.cssText=panelBtnCss+'margin:3px 4px 0 0';
        b.addEventListener('click',ev=>{ev?.preventDefault?.();ev?.stopPropagation?.();
          try{W.KVPV_ENTRY_LEDGER?.unlock?.(item.target);}catch(_){}
          renderLedger();});
        ledgerBox.append(b);}
    }
    const clearMode=()=>{const st0=modulePanelState();if(st0.__mode!==undefined){delete st0.__mode;modulePanelSave(st0);}};
    const spendNote=W.document.createElement('div');spendNote.id='kvpv-module-panel-spend-note';
    spendNote.style.cssText='display:none;width:100%;margin:0 0 6px;color:#9a4d00;font-size:11px;line-height:1.35';
    bulk.append(spendNote);
    bAll.addEventListener('click',e=>{
      e.preventDefault?.();e.stopPropagation?.();
      clearMode();
      const rows=modulePanelBulkRows();
      const on=!rows.every(m=>modulePanelRowChecked(m));
      const res=modulePanelBulkToggle(on);
      if(on&&res.skipped.length){
        spendNote.textContent='Bỏ qua module tiêu KNB (tick riêng nếu muốn bật): '+
          res.skipped.map(s=>s.name.replace(/^KVPV_/,'')+' – '+s.reason).join('; ');
        spendNote.style.display='block';
      }else{spendNote.textContent='';spendNote.style.display='none';}
      render();
    });
    const keepLocal=e=>{e.stopPropagation?.();};
    for(const ev of ['pointerdown','mousedown','click'])panel.addEventListener(ev,keepLocal);
    const render=()=>{head.textContent=tqPanelHead();if(detail.style.display!=='none')detail.textContent=tqStatusLine();renderLedger();list.textContent='';const q=String(search.value||'').toLowerCase();
      const bulkRows=modulePanelBulkRows();const onCount=bulkRows.reduce((n,m)=>n+(modulePanelRowChecked(m)?1:0),0);
      bAll.checked=onCount===bulkRows.length;bAll.indeterminate=onCount>0&&onCount<bulkRows.length;
      for(const m of modulePanelList()){if(q&&!m.name.toLowerCase().includes(q))continue;
        const row=W.document.createElement('label');
        row.style.cssText='display:flex;gap:6px;align-items:center;padding:2px 0;color:#1b1f24;cursor:pointer;user-select:none;touch-action:manipulation';
        const box=W.document.createElement('input');box.type='checkbox';
        box.style.cssText='accent-color:#2563eb;cursor:pointer;pointer-events:auto';
        box.checked=modulePanelRowChecked(m);
        // Game canvas traps pointer/mouse events at document level: keep
        // them inside the panel and drive the checkbox toggle explicitly.
        // Background/API-less rows are toggleable too: state persists in
        // kvpv_module_panel_v1 (__manualOffV2), honored by 72-desktop-control.
        box.addEventListener('click',e=>{
          e.preventDefault?.();e.stopPropagation?.();
          box.checked=!box.checked;
          spendNote.textContent='';spendNote.style.display='none';
          const st0=modulePanelState();if(st0.__mode!==undefined){delete st0.__mode;modulePanelSave(st0);}
          const r=modulePanelToggle(m.name,box.checked);
          if(r&&typeof r.then==='function')r.then(render);else render();
        });
        const label=W.document.createElement('span');
        label.textContent=(MODULE_LABEL[m.name]||m.name.replace(/^KVPV_/,''))+(m.locked?' 🔒':m.manual?' (bấm overlay)':m.unsupported?' (nền)':'')
          +(m.name==='KVPV_DEBUG_TOOLS'&&debugState.enabled?` (eruda:${debugState.eruda} chii:${debugState.chii}${debugState.error?' loi:'+debugState.error:''})`:'');
        row.append(box,label);list.append(row);
        if(m.name==='KVPV_DAILY_TRIAL'){
          const psWrap=W.document.createElement('label');
          psWrap.style.cssText='display:flex;gap:5px;align-items:center;padding:0 0 4px 18px;color:#7a4b00;cursor:pointer;user-select:none;touch-action:manipulation';
          const psBox=W.document.createElement('input');psBox.type='checkbox';psBox.id='kvpv-module-panel-paid-sweep';
          psBox.style.cssText='accent-color:#2563eb;cursor:pointer;pointer-events:auto';
          let psOn=false;try{psOn=(W.KVPV_DAILY_TRIAL?.statusLite?.()??W.KVPV_DAILY_TRIAL?.status?.())?.paidSweep===true;}catch(_){}
          psBox.checked=psOn;
          psBox.addEventListener('click',e=>{e.preventDefault?.();e.stopPropagation?.();psBox.checked=!psBox.checked;
            try{W.KVPV_DAILY_TRIAL?.configure?.({paidSweep:psBox.checked});}catch(_){}
            spendNote.textContent='';spendNote.style.display='none';render();});
          const psLabel=W.document.createElement('span');psLabel.textContent='Cho phép quét thí luyện trả phí KNB (paidSweep)';
          psWrap.append(psBox,psLabel);list.append(psWrap);
        }
        if(m.name==='KVPV_DEBUG_TOOLS'){const u=W.document.createElement('input');
          u.value=debugChiiUrl();u.placeholder='Chii target.js URL';
          u.style.cssText='width:100%;box-sizing:border-box;margin:2px 0 6px;padding:3px 5px;background:#fff;color:#1b1f24;border:1px solid #9ca3af;border-radius:4px';
          u.addEventListener('change',()=>{debugConfigure({chiiUrl:u.value});render();});
          list.append(u);
          if(debugState.enabled&&debugState.chii==='code_loaded_ws_unverified'){
            const hint=W.document.createElement('div');
            hint.style.cssText='margin:0 0 6px;color:#9a4d00';
            hint.textContent='Chii chưa nối (không thấy relay): chạy git pull trong thư mục repo extension, vào chrome://extensions kiểm tra extension KVPV có cảnh báo quyền mới hoặc lỗi đỏ không (chấp nhận quyền nếu có), bấm tải lại extension, tải lại tab game, rồi bật lại DEBUG_TOOLS. Cách khác: ổ khóa cạnh địa chỉ trang game → Quyền của trang web → Local Network Access → Cho phép.';
            list.append(hint);}
          if(debugState.enabled&&debugState.chii==='ws_failed'){
            const hint=W.document.createElement('div');
            hint.style.cssText='margin:0 0 6px;color:#9a4d00';
            hint.textContent='Chii relay không nối được server: kiểm tra npx chii đang chạy ở cổng 8080, rồi bỏ tick và tick lại DEBUG_TOOLS.';
            list.append(hint);}}}};
    search.addEventListener('input',render);
    const togglePanel=()=>{panel.style.display=panel.style.display==='none'?'block':'none';
      if(panel.style.display==='block')render();};
    btn.addEventListener('click',togglePanel);
    W.addEventListener?.('keydown',e=>{if(e.key==='F9'){e.preventDefault?.();togglePanel();}});
    W.document.body.append(btn,panel);
    rangeDefaultOn();modulePanelApplySavedOff();
    if(wasOpen){panel.style.display='block';render();}
    // Saved-off reapply at mount (Abigail 2026-12-26): explicit UI
    // off persists across hot-swap/builds. Pre-fix stale states are
    // migrated away by modulePanelMigrate, so only her real toggles
    // are honored.
  }catch(_){}}

  // Debug tools (Abigail 2026-12-24): Eruda in-page console + Chii remote
  // DevTools target, both MIT (liriliri/eruda, liriliri/chii). Default OFF:
  // nothing loads until toggled on in the Module panel (bulk on/off skips
  // it). Eruda loads pinned from jsDelivr. Chii target code ALSO loads
  // pinned from jsDelivr (live 2026-12-25: the HTTPS game page blocks a
  // direct http://127.0.0.1/target.js script via CSP/private-network
  // rules, Eruda's HTTPS CDN script passes), and window.ChiiServerUrl
  // points it at the configured chii server (localStorage
  // kvpv_debug_chii_url, default http://127.0.0.1:8080/target.js) for
  // its websocket. See docs/debug-tools.md.
  /* ---- [6] Debug tools (Eruda / Chii) ------------------------------------- */
  const debugState={enabled:false,eruda:'off',chii:'off',error:''};
  let debugGen=0;
  const DEBUG_ERUDA_SRC='https://cdn.jsdelivr.net/npm/eruda@3.4.3/eruda.js';
  const DEBUG_CHII_SRC='https://cdn.jsdelivr.net/npm/chii@1.15.5/public/target.js';
  function debugChiiUrl(){try{return String(W.localStorage?.getItem('kvpv_debug_chii_url')||'').trim()||'http://127.0.0.1:8080/target.js';}catch(_){return 'http://127.0.0.1:8080/target.js';}}
  function debugLoadScript(id,src){return new Promise((resolve,reject)=>{
    try{
      W.document.getElementById(id)?.remove();
      const el=W.document.createElement('script');el.id=id;el.src=src;el.async=true;
      const timer=setTimeout(()=>reject(new Error('load_timeout:'+src)),8000);
      el.onload=()=>{clearTimeout(timer);resolve(true);};
      el.onerror=()=>{clearTimeout(timer);reject(new Error('load_failed:'+src));};
      (W.document.head||W.document.body).append(el);
    }catch(e){reject(e);}});}
  function debugErr(e){const m=String(e?.message??e).slice(0,160);
    debugState.error=debugState.error?debugState.error+'; '+m:m;}
  async function debugLoadEruda(gen){
    try{
      if(W.eruda?.init){W.eruda.init();}
      else{debugState.eruda='loading';
        await debugLoadScript('kvpv-debug-eruda',DEBUG_ERUDA_SRC);
        if(gen!==debugGen)return;
        W.eruda?.init?.();}
      if(gen===debugGen)debugState.eruda=W.eruda?'on':'load_failed';
    }catch(e){if(gen===debugGen){debugState.eruda='load_failed';debugErr(e);}}
  }
  function debugChiiServerUrl(){return debugChiiUrl().replace(/target\.js(?:\?.*)?$/,'');}
  // Chii websocket relay (Abigail live 2026-12-25: code loaded from the
  // CDN, panel said on_check_target_list, Chii page still 0 Target).
  // Chrome Local Network Access blocks the HTTPS game page from opening
  // ws://127.0.0.1 itself, so loopback WebSockets are shimmed here and
  // relayed page -> extension content script (edge-addon/chii-relay.js)
  // -> service worker, which owns the real socket to the local server.
  // No site permission for Abigail to hunt down. Status only says
  // connected_relay once that socket really opens.
  const DEBUG_RELAY_TAG='__kvpvChiiRelay';
  // Transport is a DOM CustomEvent with a JSON-string detail, NOT
  // window.postMessage (live 2026-12-25: the game iframe logs every
  // postMessage it receives — "收到数据2：" + payload — so each relay
  // frame became a console entry, Chii captured it and sent it back
  // through the relay, and the game logged that too: 3605 frames /
  // 7.7MB in 1.26s of pure echo, zero real log lines). The content
  // script shares the DOM, so CustomEvents cross the isolated-world
  // boundary without touching the game's message listener.
  const DEBUG_RELAY_PAGE_EVT='kvpv-chii-relay-page',DEBUG_RELAY_EXT_EVT='kvpv-chii-relay-ext';
  let debugNativeWebSocket=null,debugRelaySocks=new Map(),debugRelaySeq=0,debugRelayListener=null;
  function debugRelayPost(m){try{W.document.dispatchEvent(new W.CustomEvent(DEBUG_RELAY_PAGE_EVT,
    {detail:JSON.stringify({[DEBUG_RELAY_TAG]:1,dir:'page',...m})}));}catch(_){}}
  function debugRelayParse(e){try{const d=JSON.parse(e.detail);
    return d?.[DEBUG_RELAY_TAG]===1&&d.dir==='ext'?d:null;}catch(_){return null;}}
  function debugRelayProbe(){return new Promise(resolve=>{
    const id='ping'+(++debugRelaySeq);let done=false;
    const onMsg=e=>{const d=debugRelayParse(e);if(!d||d.type!=='pong'||d.id!==id)return;
      if(!done){done=true;W.document.removeEventListener(DEBUG_RELAY_EXT_EVT,onMsg);resolve(true);}};
    try{W.document.addEventListener(DEBUG_RELAY_EXT_EVT,onMsg);debugRelayPost({type:'ping',id});}catch(_){resolve(false);return;}
    setTimeout(()=>{if(!done){done=true;W.document.removeEventListener(DEBUG_RELAY_EXT_EVT,onMsg);resolve(false);}},1200);
  });}
  function debugRelayInstall(gen){
    if(debugNativeWebSocket)return;
    debugNativeWebSocket=W.WebSocket;
    debugRelayListener=e=>{
      const d=debugRelayParse(e);if(!d)return;
      if(d.type==='relay_down'){for(const s of [...debugRelaySocks.values()])s._fail('relay_down');return;}
      const s=debugRelaySocks.get(d.sock);if(!s)return;
      if(d.type==='open')s._open();
      else if(d.type==='message')s._message(d.data);
      else if(d.type==='error')s._fail(d.error||'ws_error');
      else if(d.type==='close')s._closed(d.code,d.reason);
    };
    W.document.addEventListener(DEBUG_RELAY_EXT_EVT,debugRelayListener);
    const Native=debugNativeWebSocket;
    class RelayWebSocket extends EventTarget{
      constructor(url,protocols){
        super();
        this.url=String(url);this.readyState=0;this.bufferedAmount=0;
        this.binaryType='blob';this.protocol='';this.extensions='';
        this.onopen=null;this.onmessage=null;this.onclose=null;this.onerror=null;
        let loopback=false;
        try{const u=new URL(this.url);loopback=u.protocol==='ws:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname);}catch(_){}
        if(!loopback){ // tunnel/public wss goes direct, untouched
          const real=new Native(url,protocols);this._real=real;
          real.addEventListener('open',()=>this._open());
          real.addEventListener('message',ev=>this._message(ev.data));
          real.addEventListener('error',()=>this._fail('ws_error'));
          real.addEventListener('close',ev=>this._closed(ev.code,ev.reason));
          return;
        }
        this._sock='s'+(++debugRelaySeq);
        debugRelaySocks.set(this._sock,this);
        debugRelayPost({type:'open',sock:this._sock,url:this.url});
        this._timer=setTimeout(()=>this._fail('ws_timeout_server_chua_chay'),10000);
      }
      _emit(type,ev){try{this.dispatchEvent(ev);}catch(_){}
        const h=this['on'+type];if(typeof h==='function')try{h.call(this,ev);}catch(_){}}
      _open(){if(this.readyState!==0)return;this.readyState=1;clearTimeout(this._timer);
        if(gen===debugGen&&debugState.enabled)debugState.chii='connected_relay';
        this._emit('open',new Event('open'));}
      _message(data){this._emit('message',new MessageEvent('message',{data}));}
      _fail(error){if(this.readyState===3)return;
        if(gen===debugGen&&debugState.enabled&&debugState.chii!=='connected_relay'){
          debugState.chii='ws_failed';debugErr(new Error('chii_ws:'+error));}
        this._emit('error',new Event('error'));this._closed(1006,'');}
      _closed(code,reason){if(this.readyState===3)return;this.readyState=3;clearTimeout(this._timer);
        if(this._sock){debugRelaySocks.delete(this._sock);}
        this._emit('close',new CloseEvent('close',{code:code||1006,reason:reason||''}));}
      send(data){if(this._real)return this._real.send(data);
        if(this.readyState!==1)throw new Error('WebSocket not open');
        const frame=String(data);
        // Echo breaker (defense in depth, live 2026-12-25 loop above):
        // a console frame that itself mentions the relay or the game's
        // postMessage logger must never go back through the relay.
        if(frame.includes(DEBUG_RELAY_TAG)||frame.includes('收到数据'))return;
        debugRelayPost({type:'send',sock:this._sock,data:frame});}
      close(){if(this._real)return this._real.close();
        if(this.readyState===3)return;this.readyState=2;
        debugRelayPost({type:'close',sock:this._sock});this._closed(1000,'');}
    }
    RelayWebSocket.CONNECTING=0;RelayWebSocket.OPEN=1;RelayWebSocket.CLOSING=2;RelayWebSocket.CLOSED=3;
    RelayWebSocket.prototype.CONNECTING=0;RelayWebSocket.prototype.OPEN=1;
    RelayWebSocket.prototype.CLOSING=2;RelayWebSocket.prototype.CLOSED=3;
    try{W.WebSocket=RelayWebSocket;}catch(_){}
  }
  function debugRelayTeardown(){
    for(const s of [...debugRelaySocks.values()])try{s.close();}catch(_){}
    debugRelaySocks.clear();
    if(debugRelayListener){try{W.document.removeEventListener(DEBUG_RELAY_EXT_EVT,debugRelayListener);}catch(_){}debugRelayListener=null;}
    if(debugNativeWebSocket){try{W.WebSocket=debugNativeWebSocket;}catch(_){}debugNativeWebSocket=null;}
  }
  async function debugLoadChii(gen){
    try{
      debugState.chii='loading';
      for(const s of [...debugRelaySocks.values()])try{s.close();}catch(_){}
      // Target reads window.ChiiServerUrl before the script element, so
      // the code can come from the HTTPS CDN while the websocket still
      // goes to the configured (usually loopback) chii server.
      try{W.ChiiServerUrl=debugChiiServerUrl();}catch(_){}
      const loopback=/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\//.test(debugChiiServerUrl());
      // The bundle + panel run in the game IFRAME
      // (kvpv-tjqy-center.choingay.vn/client/main), not the top
      // play.choingay.vn/1046 page — live 2026-12-25 the relay content
      // script only matched the top frame, so the ping never met it and
      // the target opened ws://127.0.0.1 direct (LNA-blocked). Manifest
      // now matches the iframe origin with all_frames; probe a few times
      // so a just-reloaded frame whose relay is still attaching counts.
      let relay=false;
      for(let i=0;loopback&&!relay&&i<3;i++)relay=await debugRelayProbe();
      if(gen!==debugGen||!debugState.enabled)return;
      if(relay)debugRelayInstall(gen);
      try{await debugLoadScript('kvpv-debug-chii',DEBUG_CHII_SRC);}
      catch(_){await debugLoadScript('kvpv-debug-chii',debugChiiUrl());}
      if(gen!==debugGen||!debugState.enabled){debugState.chii='off_reload_to_close';return;}
      // Truthful status: code in the page is not a connection. With the
      // relay, _open/_fail above move this to connected_relay/ws_failed
      // when the real socket settles; without it the direct ws is
      // unverified and the panel hint names the one Chrome setting.
      if(debugState.chii==='loading')
        debugState.chii=relay?'code_loaded_ws_connecting':'code_loaded_ws_unverified';
    }catch(e){if(gen===debugGen){debugState.chii='blocked_or_timeout';debugErr(e);}}
  }
  async function debugStart(){
    if(debugState.enabled)return debugStatus();
    debugState.enabled=true;debugState.error='';
    const gen=++debugGen;
    await Promise.all([debugLoadEruda(gen),debugLoadChii(gen)]);
    return debugStatus();
  }
  function debugStop(){
    debugState.enabled=false;debugGen++;
    try{W.eruda?.destroy?.();}catch(_){}
    try{W.document.getElementById('kvpv-debug-eruda')?.remove();}catch(_){}
    // Relay sockets close for real here (service worker drops the
    // loopback socket); a direct (non-relay) target keeps its websocket
    // until page reload, removing the tag only stops re-injection.
    const hadRelay=!!debugNativeWebSocket;
    debugRelayTeardown();
    try{W.document.getElementById('kvpv-debug-chii')?.remove();}catch(_){}
    try{delete W.ChiiServerUrl;}catch(_){}
    debugState.eruda='off';
    if(hadRelay)debugState.chii='off';
    else if(debugState.chii==='loading'||debugState.chii.startsWith('code_loaded'))debugState.chii='off_reload_to_close';
    else if(debugState.chii!=='off_reload_to_close')debugState.chii='off';
    return debugStatus();
  }
  function debugStatus(){return {enabled:debugState.enabled,eruda:debugState.eruda,
    chii:debugState.chii,chiiUrl:debugChiiUrl(),error:debugState.error};}
  function debugConfigure(opts={}){
    try{if(opts?.chiiUrl)W.localStorage?.setItem('kvpv_debug_chii_url',String(opts.chiiUrl).trim());}catch(_){}
    if(opts?.chiiUrl&&debugState.enabled)debugLoadChii(debugGen);
    return debugStatus();
  }
  W.KVPV_DEBUG_TOOLS=Object.freeze({start:debugStart,stop:debugStop,
    status:debugStatus,configure:debugConfigure});
  W.KVPV_MODULE_PANEL=Object.freeze({list:modulePanelList,toggle:modulePanelToggle,
    mount:modulePanelMount,state:modulePanelState,explicit:modulePanelExplicit,applySavedOff:modulePanelApplySavedOff,
    bulk:modulePanelBulkToggle,spendReason:modulePanelSpendReason});
  modulePanelMount();
  initializeAutoPve();startFarOverlay();

})),""))();


}
export {getKVPV_CONTEXT_BRAIN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CONTEXT_BRAIN(){return globalThis.KVPV_CONTEXT_BRAIN;},
});