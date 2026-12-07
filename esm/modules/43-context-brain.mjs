/* ===== KVPV SRC =====
 * Chọn loại việc theo trạng thái gốc. activity() trả kind và direct.
 * Sai actor, halt, hoặc session không sẵn thì kind UNAVAILABLE.
 * Không tạo RPC mới, không click UI, không mua, không chat. Chỉ Tự Vượt và executor đã có được thực thi PvE.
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
  const profileState={status:'not_loaded',error:'',recoveredFrom:''};
  let savedProfile=null,profileLoaded=false;
  const autoPve={enabled:false,timer:null,startedAt:0,ownedStage:false,attempts:0,reason:'starting',lastError:''};
  const stageProgress={key:'',map:null,level:null,samples:0,lastChangeAt:0,completed:0,mapChanges:0};

  function observeStageProgress(now=Date.now()){
    const stage=W._Ba?._Co?._Mo?.ins;
    if(stage?.auto!==true){stageProgress.key='';stageProgress.samples=0;return;}
    const map=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]),level=Number(stage.curLv);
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
    const daily=__getKVPV1();
    try{
      if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED){
        autoPve.reason='actor_or_session';return autoPveStatus();
      }
      if(W._Ba?._rJ?._O$?.ins?.isDead===true){autoPve.reason='actor_dead';return autoPveStatus();}
      observeStageProgress();
      // M4 shadow sample: lỗi ở đây bị nuốt riêng, không được rơi vào catch
      // của auto-PvE (nếu rơi sẽ đổi reason thành executor_error).
      try{shadowSample();}catch(_){}
      if(__getKVPV2()?.manual===true){autoPve.reason='manual_entry_policy';return autoPveStatus();}
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){autoPve.reason='user_ui_active';return autoPveStatus();}
      if(W.KVPV?.stageGuard?.isLocked?.()===true){autoPve.reason='stage_manually_paused';return autoPveStatus();}
      if(__getKVPV4()?.ownsProgression?.()===true){autoPve.reason='red_dot_progression_owner';return autoPveStatus();}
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
    if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)
      return { ...autoPveStatus(), enabled:false, reason:'actor_or_session' };
    const daily=__getKVPV1();
    if(resumeController&&daily?.tuVuotCanRun?.()!==true){
      if(typeof daily?.tuVuotStart!=='function')return { ...autoPveStatus(), reason:'stage_controller_unavailable' };
      if(W.KVPV_EVENT_PRIORITY?.canStageNow?.('stage:auto_pve')===false)return { ...autoPveStatus(), reason:'event_stage_hold' };
      daily.tuVuotStart();
    }
    const schedule=__getKVPV5()?.timers?.setInterval??W.setInterval;
    if(typeof schedule!=='function')return { ...autoPveStatus(), reason:'timer_unavailable' };
    autoPve.enabled=true;autoPve.startedAt=Date.now();autoPve.reason='starting';autoPve.lastError='';
    try{autoPve.timer=schedule(autoPveTick,1000);}
    catch(error){
      autoPve.enabled=false;autoPve.startedAt=0;autoPve.reason='timer_error';
      autoPve.lastError=String(error?.message??error).slice(0,200);
      console.error('[KVPV CONTEXT BRAIN] Cannot start PvE scheduler:',error);
      return autoPveStatus();
    }
    autoPveTick();
    return autoPveStatus();
  }

  function stopAutoPve(){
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
    autoPve.enabled=false;autoPve.startedAt=0;autoPve.reason='stopped';
    return autoPveStatus();
  }

  function initializeAutoPve(){
    if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return;
    startAutoPve();
  }

  function blankProfile(){return {version:1,actor,updatedAt:0,contexts:[]};}

  function storageError(status,error){
    profileState.status=status;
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
    if(profileLoaded)return savedProfile;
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
    if(!savedProfile||profileState.status==='corrupt'||profileState.status==='error'||profileState.status==='unavailable')return false;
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

    if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return {kind:'UNAVAILABLE',direct:false,reason:'actor_or_session'};

    if(W._Ba?._rJ?._O$?.ins?.isDead===true)return {kind:'DEAD',direct:false,reason:'wait_revive'};

    const q=__getKVPV1()?.quickState?.();

    if(['entering','exiting','matching','result'].includes(q?.step))return {kind:'TRANSITION',direct:false,reason:q.step};

    const ui=W._ft?._Y4n?.ins,Type=W._Ba?._We?._p9i,p=ui?.getPanelById?.(297),m=W._Ba?._We?._eJ?.inst;

    const mission=W._Ba?._$a?._yo?.ins?.isInMission===true;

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
  const analyseCache={at:0,actor:'',value:null};
  const quotaCache={at:0,actor:'',value:null};

  const finiteOrNull=value=>{const n=Number(value);return Number.isFinite(n)?n:null;};
  const textOf=(value,max=120)=>value==null?'':String(value).slice(0,max);
  const sessionActor=()=>String(W._Ba?._rJ?._O$?.ins?.actorId??'');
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
        quest:goals.quest?{...goals.quest}:null,redDot:goals.redDot?{...goals.redDot}:null},
      blockers:(value.blockers||[]).map(item=>({...item})),
      missing:(value.missing||[]).map(item=>({...item}))};
  }

  function readMap(){
    const live=finiteOrNull(W._C?._Mn?._Cn?.currentID);
    const into=finiteOrNull(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    const liveOk=live!==null&&live>0,intoOk=into!==null&&into>0;
    return {id:liveOk?live:intoOk?into:null,
      scene:finiteOrNull(W._Ba?._$a?.SceneUtil?.curScene),
      common:W._Ba?._$a?.SceneUtil?.isCommonScene===true,
      mission:W._Ba?._$a?._yo?.ins?.isInMission===true,
      source:liveOk?'currentID':intoOk?'intoSce':null};
  }

  function readScope(){
    let raw=null;
    try{raw=W.KVPV_FAR_SCOPE?.status?.();}catch(_){raw=null;}
    if(!raw||typeof raw!=='object')return {inside:null,kind:null,current:null,floor:null,
      anyMap:null,stageBossMatches:null,source:'unavailable'};
    return {inside:raw.inside===true,kind:raw.kind==null?null:textOf(raw.kind,32),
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
        const trial=W.KVPV_DAILY_TRIAL?.status?.();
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
    const out={dailyJob:null,dailyStep:null,event:null,eventSource:'not_read',
      planner:null,quest:null,redDot:null};
    try{
      const quick=__getKVPV1()?.quickState?.();
      if(quick){out.dailyJob=textOf(quick.job,40)||null;out.dailyStep=textOf(quick.step,40)||null;}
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
      const quest=W.KVPV_QUEST_PRIORITY?.status?.();
      if(quest&&typeof quest==='object')out.quest={priority:quest.priority===true,
        reason:textOf(quest.reason,60)};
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
    if(W._Ba?._rJ?._O$?.ins?.isDead===true)push('dead','actor_dead','window');
    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))push('user_ui','user_ui_active','window');
    try{if(__getKVPV2()?.manual===true)push('manual_entry','manual_entry_policy','KVPV_ENTRY_POLICY');}catch(_){}
    try{
      const scene=W.KVPV?.core?.scene?.status?.();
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
    analyseCache.at=at;analyseCache.actor=current;analyseCache.value=value;
    return {...value,state:cloneSnapshot(state),
      anomalies:value.anomalies.map(item=>({...item,evidence:item.evidence.slice()}))};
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
    const sessionActorNow=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
    const actorOk=!!state.actor&&state.actor===sessionActorNow;
    const halted=W.__KVPV_UNIVERSAL_HALTED===true;
    const dead=W._Ba?._rJ?._O$?.ins?.isDead===true;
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
  const decisionEngine={threshold:0.5,weights:{...DECISION_WEIGHTS}};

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
    const threshold=clamp01(Number(decisionEngine.threshold)||DECISION_THRESHOLD)||
      DECISION_THRESHOLD;
    const gate=constraints({force:options?.force===true});
    const base={version:1,actor:gate.actor,at,ageMs:gate.ageMs||0,quality:gate.quality,
      weights:{...weights},threshold,constraintsSummary:gate.summary,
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
      owner:shadowOwner(),activity:decision.facts?.activity??null,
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
    if(shadowRing.length>shadowEngine.maxSamples)
      shadowRing.splice(0,shadowRing.length-shadowEngine.maxSamples);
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
    guardStats.unavailableStreak=0;guardStats.errorStreak=0;
    safetyEngine.degraded=false;safetyEngine.lastReason='';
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
    const context=activity(),eye=__getKVPV6()?.status?.(),actions=[],profile=loadProfile();

    for(const a of (eye?.actions??[]).slice(0,80))actions.push({panel:a.panel,key:a.key,kind:a.kind,

      decision:a.kind==='manual_control'?'manual_only':a.kind==='paid_or_currency'?'blocked_currency':a.kind==='unknown'?'inspect_only':!a.ready?'wait_native_condition':

        a.kind==='navigate'&&context.kind!=='COMMON'?'defer_until_activity_finishes':'ready_for_review'});

    const learned=new Map();
    const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    const job=String(__getKVPV1()?.quickState?.()?.job??'').slice(0,40);
    const role=W._C?._Ba?.instance?.getRole?.(Number(actor));
    const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;
    const targetType=Number(target?.property?.get?.('type'));
    const targetId=targetType===1?String(target?.property?.get?.('id')??target?.id??'').slice(0,80):'';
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
        decisionThreshold:clamp01(Number(decisionEngine.threshold)||DECISION_THRESHOLD),
        decisionWeights:decisionWeights(null),
        cachedActor:snapCache.actor||null,cachedAgeMs:snapCache.at?Math.max(0,Date.now()-snapCache.at):null,
        analysisAgeMs:analyseCache.at?Math.max(0,Date.now()-analyseCache.at):null,
        constraintsKey:constraintCache.key||null};}})});
  initializeAutoPve();

})),""))();


}
export {getKVPV_CONTEXT_BRAIN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CONTEXT_BRAIN(){return globalThis.KVPV_CONTEXT_BRAIN;},
});