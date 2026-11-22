/* ===== KVPV SRC =====
 * Báo cáo chẩn đoán cho cầu debugger trên máy. KVPV executor report.
 * Chỉ đọc, có giới hạn tần suất, cache theo actor. Gỡ API thử nghiệm KVPV_TOWER_SKILLS và KVPV_BUFF_INSPECT trên tab đang mở, giữ pending nếu có.
 * Không gửi lệnh vào game. Snapshot combat nếu có chỉ để ghi nhận, không kích hoạt hồi phục.
 */
import {getKVPV_ACCOUNT_POLICY as __getKVPV0,getKVPV_ADVENTURE as __getKVPV1,getKVPV_APPEARANCE_AUTO as __getKVPV2,getKVPV_BAG_OPEN_SESSION as __getKVPV3,getKVPV_BASIC10 as __getKVPV4,getKVPV_BOSS_TEAM as __getKVPV5,getKVPV_BUFF_INSPECT as __getKVPV6,getKVPV_COMPANION_COMBAT as __getKVPV7,getKVPV_CONTEXT_BRAIN as __getKVPV8,getKVPV_CRYSTAL_CAPTURE as __getKVPV9,getKVPV_DAILY as __getKVPV10,getKVPV_DAILY_CLOCK as __getKVPV11,getKVPV_DAILY_TRIAL as __getKVPV12,getKVPV_DEMON_KING_RECOVERY as __getKVPV13,getKVPV_DESKTOP_CONTROL as __getKVPV14,getKVPV_EIGHT_CHEST as __getKVPV15,getKVPV_EXECUTOR_REPORT as __getKVPV16,getKVPV_FAR_SCOPE as __getKVPV17,getKVPV_FESTIVAL_FREE as __getKVPV18,getKVPV_FOUR_WORSHIP as __getKVPV19,getKVPV_FREE_DAILY_BAG as __getKVPV20,getKVPV_FREE_TREASURE as __getKVPV21,getKVPV_GUILD_BOSS as __getKVPV22,getKVPV_HITRUN_AUTO as __getKVPV23,getKVPV_IDLE_DAILY as __getKVPV24,getKVPV_ITEM_TRACE as __getKVPV25,getKVPV_KIEM_KHIEU as __getKVPV26,getKVPV_LOGIN_STREAK as __getKVPV27,getKVPV_MANUAL_ENTRY as __getKVPV28,getKVPV_MARRY_ARENA as __getKVPV29,getKVPV_MARRY_REWARDS as __getKVPV30,getKVPV_PARALLEL_ACTIONS as __getKVPV31,getKVPV_PB_BOSS_DAILY as __getKVPV32,getKVPV_PEAK_CHEST as __getKVPV33,getKVPV_PEAK_COMPLETION as __getKVPV34,getKVPV_PET_TRAVEL as __getKVPV35,getKVPV_PROGRESS_PLANNER as __getKVPV36,getKVPV_QUEST_PRIORITY as __getKVPV37,getKVPV_QUIZ_AUTO as __getKVPV38,getKVPV_REBORN_EXECUTORS as __getKVPV39,getKVPV_REBORN_GOALS as __getKVPV40,getKVPV_RED_NAVIGATOR as __getKVPV41,getKVPV_ROAD_CADENCE as __getKVPV42,getKVPV_SEASON_REWARDS as __getKVPV43,getKVPV_SOUL_STONE_FAST as __getKVPV44,getKVPV_TEAM_COORDINATOR as __getKVPV45,getKVPV_TH300 as __getKVPV46,getKVPV_TIENVI_GOALS as __getKVPV47,getKVPV_TIEN_TON_AUTO as __getKVPV48,getKVPV_TOWER_SKILLS as __getKVPV49,getKVPV_TQ_SCOPE as __getKVPV50,getKVPV_TRANSFORM10 as __getKVPV51,getKVPV_V1 as __getKVPV52,getKVPV_V866 as __getKVPV53,getKVPV_WORLD_EYE as __getKVPV54,getKVPV_SPENDING_POLICY as __getKVPV55,getKVPV_EVENT_PRIORITY as __getKVPV56} from '../api.mjs';
import {getKVPV_RED_DOT_MODULE as getRedDotModule} from '../api.mjs';
export function call_KVPV_EXECUTOR_REPORT_snapshot(...args){const target=globalThis["KVPV_EXECUTOR_REPORT"];const fn=globalThis["KVPV_EXECUTOR_REPORT"]?.["snapshot"];if(typeof fn!=='function')throw Error("KVPV_EXECUTOR_REPORT.snapshot is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_str_1};
export {__esmLocal2 as local_economySnapshot_2};
export {__esmLocal3 as local_integer_3};
export {__esmLocal4 as local_anonymous_24_71_4};
export {__esmLocal5 as local_anonymous_35_27_5};
export {__esmLocal6 as local_snapshot_6};
export {__esmLocal7 as local_anonymous_50_49_7};
export {__esmLocal8 as local_anonymous_54_31_8};
export {__esmLocal9 as local_anonymous_60_34_9};
export {__esmLocal10 as local_anonymous_84_132_10};
export {__esmLocal11 as local_anonymous_114_76_11};
export {__esmLocal12 as local_anonymous_133_56_12};
export {__esmLocal13 as local_anonymous_139_529_13};
export {__esmLocal14 as local_anonymous_147_54_14};
export {__esmLocal15 as local_anonymous_153_41_15};
export {__esmLocal16 as local_anonymous_163_101_16};
export {__esmLocal17 as local_anonymous_169_27_17};
export {__esmLocal18 as local_anonymous_169_123_18};
export {__esmLocal19 as local_anonymous_171_73_19};
export {__esmLocal20 as local_anonymous_171_156_20};
export {__esmLocal21 as local_anonymous_173_161_21};
export {__esmLocal22 as local_anonymous_173_330_22};
export {__esmLocal23 as local_anonymous_175_23_23};
export {__esmLocal24 as local_anonymous_195_155_24};
export {__esmLocal25 as local_anonymous_195_196_25};
export {__esmLocal26 as local_anonymous_207_87_26};
export {__esmLocal27 as local_anonymous_207_118_27};
export {__esmLocal28 as local_anonymous_209_108_28};
export {__esmLocal29 as local_anonymous_209_147_29};
export {__esmLocal30 as local_anonymous_214_46_30};
export {__esmLocal31 as local_anonymous_224_47_31};
export {__esmLocal32 as local_anonymous_236_20_32};
export {__esmLocal33 as local_anonymous_238_57_33};
export {__esmLocal34 as local_anonymous_245_211_34};
export {__esmLocal35 as local_anonymous_247_65_35};
export {__esmLocal36 as local_anonymous_247_79_36};
export {__esmLocal37 as local_cfg_37};
export {__esmLocal38 as local_anonymous_250_87_38};
export {__esmLocal39 as local_anonymous_250_130_39};
export {__esmLocal40 as local_anonymous_251_192_40};
export function initialize(){

/* Read-only, bounded diagnostics for the local debugger bridge. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');let at=-Infinity,cached=null;

  // Retire manual experiment APIs in already-open tabs; preserve any pending state.

  delete __getKVPV49();delete __getKVPV6();

  const str=__captureESMFunction((__esmLocal1=(x=>String(x??'').slice(0,300))),"str");

  function economySnapshot(){
    const ids=[20320001,20330001,20330002,20340001,20340002,20340003,20340004,20340005];
    const amounts=[20000,250000,500000,1000000,2000000,5000000,10000000,20000000];
    const integer=__captureESMFunction((__esmLocal3=(x=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0?x:null)),"integer");
    try{
      const user=W._Ba?._rJ?._O$?.ins,bag=W._Ba?._Ic?._aQ?.ins;
      if(String(user?.actorId??'')!==actor)return null;
      const items=bag?.isBagInited===true?bag.getItemsByBagType?.(0):null;
      const inventoryReady=Array.isArray(items),counts=new Map(ids.map(__captureESMFunction((__esmLocal4=(id=>[id,0])),"")));
      if(inventoryReady)for(const item of items){
        if(!Array.isArray(item)||!counts.has(item[0]))continue;
        const count=integer(item[1]),previous=counts.get(item[0]);
        counts.set(item[0],count===null||previous===null?null:integer(previous+count));
      }
      return {actor,at:Date.now(),source:'client_state_only',
        moneyReady:user.isInitedMoney===true,
        gold:user.isInitedMoney===true?integer(user.copper):null,
        ingot:user.isInitedMoney===true?integer(user.ingot):null,
        inventoryReady,
        goldChests:ids.map(__captureESMFunction((__esmLocal5=((id,i)=>({id,count:inventoryReady?counts.get(id):null,goldPerChest:amounts[i]}))),""))};
    }catch(e){return {actor,at:Date.now(),source:'client_state_only',error:str(e.message)};}
  }
__esmLocal2=economySnapshot;

  function snapshot(){

    if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return null;

    if(Date.now()-at<5000)return cached;

    const era=__getKVPV40()?.inspect?.(),rows=__getKVPV47()?.inspect?.()??[],mainRow=W._Ba?._zIt?._FIt?.ins?.taskInfo,

      cfg=Array.isArray(mainRow)?W._ft?.__Z?.ins?.getTaskCfgById?.(mainRow[0]):null;

    const main=cfg?{id:str(mainRow[0]),name:str(cfg[1]),action:Number(cfg[6]),state:Number(mainRow[1])}:null;

    const tasks=(era?.tasks??[]).slice(0,20).map(__captureESMFunction((__esmLocal7=(q=>({id:str(q.id),nodeId:q.nodeId,name:str(q.name),state:q.state,progress:q.progress,target:q.target,

      action:q.action,rawAction:q.rawAction,mode:q.mode,kind:str(q.kind)}))),""));

    const missing=tasks.filter(__captureESMFunction((__esmLocal8=(q=>q.state!==2&&!['LEVEL','STAGE','LINH_LUNG','FABAO','EQUIPMENT','CO_BAO','ARENA'].includes(q.kind))),""));

    const mainRoute=__getKVPV53()?.status?.(false)?.route;

    if(main&&main.state!==2&&mainRoute==='unknown'&&!era?.root)missing.push({source:'MAIN',...main,kind:'unverified_executor'});

    const tv=rows.slice(0,80).map(__captureESMFunction((__esmLocal9=(q=>({id:str(q.id),name:str(q.name),state:q.state,progress:q.progress,target:q.target,action:q.action,executor:str(q.executor),reason:str(q.reason)}))),""));

    for(const q of tv)if(q.state===0&&['unverified_requirement','waiting_config'].includes(q.executor))missing.push({source:'TIEN_VI',...q});

    const exec=__getKVPV39()?.status?.(),planner=__getKVPV36()?.status?.();
    const redDotModule=getRedDotModule(),redDotHealth=redDotModule?.health?.()??null;
    const redDotCatalog=(W.KVPV_RED_DOT?.catalog?.()??[])
      .filter(item=>item?.automatic===true&&['src/01-red-dot-module.js','KVPV_RED_DOT_MODULE'].includes(item.actionModule))
      .slice(0,256)
      .map(item=>({id:Number(item.id),name:str(item.name).slice(0,100),controlGroup:str(item.controlGroup).slice(0,80),enabled:item.enabled!==false}));
    let combatStall=null;
    try{combatStall=W.KVPV_COMBAT_STALL?.snapshot?.()??null;}catch(e){combatStall={error:str(e?.message??e)};}
    let nativeSkillRotation=null;
    try{nativeSkillRotation=W.KVPV_SKILL_ASYNC_OBSERVER?.status?.()??null;}catch(e){nativeSkillRotation={error:str(e?.message??e)};}

    const windows=[],manager=W._ft?._Y4n?.ins;

    for(const id of [41,46,289,93,113,114,115,116,393])if(manager?.isOpened?.(id)){

      const p=manager.getPanelById?.(id),buttons=[];

      for(const key of ['btn','getBtn','oneBtn','tenBtn','fiftyBtn','allupBtn','upBtn','getAllBtn']){

        const b=p?.[key];if(b)buttons.push({key,label:str(b.label),visible:b.visible!==false,disabled:b.disabled===true,gray:b.gray===true});

      }windows.push({id,className:str(p?.constructor?.name),visible:p?.visible!==false,buttons});

    }

    const far=__getKVPV46()?.report?.(),auto=__getKVPV23()?.status?.(false),hit=auto?.hitrun,basic=__getKVPV4()?.status?.();

    const liveRole=W._C?._Ba?.instance?.getRole?.(Number(actor)),liveTarget=liveRole?.getComponent?.(W._d?._Yct?._Het)?.target,targetHP=liveTarget?.property?.get?.('hp');

    const truTienEnemies=__getKVPV17()?.status?.().kind==='TRU_TIEN'?Object.values(W._C?._Ba?.instance?.getRoles?.()??{}).filter(__captureESMFunction((__esmLocal10=(r=>r?.isValid!==false&&Number(r?.property?.get?.('type'))===1&&Number(r?.property?.get?.('hp')?.[0])>0)),"")).length:null;

    const combat={truTienEnemies,targetType:liveTarget?.property?.get?.('type'),targetHP:Array.isArray(targetHP)?targetHP.slice(0,2):null,matchedHits:far?.confirmedCastHitPairs,castSignals:far?.nativeCombat?.dispatch?.signals,silentCasts:far?.nativeCombat?.dispatch?.silent,targetOcc:liveTarget?.property?.get?.('occ'),autoMode:str(auto?.lastMode),autoBlocked:str(auto?.lastBlocked),hitReason:str(hit?.reason),hitError:str(hit?.lastError),hitRunning:hit?.running,enabled:auto?.enabled,phase:hit?.phase,hpPct:hit?.hpPct,bossId:str(hit?.bossId),

      reason:str(far?.lastReason),distance:far?.currentDistance,positioning:far?.positioning,

      hidden:W.document?.hidden??null,lastTickAt:far?.lastTickAt,tickAgeMs:far?.tickAgeMs,timerActive:far?.timerActive,timerRepairs:far?.timerRepairs,

      documentFocused:typeof W.document?.hasFocus==='function'?W.document.hasFocus():null,nativeFrameRate:str(W.Laya?.stage?.frameRate),nativePowerPanelOpen:W._ft?._Y4n?.ins?.isOpened?.(480)??null,pollingGapMs:__getKVPV0()?.pollingGap?.()??null,

      activeController:far?.scope?.inside===true&&far?.running===true?'far':basic?.active===true?'outside':'native',

      activeAttempts:far?.scope?.inside===true&&far?.running===true?far?.castAttempts:basic?.attempts,

      roadMelee:basic?.roadMelee,outsideAttempts:basic?.attempts,outsideBasicAttempts:basic?.basicAttempts,outsideSkillAttempts:basic?.tuyetHocAttempts,

      basicAnimationSpeed:far?.basicAnimationSpeed,scaledBasicAnimations:far?.scaledBasicAnimations,basicSpeedTrial:far?.basicSpeedTrial,basicOnly:far?.basicOnly,playerSkillIds:far?.playerSkillIds,primaryBasicEnabled:far?.primaryBasicEnabled,primaryBasicSkillId:far?.primaryBasicSkillId,basicAttempts:far?.interleaved?.basicAttempts,basicHits:far?.interleaved?.basicConfirmedHits,basicSuspended:far?.interleaved?.basicSuspended,

      primaryBasicClientWaitMs:far?.primaryBasicClientWaitMs,

      clientPaceMs:far?.paceMs,clientScanMs:far?.interleaved?.scanMs,

      afterTHWaitMs:far?.afterTHWaitMs,basicHitQuota:far?.basicHitQuota,confirmedSinceTH:far?.confirmedSinceTH,thCycles:far?.thCycles,

      primaryBasicBurstBeforeSkill:far?.primaryBasicBurstBeforeSkill,

      basicRotation:far?.basicRotation,

      confirmedBasicTailCut:far?.confirmedBasicTailCut,confirmedBasicTailCuts:far?.confirmedBasicTailCuts,

      recentNativeCasts:far?.nativeCombat?.dispatch?.recent?.slice(-16).map(__captureESMFunction((__esmLocal11=(c=>({at:c.at,id:c.id,targetId:c.targetId,signaled:c.signaled}))),"")),

      excludedBasicSkillIds:far?.excludedBasicSkillIds,

      attempts:far?.castAttempts,dispatch:far?.nativeCombat?.dispatch?.calls,farRunning:far?.running,

      selectorOwned:far?.nativeCombat?.selectorOwned,combatOwned:far?.nativeCombat?.combatOwned,

      scope:str(far?.scope?.kind),scopeInside:far?.scope?.inside,scopeEvidence:__getKVPV50()?.status?.(),targetName:str(liveTarget?.property?.get?.('name')),basicActive:basic?.active,basicReason:str(basic?.reason),basicError:str(basic?.lastError),

      cooldown:far?.nativeCombat?.cooldown,animationPlaying:far?.nativeCombat?.animationPlaying,nativeGate:far?.nativeGate,
      burstEnabled:far?.burst?.enabled,burstMinBatchGapMs:far?.burst?.minBatchGapMs,burstNativeRows:far?.burst?.nativeRows,burstLastPass:far?.burst?.lastPass,burstBatches:far?.burst?.batches?.slice(-2),

      state:str(far?.performance?.current?.state),error:str(far?.lastError),movementCommands:far?.movementCommands};

    const priority=__getKVPV37()?.status?.(),daily=__getKVPV10()?.quickState?.(),scene=W.KVPV?.core?.scene?.status?.(),parallel=__getKVPV31()?.status?.();

    const nativeMap=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]),bossModel=W._Ba?._sst?._ist?.inst;

    const demonRows=(W._ft?._$st?.ins?.cfgs??[]).filter(__captureESMFunction((__esmLocal12=(r=>Array.isArray(r)&&Number(W._ft?._po?.ins?.getCfgById?.(r[0])?.[7])===10)),"")).slice(0,80);

    const hongModel=W._Ba?._OBt?._WBt?.inst;

    const hongHoang={enabled:__getKVPV10()?.config?.enableHongHoang,serverState:bossModel?.getCpSceneStateByType?.(17)?.slice(0,5),count:hongModel?.gathCount,max:hongModel?.maxNum,full:hongModel?.getGathCountIsMax?.(),xianFa:hongModel?.xFId};

    const bossRoutine={entryLevel:W._Ba?._$a?._yo?.ins?.intoSce?.[3],instanceBoss:W._ft?._$st?.ins?.getCfgByMapIdAndLv?.(nativeMap,W._Ba?._$a?._yo?.ins?.intoSce?.[3])?.[2],map:nativeMap,scene:Number(W._Ba?._$a?.SceneUtil?.curScene),mapType:Number(W._ft?._po?.ins?.getCfgById?.(nativeMap)?.[7]),common:daily?.common,mission:W._Ba?._$a?._yo?.ins?.isInMission,era:Number(W._Ba?._rJ?._O$?.ins?.eraLevel),demonEnabled:__getKVPV10()?.config?.enableYeuVuong,demonQuota:bossModel?.getBsTimesBySceneType?.(10)?.[2],demonRows:demonRows.map(__captureESMFunction((__esmLocal13=(r=>({map:r[0],boss:r[2],era:r[3],flag:bossModel?.getBsInfoById?.(r[2])?.[2]?.[0]}))),""))};

    const stage={priority:str(priority?.reason),error:str(priority?.lastError),goal:priority?.levelGoal?{id:str(priority.levelGoal.id),current:priority.levelGoal.current,target:priority.levelGoal.target}:null,

      job:str(daily?.job),step:str(daily?.step),running:daily?.running,owner:str(scene?.owner),tag:str(scene?.tag),

      auto:W._Ba?._Co?._Mo?.ins?.auto,current:W._Ba?._Co?._Mo?.ins?.curLv,

      pending:(parallel?.pending??[]).slice(0,16).map(__captureESMFunction((__esmLocal14=(p=>({id:str(p.id),reason:str(p.reason),at:p.at}))),"")),parallelReason:str(parallel?.reason),parallelError:str(parallel?.lastError)};

    const upgradeReports={};for(const [key,api]of [['redNavigator',__getKVPV41()],['appearance',__getKVPV2()],['soulStone',__getKVPV44()],['seasonRewards',__getKVPV43()]]){

      const r=api?.status?.();if(r)upgradeReports[key]={reason:str(r.reason),requests:r.requests,confirmed:r.confirmed,pending:!!r.pending,error:str(r.error??r.lastError),

        groups:r.groups?.slice(0,20).map(__captureESMFunction((__esmLocal15=(g=>({key:str(g.key),ready:g.ready,level:g.level,have:g.have,need:g.need}))),""))};

    }

    const eye=__getKVPV54()?.status?.();

    const worldEye=eye?{enabled:eye.enabled,map:eye.map,scans:eye.scans,changes:eye.changes,errors:eye.errors,actions:eye.actions?.slice(0,40)}:null;

    const trial=__getKVPV12()?.status?.();

    const dailyTrial=trial?{entries:trial.entries,returns:trial.returns,dungeons:trial.dungeons?.map(__captureESMFunction((__esmLocal16=(d=>({id:d.id,level:d.level,remaining:d.remaining,known:d.known,unlocked:d.unlocked,taskAllowed:d.taskAllowed}))),"")),phase:trial.phase,reason:trial.reason,map:trial.pending?.id,cheer:trial.pending?.cheer,knbInspireAllowed:trial.knbInspireAllowed,lastError:trial.lastError}:null;

    const party=W._Ba?._cm?._q3t?.ins;

    const nativeRoom=party?{id:party.roomId,map:party.roomMapId,tier:party.mapLve??party.roomMapLv,leader:party.isLeader,

      types:[1,2,6].filter(__captureESMFunction((__esmLocal17=(t=>party.getHasTeamByType?.(t)===true)),"")),members:(party.getTeamAllMembers?.()??[]).slice(0,8).map(__captureESMFunction((__esmLocal18=(r=>r.slice(0,5))),""))}:null;

    const tg=W._ft?._h$?.ins,tgRows=Array.isArray(tg?._QW)?tg._QW.filter(__captureESMFunction((__esmLocal19=(r=>Number(r?.[0])===Number(tg._Ait))),"")):[],tgMax=tgRows.length?Math.max(...tgRows.map(__captureESMFunction((__esmLocal20=(r=>Number(r[1]))),"")).filter(Number.isFinite)):null;

    const tianguanConfig={source:'scene_copy_tianguan',activeMap:tg?._Ait??null,rangeRows:tgRows.length,maxConfiguredFloor:tgMax,lastRanges:tgRows.slice(-4).map(__captureESMFunction((__esmLocal21=(r=>({map:r[0],through:r[1],requiredKills:r[2],bossFormula:String(r[5]??'').slice(0,200)}))),"")),probes:[14000,15000,20000,...(Number.isFinite(tgMax)?[tgMax,tgMax+1]:[])].map(__captureESMFunction((__esmLocal22=(level=>({level,exists:!!tg?.getCfgByLv?.(level)}))),""))};

    const cobaoConfig=(__captureESMFunction((__esmLocal23=(()=>{

      const all=W._ft?._WNn?.ins?.arr??[],base={},bonuses={},complete=[],partial=[];let fragments=0;

      for(const r of all){const stages=r[7]??[];let n=0;

        for(let i=0;i<stages.length;i++)if(Number(stages[i])<=14000){n++;fragments++;const pairs=r[4]?.[i]??[];

          for(let j=0;j<pairs.length;j+=2)base[pairs[j]]=(base[pairs[j]]??0)+Number(pairs[j+1]);}

        const description=W._ft?._nY?.ins?.des?.(W._ft?._nY?.ins?.getCfgById?.(r[3]),r[3])??'';

        if(n===stages.length&&n){complete.push({name:r[1],lastStage:Math.max(...stages),description});

          const m=description.match(/^(.*?) tăng ([0-9.]+)$/);if(m)bonuses[m[1]]=(bonuses[m[1]]??0)+Number(m[2]);else partial.push({unparsed:description});

        }else if(n)partial.push({name:r[1],unlocked:n,total:stages.length,stages});

      }

      return {target:14000,totalRows:all.length,fragments,completed:complete.length,base,bonuses,partial,lastComplete:complete.slice(-3),sample:all.filter(__captureESMFunction((__esmLocal24=(r=>String(r[1]).includes('Dao Trì'))),"")).map(__captureESMFunction((__esmLocal25=(r=>({row:r,description:W._ft?._nY?.ins?.des?.(W._ft?._nY?.ins?.getCfgById?.(r[3]),r[3])}))),""))};

    })),""))();

    // Read-only event telemetry for the local dashboard: schedule + priority
    // status only. Never call hold()/enterOpening()/rqEtScene from the reporter.
    let eventSchedule=null,eventPriority=null;
    try{
      const day=__getKVPV10();
      eventSchedule={clock:__getKVPV11()?.status?.()??null,
        data:typeof day?.lichData==='function'?day.lichData():null,
        catalog:typeof day?.lichEvents==='function'?day.lichEvents():null};
    }catch(e){eventSchedule={error:str(e?.message??e)};}
    try{eventPriority=__getKVPV56()?.status?.()??null;}catch(e){eventPriority={error:str(e?.message??e)};}
    cached={tienTon:__getKVPV48()?.status?.()??null,desktopControl:__getKVPV14()?.status?.()??null,kiemKhieu:__getKVPV26()?.status?.()??null,cobaoConfig,tianguanConfig,transformSkills:__getKVPV51()?.status?.()??null,fourWorship:__getKVPV19()?.status?.()??null,marryRewards:__getKVPV30()?.status?.()??null,festivalFree:__getKVPV18()?.status?.()??null,loginStreak:__getKVPV27()?.status?.()??null,petTravel:__getKVPV35()?.status?.()??null,marryArena:__getKVPV29()?.status?.()??null,eightChest:__getKVPV15()?.status?.()??null,peakCompletion:__getKVPV34()?.status?.()??null,stageResume:W.__KVPV_STAGE_RESUME_20261024_USER??null,stageRequested:__getKVPV10()?.config?.enableTuVuot===true,peakChest:__getKVPV33()?.status?.()??null,quizAuto:__getKVPV38()?.status?.()??null,roadCadence:__getKVPV42()?.status?.()??null,nativeRoom,hongHoang,idleDaily:__getKVPV24()?.status?.()??null,freeDailyBag:__getKVPV20()?.status?.()??null,freeTreasure:__getKVPV21()?.status?.()??null,crystalCapture:__getKVPV9()?.status?.()??null,itemTrace:__getKVPV25()?.status?.()??null,manualEntry:__getKVPV28()?.status?.()??null,demonKingRecovery:__getKVPV13()?.status?.()??null,bossRoutine,companionCombat:__getKVPV7()?.status?.()??null,adventure:__getKVPV1()?.status?.()??null,activityDay:__getKVPV11()?.status?.()??null,eventSchedule,eventPriority,guildBoss:__getKVPV22()?.status?.()??null,dailyTrial,bossTeam:__getKVPV5()?.status?.()??null,teamCoordinator:__getKVPV45()?.status?.()??null,contextPlan:__getKVPV8()?.plan?.()??null,worldEye,schema:1,actor,build:str(W.__KVPV_LIVE_BUILD||__getKVPV52()?.build?.id),at:Date.now(),main,combat,stage,upgradeReports,redDots:(parallel?.redDots??[]).slice(0,128),

      reborn:{reason:str(era?.reason),eraLevel:era?.eraLevel??null,selected:era?.selected?.id??null,tasks},tienVi:tv,missing:missing.slice(0,80),windows,

      sourceBuild:typeof __KVPV_V1_BUILD==='undefined'?'':str(__KVPV_V1_BUILD.sourceBuild),
      executors:{cobao:exec?{reason:str(exec.cobao?.reason),pending:exec.cobao?.pending?.step??null,confirmed:exec.cobao?.confirmed}:null,

        arena:exec?{reason:str(exec.arena?.reason),pending:!!exec.arena?.pending,confirmed:exec.arena?.confirmed,freeAttempts:exec.arena?.plan?.attempts??null}:null,

        materials:{reason:str(planner?.reason),missing:planner?.plan?.upgrades?.filter(__captureESMFunction((__esmLocal26=(x=>x.missing>0)),"")).slice(0,8).map(__captureESMFunction((__esmLocal27=(x=>({id:x.id,fragment:x.fragment,missing:x.missing}))),""))??[]}},

      modulePresence:(typeof __KVPV_V1_BUILD==='undefined'?[]:__KVPV_V1_BUILD.modules??[]).slice(0,160).map(__captureESMFunction((__esmLocal28=(m=>({file:m.file,present:m.apis.filter(__captureESMFunction((__esmLocal29=(name=>W[name]!=null)),""))}))),"")),

      economy:economySnapshot(),
      bagOpenSession:__getKVPV3()?.status?.()??null,

      bagInspection:actor==='10158939833447'?(__captureESMFunction((__esmLocal30=(()=>{

        try {

          const bag=W._Ba?._Ic?._aQ?.ins,items=bag?.getItemsByBagType?.(0);

          return {at:Date.now(),ready:bag?.isBagInited===true,used:items?.length??null,

            free:bag?.getBagLeftNumById?.(0)??null,

            items:(items??[]).slice(0,240).map(__captureESMFunction((__esmLocal31=(item=>{

              const cfg=W._ft?._mY?.ins?.getItemCfgById?.(item[0]);

              return {id:item[0],count:item[1],uid:String(item[2]),name:str(cfg?.[1])};

            })),""))};

        }catch(e){return {error:str(e.message)};}

      })),""))():null,

      hamsterAward:(__captureESMFunction((__esmLocal32=(()=>{try{
        const ns=W._Ba?.__1?.hamster_award,m=ns?._Z1?.instance,map=ns?.FitActIdToDatas??{};
        const active=Object.keys(map).map(Number).filter(__captureESMFunction((__esmLocal33=(id=>W._Ba?._IY?._BY?.ins?.getActIsOpen?.(id)===true)),"")).slice(0,16);
        const act=Number(m?.curActId),self=m?.getSelAwardInfo?.(act)??[],all=m?.getAllAwardInfo?.(act)??[];
        const probeKey='__KVPV_HAMSTER_AWARD_READ_DIAG',probe=W[probeKey]??(W[probeKey]={actor,at:null,reply:null});
        const socket=W._v?.ins??W._y?.Socket?.ins;
        
        if(probe.transport?.finished&&Object.hasOwn(m??{},'initAllAwardInfo')&&typeof Object.getPrototypeOf(m)?.initAllAwardInfo==='function'&&String(m.initAllAwardInfo).includes('probe.reply='))delete m.initAllAwardInfo;
        const protocol=W._ngr??(typeof _ngr==='object'?_ngr:null);
        const schemas={};for(const code of ['TXHy','TBkK','TqgA','TusK','T0Jj']){const type=protocol?.get_pbtype?.(code);schemas[code]={exists:!!type,fields:Array.isArray(type?.fieldsArray)?type.fieldsArray.map(__captureESMFunction((__esmLocal34=(f=>({name:f.name,id:f.id,type:f.type,rule:f.rule}))),"")).slice(0,8):[]};}
        const eventModel=W._Ba?._IY?._BY?.ins,parent=Number(map[act]?.[2]);
        const eventTiming=[act,parent,act-100,parent-100].filter(__captureESMFunction((__esmLocal35=(id=>id>0)),"")).map(__captureESMFunction((__esmLocal36=(id=>({id,open:eventModel?.getActIsOpen?.(id),openByTime:eventModel?.getActIsOpenByEndTime?.(id),calOpen:eventModel?.getActIsOpenByCalTime?.(id),raw:Array.isArray(eventModel?._NYi?.[id])?eventModel._NYi[id].slice(0,7):null,round:eventModel?.getActRound?.(id),serverDay:eventModel?.getActSerDay?.(id)}))),""));
        const configRows=W._ft?.FestHamsterAllAward?.ins?.originCfg??[];
        const configGroups={};for(const row of configRows){const group=String(Math.floor(Number(row?.[0])/100000));configGroups[group]=(configGroups[group]??0)+1;}
        const cfg=__captureESMFunction((__esmLocal37=((api,list)=>({count:api?.originCfg?.length??null,missing:list.filter(__captureESMFunction((__esmLocal38=(r=>!api?.getCfgById?.(Number(r?.[0])))),"")).map(__captureESMFunction((__esmLocal39=(r=>Number(r?.[0]))),"")).slice(0,20)}))),"cfg");
        return {act,active,serverTime:Number(W._Sa?.svrTime),eventTiming,parentMapping:W._Ba?.__1?.hamster?.FitActIdToDatas?.[parent]??null,schemas,configGroups,configSample:configRows.filter(__captureESMFunction((__esmLocal40=(r=>Math.floor(Number(r?.[0])/100000)===Math.floor(Number(self[0]?.[0])/100000))),"")).slice(0,3),queryAt:probe.at,allReply:probe.reply,queueTrace:probe.queueTrace??null,transport:probe.transport??null,socketAvailable:!!socket,handlers:{self:typeof socket?._P?.TBkK==='function',all:typeof socket?._P?.TusK==='function'},allEventKeys:Object.keys(m?._zZh??{}).slice(0,20),mapping:map[act]??null,self:self.slice(0,25),all:all.slice(0,25),selfCfg:cfg(W._ft?.FestHamsterSelfAward?.ins,self),allCfg:cfg(W._ft?.FestHamsterAllAward?.ins,all)};
      }catch(e){return {error:str(e.message)};}})),""))(),
      dailyPbBoss:__getKVPV32()?.status?.()??null,allowKNB:__getKVPV55()?.allowKNB===true};
    let comboPolicy=null;
    try{comboPolicy=W.KVPV_COMBO_POLICY?.status?.()??null;}catch(e){comboPolicy={error:str(e?.message??e)};}
    cached.comboPolicy=comboPolicy;
    cached.redDotHealth=redDotHealth;cached.redDotCatalog=redDotCatalog;cached.combatStall=combatStall;
    cached.nativeSkillRotation=nativeSkillRotation;at=Date.now();return cached;

  }
__esmLocal6=snapshot;


  W.KVPV_EXECUTOR_REPORT=Object.freeze({snapshot});

})),""))();


}
export {getKVPV_EXECUTOR_REPORT} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EXECUTOR_REPORT(){return globalThis.KVPV_EXECUTOR_REPORT;},
});