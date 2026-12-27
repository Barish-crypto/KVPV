/* ===== KVPV SRC =====
 * Phần tổ đội Chiến Đội Mạnh Nhất.
 * Scene gốc 82, _T3._E2n.enterScene() vào map 8201,1.
 * Nút bấm theo UI trận: selectTagetId, bossId, collecting.
 * Dự đoán, cổ vũ trả phí và worship không tự làm. Đánh người nằm ở đoạn PvP 77 trong 07-skill-system.js.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S + dữ liệu
 *   2. Giữ chỗ (note, release, reserve)
 *   3. Thưởng + chọn hành động (rewards, chooseAction)
 *   4. refresh + tick
 *   5. status / stop / start + KVPV_STRONGEST_TEAM + api
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_DAILY_CLOCK as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_HITRUN1 as __getKVPV4,getKVPV_STRONGEST_TEAM as __getKVPV5,getKVPV_TQ_SCOPE as __getKVPV6,getKVPV_V1 as __getKVPV7} from '../api.mjs';
export function call_KVPV_STRONGEST_TEAM_start(...args){const target=globalThis["KVPV_STRONGEST_TEAM"];const fn=globalThis["KVPV_STRONGEST_TEAM"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_STRONGEST_TEAM.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_STRONGEST_TEAM_stop(...args){const target=globalThis["KVPV_STRONGEST_TEAM"];const fn=globalThis["KVPV_STRONGEST_TEAM"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_STRONGEST_TEAM.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_STRONGEST_TEAM_status(...args){const target=globalThis["KVPV_STRONGEST_TEAM"];const fn=globalThis["KVPV_STRONGEST_TEAM"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_STRONGEST_TEAM.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_STRONGEST_TEAM_sync(...args){const target=globalThis["KVPV_STRONGEST_TEAM"];const fn=globalThis["KVPV_STRONGEST_TEAM"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_STRONGEST_TEAM.sync is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_11_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_native_2};
export {__esmLocal3 as local_user_3};
export {__esmLocal4 as local_owned_4};
export {__esmLocal5 as local_prop_5};
export {__esmLocal6 as local_data_6};
export {__esmLocal7 as local_note_7};
export {__esmLocal8 as local_release_8};
export {__esmLocal9 as local_reserve_9};
export {__esmLocal10 as local_rewards_10};
export {__esmLocal11 as local_chooseAction_11};
export {__esmLocal12 as local_anonymous_101_29_12};
export {__esmLocal13 as local_anonymous_113_61_13};
export {__esmLocal14 as local_anonymous_129_29_14};
export {__esmLocal15 as local_refresh_15};
export {__esmLocal16 as local_tick_16};
export {__esmLocal17 as local_status_17};
export {__esmLocal18 as local_stop_18};
export {__esmLocal19 as local_start_19};
/* ---- [1] Khởi tạo + trạng thái S + dữ liệu ---- */
export function initialize(){





/* Strongest Team: native scene82, _T3._E2n.enterScene() -> map8201,1.
 * Buttons mirrored from native battle UI: selectTagetId / bossId / collecting.
 * Predictions, paid support and worship are deliberately not automated.
 */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window;__getKVPV5()?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const S={enabled:true,timer:null,phase:'WAITING',reason:'starting',day:'',attempts:0,entries:0,

    lastEntry:-Infinity,lastRefresh:-Infinity,lastAction:-Infinity,closedAt:null,session:false,lease:false,stageAuto:null,

    requested:new Set(),pending:new Set(),rewardConfirmed:0,lastError:'',history:[],exitSentAt:0,exitTries:0,exitGaveUp:false,deadSince:0};

  const EXIT_RETRY_MS=15000,EXIT_MAX_TRIES=6;

  const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._T3?._G_t?.instance)),"model");

  const native=__captureESMFunction((__esmLocal2=(()=>W._Ba?._T3?._E2n?.ins)),"native");

  const user=__captureESMFunction((__esmLocal3=(()=>W._Ba?._rJ?._O$?.ins)),"user");

  const owned=__captureESMFunction((__esmLocal4=(()=>actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  const prop=__captureESMFunction((__esmLocal5=((o,k)=>o?.property?.get?.(k))),"prop");

  function data(){const api=W._Ba?._T3,m=model(),id=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);

    const type=Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7]??W._Ba?._$a?.SceneUtil?.curScene);

    const team=W._Ba?._a1?._h1?.inst?.getMyFightTeamId?.();

    const server=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(82);

    const time=Number(W._Sa?.svrTime),next=Number(m?.reEnterTime);

    return {map:id,type,inside:type===82,open:Number(server?.[2])===2,teamId:team??null,

      eligible:!!team&&api?._d2n?.ins?.isAlive?.(team)===true&&api?._b2n?.ins?.isHaveWiner===false,

      cooldownReady:Number.isFinite(time)&&Number.isFinite(next)&&next<=time,
      reEnterEtaMs:Number.isFinite(time)&&Number.isFinite(next)&&next>time?Math.round((next-time)*1000):0,

      matchStage:api?._d2n?.ins?.curMatchStage??null,matchStageName:api?.MatchStage?.[api?._d2n?.ins?.curMatchStage]??null,score:Number(m?.score)||0,

      kills:Number(m?.killNum)||0,helpKills:Number(m?.helpKillNum)||0,myDamage:Number(m?.myDamage)||0};}
