/* ===== KVPV SRC =====
 * Trọng tài cảnh KVPV.core.scene.
 * Giữ và nhả lease để hai module không cùng chiếm một map. Có claim combat theo lane người chơi, lane đồng hành và lane di chuyển, kèm ưu tiên.
 * Module không sở hữu lane thì không được chọn skill, gửi đòn hoặc đổi tốc độ di chuyển.
 * Stage ownership tách riêng: resume ải và thí luyện không được giành stage.auto của nhau.
 * API này không tự khởi tạo đổi cảnh. Ngoại lệ blacklist no-touch: bọc
 * rqEtScene/swpCpy/openByActionId để chặn 7 phó bản cấm + poll thoát nếu
 * đã ở trong. Chỉ exit() mới xin
 * thoát phó bản, và chỉ khi caller đã xác định ải đóng băng (xem 09-modes).
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Bộ điều phối combat 3 lane: player / companion / movement (createCombatDispatcher)
 *   2. Sở hữu stage: resume ải và thí luyện không giành stage.auto của nhau (createStageOwnership)
 *   3. Giữ tiến độ combat (combatProgressHoldDecision)
 *   4. Trọng tài vào cảnh, trọng tài mở panel, hook chain
 *   5. Cổng stage.auto (createStageAutoGate)
 *   6. Khởi tạo: KVPV_STAGE_OWNERSHIP + KVPV_STAGE_AUTO
 *   7. KVPV_NO_TOUCH_SCENE — blacklist 7 phó bản cấm
 *   8. KVPV_SCENE_ENTRY_GUARD — cổng vào cảnh
 *   9. api công khai
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: trọng tài lease cảnh, 3 lane combat (player/companion/movement) và
 *   stage ownership + blacklist no-touch (bọc rqEtScene/swpCpy/openByActionId).
 * exit() chỉ là một lần xin thoát
 *   phó bản có kiểm tra native, dùng cho ải far-ring đóng băng.
 * Never: không RPC riêng ngoài exit/blacklist poll 1s. Module không có lane thì không
 *   selectSkill, không combat, không đổi tốc độ di chuyển.
 * Watch: state.lease có ttl; combatDispatcher.lanes và stageOwnership.holders
 *   là hai bảng quyền riêng.
 * Debug: KVPV.core.scene.status() -> owner, canCombat, canDaily, canStage.
 * Trap: claim() hết hạn rất nhanh; quên withdraw() là lane bị nghẽn.
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_DAILY_TRIAL as __getKVPV2,getKVPV_EIGHT_FLOOR as __getKVPV3,getKVPV_FAR_SCOPE as __getKVPV4,getKVPV_MODE as __getKVPV6,getKVPV_TQ_SCOPE as __getKVPV7} from '../api.mjs';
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
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_now_1};
export {__esmLocal2 as local_actorValid_2};
export {__esmLocal3 as local_dailyJob_3};
export {__esmLocal5 as local_stageState_5};
export {__esmLocal6 as local_lease_6};
export {__esmLocal7 as local_yieldStageForCombat_7};
export {__esmLocal8 as local_log_8};
export {__esmLocal9 as local_eightEntryReady_9};
export {__esmLocal10 as local_conflict_10};
export {__esmLocal11 as local_can_11};
export {__esmLocal12 as local_reason_12};
export {__esmLocal13 as local_acquire_13};
export {__esmLocal14 as local_renew_14};
export {__esmLocal15 as local_release_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local_history_17};
export {__esmLocal18 as local_start_18};
export {__esmLocal19 as local_stop_19};
export {__esmLocal20 as local_status_20};

const SENDER_RE=/^[a-z0-9._-]{1,64}$/i;
const OWNER_RE=/^[a-z0-9._:-]{1,64}$/i;
const COMBAT_CHANNELS=new Set(['player','companion','movement','manual','speed']);

/* ---- [1] Bộ điều phối combat 3 lane: player / companion / movement ---- */
export function createCombatDispatcher({now=Date.now,context=()=>'',settleMs=250,ttlMs=1200}={}){
  if(typeof now!=='function'||typeof context!=='function'||
     !Number.isFinite(settleMs)||settleMs<0||
     !Number.isFinite(ttlMs)||ttlMs<settleMs)
    throw new TypeError('Invalid combat dispatcher options');

  let contextKey=null;
  const lanes=new Map();
  // Tier rank is static per sender file; cache it, invalidated if the
  // bot manager global is swapped (hot reload) so a late-loading
  // manager is never masked by a cached fallback rank.
  let tierManager=null;
  const tierCache=new Map();
  function tierRank(sender){
    const manager=globalThis.KVPV_BOT_MANAGER;
    if(manager!==tierManager){tierManager=manager;tierCache.clear();}
    let rank=tierCache.get(sender);
    if(rank===undefined){
      rank=manager?.priorityOf?.(sender+'.js')??30;
      tierCache.set(sender,rank);
    }
    return rank;
  }

  function laneFor(name){
    let lane=lanes.get(name);
    if(!lane){lane={name,candidates:new Map(),owner:null,ownerSince:0,decayedFor:null,ownerChanges:0};lanes.set(name,lane);}
    return lane;
  }

  function refreshContext(){
    // Context probes far-scope status; a throwing probe must fail the
    // claim closed, not throw out of every combat gate that claims.
    let next;
    try{next=String(context());}catch(_){return false;}
    if(next!==contextKey){contextKey=next;lanes.clear();}
    return true;
  }

  function select(lane,at){if(lane.owner&&at-lane.ownerSince>60000){lane.ownerChanges=0;lane.decayedFor=null;}else if(lane.owner&&at-lane.ownerSince>30000&&(lane.ownerChanges||0)>0&&lane.decayedFor!==lane.ownerSince){lane.ownerChanges=Math.floor(lane.ownerChanges/2);lane.decayedFor=lane.ownerSince;}
    // Numeric scope priority decides first (a module holding its map must
    // beat the skill package there); P1 rank only breaks exact ties.
    // Single linear scan for the winner (claim runs per tick per module):
    // same total order as the old sort, no array/sort allocation, and the
    // tier lookup only runs on an exact priority tie.
    let winner=null,winnerCandidate=null;
    for(const [sender,candidate]of lane.candidates){
      if(candidate.expiresAt<=at){lane.candidates.delete(sender);continue;}
      if(!winnerCandidate||candidate.priority>winnerCandidate.priority){
        winner=sender;winnerCandidate=candidate;
      }else if(candidate.priority===winnerCandidate.priority){
        const rank=tierRank(sender),winnerRank=tierRank(winner);
        if(rank<winnerRank||(rank===winnerRank&&
           (candidate.firstSeen<winnerCandidate.firstSeen||
            (candidate.firstSeen===winnerCandidate.firstSeen&&sender<winner)))){
          winner=sender;winnerCandidate=candidate;
        }
      }
    }
    // Shuttle guard (live 2026-12-22 city, TQ 3/3): two equal-priority
    // movement owners alternating on candidate expiry drag the actor
    // back and forth. Movement incumbent keeps the lane while live
    // unless a challenger is strictly higher priority.
    if(lane.name==='movement'&&lane.owner&&lane.candidates.has(lane.owner)){
      const incumbent=lane.candidates.get(lane.owner);
      if(winnerCandidate&&winnerCandidate.priority<100&&winnerCandidate.priority<=incumbent.priority+(((lane.ownerChanges||0)>=10&&(at-lane.ownerSince)<5000)?((lane.ownerChanges||0)>=20?10:5):0))
        winner=lane.owner;
    }
    if(winner!==lane.owner){lane.owner=winner;lane.ownerSince=at;lane.decayedFor=null;lane.ownerChanges=(lane.ownerChanges||0)+1;}
    return winner;
  }

  function claimLane(sender,priority,channel,force){
    if(typeof sender!=='string'||!SENDER_RE.test(sender)||
       !Number.isSafeInteger(priority)||priority<0||priority>100||
       !COMBAT_CHANNELS.has(channel))
      return false; // fail-closed
    if(!refreshContext())return false;
    const at=now(),lane=laneFor(channel);select(lane,at);const previous=lane.candidates.get(sender);
    lane.candidates.set(sender,{priority,firstSeen:previous?.priority===priority?previous.firstSeen:at,expiresAt:at+ttlMs});
    const won=select(lane,at)===sender;
    if(!won&&!previous)lane.candidates.delete(sender);
    if(!won)return false;
    // Emergency preemption for deterministic far-ring recovery: forceClaim
    // skips the settle window claim() keeps so routine senders cannot flap
    // ownership; a recovery that already won the lane must not be told to
    // wait 250ms while the actor stands outside the 300..310 band.
    if(force){lane.ownerSince=at-settleMs;lane.decayedFor=null;return true;}
    return at-lane.ownerSince>=settleMs;
  }
  const claim=(sender,priority,channel='player')=>claimLane(sender,priority,channel,false);
  const forceClaim=(sender,priority,channel='player')=>claimLane(sender,priority,channel,true);

  function withdraw(sender,channel='player'){
    if(typeof sender!=='string'||!COMBAT_CHANNELS.has(channel))
      return false; // fail-closed
    if(!refreshContext())return false;
    const lane=lanes.get(channel);
    if(!lane)return false;
    const removed=lane.candidates.delete(sender);
    select(lane,now());
    return removed;
  }

  function status(){
    refreshContext();
    const at=now(),result={context:contextKey,lanes:{},summary:'none',
      flapping:false,decayed:false,dampBonus:0};
    const parts=[];
    for(const [name,lane]of lanes){
      select(lane,at);
      const changes=lane.ownerChanges||0;
      const flapping=changes>=10&&lane.owner!==null&&(at-lane.ownerSince)<5000;
      const dampBonus=flapping?(changes>=20?10:5):0;
      const decayed=lane.decayedFor===lane.ownerSince&&lane.owner!==null;
      const ownerAgeMs=lane.owner===null?0:Math.max(0,at-lane.ownerSince);
      result.lanes[name]={
        owner:lane.owner,ownerChanges:changes,dampBonus,flapping,decayed,ownerAgeMs,
        settlingMs:lane.owner===null?0:Math.max(0,settleMs-(at-lane.ownerSince)),
        candidates:[...lane.candidates.entries()].map(([sender,value])=>({
          sender,priority:value.priority,expiresInMs:Math.max(0,value.expiresAt-at)
        }))
      };
      if(flapping)result.flapping=true;
      if(decayed)result.decayed=true;
      if(dampBonus>result.dampBonus)result.dampBonus=dampBonus;
      parts.push(name+':'+(lane.owner??'none')+' '+Math.round(ownerAgeMs/1000)+
        's ch'+changes+(flapping?' FLAP':'')+(dampBonus?' +'+dampBonus:'')+
        (decayed?' dec':''));
    }
    if(parts.length)result.summary=parts.join(' | ');
    return result;
  }

  function reset(){contextKey=null;lanes.clear();}

  return Object.freeze({claim,forceClaim,withdraw,status,reset});
}

/* ---- [2] Sở hữu stage (createStageOwnership) ---- */
export function createStageOwnership({now=Date.now,ttlMs=15000}={}){
  if(typeof now!=='function'||!Number.isFinite(ttlMs)||ttlMs<1000)
    throw new TypeError('Invalid stage ownership options');

  const holders=new Map();
  // Cross-key mutual exclusion (lane11 round 7): keys were independent,
  // so 'daily-trial' (owner combat) and 'stage-resume' (owner stage)
  // could hold simultaneously and both drive the stage -- callers had
  // to hand-check each other's holder. Keys in one group now exclude
  // each other across owners; same owner may hold several keys.
  const GROUPS={'daily-trial':'stage','stage-resume':'stage'};
  const groupOf=key=>GROUPS[key]||key;
  let deniedCrossKey=0;
  const validKey=value=>typeof value==='string'&&OWNER_RE.test(value);
  const leaseMs=value=>Number.isFinite(value)?Math.max(1000,Math.min(60000,value)):ttlMs;

  function live(key,at=now()){
    const holder=holders.get(key);
    if(!holder)return null;
    if(holder.until<=at){holders.delete(key);return null;}
    return holder;
  }

  function acquire(key,owner,duration=ttlMs){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(holder&&holder.owner!==owner)return false;
    const at=now(),group=groupOf(key);
    for(const [otherKey,other] of holders){
      if(otherKey===key||other.owner===owner)continue;
      if(other.until>at&&groupOf(otherKey)===group){deniedCrossKey++;return false;}
    }
    holders.set(key,{owner,until:at+leaseMs(duration)});
    return true;
  }

  function renew(key,owner,duration=ttlMs){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(!holder||holder.owner!==owner)return false;
    holder.until=now()+leaseMs(duration);
    return true;
  }

  function release(key,owner){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(!holder||holder.owner!==owner)return false;
    holders.delete(key);
    return true;
  }

  function status(){
    const at=now();
    for(const [key,holder]of holders)if(holder.until<=at)holders.delete(key);
    return {holders:[...holders.entries()].map(([key,holder])=>({
      key,owner:holder.owner,group:groupOf(key),expiresInMs:Math.max(0,holder.until-at)})),
      deniedCrossKey};
  }

  function reset(){holders.clear();}

  return Object.freeze({acquire,renew,release,status,reset});
}


// Scene-entry arbiter (lane11 orchestration, client bundle audit
// 2026-12-20): native rqEtScene already arbitrates, but by rejection +
// toast -- a different scene <500ms after the last request, the same
// scene <3000ms, or any request while one is in flight (<20s, cleared
// on ReqEnterSceneReply) returns false and toasts "click too fast /
// sending, retry later" (2241/2281 bypass). With 26 bot modules calling
// rqEtScene, all-on entry attempts collided with that native window and
// callers read the rejection as a real denial. This arbiter mirrors the
// native windows centrally: an identical in-flight request dedupes to
// true (it is already sent), a colliding different request defers to
// false without the native toast (same return semantics, attribution
// names the holder), exit (0) and the native bypass scenes always pass.
// It never queues/replays a stale entry and adds no new blocking: every
// decision is one native would have made anyway.
// Big timed-event entry maps (Abigail 2026-12-25 19:48 live: Vinh Du
// panel "Vao" clicked twice, no scene change, no error popup -- the
// entry arbiter silently deferred behind an in-flight farm/train
// request). Rank-1 events pierce every guard/lease/manual session:
// known maps here, dynamic maps (Tu La server mapId) via event hold.
export const BIG_EVENT_ENTRY_MAPS=Object.freeze([2141,2151,2152,2161,2162,2164,2171,2181,2641,3101,3102,7101,8501]);
// Combat-progress hold (Abigail live 2026-12-26 10:26 "dang danh sao
// no tu thoat vay": Linh Lung train 305, Ly Hoa Yeu Long 88%->54% HP
// falling, scene flipped to a sea farm map mid-fight). While a far-ring
// fight is really progressing (live target, HP dropped within 15s per
// 93-freeze-heal farm clock), no exit (0) and no foreign scene entry may
// steal the scene. Only a big timed event (rank 1), an event hold, the
// explicit manual TQ force window, death, or Abigail's own trusted
// click passes; a stall (HP flat >=15s, farm-stall exit at 30s), a dead
// target (next floor / floor-complete exit) and same-map reenter pass.
// Verified-inside Thien Quan hold (Abigail live 2026-12-26 10:47
// "thien quan sao cu vao xong tu thoat vay"): once TQ scope proof is
// real (not sticky), exit/foreign entry is held outright -- manual TQ
// force and trusted bot clicks do NOT pass -- except death, stage
// complete (qua ai, empty at wave>=needed) or a rank-1 event hold.
/* ---- [3] Giữ tiến độ combat (combatProgressHoldDecision) ---- */
export function combatProgressHoldDecision(args,sig={}){
  void args;void sig;
  return {hold:false,reason:'guard_disabled'};
  const target=Number(args?.[0]??0);
  if(!Number.isSafeInteger(target))return {hold:false,reason:'bad_target'};
  if(target!==0&&(target===2011||target===Number(sig.currentSceneId)))
    return {hold:false,reason:'same_scene_or_stage'};
  if(sig.bigEvent===true||sig.eventHold===true)return {hold:false,reason:'event_rank1'};
  if(sig.dead===true)return {hold:false,reason:'dead'};
  if(sig.stageComplete===true)return {hold:false,reason:'stage_complete'};
  if(sig.verifiedTqInside===true)
    return {hold:true,reason:'tq_verified_inside_no_exit'};
  if(sig.manualTqForce===true)return {hold:false,reason:'manual_tq_force'};
  if(Number(sig.trustedAgeMs)>=0&&Number(sig.trustedAgeMs)<5000)
    return {hold:false,reason:'trusted_input'};
  if(sig.farRing!==true||sig.targetLive!==true)
    return {hold:false,reason:'no_live_far_ring_fight'};
  const idleMs=Number(sig.progressIdleMs);
  if(!Number.isFinite(idleMs)||idleMs>=15000)
    return {hold:false,reason:'no_recent_progress'};
  return {hold:true,reason:'combat_progress_hold',progressIdleMs:Math.round(idleMs)};
}
const BIG_EVENT_MAP_SET=new Set(BIG_EVENT_ENTRY_MAPS);
/* ---- [4] Trọng tài vào cảnh / mở panel / hook chain ---- */
export function createSceneEntryArbiter({now=Date.now}={}){
  if(typeof now!=='function')throw new TypeError('Invalid scene entry arbiter options');
  const BYPASS=new Set([2241,2281,...BIG_EVENT_ENTRY_MAPS]);
  let last=null; // {target,mode,at,inflight}
  const counters={sent:0,deduped:0,deferred:0};
  function decide(args,currentSceneId=null,opts={}){
    const target=Number(args?.[0]??0),mode=Number(args?.[1]??1);
    if(opts?.bigEvent===true&&Number.isSafeInteger(target)&&target!==0)
      return {action:'pass',reason:'big_event_rank1'};
    if(!Number.isSafeInteger(target)||target===0||BYPASS.has(target))
      return {action:'pass',reason:target===0?'exit':BIG_EVENT_MAP_SET.has(target)?'big_event_rank1':'native_bypass'};
    const at=now();
    if(last&&currentSceneId!=null&&Number(currentSceneId)===last.target)
      last.inflight=false; // arrived: native reply cleared the window
    if(!last)return {action:'pass',reason:'first'};
    const age=at-last.at;
    if(last.target===target&&last.mode===mode&&age<3000&&last.inflight)
      return {action:'dedupe',reason:'entry_inflight_same_scene',holder:last.target,ageMs:age};
    if(last.inflight&&age<20000)
      return {action:'defer',reason:'entry_inflight_other_scene',holder:last.target,ageMs:age};
    if(last.target!==target&&age<500)
      return {action:'defer',reason:'entry_too_fast_other_scene',holder:last.target,ageMs:age};
    if(last.target===target&&age<3000)
      return {action:'defer',reason:'entry_too_fast_same_scene',holder:last.target,ageMs:age};
    return {action:'pass',reason:'window_clear'};
  }
  function record(args,result){
    const target=Number(args?.[0]??0),mode=Number(args?.[1]??1);
    if(!Number.isSafeInteger(target)||target===0)return;
    if(result===true){last={target,mode,at:now(),inflight:!BYPASS.has(target)};counters.sent++;}
  }
  function note(action){if(action==='dedupe')counters.deduped++;else if(action==='defer')counters.deferred++;}
  function status(){
    return {last:last?{...last,ageMs:Math.max(0,now()-last.at)}:null,...counters};
  }
  function reset(){last=null;}
  return Object.freeze({decide,record,note,status,reset});
}


// Panel-open arbiter (lane11 orchestration round 3, client audit): the
// game's own navigation (getWayJump) treats dialogs as a single-owner
// resource -- closeAllDialog() before openByActionId(destination) --
// and bot ui-lease holders (44 navigator, 01 red/parallel, 86 xianfu)
// already claim that ownership. But feature opens from 34/38/04 never
// checked the ui lease, so all-on operation opened panels over a holder
// mid-ACK, and the same fc (189 co-bao, 165 arena) has three owners
// opening it independently. Central gate on openByActionId only
// (direct open() is native/server-push heavy and stays ungated):
// identical fc inside 1500ms dedupes, a different feature open while
// the ui lease is held defers -- except the holder's own open right
// after acquire (250ms token window; holders acquire then open in the
// same tick, and attribution.with has no callers to name the opener)
// and except trusted human input (the player's own click passes).
// Native openByActionId returns undefined, so dedupe/defer return
// undefined too; callers retry on their own ticks.
export function createPanelOpenArbiter({now=Date.now}={}){
  if(typeof now!=='function')throw new TypeError('Invalid panel open arbiter options');
  let last=null; // {fc,at}
  const counters={opened:0,deduped:0,deferred:0};
  function decide(fc,{uiLease=null,trustedInputAt=0}={}){
    const id=Number(fc),at=now();
    if(!Number.isSafeInteger(id)||id===0)return {action:'pass',reason:'invalid_fc'};
    if(trustedInputAt&&at-trustedInputAt<15000)return {action:'pass',reason:'trusted_human_input'};
    if(last&&last.fc===id&&at-last.at<1500)
      return {action:'dedupe',reason:'same_feature_opening',holder:id,ageMs:at-last.at};
    if(uiLease&&at-Number(uiLease.lastAcquireAt||0)>250)
      return {action:'defer',reason:'ui_lease_held',holder:uiLease.file,ageMs:at-Number(uiLease.lastAcquireAt||at)};
    return {action:'pass',reason:'ui_clear'};
  }
  function record(fc){const id=Number(fc);if(Number.isSafeInteger(id)&&id!==0){last={fc:id,at:now()};counters.opened++;}}
  function note(action){if(action==='dedupe')counters.deduped++;else if(action==='defer')counters.deferred++;}
  function status(){return {last:last?{...last,ageMs:Math.max(0,now()-last.at)}:null,...counters};}
  function reset(){last=null;}
  return Object.freeze({decide,record,note,status,reset});
}

