/* ===== KVPV SRC =====
 * Làm từng node chuyển sinh. KVPV_REBORN_EXECUTORS.
 * Dùng dữ liệu Cổ Bảo gốc và danh sách mảnh đã kiểm. Không ghi đè taskInfo của nhiệm vụ chính.
 * Đấu trường trong node chỉ dùng lượt gốc còn miễn phí. Không mua lượt.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S
 *   2. Cổ Bảo: coPlan, cobaoStageGoal, observeCo, coProbe, coRun, coAllowed, fastCo
 *   3. Đấu trường: arenaPlan, arenaYield, observeArena, arenaProbe, arenaRun
 *   4. sync / stop / KVPV_REBORN_EXECUTORS
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_CONFIRM_POPUPS as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_EVENT_PRIORITY as __getKVPV4,getKVPV_PARALLEL_ACTIONS as __getKVPV6,getKVPV_QUEST_PRIORITY as __getKVPV7,getKVPV_REBORN_EXECUTORS as __getKVPV8,getKVPV_REBORN_GOALS as __getKVPV9,getKVPV_RED_DOT_MODULE as __getKVPV10,getKVPV_V1 as __getKVPV11,getKVPV_V8 as __getKVPV12,getKVPV_V864 as __getKVPV13,getKVPV_V865 as __getKVPV14} from '../api.mjs';
export function call_KVPV_REBORN_EXECUTORS_sync(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS_stop(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS_cobaoStageGoal(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["cobaoStageGoal"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS.cobaoStageGoal is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS__coProbe(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["_coProbe"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS._coProbe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS__coRun(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["_coRun"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS._coRun is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS__arenaProbe(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["_arenaProbe"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS._arenaProbe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS__arenaRun(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["_arenaRun"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS._arenaRun is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS_status(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_REBORN_EXECUTORS__handoff(...args){const target=globalThis["KVPV_REBORN_EXECUTORS"];const fn=globalThis["KVPV_REBORN_EXECUTORS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_REBORN_EXECUTORS._handoff is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal41;
let __esmLocal42;
let __esmLocal43;
let __esmLocal44;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_stage_2};
export {__esmLocal3 as local_co_3};
export {__esmLocal4 as local_arb_4};
export {__esmLocal5 as local_ui_5};
export {__esmLocal6 as local_common_6};
export {__esmLocal7 as local_idle_7};
export {__esmLocal8 as local_coPlan_8};
export {__esmLocal9 as local_cobaoStageGoal_9};
export {__esmLocal10 as local_anonymous_54_61_10};
export {__esmLocal11 as local_anonymous_56_26_11};
export {__esmLocal12 as local_anonymous_56_53_12};
export {__esmLocal13 as local_anonymous_56_150_13};
export {__esmLocal14 as local_observeCo_14};
export {__esmLocal15 as local_anonymous_70_53_15};
export {__esmLocal16 as local_coProbe_16};
export {__esmLocal17 as local_anonymous_82_92_17};
export {__esmLocal18 as local_coRun_18};
export {__esmLocal19 as local_send_19};
export {__esmLocal20 as local_send_20};
export {__esmLocal21 as local_send_21};
export {__esmLocal22 as local_anonymous_100_77_22};
export {__esmLocal23 as local_send_23};
export {__esmLocal24 as local_send_24};
export {__esmLocal25 as local_coAllowed_25};
export {__esmLocal26 as local_fastCo_26};
export {__esmLocal27 as local_anonymous_138_39_27};
export {__esmLocal28 as local_anonymous_144_65_28};
export {__esmLocal29 as local_arenaPlan_29};
export {__esmLocal30 as local_anonymous_160_62_30};
export {__esmLocal31 as local_anonymous_162_14_31};
export {__esmLocal32 as local_anonymous_162_113_32};
export {__esmLocal33 as local_arenaYield_33};
export {__esmLocal34 as local_release_34};
export {__esmLocal35 as local_observeArena_35};
export {__esmLocal36 as local_arenaProbe_36};
export {__esmLocal37 as local_anonymous_195_27_37};
export {__esmLocal38 as local_arenaRun_38};
export {__esmLocal39 as local_sync_39};
export {__esmLocal40 as local_stop_40};
export {__esmLocal41 as local_status_41};
export {__esmLocal42 as local__handoff_42};
export {__esmLocal43 as local_probe_43};
export {__esmLocal44 as local_run_44};
/* ---- [1] Khởi tạo + trạng thái S ---- */
export function initialize(){

/* Separate era-node executors. Reuse native CoBao data/validated fragment
 * discovery, never overwrite main taskInfo. Arena uses free native attempts. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV8(),carry=old?._handoff?.();old?.stop?.('reload');

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

  const S={enabled:true,timer:null,fastTimer:null,fastAt:0,fastKey:null,fastRows:[],lease:same?carry.lease:false,savedOld:same?carry.savedOld:{},nextFetch:0,opened:null,

    cobao:same?carry.cobao:{pending:null,confirmed:0,requests:0,reason:'waiting_goal'},

    arena:same?carry.arena:{pending:null,confirmed:0,requests:0,reason:'waiting_goal'}};

  const owned=__captureESMFunction((__esmLocal1=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  const stage=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Co?._Mo?.ins)),"stage"),co=__captureESMFunction((__esmLocal3=(()=>W._Ba?._kAt?._LAt?.inst)),"co");

  const arb=__captureESMFunction((__esmLocal4=(()=>W.KVPV?.core?.scene)),"arb"),ui=__captureESMFunction((__esmLocal5=(()=>W._ft?._Y4n?.ins)),"ui");

  const common=__captureESMFunction((__esmLocal6=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

  function idle(arena=false){if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return false;const d=__getKVPV2()?.quickState?.(),lease=arb()?.status?.();

    // Red-dot-only mode reports running=false, owner='red-dot' (03 quickState).
    return owned()&&common()&&W._Ba?._rJ?._O$?.ins?.isDead!==true&&(d?.running===true||d?.owner==='red-dot')&&['rảnh','ranh'].includes(d.job)&&

      (!lease?.owner||arena&&lease.tag==='reborn-arena')&&!null?.running;

  }
__esmLocal7=idle;


/* ---- [2] Cổ Bảo: coPlan, cobaoStageGoal, observeCo, coProbe, coRun ---- */
  function coPlan(){const eraGoal=__getKVPV9()?.cobaoGoal?.();

    const p=__getKVPV13()?.plan?.(),f=p?.fragments;


    const goal=eraGoal||(p?.reward?{id:'COBAO/reward',target:Infinity,availableOnly:true}:null);if(!goal)return null;

    if(!f)return {goal,step:'waiting_cobao_model'};

    if(Number(f.count)>=goal.target)return {goal,step:'waiting_era_node_ack',f};

    const step=!f.ready?'fetch':p.item?'use':p.reward?'claimStage':f.allPlaced?'activate':f.owned?'put':'missing';

    return {goal,step,f,item:p.item,reward:p.reward};

  }
__esmLocal8=coPlan;


  function cobaoStageGoal(){if(!S.enabled||!owned())return null;const p=coPlan();if(p?.step!=='missing'||p.goal.availableOnly||S.cobao.pending)return null;

    const level=Number(stage()?.curLv),rows=p.f.rows?.filter(__captureESMFunction((__esmLocal10=(r=>!r.owned&&!r.placed)),""))??[];

    const target=rows.map(__captureESMFunction((__esmLocal11=(r=>Number(r.stage))),"")).filter(__captureESMFunction((__esmLocal12=(n=>Number.isSafeInteger(n)&&n>0&&Number(W._ft?._h$?.ins?.getCfgByLv?.(n)?.[0])>0&&level<=n)),"")).sort(__captureESMFunction((__esmLocal13=((a,b)=>a-b)),""))[0];

    return target?{...p.goal,id:p.goal.id+'/fragment-stage/'+target,kind:'STAGE',target,current:level-1}:null;

  }
__esmLocal9=cobaoStageGoal;


  function observeCo(){const p=S.cobao.pending;if(!p)return;

    const fresh=__getKVPV13()?.plan?.(),f=fresh?.fragments,rows=W._Ba?._Ic?._aQ?.ins?.getItemsByBagType?.(0);

    const done=p.step==='fetch'?f?.ready===true:p.step==='activate'?Number(f?.count)>p.count:

      p.step==='put'?!!co()?.epFrgmtsDic?.get?.(p.id):p.step==='claimStage'?Array.isArray(stage()?.awardLvs)&&!stage().awardLvs.map(Number).includes(p.lv):

      p.step==='use'?Array.isArray(rows)&&!rows.some(__captureESMFunction((__esmLocal15=(r=>String(r?.[2])===p.uid&&Number(r?.[1])>=p.amount)),"")):false;

    if(done){S.cobao.pending=null;S.cobao.confirmed++;S.cobao.reason='server_confirmed';}

    else S.cobao.reason=Date.now()-p.at>30000?'waiting_ack_no_retry':'waiting_server';

  }
__esmLocal14=observeCo;


  function coProbe(){observeCo();const p=coPlan();if(!S.enabled||!owned()||S.cobao.pending||!p||!coAllowed()||__getKVPV1()?.beforeTask?.()===true)return {ready:false};

    if(!['fetch','activate','put','use','claimStage'].includes(p.step))return {ready:false};

    return {ready:true,signature:JSON.stringify([p.goal.id,p.step,p.f?.count,p.f?.rows?.map(__captureESMFunction((__esmLocal17=(r=>[r.id,r.owned,r.placed])),"")),p.item?.sig,p.reward?.sig]),step:p.step};

  }
__esmLocal16=coProbe;


  function coRun(before){const q=coProbe(),p=coPlan();if(!q.ready||q.signature!==before.signature)throw Error('CoBao era state changed');

    const pending={step:p.step,at:Date.now(),count:p.f?.count};let send;

    const rpc=W._Ba?._kAt?._IMi?.inst;

    if(p.step==='fetch'&&typeof rpc?.getShQiInfo==='function')send=__captureESMFunction((__esmLocal19=(()=>rpc.getShQiInfo())),"send");

    if(p.step==='activate'&&p.f.allPlaced&&typeof rpc?.actShenQi==='function')send=__captureESMFunction((__esmLocal20=(()=>rpc.actShenQi())),"send");

    if(p.step==='put'&&p.f.owned&&typeof rpc?.epFragment==='function'){pending.id=p.f.owned.id;send=__captureESMFunction((__esmLocal21=(()=>rpc.epFragment([pending.id]))),"send");}

    if(p.step==='use'&&p.item&&typeof W._Ba?._Ic?._oJ?.instance?.c2sUseBagItem==='function'){

      const rows=W._Ba?._Ic?._aQ?.ins?.getItemsByBagType?.(0),row=rows?.find(__captureESMFunction((__esmLocal22=(r=>String(r?.[2])===String(p.item.uid)&&Number(r?.[0])===p.item.id)),""));

      if(row&&W._Ba?._Ic?.BeiBaoTool?.checkItemCanUseOrNotice?.(row,false)===true){pending.uid=String(p.item.uid);pending.amount=Number(row[1]);send=__captureESMFunction((__esmLocal23=(()=>W._Ba._Ic._oJ.instance.c2sUseBagItem(p.item.uid,p.item.id,1))),"send");}

    }

    if(p.step==='claimStage'&&Number(stage()?.awardLvs?.[0])===p.reward?.lv&&Number(stage()?.curLv)>p.reward.lv&&typeof W._Ba?._sst?._Cht?.inst?.getCpAward==='function'){

      pending.lv=p.reward.lv;send=__captureESMFunction((__esmLocal24=(()=>W._Ba._sst._Cht.inst.getCpAward(p.reward.mapId,p.reward.lv))),"send");

    }

    if(!send)throw Error('Native CoBao operation unavailable');if(__getKVPV13()?.config){if(!('cobao' in S.savedOld))S.savedOld.cobao=__getKVPV13().config.enabled;__getKVPV13().config.enabled=false;}

    S.cobao.pending=pending;S.cobao.requests++;send();

  }
__esmLocal18=coRun;


  function coAllowed(){

    if(!owned()||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||W._Ba?._rJ?._O$?.ins?.isDead===true)return false;

    return __getKVPV6()?.canDirectDuringPve?.()===true||idle();

  }
__esmLocal25=coAllowed;


  // One cheap native-state check per requested tick; bag discovery is bounded to 10 Hz.

  // All sends still use the same pending latch as the normal executor.

  function fastCo(){try{

    if(!S.enabled||!owned()||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return;

    const m=co(),st=stage(),now=Date.now();

    const key=JSON.stringify([W._C?._Mn?._Cn?.currentID,st?.curLv,st?.awardLvs,

      m?.shenqi?.length,S.fastRows.map(__captureESMFunction((__esmLocal27=(id=>[id,!!m?.frgmtsDic?.get?.(id),!!m?.epFrgmtsDic?.get?.(id)])),""))]);

    if(key===S.fastKey&&now<S.fastAt)return;

    S.fastKey=key;S.fastAt=now+100;if(!coAllowed())return;

    const q=coProbe(),p=coPlan();S.fastRows=(p?.f?.rows||[]).map(__captureESMFunction((__esmLocal28=(r=>r.id)),""));

    if(q.ready)coRun(q);

  }catch(e){S.cobao.reason='error';S.cobao.error=String(e);}}
__esmLocal26=fastCo;


/* ---- [3] Đấu trường: arenaPlan, arenaYield, observeArena, arenaProbe, arenaRun ---- */
  function arenaPlan(){const questGoal=__getKVPV9()?.arenaGoal?.(),m=W._Ba?._tjt?._ljt?.ins,t=m?.times,rows=m?.objs;

    const attempts=Number(t?.[2]),max=Number(t?.[1]),until=Number(t?.[0]),svr=Number(W._Sa?.svrTime),power=Number(W._Ba?._qo?._Ro?.ins?.fight),rank=Number(rows?.[3]?.[4]);

    const used=Number.isFinite(max)&&Number.isFinite(attempts)?Math.max(0,max-attempts):0;

    const dailyRemaining=Number.isFinite(attempts)?Math.max(0,Math.min(attempts,10-used)):0;

    const goal=questGoal||{id:'ARENA_DAILY_FREE',kind:'ARENA_DAILY',progress:used,target:10};

    const target=(Array.isArray(rows)?rows.slice(0,3):[]).map(__captureESMFunction((__esmLocal30=(r=>({id:Number(r?.[0]),power:Number(r?.[3]),rank:Number(r?.[4])}))),""))

      .filter(__captureESMFunction((__esmLocal31=(r=>Number.isSafeInteger(r.id)&&r.id>0&&r.rank>0&&r.rank>rank&&r.power>0&&power>=r.power*1.08)),"")).sort(__captureESMFunction((__esmLocal32=((a,b)=>a.power-b.power)),""))[0]; // weakest safe opponent; quick needs self rank better than target

    const age=Number(W._Ba?._rJ?._O$?.ins?.creRoleDay??W._Ba?._rJ?._O$?.ins?.nDay),quickSelected=t?.[5]===true||t?.[5]===1,quick=quickSelected&&age>=2&&!!target&&attempts>0&&rank<target.rank;

    const ready=Array.isArray(t)&&Number.isFinite(attempts)&&dailyRemaining>0&&Number.isFinite(until)&&Number.isFinite(svr)&&until<=svr&&!!target&&

      W._Ba?._Do?._Ho?.inst?.getFcIsOpen?.(165)===true;

    return {goal,questGoal,attempts,max,used,dailyRemaining,until,target,quickSelected,quick,age,ready,reason:!Array.isArray(t)?'waiting_native_arena_data':dailyRemaining<=0?'daily_10_attempt_limit_or_no_free_attempts':until>svr?'native_cooldown':!target?'no_safe_opponent':'ready',

      signature:JSON.stringify([goal.id,goal.progress,t?.slice(0,6),used,dailyRemaining,target?.id,target?.rank])};

  }
__esmLocal29=arenaPlan;


  function arenaYield(){return __getKVPV10()?.blocksProgression?.()===true||!!__getKVPV4()?.hold?.()||
    __getKVPV0()?.priority?.()===true||__getKVPV3()?.manual===true;}
__esmLocal33=arenaYield;


  function release(){if(S.lease&&arb()?.status?.()?.tag==='reborn-arena')arb()?.release?.('combat');S.lease=false;}
__esmLocal34=release;


  function observeArena(){const p=S.arena.pending;if(!p)return;const current=Number(W._C?._Mn?._Cn?.currentID);

    if(current===2281||W._Ba?._$a?._yo?.ins?.isInArena===true)p.entered=true;

    const attempts=Number(W._Ba?._tjt?._ljt?.ins?.times?.[2]);

    if(Number.isFinite(attempts)&&attempts<p.attempts&&(p.quick||p.entered&&common())){S.arena.pending=null;S.arena.confirmed++;S.arena.reason='free_attempt_consumed_fight_returned';release();}

    else if(Date.now()-p.at>120000&&common()&&current!==2281&&W._Ba?._$a?._yo?.ins?.isInArena!==true&&![292,293,1708].some(id=>ui()?.isOpened?.(id)===true)){S.arena.pending=null;S.arena.reason='arena_ack_timeout_cleared_retry';release();}
    else {S.arena.reason=Date.now()-p.at>120000?'waiting_arena_ack_no_retry':'waiting_arena_result';if(S.lease&&arb()?.status?.()?.tag==='reborn-arena')arb()?.renew?.('combat');else S.lease=false;}

  }
__esmLocal35=observeArena;


  function arenaProbe(){observeArena();const p=arenaPlan();return {ready:!!(S.enabled&&owned()&&!S.arena.pending&&p?.ready&&idle(true)&&!arenaYield()&&__getKVPV1()?.beforeTask?.()!==true&&

      ![292,293,1708].some(__captureESMFunction((__esmLocal37=(id=>ui()?.isOpened?.(id)===true)),""))&&typeof W._Ba?._tjt?._vjt?.ins?.challengeArena==='function'),signature:p?.signature};}
__esmLocal36=arenaProbe;


  function arenaRun(before){const q=arenaProbe(),p=arenaPlan();if(!q.ready||q.signature!==before.signature)throw Error('Arena era state changed');

    if(arb()?.acquire?.('combat','reborn-arena')!==true)throw Error('Arena scene busy');S.lease=true;

    S.arena.pending={at:Date.now(),attempts:p.attempts,quick:p.quick,entered:false};S.arena.requests++;

    W._Ba._tjt._vjt.ins.challengeArena(p.target.id,p.quick?1:-1);

  }
__esmLocal38=arenaRun;


/* ---- [4] sync / stop / KVPV_REBORN_EXECUTORS ---- */
  function sync(){try{if(!S.enabled)return;if(!owned()){stop();return;}observeCo();observeArena();

    const c=coPlan();

    for(const [key,api,active]of [['cobao',__getKVPV13(),!!c||!!S.cobao.pending],['arena',__getKVPV14(),!!arenaPlan()||!!S.arena.pending]]){

      if(active&&api?.config){if(!(key in S.savedOld))S.savedOld[key]=api.config.enabled;api.config.enabled=false;}

      else if(key in S.savedOld&&api?.config){api.config.enabled=S.savedOld[key];delete S.savedOld[key];}

    }

    if(!S.cobao.pending)S.cobao.reason=c?.step??'waiting_goal';

    const a=arenaPlan();if(!S.arena.pending)S.arena.reason=a?.reason??'waiting_goal';

    if(a?.ready&&!S.arena.pending&&idle(true)&&!arenaYield()&&__getKVPV1()?.beforeTask?.()!==true){

      arenaRun({signature:a.signature});

    }else if(a&&!S.arena.pending&&W._Ba?._Do?._Ho?.inst?.getFcIsOpen?.(165)===true&&idle()&&!arenaYield()&&__getKVPV1()?.beforeTask?.()!==true){

      if(S.opened!==a.goal.id){S.opened=a.goal.id;ui()?.openByActionId?.(165);}

      if(Date.now()>=S.nextFetch&&typeof W._Ba?._tjt?._vjt?.ins?.getArena==='function'){S.nextFetch=Date.now()+30000;
        if(a.reason==='no_safe_opponent'&&typeof W._Ba._tjt._vjt.ins.flushArena==='function'){
          const dayKey=new Date(Date.now()+7*3600000-5*3600000).toISOString().slice(0,10);
          if(S.arenaFlushDay!==dayKey){S.arenaFlushDay=dayKey;S.arenaFlushes=0;}
          if((S.arenaFlushes=(S.arenaFlushes||0)+1)<=10)W._Ba._tjt._vjt.ins.flushArena(); else W._Ba._tjt._vjt.ins.getArena();
        }
        else W._Ba._tjt._vjt.ins.getArena();}

    }

    __getKVPV7()?.sync?.();

  }catch(e){S.arena.reason='error';S.arena.error=String(e);}}
__esmLocal39=sync;


  const defs=[{id:'reborn_cobao_step',name:'Chuyển Sinh: Cổ Bảo',probe:coProbe,run:coRun},{id:'reborn_arena_fight',name:'Chuyển Sinh: Arena miễn phí',probe:arenaProbe,run:arenaRun}];

  function stop(reason='manual'){S.enabled=false;if(S.timer!==null)(__getKVPV11()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;if(S.fastTimer!==null)(__getKVPV11()?.timers?.clearInterval??W.clearInterval)(S.fastTimer);S.fastTimer=null;

    for(const d of defs)__getKVPV12()?.toggle?.(d.id,false);

    if(reason!=='reload'&&owned())for(const [key,api,pending]of [['cobao',__getKVPV13(),S.cobao.pending],['arena',__getKVPV14(),S.arena.pending]]){

      if(!pending&&key in S.savedOld&&api?.config){api.config.enabled=S.savedOld[key];delete S.savedOld[key];}

    }

    if(reason!=='reload'&&!S.arena.pending)release();}
__esmLocal40=stop;


  W.KVPV_REBORN_EXECUTORS=Object.freeze({sync,stop,cobaoStageGoal,_coProbe:coProbe,_coRun:coRun,_arenaProbe:arenaProbe,_arenaRun:arenaRun,

    status:__captureESMFunction((__esmLocal41=(()=>({enabled:S.enabled,actor,cobao:{...S.cobao,pollMs:1000,bagScanMs:1000,plan:coPlan()},arena:{...S.arena,plan:arenaPlan()},allowKNB:false}))),"status"),

    _handoff:__captureESMFunction((__esmLocal42=(()=>({actor,cobao:S.cobao,arena:S.arena,lease:S.lease,savedOld:S.savedOld}))),"_handoff")});

  for(const d of defs){try{__getKVPV12()?.register?.({id:d.id,name:d.name,kind:'work',spend:d.id==='reborn_arena_fight'?'none':'materials',verified:true,enabled:true,background:false,redIds:[],hourlyLimit:60,cooldownMs:2000,

      probe:__captureESMFunction((__esmLocal43=(()=>__getKVPV8()?.[d.id==='reborn_cobao_step'?'_coProbe':'_arenaProbe']()??{ready:false})),"probe"),

      run:__captureESMFunction((__esmLocal44=(p=>__getKVPV8()?.[d.id==='reborn_cobao_step'?'_coRun':'_arenaRun'](p))),"run")});

    }catch(e){if(!/Trung module ID|already exists/i.test(String(e)))throw e;}__getKVPV12()?.toggle?.(d.id,true);}

  S.timer=(__getKVPV11()?.timers?.setInterval??W.setInterval)(sync,1000);S.fastTimer=(__getKVPV11()?.timers?.setInterval??W.setInterval)(fastCo,1000);sync();

})),""))();


}
export {getKVPV_REBORN_EXECUTORS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_REBORN_EXECUTORS(){return globalThis.KVPV_REBORN_EXECUTORS;},
});