__esmLocal6=data;


  

/* ---- [2] Giữ chỗ (note, release, reserve) ---- */
  function note(kind){S.history.push({at:Date.now(),kind});if(S.history.length>50)S.history.shift();}
__esmLocal7=note;


  function release(){if(S.lease)W.KVPV?.core?.scene?.release?.('combat','chien-doi-manh-nhat');S.lease=false;S.session=false;S.closedAt=null;S.exitSentAt=0;S.exitTries=0;S.exitGaveUp=false;

    const stage=W._Ba?._Co?._Mo?.ins;if(owned()&&S.stageAuto===true&&stage?.auto===false&&!__getKVPV3()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('16-strongest-team',stage,true);S.stageAuto=null;}
__esmLocal8=release;


  function reserve(){const arbiter=W.KVPV?.core?.scene,stage=W._Ba?._Co?._Mo?.ins;

    if((__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.(false))?.running||typeof arbiter?.acquire!=='function')return false;

    if(S.stageAuto===null)S.stageAuto=stage?.auto===true;if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'16-strongest-team',false,{priority:80,ttlMs:180000});

    if(arbiter.acquire('combat','chien-doi-manh-nhat')!==true){release();return false;}S.lease=true;return true;}
__esmLocal9=reserve;


  

/* ---- [3] Thưởng + chọn hành động (rewards, chooseAction) ---- */
  function rewards(){const m=model();

    for(const id of [...S.pending])if(Number(m?.getStateById?.(id))===2){S.pending.delete(id);S.rewardConfirmed++;note('REWARD-CONFIRMED-'+id);}

    if(typeof native()?.GainStrongestTeamReward!=='function')return;

    for(const kind of [1,2,3,4,6,7])for(const row of W._ft?._Cdh?.ins?.getCfgsByType?.(kind)||[]){

      const id=Number(row?.[0]);if(!Number.isSafeInteger(id)||id<=0||Number(m?.getStateById?.(id))!==1||S.requested.has(id))continue;

      S.requested.add(id);S.pending.add(id);native().GainStrongestTeamReward(id);note('REWARD-REQUEST-'+id);return;

    }

  }