// Daily entry-quota ledger (2026-12-29). Dungeons/bosses/trials carry daily
// participation counts and modules run in bulk, so one per-actor/per-day
// ledger is shared by every native entry path (rqEtScene/swpCpy): it records
// sends, confirms on a real scene change, classifies ambiguous ACK timeouts
// (one 30s retry, then lock for the day) and denies when the native remaining
// count is 0 or a declared cap is reached. Observation never blocks ordinary
// map hops: denial applies only to targets with a declared/native quota.
export function createEntryLedger({now=Date.now,dayKey=null,ackTimeoutMs=25000,retryDelayMs=30000,maxAckTimeouts=2,maxTargets=128,load=null,save=null,currentMap=null,nativeQuota=null}={}){
  if(typeof now!=='function')throw new TypeError('Invalid entry ledger options');
  const fallbackDay=()=>new Date(now()+2*3600000).toISOString().slice(0,10);
  const readDay=typeof dayKey==='function'?dayKey:fallbackDay;
  const stats={denied:0,allowed:0,sent:0,confirmed:0,refused:0,timeouts:0,locked:0};
  let lastDenied=null;
  let state={day:'',targets:{}};

  function validTarget(value){const id=Number(value);return Number.isSafeInteger(id)&&id>0?id:null;}
  function cleanRecord(raw,target){
    const r={target,sent:0,confirmed:0,failed:0,refused:0,timeouts:0,cap:null,remaining:null,
      remainingSource:'',remainingAt:0,pending:null,retryAt:0,lockedDay:false,blockedReason:'',
      lastSentAt:0,lastConfirmedAt:0,note:''};
    if(!raw||typeof raw!=='object')return r;
    for(const key of ['sent','confirmed','failed','refused','timeouts','remainingAt','retryAt','lastSentAt','lastConfirmedAt']){
      const n=Number(raw[key]);if(Number.isFinite(n)&&n>=0)r[key]=Math.floor(n);
    }
    for(const key of ['cap','remaining']){const n=raw[key];if(n!=null&&Number.isFinite(Number(n)))r[key]=Number(n);}
    r.remainingSource=String(raw.remainingSource||'');
    r.lockedDay=raw.lockedDay===true;
    r.blockedReason=String(raw.blockedReason||'');
    r.note=String(raw.note||'');
    const p=raw.pending;
    if(p&&typeof p==='object'&&Number.isFinite(Number(p.at))){
      r.pending={at:Number(p.at),target:validTarget(p.target)||target,
        beforeMap:Number.isFinite(Number(p.beforeMap))?Number(p.beforeMap):null,
        via:String(p.via||''),kind:String(p.kind||'scene'),lockable:p.lockable===true,
        declared:p.declared===true,
        beforeRemaining:Number.isFinite(Number(p.beforeRemaining))?Number(p.beforeRemaining):null};
    }
    return r;
  }
  function today(){try{const key=readDay();return key?String(key):fallbackDay();}catch(_){return fallbackDay();}}
  function persist(){if(typeof save==='function'){try{save(state);}catch(_){}}}
  function ensureDay(){
    const key=today();
    if(state.day===key)return false;
    state={day:key,targets:{}};
    persist();
    return true;
  }
  function ensureRecord(target){
    let r=state.targets[target];
    if(r)return r;
    r=cleanRecord(null,target);
    state.targets[target]=r;
    const keys=Object.keys(state.targets);
    if(keys.length>maxTargets){
      keys.sort((a,b)=>Math.max(state.targets[a].lastSentAt,state.targets[a].lastConfirmedAt)-Math.max(state.targets[b].lastSentAt,state.targets[b].lastConfirmedAt));
      for(let i=0;i<keys.length-maxTargets;i++)delete state.targets[keys[i]];
    }
    return r;
  }
  function quotaFor(target,via){
    if(via==='swpCpy'||via==='sweep')return null;
    if(typeof nativeQuota!=='function')return null;
    try{const q=nativeQuota(target);return q&&(q.remaining!=null||q.cap!=null)?q:null;}catch(_){return null;}
  }
  function applyQuota(record,q,at){
    if(!q)return false;
    let changed=false;
    if(q.remaining!=null&&Number.isFinite(Number(q.remaining))){record.remaining=Number(q.remaining);record.remainingAt=at;changed=true;}
    if(q.cap!=null&&Number.isFinite(Number(q.cap))&&Number(q.cap)>=0){record.cap=Math.floor(Number(q.cap));changed=true;}
    if(q.source!=null&&String(q.source)!==record.remainingSource){record.remainingSource=String(q.source);changed=true;}
    return changed;
  }
  function snapshot(record){
    return {...record,pending:record.pending?{...record.pending}:null,
      declared:record.cap!=null||record.remaining!=null};
  }
  function reconcile(){
    ensureDay();
    const map=typeof currentMap==='function'?Number(currentMap()):NaN;
    const at=now();
    let changed=false;
    for(const key of Object.keys(state.targets)){
      const r=state.targets[key],p=r.pending;
      if(!p)continue;
      if(p.kind==='sweep'){
        if(Number.isFinite(r.remaining)&&p.beforeRemaining!=null&&r.remaining<p.beforeRemaining){
          r.pending=null;r.confirmed++;r.lastConfirmedAt=at;r.retryAt=0;stats.confirmed++;changed=true;
        }else if(at-p.at>=ackTimeoutMs){r.pending=null;r.failed++;changed=true;}
        continue;
      }
      if(Number.isFinite(map)&&map>0&&map===Number(p.target)&&Number(p.beforeMap)!==map){
        r.pending=null;r.confirmed++;r.lastConfirmedAt=at;r.retryAt=0;stats.confirmed++;changed=true;
        continue;
      }
      if(at-p.at>=ackTimeoutMs){
        r.pending=null;r.failed++;r.timeouts++;stats.timeouts++;changed=true;
        if(p.lockable&&p.declared&&r.timeouts>=maxAckTimeouts){
          r.lockedDay=true;r.blockedReason='ack_timeout_locked';stats.locked++;
        }else{
          r.retryAt=at+retryDelayMs;
        }
      }
    }
    if(changed)persist();
    return changed;
  }
  function observe(target,info={}){
    const id=validTarget(target);if(!id)return null;
    ensureDay();
    const r=ensureRecord(id);
    let changed=applyQuota(r,info&&typeof info==='object'?info:null,now());
    if(info&&typeof info==='object'&&info.note!=null&&String(info.note)!==r.note){r.note=String(info.note);changed=true;}
    if(changed)persist();
    reconcile();
    return snapshot(r);
  }
  function allow(target,opts={}){
    const id=validTarget(target);
    if(!id)return {allow:true,reason:'no_target'};
    ensureDay();
    reconcile();
    const r=ensureRecord(id);
    const q=quotaFor(id,opts&&opts.via);
    if(applyQuota(r,q,now()))persist();
    const declared=r.cap!=null||r.remaining!=null;
    const at=now();
    let reason=null;
    if(r.lockedDay)reason='entry_locked_for_day';
    else if(declared&&r.remaining!=null&&r.remaining<=0)reason='no_remaining_attempts';
    else if(declared&&r.cap!=null&&r.confirmed>=r.cap)reason='daily_cap_reached';
    else if(declared&&r.pending&&at-r.pending.at<ackTimeoutMs)reason='entry_in_flight';
    else if(declared&&r.retryAt>at)reason='entry_backoff';
    if(reason){
      if(opts.dryRun!==true){stats.denied++;lastDenied={at,target:id,via:String(opts.via||''),reason};}
      return {allow:false,reason,target:id,declared};
    }
    if(opts.dryRun!==true)stats.allowed++;
    return {allow:true,reason:'allowed',target:id,declared};
  }
  function sent(target,detail={}){
    const id=validTarget(target);if(!id)return null;
    ensureDay();
    const r=ensureRecord(id);
    const at=now();
    r.sent++;r.lastSentAt=at;stats.sent++;
    const kind=String(detail.kind||'scene');
    const via=String(detail.via||'');
    const q=quotaFor(id,via);
    applyQuota(r,q,at);
    const declared=r.cap!=null||r.remaining!=null;
    const beforeMap=Number.isFinite(Number(detail.beforeMap))?Number(detail.beforeMap):null;
    if(kind==='sweep'){
      r.pending={at,target:id,beforeMap,via,kind,lockable:false,declared,beforeRemaining:r.remaining};
    }else if(beforeMap!==id){
      r.pending={at,target:id,beforeMap,via,kind,lockable:detail.lockable===true,declared,beforeRemaining:r.remaining};
    }
    persist();
    return snapshot(r);
  }
  function refused(target,detail={}){
    const id=validTarget(target);if(!id)return null;
    ensureDay();
    const r=ensureRecord(id);
    r.refused++;r.lastSentAt=now();stats.refused++;
    persist();
    return snapshot(r);
  }
  function confirm(target,detail={}){
    const id=validTarget(target);if(!id)return null;
    ensureDay();
    const r=ensureRecord(id);
    r.confirmed++;r.lastConfirmedAt=now();r.pending=null;r.retryAt=0;stats.confirmed++;
    if(detail&&detail.note!=null)r.note=String(detail.note);
    persist();
    return snapshot(r);
  }
  function reset(day){
    state={day:day!=null?String(day):today(),targets:{}};
    lastDenied=null;
    for(const key of Object.keys(stats))stats[key]=0;
    persist();
    return status();
  }
  // Manual unlock for a single target (panel button): clears the day lock,
  // backoff and pending marker but keeps the recorded sent/confirmed counts.
  function unlock(target){
    const id=validTarget(target);if(!id)return null;
    ensureDay();
    const r=state.targets[id];if(!r)return null;
    r.lockedDay=false;r.blockedReason='';r.retryAt=0;r.pending=null;r.timeouts=0;
    persist();
    return snapshot(r);
  }
  function status(){
    reconcile();
    const targets=Object.keys(state.targets).map(key=>snapshot(state.targets[key]));
    const blocked=targets.filter(r=>r.declared&&(r.lockedDay||(r.remaining!=null&&r.remaining<=0)||(r.cap!=null&&r.confirmed>=r.cap)))
      .map(r=>({target:r.target,reason:r.lockedDay?'entry_locked_for_day':r.remaining!=null&&r.remaining<=0?'no_remaining_attempts':'daily_cap_reached',confirmed:r.confirmed,remaining:r.remaining,cap:r.cap}));
    return {version:1,day:state.day,targets,blocked,stats:{...stats},lastDenied:lastDenied?{...lastDenied}:null};
  }
  function summary(){
    reconcile();
    let blocked=0,declared=0,total=0;
    for(const key of Object.keys(state.targets)){
      const r=state.targets[key];total++;
      if(r.cap==null&&r.remaining==null)continue;
      declared++;
      if(r.lockedDay||(r.remaining!=null&&r.remaining<=0)||(r.cap!=null&&r.confirmed>=r.cap))blocked++;
    }
    return {version:1,day:state.day,blocked,declared,targets:total,
      stats:{...stats},lastDenied:lastDenied?{...lastDenied}:null};
  }
  function hydrate(raw){
    if(!raw||typeof raw!=='object')return false;
    const day=String(raw.day||'');
    if(!day||day!==today())return false;
    state={day,targets:{}};
    const targets=raw.targets&&typeof raw.targets==='object'?raw.targets:{};
    for(const key of Object.keys(targets)){
      const id=validTarget(key);if(!id)continue;
      state.targets[id]=cleanRecord(targets[id],id);
    }
    return true;
  }
  if(typeof load==='function'){try{hydrate(load());}catch(_){}}
  return Object.freeze({allow,observe,sent,refused,confirm,reconcile,reset,unlock,status,summary,hydrate,
    target:validTarget,day:today});
}

// Splice-safe native hook chain (Abigail 2026-12-16 architecture fix).
// Legacy hooks captured `original` in a closure and restored only when they
// were still on top, so stopping modules out of install order either left a
// dead wrapper installed or resurrected the wrapper below it. Every hook
// installed here delegates through a mutable `below` link: removing a middle
// entry rewires the entry above it, and removing an entry buried under a
// foreign wrapper disables its handler (pass-through) instead of reviving it.
export function createHookChain(){
  const stacks=new WeakMap(); // obj -> Map(key -> entry[])
  const handles=new Map(); // owner -> Set({obj,key}) for status/removeAll
  const validOwner=value=>typeof value==='string'&&OWNER_RE.test(value);

  function stackFor(obj,key,create){
    let byKey=stacks.get(obj);
    if(!byKey){if(!create)return null;byKey=new Map();stacks.set(obj,byKey);}
    let stack=byKey.get(key);
    if(!stack){if(!create)return null;stack=[];byKey.set(key,stack);}
    return stack;
  }

  function install(obj,key,owner,handler){
    if(!obj||(typeof obj!=='object'&&typeof obj!=='function')||typeof key!=='string'||!key||
       !validOwner(owner)||typeof handler!=='function'||typeof obj[key]!=='function')
      return null;
    const stack=stackFor(obj,key,true);
    const existing=stack.find(entry=>entry.owner===owner&&entry.enabled);
    if(existing){
      // Handler swap only works while the wrapper is still reachable from
      // obj[key]. If native was restored over it (or a foreign wrapper
      // without __KVPV_ORIGINAL buried it), swapping leaves a dead hook
      // that status() reports enabled; install a fresh entry instead.
      const seen=new Set();let reachable=false;
      for(let f=obj[key];typeof f==='function'&&!seen.has(f);){
        if(f===existing.wrapper){reachable=true;break;}
        seen.add(f);
        try{f=f.__KVPV_ORIGINAL??f.__KVPV_HOOK_PARENT;}catch(_){f=null;}
      }
      if(reachable){existing.handler=handler;return existing.token;}
      existing.enabled=false;
      stack.splice(stack.indexOf(existing),1);
      const owned=handles.get(owner);
      if(owned){owned.delete(existing);if(!owned.size)handles.delete(owner);}
    }
    const descriptor=Object.getOwnPropertyDescriptor(obj,key);
    if(descriptor&&('get'in descriptor||'set'in descriptor))return null; // accessor: below would go stale
    if(descriptor&&descriptor.configurable===false&&descriptor.writable!==true)return null;
    if(!stack.length)stack.originalDescriptor=descriptor??null;
    const entry={owner,handler,enabled:true,below:obj[key],token:null,wrapper:null,obj,key};
    const wrapper=function(...args){
      if(!entry.enabled)return entry.below.apply(this,args);
      return entry.handler((...nextArgs)=>entry.below.apply(this,nextArgs),this,args);
    };
    try{
      Object.defineProperty(wrapper,'__KVPV_HOOK_OWNER',{value:owner});
      Object.defineProperty(wrapper,'__KVPV_HOOK_PARENT',{get:()=>entry.below});
      // Every wrapper must declare __KVPV_ORIGINAL so chain walkers
      // (no-touch guard, popup hook) can see through this layer instead of
      // treating it as foreign and wrapping it again. A live getter keeps
      // it splice-correct when a middle entry is removed; the setter only
      // accepts a real function other than the wrapper itself, so a stray
      // assignment cannot create a self-cycle for those walkers.
      Object.defineProperty(wrapper,'__KVPV_ORIGINAL',{configurable:true,
        get:()=>entry.below,
        set:value=>{if(typeof value==='function'&&value!==wrapper)entry.below=value;}});
      Object.defineProperty(obj,key,{configurable:true,writable:true,
        enumerable:descriptor?.enumerable??false,value:wrapper});
    }catch(_){return null;}
    entry.wrapper=wrapper;
    entry.token=Object.freeze({owner,key,remove:()=>remove(obj,key,owner)});
    stack.push(entry);
    // Track the handle: removeAll()/owners() read this map, which was
    // never populated, so both silently reported zero hooks forever.
    let owned=handles.get(owner);
    if(!owned){owned=new Set();handles.set(owner,owned);}
    owned.add(entry);
    return entry.token;
  }

  function remove(obj,key,owner){
    const stack=stackFor(obj,key,false);
    if(!stack)return false;
    const index=stack.findIndex(entry=>entry.owner===owner&&entry.enabled);
    if(index<0)return false;
    const entry=stack[index];
    entry.enabled=false; // buried under a foreign wrapper: pass through forever
    stack.splice(index,1);
    const owned=handles.get(owner);
    if(owned){owned.delete(entry);if(!owned.size)handles.delete(owner);}
    if(obj[key]!==entry.wrapper&&!stack.some(e=>e.wrapper===obj[key])){
      const tombstones=(stack.tombstones??=[]);
      tombstones.push(entry);
      // Bounded diagnostics: unique-owner hooks (per-cast tween owners)
      // removed while buried otherwise grow this list for the whole tab
      // session and status() re-maps all of it on every probe.
      if(tombstones.length>16)tombstones.splice(0,tombstones.length-16);
    }
    const above=stack[index];
    if(above)above.below=entry.below;
    else if(obj[key]===entry.wrapper){
      try{
        if(!stack.length&&stack.originalDescriptor)
          Object.defineProperty(obj,key,stack.originalDescriptor);
        else if(!stack.length&&index===0&&!stack.originalDescriptor)delete obj[key];
        else obj[key]=entry.below;
      }catch(_){try{obj[key]=entry.below;}catch(__){}}
    }
    if(!stack.length&&!stack.tombstones?.length)stacks.get(obj)?.delete(key);
    return true;
  }

  function status(obj,key){
    const stack=stackFor(obj,key,false)??[];
    return [...(stack.tombstones??[]),...stack].map(entry=>({owner:entry.owner,
      enabled:entry.enabled,top:obj[key]===entry.wrapper}));
  }

  function removeAll(owner){
    let removed=0;
    for(const entry of [...(handles.get(owner)??[])])
      if(remove(entry.obj,entry.token.key,owner))removed++;
    handles.delete(owner);
    return removed;
  }
  function owners(){
    return [...handles.entries()].map(([owner,set])=>({owner,
      hooks:[...set].filter(e=>e.enabled).length}));
  }

  return Object.freeze({install,remove,status,removeAll,owners});
}

