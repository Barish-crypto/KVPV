/* ===== KVPV SRC =====
 * Nhận biết nhân vật đang đứng ở phạm vi nào.
 * File này không tự rqEtScene và không chiếm lease cảnh.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Phạm vi boss / map thường (genericBoss, commonSceneFar, scenePoint, commonValue)
 *   2. Bảng cảnh: tower, sceneCfg, rune, truTien, expedition
 *   3. Trạng thái phạm vi (copyStatus, noteTransition, statusRaw, status, statusLite, resolveStatus)
 *   4. Mục tiêu Thiên Quan (tqAcceptedTarget, eligible)
 *   5. Expedition / boss cuối / khoảng cast
 *   6. TQ focus ban đêm (nightTqOnly, focusBlocks, KVPV_TQ_FOCUS)
 *   7. KVPV_FAR_STANDOFF (goalFor 310)
 *   8. KVPV_FAR_SCOPE (isFarRing, summary, plannerJob)
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: biết nhân vật đang ở scope nào (THIEN_QUAN / LINH_LUNG / PHU_VAN /
 *   TRU_TIEN / expedition) và target hiện tại có đủ điều kiện đánh hay không.
 * Never: không rqEtScene, không chiếm scene lease, không tạo timer. Không phải
 *   authority về tầm đánh: native target, cooldown và range vẫn quyết cuối.
 * Watch: tqAcceptedTarget là latch (id, occ) của boss TQ được chấp nhận;
 *   TQ_FOCUS chỉ tạm dừng 2 tháp; stage có thể mất target giữa hai boss.
 * Debug: KVPV_FAR_SCOPE.status() -> inside, kind, current, floor, stageBossMatches.
 * Start here: eligible(), rồi status() trong phần initialize.
 */
