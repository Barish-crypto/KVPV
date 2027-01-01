/* ===== KVPV SRC =====
 * Xác định map ải Thiên Quan thật đang đứng, không chỉ quái đang chọn.
 */

export function call_KVPV_TQ_SCOPE_inside(...args){const target=globalThis.KVPV_TQ_SCOPE;const fn=target?.inside;if(typeof fn!=='function')throw Error("KVPV_TQ_SCOPE.inside is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_SCOPE_status(...args){const target=globalThis.KVPV_TQ_SCOPE;const fn=target?.status;if(typeof fn!=='function')throw Error("KVPV_TQ_SCOPE.status is not available");return Reflect.apply(fn,target,args);}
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
(__captureESMFunction((__esmLocal0=(() => {
  const W=window;
  const PROOF_GRACE_MS=5000;
  const INSIDE_GRACE_MS=8000;
  const STICKY_INSIDE_MS=60000;
  const AGE_CAP_MS=86400000;

  let confirmedMap=null;
  // Persistent TQ stage-cycle session latch (map + curLv): once a real TQ
  // proof fires on a 2990-2999 instance map, keep inside true through the
  // mission-flag flicker between waves and after the 30s pending window
  // expires. Cleared immediately on any real map/level change.
  let stageSession=null;
  let lastStageProof=null;
  // Cờ mission native lật giữa các wave trong khi actor vẫn ở nguyên map
  // instance type-35. Chốt map instance đã chứng minh trong cửa sổ ngắn có
  // trần, thay vì tin một mẫu duy nhất; đổi map thật thì mất hiệu lực ngay.
  let insideMap=0,insideAt=0;

  // bosslessTq()/inside() hỏi hàm này trong vòng quét cast, mà quét getRoles
  // tìm boss ải là phần đắt. Memo 25ms, đổi map vẫn mất hiệu lực qua current.
  const statusMemo={at:0,current:-1,value:null};
  const boundedAge=age=>age<0?0:age>AGE_CAP_MS?AGE_CAP_MS:age;
  const isStageBoss=(role,expectedOcc)=>{
    if(!role||typeof role!=='object'||role.isValid===false)return false;
    const prop=role.property;
    if(Number(prop?.get?.('type'))!==1||Number(prop?.get?.('occ'))!==expectedOcc)return false;
    const hp=prop?.get?.('hp');
    return !(Array.isArray(hp)&&Number(hp[0])<=0);
  };

  function status(){
    const liveNow=Number(W._C?._Mn?._Cn?.currentID);
    const nowMs=Date.now();
    if(statusMemo.value&&nowMs-statusMemo.at>=0&&nowMs-statusMemo.at<25&&statusMemo.current===liveNow)
      return statusMemo.value;
    // Freeze: object memo được đưa cho mọi caller trong 25ms; một caller sửa
    // nó (st.inside=...) sẽ làm bẩn mọi cổng scope.
    const value=Object.freeze(statusCompute(nowMs,liveNow));
    statusMemo.at=nowMs;
    statusMemo.current=liveNow;
    statusMemo.value=value;
    return value;
  }

  function statusCompute(stamp,live){try{
    const ba=W._Ba;
    const sceneRoot=ba?._$a;
    const yo=sceneRoot?._yo?.ins;
    const sceneUtil=sceneRoot?.SceneUtil;
    const model=ba?._Co?._Mo?.ins;
    const curLv=model?.curLv;
    const sceneNow=Number(sceneUtil?.curScene);
    const entry=Number(yo?.intoSce?.[0]);
    const current=Number.isFinite(live)&&live>0?live:entry;
    const stageIns=W._ft?._h$?.ins;
    const stageCfg=stageIns?.getCfgByLv?.(curLv);
    const expected=Number(stageCfg?.[0]);
    const type=Number(W._ft?._po?.ins?.getCfgById?.(current)?.[7]);
    const mission=yo?.isInMission===true;
    const nonCommon=sceneUtil?.isCommonScene!==true;

    // Phiên Thiên Quan thật dùng map chiến đấu type-35 chạy scene 35, dù cfg
    // ải chỉ về 2011 và cờ mission lật theo wave. Nhận diện instance theo cấu
    // trúc thay vì whitelist id: map type-35 actor vào thẳng, đang chạy scene 35.
    const observedStageMap=type===35&&current>0&&Number(sceneUtil?.curScene)===35&&
      (entry===current||nonCommon);

    const nativeActor=ba?._rJ?._O$?.ins?.actorId;
    const actorNow=String(nativeActor??'');
    const ownActor=W.__KVPV_OWN_ACTOR_ID;
    const actor=String(ownActor||nativeActor||'');
    const owned=actorNow!==''&&actorNow===String(ownActor??'');
    const world=W._C?._Ba?.instance;
    const role=world?.getRole?.(Number(actor))??world?.getRole?.(actor);
    const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;
    const expectedOcc=Number(stageCfg&&stageIns?.occ?.(stageCfg,curLv));
    const targetProp=target?.property;
    const targetOcc=Number(targetProp?.get?.('occ'));
    let stageBossMatches=target?.isValid!==false&&
      Number(targetProp?.get?.('type'))===1&&expectedOcc>0&&targetOcc===expectedOcc;
    // Tìm boss ải trên sân khi combat.target rỗng hoặc đang chỉ quái wave, để
    // vòng 310 không bị thả khi boss thật còn sống. Chỉ quét trong ngữ cảnh
    // mission/type-35: ngoài đó bằng chứng boss không nuôi cổng inside nào,
    // mà quét getRoles mỗi 25ms trên map thường là chi phí thuần.
    if(!stageBossMatches&&expectedOcc>0&&(mission||type===35)&&
       typeof world?.getRoles==='function'){
      try{
        const raw=world.getRoles();
        if(raw instanceof Map){
          for(const r of raw.values())if(isStageBoss(r,expectedOcc)){stageBossMatches=true;break;}
        }else if(Array.isArray(raw)){
          for(const r of raw)if(isStageBoss(r,expectedOcc)){stageBossMatches=true;break;}
        }else if(raw){
          for(const key in raw)
            if(Object.hasOwn(raw,key)&&isStageBoss(raw[key],expectedOcc)){stageBossMatches=true;break;}
        }
      }catch(_){}
    }

    if(confirmedMap!==current)confirmedMap=null;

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
    // 310" while the actor was on the Vua Server sea boss map fighting a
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
    // kia" -- overlay flipped Tu Vuot <-> trong map 310 and the scene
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
    const curLvNow=Number(model?.curLv);
    const stageCycleShape=stageCycle&&(type===0||type===35||type===135);
    // Live 2026-12-29 21:06-21:20: after a failed rqEtScene(live,1) reset the
    // client's intoSce[0] points at the 299x instance map instead of 2011 and
    // the mission flag drops between waves, so repeatEntryState/entryAgrees
    // no longer proved inside -> FAR_SCOPE OUTSIDE -> no 310 ring -> the actor
    // hugged mobs at 16..97 and died repeatedly. That flicker is covered by
    // the confirmedMap/stageSession latch earned from a real proof (below),
    // NOT by the stage config alone: cfg 2011 is the active stage config on
    // every map, so stageCycleShape+cfg2011 also matches generic 2990-2999
    // boss/stage maps at full stack (live 2026-12-26 07:01/07:32/07:34,
    // tq-inside-proof). tqStageConfig stays a diagnostic field only; it must
    // never prove inside by itself.
    const tqStageConfig=stageCycleShape&&expected===2011;
    const pendingActive=Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0);
    // intoSce still points at the cfg stage map (2011) while the live map is
    // a 299x stage-cycle map: the client calls it common, mission flickers
    // off between waves, and challenge/direct answers 'mapId:2011 is repeat'.
    const repeatEntryState=stageCycleShape&&expected>0&&entry===expected&&entry!==current;
    if(stageSession&&(stageSession.map!==current||stageSession.lv!==curLvNow))stageSession=null;
    const sessionInside=!!stageSession&&stageSession.map===current&&stageSession.lv===curLvNow;
    const entryProvenance=
      (pendingActive&&
        ((mission&&(entryTransitioned||waveInStage)&&
          ((type===35&&sceneNow===35&&!commonScene)||
            (stageCycle&&(type===0||type===35||type===135))))||
         (entryTransitioned&&stageCycle&&expected>0&&entry===expected)||
         // 2026-12-29 live 2999/t35 [common]: mission flag drops between TQ
         // waves while the client calls the stage-cycle map common. Our own
         // pending press + consumed stack (wave<needed) is in-stage evidence.
         (stageCycleShape&&waveInStage&&
          (entryTransitioned||entry===current||(expected>0&&entry===expected)))))||
      // intoSce still at cfg 2011 on a 299x map is repeat state, not proof:
      // standing on the generic origin map at full stack reads exactly like
      // that (dien dao 2026-12-26 10:14). It only corroborates a latch
      // earned from a real proof, or in-stage evidence (stack consumed).
      (repeatEntryState&&(waveInStage||sessionInside||confirmedMap===current))||
      (stageCycleShape&&waveInStage&&entry!==current&&mission);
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
      (waveInStage||confirmedMap===current||sessionInside);
    // Direct rqEtScene(2011,1) leaves intoSce at the cfg scene 2011
    // while the instance map is 299x: entry provenance agrees via
    // the cfg map, not only entry===current.
    // 2026-12-29 live: direct rqEtScene(2011,1) landed on instance maps
    // 2993/2995 type-35 [common] with entryProvenance=true, but
    // entry=2011 !== expected (stage occ), so entryOk stayed false and
    // proof=null -> KVPV_FAR_SCOPE not_far_ring_scope -> no 310 ring,
    // actor fought mobs at 16..72 and died. Accept entryProvenance
    // itself as entryOk on a stage-cycle 2990-2999 instance map.
    const entryOk=entryAgrees||(entryProvenance&&(stageCycle||(expected>0&&entry===expected)));
    if(entryOk&&(missionStageBoss||entryProvenance))confirmedMap=current;
    // A stage-cycle map confirmed by a real TQ proof keeps its inside latch
    // while the native mission flag flickers off between waves and after the
    // pending window expires (same map+level); any real map/level change
    // clears confirmedMap/stageSession above.
    const confirmedStage=(confirmedMap===current||sessionInside)&&stageCycleShape&&
      (entryAgrees||(expected>0&&entry===expected)||repeatEntryState);
    const entryOkFinal=entryOk||confirmedStage;
    const nativeStage=missionStageBoss||(mission&&confirmedMap===current)||confirmedStage||sessionInside||briefNativeGap;
    const stageCfgMap=expected>0&&current===expected&&!commonScene&&
      (waveInStage||entryProvenance);
    const proof=!entryOkFinal?null:missionStageBoss?'stage_boss':
      entryProvenance?'entry_press':
      (mission&&confirmedMap===current)?'confirmed_map':
      (confirmedStage||sessionInside)?'confirmed_map':
      briefNativeGap?'native_gap':
      stageCfgMap?'stage_cfg_map':null;
    const proven=Number.isFinite(current)&&current>0&&entryOkFinal&&
      (nativeStage||entryProvenance||stageCfgMap);
    if(proven&&owned&&stageCycleShape)stageSession={map:current,lv:curLvNow,at:Date.now()};
    const proofReason=!owned?'not_owned':!(current>0)?'no_current':proven?(proof||'proven'):
      !entryOkFinal?'entry_not_ok':(!missionStageBoss&&!entryProvenance&&!stageCfgMap)?'no_stage_proof':'native_stage_false';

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

    return {inside,current,entry,expected,type,mission,observedStageMap,stageBossMatches,targetOcc,expectedOcc,briefNativeGap,stickyInside,proof:proven?proof:(stickyInside?'sticky':null),proofReason,stageCycle:stageCycleShape,tqStageConfig,waveInStage,repeatEntryState,stageSession:sessionInside,common:commonScene,entryProvenance,pendingFrom:pendingFrom||null,entryTransitioned,insideAgeMs:insideMap?Math.min(Math.max(0,stamp-insideAt),86400000):null,proofAgeMs:lastStageProof?Math.min(Math.max(0,Date.now()-lastStageProof.at),86400000):null};

  }catch(e){return {inside:false,error:String(e)};}}
  __esmLocal1=status;

  W.KVPV_TQ_SCOPE=Object.freeze({
    inside:__captureESMFunction((__esmLocal2=(()=>status().inside)),"inside"),
    status,
  });
})),""))();
}
export {getKVPV_TQ_SCOPE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_SCOPE(){return globalThis.KVPV_TQ_SCOPE;},
});
