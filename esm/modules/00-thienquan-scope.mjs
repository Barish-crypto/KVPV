/* ===== KVPV SRC =====
 * Xác định map ải thật đang đứng, lưu vào confirmedMap.
 */

export function call_KVPV_TQ_SCOPE_inside(...args){const target=globalThis["KVPV_TQ_SCOPE"];const fn=globalThis["KVPV_TQ_SCOPE"]?.["inside"];if(typeof fn!=='function')throw Error("KVPV_TQ_SCOPE.inside is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_SCOPE_status(...args){const target=globalThis["KVPV_TQ_SCOPE"];const fn=globalThis["KVPV_TQ_SCOPE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_SCOPE.status is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_status_1};
export {__esmLocal2 as local_inside_2};
export function initialize(){





/* Determine the actual stage map, not just the currently selected monster. */

(__captureESMFunction((__esmLocal0=(() => {

  const W=window;

  let confirmedMap=null;
  let lastStageProof=null;
  const PROOF_GRACE_MS=5000;
  // The native mission flag flips between waves while the actor stays on the
  // same type-35 instance map. Dropping `inside` for those frames stops the
  // far-ring controller, the 310 keeper and the frozen-stage exit. Latch the
  // last proven instance map for a short bounded window instead of trusting a
  // single sample; a real map change invalidates it immediately.
  let insideMap=0,insideAt=0;
  const INSIDE_GRACE_MS=8000;

  

  // bosslessTq()/inside() probe this in the cast sweep; the getRoles scan
  // for the stage boss is the expensive part. 25ms memo, map change still
  // invalidates via current in the cached value check below.
  let statusMemo={at:0,current:-1,value:null};
  function status(){
    const liveNow=Number(W._C?._Mn?._Cn?.currentID);
    const nowMs=Date.now();
    if(statusMemo.value&&nowMs-statusMemo.at>=0&&nowMs-statusMemo.at<25&&statusMemo.current===liveNow)
      return statusMemo.value;
    // Freeze: the memo object is handed to every caller for 25ms; one
    // caller mutating it (st.inside=...) would poison all scope gates.
    const value=Object.freeze(statusCompute());
    statusMemo={at:nowMs,current:liveNow,value};
    return value;
  }
  function statusCompute(){try{

    const model=W._Ba?._Co?._Mo?.ins;

    const entry=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);

    const live=Number(W._C?._Mn?._Cn?.currentID);

    const current=Number.isFinite(live)&&live>0?live:entry;

    const stageCfg=W._ft?._h$?.ins?.getCfgByLv?.(model?.curLv);

    const expected=Number(stageCfg?.[0]);

    const type=Number(W._ft?._po?.ins?.getCfgById?.(current)?.[7]);

    const mission=W._Ba?._$a?._yo?.ins?.isInMission===true;

    // Observed Tian Quan sessions use type-35 combat maps whose scene is 35,
    // even though the stage cfg points to 2011 and the native mission flag
    // flips with every wave. This used to be a three-id whitelist
    // ([2992,2995,2996]); live instances are 2990/2999/1006/1007, so an
    // unlisted map reported OUTSIDE while the actor stood inside it: the far
    // ring never fought (empty scene, no cast) and the frozen-stage exit was
    // skipped (it requires inside). Recognise the instance structurally: a
    // type-35 map that the actor entered directly and that runs scene 35.
    const sceneNow=Number(W._Ba?._$a?.SceneUtil?.curScene);
    const observedStageMap=type===35&&current>0&&sceneNow===35&&(entry===current||W._Ba?._$a?.SceneUtil?.isCommonScene!==true);

    const actor=String(W.__KVPV_OWN_ACTOR_ID||W._Ba?._rJ?._O$?.ins?.actorId||'');

    const world=W._C?._Ba?.instance;

    const role=world?.getRole?.(Number(actor))??world?.getRole?.(actor);

    const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;

    const expectedOcc=Number(stageCfg&&W._ft?._h$?.ins?.occ?.(stageCfg,model?.curLv));

    const targetOcc=Number(target?.property?.get?.('occ'));

    let stageBossMatches=target?.isValid!==false&&Number(target?.property?.get?.('type'))===1&&
      expectedOcc>0&&targetOcc===expectedOcc;
    // Also detect the stage Boss on the field when combat.target is null or
    // temporarily pointing at a wave mob, so the 310 ring is never dropped
    // while the real Boss is alive on the map.
    if(!stageBossMatches&&expectedOcc>0&&typeof world?.getRoles==='function'){
      try{
        const raw=world.getRoles();
        const vals=raw?((raw instanceof Map)?Array.from(raw.values()):(Array.isArray(raw)?raw:Object.values(raw))):[];
        for(const r of vals){
          if(!r||typeof r!=='object'||r.isValid===false)continue;
          if(Number(r.property?.get?.('type'))!==1)continue;
          if(Number(r.property?.get?.('occ'))!==expectedOcc)continue;
          const hp=r.property?.get?.('hp');
          if(Array.isArray(hp)&&Number(hp[0])<=0)continue;
          stageBossMatches=true;break;
        }
      }catch(_){}
    }

    

    if(confirmedMap!==current)confirmedMap=null;
    const actorNow=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
    const owned=actorNow!==''&&actorNow===String(W.__KVPV_OWN_ACTOR_ID??'');
    if(lastStageProof&&(lastStageProof.map!==current||lastStageProof.actor!==actorNow||
       lastStageProof.occ!==expectedOcc||!mission))lastStageProof=null;
    const waveNow=Number(model?.curWare),neededNow=Number(stageCfg?.[2]);
    const waveInStage=Number.isFinite(waveNow)&&Number.isFinite(neededNow)&&
      neededNow>0&&waveNow<neededNow;
    if(mission&&owned&&stageBossMatches&&
       ((type===35&&sceneNow===35)||type===0)&&
       (waveInStage||confirmedMap===current)&&
       Number.isFinite(current)&&current>0){
      lastStageProof={map:current,actor:actorNow,occ:expectedOcc,at:Date.now()};
    }
    // An explicitly selected different Boss invalidates the proof immediately; only a null native target gets a brief grace.
    if(target&&(!stageBossMatches))lastStageProof=null;
    const briefNativeGap=!target&&!!lastStageProof&&mission&&owned&&Date.now()-lastStageProof.at<=PROOF_GRACE_MS;

    // Mission battles can expose a type-0 outer map while the selected monster
    // is exactly the stage Boss. Do not reject that native mission evidence.
    // Unlike type 35, do not latch common maps after the Boss disappears:
    // the native mission flag can remain true after returning to town.
    //
    // Live 2026-12-26 07:01 VN: overlay "Thien Quan 3/3 stack - trong map
    // 305" while the actor was on the Vua Server sea boss map fighting a
    // generic boss, and clicking the overlay was a no-op. Root: structural
    // proof (observedStageMap = any type-35 scene-35 map entered directly,
    // or mission+type1) classified ANY generic boss/mission map as Thien
    // Quan; maintain then waited for a stage-boss proof that could never
    // appear there, so entry never pressed. Inside now needs Thien-Quan-
    // specific proof: entry/live agreement plus (mission + stage boss occ),
    // a confirmed-map latch earned from that proof, our own recent entry
    // press landing on a non-common type-35 mission map (bossless first
    // wave), or the stage cfg map itself. Ring distance/stack/generic
    // mission never prove inside.
    const commonScene=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
    const entryAgrees=entry>0&&entry===current;
    // Live 2026-12-26 10:01: direct landed 2994/t0/mission/common,
    // no proof ever fired (type35/scene35/!common all false there),
    // pending rejected still_foreign and the window gave up on the
    // stage-cycle map itself. Our own pending entry landing in
    // mission on a 2990-2999 stage-cycle map is entry provenance;
    // mission+stage-boss on a type-0 outer map (comment above) is
    // stage-boss proof once the stack is consumed (wave<needed),
    // never at full stack where generic stages reuse the occ.
    const stageCycle=current>=2990&&current<=2999;
    // Live 2026-12-26 10:14 Abigail: "thay khong, no dien dao qua lai
    // kia" -- overlay flipped Tu Vuot <-> trong map 305 and the scene
    // flipped with it. Root: entryProvenance fired on the SAME map the
    // press was sent from (pending + mission + stage-cycle + repeat
    // intoSce=2011 while standing on generic 2994), latched
    // confirmedMap, verifiedInside confirmed/cleared the pending
    // press, then proof expired and entry pressed again -- one owner
    // fighting itself. Entry provenance now needs a real transition:
    // current !== the map the press/direct was sent from
    // (__KVPV_TQ_ENTRY_PENDING_FROM, published by 11 at every pending
    // site), or independent in-stage evidence (stack consumed,
    // wave<needed). Pending on the origin map at full stack is a
    // refused press, never inside; no FROM (stale/foreign pending)
    // fails closed the same way. Stage-boss proof is unaffected.
    const pendingFrom=Number(W.__KVPV_TQ_ENTRY_PENDING_FROM||0);
    const entryTransitioned=pendingFrom>0&&current!==pendingFrom;
    // Live 2026-12-26 10:22-10:24 build 9be5d255e343: click ->
    // direct x3 -> landed_stage_unverified:2991/t35 give-up att 3,
    // landing 2991/common/135, repeat:- (intoSce already updated to
    // the instance map), nativePanel disabled, range THIEN_QUAN.
    // The stage-cycle instance maps are exactly the maps the client
    // calls common with cfg type 35/135 (2999/t35 [common] 08:28,
    // 2996/common/135 08:09), so requiring !commonScene/type-0 made
    // entry provenance impossible on the real landing and every
    // pending entry rejected at 10s. Provenance is the pending
    // press + a real transition off the origin map + mission on a
    // stage-cycle map (any of its cfg types 0/35/135, common or
    // not), or a transition landing with intoSce still at the cfg
    // scene (2011) before the mission flag catches up. Same-map
    // pending at full stack stays refused (dien dao 10:14), and a
    // generic stage with no pending press still proves nothing.
    const entryProvenance=Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)&&
      ((mission&&(entryTransitioned||waveInStage)&&
        ((type===35&&sceneNow===35&&!commonScene)||
          (stageCycle&&(type===0||type===35||type===135))))||
       (entryTransitioned&&stageCycle&&expected>0&&entry===expected));
    // Live 2026-12-26 07:32 lava boss map and 07:34 tower stage
    // 10103 both read inside TQ. A stage-boss occ template is reused
    // by generic bosses/stages, so mission+occ alone -- even type-35
    // scene-35 -- is not proof while the stack sits full (curWare ===
    // needed, not yet consumed by a TQ entry). Inside a real TQ wave
    // curWare is below needed, or the map was already confirmed by
    // our entry press / an earlier in-stage wave. A first sighting
    // at full stack on a generic stage must not latch confirmedMap.
    const missionStageBoss=mission&&stageBossMatches&&
      ((type===35&&sceneNow===35)||type===0)&&
      (waveInStage||confirmedMap===current);
    // Direct rqEtScene(2011,1) leaves intoSce at the cfg scene 2011
    // while the instance map is 299x: entry provenance agrees via
    // the cfg map, not only entry===current.
    const entryOk=entryAgrees||(entryProvenance&&expected>0&&entry===expected);
    if(entryOk&&(missionStageBoss||entryProvenance))confirmedMap=current;
    const nativeStage=missionStageBoss||(mission&&confirmedMap===current)||briefNativeGap;
    const stageCfgMap=expected>0&&current===expected&&!commonScene&&
      (waveInStage||entryProvenance);
    const proof=!entryOk?null:missionStageBoss?'stage_boss':
      entryProvenance?'entry_press':
      (mission&&confirmedMap===current)?'confirmed_map':
      briefNativeGap?'native_gap':
      stageCfgMap?'stage_cfg_map':null;
    const proven=Number.isFinite(current)&&current>0&&entryOk&&
      (nativeStage||entryProvenance||stageCfgMap);

    const stamp=Date.now();
    if(proven&&owned){insideMap=current;insideAt=stamp;}
    // Bounded sticky: non-common instance maps earn a longer window than
    // the 8s grace, but never forever -- proof lost for over a minute on
    // the same map means the stage really ended (full-automation baseline:
    // a stuck "inside" latch must self-recover without a human).
    const stickyInside=!proven&&owned&&entryAgrees&&(type===35||(type===0&&stageCycle))&&current>0&&current===insideMap&&
      (stamp-insideAt<=INSIDE_GRACE_MS||
       (!commonScene&&stamp-insideAt<=60000));
    const inside=proven||stickyInside;

    return {inside,current,entry,expected,type,mission,observedStageMap,stageBossMatches,targetOcc,expectedOcc,briefNativeGap,stickyInside,proof:proven?proof:(stickyInside?'sticky':null),common:commonScene,entryProvenance,pendingFrom:pendingFrom||null,entryTransitioned,insideAgeMs:insideMap?Math.min(Math.max(0,stamp-insideAt),86400000):null,proofAgeMs:lastStageProof?Math.min(Math.max(0,Date.now()-lastStageProof.at),86400000):null};

  }catch(e){return {inside:false,error:String(e)};}}
__esmLocal1=status;


  W.KVPV_TQ_SCOPE=Object.freeze({inside:__captureESMFunction((__esmLocal2=(()=>status().inside)),"inside"),status});

})),""))();


}
export {getKVPV_TQ_SCOPE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_SCOPE(){return globalThis.KVPV_TQ_SCOPE;},
});