import {getKVPV_LINHLUNG922 as __getKVPV1,getKVPV_TQ_SCOPE as __getKVPV4} from '../api.mjs';
export function pvpCoordinateDistance(a,b){
  if(!a||!b)return null;
  const ax=Number(a.x),ay=Number(a.y),bx=Number(b.x),by=Number(b.y);
  if(!Number.isFinite(ax)||!Number.isFinite(ay)||
     !Number.isFinite(bx)||!Number.isFinite(by))return null;
  const distance=Math.hypot(ax-bx,ay-by);
  return Number.isFinite(distance)?distance:null;
}
export function call_KVPV_FAR_SCOPE_status(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["status"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_tower(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["tower"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.tower is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_rune(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["rune"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.rune is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_truTien(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["truTien"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.truTien is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_inside(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["inside"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.inside is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_eligible(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["eligible"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.eligible is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_genericBoss(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["genericBoss"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.genericBoss is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_expedition(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["expedition"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.expedition is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAR_SCOPE_setAllBosses(...args){const target=globalThis["KVPV_FAR_SCOPE"];const fn=target?.["setAllBosses"];if(typeof fn!=='function')throw Error("KVPV_FAR_SCOPE.setAllBosses is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!Object.prototype.hasOwnProperty.call(owner,key))owner=Object.getPrototypeOf(owner);
  if(owner===null)return undefined;
  const descriptor=Object.getOwnPropertyDescriptor(owner,key);
  return kind==="get"?descriptor.get:kind==="set"?descriptor.set:descriptor.value;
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
let __esmLocal11;
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_genericBoss_1};
export {__esmLocal2 as local_tower_2};
export {__esmLocal3 as local_anonymous_21_76_3};
export {__esmLocal4 as local_rune_4};
export {__esmLocal5 as local_truTien_5};
export {__esmLocal6 as local_status_6};
export {__esmLocal7 as local_eligible_7};
export {__esmLocal8 as local_inside_8};
export {__esmLocal9 as local_setAllBosses_9};
export function initialize(){

(__captureESMFunction((__esmLocal0=(() => {

  const W=window;
  // Hot-reload opt-in stash: user/profile choices (melee standoff off,
  // TQ focus, anyMap) must survive re-initialize instead of silently
  // re-enabling themselves (lane9 backlog). Mutated live by configure/
  // setAnyMap; a fresh tab has no stash and gets defaults.
  const farStateFresh=!(W.__KVPV_FAR_STATE_V1&&typeof W.__KVPV_FAR_STATE_V1==='object');
  const farState=farStateFresh?(W.__KVPV_FAR_STATE_V1={}):W.__KVPV_FAR_STATE_V1;
/* ---- [1] Phạm vi boss / map thường (genericBoss, commonSceneFar, scenePoint, commonValue) ---- */
  function genericBoss(){return null;}
__esmLocal1=genericBoss;

  // Floor -> scene index for the tower config table, built once per config
  // instance. tower() is called from every status()/skip/rotation path, and for
  // a non-tower actor (Thien Quan, outside) the fallback below used to scan up
  // to 500 floor configs on every single call — the largest self-time in the
  // bundle. The table is static per instance, so one Map lookup replaces it.
  let towerIndexIns=null,towerIndexUpper=-1,towerIndexMap=null;

  let commonCacheMap=null,commonCacheValue=false;
  function commonSceneFar(map=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])||null){
    if(map!==null&&commonCacheMap===map)return commonCacheValue;
    commonCacheMap=map;
    return commonCacheValue=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
  }
  // resolveStatus() snapshots entry/live/current/common once and shares the
  // snapshot with every probe; direct tower()/rune()/... calls derive the
  // same fields on demand. One snapshot also keeps a single resolve from
  // mixing scene states if a native getter flips mid-probe.
  function scenePoint(ctx){
    const entry=ctx?.entry??W._Ba?._$a?._yo?.ins;
    const entryId=ctx?.entryId??Number(entry?.intoSce?.[0]);
    const live=ctx?ctx.live:Number(W._C?._Mn?._Cn?.currentID);
    const current=ctx?.current??(Number.isFinite(live)&&live>0?live:entryId);
    return {entry,entryId,current};
  }
  function commonValue(ctx){
    return ctx?.common??commonSceneFar(ctx?.entryId||undefined);
  }
  // Tower/rune accept mission OR non-common, so mission needs no common
  // probe at all; false is only a placeholder for that combined gate.
  function commonOf(ctx,mission){
    return mission===true?false:commonValue(ctx);
  }
  function tower(ctx){try{
    const {entry,entryId,current}=scenePoint(ctx);
    const mission=entry?.isInMission===true;
    const common=commonOf(ctx,mission);

    // Common scene + not in mission is definitively not the tower:
    // skip the LINHLUNG statusLite probe and up to 3 floor cfg probes
    // on every resolve (the common-map majority of ticks).
    if(!mission&&common)
      return {inside:false,current:current>0?current:null,floor:null,
        entryMap:entryId||null,entryOk:true,highestFloor:null};
    const progress=Number(W._Ba?._tQ?._$Y?.ins?.finishLevel);
    const linhLung=__getKVPV1();
    const run=linhLung?.statusLite?.()??linhLung?.status?.(false);
    const validFloor=__captureESMFunction((__esmLocal3=
      (n=>Number.isSafeInteger(n)&&n>0&&n<=500)),"");
    const ins=W._ft?._u$?.ins;

    // Probe pending/next/current hints in order, skipping invalid and
    // duplicate floors instead of building+filtering an array per resolve.
    let floor=null,hintMax=80,previous=NaN;
    for(const raw of [run?.pendingFloor,progress+1,progress]){
      const n=Number(raw);
      if(!validFloor(n)||n===previous)continue;
      previous=n;
      if(n>hintMax)hintMax=n;
      if(Number(ins?.getCfgByLv?.(n)?.[0])===current){floor=n;break;}
    }

    // A stopped/pending tower state clears the floor hints while the actor is
    // still physically inside the tower scene. Fall back to the authoritative
    // floor config so scope/kind and the 310 ring never collapse to OUTSIDE.
    if(floor===null&&current>0&&(mission||!common)){
      const max=Number(ins?.maxLv);
      const upper=Number.isSafeInteger(max)&&max>0?Math.min(max,500):Math.min(500,hintMax);
      // Rebuild only when the config instance or the scanned range changes, so a
      // reload/new maxLv cannot serve a stale scene->floor answer. Ascending
      // order with "first wins" reproduces the original first-match scan.
      if(towerIndexIns!==ins||towerIndexUpper!==upper){
        const map=new Map();
        for(let n=1;n<=upper;n++){
          // One throwing floor config must not abort the rebuild: the
          // index would stay unassigned and every tower() call rescanned.
          let sce;try{sce=Number(ins?.getCfgByLv?.(n)?.[0]);}catch(_){continue;}
          if(Number.isSafeInteger(sce)&&sce>0&&!map.has(sce))map.set(sce,n);
        }
        towerIndexIns=ins;towerIndexUpper=upper;towerIndexMap=map;
      }
      floor=towerIndexMap.get(current)??null;
    }

    // Entry/live agreement, like rune/truTien/expedition: during a scene
    // transition the live id can already be the tower scene while intoSce
    // still names the previous map (and isInMission is stale), which
    // reported inside on the wrong floor. A cleared entry (no intoSce)
    // keeps the physical fallback above.
    const entryOk=!(entryId>0)||entryId===current;
    const inside=floor!==null&&current>0&&entryOk&&(mission||!common);

    return {inside,current,floor,entryMap:entryId>0?entryId:null,entryOk,
      highestFloor:Number.isFinite(progress)?progress:null};
  }catch(e){return {inside:false,error:String(e)};}}
__esmLocal2=tower;



  // Scene config is static per map id; truTien+expedition both probed
  // getCfgById(current) on every resolve. One shared slot cuts that to 1.
  let sceneCfgMap=null,sceneCfgValue=null;
/* ---- [2] Bảng cảnh: tower, sceneCfg, rune, truTien, expedition ---- */
  function sceneCfg(current){
    if(current>0&&current===sceneCfgMap)return sceneCfgValue;
    const cfg=W._ft?._po?.ins?.getCfgById?.(current);
    if(current>0){sceneCfgMap=current;sceneCfgValue=cfg;}
    return cfg;
  }
  function rune(ctx){try{
    const {entry,entryId,current}=scenePoint(ctx);
    const model=W._Ba?._IH?._ZY?.inst;

    // RUNE_BOSS status().pending is always null; floor is model.currLv.
    const floor=Number(model?.currLv);
    const cfg=current===2201?W._ft?._wZ?.ins?.getCfgByLv?.(floor):null;

    // Five independent conditions have to agree, and any one of them flickering
    // drops inside to false, which reads downstream as "target lost" even when
    // the actor never left 2201. Keep every sub-condition readable so a live
    // fight can say which one actually failed instead of guessing.
    const mission=entry?.isInMission===true;
    const mapLive=current===2201,mapEntry=entryId===2201,
      floorOk=Number.isSafeInteger(floor)&&floor>0,cfgOk=Number(cfg?.[0])===floor,
      missionOk=mission||!commonOf(ctx,mission);

    const inside=mapLive&&mapEntry&&floorOk&&cfgOk&&missionOk;
    const reason=inside?'inside':!mapLive?'map_live_mismatch':!mapEntry?'map_entry_mismatch':
      !floorOk?'floor_invalid':!cfgOk?'floor_cfg_mismatch':'mission_or_common_scene';

    const finishLv=Number(model?.finishLv);
    return {inside,current,floor,highestFloor:Number.isFinite(finishLv)?finishLv:null,
      mapLive,mapEntry,floorOk,cfgOk,missionOk,reason};
  }catch(e){return {inside:false,error:String(e)};}}
__esmLocal4=rune;



  function truTien(ctx){try{
    const {entry,entryId,current}=scenePoint(ctx);
    const type=Number(sceneCfg(current)?.[7]);
    const inside=current>0&&entryId===current&&type===52&&
      !commonValue(ctx);
    return {inside,current,floor:Number(entry?.intoSce?.[3])||null,type};
  }catch(e){return {inside:false,error:String(e)};}}
__esmLocal5=truTien;

  // The checked-in client switches into Expedition from scene type 74.
  // Require the live and entry maps, native scene type, non-common scene,
  // and owned actor to agree before enabling combat.
  function expedition(ctx){try{
    const {entryId:entryMap,current}=scenePoint(ctx);
    const type=Number(sceneCfg(current)?.[7]);
    // Type gate first: curScene getter does a cfg lookup (and logs
    // throwError when cfg is missing); off type-74 it is pure waste.
    if(type!==74)return {inside:false,current,entryMap,scene:null,type,owned:false};
    const actor=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
    // curScene is cfg type of intoSce; inside already requires
    // current===entryMap and type===74, so scene===74 adds no information.
    const owned=actor!==''&&actor===String(W.__KVPV_OWN_ACTOR_ID??'');
    const inside=owned&&current>0&&current===entryMap&&
      !commonValue(ctx);
    return {inside,current,entryMap,scene:type,type,owned};
  }catch(e){return {inside:false,error:String(e)};}}

  const TOWER_KIND='LINH'+'_LUNG',RUNE_KIND='PHU'+'_VAN',STAGE_KIND='THIEN'+'_QUAN';
  const FAR_RING_KINDS_FAR=new Set([STAGE_KIND,TOWER_KIND,RUNE_KIND]);

  // status() is read by every combat/scope gate in the same tick. Keep a
  // sub-tick snapshot so the 5-6 native probes run once instead of repeatedly;
  // a copy is returned so callers cannot mutate the cached scope.
  let statusCacheAt=0,statusCache=null,statusCacheMap=null;
  // Copy nested plain objects/arrays one level too: resolveStatus spreads
  // the TQ scope status shallowly, so a caller mutating s.detail used to
  // poison every cached status() for the rest of the 50ms window.
/* ---- [3] Trạng thái phạm vi (copyStatus, noteTransition, statusRaw, status, statusLite, resolveStatus) ---- */
  function copyStatus(value){
    const out={...value};
    if(out.label===undefined)
      out.label=(value.effectiveKind||value.kind||'OUTSIDE')+' #'+(value.current??'?');
    for(const key of Object.keys(out)){
      const v=out[key];
      if(Array.isArray(v))out[key]=[...v];
      else if(v&&typeof v==='object')out[key]={...v};
    }
    return out;
  }
  // Bounded scope-transition history: flicker between OUTSIDE and a far
  // ring was undebuggable after the fact (only the latest status exists).
  // Recorded on resolve (not cache hits), capped at 20, read via
  // KVPV_FAR_SCOPE.transitions() so status() stays cheap.
  const scopeTransitions=[];
  function noteTransition(value,at){
    const kind=value.kind??null,effectiveKind=value.effectiveKind??null,
      inside=value.inside===true,current=value.current??null,floor=value.floor??null;
    const last=scopeTransitions[scopeTransitions.length-1];
    if(last&&last.kind===kind&&last.effectiveKind===effectiveKind&&
       last.inside===inside&&last.current===current&&last.floor===floor)return;
    scopeTransitions.push(Object.freeze({at,kind,effectiveKind,inside,current,floor,
      physical:value.physical??null,reason:value.reason??null,label:value.label}));
    if(scopeTransitions.length>20)scopeTransitions.splice(0,scopeTransitions.length-20);
  }
  function statusRaw(){
    const now=Date.now();
    // Scene change invalidates immediately: serving the previous map's
    // kind for up to 50ms after enter/exit lets gates act on a dead scope.
    const liveMap=Number(W._C?._Mn?._Cn?.currentID);
    const mapKey=liveMap>0?liveMap:Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])||null;
    // Internal readers never mutate the snapshot; public status() copies.
    if(statusCache&&mapKey===statusCacheMap&&now>=statusCacheAt&&now-statusCacheAt<50)
      return statusCache;
    const value=resolveStatus();
    if(value.effectiveKind===undefined)value.effectiveKind=value.inside===true?value.kind:(value.physical??value.kind);
    value.anyMap=anyMapEligible===true;
    value.label=(value.effectiveKind||value.kind||'OUTSIDE')+' #'+(value.current??'?');
    noteTransition(value,now);
    statusCache=value;statusCacheAt=now;statusCacheMap=mapKey;
    return value;
  }
  function status(){return copyStatus(statusRaw());}

  // Cheap gate shape: most combat/scope callers only need these fields,
  // not the full nested status copy. Served from the same 50ms cache.
  function statusLite(){
    const s=statusRaw();
    return {kind:s.kind??null,effectiveKind:s.effectiveKind??null,
      inside:s.inside===true,current:s.current??null,
      floor:s.floor??null,physical:s.physical??null,label:s.label,
      anyMap:s.anyMap===true};
  }
  function resolveStatus(){
    const entry=W._Ba?._$a?._yo?.ins;
    const live=Number(W._C?._Mn?._Cn?.currentID);
    const entryId=Number(entry?.intoSce?.[0]);
    const current=Number.isFinite(live)&&live>0?live:entryId;
    const ctx={entry,live,entryId,current};
    const ll=tower(ctx);

    // Physical map wins over module state. The TQ focus pause switches
    // KVPV_LINHLUNG_TH.enabled off, but the actor can still walk into Linh
    // Lung; hiding the scope there disabled standstill and the 310 ring.
    if(ll.inside)return {...ll,kind:TOWER_KIND};

    // Off map 2201 rune() can neither be inside nor physically live, so
    // skip its model/common probes entirely on ordinary maps.
    const rv=current===2201?rune(ctx):{inside:false,mapLive:false};
    if(rv.inside)return {...rv,kind:RUNE_KIND};

    const common=commonValue(ctx);
    ctx.common=common;

    // Tru Tien and Expedition both require a non-common scene; on a common
    // map their probes can only answer inside:false.
    const tt=common?null:truTien(ctx);
    if(tt?.inside)return {...tt,kind:'TRU_TIEN'};

    // TQ status() scans every role when the stage boss is unmatched.
    // Common + not mission + type!=35 cannot be proven inside (nativeStage
    // needs mission/type-35 boss, observed needs type 35), so skip the
    // scan on ordinary maps; type-35 common stage still probes. A live
    // pending TQ entry also probes: direct landing 2991/common/135
    // with the mission flag lagging (live 2026-12-26 10:22-10:24
    // landed_stage_unverified give-up) carries entry_press provenance
    // in TQ scope that this shortcut would otherwise never read.
    let st=null;
    const tqCurrent=live>0?live:entryId;
    const tqType=Number(sceneCfg(tqCurrent)?.[7]);
    if(entry?.isInMission!==true&&tqType!==35&&common&&
       !(Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)&&
         tqCurrent>=2990&&tqCurrent<=2999)){
      st={inside:false,current:tqCurrent>0?tqCurrent:null,
        entry:entryId||null,expected:null,type:tqType,
        mission:false,observedStageMap:false,stageBossMatches:false};
    }else{
      try{st=__getKVPV4()?.status?.();}catch(_){st=null;}
    }
    // Default common cycle maps 2990-2998 type35 are NOT TQ instances
    // (Abigail live 2026-12-22 13:15 map 2998): observedStageMap alone
    // (type35+scene35+entry===current) mislabels them. Live 2026-12-26
    // 07:01 the Vua Server generic boss map still read "inside Thien
    // Quan": mission alone or a boss-occ match alone on a common map is
    // not TQ proof. A common map counts as TQ only with mission AND
    // stage boss together, entry_press provenance, or a confirmed_map
    // latch on a 2990-2999 stage-cycle map (mission flickers off between
    // TQ waves while the client calls the stage map common).
    const tqProofCurrent=Number(st?.current);
    const stageConfirmed=st?.proof==='confirmed_map'&&tqProofCurrent>=2990&&tqProofCurrent<=2999;
    const defaultCommonStage=common&&
      !(st?.mission===true&&st?.stageBossMatches===true)&&
      st?.proof!=='entry_press'&&!stageConfirmed;
    if(st?.inside&&!defaultCommonStage)return {...st,inside:true,kind:STAGE_KIND};
    const ex=common?null:expedition(ctx);
    if(ex?.inside)return {...ex,kind:'EXPEDITION'};
    // Nothing resolved. Report which far-ring map is physically live so callers
    // can tell a normal map from a far-ring map whose sub-conditions failed for
    // one tick. Without it anyMap treated a Phu Van scope flicker as a normal
    // map: the actor was dragged out of the 310 ring, could not get back,
    // and every cast was refused with blockedBy.positioning.
    // Physical TQ hint needs TQ-specific proof, not mission+stage boss occ
    // alone: 00-thienquan-scope rejects that pair at a full curWare stack on a
    // common map (live map 1002 entry path: mission:true, stageBossMatches:true,
    // proof:null, curWare 3/3). The old predicate still published
    // physical=THIEN_QUAN there, so 08 ran ring_recovery_to_goal to 310 on the
    // outside hub map. Keep only accepted proof / entry press provenance /
    // recent proof gap / sticky inside as the one-tick flicker fallback.
    const tqPhysicalProof=st?.proof!=null||st?.entryProvenance===true||
      st?.briefNativeGap===true||st?.stickyInside===true;
    const physical=ll.current>0&&ll.floor!==null?TOWER_KIND:rv.mapLive===true?RUNE_KIND:
      tqPhysicalProof?STAGE_KIND:null;
    const base=genericBoss()??{...st,inside:false,kind:'OUTSIDE'};
    return {...base,physical,effectiveKind:base.inside===true?base.kind:(physical??base.kind)};
  }
__esmLocal6=status;

  // One accepted native generation per Thiên Quan boss. The stage config can
  // advertise the first boss occ for the whole wave, so a promoted second boss
  // with a different occ must still be accepted after the stage map is proven.
/* ---- [4] Mục tiêu Thiên Quan (tqAcceptedTarget, eligible) ---- */
  let tqAcceptedTarget={id:'',occ:0,at:0,lv:null,current:null};
  // Any-map mode (user order 2026-12-07: apply the skill package to every map).
  // Outside the three far rings the old gate returned false, so the controller
  // stood down and the whole package was dead weight on normal maps. A live
  // type-1 monster is now a valid combat target everywhere; the native target,
  // range and cooldown checks stay the authority, this only decides whether the
  // controller is allowed to work the target at all.
  let anyMapEligible=typeof farState.anyMap==='boolean'?farState.anyMap:farStateFresh?true:W.KVPV_FAR_SCOPE?.anyMap!==false; // user config survives hot-reload
  function eligible(target){if(!target||target.isValid===false)return false;
    const targetType=Number(target.property?.get?.('type'));
    const scope=statusRaw();
    // Tru Tien can select a type-3 combat entity; still reject players (type 4).
    if(targetType!==1&&!(scope.inside&&scope.kind==='TRU_TIEN'&&targetType===3))return false;

    const hp=target.property?.get?.('hp');if(Array.isArray(hp)&&Number(hp[0])<=0)return false;

    // The scope was resolved above; a synchronous property read cannot change
    // the physical map, so reuse it instead of re-running every scope probe.
    if(!scope.inside)return anyMapEligible===true;

    if(scope.kind==='EXPEDITION'){
      const owner=String(W.__KVPV_OWN_ACTOR_ID??'');
      const roles=W._C?._Ba?.instance;
      const actor=roles?.getRole?.(Number(owner))??roles?.getRole?.(owner);
      const a=actor?.property?.get?.('position'),b=target.property?.get?.('position');
      if(!a||!b)return false;
      // PvP-style client coordinate distance is informational/safety only;
      // native target, cooldown and range checks remain the attack authority.
      // targetType is already proven 1 by the gate above.
      return pvpCoordinateDistance(a,b)!==null;
    }

    if(scope.kind===TOWER_KIND||scope.kind===RUNE_KIND||scope.kind==='TRU_TIEN')
      return true;

    const lv=W._Ba?._Co?._Mo?.ins?.curLv;
    const stageCfg=W._ft?._h$?.ins;
    const cfg=stageCfg?.getCfgByLv?.(lv);
    const expected=Number(cfg&&stageCfg?.occ?.(cfg,lv));
    const occ=Number(target.property?.get?.('occ'));
    const id=String(target.property?.get?.('id')??target.id??'');
    const level=Number(lv)||null,current=Number(scope.current)||null,now=Date.now();

    if(expected>0&&occ===expected){
      tqAcceptedTarget={id,occ,at:now,lv:level,current};return true;
    }
    if(scope.kind===STAGE_KIND&&id){
      // The same promoted boss stays eligible on every later scan; otherwise
      // the handoff path rejects its own reselected target and never re-arms.
      // Latch is scoped to the stage generation that proved it: same
      // (id,occ) at a different level/map, or after 10 minutes, must
      // re-prove through the native-boss + stage-proof path below.
      const acceptedId=String(tqAcceptedTarget.id);
      const acceptedOcc=Number(tqAcceptedTarget.occ);
      const latchFresh=now-Number(tqAcceptedTarget.at||0)<600000&&
        (tqAcceptedTarget.lv===null||level===tqAcceptedTarget.lv)&&
        (tqAcceptedTarget.current===null||current===tqAcceptedTarget.current);
      if(latchFresh&&acceptedId===id&&acceptedOcc===occ)return true;
      // A Thiên Quan wave can hand off to a second boss whose native occ is not
      // the one the stage config advertised for the first boss. Some promoted
      // generations keep the same template id and only change occ, so compare
      // the full (id, occ) generation pair. Accept one new native generation
      // only after the stage map/mission is confirmed.
      const generationChanged=!latchFresh||acceptedId!==id||acceptedOcc!==occ;
      // Fail closed: a missing/renamed native isBoss (or a non-integer
      // occ) must not promote a minion to accepted TQ boss.
      let nativeBoss=false;
      try{
        const bossCfg=W._ft?._tY?.ins;
        if(Number.isSafeInteger(occ)&&occ>0&&typeof bossCfg?.isBoss==='function')
          nativeBoss=bossCfg.isBoss(occ)===true;
      }catch(_){nativeBoss=false;}
      if(generationChanged&&nativeBoss&&
         (scope.type===35||scope.mission===true||scope.observedStageMap===true)){
        tqAcceptedTarget={id,occ,at:now,lv:level,current};return true;
      }
      // Live 2026-12-23: boss occ mismatched cfg and isBoss could not prove
      // it, so target_not_eligible froze player casting while pets fought.
      // A live type-1 target native selected inside TQ is castable; keeper
      // reacquire still prefers the real boss.
      if(targetType===1)return true;
    }
    return false;

  }
__esmLocal7=eligible;

/* ---- [5] Expedition / boss cuối / khoảng cast ---- */
  function expeditionModel(){
    try{return W._Ba?._n1?._k7?._eet?.ins??null;}catch(_){return null;}
  }
  function expeditionFinalBoss(target){
    const scope=statusLite();
    if(!scope.inside||scope.kind!=='EXPEDITION'||!target||target.isValid===false)return false;
    const hp=target.property?.get?.('hp');
    if(Array.isArray(hp)&&Number(hp[0])<=0)return false;
    const model=expeditionModel();
    const checkIsB=model?.checkIsB;
    if(Number(model?.stage)!==3||typeof checkIsB!=='function')return false;
    const id=target.property?.get?.('id')??target.id;
    try{return checkIsB.call(model,id)===true;}catch(_){return false;}
  }
__esmLocal11=expeditionFinalBoss;

  function expeditionFinalTarget(){
    const scope=statusLite();
    if(!scope.inside||scope.kind!=='EXPEDITION')return null;
    const model=expeditionModel();
    const checkIsB=model?.checkIsB;
    if(Number(model?.stage)!==3||typeof checkIsB!=='function'||
       !Array.isArray(model.enemyInfo))return null;
    const roles=W._C?._Ba?.instance;
    const me=roles?.getRole?.(Number(W.__KVPV_OWN_ACTOR_ID??W._Ba?._rJ?._O$?.ins?.actorId));
    const here=me?.property?.get?.('position');
    const hereX=Number(here?.x),hereY=Number(here?.y);
    let best=null,bestDistance=Infinity,bestUnknown=null;
    for(const row of model.enemyInfo){
      const id=row?.[0];
      let enemy=false;
      try{enemy=checkIsB.call(model,id)===true;}catch(_){enemy=false;}
      if(!enemy)continue;
      const role=roles?.getRole?.(Number(id))??roles?.getRole?.(id);
      if(!role||role.isValid===false)continue;
      const hp=role.property?.get?.('hp');
      if(Array.isArray(hp)&&Number(hp[0])<=0)continue;
      const there=role.property?.get?.('position');
      // Unknown position is not distance 0: it must never beat a target
      // with a real distance. Keep the first unknown only as a fallback
      // when no positioned final boss exists at all.
      const distance=here&&there?Math.hypot(hereX-Number(there.x),hereY-Number(there.y)):Infinity;
      if(!Number.isFinite(distance)){if(!bestUnknown)bestUnknown=role;continue;}
      if(distance>=bestDistance)continue;
      best=role;bestDistance=distance;
    }
    return best??bestUnknown;
  }

  function expeditionCastDistance(target){
    if(expeditionFinalBoss(target)!==true)return null;
    const type=Number(target.property?.get?.('type'));
    if(type===1){
      try{
        if(W._BLa?.isLandScapeScreen?.()===true)return 250;
      }catch(_){return null;}
    }
    const liveMap=Number(W._C?._Mn?._Cn?.currentID);
    const map=liveMap>0?liveMap:Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    if(type===1){
      try{
        if(Number(sceneCfg(map)?.[0])===8601)return 500;
        const occ=Number(target.property?.get?.('occ'));
        const range=Number(W._ft?._tY?.ins?.getCfgById?.(occ)?.[3]);
        if(Number.isFinite(range)&&range>0)return range;
      }catch(_){}
      return null;
    }
    try{
      const sceneType=Number(sceneCfg(map)?.[7]);
      if(sceneType===85||sceneType===24||sceneType===51)return 500;
    }catch(_){}
    return 250;
  }

  // Abigail order 2026-12-16 (updated 2026-12-27 to 310): Thien Quan, Linh
  // Lung and Phu Van stand at 310 only. One point, not a range band: goal=min=max=310 and
  // every far-ring controller resolves it from here. Movement controllers
  // may use a 0.5 arrival epsilon (float/path noise), but their waypoint
  // radius is always exactly 310. The short melee band (240) remains only
  // as an explicit opt-in: KVPV_FAR_STANDOFF.configure({enabled:false}).
  const FAR_STANDOFF_GOAL=310,FAR_STANDOFF_MIN=310,FAR_STANDOFF_MAX=310;
  const FAR_SETTLE_EPSILON=0.5;
  // Cast acceptance is separate from the 310 waypoint: the client accepts
  // casts a little past the ring, so every controller shares one band
  // [goal - settleEpsilon, goal + castBand] = [309.5, 317]. It is never the
  // movement settle condition, and a latched drift outside this band can
  // neither stand-cast nor hold (the bounded radial correction owns it).
  const FAR_CAST_BAND=7;
  // Abigail 2026-12-26: move once out to the ring, then stand and cast.
  // Latch after arriving within 10 of goal; re-move only on large drift
  // (<goal-25 or >goal+15), target/map change, stuck or death. The latch
  // only reports latched inside the shared cast band above.
  const FAR_LATCH_SETTLE=10,FAR_LATCH_IN=25,FAR_LATCH_OUT=15;
  const FAR_MELEE_GOAL=240,FAR_MELEE_MIN=220,FAR_MELEE_MAX=260;
  W.__KVPV_FAR_STANDOFF_OFF=typeof farState.standoffOff==='boolean'?farState.standoffOff:farStateFresh?false:W.__KVPV_FAR_STANDOFF_OFF===true; // melee opt-in survives hot-reload
  // Single-map focus is opt-in for short tests only. The normal profile runs
  // all three far rings, so leaving this on by default stopped the Linh Lung
  // auto-arm and the Phù Văn module on every fresh tab.
  // configure({enabled:true}) still pauses both towers without a reload.
  // User order 2026-12-14: every module stays continuously ON, day and
  // night. The old 22:00-05:00 Thiên-Quan-only window made monitor rows
  // flap to TẮT (night_tq_only) while modules were still enabled, so it is
  // opt-in now: KVPV_TQ_FOCUS.configure({nightAuto:true}) restores it.
  const TQ_FOCUS_KEYS=['enabled','linhLung','phuVan','nightAuto'];
  const TQ_FOCUS=farStateFresh?{enabled:false,linhLung:false,phuVan:false,nightAuto:false}
    :{enabled:W.KVPV_TQ_FOCUS?.enabled===true,linhLung:W.KVPV_TQ_FOCUS?.linhLung===true,
    phuVan:W.KVPV_TQ_FOCUS?.phuVan===true,nightAuto:W.KVPV_TQ_FOCUS?.nightAuto===true};
  if(farState.tqFocus)for(const key of TQ_FOCUS_KEYS)
    TQ_FOCUS[key]=farState.tqFocus[key]===true;
/* ---- [6] TQ focus ban đêm (nightTqOnly, focusBlocks, KVPV_TQ_FOCUS) ---- */
  function nightTqOnly(){
    if(TQ_FOCUS.nightAuto!==true)return false;
    const vnHour=Math.floor((Date.now()+7*3600000)/3600000)%24;
    return vnHour>=22||vnHour<5;
  }
  function focusBlocks(kind){
    if(TQ_FOCUS.enabled!==true&&!nightTqOnly())return false;
    const k=String(kind??'');
    if(k===TOWER_KIND)return TQ_FOCUS.linhLung!==true;
    if(k===RUNE_KIND)return TQ_FOCUS.phuVan!==true;
    return false;
  }
  W.KVPV_TQ_FOCUS=Object.freeze({
    get enabled(){return TQ_FOCUS.enabled===true;},
    get linhLung(){return TQ_FOCUS.linhLung===true;},
    get phuVan(){return TQ_FOCUS.phuVan===true;},
    get nightAuto(){return TQ_FOCUS.nightAuto===true;},
    nightWindow:nightTqOnly,
    blocks:focusBlocks,
    configure(config={}){
      // Validate everything before mutating: a half-applied focus with
      // hooks never fired left towers blocked but unnotified.
      for(const key of TQ_FOCUS_KEYS)
        if(config[key]!==undefined&&typeof config[key]!=='boolean')
          throw Error('TQ focus '+key+' must be boolean');
      for(const key of TQ_FOCUS_KEYS)
        if(config[key]!==undefined)TQ_FOCUS[key]=config[key];
      farState.tqFocus={...TQ_FOCUS};
      const out=this.status();
      const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:[];
      // A throwing profile hook used to be swallowed here, so the Phu Van
      // module could fail on every entry while every status still looked fine.
      // Keep the single bounded diagnostic key; hooks stay non-throwing.
      for(const hook of hooks){
        try{hook();}
        catch(error){try{W.KVPV_INIT_ERRORS['00-far-scope:focusHook']=String(error?.message??error).slice(0,160);}catch(_){}}
      }
      return out;
    },
    status(){return {enabled:TQ_FOCUS.enabled===true,nightAuto:TQ_FOCUS.nightAuto===true,nightWindow:nightTqOnly(),linhLung:TQ_FOCUS.linhLung===true,
      phuVan:TQ_FOCUS.phuVan===true,blocked:{linhLung:focusBlocks(TOWER_KIND),phuVan:focusBlocks(RUNE_KIND)}};}
  });
  // One goal for every far-ring controller: exactly 310 on all three maps.
  // The scope argument is accepted for callers that already know their kind;
  // it must never reintroduce a per-map offset. Melee opt-in is the only
  // override.
/* ---- [7] KVPV_FAR_STANDOFF (goalFor 310) ---- */
  function goalFor(kind){
    void kind;
    return W.__KVPV_FAR_STANDOFF_OFF===true?FAR_MELEE_GOAL:FAR_STANDOFF_GOAL;
  }
  W.KVPV_FAR_STANDOFF=Object.freeze({
    get enabled(){return W.__KVPV_FAR_STANDOFF_OFF!==true;},
    get off(){return W.__KVPV_FAR_STANDOFF_OFF===true;},
    get goal(){return W.__KVPV_FAR_STANDOFF_OFF===true?FAR_MELEE_GOAL:FAR_STANDOFF_GOAL;},
    get min(){return W.__KVPV_FAR_STANDOFF_OFF===true?FAR_MELEE_MIN:FAR_STANDOFF_MIN;},
    get max(){return W.__KVPV_FAR_STANDOFF_OFF===true?FAR_MELEE_MAX:FAR_STANDOFF_MAX;},
    get distance(){return this.goal;},
    get settleEpsilon(){return FAR_SETTLE_EPSILON;},
    get castBand(){return FAR_CAST_BAND;},
    get latchSettle(){return FAR_LATCH_SETTLE;},
    get latchIn(){return FAR_LATCH_IN;},
    get latchOut(){return FAR_LATCH_OUT;},
    inLatchBand(d,kind){const g=this.goalFor(kind);return Number.isFinite(Number(d))&&Number(d)>=g-FAR_LATCH_IN&&Number(d)<=g+FAR_LATCH_OUT;},
    // Shared cast-acceptance band for all three far rings (goal 310). Every
    // controller must use this instead of its own tolerance so a distance is
    // castable everywhere or nowhere.
    inCastBand(d,kind){const g=this.goalFor(kind),n=Number(d);return Number.isFinite(n)&&n>=g-FAR_SETTLE_EPSILON&&n<=g+FAR_CAST_BAND;},
    goalFor,
    configure(config={}){
      // Validate everything before mutating: {enabled:false,goal:305}
      // used to throw after already switching every controller to melee.
      if(config.enabled!==undefined&&typeof config.enabled!=='boolean')
        throw Error('Far standoff enabled must be boolean');
      // The 310 point is not runtime-tunable: an old profile/console call
      // asking for 305 or a band must fail loudly instead of silently moving
      // only some controllers. Repeating 310 is a harmless no-op.
      if(config.goal!==undefined||config.min!==undefined||config.max!==undefined){
        const g=Number(config.goal??FAR_STANDOFF_GOAL),mn=Number(config.min??FAR_STANDOFF_MIN),mx=Number(config.max??FAR_STANDOFF_MAX);
        if(g!==FAR_STANDOFF_GOAL||mn!==FAR_STANDOFF_MIN||mx!==FAR_STANDOFF_MAX)
          throw Error('Far standoff is fixed at 310 for Thien Quan/Linh Lung/Phu Van');
      }
      if(config.enabled!==undefined){W.__KVPV_FAR_STANDOFF_OFF=config.enabled!==true;farState.standoffOff=W.__KVPV_FAR_STANDOFF_OFF;}
      return this.status();
    },
    // One shape for old and new callers. A kind argument is accepted so
    // status(kind) cannot fall back to a stale global band on tower maps.
    status(kind){
      const goal=this.goalFor(kind);
      return {enabled:this.enabled,off:this.off,kind:String(kind??''),goal,
        min:this.min,max:this.max,distance:goal,settleEpsilon:FAR_SETTLE_EPSILON,
        castBand:FAR_CAST_BAND,castMin:goal-FAR_SETTLE_EPSILON,castMax:goal+FAR_CAST_BAND,
        latchSettle:FAR_LATCH_SETTLE,latchIn:FAR_LATCH_IN,latchOut:FAR_LATCH_OUT};
    }
  });

  // Shared owner check for every force-enabled module. A PvP/event sender must
  // not stop or overwrite a combat mode that belongs to one of the three rings.
/* ---- [8] KVPV_FAR_SCOPE (isFarRing, summary, plannerJob) ---- */
  function isFarRing(kind=statusLite().effectiveKind){return FAR_RING_KINDS_FAR.has(kind);}
  function summaryOf(s){
    return 'far '+(s.label||'OUTSIDE')+
      (s.floor?' floor '+s.floor:'')+(s.inside?' inside':' outside');
  }
  function summary(){return summaryOf(statusLite());}
  function plannerJob(){
    const s=statusLite();
    if(!s.inside)return null;
    const kind=s.effectiveKind||s.kind;
    return {key:'far:'+String(kind),module:'00-far-scope',
      action:'far_ring_hold',kind,map:s.current,label:s.label,farLabel:s.label,
      manualOnly:kind===TOWER_KIND||kind===RUNE_KIND,
      floor:s.floor,summary:summaryOf(s),priority:20,durationMs:60000,deadlineMs:300000,ev:60};
  }
  W.KVPV_FAR_SCOPE=Object.freeze({status,statusLite,plannerJob,summary,transitions:()=>scopeTransitions.slice(),tower,rune,truTien,expedition,expeditionFinalBoss,expeditionFinalTarget,expeditionCastDistance,inside:__captureESMFunction((__esmLocal8=(()=>statusLite().inside)),"inside"),isFarRing,eligible,genericBoss,
    get anyMap(){return anyMapEligible===true;},
    setAnyMap(enabled){anyMapEligible=enabled!==false;farState.anyMap=anyMapEligible;statusCache=null;return {anyMap:anyMapEligible};},
    setAllBosses(){
__esmLocal9=__captureESMMethod(this,"setAllBosses","init");
return {...status(),allBosses:false,reason:'all_boss_unsupported'};}});

})),""))();

  globalThis.KVPV_BOT_MANAGER?.register({id:'far-scope',role:'scope-detection',owns:['scope.status'],
    capacity:1,minIntervalMs:120,handle:()=>{const api=globalThis.KVPV_FAR_SCOPE;
      return api?{ok:true,status:api.status()}:{ok:false,reason:'unavailable'};}});

}
export {getKVPV_FAR_SCOPE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_FAR_SCOPE(){return globalThis.KVPV_FAR_SCOPE;},
});