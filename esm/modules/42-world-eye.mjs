/* ===== KVPV SRC =====
 * Quan sát map và túi, KVPV_WORLD_EYE.
 * Khi map hoặc nhiệm vụ đổi, đánh thức executor đang có. Không phải người gửi skill thứ hai, không moveTo, không RPC mới.
 * Đếm scan và change theo nhóm. Sai actor thì dừng.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S + listener
 *   2. Dò bảng cảnh (discover, read, sceneNow, mapLabel)
 *   3. Hook + điều phối việc map (hookBlocked, stopRoute, releaseOwned, dispatchMapTasks)
 *   4. tick / stop
 *   5. KVPV_WORLD_EYE / KVPV_MAP_HOOK + api
 */
import {getKVPV_UPGRADES as __getKVPV0,getKVPV_V1 as __getKVPV1,getKVPV_WORLD_EYE as __getKVPV2} from '../api.mjs';
export function call_KVPV_WORLD_EYE_sync(...args){const target=globalThis["KVPV_WORLD_EYE"];const fn=globalThis["KVPV_WORLD_EYE"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_WORLD_EYE.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_WORLD_EYE_stop(...args){const target=globalThis["KVPV_WORLD_EYE"];const fn=globalThis["KVPV_WORLD_EYE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_WORLD_EYE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_WORLD_EYE_status(...args){const target=globalThis["KVPV_WORLD_EYE"];const fn=globalThis["KVPV_WORLD_EYE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_WORLD_EYE.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_call_2};
export {__esmLocal3 as local_note_3};
export {__esmLocal4 as local_discover_4};
export {__esmLocal5 as local_anonymous_44_47_5};
export {__esmLocal6 as local_read_6};
export {__esmLocal7 as local_anonymous_78_234_7};
export {__esmLocal8 as local_tick_8};
export {__esmLocal9 as local_changed_9};
export {__esmLocal10 as local_stop_10};
export {__esmLocal11 as local_status_11};
export {__esmLocal12 as local_anonymous_122_84_12};
/* ---- [1] Khởi tạo + trạng thái S + listener ---- */
export function initialize(){

/* Continuous observer, not a second sender. On a settled map, wake the existing in-map task once. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window;__getKVPV2()?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const S={enabled:true,timer:null,map:null,task:null,taskParts:null,taskDirty:false,inventoryDirty:false,lastInventory:-Infinity,lastRead:-Infinity,scans:0,changes:0,groups:{},actions:[],errors:{},history:[],
    hookKey:null,hookRetry:false,hookOwned:new Map(),hookDone:new Map(),hookLast:[],hookAt:0,hookScene:null,hookLabel:'waiting'};

  const listener={},notify=W._Sa?.notify??(typeof _Sa!=='undefined'?_Sa.notify:null),NOTIFY_IDS=[5074,5079],
    INVENTORY_SYNC=['KVPV_APPEARANCE_AUTO','KVPV_SKILL_REWARDS','KVPV_FABAO_FAST','KVPV_SOUL_STONE_FAST','KVPV_PARALLEL_ACTIONS'];

  const owned=__captureESMFunction((__esmLocal1=(()=>{if(!actor)return actor;const id=W._Ba?._rJ?._O$?.ins?.actorId;
    return (id===actor||String(id??'')===actor)&&!W.__KVPV_UNIVERSAL_HALTED;})),"owned");

  const groups={boss:['KVPV_BASIC10','KVPV_HITRUN_AUTO'],dungeons:['KVPV_DAILY_TRIAL','KVPV_RUNE_BOSS','KVPV_SUMMON_BOSS','KVPV_BEAST_ISLAND'],

    bagSmeltCraft:['KVPV_BG_RESOURCES','KVPV_QUICK_USE','KVPV_CRAFT_LOW'],skillsCharacterPets:['KVPV_APPEARANCE_AUTO','KVPV_SKILL_REWARDS'],

    equipment:['KVPV_FABAO_FAST','KVPV_SOUL_STONE_FAST'],quests:['KVPV_QUEST_PRIORITY','KVPV_REBORN_GOALS','KVPV_SEASON_REWARDS']},groupEntries=Object.entries(groups);

  function call(name,method){try{const api=W[name],fn=api?.[method];if(typeof fn==='function')return fn.call(api,false);}catch(e){S.errors[name]=String(e).slice(0,200);}return null;}
__esmLocal2=call;


  function note(kind,value){S.changes++;S.history.push({at:Date.now(),kind,value});if(S.history.length>30)S.history.shift();}
__esmLocal3=note;


  const KEY_RE=/btn|button|box|panel|item|list|view|tab/i;

/* ---- [2] Dò bảng cảnh (discover, read, sceneNow, mapLabel) ---- */
  function discover(){const ui=W._ft?._Y4n?.ins,out=[];

    const ids=Object.keys(ui?.openTable??ui?._H$t??{});

    for(let idIndex=0;idIndex<ids.length&&idIndex<80;idIndex++){try{const id=Number(ids[idIndex]);if(!Number.isSafeInteger(id)||ui?.isOpened?.(id)!==true)continue;

      const p=ui.getPanelById?.(id)||ui.getDialogById?.(id);if(!p?.parent||p.visible===false)continue;

      // Head index instead of shift(): same FIFO order, no O(n) reindex per node.
      const queue=[{node:p,path:'',depth:0}],seen=new Set();let visited=0,head=0,className=null;

      while(head<queue.length&&visited++<160){const {node:b,path:key,depth}=queue[head++];

        if(!b||typeof b!=='object'||seen.has(b)||b.visible===false||b.destroyed===true)continue;seen.add(b);

        if(depth<4){

          const keys=[];for(const k of Object.keys(b)){if(KEY_RE.test(k)){keys.push(k);if(keys.length>=40)break;}}

          for(const k of keys){

            const child=b[k];if(child&&typeof child==='object'&&!Array.isArray(child))queue.push({node:child,path:key?key+'.'+k:k,depth:depth+1});

          }

          const children=b._children??b._childs;

          if(Array.isArray(children))for(let i=0;i<children.length&&i<40;i++)queue.push({node:children[i],path:key+'.children['+i+']',depth:depth+1});

        }

        if(!key)continue;

        const label=String(b.label??'').slice(0,100);

        if(!label||b.visible===false||b.destroyed===true)continue;

        const n=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();

        const kind=/huy|cau cuu/.test(n)?'manual_control':/mua|nap|knb|nguyen bao/.test(n)?'paid_or_currency':/nhan/.test(n)?'claim':/dung luyen/.test(n)?'smelt':/dung/.test(n)?'use':/tang cap|tang nhanh|tang bac|kich hoat/.test(n)?'upgrade':/den|khieu chien/.test(n)?'navigate':'unknown';

        const ready=b.disabled!==true&&b.gray!==true&&b.mouseEnabled!==false;

        if(className===null)className=String(p.constructor?.name??'').slice(0,80);

        out.push({panel:id,className,key,label,kind,ready,

          decision:kind==='manual_control'?'manual_only':kind==='paid_or_currency'?'blocked_currency':!ready?'waiting_native_condition':'needs_verified_handler'});

        if(out.length>=80)return out;

      }

    }catch(e){S.errors.ui=String(e).slice(0,160);}}return out;

  }
__esmLocal4=discover;


  function read(){const cfg=__getKVPV0()?.config;S.groups.homeForge={available:!!cfg,managedBy:'KVPV_UPGRADES',claims:cfg?.tienPhu,upgrades:cfg?.phongThuy};

    for(const [group,names]of groupEntries){const rows=[];

      for(const name of names){const r=call(name,'status');

        rows.push({name,available:!!W[name],reason:String(r?.reason??r?.phase??'').slice(0,160),enabled:r?.enabled,

          pending:!!r?.pending,requests:r?.requests,confirmed:r?.confirmed,error:String(r?.lastError??r?.error??'').slice(0,160)});}

      S.groups[group]=rows;}}
__esmLocal6=read;


  function sceneNow(){
    const sceneRoot=W._Ba?._$a,into=sceneRoot?._yo?.ins?.intoSce,sceneUtil=sceneRoot?.SceneUtil;
    const live=Number(W._C?._Mn?._Cn?.currentID),entry=Number(into?.[0]);
    const map=Number.isFinite(live)&&live>0?live:entry;
    const cfgType=Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7]),cur=Number(sceneUtil?.curScene);
    const scene=Number.isFinite(cfgType)?cfgType:cur,common=sceneUtil?.isCommonScene===true;
    const floor=Number(into?.[3]);
    const agreed=!Number.isFinite(cfgType)||!Number.isFinite(cur)||cfgType===cur;
    const stable=Number.isSafeInteger(map)&&map>0&&map===entry&&agreed;
    return {map:Number.isFinite(map)?map:null,entry:Number.isFinite(entry)?entry:null,
      scene:Number.isFinite(scene)?scene:null,common,floor:Number.isFinite(floor)?floor:null,stable};
  }

  function mapLabel(s){
    if(!s?.stable)return 'unsettled';
    if(s.common)return 'common';
    if(s.map===2161&&s.scene===14)return 'tranh_ba_dinh_cao';
    if(s.map===2162&&s.scene===42)return 'vinh_du';
    if(s.map===2164&&s.scene===44)return 'lanh_dia';
    if(s.map===7101&&s.scene===71)return 'thien_the_8_tang';
    if(s.map===3101||s.map===3102)return 'sa_thanh';
    if(s.map===2992&&s.scene===35)return 'crystal';
    if(s.map===3301)return 'guild_boss';
    if(s.scene===52)return 'tru_tien';
    if(s.scene===74)return 'expedition';
    if(s.scene===84||s.map===8501)return 'kiem_khieu';
    if(s.scene===17)return 'hong_hoang';
    if(s.scene===48||s.scene===49)return 'beast_island';
    if(s.scene===55)return 'ma_than';
    if(s.scene===82)return 'strongest_team';
    const far=W.KVPV_FAR_SCOPE?.status?.();
    return far?.inside&&far.kind?String(far.kind).toLowerCase():'map_'+(s.map??'');
  }

  // Identity checks match the existing module gates. sync/start stays inside that module.
  const mapRoutes=[
    {id:'mode',api:'KVPV_MODE',method:'syncMap',match(){return true;}},
    {id:'dinh-cao-combo',api:'KVPV_DINH_CAO_BASIC_COMBO',method:'start',own:true,
      match:s=>s.stable&&!s.common&&((s.map===2161&&s.scene===14)||(s.map===2162&&s.scene===42)||(s.map===2164&&s.scene===44)||(s.map===7101&&s.scene===71)||s.map===3101||s.map===3102)},
    {id:'peak-chest',api:'KVPV_PEAK_CHEST',method:'sync',match:s=>s.stable&&s.scene===14&&s.floor===9},
    {id:'honor-target',api:'KVPV_HONOR_TARGET',method:'sync',match:s=>s.stable&&!s.common&&s.scene===42},
    {id:'eight-floor',api:'KVPV_EIGHT_FLOOR',method:'sync',match:s=>s.stable&&!s.common&&s.map===7101&&s.scene===71},
    {id:'guild-boss',api:'KVPV_GUILD_BOSS',method:'sync',match:s=>s.stable&&s.map===3301},
    {id:'beast-island',api:'KVPV_BEAST_ISLAND',method:'sync',match:s=>s.stable&&!s.common&&(s.scene===48||s.scene===49)},
    {id:'rune-boss',api:'KVPV_RUNE_BOSS',method:'sync',match:s=>s.stable&&!s.common&&s.map===2201},
    {id:'kiem-khieu',api:'KVPV_KIEM_KHIEU',method:'sync',match:s=>s.stable&&(s.map===8501||s.scene===84)},
    {id:'basic-outside',api:'KVPV_BASIC10',method:'sync',match:s=>s.stable&&s.common}
  ];

  const routeById=new Map(mapRoutes.map(route=>[route.id,route]));

/* ---- [3] Hook + điều phối việc map (hookBlocked, stopRoute, releaseOwned, dispatchMapTasks) ---- */
  function hookBlocked(){return W._Ba?._rJ?._O$?.ins?.isDead===true?'dead':'';}

  function stopRoute(route,id,reason){
    try{W[route?.api]?.stop?.(reason);return true;}
    catch(e){S.errors[route?.api||id]=String(e).slice(0,160);return false;}
  }

  function releaseOwned(reason){
    for(const id of [...S.hookOwned.keys()]){stopRoute(routeById.get(id),id,reason);S.hookOwned.delete(id);}
  }

  function dispatchMapTasks(){
    const snap=sceneNow(),prev=S.hookScene;
    // Unchanged settled scene: field compare instead of building the join key
    // every 100ms tick; the key string is only needed once work actually runs.
    if(prev&&!S.hookRetry&&snap.map===prev.map&&snap.entry===prev.entry&&snap.scene===prev.scene&&
      snap.common===prev.common&&snap.floor===prev.floor&&snap.stable===prev.stable)return snap;
    const key=[snap.map,snap.entry,snap.scene,snap.common,snap.floor,snap.stable].join('/');
    const block=hookBlocked();let retry=false;const ran=[],acted=[];
    for(const route of mapRoutes){
      const on=route.match(snap)===true;
      if(route.own){
        if(!on){if(S.hookOwned.has(route.id)){if(stopRoute(route,route.id,'left_map'))acted.push(route.id+':stop');S.hookOwned.delete(route.id);}
          continue;}
        if(block){retry=true;ran.push(route.id+':'+block);continue;}
        if(S.hookOwned.get(route.id)===key)continue;
        const api=W[route.api],start=api?.start;
        if(typeof start!=='function'){retry=true;ran.push(route.id+':waiting_module');continue;}
        try{const st=start.call(api);
          if(st?.reason==='waiting_actor'){retry=true;ran.push(route.id+':waiting_actor');}
          else{S.hookOwned.set(route.id,key);acted.push(route.id+':start');}
        }catch(e){retry=true;S.errors[route.api]=String(e).slice(0,160);}
        continue;
      }
      if(!on||S.hookDone.get(route.id)===key)continue;
      if(block&&route.id!=='mode'){retry=true;ran.push(route.id+':'+block);continue;}
      const api=W[route.api],fn=api?.[route.method];
      if(typeof fn!=='function'){retry=true;ran.push(route.id+':waiting_module');continue;}
      try{fn.call(api);S.hookDone.set(route.id,key);acted.push(route.id+':'+route.method);}
      catch(e){retry=true;S.errors[route.api]=String(e).slice(0,160);}
    }
    S.hookScene=snap;S.hookLabel=mapLabel(snap);S.hookKey=key;S.hookRetry=retry;S.hookLast=acted.length?acted:ran;S.hookAt=Date.now();
    if(acted.length)note('map_task',S.hookLabel+':'+acted.join(','));
    return snap;
  }

  function hookStatus(){const snap=S.hookScene||sceneNow();return {label:S.hookLabel,scene:snap,last:S.hookLast.slice(),at:S.hookAt||null,
    owned:[...S.hookOwned.keys()],retry:S.hookRetry,allowKNB:false,
    note:'Recognizes the settled native map, then calls the existing task for that map. It does not enter maps or add a combat sender.'};}

/* ---- [4] tick / stop ---- */
  function tick(){if(!S.enabled)return;if(!owned()){stop();return;}S.scans++;

    const now=Date.now(),map=String(W._C?._Mn?._Cn?.currentID??''),q=W._Ba?._zIt?._FIt?.ins?.taskInfo;

    // taskInfo is [id,state,progress]: compare the primitive parts and only
    // re-stringify on a real change. Object/function parts are never cached,
    // so in-place mutation still goes through JSON exactly as before.
    let task;
    if(Array.isArray(q)){
      const len=q.length<3?q.length:3,a=q[0],b=q[1],c=q[2],p=S.taskParts;
      if(p&&p[0]===len&&p[1]===a&&p[2]===b&&p[3]===c)task=S.task;
      else{task=JSON.stringify(q.slice(0,3));
        const prim=v=>v===null||(typeof v!=='object'&&typeof v!=='function');
        S.taskParts=prim(a)&&prim(b)&&prim(c)?[len,a,b,c]:null;}
    }else{task='null';S.taskParts=null;}

    if(map!==S.map){S.map=map;note('map',map);}
    dispatchMapTasks();

    const changed=task!==S.task;if(changed){S.task=task;S.taskDirty=true;note('task',task);}

    const userBusy=now<Number(W.__KVPV_USER_UI_UNTIL||0);

    if(!userBusy&&S.taskDirty){S.taskDirty=false;call('KVPV_QUEST_PRIORITY','sync');call('KVPV_REBORN_GOALS','sync');}

    if(!userBusy&&S.inventoryDirty&&now-S.lastInventory>=500){S.inventoryDirty=false;S.lastInventory=now;note('inventory','changed');

      for(const name of INVENTORY_SYNC)call(name,'sync');

    }

    if(now-S.lastRead>=2000){S.lastRead=now;read();S.actions=discover();}

  }
__esmLocal8=tick;


  listener.changed=__captureESMFunction((__esmLocal9=(()=>{S.inventoryDirty=true;})),"changed");

  if(typeof notify?.on==='function')for(const id of NOTIFY_IDS)notify.on(id,listener,listener.changed);

  function stop(){S.enabled=false;releaseOwned('world_eye_stop');if(S.timer!==null)(__getKVPV1()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;

    if(typeof notify?.off==='function')for(const id of NOTIFY_IDS)notify.off(id,listener,listener.changed);

  }
__esmLocal10=stop;


/* ---- [5] KVPV_WORLD_EYE / KVPV_MAP_HOOK + api ---- */
  W.KVPV_WORLD_EYE=Object.freeze({sync:tick,stop,status:__captureESMFunction((__esmLocal11=(()=>({enabled:S.enabled,mapPollMs:100,modelPollMs:2000,inventoryDebounceMs:500,

    map:S.map,scans:S.scans,changes:S.changes,groups:S.groups,actions:S.actions.map(a=>({...a})),errors:{...S.errors},history:S.history.slice(),mapHook:hookStatus()}))),"status")});
  W.KVPV_MAP_HOOK=Object.freeze({sync:dispatchMapTasks,status:hookStatus,stop:__captureESMFunction((()=>releaseOwned('map_hook_stop')),"stop")});

  S.timer=(__getKVPV1()?.timers?.setInterval??W.setInterval)(tick,100);tick();

})),""))();


}
export {getKVPV_WORLD_EYE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_WORLD_EYE(){return globalThis.KVPV_WORLD_EYE;},
});