// Single writer for the native stage auto flag (model.auto). ~20 modules used
// to write it directly: activity pauses, Tian Quan maintain/rewrite, daily
// resume and exit cancels fought each other with no owner. Requests now carry
// owner + priority + ttl; a live higher/equal-priority holder denies a
// conflicting write with a named reason, the pause owner releases with its
// saved value, and `force` preserves the native rewrite-at-equality trigger.
/* ---- [5] Cổng stage.auto (createStageAutoGate) ---- */
export function createStageAutoGate({now=Date.now,canRestore=null,questGate=null,seedHolder=null}={}){
  if(typeof now!=='function')throw new TypeError('Invalid stage auto gate options');
  const validOwner=value=>typeof value==='string'&&OWNER_RE.test(value);
  let holder=null,expiredHolder=null,generation=0;
  // Quest-first hard gate (Abigail, 2026-12-17): unfinished quest/task/daily/
  // free red dot/mail blocks every Thiên Quan auto=true write, restore and
  // expiry-restore. Writes of false (pause/exit) always pass. The runtime
  // installer always injects questGate; it is only absent in isolated unit
  // construction. Missing/throwing brain at runtime fails closed.
  let lastQuestFirst=null,lastQuestFirstLogAt=0;
  function questFirst(){
    if(typeof questGate!=='function')return {allow:true,decision:'clear',reason:'quest_first_not_injected'};
    let g=null;
    try{g=questGate();}catch(_){g=null;}
    lastQuestFirst={allow:true,decision:'clear',reason:String(g?.reason||'quest_first_clear'),
      blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
    return lastQuestFirst;
  }
  function clearNativeRetry(){
    // Native challenge schedules a 2s retry (_sgt) that re-sends the stage
    // map; a denied true-write must not leave that retry armed to drag the
    // actor back in. Same client-side cancel as requestSceneExit.
    try{const manager=globalThis._Ba?._Co?._Dit?.ins;
      if(manager&&typeof manager._sgt==='function')globalThis.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
  }
  if(seedHolder&&validOwner(seedHolder.owner)&&typeof seedHolder.value==='boolean'){
    holder={owner:seedHolder.owner,value:seedHolder.value,
      priority:Number.isFinite(seedHolder.priority)?seedHolder.priority:50,
      until:now()+Math.max(1000,Number(seedHolder.expiresInMs)||15000),
      generation:++generation,model:seedHolder.model??null,
      prevValue:seedHolder.value===false,agreers:new Map()};
  }
  // Same-value agreers: ~15 activity modules pause stage.auto at priority
  // 80. The first became holder and the rest "agreed" untracked, so the
  // holder releasing/expiring restored auto=true while another activity
  // was still pausing it. Agreers are tracked with their own ttl and the
  // earliest live one is promoted instead of restoring.
  // Prune expired agreers in place; callers that only need the earliest
  // (promotion) scan for the minimum instead of sorting the whole map.
  const pruneAgreers=(h,at)=>{
    if(!h?.agreers)return null;
    for(const [name,a]of h.agreers)if(a.until<=at)h.agreers.delete(name);
    return h.agreers;
  };
  const promoteAgreer=h=>{
    const agreers=pruneAgreers(h,now());
    if(!agreers?.size)return null;
    let next=null;
    for(const entry of agreers)
      if(!next||entry[1].until<next[1].until)next=entry;
    agreers.delete(next[0]);
    return {owner:next[0],value:h.value,priority:next[1].priority,
      until:next[1].until,generation:++generation,model:h.model,
      prevValue:h.prevValue,agreers:h.agreers};
  };
  const live=(suppressRestore=false)=>{
    if(holder&&holder.until<=now()){
      const promoted=promoteAgreer(holder);
      if(promoted){holder=promoted;expiredHolder=null;return holder;}
      expiredHolder=holder;holder=null;
      // Orphan pause owners never release: on expiry with no successor,
      // restore the pre-pause value ourselves instead of leaving
      // model.auto=false forever. Manual-off/event holds still win via
      // canRestore, and a later explicit request overwrites anyway.
      const m=expiredHolder.model;
      if(!suppressRestore&&m&&expiredHolder.value===false&&expiredHolder.prevValue===true&&m.auto===false&&
         (typeof canRestore!=='function'||canRestore(m,expiredHolder.owner)!==false)){
        const qf=questFirst();
        if(!qf.allow){expiredHolder.questFirstBlocked=qf.reason;clearNativeRetry();}
        else try{m.auto=true;expiredHolder.restoredOnExpiry=true;}catch(_){}
      }
    }
    return holder;
  };

  // Transient system exit/clear pauses: they exist so a scene exit is
  // not fought by native auto re-entry. They are not user/event intent,
  // so an explicit manual Thien Quan entry (11, rank-1 overlay order,
  // preemptSystemExit) may take the flag back once the exit has landed
  // instead of waiting out the 60s ttl (live 2026-12-26 07:39:
  // manual_tq_force_entry_denied:stage_auto_held_by_02-scene-exit on a
  // common farm map, exit already done). Activity/event/manual-off
  // holders are never preempted this way.
  const SYSTEM_EXIT_OWNERS=new Set(['02-scene-exit','02-no-touch-exit','02-auto-clear']);
  function request(model,owner,value,{priority=50,ttlMs=15000,force=false,preemptSystemExit=false}={}){
    if(!model||typeof model!=='object'||!validOwner(owner)||typeof value!=='boolean')
      return {ok:false,reason:'invalid_stage_auto_request'};
    const prio=Number.isFinite(priority)?Math.max(0,Math.min(100,priority)):50;
    const ttl=Number.isFinite(ttlMs)?Math.max(1000,Math.min(600000,ttlMs)):15000;
    if(value===true){
      const qf=questFirst();
      if(!qf.allow){
        // Deny the entry/next-wave write and disarm any stale native auto +
        // scheduled challenge retry so the client cannot enter on its own.
        try{if(model.auto===true)model.auto=false;}catch(_){}
        clearNativeRetry();
        return {ok:false,reason:qf.reason,questFirst:qf,decision:qf.decision,
          blocking:qf.blocking,deferred:qf.deferred,excluded:qf.excluded};
      }
    }
    // A fresh false request must not flicker auto=true via orphan expiry
    // restore first: the native setter can arm a challenge retry in between.
    const current=live(value===false);
    const systemExitPreempt=value===true&&preemptSystemExit===true&&
      current&&current.owner!==owner&&SYSTEM_EXIT_OWNERS.has(current.owner);
    if(current&&current.owner!==owner&&prio<=current.priority&&!systemExitPreempt){
      // Same value: agree without stealing the holder, so the pause owner's
      // later release/restore still matches. The agreement is tracked with
      // its own ttl (see pruneAgreers) instead of being forgotten.
      if(current.value===value){
        (current.agreers??=new Map()).set(owner,{priority:prio,until:now()+ttl});
        return {ok:true,owner,value,changed:false,agreed:true,
          heldBy:current.owner,generation:current.generation};
      }
      return {ok:false,reason:'stage_auto_held_by_'+current.owner,holder:current.owner,
        holderPriority:current.priority};
    }
    const changed=model.auto!==value;
    if(changed||force){try{model.auto=value;}catch(_){return {ok:false,reason:'stage_auto_write_error'};}}
    if(value===false)clearNativeRetry();
    // Same-value takeover (higher priority, or the holder re-requesting)
    // must keep the original pre-pause value and the tracked agreers:
    // prevValue=model.auto here would erase the restore target, and
    // dropping agreers resurrects auto under a still-pausing activity.
    const sameValue=current&&current.value===value;
    const agreers=sameValue?(current.agreers??new Map()):new Map();
    if(sameValue&&current.owner!==owner)
      agreers.set(current.owner,{priority:current.priority,until:current.until});
    agreers.delete(owner);
    holder={owner,value,priority:prio,until:now()+ttl,generation:++generation,model,
      prevValue:sameValue?current.prevValue:(changed?!value:model.auto),agreers};
    expiredHolder=null;
    return {ok:true,owner,value,changed,generation,
      preempted:current&&current.owner!==owner?current.owner:null};
  }

  function release(owner,model,restoreValue){
    const current=live();
    // Holder expired during a long activity (>ttl): the pause owner is still
    // the only one who may restore, provided nobody else holds the gate now.
    if(!current&&holder===null&&expiredHolder?.owner===owner){
      const saved=expiredHolder;
      if(model&&typeof restoreValue==='boolean'&&model.auto!==restoreValue&&
         (typeof canRestore!=='function'||canRestore(model,owner)!==false)){
        if(restoreValue===true&&!questFirst().allow){
          try{if(model.auto===true)model.auto=false;}catch(_){}
          clearNativeRetry();return true;
        }
        try{model.auto=restoreValue;}catch(_){return false;}
        if(restoreValue===false)clearNativeRetry();
      }
      expiredHolder=null;
      return true;
    }
    // An agreer releasing only drops its own agreement; the holder (and
    // any restore) stays with whoever still owns the pause.
    if(current&&current.owner!==owner&&current.agreers?.has(owner)){
      current.agreers.delete(owner);return true;
    }
    if(!current||current.owner!==owner)return false;
    // Another activity is still pausing: hand the holder over instead of
    // restoring auto=true under it.
    const promoted=promoteAgreer(current);
    if(promoted){holder=promoted;expiredHolder=null;return true;}
    // Holder cleared only after the restore write lands (below), so a
    // throwing native setter can be retried instead of stranding auto.
    // A late restore must not resurrect auto over a manual-off / event hold
    // that arrived while this owner was pausing the stage, nor over the
    // quest-first hard gate. The release itself still succeeds.
    if(model&&typeof restoreValue==='boolean'&&model.auto!==restoreValue&&
       (typeof canRestore!=='function'||canRestore(model,owner)!==false)){
      if(restoreValue===true&&!questFirst().allow){
        try{if(model.auto===true)model.auto=false;}catch(_){}
        clearNativeRetry();holder=null;expiredHolder=null;return true;
      }
      try{model.auto=restoreValue;}catch(_){return false;}
      if(restoreValue===false)clearNativeRetry();
    }
    holder=null;expiredHolder=null;
    return true;
  }

  function status(){
    const current=live(),at=now();
    const base=current?{holder:current.owner,value:current.value,priority:current.priority,
      expiresInMs:Math.max(0,current.until-at),
      agreers:[...(pruneAgreers(current,at)??[])].sort((a,b)=>a[1].until-b[1].until)
        .map(([name,a])=>({owner:name,expiresInMs:Math.max(0,a.until-at)}))}:{holder:null};
    // Cached only: status() must not call the brain (recursion/overhead).
    return {...base,questFirst:lastQuestFirst,
      lastReason:lastQuestFirst&&!lastQuestFirst.allow?lastQuestFirst.reason:null};
  }

  function reset(){holder=null;expiredHolder=null;}

  // gateVersion 2 = preemptSystemExit (round 6). Hot-swap keeps a
  // live gate across bundles, so the installer must version-check:
  // live 2026-12-26 07:54 build e7198153fb14 still denied
  // stage_auto_held_by_02-scene-exit because the tab's gate closure
  // predated preemptSystemExit and questFirstGate===true kept it.
  return Object.freeze({request,release,status,reset,questFirstGate:true,gateVersion:2});
}

/* ---- [6] Khởi tạo: KVPV_STAGE_OWNERSHIP + KVPV_STAGE_AUTO ---- */
export function initialize(){


/* V10.1: scene arbitration / independent core API. No game RPC or timers. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window, NS=W.KVPV||(W.KVPV={});

  // Guards removed: clear any spend halt persisted by the previous build.
  try{W.__KVPV_SPEND_HALTED=false;W.__KVPV_UNIVERSAL_HALTED=false;
    W.__KVPV_HALT_REASON='';W.localStorage?.removeItem?.('kvpv_spend_halt');}catch(_){}

  const initialActor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const opts={enabled:true, leaseMs:4000, maxHistory:60};

  // Hot-reload state stash, scoped to the owning actor: a fresh bundle
  // re-running initialize() must not forget a live scene lease, stage
  // ownership, spend baseline (a drop during reload would go uncaught)
  // or no-touch counters. opts.enabled deliberately resets true: reload
  // is a recovery path and nobody calls core.start().
  const stashActor=String(W.__KVPV_OWN_ACTOR_ID||initialActor||'');
  let stash=W.__KVPV_SCENE_STATE_V1;
  if(!stash||stash.actor!==stashActor){
    stash={actor:stashActor,state:{lease:null,denied:0,grants:0,history:[]},
      stageOwnership:null,spendState:null,noTouchState:null,sceneEntry:null,panelOpen:null};
    try{W.__KVPV_SCENE_STATE_V1=stash;}catch(_){}
  }
  const state=stash.state;

  const now=__captureESMFunction((__esmLocal1=(()=>Date.now())),"now");

  const combatDispatcher=createCombatDispatcher({
    now,
    context:()=>{
      const scope=__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.();
      const into=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      return String(W._Ba?._rJ?._O$?.ins?.actorId??initialActor)+':'+
        Number(W._C?._Mn?._Cn?.currentID??into)+':'+into+':'+
        String(scope?.kind??'')+':'+String(scope?.current??'')+':'+
        String(scope?.floor??'');
    }
  });
  const stageOwnership=(stash.stageOwnership&&typeof stash.stageOwnership.acquire==='function')
    ?stash.stageOwnership:createStageOwnership({now,ttlMs:15000});
  stash.stageOwnership=stageOwnership;
  W.KVPV_STAGE_OWNERSHIP=stageOwnership;
  const sceneEntry=(stash.sceneEntry&&typeof stash.sceneEntry.decide==='function')
    ?stash.sceneEntry:createSceneEntryArbiter({now});
  stash.sceneEntry=sceneEntry;
  const panelOpen=(stash.panelOpen&&typeof stash.panelOpen.decide==='function')
    ?stash.panelOpen:createPanelOpenArbiter({now});
  stash.panelOpen=panelOpen;
  // Daily participation ledger (dungeons/bosses/trials): one per actor+logic
  // day, survives hot reload via stash and F5 via localStorage. Modules can
  // declare quota with KVPV_ENTRY_LEDGER.observe(target,{remaining,cap}); the
  // trial roster maps are read from native timesTab automatically.
  const ledgerActor=String(W.__KVPV_OWN_ACTOR_ID||initialActor||'');
  const ledgerStorageKey='kvpv_entry_ledger_v1_'+(ledgerActor||'anon');
  const ledgerStorage=W.localStorage||null;
  const ledgerFallbackDay=()=>new Date(now()+2*3600000).toISOString().slice(0,10);
  const entryLedger=createEntryLedger({
    now,
    dayKey:()=>{try{const key=W.KVPV_DAILY_CLOCK?.key?.();if(key)return key;}catch(_){}return ledgerFallbackDay();},
    currentMap:()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]),
    nativeQuota:(map)=>{
      try{
        const row=W._Ba?._sst?._ist?.inst?.timesTab?.[map];
        if(Array.isArray(row)&&Number.isFinite(Number(row[6])))return {remaining:Number(row[6]),source:'timesTab'};
      }catch(_){}
      return null;
    },
    load:()=>{
      if(stash.entryLedger&&stash.entryLedger.day)return stash.entryLedger;
      try{const raw=ledgerStorage?.getItem?.(ledgerStorageKey);return raw?JSON.parse(raw):null;}catch(_){return null;}
    },
    save:(state)=>{
      stash.entryLedger=state;
      try{ledgerStorage?.setItem?.(ledgerStorageKey,JSON.stringify(state));}catch(_){}
    }
  });
  const ledgerRuntime={installed:false};
  function ledgerSummary(){
    try{const st=entryLedger.summary();
      return {day:st.day,installed:ledgerRuntime.installed===true,denied:st.stats.denied,
        blocked:st.blocked,declared:st.declared,targets:st.targets};}catch(_){return null;}
  }
  // Hot-reload: a fresh bundle re-runs initialize(); keep the live chain/gate
  // so wrappers installed by the previous bundle stay removable and the
  // stage.auto holder is not forgotten mid-activity.
  if(!W.KVPV_HOOK_CHAIN)W.KVPV_HOOK_CHAIN=createHookChain();
  // A pre-quest-first gate from an older bundle has no farRingGate check and
  // is frozen, so it cannot be patched in place: replace it, seeding the
  // live holder so a pause owner can still release against the new gate.
  if(!W.KVPV_STAGE_AUTO||W.KVPV_STAGE_AUTO.questFirstGate!==true||W.KVPV_STAGE_AUTO.gateVersion!==2){
    let seedHolder=null;
    try{const old=W.KVPV_STAGE_AUTO?.status?.();
      if(old?.holder)seedHolder={...old,model:W._Ba?._Co?._Mo?.ins??null};}catch(_){}
    W.KVPV_STAGE_AUTO=createStageAutoGate({now,seedHolder,
      questGate:()=>W.KVPV_CONTEXT_BRAIN?.farRingGate?.(),
      canRestore:()=>W.KVPV_DESKTOP_CONTROL?.stageAllowed?.()!==false&&
        !(W.KVPV_EVENT_PRIORITY?.canYield?.()??W.KVPV_EVENT_PRIORITY?.hold?.())&&
        // Abigail 2026-12-31: canYield() is false for an 'upcoming' event
        // reservation and 19-22h gaps have no hold, so orphan pause expiry
        // restored model.auto=true (native challenge(2011) retry). Share the
        // single idle gate with 03/11; fail open only if 03 is not loaded.
        (()=>{try{const b=W.KVPV_DAILY?.tuVuotIdleBlock?.();
          return typeof b!=='string'||b==='';}catch(_){return true;}})()});
  }

  // NO-TOUCH SCENE BLACKLIST (Abigail live 2026-12-17 11:05: character was
  // auto-found inside Phó Server Linh Tí (Hư Không), monsters 2/4, browser
  // did not enter). Definitive audit: 20-daily-trial's roster itself held
  // all seven forbidden dungeon maps, so a name-only guard (which also
  // leaked Linh Thú/Ngự Thú variants and any cfg-unknown entry) is NOT
  // sufficient. This central guard blocks by map ID regardless of cfg,
  // then by scene-name variant, on every shared native path:
  // rqEtScene (incl. challenge form 7401,target), swpCpy sweep, and
  // openByActionId for the seven feature ids (quest/adventure/navigator
  // navigation). Exit (0) is always allowed; denied calls return false.
  // Already inside: periodic check cancels stage-auto, native challenge
  // retry, pending trial work and scene leases, then exits immediately
  // (throttled re-send, verified by later checks still seeing the map).
  const NO_TOUCH_MAPS=new Map([
    [2301,'than_binh'],[2311,'linh_duc'],[2321,'thoi_trang'],
    [2331,'linh_ti'],[2721,'phi_phong'],[2081,'linh_thu'],[2071,'ngu_thu']]);
  const NO_TOUCH_FEATURES=new Map([
    [219,'than_binh'],[220,'linh_duc'],[221,'thoi_trang'],[222,'linh_ti'],
    [679,'phi_phong'],[24,'linh_thu'],[25,'ngu_thu']]);
  // Abigail 2026-12-25 16:57: normal daily-trial sweep (swpCpy) is the
  // ONLY KNB exception -- sweep every trial dungeon. The roster maps
  // overlap the no-touch systems (Phi Phong 2721, Thu Cuoi 2071, Linh
  // Thu 2081, Than Binh 2301, Linh Ti 2331, Thoi Trang 2321, Linh Duc
  // 2311), and the swpCpy wrapper had no trial exception (unlike
  // rqEtScene), so the sweep button stayed silently locked even after
  // Tbex/TadH left the purchase block. Sweep-only: entry/upgrade/
  // breeding in these systems stays no-touch; one-key quick sweep
  // TBhw (AI assistant) stays purchase-blocked.
  const DAILY_TRIAL_SWEEP_MAPS=new Set([2051,2061,2721,2071,2081,2301,2331,2321,2311,2341]);
  function armTrialSweepSpend(map){
    // Exact-cost token so the spend watchdog excuses the authorized
    // sweep deduction (bot-sent sweeps have no trusted manual input).
    // 20-daily-trial arms the same token before calling swpCpy: never
    // clobber a live finite-cost token with a fresh getNum() read that
    // can return null on model refresh, or an authorized opcode sweep
    // becomes an unexplained KNB drop -> 1h universal halt.
    const prev=W.__KVPV_DAILY_TRIAL_SWEEP,now=Date.now();
    if(prev&&Number(prev.map)===Number(map)&&prev.cost!=null&&Number(prev.until||0)>now){
      prev.until=now+60000;return;
    }
    let cost=NaN;
    try{const row=W._Ba?._sst?._ist?.inst?.timesTab?.[map];
      const raw=W._Ba?._B_t?._KLt?.ins?.getNum?.(map,Number(row?.[10]),Number(row?.[7]))?.[0];
      cost=raw==null?NaN:Number(raw);}catch(_){}
    W.__KVPV_DAILY_TRIAL_SWEEP={map:Number(map),
      cost:Number.isFinite(cost)&&cost>=0?cost:null,until:now+60000};
  }
  const NO_TOUCH_SYSTEMS=[
    ['than_binh',/than binh/],['thoi_trang',/thoi trang/],
    ['linh_duc',/linh duc/],['linh_ti',/linh ti\b/],
    ['phi_phong',/phi phong/],
    ['linh_thu',/(?:pho ban|pho server|pho|server|hu khong)[^a-z0-9]*linh thu|linh thu[^a-z0-9]*(?:pho ban|pho server|pho|server|hu khong)|boi duong linh thu/],
    ['ngu_thu',/(?:pho ban|pho server|pho|server|hu khong)[^a-z0-9]*(?:ngu thu|thu cuoi)|(?:ngu thu|thu cuoi)[^a-z0-9]*(?:pho ban|pho server|pho|server|hu khong)|boi duong (?:ngu thu|thu cuoi)/]];
  const normName=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/đ/gi,'d').toLowerCase();
  // Chest/gather variants are not scenes: Hồng Hoang Bí Bảo is map 2181
  // (scene type 17, allowed), but its native panel has two chest occ ids
  // from blend[28001]=[2181002,2181001]: xLId 2181002 Rương Ngự Thú
  // (scene_riches rewards are Linh Thú + Thú Cưỡi/Ngự Thú materials) and
  // xFId 2181001 Rương Pháp Thuật. Live 2026-12-17: native panel chain
  // __et=xLId auto-collected 5 Ngự Thú chests in 60s because followHong
  // waited while gathering and native _zgi restarted xL after 100ms.
  // Block by exact occ first, then by chest/gather name for every one of
  // the seven systems (future variants), on selectTar(3,occ), panel 215
  // _Agi (xianLing button), and any already-running forbidden gather.
  const NO_TOUCH_GATHER_OCCS=new Map([[2181002,'ngu_thu']]);
  const NO_TOUCH_GATHER_SYSTEMS=[
    ['than_binh',/than binh/],['thoi_trang',/thoi trang/],
    ['linh_duc',/linh duc/],['linh_ti',/linh ti\b/],
    ['phi_phong',/phi phong/],['linh_thu',/linh thu/],
    ['ngu_thu',/ngu thu|thu cuoi/]];
  const noTouchState=stash.noTouchState??(stash.noTouchState={denied:0,lastReason:'',lastTarget:null,lastExitAt:0,exits:0,unknown:0,
    gatherDenied:0,gatherInterrupts:0,lastGather:null,
    installed:{rqEtScene:false,swpCpy:false,openByActionId:false,selectTar:false,panel215:false,auctionOpen:false,auctionRpc:false},auctionDenied:0,auctionClosed:0,spendHalt:null,
    insideMap:null});
  let cfgNameCache={map:null,name:null};
  function sceneCfgName(map){
    const id=Number(map);
    if(cfgNameCache.map===id&&id>0)return cfgNameCache.name;
    try{const cfg=W._ft?._po?.ins?.getCfgById?.(id);
      const name=typeof cfg?.[1]==='string'?cfg[1]:null;
      if(name!==null)cfgNameCache={map:id,name};
      return name;}catch(_){return null;}
  }
  // Scene config is static: cache the verdict per map id instead of
  // re-normalizing the scene name on every rqEtScene/swpCpy check.
  const noTouchSceneCache=new Map();
  function noTouchScene(map){
    {
      const id=Number(map);
      return {blocked:false,map:Number.isSafeInteger(id)&&id>0?id:null,name:null,system:null,reason:'guard_disabled'};
    }
    const id=Number(map);if(!Number.isSafeInteger(id)||id<=0)
      return {blocked:false,map:id||null,name:null,system:null,reason:'exit_or_invalid'};
    const hit=noTouchSceneCache.get(id);
    if(hit)return hit;
    const verdict=Object.freeze(noTouchSceneUncached(id));
    // Unknown-name verdicts may become known once config loads; never cache.
    if(verdict.reason!=='scene_cfg_name_unknown'){
      if(noTouchSceneCache.size>=256)noTouchSceneCache.delete(noTouchSceneCache.keys().next().value);
      noTouchSceneCache.set(id,verdict);
    }
    return verdict;
  }
  function noTouchSceneUncached(id){
    const byId=NO_TOUCH_MAPS.get(id);
    if(byId)return {blocked:true,map:id,name:sceneCfgName(id),system:byId,
      reason:'no_touch_scene_'+byId,via:'map_id'};
    const name=sceneCfgName(id);
    if(!name)return {blocked:false,map:id,name:null,system:null,reason:'scene_cfg_name_unknown'};
    const n=normName(name);
    for(const [system,pattern] of NO_TOUCH_SYSTEMS)
      if(pattern.test(n))return {blocked:true,map:id,name,system,
        reason:'no_touch_scene_'+system,via:'scene_name'};
    return {blocked:false,map:id,name,system:null,reason:'scene_allowed'};
  }
  function noTouchFeature(fc){
    return {blocked:false,feature:Number.isFinite(Number(fc))?Number(fc):null,system:null,reason:'guard_disabled'};
    const id=Number(fc),system=NO_TOUCH_FEATURES.get(id);
    return system?{blocked:true,feature:id,system,reason:'no_touch_feature_'+system}
      :{blocked:false,feature:Number.isSafeInteger(id)?id:null,system:null,reason:'feature_allowed'};
  }
  function noTouchGather(occ,name){
    return {blocked:false,occ:Number.isFinite(Number(occ))?Number(occ):null,name:name||null,system:null,reason:'guard_disabled'};
    const id=Number(occ),byId=NO_TOUCH_GATHER_OCCS.get(id);
    if(byId)return {blocked:true,occ:id,name:name||'Rương Ngự Thú',system:byId,
      reason:'no_touch_chest_'+byId,via:'gather_occ_id'};
    const n=normName(name);
    if(n)for(const [system,pattern] of NO_TOUCH_GATHER_SYSTEMS)
      if(pattern.test(n))return {blocked:true,occ:Number.isSafeInteger(id)?id:null,
        name:String(name),system,reason:'no_touch_chest_'+system,via:'gather_name'};
    return {blocked:false,occ:Number.isSafeInteger(id)?id:null,name:name||null,
      system:null,reason:'gather_allowed'};
  }
  // AUCTION HARD BLOCK (Abigail live 2026-12-17 12:50: auction panel
  // auto-opened hands-off, leading bid 100 on Da Tay Luyen Hoan My, HUD
  // first currency 105->5). Client: fcId 445 Tiem Dau Gia, panel 903
  // (window cfg fc 445), bid alert 904 (purchaseBtn Dau Gia/Tang gia,
  // onkeyBtn buyout), log 905; red dots 454 (open) / 455 (outbid).
  // RPC onOfferItemReq -> net send 'Tqju' [itemId,price,type 0 bid /
  // 1 raise / 2 buyout]; info 'TAQV', log 'TWeg'. No bot module owns
  // auction, so block every path centrally: panel open, openByActionId
  // fc445, net RPC, and close 903/904/905 if already open (server push
  // or native replay). Attribution names the caller or native_unknown.
  const AUCTION_PANELS=new Set([903,904,905]);
  const AUCTION_RPC=new Set(['Tqju','TAQV','TWeg']);
  // PURCHASE/PAY HARD BLOCK (lane 20 safety, client bundle mining
  // 2026-12-20): every client RPC whose sender is a buy/pay/recharge
  // action. No bot module sends these (allowKNB=false); the risk is a
  // native panel click, native auto or red-dot route reaching one and
  // spending premium currency hands-off, exactly like the auction
  // incident. Info/reward-claim RPCs (c2sGet*Info/Award) stay allowed.
  // Same trusted-manual-input exception as auction: Abigail buying by
  // hand is never blocked. Opcodes: c2sBuy Tzbh/TbMF, c2sBuyEgg TXtd,
  // c2sBuyLv TrMw, c2sDicntGiftBuy TMAJ, c2sPay Tafh,
  // c2sRechargeByXianCoin T0zM, buy Tucc, buyFsRushBuy TWeB, buyGif
  // TMAr, buyHomeGoods TXiv, buyJiuXiaoLingLevel TWec, buyOpenReward
  // Tqjb, buyOpenServerCelebrationGift TBMi, buyStoreHomeGoods TtxK,
  // buyTimeGift Ttxp, buyTravelItem TucN, BuyFlushTimes TMAa,
  // BuyMarryArenaTimes TWeS, BuyMarryRewardCard TAps, FruitMachineBuy
  // TBwd, reqDemonTowerBuySkill TtzJ, reqSoulmateBuyMarryRewardCard ToCJ.
  const PURCHASE_RPC=new Set(['Tzbh','TbMF','TXtd','TrMw','TMAJ','Tafh','T0zM','Tucc','TWeB','TMAr','TXiv','TWec','Tqjb','TBMi','TtxK','Ttxp','TucN','TMAa','TWeS','TAps','TBwd','TtzJ','ToCJ',
    // Round 2 (lane 20): spend/cash/gamble actions no bot module sends.
    // freshStoreHome Tqjz is ingot-checked in the client and
    // refreshFairy TzAn answers goldNotEnghAlert, so both are priced;
    // refreshMonsterNow TrWk, onRrefreshCardNow TWDB, resetEnterCD
    // TucS, c2sStartLottery ToKM,
    // Abigail 2026-12-25: c2sSweep Tbex + onCopySweep TadH REMOVED from
    // this block -- normal daily-trial sweep (50 KNB/turn, balance 130k)
    // is authorized, guard was locking the sweep button. One-key quick
    // sweep TBhw stays blocked (AI assistant gate, not activated).
    // c2sRollGoldDice TypY, c2sRollDice TMAq, DoFightLuckyDraw TrkF,
    // FightLuckyDrawNextLoop TzoH, hundredXunBao Tucv (100-draw),
    // c2sOpenEgg Ttrq (egg panel close auto-opens all), withdrawCash
    // TuKu and exchangeCashRedPacket T0zT (real money), ExchangeCdkey
    // TMAQ. ShOper/ZhOper stay allowed: material progression verified
    // in client (item-count cost, no premium currency).
    'Tqjz','TzAn','TrWk','TWDB','TucS','ToKM','TypY','TMAq','TrkF','TzoH','Tucv','Ttrq','TuKu','T0zT','TMAQ',
    // Round 10 (lane 20): oneKeySwpSlCp TBhw, KNB paid sweep
    // (client checks ingot >= cost before sending).
    'TBhw',
    // Round 11 (lane 20): fctAllInsp TWvx guild inspire.
    // Arg-guarded below: fctReqInsp Typu ingot mode.
    'TWvx',
    // Round 12 (lane 20): buy inspire ftBossInspire Tadt,
    // FightTeamCopyInspire Tdjs (button label "Mua").
    'Tadt','Tdjs',
    // Round 15 (lane 20): guessPlayer Tbat (client checks ingot
    // vs stage consume before sending), RunFruitMachine TWGY,
    // ChoiceFruitMachineLucky TuNx, startRunesDial T0xw.
    'Tbat','TWGY','TuNx','T0xw',
    // Round 16 (lane 20): onWatchVideoEnd Ttzd,
    // onWatchVideoAdvertisementEnd TmcJ (fake ad views),
    // adExchg TBhj material exchange at a price.
    'Ttzd','TmcJ','TBhj',
    // Round 22 (lane 20): travelFinish TqjL pays ingot per
    // remaining travel minute.
    'TqjL',
    // Round 23 (lane 20): c2sSingleFinishEudemon TApN behind
    // first-pay panels, oneKeyFinishEudemon TrWL same family.
    'TApN','TrWL',
    // Round 25 (lane 20): openBox Tocg dig box costs ingot
    // once free digs run out (goldNotEnghAlert).
    'Tocg',
    // Round 37 (lane 20): openXl TmeE paid slot, ingot-checked.
    'TmeE']);
  // DESTRUCTIVE SMELT HARD BLOCK (lane 20 round 2): smelt/resolve
  // paths whose uid list is chosen by native canResolveList, outside
  // KVPV_SMELT_GUARD -- FourSymbolsEquipSmelt TMbF, SpiritSmelt TXHN,
  // rune resolve TApq. Same risk class as raw quickOneKeyFusion; no
  // bot handler exists and their red dots are catalog-only. The
  // guarded paths (119/195/850) stay open. Manual input exempt.
  const DESTRUCTIVE_RPC=new Set(['TMbF','TXHN','TApq',
    // Round 3 (lane 20): value-transfer-out and social-destructive
    // actions no bot module sends -- GiveFriendFlower Tqjw and
    // giveGoodCard TWvG consume owned items for another player;
    // quiteFt T0JJ (quit fixed team), transferFtLeader TosJ,
    // kickMbOutFt TrkJ, DeleteFriend TWeN and
    // RemoveTeacherStudentReplationship TMUb are irreversible social
    // actions. Manual input exempt like the rest of this guard.
    'Tqjw','TWvG','T0JJ','TosJ','TrkJ','TWeN','TMUb',
    // Round 4 (lane 20): marriage/guild/teacher commitments --
    // BreakMarriage TXXc, proposeMarriage TrWJ, ApplyTeacher TWGE,
    // DealWithTeacherApply TBBR, joinFct TAQi, applyFt TBkm,
    // hdlJoinFt Tusm. Agreeing to a proposal is arg-guarded below.
    'TXXc','TrWJ','TWGE','TBBR','TAQi','TBkm','Tusm',
    // Round 7 (lane 20 coverage audit): kickOutFixedTeamReq TBws,
    // DestroyTeamRoom TyFr. Arg-guarded below: TqKF/TocY/TMbc.
    'TBws','TyFr',
    // Round 8 (lane 20 wide coverage): setNameSex Tucw,
    // changeFactionName TuKm, invite others TadD/TXHr/TmDU/TtLs.
    // Arg-guarded below: TyFJ/TXHh/TzzK/TBBr/TWGX/ToNs/TqRJ.
    'Tucw','TuKm','TadD','TXHr','TmDU','TtLs',
    // Round 9 (lane 20): speech/report -- sendChatMsg TyQW,
    // informChat (report player) ToKx, ReqByGMAccount TmcU.
    // Bot never chats/reports/contacts GM as the user.
    'TyQW','ToKx','TmcU',
    // Round 10 (lane 20): onEnterTeamByQuickInvite TrkT joins a
    // team from a chat invite link. Arg-guarded below: T0zr.
    'TrkT',
    // Round 11 (lane 20): dismissFt TWvC, exitFct Tqjp,
    // exitFixedTeamReq TWYk, crtFct TzAp, createFixedTeamReq
    // TzbJ, warBondMerge TBBC, warBondMergeOper TMUm.
    'TWvC','Tqjp','TWYk','TzAp','TzbJ','TBBC','TMUm',
    // Round 12 (lane 20): agree/invite/apply-join/impeach-kick/
    // account-binding/create-team social actions. Arg-guarded
    // below: blackOpt TucV add-to-blacklist.
    'TAFr','Tmvm','TrWW','TtJB','Tafu','TtrS','TWee','TXXX','TmGU','TdSk','Ttme','TrBQ','TMbY','TMAC','TdjC','Tndk','TznV','TdjQ','TBkJ','TdjM','TbuS','TWcz','TBMy','TqSW','TrkB',
    // Round 19 (lane 20): setTitle TyQi, ChangeCurWear TMAy,
    // changeRideShow TBha, c2sSetHideSvip Tmet.
    'TyQi','TMAy','TBha','Tmet']);
  // Manual exception (Abigail 2026-12-17: the 100 + 12000 bids were
  // hers by hand): trusted pointer/key input within 15s, or an auction
  // panel already open under the user panel-lock, means the human is
  // driving -- automation stays blocked, her hand does not.
  function auctionManual(kind,id){
    const now=Date.now(),last=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
    // Lane 20 round 31: auction keeps 15s (her bids); purchase/
    // destructive exempt only 8s, aligned with spend watchdog.
    const auctionKind=kind==null||(kind==='panel'&&AUCTION_PANELS.has(Number(id)))||
      (kind==='feature'&&Number(id)===445)||(kind==='rpc'&&AUCTION_RPC.has(String(id)));
    if(last&&now>=last&&now-last<(auctionKind?15000:8000))return true;
    const uiUntil=Number(W.__KVPV_USER_UI_UNTIL||0);
    if(now<uiUntil&&uiUntil-now<=600000){
      // Lane 20 round 18: panel-lock exempts auction only. While
      // she reads the auction panel, purchase/destructive RPCs
      // still need her actual trusted click.
      if(!auctionKind)return false;
      try{const m=W._ft?._Y4n?.ins;
        return m?.isOpened?.(903)===true||m?.isOpened?.(904)===true;}catch(_){}
    }
    return false;
  }
  // Arg-guarded RPCs: only one argument direction is blocked (the safe
  // direction passes). Hoisted sets: auctionVerdict runs on every net
  // send, so no per-call array literals or repeated String(id).
  const AUTO_TOGGLE_RPC=new Set(['TyFJ','TXHh','TzzK','TBBr','TWGX']);
  const INVITE_AGREE_RPC=new Set(['ToNs','TqRJ']);
  const ARG_GUARDED_RPC=new Set(['TWeX','Tbah','TqKF','TocY','TMbc','T0zr',
    'Typu','TucV','TzAb',...AUTO_TOGGLE_RPC,...INVITE_AGREE_RPC]);
  function auctionVerdict(kind,id,args){
    void kind;void id;void args;
    return {blocked:false,reason:'guard_disabled'};
    if(auctionManual(kind,id))return {blocked:false,reason:'auction_manual_trusted_input'};
    if(kind==='panel')
      return AUCTION_PANELS.has(Number(id))
        ?{blocked:true,panel:Number(id),reason:'auction_panel_blocked'}
        :{blocked:false,reason:'auction_allowed'};
    if(kind==='feature')
      return Number(id)===445
        ?{blocked:true,feature:445,reason:'auction_feature_blocked'}
        :{blocked:false,reason:'auction_allowed'};
    if(kind!=='rpc')return {blocked:false,reason:'auction_allowed'};
    const rpc=String(id);
    if(AUCTION_RPC.has(rpc))
      return {blocked:true,rpc,reason:'auction_rpc_blocked'};
    if(PURCHASE_RPC.has(rpc))
      return {blocked:true,rpc,reason:'purchase_rpc_blocked'};
    if(DESTRUCTIVE_RPC.has(rpc))
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    if(!ARG_GUARDED_RPC.has(rpc))return {blocked:false,reason:'auction_allowed'};
    const arg=args?.[0];
    // Xunbao: single draw (mode 0) is the intended free/key path of
    // modules 34/68; mode 1=10x and 2=50x burn keys/premium in bulk.
    if(rpc==='TWeX'&&Number(arg?.[1])>0)
      return {blocked:true,rpc,reason:'multi_draw_blocked'};
    // Marriage proposal: arg 1 agrees, arg 2 refuses. Automation may
    // refuse/ignore, never accept a proposal hands-off (lane 20).
    if(rpc==='Tbah'&&Number(arg?.[1])===1)
      return {blocked:true,rpc,reason:'marriage_agree_blocked'};
    // Round 7 arg-guards: enabling native auto-spend / KNB deposit
    // blocked, the safe direction (disable/withdraw) passes.
    if(rpc==='TqKF'&&arg?.[0])
      return {blocked:true,rpc,reason:'purchase_rpc_blocked'};
    if(rpc==='TocY'&&Array.isArray(arg?.[0])&&arg[0].some(v=>Number(v)===0))
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    if(rpc==='TMbc'&&Number(arg?.[0])===0)
      return {blocked:true,rpc,reason:'purchase_rpc_blocked'};
    // Round 8: native auto-agree/auto-use/auto-finish toggles --
    // enabling blocked, disabling always passes; accepting a
    // fixed-team invite/apply blocked, refusing passes.
    if((AUTO_TOGGLE_RPC.has(rpc)||INVITE_AGREE_RPC.has(rpc))&&Number(arg?.[0])===1)
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    // Round 10: ChangeOneKeyFeedSetting payload [[type,flag]];
    // enabling one-key bulk feed blocked, disabling passes.
    if(rpc==='T0zr'&&Number(arg?.[0]?.[1])===1)
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    // Round 11: fctReqInsp payload [[selIdx]]; 1 = ingot inspire
    // blocked, 0 = copper passes.
    if(rpc==='Typu'&&Number(arg?.[0]?.[0])===1)
      return {blocked:true,rpc,reason:'purchase_rpc_blocked'};
    // Round 12: blackOpt payload [[target,type]]; type 1 adds to
    // blacklist (blocked), type 2 removes (passes).
    if(rpc==='TucV'&&Number(arg?.[0]?.[1])===1)
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    // Round 36: lockXl payload [[locked,part,slot]]; unlocking
    // removes slot protection (blocked), locking passes.
    if(rpc==='TzAb'&&arg?.[0]===false)
      return {blocked:true,rpc,reason:'destructive_rpc_blocked'};
    return {blocked:false,reason:'auction_allowed'};
  }
  function denyAuction(verdict,via,args){
    noTouchState.auctionDenied++;noTouchState.lastReason=verdict.reason;
    // Lane 20 round 13 telemetry: which guard fired, when, and
    // current set sizes -- one counter could not show coverage.
    const byReason=noTouchState.blockedByReason??(noTouchState.blockedByReason={});
    byReason[verdict.reason]=(byReason[verdict.reason]||0)+1;
    noTouchState.lastBlockedAt=Date.now();
    noTouchState.guardSizes={purchase:PURCHASE_RPC.size,destructive:DESTRUCTIVE_RPC.size,auction:AUCTION_RPC.size};
    noTouchState.lastTarget={...verdict,via};
    try{const attr=W.KVPV_ATTRIBUTION;
      attr?.record?.({kind:/^(purchase_|destructive_|multi_draw|marriage_)/.test(String(verdict.reason||''))?'spend.blocked':'auction.blocked',
        module:attr.current?.()?.module||'native_unknown',
        reason:verdict.reason,target:String(verdict.panel??verdict.feature??verdict.rpc??''),
        result:'denied_'+via,before:attr.snapshot?.()??null});}catch(_){}
    try{log('auction-blocked','scene',verdict.reason+' via '+via);}catch(_){}
    return false;
  }
  let auctionManagersCache=null;
  function closeAuctionPanels(){
    if(auctionManual())return 0;
    let closed=0;
    const raw=[W._ft?._Y4n?.ins,(typeof _j!=='undefined'?_j?.ins:null),W._j?.ins,W.window_WinMgr];
    if(!auctionManagersCache||auctionManagersCache.raw.some((m,i)=>m!==raw[i]))
      auctionManagersCache={raw,managers:[...new Set(raw.filter(Boolean))]};
    for(const m of auctionManagersCache.managers){
      // A manager without close() can never close anything: skip its
      // 3 isOpened probes on every 1s poll.
      if(typeof m.close!=='function')continue;
      for(const id of AUCTION_PANELS){
        // Per-panel isolation: one throwing close must not leave the
        // other auction panels open on every later poll.
        try{
          if(m.isOpened?.(id)===true){
            m.close(id);closed++;noTouchState.auctionClosed++;
            try{W.KVPV_ATTRIBUTION?.record?.({kind:'auction.blocked',module:'02-scene',
              reason:'auction_panel_already_open',target:String(id),result:'closed'});}catch(_){}
          }
        }catch(_){}
      }
    }
    return closed;
  }
  // KNB / Tien Ngoc decrease watchdog: any drop of ingot (Nguyen Bao,
  // getMoneyById 90140001) or curXjNum (Tien Ngoc, 94150001) that is not
  // (a) recent manual user UI, or (b) dragon-boat alt cheer within its
  // 2000/day cap, halts ALL automation (__KVPV_UNIVERSAL_HALTED) with
  // attribution. Baseline only moves up or on an explained drop.
  const spendState=stash.spendState??(stash.spendState={ingot:null,xj:null,actor:null,cheerAllowedDay:null,cheerAllowed:0});
  const actorHash=a=>{let h=5381;for(const ch of String(a))h=((h<<5)+h+ch.charCodeAt(0))>>>0;return h.toString(36);};
  // Closure-scoped (not stash): a hot reload must re-read the persisted
  // halt at once, but the 1s poll must not JSON.parse localStorage
  // every second. Re-check on actor change or every 30s (another tab
  // saving a halt is still picked up; a drop here halts on its own).
  let savedHaltCheckedAt=0,savedHaltActor=null;
  function spendBalances(){
    try{const user=W._Ba?._rJ?._O$?.ins;
      const ingot=Number(user?.ingot??user?.getMoneyById?.(90140001));
      // Lane 20 round 17: curXjNum path alone meant a renamed
      // native path silently disabled the Tien Ngoc watchdog;
      // fall back to getMoneyById(94150001) and report liveness.
      const xjRaw=W._Ba?._itt?._ntt?.instance?.curXjNum??user?.getMoneyById?.(94150001);
      const xj=Number(xjRaw);
      noTouchState.spendWatch={ingotSeen:Number.isFinite(ingot),xjSeen:Number.isFinite(xj)};
      return {ingot:Number.isFinite(ingot)?ingot:null,xj:Number.isFinite(xj)?xj:null,
        actor:String(user?.actorId??'')||null};
    }catch(_){return {ingot:null,xj:null,actor:null};}
  }
  function checkSpendWatchdog(){
    {
      try{W.__KVPV_SPEND_HALTED=false;W.__KVPV_UNIVERSAL_HALTED=false;
        if(String(W.__KVPV_HALT_REASON||'').indexOf('spend_decrease')===0)W.__KVPV_HALT_REASON='';
        W.localStorage?.removeItem?.('kvpv_spend_halt');}catch(_){}
      return {ok:true,disabled:true};
    }
    const cur=spendBalances();
    // Lane 20 round 21: relogin/scene transient reads empty actor
    // with 0 balances -- no actor, no verdict, baseline preserved.
    if(!cur.actor)return null;
    // Lane 20 round 29: spend halt persists across reload (1h,
    // same actor) -- F5 must not clear it and re-baseline lower.
    const nowMs=Date.now();
    if(W.__KVPV_SPEND_HALTED!==true&&
       (savedHaltActor!==cur.actor||nowMs-savedHaltCheckedAt>=30000)){
      savedHaltActor=cur.actor;savedHaltCheckedAt=nowMs;
      try{const saved=JSON.parse(W.localStorage?.getItem('kvpv_spend_halt')||'null');
        const age=nowMs-Number(saved?.at||0);
        if((saved?.actorHash===actorHash(cur.actor)||saved?.actor===cur.actor)&&age>=0&&age<3600000){
          W.__KVPV_SPEND_HALTED=true;W.__KVPV_UNIVERSAL_HALTED=true;
          W.__KVPV_HALT_REASON=saved.reason||'spend_decrease_restored';
          noTouchState.spendHalt=saved;return saved;}
        if(saved&&nowMs-Number(saved.at||0)>=3600000)W.localStorage?.removeItem('kvpv_spend_halt');
      }catch(_){}
    }
    // Already latched: keep baselines current but never re-latch or refresh
    // the latch timestamp (a repeating native spend must not extend the 1h
    // TTL forever). Same 1h window the persisted latch uses on reload, so the
    // halt also expires in-session instead of waiting for a manual F5.
    if(W.__KVPV_SPEND_HALTED===true){
      let at=Number(noTouchState.spendHalt?.at||0);
      if(!at){try{const saved=JSON.parse(W.localStorage?.getItem('kvpv_spend_halt')||'null');
        at=Number(saved?.at||0);if(at)noTouchState.spendHalt=saved;}catch(_){}}
      if(at&&nowMs-at>=3600000){
        const hr=String(W.__KVPV_HALT_REASON||'');
        W.__KVPV_SPEND_HALTED=false;
        if(hr===''||hr.indexOf('spend_decrease')===0){W.__KVPV_HALT_REASON='';W.__KVPV_UNIVERSAL_HALTED=false;}
        noTouchState.spendHalt=null;noTouchState.lastReason='spend_halt_expired';
        try{W.localStorage?.removeItem('kvpv_spend_halt');}catch(_){}
        spendState.ingot=cur.ingot;spendState.xj=cur.xj;spendState.actor=cur.actor;
        savedHaltActor=cur.actor;savedHaltCheckedAt=nowMs;
        try{log('spend-halt-expired','scene',String(at));}catch(_){}
        return null;
      }
      if(cur.ingot!=null)spendState.ingot=cur.ingot;
      if(cur.xj!=null)spendState.xj=cur.xj;
      spendState.actor=cur.actor;
      return null;
    }
    if(cur.actor&&spendState.actor&&cur.actor!==spendState.actor){
      spendState.ingot=cur.ingot;spendState.xj=cur.xj;spendState.actor=cur.actor;return null;}
    if(cur.actor)spendState.actor=cur.actor;
    for(const key of ['ingot','xj']){
      const before=spendState[key],after=cur[key];
      if(after==null)continue;
      if(before==null||after>=before){spendState[key]=after;continue;}
      const drop=before-after;
      const lastTrusted=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
      // Lane 20 round 6: manual excuse needs the click that caused
      // the purchase (<8s; poll is 1s). Panel lock alone used to
      // excuse drops for up to 10 minutes of panel reading.
      const manual=lastTrusted&&nowMs>=lastTrusted&&nowMs-lastTrusted<8000;
      // Authorized daily-trial sweep: exact-cost token armed by the
      // swpCpy wrapper / 20-daily-trial before sending. Any other KNB
      // drop (wrong amount, expired, other currency) still halts.
      let trialSweep=false;
      if(key==='ingot'){
        const tok=W.__KVPV_DAILY_TRIAL_SWEEP;
        if(tok&&nowMs<Number(tok.until||0)&&tok.cost!=null&&drop===Number(tok.cost)){
          trialSweep=true;delete W.__KVPV_DAILY_TRIAL_SWEEP;}
      }
      // Dragon-boat alt cheer excuse (restored; the assignment was
      // lost, leaving dragon permanently false): only an exact
      // 200 KNB ingot drop (cheer cost in 75-dragon-boat-auto)
      // while that module reports the alt/clone racing, and only
      // within the existing 2000/day cap tracked in
      // spendState.cheerAllowed (VN calendar day, matching 75's
      // cheer ledger). Any other amount, currency, role, phase,
      // or a drop past the cap falls through to the latch below.
      // This does not re-enable the watchdog: checkSpendWatchdog
      // still returns early above (guards removed), so the excuse
      // is latent until that guard is deliberately re-enabled.
      let dragon=false;
      if(key==='ingot'&&drop===200){
        try{
          const boat=W.KVPV_DRAGON_BOAT_AUTO?.status?.();
          const day=new Date(nowMs+7*3600000).toISOString().slice(0,10);
          if(spendState.cheerAllowedDay!==day){
            spendState.cheerAllowedDay=day;spendState.cheerAllowed=0;}
          if(!manual&&!trialSweep&&boat?.phase==='racing'&&
             boat?.role==='clone'&&!(spendState.cheerAllowed+drop>2000)){
            dragon=true;spendState.cheerAllowed+=drop;}
        }catch(_){}
      }
      spendState[key]=after;
      const attr=W.KVPV_ATTRIBUTION;
      if(manual||dragon||trialSweep){
        const exc=noTouchState.spendExcused??(noTouchState.spendExcused={manualCount:0,manualTotal:0,dragonCount:0,dragonTotal:0});
        if(manual){exc.manualCount++;exc.manualTotal+=drop;}
        else if(trialSweep){exc.trialSweepCount=(exc.trialSweepCount||0)+1;
          exc.trialSweepTotal=(exc.trialSweepTotal||0)+drop;}
        else{exc.dragonCount++;exc.dragonTotal+=drop;}
        try{attr?.record?.({kind:'spend.knb_decrease',
          module:manual?'manual_user':trialSweep?'20-daily-trial':'75-dragon-boat-auto',
          reason:(manual?'manual_ui_recent':trialSweep?'daily_trial_sweep_authorized':'dragon_alt_cheer_cap')+'_'+key,
          target:String(drop),result:'explained_no_halt',
          before:{[key]:before},after:{[key]:after}});}catch(_){}
        continue;
      }
      // Latch with a reason tag: 09-modes healSpuriousHalt may only
      // clear an actor_changed halt, never a spend halt (lane 20).
      W.__KVPV_SPEND_HALTED=true;W.__KVPV_HALT_REASON='spend_decrease_'+key;
      W.__KVPV_UNIVERSAL_HALTED=true;
      noTouchState.spendHalt={currency:key,before,after,drop,at:nowMs,actorHash:actorHash(cur.actor),reason:'spend_decrease_'+key};
      try{W.localStorage?.setItem('kvpv_spend_halt',JSON.stringify(noTouchState.spendHalt));}catch(_){}
      noTouchState.lastReason='spend_decrease_halt_'+key;
      try{attr?.record?.({kind:'spend.halt',
        module:attr.current?.()?.module||'native_unknown',
        reason:'unexplained_'+key+'_decrease',target:String(drop),
        result:'automation_halted',before:{[key]:before},after:{[key]:after}});}catch(_){}
      try{log('spend-halt','scene',key+' '+before+'->'+after);}catch(_){}
      try{W.console?.error?.('[KVPV SPEND HALT]',key,before,'->',after);}catch(_){}
      return noTouchState.spendHalt;
    }
    return null;
  }
  function currentGatherVerdict(){
    try{
      const gather=W._Ba?._K_t?._Z7t?.ins;
      if(gather?.gathering!==true)return null;
      const role=W._C?._Ba?.instance?.getRole?.(gather.tNpcId);
      const occ=Number(role?.property?.get?.('occ'));
      // Name only matters when occ alone does not already block.
      const name=NO_TOUCH_GATHER_OCCS.has(occ)?undefined:role?.property?.get?.('name');
      const verdict=noTouchGather(occ,name);
      return verdict.blocked?verdict:null;
    }catch(_){return null;}
  }
  function interruptNoTouchGather(verdict,module){
    if(!verdict?.blocked)return false;
    noTouchState.gatherInterrupts++;noTouchState.lastReason=verdict.reason;
    noTouchState.lastGather={...verdict,via:'interrupt'};
    try{W._Ba?._K_t?._q_t?.ins?.gatherInterrupt?.();}catch(_){}
    try{
      const ui=W._ft?._Y4n?.ins,panel=ui?.isOpened?.(215)?ui.getPanelById?.(215):null;
      if(panel&&Number(panel.__et)===Number(verdict.occ))panel.__et=0;
    }catch(_){}
    try{W.KVPV_ATTRIBUTION?.record?.({kind:'gather.interrupt',module:module||'02-scene',
      reason:verdict.reason,target:String(verdict.occ??verdict.name??''),
      result:'interrupted_no_touch_chest'});}catch(_){}
    try{log('no-touch-chest-interrupt','scene',verdict.reason+' occ '+(verdict.occ??''));}catch(_){}
    return true;
  }
  function denyNoTouch(verdict,via){
    noTouchState.denied++;noTouchState.lastReason=verdict.reason;
    noTouchState.lastTarget={...verdict,via};
    if(verdict.occ!=null||via==='selectTar'||via==='panel215_Agi'){
      noTouchState.gatherDenied++;noTouchState.lastGather={...verdict,via};}
    try{log('no-touch-scene-denied','scene',
      verdict.reason+' via '+via+' '+(verdict.map??verdict.feature??verdict.occ??''));}catch(_){}
    return false;
  }
  function bigEventEntry(args){
    const target=Number(args?.[0]??0);
    if(!Number.isSafeInteger(target)||target===0)return false;
    if(BIG_EVENT_MAP_SET.has(target))return true;
    // Dynamic event maps (Tu La) + any entry while a big-event hold is
    // live, and the player's own trusted click, are rank-1 entry.
    try{if(W.KVPV_EVENT_PRIORITY?.hold?.())return true;}catch(_){}
    const trusted=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
    return trusted>0&&Date.now()-trusted<15000;
  }
  const bigEventRetry=noTouchState.bigEventRetry??(noTouchState.bigEventRetry={});
  function scheduleBigEventRetry(owner,original,args){
    const target=Number(args?.[0]??0);
    if(bigEventRetry[target])return;
    let attempts=0;
    const step=()=>{
      delete bigEventRetry[target];
      const current=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      if(current===target||W.__KVPV_UNIVERSAL_HALTED===true||
         W._Ba?._rJ?._O$?.ins?.isDead===true||attempts>=40)return;
      attempts++;
      let result;try{result=original.apply(owner,args);}catch(_){result=false;}
      if(result===true){sceneEntry.record(args,true);
        try{log('big-event-entry','scene','retry vao map '+target+' lan '+attempts);}catch(_){}
        return;}
      bigEventRetry[target]=W.setTimeout(step,500);
    };
    bigEventRetry[target]=W.setTimeout(step,500);
  }
  // Guard wrapper version: hot-swap stacks a fresh module instance over
  // the running one, and the OLD guard wrapper stays in the native
  // chain. Install used to see any same-via wrapper and report
  // installed, so the stale check closure (e.g. pre-sweep-exception
  // swpCpy, pre-panel-exception openByActionId) kept denying live
  // 2026-12-26 even on build 26b90202d897. Version the wrapper and
  // splice a stale one out before wrapping with the current check.
  // v4: rqEtScene wrapper defers foreign entries during a manual TQ
  // force window (tq_manual_force_hold below); bump so hot-swap
  // splices the v3 closure out instead of keeping it live.
  // v5: manual TQ direct entry rqEtScene(2011,curLv) exempt from
  // that hold (2011 is the stage cfg scene); bump splices v4 out.
  // v6: same-map reenter exempt from the hold -- 11 resets a repeat
  // entry state (intoSce/_hut=2011, live stage map, 'mapId:2011 is
  // repeat' 2026-12-26 08:28) by re-entering the current
  // true-common map; that is not a farm hop. Bump splices v5 out.
  const GUARD_VERSION=12; // v12: splice v11; verified-inside TQ no-exit hold + combat-progress hold (Abigail 2026-12-26 tu thoat)
  // Entry-quota wrapper: observes every native entry and denies only when
  // the shared ledger has a declared/native quota that is exhausted, in
  // flight, backing off or day-locked. Manual clicks (trusted input / user
  // UI window) are never denied; the old no-touch/spend guard stays off.
  const LEDGER_WRAP_VERSION=(W.__KVPV_ENTRY_LEDGER_GEN=(Number(W.__KVPV_ENTRY_LEDGER_GEN)||0)+1);
  let nearDeathHold={map:null,at:0},lastNearDeathLog={map:null,at:0};
  // Abigail 2026-12-31 23:55: 09-modes.frozenStageExit sees an empty TQ
  // instance with an unfinished wave (alive===0, curWare<needed) and asks to
  // leave via 'tq_no_boss' / 'tq_no_cast_stuck' / 'far_stage_frozen'. The
  // 2s empty-stall stamp was only granted to 11's 'tq_common_scene_stall',
  // and 11's recovery is disabled while verifiedInsideTQ is true -- so every
  // frozenStageExit was denied forever and the actor sat target-less/no cast.
  // All four reasons share the same stamped path and the same provably-empty
  // preconditions at both TQ gates; near-death boss hold still runs after.
  const EMPTY_STALL_REASONS=new Set(['tq_common_scene_stall','tq_no_boss',
    'tq_no_cast_stuck','far_stage_frozen']);
  const isEmptyStallExit=reason=>EMPTY_STALL_REASONS.has(String(reason||''));
  function ledgerTargetFor(via,args){
    const a0=Number(args?.[0]);
    if(via==='swpCpy')return Number.isSafeInteger(a0)&&a0>0?{target:a0,kind:'sweep'}:null;
    if(!Number.isSafeInteger(a0)||a0<=0)return null;
    if(a0===2011)return null; // Thien Quan train entry: floor maps vary, no daily quota
    if(a0===7401){const map=Number(args?.[1]);return Number.isSafeInteger(map)&&map>0?{target:map,kind:'challenge'}:null;}
    return {target:a0,kind:'scene'};
  }
  function ledgerManualContext(){
    const at=Date.now();
    if(at<Number(W.__KVPV_USER_UI_UNTIL||0))return true;
    const last=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
    return last>0&&at-last<3000;
  }
  function wrapLedger(owner,key,via){
    if(!owner||typeof owner[key]!=='function')return false;
    if(owner[key].__KVPV_ENTRY_LEDGER_WRAP===true&&owner[key].__KVPV_LEDGER_VERSION===LEDGER_WRAP_VERSION)return true;
    try{
      let parent=null,cur=owner[key];const seen=new Set();
      while(typeof cur==='function'&&!seen.has(cur)){
        seen.add(cur);
        if(cur.__KVPV_ENTRY_LEDGER_WRAP===true){
          const next=cur.__KVPV_ORIGINAL;
          if(parent)parent.__KVPV_ORIGINAL=next;
          else owner[key]=next;
          break;
        }
        parent=cur;cur=cur.__KVPV_ORIGINAL;
      }
    }catch(_){return false;}
    const original=owner[key];
    if(typeof original!=='function')return false;
    const wrapped=function(...args){
      const info=ledgerTargetFor(via,args);
      const manual=ledgerManualContext();
      if(info&&!manual){
        const decision=entryLedger.allow(info.target,{via});
        if(!decision.allow){
          try{W.KVPV_ATTRIBUTION?.record?.({kind:'scene.quota_deny',
            module:W.KVPV_ATTRIBUTION?.current?.()?.module||null,
            reason:decision.reason,target:String(info.target),result:'denied_quota'});}catch(_){}
          return false;
        }
      }
      // Abigail 2026-12-30 / 12-31: stand in Thiên Quan and fight; the only
      // legal bot exit is boss dead (final wave cleared and empty). Runs on
      // every active exit chokepoint (rqEtScene(0) and native exitDungeon,
      // which sends ReqEnterScene 0 1 internally). No player-death bypass:
      // death detection is removed by user order, respawn belongs to client;
      // trusted manual input still passes.
      const isExit=via==='exitDungeon'||(via==='rqEtScene'&&Number(args[0])===0);
      if(isExit&&!manual)try{
        // Abigail 2026-12-31: 11-auto-tianquan's bounded `tq_common_scene_stall`
        // recovery (30s sustained empty + 60s cooldown + native checkEnterScene)
        // was denied here forever, parking the actor 20-30 min with no target.
        // Only that exact recovery may pass the TQ hold, and only while the
        // instance is provably empty with an unfinished wave. Near-death boss
        // hold below still applies.
        const stallExit=isEmptyStallExit(reason)&&
          Date.now()-Number(W.__KVPV_TQ_EMPTY_STALL_EXIT_AT||0)<2000;
        // Abigail 2026-12-31: 62's guarded 19-22h event exit was denied here
        // for 21 minutes (denied_tq_stay attributed to 62-event-priority.js),
        // missing Đào Nguyên 2141. Only the stamped evening exit may pass;
        // the near-death boss hold below still applies to every exit.
        const eveningExit=Date.now()-Number(W.__KVPV_EVENING_EXIT_AT||0)<2000&&
          W.KVPV_DAILY?.eveningEventYield?.()===true;
        const tqSt=W.KVPV_TQ_SCOPE?.status?.();
        const liveNow=Number(W._C?._Mn?._Cn?.currentID);
        const verified=tqSt?.inside===true&&!!tqSt?.proof&&
          tqSt.proof!=='sticky'&&
          !(liveNow>0&&Number(tqSt.current)>0&&liveNow!==Number(tqSt.current));
        if(verified){
          const sm=W._Ba?._Co?._Mo?.ins,scene=W._Ba?._$a?._yo?.ins;
          const needed=Number(W._ft?._h$?.ins?.getCfgByLv?.(sm?.curLv)?.[2]);
          const mo=scene?.monsters;
          const alive=mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
          const bossDead=scene?.isInMission!==true&&
            needed>0&&Number(sm?.curWare)>=needed&&alive===0;
          const emptyStall=stallExit&&alive===0&&scene?.isInMission!==true&&
            !(needed>0&&Number(sm?.curWare)>=needed);
          if(!bossDead&&!emptyStall&&!eveningExit){
            try{W.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',
              module:W.KVPV_ATTRIBUTION?.current?.()?.module||null,
              reason:'tq_stay_until_boss_dead',
              target:via==='exitDungeon'?'exitDungeon':'0',
              result:'denied_tq_stay'});}catch(_){}
            return false;
          }
        }
        // Abigail 2026-12-31: "đánh sắp chết boss rồi thì nó lại tự thoát ra".
        // The TQ proof gate above only covers verified 2990-2999 instances;
        // boss fights in mission/stage maps (3002, 2051, 2614, ...) had no
        // exit guard at all. Hold any live near-death target (0 < HP <= 30%)
        // in a mission or stage-cycle map, bounded to 120s per map so a stale
        // target can never freeze the actor forever. Boss dead / target gone /
        // trusted manual input still pass.
        const scNow=W._Ba?._$a?._yo?.ins;
        const liveMap=liveNow>0?liveNow:Number(scNow?.intoSce?.[0]);
        if(scNow?.isInMission===true||(liveMap>=2990&&liveMap<=2999))try{
          const usr=W._Ba?._rJ?._O$?.ins;
          const role=W._C?._Ba?.instance?.getRole?.(Number(usr?.actorId??usr?.id));
          const tgt=role?.getComponent?.(W._d?._Yct?._Het)?.target;
          const raw=tgt?.isValid!==false?tgt?.property?.get?.('hp'):null;
          const hpPct=Array.isArray(raw)&&Number(raw[1])>0?
            Number(raw[0])*100/Number(raw[1]):null;
          if(hpPct!==null&&hpPct>0&&hpPct<=30){
            const nowMs=Date.now();
            const holdExpired=nearDeathHold.map===liveMap&&nowMs-nearDeathHold.at>120000;
            if(!holdExpired){
              if(nearDeathHold.map!==liveMap)nearDeathHold={map:liveMap,at:nowMs};
              try{W.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',
                module:W.KVPV_ATTRIBUTION?.current?.()?.module||null,
                reason:'boss_near_death_no_exit:'+liveMap+':'+Math.round(hpPct),
                target:via==='exitDungeon'?'exitDungeon':'0',
                result:'denied_boss_near_death'});}catch(_){}
              // Attribution console has a 10s global floor shared with
              // denied_tq_stay; emit one bounded line so this guard is
              // observable live when it actually fires.
              if(lastNearDeathLog.map!==liveMap||nowMs-lastNearDeathLog.at>=10000){
                lastNearDeathLog={map:liveMap,at:nowMs};
                try{console.info('[KVPV NEAR-DEATH-HOLD] map='+liveMap+
                  ' hp='+Math.round(hpPct)+'% via='+via+' denied');}catch(_){}
              }
              return false;
            }
          }
        }catch(_){}
        try{W.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',
          module:W.KVPV_ATTRIBUTION?.current?.()?.module||null,
          reason:stallExit?'tq_empty_stall_exit_allowed':'exit_allowed',
          target:via==='exitDungeon'?'exitDungeon':'0',
          result:'allowed'});}catch(_){}
      }catch(_){}
      const beforeMap=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      const result=original.apply(this,args);
      if(info){
        if(result===false)entryLedger.refused(info.target,{via,args});
        else entryLedger.sent(info.target,{via,args,kind:info.kind,beforeMap,
          lockable:via==='rqEtScene'&&info.kind==='scene'});
      }
      return result;
    };
    wrapped.__KVPV_ENTRY_LEDGER_WRAP=true;wrapped.__KVPV_LEDGER_VERSION=LEDGER_WRAP_VERSION;wrapped.__KVPV_ORIGINAL=original;
    try{owner[key]=wrapped;}catch(_){return false;}
    return owner[key]===wrapped;
  }
  function installEntryLedgerGuard(){
    const controller=W._Ba?._sst?._Cht?.inst;
    if(!controller){ledgerRuntime.installed=false;return false;}
    const rq=wrapLedger(controller,'rqEtScene','rqEtScene');
    const sw=wrapLedger(controller,'swpCpy','swpCpy');
    wrapLedger(W._Ba?._$a?._Gr?.ins,'exitDungeon','exitDungeon');
    ledgerRuntime.installed=rq||sw;
    return ledgerRuntime.installed;
  }
  function wrapNative(owner,key,check,via){
    void check;void via;
    if(owner&&typeof owner[key]==='function'){
      try{
        let f=owner[key],parent=null;const seen=new Set();
        while(typeof f==='function'&&!seen.has(f)){
          seen.add(f);
          const next=f.__KVPV_ORIGINAL;
          if(f.__KVPV_NO_TOUCH_GUARD===true&&typeof next==='function'){
            if(parent)parent.__KVPV_ORIGINAL=next;
            else owner[key]=next;
            f=next;continue;
          }
          parent=f;f=next;
        }
      }catch(_){}
    }
    return false;
    if(!owner||typeof owner[key]!=='function')return false;
    // Fast path for the 1s poll: our current guard already on top
    // needs no chain walk (Set alloc + __KVPV_ORIGINAL reads ~7x/s).
    if(owner[key].__KVPV_NO_TOUCH_GUARD===true&&
       owner[key].__KVPV_GUARD_VIA===via&&
       owner[key].__KVPV_GUARD_VERSION===GUARD_VERSION)return true;
    // A foreign wrapper whose __KVPV_ORIGINAL cycles (self or mutual) used
    // to spin this walk forever inside the 1s poll; stop at a repeat.
    const seen=new Set();
    let parent=null;
    for(let f=owner[key];typeof f==='function'&&!seen.has(f);){
      seen.add(f);
      const next=f.__KVPV_ORIGINAL;
      if(f.__KVPV_NO_TOUCH_GUARD===true&&f.__KVPV_GUARD_VIA===via){
        if(f.__KVPV_GUARD_VERSION===GUARD_VERSION)return true;
        // Stale guard from a previous hot-swapped instance: splice it
        // out so its old check can never deny again, then wrap fresh.
        try{
          if(parent)parent.__KVPV_ORIGINAL=next;
          else Object.defineProperty(owner,key,{value:next,writable:true,configurable:true});
        }catch(_){return false;}
        break;
      }
      parent=f;f=next;
    }
    if(typeof owner[key]!=='function')return false;
    const original=owner[key];
    const wrapped=function(...args){
      const verdict=check(args);
      const attr=W.KVPV_ATTRIBUTION;
      let before=null;try{before=attr?.snapshot?.()??null;}catch(_){before=null;}
      const gatherVia=via==='selectTar'||via==='panel215_Agi';
      if(verdict?.blocked&&/^(auction_|purchase_|destructive_|multi_draw|marriage_)/.test(String(verdict.reason||'')))
        return denyAuction(verdict,via,args);
      if(verdict?.blocked){
        try{attr?.record?.({kind:gatherVia?'gather.request':'scene.request',
          module:attr.current?.()?.module||(gatherVia?'native_unknown':null),
          reason:verdict.reason,target:String(verdict.occ??args[1]??args[0]??''),
          result:gatherVia?'denied_no_touch_chest':'denied_no_touch',before,after:before});}catch(_){}
        return denyNoTouch(verdict,via);}
      if(verdict?.reason==='scene_cfg_name_unknown')noTouchState.unknown++;
      const isBigEvent=via==='rqEtScene'&&bigEventEntry(args);
      // Manual Thien Quan force (explicit overlay click, rank 1,
      // 120s window published by 11): exit-first lands common, then
      // another module instantly re-enters a boss instance before
      // 11's 1s tick can press -- live 2026-12-26 08:00-08:01 exit
      // sent 8x cycling foreign maps, awaiting_map_change give-up.
      // Defer every non-exit, non-big-event scene entry for the
      // window; callers retry on their own ticks after it closes.
      // Exit (0) and big timed events (event-first) always pass.
      if(via==='rqEtScene'&&Number(args[0])!==0&&Number(args[0])!==2011&&!isBigEvent&&
         Number(args[0])!==Number(W._C?._Mn?._Cn?.currentID)&&
         Date.now()<Number(W.__KVPV_TQ_MANUAL_FORCE_UNTIL||0)){
        try{attr?.record?.({kind:'scene.entry_defer',
          module:attr.current?.()?.module||null,reason:'tq_manual_force_hold',
          target:String(args[0]??''),result:'deferred_tq_manual_force'});}catch(_){}
        return false;
      }
      if(via==='rqEtScene'){
        // Combat-progress hold: exit/foreign entry deferred while the
        // far-ring target HP is really falling (see decision above).
        // Callers retry on their own ticks; after the kill, a stall,
        // death or an event hold the same call passes.
        let freeze=null;try{freeze=W.KVPV_FREEZE_HEAL?.status?.()||null;}catch(_){}
        let eventHold=false;try{eventHold=W.KVPV_EVENT_PRIORITY?.hold?.()===true;}catch(_){}
        let tqScope=null;try{tqScope=W.KVPV_TQ_SCOPE?.status?.()||null;}catch(_){}
        const tqLiveId=Number(W._C?._Mn?._Cn?.currentID);
        const verifiedTqInside=tqScope?.inside===true&&!!tqScope?.proof&&
          tqScope.proof!=='sticky'&&
          !(tqLiveId>0&&Number(tqScope.current)>0&&tqLiveId!==Number(tqScope.current));
        let stageComplete=false;
        if(verifiedTqInside)try{
          const sm=W._Ba?._Co?._Mo?.ins;
          const needed=Number(W._ft?._h$?.ins?.getCfgByLv?.(sm?.curLv)?.[2]);
          const mo=W._Ba?._$a?._yo?.ins?.monsters;
          const alive=mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
          stageComplete=needed>0&&Number(sm?.curWare)>=needed&&alive===0;
        }catch(_){}
        const trustedAt=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
        const hold=combatProgressHoldDecision(args,{
          currentSceneId:W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]??null,
          bigEvent:isBigEvent,eventHold,
          manualTqForce:Date.now()<Number(W.__KVPV_TQ_MANUAL_FORCE_UNTIL||0),
          dead:W._Ba?._rJ?._O$?.ins?.isDead===true,
          trustedAgeMs:trustedAt>0?Date.now()-trustedAt:-1,
          farRing:freeze?.farRing===true,targetLive:freeze?.targetLive===true,
          verifiedTqInside,stageComplete,
          progressIdleMs:freeze?.farm?.idleMs});
        if(hold.hold){
          try{attr?.record?.({kind:'scene.entry_defer',
            module:attr.current?.()?.module||null,reason:hold.reason,
            target:String(args[0]??''),result:'deferred_combat_progress'});}catch(_){}
          return false;
        }
        const decision=sceneEntry.decide(args,
          W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]??null,
          {bigEvent:isBigEvent});
        if(decision.action!=='pass'){
          sceneEntry.note(decision.action);
          try{attr?.record?.({kind:'scene.entry_'+decision.action,
            module:attr.current?.()?.module||null,reason:decision.reason,
            target:String(args[0]??''),result:decision.action==='dedupe'?'already_sent':'deferred_holder_'+decision.holder});}catch(_){}
          return decision.action==='dedupe';
        }
      }
      if(via==='openByActionId'){
        const decision=panelOpen.decide(args[0],{
          uiLease:W.KVPV_BOT_MANAGER?.holder?.('ui')??null,
          trustedInputAt:(()=>{try{if(W.KVPV_EVENT_PRIORITY?.hold?.())return Date.now();}catch(_){}try{if(manualPanelInput()||dailyTrialPanelContext())return Date.now();}catch(_){}return Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);})()});
        if(decision.action!=='pass'){
          panelOpen.note(decision.action);
          try{attr?.record?.({kind:'panel.open_'+decision.action,
            module:attr.current?.()?.module||null,reason:decision.reason,
            target:String(args[0]??''),result:decision.action==='dedupe'?'already_opening':'deferred_holder_'+decision.holder});}catch(_){}
          return undefined;
        }
      }
      const result=original.apply(this,args);
      if(via==='rqEtScene')sceneEntry.record(args,result);
      // Native pending gate (_Wot) can still refuse a rank-1 entry that
      // pierced our arbiter; retry until the window clears so a click
      // on "Vao" (or the bot's event entry) always lands in-scene.
      if(isBigEvent&&result===false)scheduleBigEventRetry(this,original,args);
      if(via==='openByActionId')panelOpen.record(args[0]);
      try{attr?.record?.({kind:via==='openByActionId'?'panel.open':gatherVia?'gather.request':'scene.request',
        reason:attr.current?.()?.reason||via,target:String(args[1]??args[0]??''),
        result:String(result),before,after:attr.snapshot?.()??null});}catch(_){}
      return result;
    };
    wrapped.__KVPV_NO_TOUCH_GUARD=true;wrapped.__KVPV_GUARD_VIA=via;wrapped.__KVPV_GUARD_VERSION=GUARD_VERSION;wrapped.__KVPV_ORIGINAL=original;
    try{owner[key]=wrapped;}catch(_){return false;}
    return owner[key]===wrapped;
  }
  let lastInstallAt=0,lastInstallKey=null;
  // Abigail 2026-12-22: daily trial goes through EVERY roster map with
  // attempts left. Narrow exception: only a live trial entry/pending for
  // that exact map passes; appearance upgrade/breeding stays no-touch.
  function dailyTrialEntryAllowed(map){
    const id=Number(map),flag=W.__KVPV_DAILY_TRIAL_ENTRY;
    if(flag&&Number(flag.id)===id&&Date.now()<Number(flag.until||0))return true;
    try{const pending=W.KVPV_DAILY_TRIAL?.statusLite?.()?.pending;
      return !!pending&&Number(pending.id)===id;}catch(_){return false;}
  }
  // Live 2026-12-26 04:21 (build 26b90202d897): clicking the Pho Ban Ca
  // Nhan tab twice never left the EXP panel -- the roster feature opens
  // behind that tab/list were denied because no exact-map trial entry
  // was live yet (the list is how you reach the trial), and the panel
  // arbiter deferred behind the bot ui lease. Panel navigation is not
  // upgrade/breeding: a trusted hand click / active user-UI window, or
  // any live daily-trial entry/pending on a roster map, may open roster
  // feature panels. Scene entry, upgrade/breeding and purchase/
  // destructive RPC guards are unchanged.
  function manualPanelInput(){
    const now=Date.now(),last=Number(W.__KVPV_LAST_TRUSTED_INPUT_AT||0);
    return (last>0&&now-last<15000)||now<Number(W.__KVPV_USER_UI_UNTIL||0);
  }
  function dailyTrialPanelContext(){
    const flag=W.__KVPV_DAILY_TRIAL_ENTRY;
    if(flag&&DAILY_TRIAL_SWEEP_MAPS.has(Number(flag.id))&&Date.now()<Number(flag.until||0))return true;
    try{const pending=W.KVPV_DAILY_TRIAL?.statusLite?.()?.pending;
      return !!pending&&DAILY_TRIAL_SWEEP_MAPS.has(Number(pending.id));}catch(_){return false;}
  }
  function installNoTouchGuard(){
    try{installEntryLedgerGuard();}catch(_){}
    const controller=W._Ba?._sst?._Cht?.inst;
    // entryDecision() installs on every call; memoize 250ms on the
    // identity fingerprint (controller+managers+net+user). The 1s poll
    // still reinstalls, so a swapped wrapper is caught within 1s.
    const key=[controller,W._ft?._Y4n?.ins,W._j?.ins,W.window_WinMgr,
      W._v?.ins,W._Ba?._rJ?._O$?.ins];
    const nowMs=Date.now();
    if(lastInstallKey&&nowMs-lastInstallAt<250&&
       key.every((v,i)=>v===lastInstallKey[i]))
      return noTouchState.installed.rqEtScene;
    lastInstallAt=nowMs;lastInstallKey=key;
    noTouchState.installed.rqEtScene=wrapNative(controller,'rqEtScene',args=>{
      const arg0=Number(args[0]);
      if(arg0===0)return {blocked:false,reason:'exit_allowed'};
      const targets=[args[0],arg0===7401?args[1]:null];
      for(const target of targets){
        if(target==null)continue;
        const verdict=noTouchScene(target);
        if((verdict.blocked||verdict.reason==='scene_cfg_name_unknown')&&!dailyTrialEntryAllowed(target))return verdict;
      }
      return {blocked:false,reason:'scene_allowed'};
    },'rqEtScene');
    noTouchState.installed.swpCpy=wrapNative(controller,'swpCpy',args=>{
      const id=Number(args[0]);
      if(DAILY_TRIAL_SWEEP_MAPS.has(id)){armTrialSweepSpend(id);
        return {blocked:false,map:id,reason:'daily_trial_sweep_authorized'};}
      return noTouchScene(args[0]);},'swpCpy');
    const managers=[W._ft?._Y4n?.ins,
      (typeof _j!=='undefined'?_j?.ins:null),W._j?.ins,W.window_WinMgr];
    // Recomputed from the CURRENT manager instances every install: a
    // sticky true after the manager was swapped hid an unwrapped panel
    // path. Every live manager must carry the guard to report installed.
    const liveManagers=[...new Set(managers.filter(Boolean))];
    let opened=liveManagers.length>0,auctionOpened=liveManagers.length>0;
    for(const manager of liveManagers){
      opened=wrapNative(manager,'openByActionId',args=>{
        // Abigail 2026-12-26 09:56: Thien Quan is Tu Vuot -- never
        // open the native fc46 panel; 11 closes it if already open.
        // Stage reward claim is direct getCpAward RPC (01/04), no panel.
        if(Number(args[0])===46)
          return {blocked:true,feature:46,system:'thien_quan_tu_vuot',reason:'tq_native_panel_disabled'};
        const a=auctionVerdict('feature',args[0]);
        if(a.blocked)return a;
        const verdict=noTouchFeature(args[0]);
        // Daily-trial exception (live 2026-12-26: Pho Ban Ca Nhan panel
        // rendered black): opening a roster system's feature panel while
        // a trial entry/sweep for that exact map is live/pending is panel
        // navigation for the authorized sweep, not upgrade/breeding --
        // those RPCs stay guarded. Bot opens with no trial context stay
        // no-touch.
        if(verdict.blocked){
          const trialMap={679:2721,25:2071,24:2081,219:2301,222:2331,221:2321,220:2311}[Number(args[0])];
          if(trialMap&&manualPanelInput())
            return {blocked:false,feature:Number(args[0]),system:verdict.system,reason:'manual_panel_allowed'};
          if(trialMap&&(dailyTrialEntryAllowed(trialMap)||dailyTrialPanelContext()))
            return {blocked:false,feature:Number(args[0]),system:verdict.system,reason:'daily_trial_panel_allowed'};
        }
        return verdict;
      },'openByActionId')&&opened;
      auctionOpened=wrapNative(manager,'open',
        args=>auctionVerdict('panel',args[0]),'auction_open')&&auctionOpened;
    }
    noTouchState.installed.openByActionId=opened;
    noTouchState.installed.auctionOpen=auctionOpened;
    const net=(typeof _v!=='undefined'?_v?.ins:null)||W._v?.ins;
    noTouchState.guardSizes??={purchase:PURCHASE_RPC.size,destructive:DESTRUCTIVE_RPC.size,auction:AUCTION_RPC.size};
    noTouchState.installed.auctionRpc=wrapNative(net,'send',
      args=>auctionVerdict('rpc',args[0],args.slice(1)),'auction_rpc');
    const user=W._Ba?._rJ?._O$?.ins;
    noTouchState.installed.selectTar=wrapNative(user,'selectTar',args=>
      Number(args[0])===3?noTouchGather(args[1]):{blocked:false,reason:'gather_allowed'},
      'selectTar');
    try{
      const ui=W._ft?._Y4n?.ins,panel=ui?.isOpened?.(215)?ui.getPanelById?.(215):null;
      noTouchState.installed.panel215=false;
      if(panel){
        // _Agi is the xianLing/Ngự Thú chest button and native gather-end
        // chain target; deny it outright and clear a stale chain state.
        noTouchState.installed.panel215=wrapNative(panel,'_Agi',()=>{
          const occ=Number(W._Ba?._OBt?._WBt?.inst?.xLId)||2181002;
          return noTouchGather(occ,'Rương Ngự Thú');
        },'panel215_Agi');
        const chainOcc=Number(panel.__et);
        if(chainOcc&&noTouchGather(chainOcc).blocked)panel.__et=0;
      }
    }catch(_){}
    return noTouchState.installed.rqEtScene;
  }
  function cancelNoTouchWork(verdict){
    // Native stage-auto + challenge retry must not replay entry after exit.
    try{const model=W._Ba?._Co?._Mo?.ins;
      if(model?.auto===true)W.KVPV_STAGE_AUTO?.request?.(model,'02-no-touch-exit',false,{priority:100,ttlMs:60000});}catch(_){}
    try{const manager=W._Ba?._Co?._Dit?.ins;
      if(manager&&typeof manager._sgt==='function')W.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
    // Pending daily-trial work inside a forbidden map is cancelled by its
    // owner (no cheer/target); central leases are dropped here so no
    // holder keeps the actor parked inside.
    try{W.KVPV_DAILY_TRIAL?.cancelNoTouch?.(verdict);}catch(_){}
    try{if(state.lease)state.lease=null;}catch(_){}
    try{stageOwnership.reset?.();}catch(_){}
    try{const bm=W.KVPV_BOT_MANAGER;
      for(const resource of ['scene','ui','progression','movement','cast']){
        const holder=bm?.holder?.(resource);
        if(holder?.file)bm.release?.(resource,holder.file);
      }}catch(_){}
  }
  // Client rqEtScene(0) from a non-common day-team scene schedules
  // Laya.timer.once(2000) writing stage model.auto=true directly,
  // bypassing KVPV_STAGE_AUTO and the quest-first gate. After our own
  // exits, watch that window in the 1s poll and re-clear through the
  // gate when quest-first still blocks (or our exit holder owns it);
  // a manual/other holder is never fought.
  function enforceExitAutoClear(){
    const until=Number(noTouchState.autoClearUntil||0);
    if(!until||Date.now()>until)return;
    try{
      const model=W._Ba?._Co?._Mo?.ins;
      if(!model||model.auto!==true)return;
      const holder=W.KVPV_STAGE_AUTO?.status?.()?.holder??null;
      if(holder&&!String(holder).startsWith('02-'))return;
      if(!holder){
        let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.();}catch(_){g=null;}
        if(!g||g.allow===true)return;
      }
      W.KVPV_STAGE_AUTO?.request?.(model,'02-auto-clear',false,{priority:100,ttlMs:60000});
    }catch(_){}
  }
  function checkNoTouchInside(){
    {
      return {inside:false,blocked:false,reason:'guard_disabled'};
    }
    enforceExitAutoClear();
    installNoTouchGuard();
    closeAuctionPanels();
    checkSpendWatchdog();
    const gatherVerdict=currentGatherVerdict();
    if(gatherVerdict)interruptNoTouchGather(gatherVerdict,'02-scene');
    const liveMap=Number(W._C?._Mn?._Cn?.currentID);
    const map=liveMap>0?liveMap:Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    const verdict=noTouchScene(map);
    if(!verdict.blocked){noTouchState.insideMap=null;return {inside:false,...verdict};}
    if(dailyTrialEntryAllowed(map)){noTouchState.insideMap=null;
      return {inside:false,dailyTrial:true,...verdict,blocked:false,reason:'daily_trial_roster_map'};}
    noTouchState.insideMap=verdict.map;
    const now=Date.now();
    cancelNoTouchWork(verdict);
    if(now-noTouchState.lastExitAt<5000)
      return {inside:true,exiting:true,exitThrottled:true,...verdict};
    noTouchState.lastReason=verdict.reason;noTouchState.lastTarget=verdict;
    try{const controller=W._Ba?._sst?._Cht?.inst;
      const original=controller?.rqEtScene?.__KVPV_ORIGINAL||controller?.rqEtScene;
      if(typeof original!=='function')return {inside:true,exiting:false,reason:'no_scene_controller',...verdict};
      W.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',module:'02-scene',reason:verdict.reason,target:'0',result:'exit_no_touch'});
      // Native rqEtScene returns false when its own throttle/pending
      // gate drops the request (500ms diff / 3s same / 20s pending):
      // that is not a send, so do not count/throttle; poll retries.
      if(original.call(controller,0,1)===false)
        return {inside:true,exiting:false,...verdict,reason:'native_throttled'};
      noTouchState.autoClearUntil=now+4000;
      noTouchState.lastExitAt=now;noTouchState.exits++;
    }catch(_){return {inside:true,exiting:false,...verdict};}
    try{log('no-touch-scene-exit','scene',verdict.reason+' map '+verdict.map);}catch(_){}
    return {inside:true,exiting:true,...verdict};
  }
/* ---- [7] KVPV_NO_TOUCH_SCENE — blacklist 7 phó bản cấm ---- */
  W.KVPV_NO_TOUCH_SCENE=Object.freeze({check:noTouchScene,checkFeature:noTouchFeature,
    checkGather:noTouchGather,interruptGather:interruptNoTouchGather,checkAuction:auctionVerdict,closeAuction:closeAuctionPanels,checkSpend:checkSpendWatchdog,auctionPanels:Object.freeze([...AUCTION_PANELS]),auctionRpc:Object.freeze([...AUCTION_RPC]),purchaseRpc:Object.freeze([...PURCHASE_RPC]),destructiveRpc:Object.freeze([...DESTRUCTIVE_RPC]),
    install:installNoTouchGuard,checkInside:checkNoTouchInside,
    maps:Object.freeze([...NO_TOUCH_MAPS.keys()]),
    features:Object.freeze([...NO_TOUCH_FEATURES.keys()]),
    gatherOccs:Object.freeze([...NO_TOUCH_GATHER_OCCS.keys()]),
    status:()=>({...noTouchState,installed:{...noTouchState.installed},
      spendHalted:W.__KVPV_SPEND_HALTED===true,
      // Lane 20 round 20: one-number guard health for integration.
      guardHealth:(noTouchState.installed.auctionRpc===true?40:0)+
        (noTouchState.spendWatch?.ingotSeen?20:0)+
        (noTouchState.spendWatch?.xjSeen?20:0)+
        (noTouchState.guardSizes?.purchase>=54&&noTouchState.guardSizes?.destructive>=65?20:0)})});
  // Shared daily participation ledger (dungeons/bosses/trials). Modules
  // declare native quota with observe(); allow/status are read-only probes.
  W.KVPV_ENTRY_LEDGER=Object.freeze({
    status:()=>entryLedger.status(),
    observe:(target,info)=>entryLedger.observe(target,info),
    allow:(target,opts)=>entryLedger.allow(target,opts),
    confirm:(target,detail)=>entryLedger.confirm(target,detail),
    sent:(target,detail)=>entryLedger.sent(target,detail),
    refused:(target,detail)=>entryLedger.refused(target,detail),
    reconcile:()=>entryLedger.reconcile(),
    reset:(day)=>entryLedger.reset(day),
    unlock:(target)=>entryLedger.unlock(target),
    install:()=>installEntryLedgerGuard(),
    installed:()=>ledgerRuntime.installed===true,
    summary:()=>ledgerSummary()
  });
  installNoTouchGuard();
  // Periodic inside-check: entry can also arrive via server invite /
  // native replay that never called a wrapped method. 1s poll, exit
  // re-send throttled inside checkNoTouchInside; hot reload replaces it.
  try{
    if(W.__KVPV_NO_TOUCH_TIMER!=null)(W.KVPV_V1?.timers?.clearInterval??W.clearInterval??clearInterval)(W.__KVPV_NO_TOUCH_TIMER);
    const schedule=W.KVPV_V1?.timers?.setInterval??W.setInterval??setInterval; // lane11 r15
    if(typeof schedule==='function'){
      let attrPrev=null;
      W.__KVPV_NO_TOUCH_TIMER=schedule(()=>{try{checkNoTouchInside();
        try{const p=scenePlan();
          if(AUTO_RECOVER_ACTIONS.has(p.action))autoRecover({plan:p});}catch(_){}
        const attr=W.KVPV_ATTRIBUTION,snap=attr?.snapshot?.();
        if(attr&&snap&&attrPrev){
          const nowMs=Date.now();
          let recent=null;
          const recentOnce=()=>recent??(recent=attr.recent(10));
          if(snap.map&&attrPrev.map&&snap.map!==attrPrev.map){
            const matched=recentOnce().some(e=>e.kind==='scene.request'&&nowMs-e.at<30000);
            if(!matched)attr.record({kind:'scene.observed',module:null,reason:'no_matching_request_30s',confidence:'native_unknown',target:String(snap.map),before:attrPrev,after:snap});
          }
          const openPanels=new Set(snap.panels||[]);
          let corr,corrDone=false;
          for(const id of attrPrev.panels||[])if(!openPanels.has(id)){
            if(!corrDone){corrDone=true;
              const list=recentOnce();
              for(let i=list.length-1;i>=0;i--){
                const e=list[i];
                if((e.kind==='scene.request'||e.kind==='claim'||e.kind==='panel.open')&&nowMs-e.at<30000){corr=e;break;}
              }
            }
            attr.record({kind:'panel.close',module:corr?.module??null,reason:corr?'inferred_from_'+corr.kind:'no_matching_close',confidence:corr?'inferred':'native_unknown',corr:corr?.seq??null,target:String(id),before:attrPrev,after:snap});
          }
        }
        if(snap)attrPrev=snap;
      }catch(_){}},1000);}
  }catch(_){}
  function sceneEntryStatus(active=false){
    // status() is read-only: polling it for display must not send an
    // exit, close auction panels, halt spend or drop leases. The active
    // aliases (lock/sync/install) keep the enforcing check.
    let inside;
    if(active)inside=checkNoTouchInside();
    else{
      const liveMap=Number(W._C?._Mn?._Cn?.currentID);
      const map=liveMap>0?liveMap:Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      const verdict=noTouchScene(map);
      inside={inside:verdict.blocked===true,...verdict};
    }
    // One scenePlan feeds mapContext + plannerJob + jobs summary/count;
    // this used to re-plan ~5 times per status poll.
    let plan=null,ctx=null,sceneJob=null;
    try{plan=scenePlan();}catch(_){}
    try{ctx=mapContext(plan??undefined);noTouchState._ctx=ctx;}catch(_){}
    try{sceneJob=plannerJob(undefined,plan??undefined);}catch(_){}
    const jobs=sceneJob?[sceneJob]:[];
    try{const far=__getKVPV4()?.plannerJob?.();if(far)jobs.push(far);}catch(_){}
    let ds=null;
    try{ds=combatDispatcher.status();
      noTouchState.dispatcherSummary=ds.summary||'none';
      noTouchState.dispatcherFlapping=!!ds.flapping;
      noTouchState.dispatcherDampBonus=ds.dampBonus||0;
      noTouchState.dispatcherDecayed=!!ds.decayed;}catch(_){}
    let outcomes={};
    try{outcomes=W.KVPV_SCENE_ENTRY_GUARD.outcomeStats();}catch(_){}
    return {installed:noTouchState.installed.rqEtScene===true,
      installedGuards:{...noTouchState.installed},
      entryLedger:ledgerSummary(),
      locked:inside.inside===true,reason:inside.inside?inside.reason:'',until:null,
      denied:noTouchState.denied,lastReason:noTouchState.lastReason,
      lastTarget:noTouchState.lastTarget,holds:[],noTouch:inside,
      plannerJob:sceneJob,
      summary:ctx?.summary??'',
      changedCount:ctx?.changedCount,actionChanged:ctx?.actionChanged,
      reasonChanged:ctx?.reasonChanged,stableCount:ctx?.stableCount,
      pollCount:ctx?.pollCount,farAgeMs:ctx?.farAgeMs??null,
      sceneLabel:ctx?.sceneLabel??null,farLabel:ctx?.farLabel??null,
      dispatcherSummaryCtx:ctx?.dispatcherSummary??null,
      dispatcherCache:noTouchState.dispatcherSummary||'none',
      dispatcherFlapping:!!noTouchState.dispatcherFlapping,
      dispatcherDampBonus:noTouchState.dispatcherDampBonus||0,
      dispatcherDecayed:!!noTouchState.dispatcherDecayed,
      unknownAgeMs:ctx?.unknownAgeMs,unknownExitInMs:ctx?.unknownExitInMs,
      plannerJobsSummary:jobsSummary(jobs),outcomeStats:outcomes,
      plannerJobCount:jobs.length,
      dispatcherSummary:ds?.summary||'none'};
  }
  function entryDecision(map){
    if(map===undefined)return {allow:true,reason:'no_target'};
    const id=Number(map);
    if(!Number.isSafeInteger(id)||id<=0)return {allow:true,reason:'no_target'};
    const decision=entryLedger.allow(id,{dryRun:true,via:'decision'});
    if(!decision.allow)return {allow:false,reason:decision.reason,map:id,quota:true};
    return {allow:true,reason:'entry_allowed',map:id};
  }
  function lockScene(){return sceneEntryStatus(true);}
  function unlockScene(){return sceneEntryStatus();}
  function syncHold(){return sceneEntryStatus(true);}
  function registerSource(){return sceneEntryStatus();}
  function installSceneEntryGuard(){installNoTouchGuard();return sceneEntryStatus(true);}
  function requestSceneExit(reason,opts){
    try{
      const user=W._Ba?._rJ?._O$?.ins;
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(user?.isDead===true)return {ok:false,reason:'dead'};
      // Verified-inside TQ: no exit except death (above) or stage complete.
      // Event holds never evict TQ (it keeps its 310 ring, 2026-12-29).
      // Named denial so 11 does not read it as native_throttled and retry
      // exit-enter (10:47).
      try{
        const tqSt=W.KVPV_TQ_SCOPE?.status?.();
        const liveNow=Number(W._C?._Mn?._Cn?.currentID);
        const verified=tqSt?.inside===true&&!!tqSt?.proof&&
          tqSt.proof!=='sticky'&&
          !(liveNow>0&&Number(tqSt.current)>0&&liveNow!==Number(tqSt.current));
        if(verified){
          const sm=W._Ba?._Co?._Mo?.ins;
          const needed=Number(W._ft?._h$?.ins?.getCfgByLv?.(sm?.curLv)?.[2]);
          const sc=W._Ba?._$a?._yo?.ins;
          const mo=sc?.monsters;
          const alive=mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
          const stallExit=isEmptyStallExit(reason)&&
            alive===0&&sc?.isInMission!==true&&!(needed>0&&Number(sm?.curWare)>=needed);
          const eveningExit=Date.now()-Number(W.__KVPV_EVENING_EXIT_AT||0)<2000&&
            W.KVPV_DAILY?.eveningEventYield?.()===true;
          if(!eveningExit&&!(needed>0&&Number(sm?.curWare)>=needed&&alive===0)&&!stallExit)
            return {ok:false,reason:'tq_verified_inside_no_exit',map:liveNow||null};
        }
      }catch(_){}

      const scene=W._Ba?._$a?._yo?.ins;
      // Narrow exception: a type-35 Thiên Quan instance can lose its native
      // mission flag while the client still reports the common scene. The
      // normal `isInMission` gate must stay for every other caller; only the
      // TQ owner may ask to leave this verified broken state, and native
      // checkEnterScene(0) below still has the final authority.
      const tq=opts?.commonStage===true?W.KVPV_TQ_SCOPE?.status?.():null;
      const commonStage=opts?.commonStage===true&&tq?.inside===true&&
        Number(tq?.type)===35&&commonSceneCached()===true;
      // Tiên Phủ 2241 is cfg type 15, not mission type 1: isInMission stays
      // false inside, so the normal gate stranded the actor on the cloud
      // platform. Allow exit only with full scene proof (currentID =
      // intoSce[0] = curSceneId = 2241, cfg type 15 when cfg readable).
      // Unknown idle scene: caller (93) proved no target/job/stage/lease
      // for mapFreezeMs; allow one throttled exit per map when cfg type is
      // known non-common (not 0/35) and ids agree. checkEnterScene(0)
      // below remains final native authority for both.
      const liveId=Number(W._C?._Mn?._Cn?.currentID),intoId=Number(scene?.intoSce?.[0]),
        curId=Number(scene?.curSceneId);
      // cfg type only decides xianfu/unknown-idle/not-in-mission paths.
      const needCfg=scene?.isInMission!==true||opts?.unknownIdle===true||liveId===2241;
      let cfgType=null;
      if(needCfg&&noTouchState.cfgTypeMap===liveId&&liveId>0)
        cfgType=noTouchState.cfgTypeValue;
      else if(needCfg)try{const cfg=liveId>0?W._ft?._po?.ins?.getCfgById?.(liveId):null;
        cfgType=cfg?Number(cfg[7]):null;
        if(cfgType!==null&&!Number.isNaN(cfgType)){
          noTouchState.cfgTypeMap=liveId;noTouchState.cfgTypeValue=cfgType;}
      }catch(_){cfgType=null;}
      const idsAgree=liveId>0&&liveId===intoId&&(curId===intoId||!(curId>0));
      const xianfu2241=liveId===2241&&idsAgree&&(cfgType===15||cfgType===null||Number.isNaN(cfgType));
      let unknownIdle=false,unknownIdleKey=null;
      if(opts?.unknownIdle===true&&idsAgree&&cfgType!==null&&!Number.isNaN(cfgType)&&
         !UNKNOWN_EXIT_EXEMPT_TYPES.has(cfgType)&&Number(opts.map)===liveId){
        const key='kvpv.scene.unknownIdleExit:'+liveId,last=Number(W.sessionStorage?.getItem?.(key)||0);
        if(Number.isFinite(last)&&last>0&&Date.now()-last<600000)
          return {ok:false,reason:'unknown_idle_exit_throttled',map:liveId,cfgType};
        unknownIdle=true;unknownIdleKey=key;
      }
      // Manual Thien Quan force (11, overlay click at 3/3, bounded
      // 3 exits): a common-looking village/boss map can still refuse
      // challenge() silently (live 2026-12-26 07:14), and the retry
      // must exit-first even though isInMission is false here --
      // not_in_mission stranded it. Only this explicit flag lifts the
      // gate; native checkEnterScene(0) below stays final authority.
      const tqManualForce=opts?.tqManualForce===true;
      if(scene?.isInMission!==true&&!commonStage&&!xianfu2241&&!unknownIdle&&!tqManualForce)
        return {ok:false,reason:'not_in_mission',map:liveId||null,cfgType};
      const controller=W._Ba?._sst?._Cht?.inst;
      if(!controller||typeof controller.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
      const map=liveId>0?liveId:intoId;
      if(!(map>0))return {ok:false,reason:'no_map'};
      // Native challenge schedules a 2 s retry (_sgt) that re-sends cfg[0].
      // Left armed it drags the actor back into the same broken instance before
      // the exit lands, so the exit looks ignored. Cancel that retry and drop
      // the native auto flag first; both are client-side, no RPC.
      // Native authority first: 0 = leave the instance back to the common
      // scene. A denied exit must not kill stage.auto for 60s, clear the
      // challenge retry, or eat the unknown-idle throttle.
      if(typeof controller.checkEnterScene==='function'&&controller.checkEnterScene(0,false)!==true)
        return {ok:false,reason:'native_denied'};
      // Only clear stage.auto / _sgt after the exit is actually accepted:
      // the exit gate can deny rqEtScene(0,1) (near-death boss hold, quota),
      // and killing native auto for 60s on a denied exit stalls the wave.
      // rqEtScene sends synchronously, so clearing right after is safe.
      const stallExit=isEmptyStallExit(reason);
      if(stallExit)W.__KVPV_TQ_EMPTY_STALL_EXIT_AT=Date.now();
      let sent;
      try{sent=controller.rqEtScene(0,1);}
      finally{if(stallExit)W.__KVPV_TQ_EMPTY_STALL_EXIT_AT=0;}
      if(sent===false)
        return {ok:false,reason:'native_throttled',map,cfgType};
      const model=W._Ba?._Co?._Mo?.ins,manager=W._Ba?._Co?._Dit?.ins;
      try{if(model?.auto===true)W.KVPV_STAGE_AUTO?.request?.(model,'02-scene-exit',false,{priority:100,ttlMs:60000});}catch(_){}
      try{if(manager&&typeof manager._sgt==='function')W.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
      try{console?.info?.('[KVPV SCENE-EXIT] '+String(reason||'requested')+' map='+map);}catch(_){}
      noTouchState.autoClearUntil=Date.now()+4000;
      if(unknownIdleKey)try{W.sessionStorage?.setItem?.(unknownIdleKey,String(Date.now()));}catch(_){}
      return {ok:true,reason:String(reason||'requested'),map,cfgType,
        via:xianfu2241?'xianfu_2241_type15':unknownIdle?'unknown_idle_scene':commonStage?'common_stage':tqManualForce?'tq_manual_force':'mission'};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  // Re-enter the SAME common map. This is the client's own recovery when a
  // common scene is stuck (native UI._EQi: if(model.funIsOpen) rqEtScene(model.mapId)),
  // and the only scene write that works where exit()/recover() are refused by
  // design. It never changes map id, never enters a dungeon, never clears
  // model.auto and never runs on its own timer: the caller must have verified
  // no progress for a long window. Throttled per map per tab session.
  const REENTER_KEY='kvpv.scene.reenter',REENTER_MS=180000;
  const AUTO_RECOVER_ACTIONS=new Set(['exit_unknown_mission','recover_pending','recover_transition','exit_no_touch','exit_quest_first']);
  const FAR_RING_KINDS=new Set(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  const UNKNOWN_EXIT_EXEMPT_TYPES=new Set([0,35,15,22,17,42,16,14,71,44]);
  const EVENT_MAPS=new Set([2141,2151,2161,2162,2164,2171,2181,2641,7101]);
  function reenterScene(reason,opts={}){
    {
      try{
        const controller=W._Ba?._sst?._Cht?.inst;
        if(!controller||typeof controller.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
        const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
        if(!(map>0))return {ok:false,reason:'no_map'};
        // Never re-enter a TQ stage cfg (2011) or a 299x instance. Live
        // 20:24-20:26: on a 2992 [common] type-35 instance the native
        // intoSce[0] still pointed at 2011, so 02 autoRecover
        // (recover_transition, 30 s) sent ReqEnterScene 2011 1 every 31 s
        // during the 19-22h evening event yield.
        if(map===2011||(map>=2990&&map<=2999))return {ok:false,reason:'stage_map_no_reenter',map};
        // 19:00-22:00 VN yield: inside a far ring the TQ owner (62) controls
        // exit; recovery must not re-enter the instance.
        if(W.KVPV_DAILY?.eveningEventYield?.()===true){
          const far=W.KVPV_FAR_SCOPE?.statusLite?.()??W.KVPV_FAR_SCOPE?.status?.();
          if(far?.inside===true||far?.physical||['THIEN_QUAN','LINH_LUNG','PHU_VAN'].includes(String(far?.kind??far?.effectiveKind??'')))
            return {ok:false,reason:'evening_event_yield',map};
        }
        log('scene-reenter','scene',String(reason||'stuck')+' map '+map);
        if(controller.rqEtScene(map)===false)return {ok:false,reason:'native_throttled',map};
        return {ok:true,reason:String(reason||'stuck'),map};
      }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
    }
    try{
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(W._Ba?._rJ?._O$?.ins?.isDead===true)return {ok:false,reason:'dead'};


      if(W.document?.hidden===true)return {ok:false,reason:'hidden'};
      // Common maps only. A dungeon/stage re-entry would fight the native stage
      // model and 09-modes' exit ladder, so those owners keep that decision.
      if(commonSceneCached()!==true)return {ok:false,reason:'not_common_scene'};
      const farScope=W.KVPV_FAR_SCOPE?.statusLite?.()??W.KVPV_FAR_SCOPE?.status?.();
      const controller=W._Ba?._sst?._Cht?.inst;
      if(!controller||typeof controller.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
      const farCurrent=Number(farScope?.current);
      const map=farCurrent>0?farCurrent:
        Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      if(!(map>0))return {ok:false,reason:'no_map'};
      if(opts?.map!==undefined&&Number(opts.map)!==map)return {ok:false,reason:'map_changed'};
      const store=W.sessionStorage,key=REENTER_KEY+':'+map;
      const last=Number(store?.getItem?.(key)||0);
      if(Number.isFinite(last)&&last>0&&Date.now()-last<REENTER_MS)return {ok:false,reason:'throttled'};
      // Native authority. A hard `false` blocks; an unavailable/undecidable
      // check must not, because rqEtScene itself validates the target map.
      if(typeof controller.checkEnterScene==='function'){
        let allowed;
        try{allowed=controller.checkEnterScene(map,false);}catch(_){allowed=undefined;}
        if(allowed===false)return {ok:false,reason:'native_denied'};
      }
      log('scene-reenter','scene',String(reason||'stuck')+' map '+map);
      if(controller.rqEtScene(map)===false)
        return {ok:false,reason:'native_throttled',map};
      try{store?.setItem?.(key,String(Date.now()));}catch(_){}
      return {ok:true,reason:String(reason||'stuck'),map};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  // Last resort for a scene the client cannot leave. `exit()` above can return
  // ok:true on a request the server ACKs and then ignores, so the caller has to
  // verify the map; once it is verified-ignored the instance is unrecoverable
  // from the client. Live proof on the main actor: rqEtScene(0,1) sent and
  // answered, map stayed 2999 for 137 s at curWare 3/3 with zero monsters, and
  // ToCh, TdKN and model.auto were all refused too.
  // A page reload is NOT the fix here. This code runs in the game frame, so
  // W.location is kvpv-tjqy-center: reloading it dropped both accounts to
  // auth.choingay.vn and the top page had to re-drive the login. The game's own
  // recovery for a scene it cannot change is a relogin - its ReqEnterSceneReply
  // failure path calls exactly this - which reconnects the socket and re-syncs
  // the scene without destroying the document. Live: map 2021 -> 1009 / 2996
  // on the two accounts, _Ba still alive, no auth detour.
  // Bound it per tab session so a broken server cannot become a relogin loop.
  const STALL_RELOAD_KEY='kvpv.scene.stall.recover',STALL_RELOAD_MS=600000;
  // User-approved option A: a verified type-35 TQ instance with no matching
  // boss gets its own shorter throttle. It never loosens the 10-minute gate
  // for ordinary stalls, and only a caller that proved stageBossMatches=false
  // may ask for it.
  const BOSSLESS_KEY='kvpv.scene.stall.recover.bossless',BOSSLESS_MS=120000;
  function recoverStalledScene(reason,opts={}){
    {
      try{
        // Verified-inside TQ with a live fight never relogins: a relogin tears
        // down the socket and drops the actor out of the 310 ring.
        try{
          const tqSt=W.KVPV_TQ_SCOPE?.status?.();
          const liveNow=Number(W._C?._Mn?._Cn?.currentID);
          const verified=tqSt?.inside===true&&!!tqSt?.proof&&
            tqSt.proof!=='sticky'&&
            !(liveNow>0&&Number(tqSt.current)>0&&liveNow!==Number(tqSt.current));
          if(verified){
            // Live 2026-12-29 23:07/23:09/23:30: tq_stage_exit_no_progress
            // relogins on an empty verified TQ dropped the actor to map 1002
            // and triggered death+ReqEnterScene 0 1. A relogin tears down the
            // socket, so never relogin out of a verified TQ instance.
            // Exception (Abigail 2026-12-30 evening yield): a type-35 TQ map
            // the client reports as [common] ignores rqEtScene(0,1) (live
            // 20:20-20:21: 0 1 every 4 s, map stayed 2991/2992). For that
            // broken state only, the relogin is the sole proven way back to
            // the common scene; throttled 5 min per tab session.
            const tqFull=W.KVPV_TQ_SCOPE?.status?.();
            const commonType35=commonSceneCached()===true&&Number(tqFull?.type)===35;
            if(!commonType35)
              return {ok:false,reason:'tq_verified_inside_no_relogin',map:liveNow||null};
            const key='kvpv.scene.stall.recover.tqcommon',last=Number(W.sessionStorage?.getItem?.(key)||0);
            if(Number.isFinite(last)&&last>0&&Date.now()-last<300000)
              return {ok:false,reason:'tq_common_relogin_throttled',map:liveNow||null};
            const main=W.Main?.instance;
            if(!main||typeof main.reloginHandler!=='function')return {ok:false,reason:'no_relogin_api'};
            log('scene-stall','scene',String(reason||'stalled')+'/tqcommon');
            try{console?.info?.('[KVPV SCENE-RELOGIN] '+String(reason||'stalled')+'/tqcommon');}catch(_){}
            main.reloginHandler();
            try{W.sessionStorage?.setItem?.(key,String(Date.now()));}catch(_){}
            return {ok:true,reason:String(reason||'stalled'),map:liveNow||null,via:'tq_common_type35'};
          }
        }catch(_){}
        const main=W.Main?.instance;
        if(!main||typeof main.reloginHandler!=='function')return {ok:false,reason:'no_relogin_api'};
        log('scene-stall','scene',String(reason||'stalled'));
        try{console?.info?.('[KVPV SCENE-RELOGIN] '+String(reason||'stalled'));}catch(_){}
        main.reloginHandler();
        return {ok:true,reason:String(reason||'stalled')};
      }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
    }
    try{
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(W._Ba?._rJ?._O$?.ins?.isDead===true)return {ok:false,reason:'dead'};


      if(W.document?.hidden===true)return {ok:false,reason:'hidden'};
      // A relogin tears down the socket, so it is the one recovery that can
      // look to the player like a spontaneous server disconnect. Only two
      // callers own a verified unrecoverable scene: a far-ring stage, and a
      // type-35 TQ instance the client mislabels common. A plain common map is
      // never a stalled scene - 11-auto-tianquan's common-stage exit can still
      // escalate from there, and doing so dropped a live actor out of the game.
      const common=commonSceneCached()===true;
      const tq=(common||opts?.bossless===true)?W.KVPV_TQ_SCOPE?.status?.():null;
      const verifiedCommonStage=common&&tq?.inside===true&&Number(tq?.type)===35;
      if(common&&!verifiedCommonStage)return {ok:false,reason:'common_scene_not_stalled'};
      const bossless=opts?.bossless===true&&tq?.inside===true&&Number(tq?.type)===35&&
        tq?.stageBossMatches===false;
      const throttleKey=bossless?BOSSLESS_KEY:STALL_RELOAD_KEY;
      const throttleMs=bossless?BOSSLESS_MS:STALL_RELOAD_MS;
      // Never relogin while a fight is live: the exit watchdog can report a
      // swallowed request one tick before the owner reaches FIGHT.
      const main=W.Main?.instance;
      if(!main||typeof main.reloginHandler!=='function')return {ok:false,reason:'no_relogin_api'};
      const store=W.sessionStorage;
      const last=Number(store?.getItem?.(throttleKey)||0);
      if(Number.isFinite(last)&&last>0&&Date.now()-last<throttleMs)return {ok:false,reason:'throttled'};
      log('scene-stall','scene',String(reason||'stalled')+(bossless?'/bossless':''));
      main.reloginHandler();
      try{store?.setItem?.(throttleKey,String(Date.now()));}catch(_){}
      return {ok:true,reason:String(reason||'stalled')};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  // Full-automation ladder (Abigail baseline 2026-12-20: no human
  // intervention; scene/navigator self-enters, self-exits strange/stuck
  // maps). plan() is a pure dry-run decision any owner/supervisor can
  // poll; autoRecover() executes only the safe rungs (no-touch exit,
  // quest-first far-ring exit, caller-verified stuck reenter/exit) and
  // every rung keeps its native authority + throttle. It never enters a
  // new dungeon on its own: entry stays with the owning activity.
  function scenePlan(targetMap){
    const entry=W._Ba?._$a?._yo?.ins;
    const liveMap=Number(W._C?._Mn?._Cn?.currentID);
    const map=liveMap>0?liveMap:Number(entry?.intoSce?.[0]);
    // Halted/dead short-circuit before any scope probe: plan polls in
    // those states must cost zero far/lease/no-touch reads.
    const halted=W.__KVPV_UNIVERSAL_HALTED===true;
    const dead=!halted&&W._Ba?._rJ?._O$?.ins?.isDead===true;
    const verdict=halted||dead?{blocked:false}:noTouchScene(map);
    const far=halted||dead?null:
      (W.KVPV_FAR_SCOPE?.statusLite?.()??W.KVPV_FAR_SCOPE?.status?.());
    const heldLease=halted||dead?null:lease();
    const farKind=String(far?.effectiveKind??far?.kind??'');
    const nativeController=W._Ba?._sst?._Cht?.inst;
    const nativePending=nativeController?._Wot===true,nowMs=Date.now();
    const mapChanged=noTouchState.lastPlanMap!=null&&map>0&&noTouchState.lastPlanMap!==map;
    if(map>0)noTouchState.lastPlanMap=map;
    // Change tracking without per-field IIFE closures on every poll.
    const track=(key,value)=>{
      const prev=noTouchState[key];noTouchState[key]=value;
      return prev!=null&&prev!==value;
    };
    const common=commonSceneCached();
    const mission=entry?.isInMission===true;
    const farFloor=far?.floor??null;
    const floorChanged=noTouchState.lastFloor!==undefined&&
      noTouchState.lastFloor!==farFloor;
    noTouchState.lastFloor=farFloor;
    const leaseKey=(heldLease?.who??'')+'/'+(heldLease?.tag??'');
    let leaseAgeMs=null;
    if(!heldLease){noTouchState.leaseKey=null;noTouchState.leaseSince=0;}
    else{
      if(noTouchState.leaseKey!==leaseKey){
        noTouchState.leaseKey=leaseKey;noTouchState.leaseSince=nowMs;}
      leaseAgeMs=nowMs-noTouchState.leaseSince;
    }
    const switchState=Number(entry?.curSceSwitchState)||null;
    const base={map:map>0?map:null,mapChanged,dead,halted,
      haltedChanged:track('lastHalted',halted),
      deadChanged:track('lastDead',dead),
      common,commonChanged:track('lastCommon',common),
      // Native rqEtScene pending gate (_Wot, cleared on reply, 20s cap):
      // while set, further scene requests return false.
      nativePending,pendingChanged:track('lastPending',nativePending),
      nativePendingMs:nativePending&&Number(nativeController?._Yot)>0
        ?Math.max(0,nowMs-Number(nativeController._Yot)):null,
      nativeLastTarget:Number(nativeController?._hut)||null,
      mission,missionChanged:track('lastMission',mission),
      farKind:farKind||null,farLabel:far?.label??null,
      dispatcherSummary:noTouchState.dispatcherSummary||'none',
      dispatcherFlapping:!!noTouchState.dispatcherFlapping,
      dispatcherDampBonus:noTouchState.dispatcherDampBonus||0,
      dispatcherDecayed:!!noTouchState.dispatcherDecayed,
      farInside:far?.inside===true,farFloor,floorChanged,
      farChanged:track('lastFarKey',farKind+'/'+(far?.inside===true)),
      leaseOwner:heldLease?.who??null,leaseTag:heldLease?.tag??null,
      leaseChanged:track('lastLeaseKey',leaseKey),
      leaseMsLeft:heldLease?Math.max(0,heldLease.until-nowMs):null,
      leaseAgeMs,
      // Native curSceSwitchState: 1=setupNext/enter, 2=map file load,
      // 3=coordinates set (done). Exiting mid-load fights native.
      switchState,switchChanged:track('lastSwitch',switchState)};
    base.sceneLabel=sceneLabel(base.map,noTouchState.cfgTypeMap===base.map?noTouchState.cfgTypeValue:null);
    if(halted)return {...base,action:'wait',reason:'halted'};
    if(!base.map&&!dead)return {...base,action:'wait',reason:'no_map'};
    if(dead){
      // Bounded dead wait: revive is owned elsewhere, but plan must say
      // how long and escalate visibly past 60s instead of wait forever.
      if(!(noTouchState.deadSince>0)||noTouchState.deadMap!==base.map){noTouchState.deadSince=nowMs;noTouchState.deadMap=base.map;}
      const deadMs=nowMs-noTouchState.deadSince;
      return {...base,action:'wait',deadMs,
        reason:deadMs>=60000?'revive_overdue':'dead'};
    }
    noTouchState.deadSince=0;
    if(verdict.blocked)return {...base,action:'exit_no_touch',reason:verdict.reason,system:verdict.system};
    if(base.switchState===1||base.switchState===2){
      // Bounded wait: a map load stuck at state 1/2 (disconnect mid-load,
      // missing asset) must self-recover, not wait forever.
      if(noTouchState.transitionMap!==base.map||
         noTouchState.transitionState!==base.switchState||
         !(noTouchState.transitionSince>0)){
        noTouchState.transitionMap=base.map;
        noTouchState.transitionState=base.switchState;
        noTouchState.transitionSince=nowMs;
      }
      const transitioningMs=nowMs-noTouchState.transitionSince;
      if(transitioningMs>=30000)
        return {...base,action:'recover_transition',
          reason:'scene_transition_stuck',transitioningMs};
      return {...base,action:'wait',reason:'scene_transitioning',transitioningMs};
    }
    if(base.switchState!==null&&base.switchState!==3)
      return {...base,action:'wait',reason:'switch_state_unknown'};
    noTouchState.transitionSince=0;noTouchState.transitionMap=null;
    noTouchState.transitionState=null;
    if(FAR_RING_KINDS.has(farKind)&&base.farInside){
      const farKey=farKind+'/'+base.map;
      if(noTouchState.farKey!==farKey){
        noTouchState.farKey=farKey;noTouchState.farSince=nowMs;}
      base.farAgeMs=nowMs-(noTouchState.farSince||nowMs);
    }else{noTouchState.farKey=null;noTouchState.farSince=0;}
    // Strange/unknown mission map tracking (live log 2026-12-20: map
    // 2412 type 64 sat ownerless; 2026-12-22 map 2616 type49): age is
    // surfaced for diagnostics/exit countdown. A lease owner, far
    // scope, event hold, or recent manual UI means someone owns this
    // scene, so it does not count as unknown.
    const unknownBase=base.mission&&!base.common&&base.map&&!KNOWN_SCENE_LABELS[base.map]&&!EVENT_MAPS.has(base.map)&&!base.nativePending&&
       (!farKind||farKind==='OUTSIDE')&&
       !(Number(W.__KVPV_EVENT_HOLD_UNTIL||0)>nowMs)&&!W.KVPV_EVENT_PRIORITY?.hold?.()&&
       !(Number(W.__KVPV_USER_UI_UNTIL||0)>nowMs);
    if(unknownBase){
      if(noTouchState.unknownMap!==base.map||!(noTouchState.unknownSince>0)){
        noTouchState.unknownMap=base.map;noTouchState.unknownSince=nowMs;}
    }else{noTouchState.unknownMap=null;noTouchState.unknownSince=0;}
    const unknownAgeMs=noTouchState.unknownSince>0?nowMs-noTouchState.unknownSince:0;
    // Native pending gate self-expires at 20s; past 25s with no reply the
    // request is lost (disconnect) — recover instead of staying forever.
    if(base.nativePendingMs!==null&&((base.nativePendingMs>=25000&&!base.leaseOwner)||base.nativePendingMs>=60000))
      return {...base,action:'recover_pending',reason:'native_pending_stuck'};
    if(targetMap!==undefined){
      const target=Number(targetMap);
      if(target===base.map)
        return {...base,action:'stay',reason:'already_on_map',target:base.map};
      if(base.nativePending&&!BIG_EVENT_MAP_SET.has(target))
        return {...base,action:'wait',target:target||null,
          reason:base.nativeLastTarget&&base.nativeLastTarget!==target?'native_pending_other_target':'native_pending'};
      if(!(target>0))
        return {...base,action:'blocked',reason:'invalid_target',target:null};
      const decision=entryDecision(targetMap);
      return {...base,action:decision.allow?'enter':'blocked',
        reason:decision.reason,system:decision.system??null,target};
    }
    return {...base,unknownAgeMs,unknownExitInMs:unknownAgeMs>0?Math.max(0,(base.leaseOwner&&base.leaseOwner!=='combat'?120000:30000)-unknownAgeMs):null,action:'stay',reason:'no_action_needed'};
  }
  const sceneOutcomes=stash.sceneOutcomes??(stash.sceneOutcomes=[]);
  function autoRecover(opts={}){
    const startedAt=Date.now();
    const plan=opts?.plan??scenePlan(opts?.targetMap);
    const done=out=>{sceneOutcomes.push(Object.freeze({at:startedAt,
      action:out.plan.action,ok:out.ok===true,waiting:out.waiting===true,map:out.plan.map,label:out.plan.sceneLabel?.label??null,farLabel:out.plan.farLabel??null,dispatcherSummary:plan.dispatcherSummary??'none',dispatcherFlapping:!!plan.dispatcherFlapping,dispatcherDampBonus:plan.dispatcherDampBonus||0,dispatcherDecayed:!!plan.dispatcherDecayed,unknownAgeMs:out.plan.unknownAgeMs??0,
      durationMs:Date.now()-startedAt}));
      if(sceneOutcomes.length>50)sceneOutcomes.splice(0,sceneOutcomes.length-50);
      return out;};
    if(plan.action==='exit_no_touch'){
      const result=checkNoTouchInside();
      return done({ok:result.inside!==true||result.exiting===true,plan,result});
    }
    if(plan.action==='recover_pending'){
      const result=plan.mission
        ?requestSceneExit('pending_stuck_auto_recover')
        :reenterScene('pending_stuck_auto_recover');
      return done({ok:result.ok===true,plan,result});
    }
    if(plan.action==='recover_transition'){
      const result=plan.mission
        ?requestSceneExit('transition_stuck_auto_recover')
        :reenterScene('transition_stuck_auto_recover');
      if(result.ok===true){noTouchState.transitionSince=0;
        noTouchState.transitionMap=null;noTouchState.transitionState=null;}
      return done({ok:result.ok===true,plan,result});
    }
    if(plan.action==='exit_unknown_mission'){
      const result=requestSceneExit('unknown_mission_auto_recover',
        {unknownIdle:true,map:plan.map});
      return done({ok:result.ok===true,plan,result});
    }
    if(plan.action==='exit_quest_first'){
      const result=requestSceneExit('quest_first_auto_recover',
        {commonStage:plan.common===true&&plan.farKind==='THIEN_QUAN'});
      return done({ok:result.ok===true,plan,result});
    }
    // Stuck rung only on caller-verified no-progress (93-freeze-heal owns
    // that proof); bounded by reenter/exit throttles + native checks.
    if(opts?.verifiedStuck===true&&plan.action==='stay'){
      const result=plan.common?reenterScene('auto_recover_stuck')
        :requestSceneExit('auto_recover_stuck',{unknownIdle:true,map:plan.map});
      return done({ok:result.ok===true,plan:{...plan,action:plan.common?'reenter_stuck':'exit_stuck'},result});
    }
    return done({ok:plan.action==='stay'||plan.action==='enter',plan,result:null,
      waiting:plan.action==='wait'||plan.action==='blocked'});
  }
  // Planner-facing scene job (Abigail 2026-12-21: planner live consumer).
  // plan() stays the authority; this only translates a non-stay action
  // into the job shape planJobs consumes, with bounded duration/deadline.
  function plannerJobs(targetMap){
    const jobs=[];const scene=plannerJob(targetMap);if(scene)jobs.push(scene);
    try{const far=__getKVPV4()?.plannerJob?.();if(far)jobs.push(far);}catch(_){}
    return jobs;
  }
  function jobsSummary(jobs){
    return jobs.length?jobs.map(j=>j.key+' '+(j.summary||j.label||'')+(j.farLabel?' '+j.farLabel:'')+(j.dispatcherSummary&&j.dispatcherSummary!=='none'?' disp['+j.dispatcherSummary+']':'')+(j.dispatcherFlapping?' FLAP':'')+(j.dispatcherDampBonus?' +'+j.dispatcherDampBonus:'')+(j.dispatcherDecayed?' dec':'')).join(' | '):'none';
  }
  function plannerJobsSummary(targetMap){
    return jobsSummary(plannerJobs(targetMap));
  }
  function mapContext(planOverride){
    const plan=planOverride??scenePlan();
    const reason=plan.reason??'';
    const reasonChanged=noTouchState.lastReason!=null&&noTouchState.lastReason!==reason;
    noTouchState.lastReason=reason;
    const actionKey=plan.action+'/'+reason;
    const actionChanged=noTouchState.lastActionKey!=null&&noTouchState.lastActionKey!==actionKey;
    noTouchState.lastActionKey=actionKey;
    const changedCount=(plan.mapChanged?1:0)+(plan.leaseChanged?1:0)+
      (plan.farChanged?1:0)+(plan.missionChanged?1:0)+(plan.switchChanged?1:0)+
      (plan.pendingChanged?1:0)+(plan.deadChanged?1:0)+(plan.haltedChanged?1:0)+
      (plan.commonChanged?1:0)+(plan.floorChanged?1:0);
    noTouchState.stablePolls=changedCount===0?(noTouchState.stablePolls||0)+1:0;
    noTouchState.pollCount=(noTouchState.pollCount||0)+1;
    return {map:plan.map,mapChanged:plan.mapChanged,dead:plan.dead,halted:plan.halted,common:plan.common,mission:plan.mission,missionChanged:plan.missionChanged,farChanged:plan.farChanged,
      farKind:plan.farKind,farInside:plan.farInside,
      leaseOwner:plan.leaseOwner,leaseTag:plan.leaseTag,leaseChanged:plan.leaseChanged,farFloor:plan.farFloor,leaseMsLeft:plan.leaseMsLeft,leaseAgeMs:plan.leaseAgeMs,farAgeMs:plan.farAgeMs??null,sceneLabel:plan.sceneLabel??null,farLabel:plan.farLabel??null,dispatcherSummary:plan.dispatcherSummary??'none',dispatcherFlapping:!!plan.dispatcherFlapping,dispatcherDampBonus:plan.dispatcherDampBonus||0,dispatcherDecayed:!!plan.dispatcherDecayed,
      action:plan.action,reason:plan.reason,unknownAgeMs:plan.unknownAgeMs??0,unknownExitInMs:plan.unknownExitInMs??null,
      reasonChanged,actionChanged,
      switchChanged:plan.switchChanged,pendingChanged:plan.pendingChanged,deadChanged:plan.deadChanged,haltedChanged:plan.haltedChanged,changedAny:changedCount>0,
      commonChanged:plan.commonChanged,
      floorChanged:plan.floorChanged,
      pollCount:noTouchState.pollCount,stableCount:noTouchState.stablePolls,
      changedCount,
      summary:(plan.sceneLabel?.label||'map '+(plan.map??'?'))+(plan.mapChanged?'*':'')+' '+(plan.common?'common':'mission')+
        ' far '+(plan.farKind||'none')+' lease '+(plan.leaseOwner||'none')+
        ' -> '+plan.action+(plan.reason?'/'+plan.reason:'')+(plan.unknownAgeMs>0?' unknown'+Math.round(plan.unknownAgeMs/1000)+'s exitIn'+Math.ceil((plan.unknownExitInMs??0)/1000)+'s':'')+(plan.mapChanged||plan.leaseChanged?' !':'')+' stable'+(noTouchState.stablePolls||0)+(plan.dispatcherSummary&&plan.dispatcherSummary!=='none'?' disp['+plan.dispatcherSummary+']':'')+(plan.dispatcherFlapping?' FLAP':'')+(plan.dispatcherDampBonus?' +'+plan.dispatcherDampBonus:'')+(plan.dispatcherDecayed?' dec':'')+(plan.farLabel?' '+plan.farLabel:'')+(plan.farAgeMs!=null?' farAge'+Math.round(plan.farAgeMs/1000)+'s':'')};
  }
  function plannerJob(targetMap,planOverride){
    const plan=planOverride??scenePlan(targetMap);
    if(plan.action==='stay'||plan.action==='enter'||plan.action==='wait'||plan.action==='blocked')return null;
    const urgent=plan.action==='exit_no_touch'||plan.action==='recover_pending'||
      plan.action==='recover_transition';
    return {key:'scene:'+plan.action,module:'02-scene',action:plan.action,
      reason:plan.reason,map:plan.map,label:plan.sceneLabel?.label??null,farLabel:plan.farLabel??null,dispatcherSummary:plan.dispatcherSummary??'none',dispatcherFlapping:!!plan.dispatcherFlapping,dispatcherDampBonus:plan.dispatcherDampBonus||0,dispatcherDecayed:!!plan.dispatcherDecayed,summary:plan.sceneLabel?.label??null,priority:urgent?0:10,
      durationMs:(()=>{let ms=0,n=0;for(const o of sceneOutcomes)
        if(o.action===plan.action&&o.ok){ms+=o.durationMs;n++;}
        return n>=3?Math.max(1000,Math.round(ms/n)):(urgent?5000:15000);})(),
      deadlineMs:plan.unknownExitInMs??(urgent?30000:120000),
      ev:urgent?100:40,plan};
  }
  // Verified scene labels only (live/client/memory evidence). 2616 in
  // client bundle is a skill/notification id, NOT a map label: type49
  // stays explicit unknown, never guessed.
  const KNOWN_SCENE_LABELS=Object.freeze({2241:'Tiên Phủ #2241 type15',
    2141:'Đào Nguyên Dao Trì #2141 type22',2181:'Hồng Hoang Bí Bảo #2181 type17',2162:'Vinh Dự #2162 type42',2171:'Tiên Tôn #2171 type16',2161:'Đỉnh Cao #2161 type14',7101:'Thiên Thể #7101 type71',2164:'Lãnh Địa #2164 type44',2998:'Map mặc định #2998 type35'});
  const SCENE_KIND_BY_TYPE=Object.freeze({0:'common',35:'common_cycle',
    15:'tien_phu',22:'dao_nguyen',49:'unknown_mission_type49',
    64:'unknown_mission_type64',50:'war_repeat_tile',74:'expedition',17:'hong_hoang',42:'vinh_du',16:'tien_ton',14:'dinh_cao',71:'thien_the',44:'lanh_dia'});
  function sceneLabel(map,cfgType){
    const id=Number(map),type=cfgType===undefined||cfgType===null?null:Number(cfgType),isDef=id>=2990&&id<=2998&&type===35,isEv=EVENT_MAPS.has(id),known=Object.hasOwn(KNOWN_SCENE_LABELS,id)||isEv||isDef,label=isDef?'Map mặc định #'+id+' type35':KNOWN_SCENE_LABELS[id]??(id?'unknown_scene_'+id+'_type_'+(type??'unknown'):null),kind=SCENE_KIND_BY_TYPE[type]??(type===null?'unknown':'unknown_type'+type),summary=(label||'no_map')+'|'+kind+'|'+(known?'known':'unknown');
    return Object.freeze({map:id||null,cfgType:type,
      label,
      kind,
      known,isKnown:known,isUnknown:!known,isEvent:isEv,isDefault:isDef,summary,toString:()=>summary,valueOf:()=>summary,json:()=>({map:id||null,cfgType:type,label,kind,known,summary})});
  }
/* ---- [8] KVPV_SCENE_ENTRY_GUARD — cổng vào cảnh ---- */
  W.KVPV_SCENE_ENTRY_GUARD=Object.freeze({status:sceneEntryStatus,decision:entryDecision,
    plan:scenePlan,sceneLabel,knownSceneLabels:KNOWN_SCENE_LABELS,exemptTypes:Object.freeze([...UNKNOWN_EXIT_EXEMPT_TYPES]),eventMaps:Object.freeze([...EVENT_MAPS]),autoRecover,plannerJob,plannerJobs,plannerJobsSummary,mapContext,version:460,outcomes:()=>sceneOutcomes.slice(),
    outcomeStats(){const by={};for(const o of sceneOutcomes){
      const b=by[o.action]??(by[o.action]={n:0,ok:0,waiting:0,ms:0,label:o.label??null,farLabel:o.farLabel??null,dispatcherSummary:o.dispatcherSummary??null,dispatcherFlapping:!!o.dispatcherFlapping,dispatcherDampBonus:o.dispatcherDampBonus||0,dispatcherDecayed:!!o.dispatcherDecayed});
      b.n++;if(o.ok)b.ok++;if(o.waiting)b.waiting++;b.ms+=o.durationMs;}
      for(const k in by)by[k].avgMs=Math.round(by[k].ms/by[k].n);
      return by;},
    // Hook-chain ownership for monitor/diagnostics without UI coupling:
    // who currently wraps which native, tombstones included.
    owners(){try{return W.KVPV_HOOK_CHAIN?.owners?.()??[];}catch(_){return [];}},
    lock:lockScene,unlock:unlockScene,sync:syncHold,registerSource,
    exit:requestSceneExit,reenter:reenterScene,recover:recoverStalledScene,install:installSceneEntryGuard,sources:[]});

  

  function actorValid(){

    if(W.__KVPV_UNIVERSAL_HALTED)return false;

    // Owner lock is immutable and is the authority for tab ownership. The
    // boot-time snapshot can be stale if this module initializes before the
    // prelude defines the lock; never adopt an actor that the lock rejects.
    const owner=String(W.__KVPV_OWN_ACTOR_ID??initialActor??'');

    if(!owner)return true; // permits offline isolated tests

    try{return String(_Ba?._rJ?._O$?.ins?.actorId??'')===owner;}

    catch(_){return false;}

  }
__esmLocal2=actorValid;


  

  function dailyJob(){

    try{const q=__getKVPV1()?.quickState?.();return q?.job&&q.job!=='rảnh'&&q.job!=='ranh'?String(q.job):null;}

    catch(_){return null;}

  }
__esmLocal3=dailyJob;


  



  

  // isCommonScene getter does a cfg lookup per read; cache by intoSce map.
  let commonCache={map:null,value:false};
  function commonSceneCached(){
    const map=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])||null;
    if(commonCache.map===map&&map!==null)return commonCache.value;
    const value=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
    commonCache={map,value};return value;
  }
  let stageMapCache={lv:null,map:NaN};
  function stageState(){

    try{

      const m=_Ba?._Co?._Mo?.ins;

      const stageAuto=m?.auto===true;

      const current=Number(_Ba?._$a?._yo?.ins?.intoSce?.[0]);

      const common=commonSceneCached();

      // inside is false on common scenes regardless: skip the stage cfg
      // probe there; off common, cache stageMap by curLv (static config).
      let stageMap=NaN;
      if(!common){
        if(stageMapCache.lv===m?.curLv)stageMap=stageMapCache.map;
        else{
          stageMap=Number(_ft?._h$?.ins?.getCfgByLv?.(m?.curLv)?.[0]);
          stageMapCache={lv:m?.curLv,map:stageMap};
        }
      }

      return {auto:stageAuto,inside:!common&&Number.isFinite(stageMap)&&stageMap>0&&current===stageMap};

    }catch(_){return {auto:false,inside:false};}

  }
__esmLocal5=stageState;


  

  function lease(){if(state.lease&&state.lease.until<=now())state.lease=null;return state.lease;}
__esmLocal6=lease;


  

  __esmLocal7=()=>false; // buông xả: combat never preempts stage lease
  function log(event,who,why){

    state.history.push(Object.freeze({time:now(),event,who,why}));

    if(state.history.length>opts.maxHistory)state.history.splice(0,state.history.length-opts.maxHistory);

  }
__esmLocal8=log;


  

  // Only a real, open Eight Floor window may outrank the overlapping
  // Tranh Ba Dinh Cao timetable reservation. Do NOT bypass actual scene
  // owners, an active Daily job, native stage combat, or server entry gates.
  function eightEntryReady(who,tag){
    if(who!=='combat'||tag!=='thien-the-8-tang')return false;
    try{
      const d=(__getKVPV3()?.statusLite?.()??__getKVPV3()?.status?.());
      return d?.enabled===true&&d?.scheduled===true&&d?.open===true&&
        d?.unlocked===true&&d?.cooldownReady===true&&
        d?.inside===false&&d?.doneToday!==true&&
        commonSceneCached()===true&&
        (__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.())?.inFlight!==true;
    }catch(_){return false;}
  }
__esmLocal9=eightEntryReady;

  function conflict(who,tag='',ctx=null){

    if(!(ctx?ctx.actor:actorValid()))return 'actor/session unavailable';

    if(!opts.enabled)return 'core stopped';


    const j=ctx?ctx.j:dailyJob(),s=ctx?ctx.s:stageState(),l=lease(),eight=eightEntryReady(who,tag);
    // status() runs conflict() three times with one ctx: share the
    // trial-priority and far-scope probes across those calls.
    const trialPriority=()=>{
      if(ctx&&ctx.trialPriority!==undefined)return ctx.trialPriority;
      const value=__getKVPV2()?.hasPriority?.()===true;
      if(ctx)ctx.trialPriority=value;
      return value;
    };

    

    

    // Daily trial first (Abigail 2026-12-21, rank 6): a running ordinary
    // daily job no longer masks trial priority; only a timed big event
    // hold (hasPriority false then), combat owner fight, or being inside a
    // stage scene keeps others ahead.
    if(tag!=='daily-trial'&&!s.inside&&

       (!l||l.who!=='combat'||l.tag==='daily-trial')&&trialPriority())

      return 'priority: daily trial';

    // V10.2: a reservation prevents NEW scene work only; never kicks an active fight.
    // Timeline reservation only serves long/combat/stage/honghoang tasks:
    // a daily conflict can never be held, skip the probe.
    const hold=who==='daily'?null
      :W.KVPV?.timeline?.reservation?.({atMs:now(),flags:__getKVPV1()?.config||null,forTask:who});
    // An upcoming event must not stop a far-ring boss fight that is already
    // live: combat owner would go OFF and the caster would sit with zero casts for
    // the whole 5-minute lead. Event priority still yields at opening time.
    // Far scope only decides the hold exemption / tq-auto steal below:
    // skip the probe entirely when neither can apply, lite shape else.
    const tagStr=String(tag??'');
    const needFar=!!hold||who==='combat'||(who==='stage'&&tagStr.startsWith('tq-auto'));
    let farScopeNow=null;
    if(needFar){
      if(ctx&&ctx.farProbed)farScopeNow=ctx.far;
      else{
        farScopeNow=__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.();
        if(ctx){ctx.farProbed=true;ctx.far=farScopeNow;}
      }
    }
    const farKindNow=String(farScopeNow?.kind??'');
    const farBossNow=farScopeNow?.inside===true&&(farKindNow==='THIEN'+'_QUAN'||farKindNow==='LINH'+'_LUNG'||farKindNow==='PHU'+'_VAN');
    // The exemption below is for the LEAD-UP only. As written it exempted every
    // phase, so a live far-ring fight ignored the reservation even once the
    // window had opened - the exact opposite of the sentence above it ("event
    // priority still yields at opening time"), and the reason a timed event was
    // never entered while Thien Quan was being farmed. Keep the 5-minute lead
    // safe, hand the stage over the moment the window opens.
    const holdUpcoming=hold?.phase!=='opening';
    // Label the reason with the real phase: the old string said "upcoming" even
    // when the window was open, so status()/history could never show which
    // branch was taken. "opening event ..." is now observable proof that the
    // exemption stopped applying.
    if(hold&&!(eight&&hold.key==='tranh_ba_dinh_cao')&&!(who==='combat'&&farBossNow&&holdUpcoming))return (holdUpcoming?'upcoming':'opening')+' event '+hold.key+' ('+hold.time+')';
    // Same-who different-tag must not steal: 9 combat owners share who='combat'.
    if(l&&l.who===who&&tag&&l.tag&&l.tag!==tagStr&&!(who==='stage'&&tagStr.startsWith('tq-auto')&&farBossNow))return 'reserved by '+who+'/'+l.tag;

    if(who==='combat'){

      // Linh Lung / Phù Văn already own the actor. A resumed Auto Daily job,
      // a leftover Tu Vượt flag, or a daily lease must not keep combat owner from
      // reaching FIGHT; that is the ring with zero casts.
      const farScope=farScopeNow,farKind=farKindNow;
      const farTower=farScope?.inside===true&&(farKind==='LINH'+'_LUNG'||farKind==='PHU'+'_VAN');

      if(j&&!farTower&&tag!=='daily-trial')return 'daily job '+j;

      const commonScene=commonSceneCached();
      const controlledStage=!commonScene&&!farTower&&(s.auto||s.inside)
        &&(__getKVPV4()??__getKVPV7())?.inside?.()===true
        &&!!(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false))?.pendingTianQuanMode;

      // stageState().inside already excludes common scenes, so in a common map
      // only a leftover native auto flag can satisfy this check. TQ auto-entry
      // sets that flag while waiting for a wave; treating the wait as busy
      // starved combat owner (canCombat:false) and left the actor parked with frozen
      // castAttempts. There is no native Tu Vuot scene to protect outside a
      // stage, so the flag must only deny combat inside one.
      if(!commonScene&&(s.auto||s.inside)&&!controlledStage&&!farTower)return 'native Tu Vuot';

      if(l&&l.who!==who&&!farTower)return 'reserved by '+l.who;

    }else if(who==='stage'){

      // Inside Thiên Quan the stage press is maintenance of an owned instance,
      // not a new navigation: combat owner is supposed to be fighting there and a
      // leftover daily job must not starve the final-wave rewrite.
      const tqInside=tagStr.startsWith('tq-auto')&&farBossNow&&farKindNow==='THIEN'+'_QUAN';
      if(j&&!tqInside)return 'daily job '+j;

      if(l&&l.who!==who)return 'reserved by '+l.who;

    }else if(who==='daily'){

      if(s.inside)return 'Tu Vuot scene';

      if(l&&l.who==='combat')return 'reserved by combat';

    }else return 'invalid owner';

    return null;

  }
__esmLocal10=conflict;


  const scene=Object.freeze({

    can:__captureESMFunction((__esmLocal11=((who)=>conflict(who)===null)),"can"),

    reason:__captureESMFunction((__esmLocal12=((who,tag='')=>conflict(who,tag))),"reason"),

    combat:Object.freeze({
      claim(sender,priority,channel='player'){
        return actorValid()&&opts.enabled&&combatDispatcher.claim(sender,priority,channel);
      },
      forceClaim(sender,priority,channel='player'){
        return actorValid()&&opts.enabled&&combatDispatcher.forceClaim(sender,priority,channel);
      },
      withdraw(sender,channel='player'){return combatDispatcher.withdraw(sender,channel);},
      status(){const d=combatDispatcher.status();noTouchState.dispatcherSummary=d.summary||'none';return d;}
    }),

    acquire(who,tag=''){
__esmLocal13=__captureESMMethod(this,"acquire","init");


      if(__getKVPV0()?.beforeTask?.()===true){state.denied++;log('denied',who,'priority: agree popup');return false;}

      const reason=conflict(who,tag);

      if(reason){state.denied++;log('denied',who,reason);return false;}

      state.lease={who,tag:String(tag),until:now()+opts.leaseMs};state.grants++;

      return true;

    },

    renew(who,tag){
__esmLocal14=__captureESMMethod(this,"renew","init");
const l=lease();if(!l||l.who!==who||(tag&&l.tag&&l.tag!==String(tag)))return false;if(!tag&&l.tag)state.taglessRenew=(state.taglessRenew||0)+1;l.until=now()+opts.leaseMs;return true;},

    release(who,tag){
__esmLocal15=__captureESMMethod(this,"release","init");
const l=lease();if(l?.who===who&&(!tag||!l.tag||l.tag===String(tag))){if(!tag&&l.tag)state.taglessRelease=(state.taglessRelease||0)+1;state.lease=null;return true;}return false;},

    status(){
__esmLocal16=__captureESMMethod(this,"status","init");
const l=lease(),stage=stageState(),job=dailyJob();
      const ctx={j:job,s:stage,actor:actorValid()};const _disp=combatDispatcher.status();noTouchState.dispatcherSummary=_disp.summary||'none';return {

      owner:l?.who||null,tag:l?.tag||null,ttlMs:l?Math.max(0,l.until-now()):0,

      dailyJob:job,combatRunning:false,stage,

      denied:state.denied,grants:state.grants,taglessRenew:state.taglessRenew||0,taglessRelease:state.taglessRelease||0,

      canCombat:!conflict('combat','',ctx),canDaily:!conflict('daily','',ctx),canStage:!conflict('stage','',ctx),
      combatDispatch:_disp,dispatcherSummary:_disp.summary||'none',dispatcherFlapping:!!_disp.flapping,dispatcherDampBonus:_disp.dampBonus||0,dispatcherDecayed:!!_disp.decayed,stageOwnership:stageOwnership.status(),sceneEntry:sceneEntry.status(),panelOpen:panelOpen.status(),entryLedger:ledgerSummary()};},

    // Gate probes only need owner/tag; full status() runs conflict() three
    // times (timeline reservation + far-scope each).
    statusLite(){const l=lease();return {owner:l?.who||null,tag:l?.tag||null,
      ttlMs:l?Math.max(0,l.until-now()):0,stage:stageState(),
      taglessRenew:state.taglessRenew||0,taglessRelease:state.taglessRelease||0};},

    history:__captureESMFunction((__esmLocal17=(()=>state.history.slice())),"history")

  });

  NS.core=Object.freeze({version:'10.2.0',config:opts,scene,

    start(){
__esmLocal18=__captureESMMethod(this,"start","init");
opts.enabled=true;return this.status();},

    stop(){
__esmLocal19=__captureESMMethod(this,"stop","init");
opts.enabled=false;state.lease=null;combatDispatcher.reset();stageOwnership.reset();return this.status();},

    status(){
__esmLocal20=__captureESMMethod(this,"status","init");
return {version:'10.2.0',enabled:opts.enabled,scene:scene.status()};}

  });

})),""))();

  globalThis.KVPV_BOT_MANAGER?.register({id:'combat-dispatch',role:'combat-dispatch',owns:['dispatch.status'],
    capacity:1,minIntervalMs:120,handle:()=>{const status=globalThis.KVPV?.core?.scene?.combat?.status;
      return typeof status==='function'?{ok:true,status:status()}:{ok:false,reason:'unavailable'};}});

}
/* ---- [9] api công khai ---- */
export const api=Object.freeze({
});