__esmLocal10=rewards;


  

  function chooseAction(){const m=model(),p=user(),world=W._C?._Ba?.instance;

    if(!m||typeof p?.selectTar!=='function')return;

    // Keep native gathering progress instead of cancelling it every poll.

    if(m.collecting&&m.collectEntiyVo){S.reason='native_collecting';return;}

    const enemies=m.getNearPlayerRank?.()||[];

    const enemy=enemies.find(__captureESMFunction((__esmLocal12=(vo=>vo&&String(vo.objId)!==actor&&m.isMyTeam?.(vo.color)===false&&

      world?.getRole?.(vo.objId)?.isValid!==false&&world?.getRole?.(vo.objId))),""));

    if(enemy){

      if(String(m.selectTagetId)!==String(enemy.objId)){m.resetState?.();m.collectEntiyVo=null;m.selectTagetId=enemy.objId;p.selectTar(2,enemy.objId);note('TARGET-ENEMY');}

      S.reason='native_enemy_target';return;

    }

    const nodes=m.getCollectInfo?.()||[],bossNode=nodes.find(__captureESMFunction((__esmLocal13=(x=>x&&!x.areaId)),""));

    // Native findNearMonster(x,y,...) returns the monster nearest the GIVEN
    // point. Passing (0,0) picked the boss nearest the map origin, not the
    // character, when several same-occ bosses were alive.
    const mePos=prop(world?.getRole?.(Number(actor)),'position');
    const boss=bossNode&&world?.findNearMonster?.(Number(mePos?.x)||0,Number(mePos?.y)||0,Number.MAX_VALUE,bossNode.npcId);

    if(boss&&boss.isValid!==false){const hp=prop(boss,'hp'),id=prop(boss,'id')??boss.id;

      if(id!=null&&(!Array.isArray(hp)||Number(hp[0])>0)){

        if(String(m.bossId)!==String(id)){m.resetState?.();m.collectEntiyVo=null;m.bossId=id;p.selectTar(1,id);note('TARGET-BOSS');}

        S.reason='native_boss_target';return;

      }

    }

    const ownNode=nodes.find(__captureESMFunction((__esmLocal14=(x=>x?.areaId&&m.isMyTeam?.(x.color)===true)),""));

    if(ownNode){m.selectTagetId=-1;m.bossId=-1;m.collecting=true;m.collectEntiyVo=ownNode;S.reason='native_collect_own_area';note('COLLECT-OWN');return;}

    m.resetState?.();m.collectEntiyVo=null;m.findTarget=true;p.selectTar(2,-1);S.reason='native_find_enemy';note('FIND-ENEMY');

  }
__esmLocal11=chooseAction;


/* ---- [4] refresh + tick ---- */
  function refresh(){if(Date.now()-S.lastRefresh<30000)return;S.lastRefresh=Date.now();

    native()?.GetStrongestTeamEnterTime?.();native()?.GetStrongestTeamReward?.(0);}
