/* ===== KVPV SRC =====
 * Thần Thú Đảo. KVPV_BEAST_ISLAND.
 * Scene 49 là tầng 2: Phượng Huyết, Long Phách và boss. Scene 48 là map vô hạn 3 boss.
 * handleInfinite khi còn boss sống thì infiniteFight và bossCombatOcc để basicBossTick đánh. Một lượt scene 48 là chu kỳ 3 giờ: chỉ thoát sau khi hạ đủ 3 boss.
 * basicCombatReady nhận scene 48 chỉ khi infiniteFight, còn lại scene 49. Đánh bằng bộ skill chung, đứng 310, setTarget khi target combat khác boss.
 * hold() sự kiện: chưa vào 48/49 thì nhả lease và chờ. Đang ở trong và phase opening thì rqEtScene(0) tối đa một lần mỗi 15 giây. Trong 5 phút dẫn trước giờ mở, nếu đã ở trong map thì vẫn làm tiếp.
 * Engine daily không tự vào scene 48 khi handlesInfinite() đã true.
 * Bảng Thần Thú đi theo notify 6304, 6305 và 6306, rồi gọi tick sau khi game ghi xong.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo: trạng thái S, quota, snapshot
 *   2. Đảo vô hạn: mốc chờ boss, hoàn thành ngày
 *   3. Xử lý đảo vô hạn (handleInfinite)
 *   4. Hook native + giữ chỗ (installGuards, reserve, refresh, exit)
 *   5. Vòng chính tick
 *   6. Boss level + basicBossTick
 *   7. Chẩn đoán + status
 *   8. Bảng Thần Thú + watchThanThu
 *   9. stop / start
 *   10. KVPV_BEAST_ISLAND + api công khai
 */
