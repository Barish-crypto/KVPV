/* ===== KVPV SRC =====
 * Tầm bảo trang bị các loại thường. KVPV_EQUIPMENT_TREASURE.
 * Dùng chung khóa gửi và ACK với loại 4. Không tạo worker RPC thứ hai. Không đụng loại tiền sự kiện từ 9 trở đi.
 * Pool quà lấy từ getItemShow gốc, không đoán theo kiểu id.
 * Lượt đầu miễn phí mỗi ngày là chấm đỏ 260-267 và 680 trong 01-red-dot-module.js.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo
 *   2. Phân loại + nhiệm vụ (classify, task, xianweiGoal, resolveGoal)
 *   3. Mục tiêu + vật phẩm (objective, allowed, itemKnown)
 *   4. Kế hoạch nguyên liệu (materialPlanFor, materialPlan, materialDungeon)
 *   5. sync / stop + KVPV_EQUIPMENT_TREASURE
 */
import {getKVPV_DAILY_TRIAL as __getKVPV0,getKVPV_EQUIPMENT_TREASURE as __getKVPV1,getKVPV_FABAO_TREASURE as __getKVPV2,getKVPV_QUEST_PRIORITY as __getKVPV3,getKVPV_REBORN_GOALS as __getKVPV4,getKVPV_V1 as __getKVPV5} from '../api.mjs';
export function call_KVPV_EQUIPMENT_TREASURE_sync(...args){const target=globalThis["KVPV_EQUIPMENT_TREASURE"];const fn=globalThis["KVPV_EQUIPMENT_TREASURE"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_EQUIPMENT_TREASURE.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EQUIPMENT_TREASURE_stop(...args){const target=globalThis["KVPV_EQUIPMENT_TREASURE"];const fn=globalThis["KVPV_EQUIPMENT_TREASURE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EQUIPMENT_TREASURE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EQUIPMENT_TREASURE_materialDungeon(...args){const target=globalThis["KVPV_EQUIPMENT_TREASURE"];const fn=globalThis["KVPV_EQUIPMENT_TREASURE"]?.["materialDungeon"];if(typeof fn!=='function')throw Error("KVPV_EQUIPMENT_TREASURE.materialDungeon is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EQUIPMENT_TREASURE_status(...args){const target=globalThis["KVPV_EQUIPMENT_TREASURE"];const fn=globalThis["KVPV_EQUIPMENT_TREASURE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EQUIPMENT_TREASURE.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_norm_1};
export {__esmLocal2 as local_owned_2};
export {__esmLocal3 as local_classify_3};
export {__esmLocal4 as local_task_4};
export {__esmLocal5 as local_objective_5};
export {__esmLocal6 as local_allowed_6};
export {__esmLocal7 as local_itemKnown_7};
export {__esmLocal8 as local_materialPlan_8};
export {__esmLocal9 as local_anonymous_78_90_9};
export {__esmLocal10 as local_anonymous_90_28_10};
export {__esmLocal11 as local_materialDungeon_11};
export {__esmLocal12 as local_sync_12};
export {__esmLocal13 as local_allowed_13};
export {__esmLocal14 as local_itemKnown_14};
export {__esmLocal15 as local_stop_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local_anonymous_116_89_17};
/* ---- [1] Khởi tạo ---- */
export function initialize(){

/* Native regular treasure categories only. Shares the type4 sender/ACK lock;
 * no duplicate RPC worker, no glory/event currency categories (9+).
 * Reward membership comes from native getItemShow pools, not guessed ID types. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window;__getKVPV1()?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),S={enabled:true,timer:null,lastError:''},rewardCache=new Map(),classifyCache=new Map();

  // Native _Rti routes: type0 ->93, type1 ->115, type2 ->116, type3 ->393.
  const categories=[{type:1,panel:115,name:'Đỉnh Cao'},{type:2,panel:116,name:'Chí Tôn'}];
  const CATEGORY_TYPES=new Set(categories.map(d=>d.type));

  // Material-dungeon allow/forbid tables, hoisted: materialPlan used to
  // rebuild all three arrays and linear-scan them for every source way.
  const ALLOWED_MAPS=[2051,2061,2721,2071,2081,2301,2331,2321,2311,2341],ALLOWED_MAP_SET=new Set(ALLOWED_MAPS);
  const FORBIDDEN_MAPS=new Set([2301,2311,2321,2331,2721,2081,2071]),FORBIDDEN_ACTIONS=new Set([219,220,221,222,679,24,25]);
  const TAG_RE=/<[^>]*>/g,MARK_RE=/[\u0300-\u036f]/g,D_RE=/đ/gi;
  let registeredApi=null;

  const norm=__captureESMFunction((__esmLocal1=(x=>String(x||'').replace(TAG_RE,'').normalize('NFD').replace(MARK_RE,'').replace(D_RE,'d').toLowerCase())),"norm");

  const owned=__captureESMFunction((__esmLocal2=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  // Pure function of the name, and the same quest names are reclassified on
  // every allowed()/status() probe: memoize (bounded) instead of re-running
  // the NFD strip + regex chain each time. Same match order as before.
/* ---- [2] Phân loại + nhiệm vụ (classify, task, xianweiGoal, resolveGoal) ---- */
  function classify(name){const raw=String(name||'');let type=classifyCache.get(raw);if(type!==undefined)return type;

    const n=norm(raw);
    type=n.includes('phap bao')?4:n.includes('phu van')?3:n.includes('dinh cao')?1:n.includes('chi ton')?2:
      (n.includes('trang bi')||n.includes('vu khi')||n.includes('non')||n.includes('bao tay')||n.includes('day chuyen')||n.includes('vong tay'))?0:null;

    if(classifyCache.size>=64)classifyCache.clear();classifyCache.set(raw,type);return type;

  }
__esmLocal3=classify;


  function task(){const r=W._Ba?._zIt?._FIt?.ins?.taskInfo;if(!Array.isArray(r))return null;

    const cfg=W._ft?.__Z?.ins?.getTaskCfgById?.(r[0]);return cfg?{id:String(r[0]),state:Number(r[1]),name:String(cfg[1]||''),type:classify(cfg[1])}:null;

  }
__esmLocal4=task;


  function xianweiGoal(){const rows=W._Ba?._G_n?._U_n?.ins?.tasks;if(!Array.isArray(rows))return null;

    const cfgIns=W._ft?._mei?.ins;

    for(const r of rows){if(Number(r?.[1])!==0)continue;

      const cfg=cfgIns?.getXianweiTaskDataById?.(Number(r[0])),type=classify(cfg?.[3]);

      if(type!==null)return {id:String(r[0]),state:0,type,name:String(cfg[3])};

    }return null;

  }

  // One probe pass answers both objective() and allowed(type): allowed used
  // to re-probe equipmentGoal()+task() and then call objective(), which
  // probed both again plus the xianwei scan; status() did that per category
  // and again inside materialPlan(). hasOnly=false is the no-goal fallback
  // (allowed iff no quest priority), kept lazy so objective() alone still
  // never probes hasPriority.
  function resolveGoal(){const dependency=__getKVPV4()?.equipmentGoal?.();

    if(dependency){const type=classify(dependency.name);return {goal:{...dependency,type},hasOnly:true,only:type};}

    const q=task();

    if(q&&(q.state===0||q.state===1||q.state===2||q.state===3)){const active=q.state!==2;

      return {goal:active&&q.type!==null?q:null,hasOnly:true,only:active?q.type:null};}

    const goal=xianweiGoal();return goal?{goal,hasOnly:true,only:goal.type}:{goal:null,hasOnly:false,only:null};

  }

/* ---- [3] Mục tiêu + vật phẩm (objective, allowed, itemKnown) ---- */
  function objective(){return resolveGoal().goal;}
__esmLocal5=objective;


  function allowed(type){if(!S.enabled||!owned())return false;const r=resolveGoal();

    return r.hasOnly?r.only===type:!__getKVPV3()?.hasPriority?.();

  }
__esmLocal6=allowed;


  function itemKnown(type,id){let ids=rewardCache.get(type);

    if(!ids){

      const rows=W._ft?._oZ?.ins?.getItemShow?.(type);ids=new Set();

      if(Array.isArray(rows))for(const r of rows){

        if(Array.isArray(r?.[3]))for(const entry of r[3]){const n=Number(entry?.[0]);if(Number.isSafeInteger(n))ids.add(n);}

        if(Array.isArray(r?.[4]))for(const item of r[4]){const n=Number(item);if(Number.isSafeInteger(n))ids.add(n);}

      }if(ids.size)rewardCache.set(type,ids);else return false;

    }return ids.has(id);

  }
__esmLocal7=itemKnown;


  // inspectCache (status only) reuses the per-category inspectType result
  // for the goal type instead of probing 34 a second time in one status().
/* ---- [4] Kế hoạch nguyên liệu (materialPlanFor, materialPlan, materialDungeon) ---- */
  function materialPlanFor(goal,inspectCache,canRun){

    if(!canRun||!goal||!CATEGORY_TYPES.has(goal.type))return null;

    const info=inspectCache?.has(goal.type)?inspectCache.get(goal.type):__getKVPV2()?.inspectType?.(goal.type);
    if(!info||info.draw.ready||info.warehouse)return null;

    const key=info.draw.key,item=W._ft?._mY?.ins?.getItemCfgById?.(key),ways=item?.[14],sources=[];

    if(Array.isArray(ways)&&ways.length){

      const dungeons=__getKVPV0()?.status?.()?.dungeons??[],cfgIns=W._ft?._Bwt?.ins;

      for(const id of ways){const cfg=cfgIns?.getCfgById?.(id);if(!cfg)continue;

        const route=cfg[3],action=Number(route?.[0]),map=Number(cfg[5]),direct=!route?.length&&!cfg[4]?.length;

        let d=null;for(const row of dungeons)if(direct?row.id===map:row.feature===action){d=row;break;}

        if(FORBIDDEN_MAPS.has(Number(d?.id??map))||FORBIDDEN_ACTIONS.has(action))continue;

        if(ALLOWED_MAP_SET.has(Number(d?.id))&&d.known&&d.unlocked&&d.taskAllowed&&d.remaining>0&&Number.isSafeInteger(d.level)&&d.level>0)sources.push({id,dungeon:d.id,key});

      }

    }

    return {goal,key,sources,reason:sources.length?'farm_verified_key_source':'missing_key_source_not_supported'};

  }

  function materialPlan(){return S.enabled&&owned()?materialPlanFor(resolveGoal().goal,null,true):null;}
__esmLocal8=materialPlan;


  function materialDungeon(){const dungeon=materialPlan()?.sources?.[0]?.dungeon??null;
    return ALLOWED_MAP_SET.has(Number(dungeon))?Number(dungeon):null;}
__esmLocal11=materialDungeon;

  // Registration objects are static: build once instead of spread + two
  // fresh closures per category on every 1s sync().
  const registrations=categories.map(d=>({...d,
    allowed:__captureESMFunction((__esmLocal13=(()=>allowed(d.type))),"allowed"),
    itemKnown:__captureESMFunction((__esmLocal14=(id=>itemKnown(d.type,id))),"itemKnown")}));


/* ---- [5] sync / stop + KVPV_EQUIPMENT_TREASURE ---- */
  function sync(){try{if(!S.enabled)return;if(!owned()){stop();return;}

    const api=__getKVPV2();if(!api?.registerType)return;

    // registerType only stores into 34's private catalog; re-registering the
    // same objects every second bought nothing. A hot-swapped 34 is a new
    // api object, so identity change re-registers. Set only after the loop
    // so a throwing registerType is retried next sync, as before.
    if(api!==registeredApi){for(const d of registrations)api.registerType(d);registeredApi=api;}

    api.sync();

  }catch(e){S.lastError=String(e);}}
__esmLocal12=sync;


  function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV5()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal15=stop;


  W.KVPV_EQUIPMENT_TREASURE=Object.freeze({sync,stop,materialDungeon,

    // One resolveGoal() + one inspectType per category for the whole
    // status; allowed/materials derive from that snapshot instead of
    // re-probing equipmentGoal/task/xianwei/inspect per category.
    status:__captureESMFunction((__esmLocal16=(()=>{const r=resolveGoal(),canRun=!!(S.enabled&&owned()),
      fallback=canRun&&!r.hasOnly?!__getKVPV3()?.hasPriority?.():false,
      api=__getKVPV2(),inspectCache=new Map(),rows=[];

      for(const d of categories){const info=api?.inspectType?.(d.type);inspectCache.set(d.type,info);

        rows.push({...d,allowed:canRun&&(r.hasOnly?r.only===d.type:fallback),...info});}

      return {enabled:S.enabled,actor,objective:r.goal,categories:rows,
        materials:materialPlanFor(r.goal,inspectCache,canRun),lastError:S.lastError,allowKNB:false};

    })),"status")});

  S.timer=(__getKVPV5()?.timers?.setInterval??W.setInterval)(sync,1000);sync();

})),""))();


}
export {getKVPV_EQUIPMENT_TREASURE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EQUIPMENT_TREASURE(){return globalThis.KVPV_EQUIPMENT_TREASURE;},
});