__esmLocal15=refresh;


  

  function tick(){if(__getKVPV2()?.manual===true)return;try{

    if(!S.enabled||!owned()){stop();return;}

    const d=data(),time=Date.now(),day=__getKVPV1()?.key?.()??new Date(Date.now()+2*3600000).toISOString().slice(0,10);

    if(day!==S.day){S.day=day;S.attempts=0;S.requested=new Set(S.pending);}

    if(d.inside){

      if(!S.session){if(!reserve()){S.reason='scene_reserved';return;}S.session=true;S.entries++;S.lastAction=-Infinity;native()?.StrongestTeamScoreRank?.();note('ENTRY-CONFIRMED');}

      if(!S.exitGaveUp)W.KVPV?.core?.scene?.renew?.('combat');refresh();rewards();

      if(S.phase==='EXITING'){

        // Same dead-end as 14-eight-floor: the EXITING branch returned before
        // anything re-sent the exit, while renew('combat') above kept the lease,
        // so a refused rqEtScene(0) blocked every other module behind
        // 'waiting_exit_confirmation'. Retry on a timer, then stop renewing.
        if(!S.exitGaveUp){

          if(!S.exitSentAt)S.exitSentAt=time;

          else if(time-S.exitSentAt>=EXIT_RETRY_MS){

            if((S.exitTries=(Number(S.exitTries)||0)+1)>EXIT_MAX_TRIES)S.exitGaveUp=true;

            else{S.exitSentAt=time;if(typeof W._Ba?._sst?._Cht?.inst?.rqEtScene==='function')W._Ba._sst._Cht.inst.rqEtScene(0);note('EXIT-RETRY');}

          }

        }

        S.reason=S.exitGaveUp?'exit_ack_timeout':'waiting_exit_confirmation';return;

      }

      S.phase='ACTIVE';

      if(!d.open){

        if(S.closedAt===null)S.closedAt=time;S.reason='server_closed_waiting_rewards';

        const grace=S.pending.size?150000:90000;

        if(time-S.closedAt>=grace&&typeof W._Ba?._sst?._Cht?.inst?.rqEtScene==='function'){

          S.phase='EXITING';S.exitSentAt=time;S.exitTries=1;W._Ba._sst._Cht.inst.rqEtScene(0);note('EXIT-REQUEST');

        }return;

      }else S.closedAt=null;

      if(user()?.isDead===true){
        // Native revive normally fires by itself; an unbounded wait keeps
        // renewing the combat lease and blocks daily/quest behind a corpse.
        // After the bounded window, exit through the existing bounded
        // EXITING retry path and hand the scene back.
        if(!S.deadSince)S.deadSince=time;
        if(time-S.deadSince>=45000){S.deadSince=0;S.phase='EXITING';S.exitSentAt=time;S.exitTries=1;
          if(typeof W._Ba?._sst?._Cht?.inst?.rqEtScene==='function')W._Ba._sst._Cht.inst.rqEtScene(0);
          note('REVIVE-TIMEOUT-EXIT');S.reason='revive_timeout_exit';return;}
        S.reason='waiting_revive';return;
      }
      S.deadSince=0;

      if(time-S.lastAction>=4000){S.lastAction=time;chooseAction();}return;

    }

    if(S.session){release();S.phase='WAITING';note('LEFT-EVENT');}

    if(S.phase==='ENTERING'){

      if(time-S.lastEntry<25000){S.reason='waiting_scene_82';return;}

      release();S.phase='WAITING';S.reason='entry_not_confirmed';note('ENTRY-TIMEOUT');

    }

    const job=__getKVPV0()?.quickState?.()?.job;

    if((job&&job!=='rảnh'&&job!=='ranh')||__getKVPV6()?.inside?.()===true){S.reason='other_job_active';return;}

    if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true){S.reason='outside_common_scene';return;}

    rewards();

    if(!d.open){S.reason='waiting_server_scene_82_open';return;}

    refresh();

    if(!d.eligible||!d.cooldownReady||user()?.isDead===true){S.reason='team_not_eligible_or_cooldown';return;}

    if(time-S.lastEntry<30000||S.attempts>=15){S.reason='entry_retry_limit';return;}

    if(typeof native()?.enterScene!=='function'||!reserve()){S.reason='entry_api_or_scene_unavailable';return;}

    S.lastEntry=time;S.attempts++;S.phase='ENTERING';S.reason='waiting_scene_82';note('ENTRY-REQUEST');native().enterScene();

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';}}
__esmLocal16=tick;


  

/* ---- [5] status / stop / start + KVPV_STRONGEST_TEAM + api ---- */
  function status(){return {...data(),enabled:S.enabled,phase:S.phase,reason:S.reason,entryAttempts:S.attempts,

    confirmedEntries:S.entries,diagnosis:S.phase==='ACTIVE'?'đang đánh boss đội mạnh nhất':
      S.phase==='ENTERING'?'đang vào map boss đội mạnh nhất':
      S.phase==='EXITING'?'đang thoát map boss đội mạnh nhất nhường việc khác':
      S.phase==='OFF'?'boss đội mạnh nhất đang tắt':'đang chờ giờ/quota boss đội mạnh nhất',rewardPending:S.pending.size,rewardConfirmed:S.rewardConfirmed,exitTries:S.exitTries,exitGaveUp:S.exitGaveUp,lastError:S.lastError,history:S.history.slice()};}
__esmLocal17=status;


  

  function stop(){S.enabled=false;if(S.timer!=null){(__getKVPV7()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}

    release();S.phase='OFF';S.reason='stopped';return {enabled:false};}
__esmLocal18=stop;


  

  function start(){S.enabled=true;if(S.timer==null){const schedule=__getKVPV7()?.timers?.setInterval??W.setInterval;if(typeof schedule==='function')S.timer=schedule(tick,1000);}tick();return status();}
__esmLocal19=start;


  W.KVPV_STRONGEST_TEAM=Object.freeze({start,stop,status,sync:tick});start();

})),""))();


}
export {getKVPV_STRONGEST_TEAM} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_STRONGEST_TEAM(){return globalThis.KVPV_STRONGEST_TEAM;},
});