import {getKVPV_BEAST_ISLAND as __getKVPV0,getKVPV_CONFIRM_POPUPS as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_DAILY_CLOCK as __getKVPV3,getKVPV_ENTRY_POLICY as __getKVPV4,getKVPV_EVENT_PRIORITY as __getKVPV5,getKVPV_RED_DOT as __getKVPV8,getKVPV_RED_DOT_MODULE as __getKVPV9,getKVPV_V1 as __getKVPV10} from '../api.mjs';
export function call_KVPV_BEAST_ISLAND_start(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_stop(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_sync(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_basicCombatReady(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["basicCombatReady"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.basicCombatReady is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_setBossLevel(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["setBossLevel"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.setBossLevel is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_handlesInfinite(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["handlesInfinite"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.handlesInfinite is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND_status(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BEAST_ISLAND__handoff(...args){const target=globalThis["KVPV_BEAST_ISLAND"];const fn=globalThis["KVPV_BEAST_ISLAND"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_BEAST_ISLAND._handoff is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
let __esmLocal48;
let __esmLocal49;
let __esmLocal50;
let __esmLocal51;
let __esmLocal52;
let __esmLocal53;
let __esmLocal54;
let __esmLocal55;
let __esmLocal56;
let __esmLocal57;
let __esmLocal58;
let __esmLocal59;
let __esmLocal60;
let __esmLocal61;
let __esmLocal62;
let __esmLocal63;
let __esmLocal64;
let __esmLocal65;
let __esmLocal66;
let __esmLocal67;
let __esmLocal68;
let __esmLocal69;
let __esmLocal70;
export {__esmLocal0 as local_anonymous_9_1_0};
export {__esmLocal1 as local_dayKey_1};
export {__esmLocal2 as local_bossLayer_2};
export {__esmLocal3 as local_model_3};
export {__esmLocal4 as local_cfg_4};
export {__esmLocal5 as local_user_5};
export {__esmLocal6 as local_rpc_6};
export {__esmLocal7 as local_arb_7};
export {__esmLocal8 as local_owned_8};
export {__esmLocal9 as local_norm_9};
export {__esmLocal10 as local_snapshot_10};
export {__esmLocal11 as local_anonymous_66_37_11};
export {__esmLocal12 as local_anonymous_66_64_12};
export {__esmLocal13 as local_anonymous_68_15_13};
export {__esmLocal14 as local_anonymous_68_60_14};
export {__esmLocal15 as local_anonymous_69_48_15};
export {__esmLocal16 as local_anonymous_70_33_16};
export {__esmLocal17 as local_anonymous_73_30_17};
export {__esmLocal18 as local_anonymous_73_62_18};
export {__esmLocal19 as local_anonymous_79_42_19};
export {__esmLocal20 as local_anonymous_81_28_20};
export {__esmLocal21 as local_anonymous_83_29_21};
export {__esmLocal22 as local_anonymous_85_28_22};
export {__esmLocal23 as local_quota_23};
export {__esmLocal24 as local_infiniteData_24};
export {__esmLocal25 as local_anonymous_111_89_25};
export {__esmLocal26 as local_anonymous_117_43_26};
export {__esmLocal27 as local_anonymous_117_96_27};
export {__esmLocal28 as local_anonymous_121_73_28};
export {__esmLocal29 as local_infiniteDoneToday_29};
export {__esmLocal30 as local_completeInfinite_30};
export {__esmLocal31 as local_handleInfinite_31};
export {__esmLocal32 as local_anonymous_167_37_32};
export {__esmLocal33 as local_anonymous_185_28_33};
export {__esmLocal34 as local_anonymous_213_26_34};
export {__esmLocal35 as local_anonymous_219_49_35};
export {__esmLocal36 as local_hook_36};
export {__esmLocal37 as local_wrapped_37};
export {__esmLocal38 as local_installGuards_38};
export {__esmLocal39 as local_anonymous_239_31_39};
export {__esmLocal40 as local_anonymous_241_27_40};
export {__esmLocal41 as local_anonymous_243_49_41};
export {__esmLocal42 as local_anonymous_245_21_42};
export {__esmLocal43 as local_anonymous_251_44_43};
export {__esmLocal44 as local_release_44};
export {__esmLocal45 as local_reserve_45};
export {__esmLocal46 as local_refresh_46};
export {__esmLocal47 as local_exit_47};
export {__esmLocal48 as local_tick_48};
export {__esmLocal49 as local_anonymous_323_50_49};
export {__esmLocal50 as local_anonymous_329_50_50};
export {__esmLocal51 as local_anonymous_346_100_51};
export {__esmLocal52 as local_anonymous_360_33_52};
export {__esmLocal53 as local_anonymous_364_40_53};
export {__esmLocal54 as local_anonymous_392_25_54};
export {__esmLocal55 as local_anonymous_394_28_55};
export {__esmLocal56 as local_setBossLevel_56};
export {__esmLocal57 as local_basicCombatReady_57};
export {__esmLocal58 as local_component_58};
export {__esmLocal59 as local_rolePos_59};
export {__esmLocal60 as local_releaseBasicGuard_60};
export {__esmLocal61 as local_installBasicGuard_61};
export {__esmLocal62 as local_wrap_62};
export {__esmLocal63 as local_basicBossTick_63};
export {__esmLocal64 as local_anonymous_490_145_64};
export {__esmLocal65 as local_status_65};
export {__esmLocal66 as local_stop_66};
export {__esmLocal67 as local_start_67};
export {__esmLocal68 as local_anonymous_555_88_68};
export {__esmLocal69 as local_handlesInfinite_69};
export {__esmLocal70 as local__handoff_70};
/* ---- [1] Khởi tạo: trạng thái S, quota, snapshot ---- */
export function initialize(){








(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,carry=__getKVPV0()?._handoff?.();__getKVPV0()?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const tag='beast-island-2';

  const limits=Object.freeze({phoenix:20,dragon:2,boss:3});
  // Scene 48 is a 3-hour cycle: one entry per cycle, and the run only ends
  // after all three bosses are dead. Scene 49 now farms level-900 bosses only:
  // each kill, and each Long Phách collection, needs a 2-hour respawn wait.
  // The 60s value below is only the in-map trial timeout before giving up and
  // leaving to wait, never the respawn window itself.
  const INFINITE_CYCLE_MS=3*3600000,LONG_PHACH_TRIAL_MS=60000,
    LONG_PHACH_RESPAWN_MS=2*3600000,BOSS_RESPAWN_MS=2*3600000;

  const mainActor=actor===String(__getKVPV2()?.config?.tinhThanMainId||actor||'');
  const BOSS_LEVELS=new Set([500,700,750,800,850,900]);

  // Boss level is per account: the main actor kills the lv900 row, the clone
  // only the lv800 row (persisted as KVPV_BEAST_BOSS_OVERRIDE_<actor> by
  // setBossLevel, so it survives reloads). Native quota is 3 kills and only one
  // row exists per level, so each kill exits the map and waits the 2h respawn
  // before the next entry. The fallback order never mixes levels.
  const bossOrder=[900,900,900];

  const infiniteKey='KVPV_BEAST_INFINITE_AT_'+actor;
  const longPhachKey='KVPV_BEAST_LONG_PHACH_AT_'+actor;
  const bossRespawnKey='KVPV_BEAST_BOSS900_RESPAWN_AT_'+actor;

  const dayKey=__captureESMFunction((__esmLocal1=(()=>__getKVPV3()?.key?.()||new Date(Date.now()+2*3600000).toISOString().slice(0,10))),"dayKey");

  const bossLayer=__captureESMFunction((__esmLocal2=(()=>bossLevel===500?1:2)),"bossLayer");

  let bossLevel=bossOrder[0],manualBossLevel=null;

  try{const saved=Number(W.localStorage?.getItem('KVPV_BEAST_BOSS_OVERRIDE_'+actor));if(BOSS_LEVELS.has(saved))manualBossLevel=saved;}catch(_){}

  if(carry?.actor===actor&&Number.isFinite(carry.manualBossLevel))manualBossLevel=carry.manualBossLevel;

  // Keep the reported order honest: an account pinned to lv800 must not claim
  // bossOrder=[900,900,900] while bossLevel says 800.
  if(manualBossLevel!==null)bossOrder.fill(manualBossLevel);

  const S={enabled:true,timer:null,lease:false,phase:'WAITING',reason:'starting',lastError:'',

    lastRefresh:-Infinity,lastEntry:-Infinity,lastAction:-Infinity,lastTableHook:-Infinity,tableHook:false,idleSince:null,action:'',bossCombatOcc:null,infiniteFight:false,eventExitAt:0,stageAuto:null,hooks:[],bossTrialAt:0,bossQuotaSeen:null,bossFailures:0,bossCandidates:[],manualInside:false,manualInsideSince:0,bossWanted:0,bossMismatch:false,bossMismatchCount:0,bossMismatchKey:'',bossMismatchSince:0,bossAdaptedLevel:0,bossAdaptedDay:0,
    bossRespawnPending:false,lastBossTargetLevel:0,exitTries:0,exitGaveUp:false,deadSince:0,
    infinite:{witnessed:{},defeated:{},diedAt:{},unseenAt:{},selected:null,lastSelectAt:0,donePending:false,exitAttempts:0,exitAt:0,blockedAt:0,gaveUp:false,entryMarked:false}};

  if(carry?.actor===actor&&Number.isFinite(carry.lastEntry))S.lastEntry=carry.lastEntry;

  if(carry?.actor===actor&&carry.infinite&&typeof carry.infinite==='object')S.infinite=carry.infinite;
  // A handoff from an older build carries the old shape, so heal every field the
  // infinite policy now relies on. Without this, a live bundle swap would throw
  // on `state.unseenAt[key]` and park the module at reason='error'.
  {
    const inf=S.infinite;
    for(const key of ['witnessed','defeated','diedAt','unseenAt'])
      if(!inf[key]||typeof inf[key]!=='object'||Array.isArray(inf[key]))inf[key]={};
    for(const key of ['lastSelectAt','exitAttempts','exitAt','blockedAt'])
      if(!Number.isFinite(Number(inf[key])))inf[key]=0;
    inf.donePending=inf.donePending===true;
    inf.gaveUp=inf.gaveUp===true;
    inf.entryMarked=inf.entryMarked===true||storedAt(infiniteKey)>0;
  }

  const model=__captureESMFunction((__esmLocal3=(()=>W._Ba?._dP?._P5t?.ins)),"model"), cfg=__captureESMFunction((__esmLocal4=(()=>W._ft?._gci?.ins)),"cfg");

  const user=__captureESMFunction((__esmLocal5=(()=>W._Ba?._rJ?._O$?.ins)),"user"), rpc=__captureESMFunction((__esmLocal6=(()=>W._Ba?._sst?._Cht?.inst)),"rpc");

  const arb=__captureESMFunction((__esmLocal7=(()=>W.KVPV?.core?.scene)),"arb");

  const owned=__captureESMFunction((__esmLocal8=(()=>!!actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
  // The red-dot gate is stateful. A cached value captured at install time can
  // keep re-entry blocked forever after the red dot clears mid-session.
  function redDotBlocksProgression(){
    const redDots=__getKVPV9();
    return typeof redDots?.blocksProgressionAfterWait==='function'?
      redDots.blocksProgressionAfterWait()===true:redDots?.blocksProgression?.()===true;
  }

  const NORM_RE=/[\u0300-\u036f]/g;
  let normIn,normOut='';
  const norm=__captureESMFunction((__esmLocal9=(x=>{if(x===normIn)return normOut;normIn=x;
    return normOut=String(x||'').normalize('NFD').replace(NORM_RE,'').toLowerCase();})),"norm");
  // Boss row level by occ id is static cfg; memoize finite hits only, so a
  // not-yet-loaded cfg (NaN) is retried next snapshot instead of sticking.
  const bossLevelByOcc=new Map();
  function quota(m,known,row,cap,kind,rawBossUsed){
    const used=known&&row?Number(kind===1?rawBossUsed:m?.getNpcCollectionNum?.(row[4])):NaN;
    const max=row?Number(kind===1?m?.getMAMaxPsNum?.():m?.getNpcCollectionMaxNum?.(row[4])):NaN;
    const valid=known&&!!row&&Number.isFinite(used)&&used>=0&&Number.isFinite(max)&&max>0;
    // Native max is authoritative (boss cfg 232003 via getMAMaxPsNum,
    // collection max via getNpcCollectionMaxNum): a hard bot cap goes
    // stale when the game retunes quotas. Cap is only the fallback
    // display limit while native data is not yet valid.
    return {row,used,max,limit:valid?max:cap,remaining:valid?Math.max(0,max-used):null};
  }
__esmLocal23=quota;

  function snapshot(){

    const m=model(),c=cfg(),rows=c?.getMABosss?.(2)||[];

    const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);

    const type=Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7]??W._Ba?._$a?.SceneUtil?.curScene);

    const bossRows=[...(c?.getMABosss?.(1)||[]),...rows];

    const candidates=bossRows.filter(__captureESMFunction((__esmLocal11=(r=>Number(r?.[3])===1)),"")).map(__captureESMFunction((__esmLocal12=(row=>{
      let level=bossLevelByOcc.get(row[4]);
      if(level===undefined){level=Number(W._ft?._tY?.ins?.getCfgById?.(row[4])?.[6]);
        if(Number.isFinite(level)&&level>0)bossLevelByOcc.set(row[4],level);}
      return {row,level};
    })),"")).filter(__captureESMFunction((__esmLocal13=(x=>Number.isFinite(x.level)&&x.level>0)),"")).sort(__captureESMFunction((__esmLocal14=((a,b)=>a.level-b.level)),""));
    // Candidates are level-sorted, so unique levels are adjacent duplicates.
    const dedupeLevels=__captureESMFunction((__esmLocal15=(list=>{const out=[];
      for(const x of list)if(out[out.length-1]!==x.level)out.push(x.level);return out;})),"");
    S.bossCandidates=dedupeLevels(candidates);
    const layer=bossLayer();
    const pool=candidates.filter(__captureESMFunction((__esmLocal16=(x=>Number(x.row[1])===layer)),""));
    const rawUsed=Number(m?.getMACurPsNum?.()),used=rawUsed||0;
    const wanted=manualBossLevel??(S.bossAdaptedLevel||bossOrder[Math.min(used,bossOrder.length-1)]);
    const preferred=pool.find(__captureESMFunction((__esmLocal17=(x=>x.level===wanted)),""))||pool.find(__captureESMFunction((__esmLocal18=(x=>x.level>wanted)),""))||pool[0];
    const boss=preferred?.row;
    if(preferred)bossLevel=preferred.level;
    // Fallback to a different boss level must never be silent: expose
    // wanted vs actual and count each distinct mismatch once.
    S.bossWanted=wanted;S.bossMismatch=!!preferred&&preferred.level!==wanted;
    const mismatchKey=S.bossMismatch?wanted+'/'+preferred.level:'';
    if(mismatchKey&&mismatchKey!==S.bossMismatchKey){S.bossMismatchCount++;S.bossMismatchSince=Date.now();}
    if(!mismatchKey)S.bossMismatchSince=0;
    S.bossMismatchKey=mismatchKey;
    // Same mismatch for 30s: the wanted row is not coming back this
    // session, adopt the actual level instead of only counting it.
    // Adapted level expires at the 05:00 VN game-day reset: a new day
    // retries the wanted row instead of staying adapted forever.
    const gameDay=Math.floor((Date.now()+2*3600000)/86400000);
    if(S.bossAdaptedLevel&&S.bossAdaptedDay!==gameDay){S.bossAdaptedLevel=0;S.bossAdaptedDay=0;}
    if(mismatchKey&&manualBossLevel==null&&Date.now()-S.bossMismatchSince>=30000){
      S.bossAdaptedLevel=preferred.level;S.bossAdaptedDay=gameDay;}

    // Scene ID and native configured map IDs are authoritative even if
    // the floor model has not synchronized after a manual teleport.
    const inside=type===49&&bossRows.some(__captureESMFunction((__esmLocal19=(r=>{const l=Number(r?.[1]);
      return Number(r?.[0])===map&&(l===1||l===2);})),""));

    const isNode=__captureESMFunction((__esmLocal20=(r=>r[3]===2)),"");

    const phoenix=rows.find(__captureESMFunction((__esmLocal21=(r=>isNode(r)&&norm(W._ft?._Xpt?.ins?.getCfgById?.(r[4])?.[4]).includes('phuong huyet'))),""));

    const dragonOcc=Number(m?.dragonOcc);
    const dragon=rows.find(__captureESMFunction((__esmLocal22=(r=>isNode(r)&&Number(r[4])===dragonOcc)),""));

    const known=Array.isArray(m?._c_a)&&Number.isFinite(Number(m._c_a[0]))&&Array.isArray(m._c_a[1]);

    // A temporarily missing Long Phách row must not freeze Phượng Huyết:
    // treat it as already satisfied so the crystal path can continue.
    const dragonQuota=dragon?quota(m,known,dragon,limits.dragon,2):
      {row:null,used:0,max:limits.dragon,limit:limits.dragon,remaining:0};
    return {map,type,inside,known,phoenix:quota(m,known,phoenix,limits.phoenix,2),dragon:dragonQuota,boss:quota(m,known,boss,limits.boss,1,rawUsed)};

  }
__esmLocal10=snapshot;


  

  

/* ---- [2] Đảo vô hạn: mốc chờ boss, hoàn thành ngày ---- */
  function infiniteData(scene){

    const m=model(),c=cfg(),rows=m?.getSingleBossInfoArr?.()||[];

    // tick already probed map/type in snapshot() with the same formula.
    const map=scene?scene.map:Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);

    const type=scene?scene.type:Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7]??W._Ba?._$a?.SceneUtil?.curScene);

    const rowOf=__captureESMFunction((__esmLocal26=(x=>({area:x?.[0],id:x?.[1],rawState:x?.[2]}))),"");
    const rowOk=__captureESMFunction((__esmLocal27=(x=>x.area!=null&&x.id!=null)),"");
    const areaKey=__captureESMFunction((__esmLocal28=(x=>String(x.area))),"");
    const all=[],areas=new Set();
    if(Array.isArray(rows))for(const raw of rows){const x=rowOf(raw);
      if(rowOk(x)){all.push(x);areas.add(areaKey(x));}}

    // SceneUtil.curScene can lag behind a floor-2 teleport; the authoritative
    // map config type must be the only scene-48 authority.
    const inside=type===48;

    return {m,c,all,map,inside,valid:all.length===3&&areas.size===3};

  }
__esmLocal24=infiniteData;


  function storedAt(key){try{const n=Number(W.localStorage?.getItem(key));return Number.isFinite(n)&&n>0?n:0;}catch(_){return 0;}}
  function infiniteCycle(now=Date.now()){
    const last=storedAt(infiniteKey),next=last?last+INFINITE_CYCLE_MS:0;
    return {lastEntryAt:last||null,nextEntryAt:next||null,remainingMs:next?Math.max(0,next-now):0,ready:!next||now>=next,cooldownHours:3};
  }
  function markInfiniteEntry(now){try{W.localStorage?.setItem(infiniteKey,String(now));}catch(_){}}
  // A manual teleport into scene 48 also spends the 3-hour cycle. Mark it once
  // on first sight; never overwrite an existing timestamp while still inside,
  // otherwise a long run would keep pushing its own cooldown forward.
  function ensureInfiniteMark(now){
    const state=S.infinite;state.entryAcked=true;
    if(state.entryMarked)return;
    if(!storedAt(infiniteKey))markInfiniteEntry(now);
    state.entryMarked=true;
  }
  function longPhachWindow(now=Date.now()){
    const until=storedAt(longPhachKey);
    return {waitUntil:until||null,remainingMs:until?Math.max(0,until-now):0,ready:!until||now>=until,retryMs:LONG_PHACH_RESPAWN_MS};
  }
  // null = storage state unknown this instance; clear once, then only after
  // a mark, instead of removeItem on every tick while quota sits at zero.
  let longPhachWaitArmed=null,bossRespawnWaitArmed=null;
  function markLongPhachWait(now){longPhachWaitArmed=true;try{W.localStorage?.setItem(longPhachKey,String(now+LONG_PHACH_RESPAWN_MS));}catch(_){}}
  function clearLongPhachWait(){if(longPhachWaitArmed===false)return;longPhachWaitArmed=false;try{W.localStorage?.removeItem(longPhachKey);}catch(_){}}
  function bossRespawnWindow(now=Date.now()){
    const until=storedAt(bossRespawnKey);
    return {waitUntil:until||null,remainingMs:until?Math.max(0,until-now):0,ready:!until||now>=until,retryMs:BOSS_RESPAWN_MS};
  }
  function markBossRespawnWait(now){bossRespawnWaitArmed=true;try{W.localStorage?.setItem(bossRespawnKey,String(now+BOSS_RESPAWN_MS));}catch(_){}}
  function clearBossRespawnWait(){if(bossRespawnWaitArmed===false)return;bossRespawnWaitArmed=false;try{W.localStorage?.removeItem(bossRespawnKey);}catch(_){}}
  // Kept as a status alias for older dashboards; the real gate is the 3-hour cycle.
  function infiniteDoneToday(cycle){return !(cycle||infiniteCycle()).ready;}
__esmLocal29=infiniteDoneToday;


  // Bounded exit policy for the infinite run. `exit()` only ever fired once:
  // if rqEtScene(0) was throttled or rejected, the module returned early on
  // every tick with `three_infinite_bosses_dead_waiting_exit`, kept the scene
  // lease, and the whole daily queue sat behind it for the rest of the day.
  const INFINITE_EXIT_RETRY_MS=8000,INFINITE_EXIT_MAX_TRIES=8,INFINITE_EXIT_CONFIRM_MS=3000;
  const INFINITE_UNSEEN_GRACE_MS=6000,INFINITE_BLOCK_MAX_MS=90000,INFINITE_ENTRY_BACKOFF_MS=5000;

  function completeInfinite(){

    const state=S.infinite;

    state.donePending=true;state.exitAttempts=0;state.exitAt=0;S.reason='three_infinite_bosses_dead_waiting_exit';

    if(S.phase!=='EXITING')exit('infinite_three_bosses_dead');

  }
__esmLocal30=completeInfinite;


/* ---- [3] Xử lý đảo vô hạn (handleInfinite) ---- */
  function handleInfinite(now,scene){

    const q=infiniteData(scene),state=S.infinite;

    if(!q.m||!q.c)return false;

    const daily=__getKVPV2();
    if(daily?.quickState?.()?.job==='thanthu')daily?.delegateThanThu?.();

    if(!q.inside&&state.donePending){

      // Already outside scene 48, so the run is over. `isCommonScene` only
      // confirms the switch landed; waiting for it forever is what froze the
      // module when the native scene change never reported back.
      const confirmed=W._Ba?._$a?.SceneUtil?.isCommonScene===true;

      if(!state.exitAt)state.exitAt=now;

      if(confirmed||now-state.exitAt>=INFINITE_EXIT_CONFIRM_MS){

        state.donePending=false;state.exitAt=0;state.exitAttempts=0;
        release();S.phase='WAITING';
        S.reason=confirmed?'infinite_complete_server_exit_confirmed':'infinite_complete_outside_map';

      }

      return true;

    }

    if(q.inside&&state.donePending){

      // Still inside after the run finished: rqEtScene(0) did not take. Retry
      // it on a timer, and stop after a bounded number of tries so one bad
      // scene request cannot block the daily queue until midnight.
      if(!state.exitAt||now-state.exitAt>=INFINITE_EXIT_RETRY_MS){

        state.exitAt=now;state.exitAttempts=(Number(state.exitAttempts)||0)+1;

        if(state.exitAttempts<=INFINITE_EXIT_MAX_TRIES){exit('infinite_exit_retry_'+state.exitAttempts);}
        else{

          // `gaveUp` stops the loop that would otherwise restart the whole
          // completion path on the next tick: complete -> exit -> fail -> give
          // up -> complete ...
          state.donePending=false;state.exitAt=0;state.exitAttempts=0;state.gaveUp=true;
          release();S.phase='WAITING';S.reason='infinite_exit_gave_up_after_'+INFINITE_EXIT_MAX_TRIES+'_tries';

        }

      }else S.reason='infinite_waiting_exit_retry';

      return true;

    }

    if(q.inside){

      ensureInfiniteMark(now);

      if(!q.valid){
        S.infiniteFight=false;S.bossCombatOcc=null;
        // One entry is worth three bosses, so a late client table is no longer
        // a reason to burn the run. Keep the scene and wait for the three rows.
        if(!state.blockedAt)state.blockedAt=now;
        S.reason=now-state.blockedAt>=INFINITE_BLOCK_MAX_MS?'infinite_bad_rows_over_90s':'infinite_waiting_three_boss_rows';
        return true;
      }

      if(S.phase==='ENTERING'||S.phase==='WAITING')S.phase='ACTIVE';

      if(state.gaveUp){
        // All three bosses are already dead and the 3-hour cooldown started at
        // entry. Keep trying to leave without re-running the completion path.
        S.infiniteFight=false;S.bossCombatOcc=null;
        if(!state.exitAt||now-state.exitAt>=INFINITE_EXIT_RETRY_MS){state.exitAt=now;exit('infinite_gave_up_leave_map');}
        else S.reason='infinite_gave_up_waiting_exit';
        return true;
      }

      if(!S.lease&&!reserve()){

        // Keep retrying the lease instead of exiting: the 3-hour entry window
        // is already spent, so leaving here would waste the whole run.
        if(!state.blockedAt)state.blockedAt=now;
        S.reason=now-state.blockedAt>=INFINITE_BLOCK_MAX_MS?'infinite_scene_blocked_over_90s':'infinite_scene_reserved';
        return true;

      }
      state.blockedAt=0;

      if(arb()?.renew?.('combat')!==true){release();S.reason='infinite_lease_lost';return true;}

      const areaOf=__captureESMFunction((__esmLocal32=(x=>String(x.area))),"");

      for(const b of q.all){const key=areaOf(b),raw=Number(b.rawState);

        if(raw===0){state.witnessed[key]=true;delete state.diedAt[key];delete state.unseenAt[key];}

        else if(Number.isFinite(raw)&&raw>0&&!state.defeated[key]){

          if(state.witnessed[key]){

            if(!state.diedAt[key])state.diedAt[key]=now;

            if(now-state.diedAt[key]>=2000){state.defeated[key]=true;delete state.diedAt[key];}

          }else{

            // Dead before this instance ever saw it alive: a reload, a late
            // entry, or the row arrived already cleared. `witnessed` can never
            // become true for that row, so the old code parked the character
            // at "0 of 3" with no live boss and no exit path. Count it after a
            // grace period instead of hanging.
            if(!state.unseenAt[key])state.unseenAt[key]=now;

            if(now-state.unseenAt[key]>=INFINITE_UNSEEN_GRACE_MS){state.defeated[key]=true;delete state.unseenAt[key];}

          }

        }

      }

      const defeatedCount=Object.keys(state.defeated).length;
      if(defeatedCount>=3){completeInfinite();return true;}

      const next=q.all.find(__captureESMFunction((__esmLocal33=(b=>!state.defeated[String(b.area)]&&Number(b.rawState)===0)),""));
      S.infiniteFight=!!next;
      S.bossCombatOcc=next?Number(next.id):null;

      if(next&&typeof q.m.setTarget==='function'&&(state.selected!==next.id||now-state.lastSelectAt>=15000)){

        q.m.setTarget(next.id,1,48);state.selected=next.id;state.lastSelectAt=now;

      }

      S.reason='infinite_bosses_'+defeatedCount+'_of_3';

      return true;

    }

    S.infiniteFight=false;
    // Client rules (blend 232001): Vô Hạn Đảo challenges are unlimited;
    // per-boss revive timestamps + live+follow are the real gate below.
    // The old local 3h entry cycle wasted hours after a rejected entry
    // or an early revive, so it no longer blocks entry.
    state.gaveUp=false;
    state.entryMarked=false;

    if(__getKVPV8()?.isActive?.(561)!==true)return false;

    // Infinite Beast is the top-priority job. It no longer waits for red-dot
    // progression or an idle Daily job; only the common-scene safety gate
    // remains before asking the native scene change.
    if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true||W._Ba?._$a?._yo?.ins?.isInMission===true||W.KVPV_FAR_SCOPE?.status?.()?.inside===true){

      S.reason='infinite_waiting_safe_common_scene';return true;

    }

    const tab=q.valid?q.c.getTabs?.().find(__captureESMFunction((__esmLocal25=(x=>Number(x.type)===48)),"")):null;
    if(!q.valid||!tab){S.reason='infinite_waiting_native_config';return true;}

    let liveInfo=null;
    const live=q.all.find(__captureESMFunction((__esmLocal34=(x=>{if(!q.m.getSingleLiveAndFollow?.(x.area))return false;
      const info=q.c.getSingleInfo?.(x.id);if(Number(info?.[0])>0){liveInfo=info;return true;}return false;})),""));

    if(!live){S.reason='infinite_waiting_followed_live_boss';return true;}

    // Anti-spam only: 5s after an ACKed run, 60s between unACKed entry
    // requests so a rejected entry cannot loop rqEtScene every tick.
    const entryBackoff=state.entryAcked?INFINITE_ENTRY_BACKOFF_MS:60000;
    if(now-S.lastEntry<entryBackoff){S.reason='infinite_entry_backoff';return true;}

    const r=rpc();
    if(typeof r?.rqEtScene!=='function'||!reserve()){S.reason='infinite_scene_reserved';return true;}

    const witnessedOf=__captureESMFunction((__esmLocal35=(all=>{const out={};
      for(const x of all)out[String(x.area)]=Number(x.rawState)===0;return out;})),"");
    state.witnessed=witnessedOf(q.all);

    state.defeated={};state.diedAt={};state.unseenAt={};state.selected=live.id;state.lastSelectAt=now;state.donePending=false;
    state.exitAt=0;state.exitAttempts=0;state.blockedAt=0;state.gaveUp=false;

    q.m.setTempTargetOcc?.(live.id,1);S.phase='ENTERING';S.lastEntry=now;state.entryAcked=false;
    markInfiniteEntry(now);state.entryMarked=true;

    r.rqEtScene(Number(liveInfo[0]),Number(tab.lv)||0);

    S.reason='infinite_entry_requested';return true;

  }
__esmLocal31=handleInfinite;


/* ---- [4] Hook native + giữ chỗ (installGuards, reserve, refresh, exit) ---- */
  function hook(key,filter){const m=model(),original=m?.[key];if(typeof original!=='function')return;

    const wrapped=__captureESMFunction((__esmLocal37=(function(next,...args){if(S.lease&&!filter(...args))return false;return next(...args);})),"wrapped");

    const token=W.KVPV_HOOK_CHAIN?.install?.(m,key,'23-beast-island-model',(next,self,args)=>wrapped.call(self,next,...args));
    if(token){S.hooks.push({m,key,original,wrapped:m[key],chain:true});return;}
    const legacy=function(...args){return wrapped.call(this,(...a)=>original.apply(this,a),...args);};
    Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'23-beast-island-model'});
    m[key]=legacy;S.hooks.push({m,key,original,wrapped:legacy,chain:false});}
__esmLocal36=hook;


  function installGuards(){if(S.hooks.length)return;

    hook('MASequenceAutoFight',__captureESMFunction((__esmLocal39=(()=>false)),""));

    const matchCollection=__captureESMFunction((__esmLocal41=((d,occ)=>{const o=Number(occ);
      return (d.phoenix.remaining>0&&Number(d.phoenix.row?.[0])===d.map&&Number(d.phoenix.row?.[4])===o)||
        (d.dragon.remaining>0&&Number(d.dragon.row?.[0])===d.map&&Number(d.dragon.row?.[4])===o);})),"");
__esmLocal43=matchCollection;

    hook('setNpcMovePoint',__captureESMFunction((__esmLocal40=((point,occ)=>{if(point===null)return true;const d=snapshot();

      return d.inside&&matchCollection(d,occ);})),""));

    hook('setTarget',__captureESMFunction((__esmLocal42=((occ,kind,scene)=>{if(scene!==49)return true;const d=snapshot();

      if(!d.inside)return false;

      return kind===1?d.boss.remaining>0&&Number(d.boss.row?.[0])===d.map&&Number(occ)===Number(d.boss.row?.[4]):

        kind===3&&matchCollection(d,occ);})),""));

  }
__esmLocal38=installGuards;


  function release(){const a=arb();if(S.lease&&a?.status?.().tag===tag)a?.release?.('combat');S.lease=false;

    const stage=W._Ba?._Co?._Mo?.ins;if(owned()&&S.stageAuto===true&&stage?.auto===false&&!__getKVPV5()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('23-beast-island',stage,true);

    S.stageAuto=null;S.action='';S.bossCombatOcc=null;S.idleSince=null;

    for(const h of S.hooks)if(!(h.chain&&W.KVPV_HOOK_CHAIN?.remove?.(h.m,h.key,'23-beast-island-model'))&&h.m[h.key]===h.wrapped)h.m[h.key]=h.original;S.hooks=[];}
__esmLocal44=release;


  function reserve(){const a=arb(),l=a?.status?.();

    if(!a||l?.owner&&l.tag!==tag)return false;

    const stage=W._Ba?._Co?._Mo?.ins;

    if(S.stageAuto===null)S.stageAuto=stage?.auto===true;if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'23-beast-island',false,{priority:80,ttlMs:180000});

    if(a.acquire('combat',tag)!==true){release();return false;}S.lease=true;installGuards();return true;}
__esmLocal45=reserve;


  function refresh(){const now=Date.now();if(now-S.lastRefresh<30000)return;S.lastRefresh=now;

    const n=W._Ba?._dP?._l0n?.ins;n?.GetMythicalAnimalCopyInfo?.();n?.GetMythicalAnimalNpcRefreshInfo?.();}
__esmLocal46=refresh;


  function exit(reason){if(S.phase!=='EXITING'){S.exitTries=0;S.exitGaveUp=false;}S.reason=reason;S.phase='EXITING';S.lastEntry=Date.now();rpc()?.rqEtScene?.(0);}
__esmLocal47=exit;


/* ---- [5] Vòng chính tick ---- */
  function tick(){if(__getKVPV4()?.manual===true)return;S.bossCombatOcc=null;try{

    if(__getKVPV1()?.beforeTask?.()===true){S.reason='priority_agree_popup';return;}

    if(!S.enabled||!owned()){stop();return;}

    const d=snapshot(),now=Date.now();refresh();
    if(W.KVPV_TQ_FOCUS?.nightWindow?.()===true){
      if(!d.inside&&d.type!==48){if(S.lease)release();S.reason='night_tq_only';return;}
    }
    const eventHold=__getKVPV5()?.hold?.();
    if(eventHold){
      const inside=d.inside||d.type===48;
      if(!inside){
        S.infiniteFight=false;S.bossCombatOcc=null;
        if(S.lease)release();
        if(S.phase==='ENTERING'||S.phase==='ACTIVE'||S.phase==='EXITING')S.phase='WAITING';
        S.reason='yield_event_'+(eventHold.key||'');return;
      }
      if(eventHold.phase==='opening'){
        S.infiniteFight=false;S.bossCombatOcc=null;S.manualInside=false;
        if(S.lease)release();
        const r=rpc();
        if(now-(S.eventExitAt||0)>=15000&&typeof r?.rqEtScene==='function'){
          S.eventExitAt=now;r.rqEtScene(0);
        }
        S.reason='event_exit_'+(eventHold.key||'');return;
      }
    }
    if(handleInfinite(now,d))return;
    if(d.inside&&!S.lease&&S.phase!=='ENTERING'){if(!S.manualInside)S.manualInsideSince=now;S.manualInside=true;}
    if(!d.inside){S.manualInside=false;S.manualInsideSince=0;}
    if(d.known&&d.boss.remaining!==null){
      const count=d.boss.used;
      if(S.bossQuotaSeen===null)S.bossQuotaSeen=count;
      if(count>S.bossQuotaSeen){
        S.bossQuotaSeen=count;S.bossFailures=0;S.bossTrialAt=0;
        S.lastRefresh=-Infinity;refresh();
        // Any layer-2 kill spends that level's only row, not just the lv900 one.
        // The clone fights lv800, and this check used to recognise only a 900
        // kill: no respawn window was armed, no exit was requested, and the
        // actor stayed in scene 49 waiting for a boss that was already dead.
        if(d.inside&&bossLayer()===2){
          markBossRespawnWait(now);S.bossRespawnPending=true;
        }
      }else if(count<S.bossQuotaSeen){
        S.bossQuotaSeen=count;S.bossFailures=0;S.bossTrialAt=0;
      }
      if(d.inside&&d.boss.remaining>0&&S.phase==='ACTIVE'&&S.action.startsWith('1/')){
        if(S.bossTrialAt===0)S.bossTrialAt=now;
        if((user()?.isDead===true&&now-S.bossTrialAt>10000)||now-S.bossTrialAt>90000){
          S.bossFailures++;S.bossTrialAt=now;
          if(S.bossFailures>=3){
            // Floor 2 only leaves when the quests are done (or Long Phách is
            // waiting). Restart the attempt in place instead of wasting entry.
            S.bossFailures=0;S.bossTrialAt=now;S.reason='boss_stall_max_retries';
          }
        }
      }else if(!d.inside)S.bossTrialAt=0;
    }

    if(!d.inside&&S.phase==='EXITING'){
      release();S.phase='WAITING';
    }
    if(d.inside&&S.phase==='EXITING'){
      // The daily (non-infinite) path had the same one-shot exit as the infinite
      // run did: nothing re-sent rqEtScene(0) and no branch reset the phase, so a
      // refused exit parked the actor on the island for the rest of the day and
      // every other job skipped with '!common()'. Bound it the same way.
      if(S.exitGaveUp)S.reason='exit_ack_timeout';
      else if(now-(S.lastEntry||0)>=INFINITE_EXIT_RETRY_MS){
        if((S.exitTries=(Number(S.exitTries)||0)+1)>=INFINITE_EXIT_MAX_TRIES){S.exitGaveUp=true;release();S.reason='exit_ack_timeout';}
        else exit('daily_exit_retry_'+S.exitTries);
      }else S.reason='waiting_exit_confirmation';
      return;
    }
    if(!d.inside&&S.lease){

      if(S.phase==='ENTERING'&&now-S.lastEntry<25000){arb()?.renew?.('combat');return;}

      release();S.phase='WAITING';

    }
    // Red-dot progression no longer outranks Beast. The helper is kept in
    // status() only to show whether that gate would otherwise be active.

    const quotaUnknown=__captureESMFunction((__esmLocal49=(d=>d.phoenix.remaining===null||d.dragon.remaining===null||d.boss.remaining===null)),"");
    if(!d.known||quotaUnknown(d)){

      S.reason='waiting_native_config_and_server_quotas';return;

    }

    const collections=[d.phoenix,d.dragon].filter(__captureESMFunction((__esmLocal50=(q=>q.remaining>0)),""));
    if(d.dragon.remaining===0)clearLongPhachWait();
    // A layer-2 kill spends the only row of that level (900 on the main, 800 on
    // the clone). Leave the map as soon as the other quotas in this entry are
    // done, then wait for the 2-hour respawn instead of standing in scene 49
    // with nothing to hit.
    if(S.bossRespawnPending&&d.inside&&collections.length===0&&!bossRespawnWindow(now).ready){
      S.manualInside=false;
      if(S.phase!=='EXITING')exit('boss_wait_respawn_exit');
      else S.reason='waiting_boss_respawn_exit';
      return;
    }
    // Main account: only a server-confirmed 3/3 boss quota completes this objective.
    // Exit once, then release the scene so the remaining Daily queue can proceed.
    if(mainActor&&d.boss.used>=3&&d.boss.remaining===0&&collections.length===0){
      clearBossRespawnWait();
      if(d.inside){
        S.manualInside=false;
        if(S.phase!=='EXITING')exit('three_server_confirmed_boss_kills');
        else S.reason='waiting_exit_confirmation';
      }else{
        if(S.lease)release();
        S.phase='DONE';S.reason='three_server_confirmed_boss_kills_daily_continue';
      }
      return;
    }

    

    // collections already passed remaining>0, so the lv500 todo is itself.
    const todo=bossLevel===500&&collections.length?collections:
      [d.phoenix,d.dragon,d.boss].filter(__captureESMFunction((__esmLocal51=(q=>q.remaining>0)),""));

    if(!d.inside){

      // Beast outranks the level/quest priority gates. Only hard safety and
      // the two 2-hour respawn windows may delay the next floor-2 entry.
      if(!todo.length){S.phase='DONE';S.reason='server_daily_quotas_completed';return;}

      const lp=longPhachWindow(now),br=bossRespawnWindow(now);
      // Gate each target by its own cooldown instead of blocking all of floor 2
      // when another quota (Phoenix, Dragon, or Boss) is ready and live.
      const readyTodo=[];let dragonTodo=false,bossTodo=false;
      for(const q of todo){if(q===d.dragon)dragonTodo=true;else if(q===d.boss)bossTodo=true;
        if((q!==d.dragon||lp.ready)&&(q!==d.boss||br.ready))readyTodo.push(q);}
      if(!readyTodo.length){
        if(dragonTodo&&!lp.ready){S.reason='long_phach_waiting_cooldown';return;}
        if(bossTodo&&!br.ready){S.reason='boss_waiting_respawn';return;}
        S.reason='waiting_respawn';return;
      }

      if(now-S.lastEntry<60000){S.reason='entry_backoff';return;}

      if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true||W._Ba?._$a?._yo?.ins?.isInMission===true||W.KVPV_FAR_SCOPE?.status?.()?.inside===true){S.reason='other_activity';return;}

      const m=model();
      const next=readyTodo.find(__captureESMFunction((__esmLocal52=(q=>m?.getMABossIsLive?.(q.row[4],q===d.boss?1:2,q.row[1])===true)),""));

      if(!next){S.reason='waiting_respawn';return;}

      const tab=cfg()?.getTabs?.().find(__captureESMFunction((__esmLocal53=(r=>r.type===49&&Number(r.lv)===Number(next.row[1]))),""));

      if(!tab||W._Ba?._Do?._Ho?.inst?.getFcIsOpen?.(tab.actionOpenId)!==true){S.reason='target_layer_locked';return;}

      const r=rpc();
      if(typeof r?.rqEtScene!=='function'||!reserve()){S.reason='scene_reserved';return;}

      S.phase='ENTERING';S.lastEntry=now;
      if(next===d.boss||br.ready){clearBossRespawnWait();S.bossRespawnPending=false;S.lastBossTargetLevel=0;}
      if(next===d.dragon&&lp.ready)clearLongPhachWait();

      try{W.KVPV_ENTRY_LEDGER?.observe(Number(next.row[0]),{remaining:Number(next.remaining),source:'beast_island_quota'});}catch(_){}
      model().setTempTargetOcc(next.row[4],next===d.boss?1:3);r.rqEtScene(next.row[0],next.row[1]);return;

    }

    if(S.phase==='EXITING'){S.reason='waiting_exit_confirmation';return;}

    if(!S.lease&&!reserve()){S.reason='scene_reserved';return;}

    if(arb()?.renew?.('combat')!==true){release();S.reason='lease_lost';return;}

    S.phase='ACTIVE';

    if(!todo.length){if(S.manualInside){S.reason='manual_floor2_complete_no_auto_exit';return;}exit('daily_quotas_completed');return;}

    if(user()?.isDead===true){
      // Native revive (component/panel countdown) normally fires on its own;
      // waiting forever parks the combat lease and blocks daily/quest. Give
      // it a bounded window, then leave and let other work run. A manually
      // entered map is the player's: report the timeout, do not exit it.
      if(!S.deadSince)S.deadSince=now;
      if(now-S.deadSince>=45000&&!S.manualInside){S.deadSince=0;exit('revive_timeout_exit');return;}
      S.reason=now-S.deadSince>=45000?'waiting_native_revive_timeout':'waiting_native_revive';return;
    }
    S.deadSince=0;

    if(W._Ba?._K_t?._Z7t?.ins?.gathering){S.reason='native_gathering';return;}

    const m=model();

    const next=todo.find(__captureESMFunction((__esmLocal54=(q=>Number(q.row[0])===d.map&&m.getMABossIsLive?.(q.row[4],q===d.boss?1:2,q.row[1])===true)),""));

    if(!next){
      if(todo.every(__captureESMFunction((__esmLocal55=(q=>Number(q.row[0])!==d.map)),""))){if(S.manualInside){S.reason='manual_floor2_keep_scene';return;}exit('switch_to_target_layer');return;}
      S.reason='waiting_respawn';S.idleSince??=now;
      const dragonPending=d.dragon.remaining>0&&Number(d.dragon.row?.[0])===d.map;
      if(dragonPending&&now-S.idleSince>=LONG_PHACH_TRIAL_MS){S.dragonTrialAt=0;markLongPhachWait(now);S.manualInside=false;exit('long_phach_wait_over_60s');return;}
      // A stale native live flag can hide an uncollected Phượng Huyết node
      // forever. Rebuild the node table once, then leave/re-enter if the
      // server still has not acknowledged any crystal after 90s.
      const phoenixOnly=d.phoenix.remaining>0&&!dragonPending&&d.boss.remaining===0;
      if(phoenixOnly&&now-S.idleSince>=30000&&S.lastRefresh>now-30000){
        S.lastRefresh=-Infinity;refresh();S.reason='phoenix_collect_recheck';return;
      }
      if(phoenixOnly&&now-S.idleSince>=90000){
        S.action='';S.lastAction=-Infinity;S.idleSince=null;S.lastRefresh=-Infinity;refresh();
        exit('phoenix_collect_stall_90s');return;
      }
      // Boss-only respawn wait: parking in the map holds the combat lease
      // for up to the 2h respawn and blocks daily/quest. Leave after 90s;
      // the outside path only re-enters when getMABossIsLive is true again.
      // A manually entered map stays the player's.
      const bossOnly=d.boss.remaining>0&&d.phoenix.remaining===0&&!dragonPending;
      if(bossOnly&&now-S.idleSince>=90000&&!S.manualInside){
        S.action='';S.lastAction=-Infinity;S.idleSince=null;
        exit('boss_respawn_wait_exit');return;
      }
      return;
    }

    S.idleSince=null;

    const occ=next.row[4];

    const kind=next===d.boss?1:3;
    if(kind===3&&next===d.dragon){
      S.dragonTrialAt??=now;
      if(now-S.dragonTrialAt>=LONG_PHACH_TRIAL_MS){markLongPhachWait(now);S.manualInside=false;exit('long_phach_wait_over_60s');return;}
    }else S.dragonTrialAt=0;

    const key=kind+'/'+occ+'/'+next.used;

    

    const target=kind===1?user()?.selectTarget:null;

    // Crystal collection has no target-selection step. A stale movePoint or
    // an unrelated valid native target must not suppress a fresh waypoint to
    // the current Phượng Huyết node.
    const pathActive=kind===3
      ? S.action===key&&now-S.lastAction<8000
      : S.action===key&&(now-S.lastAction<8000||m.getMovePoint?.()||target?.isValid===true);
    if(pathActive){

      S.bossCombatOcc=kind===1?Number(occ):null;
      S.reason=kind===1?'native_boss_'+bossLevel:'native_collect_path';return;

    }

    if(kind===3){

      let point=m.getNpcPos?.(occ);const nc=point?null:cfg()?.getNpcInfo?.(occ);

      if(!point&&nc?.[5]===1&&Array.isArray(nc[4])&&W.Laya?.Point)point=new W.Laya.Point(nc[4][0],nc[4][1]);

      if(!point){S.reason='waiting_crystal_position';return;}

      m.setNpcMovePoint(point,occ);

    }else{
      let targetLevel=bossLevelByOcc.get(occ);
      if(targetLevel===undefined){targetLevel=Number(W._ft?._tY?.ins?.getCfgById?.(Number(occ))?.[6]);
        if(Number.isFinite(targetLevel)&&targetLevel>0)bossLevelByOcc.set(occ,targetLevel);}
      S.lastBossTargetLevel=targetLevel||0;
      m.setTarget(occ,1,49);
    }

    S.action=key;S.bossCombatOcc=kind===1?Number(occ):null;S.lastAction=now;S.reason=kind===1?'native_boss_'+bossLevel:'native_collect_path';

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';}}
__esmLocal48=tick;


  

/* ---- [6] Boss level + basicBossTick ---- */
  function setBossLevel(level){

    level=Number(level);

    if(!BOSS_LEVELS.has(level))throw Error('Boss level: 500, 700, 750, 800, 850, or 900');

    bossLevel=level;manualBossLevel=level;bossOrder.fill(level);

    S.action='';

    try{W.localStorage?.setItem('KVPV_BEAST_BOSS_OVERRIDE_'+actor,String(level));}catch(_){}

    return status();

  }
__esmLocal56=setBossLevel;




  // prechecked: basicBossTick just verified owned/enabled/lease/phase/occ
  // in the same synchronous tick; the post-sweep recheck stays full.
  function basicCombatReady(target,prechecked){
    if((prechecked!==true&&(!owned()||!S.enabled||!S.lease||S.phase!=='ACTIVE'||S.bossCombatOcc===null))||
       user()?.isDead===true||W._Ba?._K_t?._Z7t?.ins?.gathering===true||
       arb()?.status?.()?.tag!==tag||!target||target.isValid===false)return false;
    const prop=target.property,occ=Number(prop?.get?.('occ'));
    if(occ!==S.bossCombatOcc||Number(prop?.get?.('type'))!==1)return false;
    const hp=prop?.get?.('hp');if(Array.isArray(hp)&&Number(hp[0])<=0)return false;
    const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    const scene=Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7]);
    return S.infiniteFight===true?scene===48:scene===49;
  }
__esmLocal57=basicCombatReady;

  const B={guard:null,casts:0,moves:0,distance:null,reason:'waiting_boss',filtered:0,lastMove:0,lastMainTick:0,stall:{at:0,x:0,y:0,retries:0,angle:0,best:Infinity,stops:0},sweep:{cursor:0,basicCursor:0,weave:false,lastAt:-Infinity,pending:null}};
  const component=__captureESMFunction((__esmLocal58=((role,key,ids)=>{const id=(ids||W._d?._Yct)?.[key];return id?role?.getComponent?.(id):null;})),"component");
  const posA={x:0,y:0},posB={x:0,y:0};
  const rolePos=__captureESMFunction((__esmLocal59=((r,out)=>{const p=r?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;out.x=x;out.y=y;return out;})),"rolePos");
  function releaseBasicGuard(){const g=B.guard;if(!g)return;try{if(!(g.chain&&W.KVPV_HOOK_CHAIN?.remove?.(g.combat,'combat','23-beast-island'))&&g.combat.combat===g.wrap){if(g.descriptor)Object.defineProperty(g.combat,'combat',g.descriptor);else delete g.combat.combat;}}catch(e){S.lastError=String(e?.message||e);}B.guard=null;}
__esmLocal60=releaseBasicGuard;

  function installBasicGuard(c){
    if(B.guard?.combat===c&&(c.combat===B.guard.wrap||(B.guard.chain&&W.KVPV_HOOK_CHAIN?.status?.(c,'combat')?.some(e=>e.owner==='23-beast-island'&&e.enabled)===true)))return true;
    releaseBasicGuard();if(typeof c?.combat!=='function')return false;
    const original=c.combat,descriptor=Object.getOwnPropertyDescriptor(c,'combat');
    if(descriptor&&descriptor.configurable===false)return false;
    const wrap=__captureESMFunction((__esmLocal62=(function(next,skill,...args){const n=Number(skill);if(S.enabled&&owned()&&S.lease&&S.phase==='ACTIVE'&&S.bossCombatOcc!==null&&!W.KVPV_SKILL_CATALOG?.isCombo?.(n)&&W.KVPV_FORM_SKILL?.(n)!==true){B.filtered++;return;}return next(skill,...args);})),"wrap");
    const token=W.KVPV_HOOK_CHAIN?.install?.(c,'combat','23-beast-island',(next,self,args)=>wrap.call(self,next,...args));
    if(token){B.guard={combat:c,wrap:c.combat,descriptor,chain:true};return true;}
    const legacy=function(...args){return wrap.call(this,(...a)=>original.apply(this,a),...args);};
    try{Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'23-beast-island'});Object.defineProperty(c,'combat',{configurable:true,writable:true,enumerable:descriptor?.enumerable??false,value:legacy});B.guard={combat:c,wrap:legacy,descriptor,chain:false};return true;}catch(e){S.lastError=String(e?.message||e);return false;}
  }
__esmLocal61=installBasicGuard;

  function basicBossTick(){
    try{
      if(!owned()||!S.enabled||!S.lease||S.phase!=='ACTIVE'||S.bossCombatOcc===null){releaseBasicGuard();B.reason='boss_not_active';return;}
      const target=user()?.selectTarget,role=W._C?._Ba?.instance?.getRole?.(Number(actor)),ids=W._d?._Yct,combat=component(role,'_Het',ids),selector=component(role,'_Eet',ids),mover=component(role,'_zet',ids);
      if(!basicCombatReady(target,true)){B.reason='waiting_native_boss_target';return;}
      if(combat?.target!==target&&typeof combat?.setTarget==='function')combat.setTarget(target);
      if(combat?.target!==target){B.reason='waiting_native_boss_target';return;}
      if(W.KVPV?.core?.scene?.combat?.claim?.('23-beast-island',85)!==true){releaseBasicGuard();B.reason='combat_dispatch_wait';return;}
      if(!installBasicGuard(combat)){B.reason='basic_guard_unavailable';return;}
      const a=rolePos(role,posA),b=rolePos(target,posB);if(!a||!b){B.reason='waiting_position';return;}
      const dx=a.x-b.x,dy=a.y-b.y,d=Math.sqrt(dx*dx+dy*dy);B.distance=Math.round(d*100)/100;
      // d<1 (boss standing on the actor): native range is invalid at d~0,
      // so returning here parked the actor forever. Fall through to the
      // radial waypoint with an axis fallback (same escape as 09/84).
      // Hand movement to the orbit so the character circles the ring while casting.
      const ma=W.KVPV_MOVE_ATTACK;
      if((ma?.statusLite?.()??ma?.status?.())?.owner!==true)ma?.owner?.(true,310);
      if(Math.abs(d-310)>5){
        // Owner-side stall watchdog (same failure 09-range-keeper310 self-heals):
        // a native path can stay running()===true on a blocked waypoint, and the
        // old running()!==true gate then waited forever on this non-common scene.
        // No movement >=1200ms stops the path; two stalls at one spot alternate a
        // 30-degree detour until the boss distance improves by 5.
        // The sample must run OUTSIDE the orbit gate (Rivera live 2027-01-02):
        // this tick leases the orbit itself just above, so orbitActive() is
        // (almost) always true, yet the orbit never walks on ordinary maps
        // (00-skill-pacing standing_latched_cast) -- the watchdog and the only
        // moveTo were both dead code and the actor stood off-ring forever on
        // scene 48/49, where 09's keeperScope never rescues. Still >=1200ms
        // off-ring is a bounded stallEscape: stop any wedged path and issue
        // the ring waypoint here. A live orbit path moves the sample.
        if(d<B.stall.best-5){B.stall.best=d;B.stall.retries=0;B.stall.angle=0;}
        const stallNow=Date.now();
        let stallEscape=false;
        if(!B.stall.at){B.stall.at=stallNow;B.stall.x=a.x;B.stall.y=a.y;}
        else if(stallNow-B.stall.at>=1200){
          if(Math.hypot(a.x-B.stall.x,a.y-B.stall.y)<0.5){
            stallEscape=true;B.stall.stops++;B.stall.retries++;
            if(B.stall.retries>=2)B.stall.angle=(B.stall.retries%2?1:-1)*Math.PI/6;
            B.reason='boss_move_stall_stopped';
          }
          B.stall.at=stallNow;B.stall.x=a.x;B.stall.y=a.y;
        }
        if(typeof mover?.moveTo==='function'&&(stallEscape||(ma?.orbitActive?.()!==true&&Date.now()-B.lastMove>=800))){
          if(mover.running?.()===true&&!stallEscape){
            // Path in flight and the actor is moving: let it finish.
          }else{
            if(mover.running?.()===true){try{mover.stop?.();}catch(_){}}
            const ang=Number(B.stall.angle)||0;
            let mx=d>1e-6?dx/d:1,my=d>1e-6?dy/d:0;
            if(ang){const ca=Math.cos(ang),sa=Math.sin(ang),rx=mx*ca-my*sa;my=mx*sa+my*ca;mx=rx;}
            mover.moveTo(b.x+mx*310,b.y+my*310);B.moves++;B.lastMove=Date.now();
          }
        }
        // Same dead time as 84-basic310-universal: the walk back to the ring
        // used to drop every cast. Keep casting while still farther than the
        // ring; the native range gate below decides whether it lands.
        if(d<=310+5){B.stall.at=0;B.stall.retries=0;B.stall.angle=0;B.reason=ma?.orbitActive?.()===true?'move_attack_orbit_owner':'moving_to_310';return;}
      }else{B.stall.at=0;B.stall.retries=0;B.stall.angle=0;B.stall.best=Infinity;}
      if(combat.isValidTarget?.()!==true||combat.isValidRange?.()!==true){B.reason='native_range';return;}
      if(typeof selector?._f7t!=='function'){B.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
      const skill=Number(W.KVPV_MAP_SKILL_SWEEP?.(selector,B.sweep)??-1);
      if(skill<=0||combat.target!==target||!basicCombatReady(target)||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(B.sweep,skill)!==true){B.reason='selector_changed';return;}
      if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'23-beast-island');else combat.combat(skill);W.KVPV_MAP_SKILL_SWEEP_CASTED?.(skill);W.KVPV_GAP_SKILL_RETREAT?.(role,target,skill);B.casts++;B.reason='cast_'+skill;
    }catch(e){S.lastError=String(e?.message||e);B.reason='error';}
  }
__esmLocal63=basicBossTick;

  // One Vietnamese sentence for the infinite map. "Kẹt" almost always means a
  // `reason` the player cannot read, so the blocking gate is spelled out here
  // instead of leaving a raw key in the dashboard.
  const FLOOR2_DIAGNOSIS=Object.freeze({
    red_dot_first_then_native_stage:'chờ xử lý chấm đỏ xong rồi mới vào map',
    waiting_native_config_and_server_quotas:'client chưa trả đủ hạn mức Phượng Huyết / Long Phách / boss',
    waiting_respawn:'chờ hồi sinh nhưng vẫn giữ map tầng 2, chỉ thoát khi xong nhiệm vụ hoặc chờ Long Phách',
    entry_backoff:'vừa xin vào map, chờ 60 giây',
    other_activity:'đang làm việc khác hoặc không ở cảnh thường',
    target_layer_locked:'tầng boss chưa mở',
    scene_reserved:'module khác đang giữ lượt scene',
    waiting_native_revive:'đang chờ hồi sinh',
    waiting_native_revive_timeout:'chờ hồi sinh quá 45 giây trong map thủ công, không tự thoát',
    revive_timeout_exit:'chờ hồi sinh quá 45 giây, đã thoát map nhường việc khác',
    native_gathering:'nhân vật đang hái (native gathering)',
    priority_quest:'nhường cho nhiệm vụ ưu tiên',
    waiting_exit_confirmation:'chờ server xác nhận thoát map',
    switch_to_target_layer:'đang chuyển sang tầng boss khác',
    long_phach_wait_over_60s:'chờ Long Phách quá 60 giây, đã thoát map và sẽ vào lại sau khi hồi',
    respawn_wait_release_map:'đang chờ hồi sinh, vẫn giữ map tầng 2',
    boss_stall_max_retries:'boss tầng 2 đứng quá lâu, đang thử lại tại chỗ (không thoát map)',
    phoenix_collect_recheck:'Phượng Huyết không báo sống, đang làm mới bảng node native',
    phoenix_collect_stall_90s:'Phượng Huyết không acknowledged sau 90 giây, đang vào lại map để dựng lại node',
    boss_respawn_wait_exit:'chờ boss hồi quá 90 giây, đã thoát map nhường việc khác, boss sống lại sẽ vào',
    server_daily_quotas_completed:'đã xong hạn mức ngày',
    three_server_confirmed_boss_kills_daily_continue:'đã đủ 3 boss, chuyển việc khác',
    manual_floor2_complete_no_auto_exit:'map thủ công: xong nhưng không tự thoát',
    manual_floor2_keep_scene:'map thủ công: giữ nguyên map'
  });
/* ---- [7] Chẩn đoán + status ---- */
  function infiniteDiagnosis(lp,defeated){
    const r=String(S.reason||''),state=S.infinite;
    if(lp===undefined)lp=longPhachWindow();
    if(defeated===undefined)defeated=Object.keys(state.defeated||{}).length;
    if(r==='long_phach_waiting_cooldown')return 'Long Phách đang hồi 2 tiếng, còn '+Math.ceil(lp.remainingMs/60000)+' phút rồi vào lại tầng 2';
    if(r==='boss_waiting_respawn')return 'boss '+bossLevel+' vừa hạ, đang chờ hồi 2 tiếng rồi vào lại tầng 2';
    if(r==='boss_wait_respawn_exit'||r==='waiting_boss_respawn_exit')return 'đã hạ boss '+bossLevel+', đang xin thoát map để chờ hồi 2 tiếng';
    if(r.startsWith('infinite_exit_retry_'))return 'đã hạ đủ 3 boss, đang xin thoát map vô hạn (lần '+state.exitAttempts+'/'+INFINITE_EXIT_MAX_TRIES+')';
    if(r==='infinite_waiting_exit_retry')return 'đã hạ đủ 3 boss, chờ nhịp thử thoát tiếp theo (8 giây mỗi lần)';
    if(r==='three_infinite_bosses_dead_waiting_exit')return 'đã hạ đủ 3 boss, đang chờ server xác nhận thoát map';
    if(r==='infinite_complete_outside_map')return 'đã ra khỏi map vô hạn (server không kịp báo cảnh thường), tính là xong lượt';
    if(r==='infinite_complete_server_exit_confirmed')return 'đã về cảnh thường, lượt vô hạn này xong, boss hồi sinh là vào lại được';
    if(r.startsWith('infinite_exit_gave_up'))return 'đã hạ đủ 3 boss nhưng lệnh thoát chưa được, vẫn giữ map cho tới khi thoát';
    if(r==='infinite_gave_up_waiting_exit')return 'đã hạ đủ 3 boss, chờ nhịp xin thoát map tiếp theo';
    if(r==='infinite_gave_up_leave_map')return 'đã hạ đủ 3 boss, đang xin thoát map';
    if(r.startsWith('infinite_scene_blocked'))return 'quá 90 giây chưa có lượt scene, nhưng vẫn giữ map vô hạn để không mất lượt 3 giờ';
    if(r.startsWith('infinite_bad_rows'))return 'client quá 90 giây chưa trả đủ 3 dòng boss, vẫn giữ map vô hạn để không mất lượt';
    if(r==='infinite_scene_reserved')return 'đang trong map vô hạn nhưng module khác đang giữ lượt scene';
    if(r==='infinite_entry_backoff')return 'vừa xin vào map, chờ 5 giây rồi thử lại';
    if(r==='infinite_waiting_three_boss_rows')return 'client chưa trả đủ 3 dòng boss của map vô hạn';
    if(r==='infinite_waiting_followed_live_boss')return 'chưa có boss nào đang sống để vào';
    if(r==='infinite_waiting_native_config')return 'thiếu cấu hình tab/boss của client';
    if(r==='infinite_waiting_red_dot_priority')return 'đang nhường cho ưu tiên chấm đỏ';
    if(r==='infinite_waiting_safe_common_scene')return 'chưa ở cảnh thường hoặc đang làm việc khác nên chưa vào';
    if(r.startsWith('infinite_bosses_'))return 'đang đánh boss vô hạn, đã hạ '+defeated+'/3';
    if(r==='infinite_lease_lost')return 'mất lượt scene, đang xin lại';
    if(r.startsWith('yield_event_keep_infinite_scene'))return 'nhường sự kiện nhưng vẫn giữ map vô hạn, chưa hạ đủ 3 boss';
    if(r.startsWith('priority_over_event_'))return 'thần thú đang ưu tiên cao nhất, không nhường sự kiện '+r.slice(20);
    // The map also stalls on floor-2 reasons, and those were the ones the
    // dashboard showed as an empty line. Anything unknown still prints, so the
    // panel never goes blank while the module is alive.
    if(FLOOR2_DIAGNOSIS[r])return FLOOR2_DIAGNOSIS[r];
    if(r.startsWith('native_boss_'))return 'đang đánh boss tầng '+bossLevel;
    if(r==='native_collect_path')return 'đang đi thu thập Phượng Huyết / Long Phách';
    if(r.startsWith('yield_event_'))return 'nhường cho sự kiện';
    if(r==='error')return 'lỗi: '+(S.lastError||'không rõ');
    return r?'đang ở trạng thái '+r:'';
  }

  function status(){
    const now=Date.now(),cycle=infiniteCycle(now),lp=longPhachWindow(now),br=bossRespawnWindow(now);
    const defeatedCount=Object.keys(S.infinite.defeated||{}).length,catalog=W.KVPV_SKILL_CATALOG;

    return {

      enabled:S.enabled,

      phase:S.phase,

      reason:S.reason,

      collectionLayer:2,

      bossLevel,
      bossSelection:manualBossLevel!==null?'manual_override':'lv900_only_by_ack',
      bossOrder:bossOrder.slice(),infiniteFirst:true,infiniteDoneToday:infiniteDoneToday(cycle),
      priority:{highest:false,overEvent:false,overQuest:true,overRedDot:true,redDotWouldBlock:redDotBlocksProgression()},
      infiniteCycle:cycle,longPhachWait:lp,boss900RespawnWait:br,
      nextBossEtaMs:br.remainingMs>0&&lp.remainingMs>0?Math.min(br.remainingMs,lp.remainingMs):Math.max(br.remainingMs,lp.remainingMs),
      diagnosis:S.manualInside?'map thủ công, không tự thoát':
        S.phase==='ACTIVE'?'đang đánh boss/nhặt quota Thần Thú Đảo':
        S.phase==='ENTERING'?'đang vào Thần Thú Đảo':
        S.phase==='EXITING'?'đang thoát Thần Thú Đảo nhường việc khác':'đang chờ boss/quota Thần Thú Đảo tới giờ',
      bossRespawnPending:S.bossRespawnPending===true,lastBossTargetLevel:S.lastBossTargetLevel||0,
      infiniteProgress:defeatedCount+'/3',
      infiniteDiagnosis:infiniteDiagnosis(lp,defeatedCount),
      infiniteExit:{pending:S.infinite.donePending===true,attempts:Number(S.infinite.exitAttempts)||0,maxAttempts:INFINITE_EXIT_MAX_TRIES,nextRetryInMs:S.infinite.exitAt?Math.max(0,INFINITE_EXIT_RETRY_MS-(now-Number(S.infinite.exitAt))):0},
      infiniteUnseen:Object.keys(S.infinite.unseenAt||{}).length,
      availableBossLevels:S.bossCandidates.slice(),bossFailures:S.bossFailures,

      bossLayer:bossLayer(),manualInside:S.manualInside,manualInsideAgeMs:S.manualInside&&S.manualInsideSince?Date.now()-S.manualInsideSince:0,bossWanted:S.bossWanted,bossMismatch:S.bossMismatch,bossMismatchCount:S.bossMismatchCount,bossAdaptedLevel:S.bossAdaptedLevel||null,
      // Server-written native auto flag: distinguishes "native auto off"
      // from "bot hook is holding the native MA sequence back".
      nativeAutoEnter:model()?.autoEnter===true?true:model()?.autoEnter===false?false:null,
      deadSinceMs:S.deadSince?Date.now()-S.deadSince:0,

      quota:snapshot(),

      lastError:S.lastError,

      allowKNB:false,
      basicCombat:{enabled:true,active:S.bossCombatOcc!==null&&S.lease,skillIds:[...(catalog?.basicIds??[]),...(catalog?.activeIds??[])],goal:310,pollMs:100,casts:B.casts,moves:B.moves,distance:B.distance,reason:B.reason,filteredNon8001:B.filtered,moveStallStops:B.stall.stops,moveStallAngleDeg:Math.round((B.stall.angle||0)*180/Math.PI)}

    };

  }
__esmLocal65=status;




/* ---- [8] Bảng Thần Thú + watchThanThu ---- */
  function thanThuTable(){
    if(!S.enabled)return;
    const at=Date.now();
    if(at-S.lastTableHook<250)return;
    S.lastTableHook=at;
    const later=W.setTimeout;
    if(typeof later==='function')later(()=>{if(S.enabled)tick();});
  }
  const thanThuListener={on:thanThuTable},THAN_THU_CODES=[6304,6305,6306];
  function watchThanThu(){
    const notify=W._Sa?.notify;
    if(S.tableHook||typeof notify?.on!=='function'||typeof notify?.off!=='function')return;
    for(const code of THAN_THU_CODES)notify.on(code,thanThuListener,thanThuListener.on);
    S.tableHook=true;
  }
  function unwatchThanThu(){
    const notify=W._Sa?.notify;
    if(!S.tableHook||typeof notify?.off!=='function')return;
    for(const code of THAN_THU_CODES)notify.off(code,thanThuListener,thanThuListener.on);
    S.tableHook=false;
  }

/* ---- [9] stop / start ---- */
  function stop(){

    S.enabled=false;unwatchThanThu();

    if(S.timer!==null){

      (__getKVPV10()?.timers?.clearInterval??W.clearInterval)(S.timer);

      S.timer=null;

    }

    release();releaseBasicGuard();

    S.phase='OFF';

  }
__esmLocal66=stop;




  function start(){

    if(S.timer!==null)return;

    S.enabled=true;

    const schedule=__getKVPV10()?.timers?.setInterval??W.setInterval;
    if(typeof W.setInterval==='function'&&typeof schedule==='function')S.timer=schedule(__captureESMFunction((__esmLocal68=(()=>{const bossActive=S.enabled&&S.lease&&S.phase==='ACTIVE'&&S.bossCombatOcc!==null;if(bossActive||B.guard)basicBossTick();const now=Date.now();if(now-B.lastMainTick>=(bossActive?500:1000)){B.lastMainTick=now;tick();}})),""),50);
    else S.timer=schedule(tick,1000);

    watchThanThu();tick();

  }
__esmLocal67=start;




/* ---- [10] KVPV_BEAST_ISLAND + api công khai ---- */
  W.KVPV_BEAST_ISLAND=Object.freeze({

    start,

    stop,

    sync:tick,
    basicCombatReady,

    setBossLevel,
    handlesInfinite:__captureESMFunction((__esmLocal69=(()=>true)),"handlesInfinite"),

    status,

    _handoff:__captureESMFunction((__esmLocal70=(()=>({actor,bossLevel,manualBossLevel,lastEntry:S.lastEntry,infinite:S.infinite}))),"_handoff")

  });

  start();

})),""))();


}
export {getKVPV_BEAST_ISLAND} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BEAST_ISLAND(){return globalThis.KVPV_BEAST_ISLAND;},
});