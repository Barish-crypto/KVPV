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
  const snapCache={at:0,actor:'',value:null};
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

  function readGoals(missing){
    const out={dailyJob:null,dailyStep:null,event:null,planner:null,quest:null,redDot:null};
    try{
      const quick=__getKVPV1()?.quickState?.();
      if(quick){out.dailyJob=textOf(quick.job,40)||null;out.dailyStep=textOf(quick.step,40)||null;}
      else missing.push({field:'goals.dailyJob',reason:'daily_quick_state_unavailable'});
    }catch(_){missing.push({field:'goals.dailyJob',reason:'daily_quick_state_error'});}
    try{
      const hold=__getKVPV3()?.hold?.();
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
    const current=sessionActor();
    if(snapCache.value&&snapCache.actor===current&&current===actor&&
       at-snapCache.at<cacheTtl()&&options?.force!==true){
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
    const resources=readResources(missing),goals=readGoals(missing);
    const blockers=readBlockers(act,scope,map);
    const quality=!ownedNow()?'unavailable':missing.length?'partial':'ok';
    const value={version:1,actor:current,at,ageMs:0,quality,
      reason:quality==='unavailable'?'actor_or_session':missing.length?'partial_sources':'ok',
      map,scope,
      activity:{kind:textOf(act.kind,24),direct:act.direct===true,reason:textOf(act.reason,80)},
      resources,goals,blockers,missing:missing.slice(0,stateEngine.maxMissing)};
    if(quality!=='unavailable'){snapCache.at=at;snapCache.actor=current;snapCache.value=value;}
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
    stateEngine:Object.freeze({
      config:stateEngine,
      setEnabled(value){stateEngine.enabled=value!==false;
        if(stateEngine.enabled!==true){snapCache.value=null;snapCache.at=0;
          analyseCache.value=null;analyseCache.at=0;quotaCache.value=null;quotaCache.at=0;}
        return {enabled:stateEngine.enabled};},
      status(){return {enabled:stateEngine.enabled,cacheMs:cacheTtl(),
        maxBlockers:stateEngine.maxBlockers,maxMissing:stateEngine.maxMissing,
        cachedActor:snapCache.actor||null,cachedAgeMs:snapCache.at?Math.max(0,Date.now()-snapCache.at):null,
        analysisAgeMs:analyseCache.at?Math.max(0,Date.now()-analyseCache.at):null};}})});
  initializeAutoPve();

})),""))();


}
export {getKVPV_CONTEXT_BRAIN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CONTEXT_BRAIN(){return globalThis.KVPV_CONTEXT_BRAIN;},
});