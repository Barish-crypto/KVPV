/* ===== KVPV SRC =====
 * Đấu hôn nhân. KVPV_MARRY_ARENA, model marryFight _Z9t, rpc _qGt.
 * Dùng lượt và lượt làm mới miễn phí getCanRef đang có. Đọc sức mạnh đội getTotalFightVal và lượt còn getRemainCount.
 * Không mua lượt và không tiêu KNB. allowKNB false trong status.
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_EVENT_PRIORITY as __getKVPV2,getKVPV_HITRUN1 as __getKVPV3,getKVPV_MARRY_ARENA as __getKVPV4,getKVPV_V1 as __getKVPV5} from '../api.mjs';
export function call_KVPV_MARRY_ARENA_sync(...args){const target=globalThis["KVPV_MARRY_ARENA"];const fn=globalThis["KVPV_MARRY_ARENA"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_MARRY_ARENA.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_ARENA_stop(...args){const target=globalThis["KVPV_MARRY_ARENA"];const fn=globalThis["KVPV_MARRY_ARENA"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_MARRY_ARENA.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_ARENA_status(...args){const target=globalThis["KVPV_MARRY_ARENA"];const fn=globalThis["KVPV_MARRY_ARENA"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_MARRY_ARENA.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_ARENA__handoff(...args){const target=globalThis["KVPV_MARRY_ARENA"];const fn=globalThis["KVPV_MARRY_ARENA"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_MARRY_ARENA._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_rpc_2};
export {__esmLocal3 as local_own_3};
export {__esmLocal4 as local_map_4};
export {__esmLocal5 as local_release_5};
export {__esmLocal6 as local_safe_6};
export {__esmLocal7 as local_tick_7};
export {__esmLocal8 as local_anonymous_30_101_8};
export {__esmLocal9 as local_anonymous_46_28_9};
export {__esmLocal10 as local_anonymous_47_34_10};
export {__esmLocal11 as local_anonymous_47_66_11};
export {__esmLocal12 as local_stop_12};
export {__esmLocal13 as local_status_13};
export {__esmLocal14 as local__handoff_14};
export function initialize(){

 

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,old=__getKVPV4(),c=old?._handoff?.();old?.stop?.('reload');const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;
const affiliateIds=()=>{const cfg=__getKVPV1()?.config??{};return [String(cfg.tinhThanMainId||actor||''),String(cfg.tinhThanCloneId||'')].filter(Boolean);};
const selectedAccount=()=>affiliateIds().includes(actor);

const S={timer:null,pending:same?c.pending:null,retryAfter:same?Number(c.retryAfter)||0:0,lastAction:same?c.lastAction:-Infinity,queriedAt:same?Number(c.queriedAt)||0:0,entries:same?c.entries:0,refreshes:same?c.refreshes:0,confirmed:same?c.confirmed:0,entryTimeouts:same?c.entryTimeouts|0:0,lease:same?c.lease:false,stageAuto:same?c.stageAuto:null,award:same?c.award:null,awardFails:same&&c.awardFails&&typeof c.awardFails==='object'?c.awardFails:{},outcomes:same&&c.outcomes?c.outcomes:(()=>{try{const o=JSON.parse(W.localStorage?.getItem('kvpv.arena.outcomes.v1.'+actor)||'null'); return o&&Number.isFinite(o.wins)?{wins:o.wins|0,losses:o.losses|0,scoreGain:o.scoreGain|0,lastTier:o.lastTier??null,lastWon:o.lastWon??null,byTier:o.byTier&&typeof o.byTier==='object'?o.byTier:{},battleMs:o.battleMs|0,battleCount:o.battleCount|0}
 :{wins:0,losses:0,scoreGain:0,lastTier:null,lastWon:null,byTier:{},battleMs:0,battleCount:0};}catch(_){return{wins:0,losses:0,scoreGain:0,lastTier:null,lastWon:null,byTier:{},battleMs:0,battleCount:0};}})(),reason:'waiting_idle',error:''};

const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Yo?.marryFight?._Z9t?.ins)),"model"),rpc=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Yo?.marryFight?._qGt?.ins)),"rpc");

const own=__captureESMFunction((__esmLocal3=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"own");

const map=__captureESMFunction((__esmLocal4=(()=>Number(W._C?._Mn?._Cn?.currentID))),"map");

const PENDING_ACK_TIMEOUT_MS=30000,PENDING_ACK_RETRY_MS=30000,QUERY_STALE_MS=60000,BATTLE_MAX_MS=600000,AWARD_MAX_FAILS=3,AWARD_DEFER_MS=600000;
// A swallowed/rejected award ACK used to re-claim on the very next tick:
// a 30s claim-wait loop forever, and the battle code below the award
// block never ran. Count failures per kind/seg; after AWARD_MAX_FAILS
// defer that award 10 minutes so free battle turns proceed first.
const awardKey=(kind,seg)=>kind+'/'+seg;
const awardDeferred=(kind,seg)=>Number(S.awardFails[awardKey(kind,seg)]?.retryAfter||0)>Date.now();

function release(){if(S.lease)W.KVPV?.core?.scene?.release?.('daily');S.lease=false;const stage=W._Ba?._Co?._Mo?.ins;if(S.stageAuto===true&&stage?.auto===false&&!__getKVPV2()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('65-marry-arena',stage,true);S.stageAuto=null;}
__esmLocal5=release;


function safe(){const q=__getKVPV1()?.quickState?.(),b=W._Ba;return b?._rJ?._O$?.ins?.isDead===false&&b?._$a?.SceneUtil?.isCommonScene===true&&b?._$a?._yo?.ins?.isInMission===false&&(q?.running!==true||['rảnh','ranh'].includes(q.job))&&!(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner&&!b?._cm?._q3t?.ins?.getHasTeams?.()&&!(__getKVPV3()?.statusLite?.()??__getKVPV3()?.status?.(false))?.running&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&__getKVPV0()?.beforeTask?.()!==true
 // Big timed events outrank arena; 62 hold is the reservation signal and
 // holds no scene lease, so entry must yield to it explicitly.
 &&!W.KVPV_EVENT_PRIORITY?.hold?.();}
__esmLocal6=safe;


function tick(){try{

if(!own()){S.reason='waiting_actor';return;}const m=model(),r=rpc();if(!m||!r){S.reason='waiting_native_model';return;}
if(Date.now()<S.retryAfter){S.reason='waiting_ack_cooldown';return;}

if(S.pending){const p=S.pending;
 // A native entry/refresh ACK can be swallowed by an unrelated scene change.
 // Never renew the daily lease forever: release it and back off once.
 // An entered battle is ACKed, not pending: the 30s ACK limit used to
 // release the scene lease and restore stage-auto mid-battle. Only a
 // battle stuck far beyond any real fight gives the lease back.
 const ackLimit=p.kind==='battle'&&(p.entered||map()===2391)?BATTLE_MAX_MS:PENDING_ACK_TIMEOUT_MS;
 if(Date.now()-Number(p.at||0)>ackLimit){release();S.pending=null;S.queriedAt=0;
  // Consecutive battle-entry refusals escalate (30s -> 5min cap) instead of
  // re-sending the same entry every ~60s forever; reset on confirmed battle.
  if(p.kind==='battle')S.entryTimeouts=(S.entryTimeouts|0)+1;
  const backoff=p.kind==='battle'?Math.min(300000,PENDING_ACK_RETRY_MS*2**Math.min(S.entryTimeouts-1,4)):PENDING_ACK_RETRY_MS;
  S.retryAfter=Date.now()+backoff;S.lastAction=Date.now();S.reason='ack_timeout_released';return;}

 if(p.kind==='refresh'){if(m.getCanRef?.()===false){ // free refresh consumed is the ACK; list may mutate in place
S.pending=null;S.confirmed++;S.reason='free_refresh_confirmed';}else{S.reason='waiting_refresh_ack_no_retry';return;}}
 else{if(map()===2391){p.entered=true;W.KVPV?.core?.scene?.renew?.('daily');S.reason='native_arena_battle';return;}

 const count=Number(m.getRemainCount?.()),list=m.getFightInfo?.(),won=Array.isArray(list)&&list.some(__captureESMFunction((__esmLocal8=(x=>Number(x?.[2])===p.tier&&Number(x?.[3])===1)),""));

 // In-place server updates keep the same list reference; count drop +
  // won row is the ACK signal, no new array required.
  // A consumed turn (count drop) back on common scene is the result ACK
  // win or lose, even if map 2391 was never observed during a fast fight.
  if(W._Ba?._$a?.SceneUtil?.isCommonScene===true&&(p.entered||count<p.count)){
  // Learn from the server result: tier row state 1 = won, score delta is
  // the real reward signal for future opponent choice.
  const gain=Math.max(0,(Number(m.getCurScore?.())||0)-Number(p.scoreBefore||0));
  S.outcomes.scoreGain+=gain;S.outcomes.lastTier=p.tier;S.outcomes.lastWon=won;
  S.outcomes.battleMs=(S.outcomes.battleMs|0)+Math.max(0,Date.now()-Number(p.at||Date.now()));S.outcomes.battleCount=(S.outcomes.battleCount|0)+1;
  if(won)S.outcomes.wins++;else if(count<p.count)S.outcomes.losses++;
  S.outcomes.byTier??={};const bt=S.outcomes.byTier[p.tier]??={wins:0,losses:0,gain:0};
  if(won)bt.wins++;else if(count<p.count)bt.losses++;bt.gain+=gain;
  try{W.localStorage?.setItem('kvpv.arena.outcomes.v1.'+actor,JSON.stringify(S.outcomes));}catch(_){}
  release();S.pending=null;S.confirmed++;S.entryTimeouts=0;S.reason='battle_return_confirmed';}else{W.KVPV?.core?.scene?.renew?.('daily');S.reason='waiting_battle_ack_no_retry';return;}}
}

if(!selectedAccount()){S.reason='account_not_selected_unmarried';return;}

// Award claims are plain RPCs: they do not need a common scene or an idle
// daily, so they run before safe(). Only death / user-UI pause them.
if(W._Ba?._rJ?._O$?.ins?.isDead!==false||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='yield_current_activity';return;}
if(Date.now()-S.lastAction<5000&&!S.award)return;

// Free awards the native UI claims by hand (client-verified): daily award
// GetMarryArenaDailyAward(seg) when hasDailyAwd(), segment award
// GetMarryArenaSegAward(seg) for each unclaimed seg <= curLev with score>0
// (getSegAwdState 0). One claim per tick, ACK = model state change
// (notify 6213), 30s timeout clears for a bounded retry. No KNB involved.
if(S.award){
 const done=S.award.kind==='daily'?m.hasDailyAwd?.()!==true:
  S.award.kind==='season'?m.hasLastTimeReward?.()!==true:
  Array.isArray(m.getSegAwdList?.())&&m.getSegAwdList().includes(S.award.seg);
 if(done){S.award=null;S.confirmed++;S.reason='arena_award_confirmed';}
 else if(Date.now()-S.award.at>PENDING_ACK_TIMEOUT_MS){const k=awardKey(S.award.kind,S.award.seg),f=S.awardFails[k]||{n:0,retryAfter:0};f.n++;if(f.n>=AWARD_MAX_FAILS)f.retryAfter=Date.now()+AWARD_DEFER_MS;S.awardFails[k]=f;S.award=null;S.reason=f.retryAfter>Date.now()?'arena_award_deferred_battle_first':'arena_award_ack_timeout_retry';}
 else{S.reason='waiting_arena_award_ack';return;}
}
if(!S.award&&typeof r.GetMarryArenaDailyAward==='function'&&m.hasDailyAwd?.()===true){
 const seg=Number(m.getDailyState?.()?.seg);
 if(Number.isInteger(seg)&&seg>0&&!awardDeferred('daily',seg)){S.award={kind:'daily',seg,at:Date.now()};S.lastAction=Date.now();
  r.GetMarryArenaDailyAward(seg);S.reason='arena_daily_award_requested';return;}
}
// Season rank award: native UI claims GetMarryArenaSeasonRankAward() only
// while hasLastTimeReward() (red dot 432); same ACK/timeout handling.
if(!S.award&&typeof r.GetMarryArenaSeasonRankAward==='function'&&m.hasLastTimeReward?.()===true&&!awardDeferred('season',0)){
 S.award={kind:'season',seg:0,at:Date.now()};S.lastAction=Date.now();
 r.GetMarryArenaSeasonRankAward();S.reason='arena_season_award_requested';return;
}
if(!S.award&&typeof r.GetMarryArenaSegAward==='function'&&Number(m.getCurScore?.())>0){
 const lev=Number(m.getCurLev?.()),claimed=m.getSegAwdList?.();
 if(Number.isInteger(lev)&&Array.isArray(claimed)){
  for(let seg=1;seg<=lev;seg++)if(!claimed.includes(seg)&&!awardDeferred('seg',seg)){
   S.award={kind:'seg',seg,at:Date.now()};S.lastAction=Date.now();
   r.GetMarryArenaSegAward(seg);S.reason='arena_seg_award_requested';return;}
 }
}

if(!safe()){S.reason='yield_current_activity';return;}
const count=Number(m.getRemainCount?.()),wife=m.getWifeInfo?.(),knownList=m.getFightInfo?.();
// The readonly query used to fire once per reload: a swallowed reply left
// count/wife/list empty and the arena idle until F5. Re-ask (readonly,
// 60s apart) only while that state is actually missing.
if(Date.now()-S.queriedAt>QUERY_STALE_MS&&(!Number.isInteger(count)||!Array.isArray(wife)||wife.length<2||!Array.isArray(knownList)||!knownList.length||typeof m.hasDailyAwd?.()!=='boolean'||typeof m.hasLastTimeReward?.()!=='boolean'||!(Number(m.getTotalFightVal?.())>0))){S.queriedAt=Date.now();S.lastAction=Date.now();r.GetMarryArenaInfo?.();r.GetMarryArenaRankInfo?.();r.GetMarryArenaChallengeList?.();S.reason='refreshing_readonly_state';return;}
if(!Number.isInteger(count)||count<1){S.reason='no_available_challenge_turns';return;}if(!Array.isArray(wife)||wife.length<2){S.reason='waiting_couple_data';return;}

const list=m.getFightInfo?.();if(!Array.isArray(list)||!list.length){S.reason='waiting_opponent_list';return;}
const teamPower=Number(m.getTotalFightVal?.());if(!Number.isFinite(teamPower)||teamPower<=0){S.reason='waiting_team_power';return;}
const available=list.filter(__captureESMFunction((__esmLocal9=(x=>Array.isArray(x)&&Number(x[3])===0&&Number.isInteger(x[2])&&x[2]>=1&&x[2]<=4&&Number.isFinite(Number(x[1])))),""));
const candidates=available.filter(__captureESMFunction((__esmLocal10=(x=>teamPower>Number(x[1]))),"")).sort(__captureESMFunction((__esmLocal11=((a,b)=>Number(a[1])-Number(b[1]))),""));
// Opponent choice learns from server outcomes: proven wins (>=3, no loss
// yet) step up to the strongest beatable opponent for a higher tier;
// any loss drops back to the weakest beatable. Never fight stronger.
const proven=S.outcomes.wins>=3&&S.outcomes.losses*3<=S.outcomes.wins;
if(proven)candidates.reverse();
// Per-tier evidence: a tier lost more than won is skipped while a weaker
// alternative exists; never gamble a free turn on a proven-bad tier.
while(candidates.length>1){
 const bt=S.outcomes.byTier?.[candidates[0][2]];
 if(bt&&bt.losses>bt.wins)candidates.shift();else break;
}

if(candidates.length){const tier=candidates[0][2],entry=W._Ba?._sst?._Cht?.inst;if(typeof entry?.rqEtScene!=='function'||W.KVPV?.core?.scene?.acquire?.('daily','marry-arena')!==true){S.reason='waiting_scene_permission';return;}

 S.lease=true;const stage=W._Ba?._Co?._Mo?.ins;S.stageAuto=stage?.auto===true;if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'65-marry-arena',false,{priority:80,ttlMs:180000});

 S.pending={kind:'battle',tier,count,list,entered:false,scoreBefore:Number(m.getCurScore?.())||0,at:Date.now()};S.lastAction=Date.now();S.entries++;entry.rqEtScene(2391,tier,[1]);S.reason='single_free_turn_battle_requested';return;

}

if(m.getCanRef?.()!==true){S.reason=available.length?'no_opponent_weaker_than_team':'waiting_free_refresh_no_purchase';return;}

if(typeof r.FlushMarryArenaChallengeList!=='function')return;

S.pending={kind:'refresh',list,at:Date.now()};S.lastAction=Date.now();S.refreshes++;r.FlushMarryArenaChallengeList();S.reason='free_refresh_requested';

}catch(e){S.error=String(e.message||e);S.reason='error_no_retry';}}
__esmLocal7=tick;


function stop(reason){if(S.timer!==null)(__getKVPV5()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;if(reason!=='reload')release();}
__esmLocal12=stop;


function beatableCount(){const l=model()?.getFightInfo?.(),tp=Number(model()?.getTotalFightVal?.());
 if(!Array.isArray(l)||!(tp>0))return 0;
 return l.filter(x=>Array.isArray(x)&&Number(x[3])===0&&Number(x[1])<tp).length;}
function segAwardsClaimable(){const lev=Number(model()?.getCurLev?.()),claimed=model()?.getSegAwdList?.();
 return Number.isInteger(lev)&&Array.isArray(claimed)?Math.max(0,lev-claimed.filter(x=>x>=1&&x<=lev).length):0;}
function countdownSec(ts){const t=Number(ts),svr=Number(W._Sa?.svrTime);
 return Number.isFinite(t)&&Number.isFinite(svr)?Math.max(0,Math.ceil((t-svr)/1000)):null;}
W.KVPV_MARRY_ARENA=Object.freeze({sync:tick,stop,statusLite:()=>({enabled:true,reason:S.reason,running:!!S.pending,entries:S.entries,confirmed:S.confirmed,plannerReady:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,remainTurns:model()?.getRemainCount?.()??null,freeRefreshInSec:countdownSec(model()?.getRefFightCtDown?.()),segAwardsClaimable:segAwardsClaimable(),dailyAward:model()?.hasDailyAwd?.()===true,seasonAward:model()?.hasLastTimeReward?.()===true,wins:S.outcomes.wins,losses:S.outcomes.losses,entryTimeouts:S.entryTimeouts||0,curLev:Number(model()?.getCurLev?.())||null,curScore:Number(model()?.getCurScore?.())||0,teamPower:Number(model()?.getTotalFightVal?.())||0,beatableCount:beatableCount(),turnRestoreInSec:countdownSec(model()?.getFightFlushTime?.()),rankName:model()?.getCurRankName?.(Number(model()?.getCurLev?.()))||null,segName:model()?.getCurSegName?.()||null,winRatePct:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*1000)/10:null,plannerScore:S.outcomes.wins>=3&&(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*100):0,plannerTier:S.outcomes.wins>=3&&(S.outcomes.wins+S.outcomes.losses)&&S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)>=0.75?'high':S.outcomes.wins>=3?'mid':'low',decision:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'go':S.outcomes.wins>=3?'hold':'skip',confidence:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'high':S.outcomes.wins>=3?'mid':'low',urgency:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'mid':'low',expectedValue:S.outcomes.wins>=3&&(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*100):0,evTier:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'high':S.outcomes.wins>=3?'mid':'low',plannerRank:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?1:S.outcomes.wins>=3?2:3,go:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,hold:S.outcomes.wins>=3&&S.outcomes.wins<S.outcomes.losses,skip:S.outcomes.wins<3,active:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,idle:!(S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses),sampleEnough:S.outcomes.wins>=3,sampleNeeded:Math.max(0,3-S.outcomes.wins),samplePct:Math.min(100,Math.round(S.outcomes.wins/3*100)),plannerTrust:S.outcomes.wins>=3?'trusted':'learning',trustScore:Math.min(100,Math.round(S.outcomes.wins/3*100)),readinessScore:Math.round((Math.min(100,S.outcomes.wins/3*100)+((S.outcomes.wins+S.outcomes.losses)?S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*100:0))/2),plannerAction:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'run':S.outcomes.wins>=3?'learn_losses':'collect_wins',nextStep:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'fight_weaker':S.outcomes.wins>=3?'skip_bad_tiers':'fight_weakest',blocker:S.outcomes.wins<3?'wins_too_few':S.outcomes.wins<S.outcomes.losses?'losses_exceed_wins':null,plannerPriority:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?10:35,lastError:S.error,freeRefreshes:S.refreshes,retryInMs:Math.max(0,S.retryAfter-Date.now()),segAward:model()?.hasSatgeAwd?.()===true,upNeedScore:Number(model()?.getUpNeedScore?.())||null,curProScore:Number(model()?.getCurProScore?.())||0,dailySeg:Number(model()?.getDailyState?.()?.seg)||0,dailyState:Number(model()?.getDailyState?.()?.state)||0,myRankLevel:Number(model()?.getMyRankLevel?.())||0,myRankSmallLev:Number(model()?.getMyRankSmalLev?.())||0,teamRank:Number(model()?.getTeamRank?.())||0,teamRankScore:Number(model()?.getTeamRankScore?.())||0,lastTimeRank:Number(model()?.getLasTimetRank?.())||0,myScoreDetail:Number(model()?.getScoreDetail?.()?.[0])||0,wifeScoreDetail:Number(model()?.getScoreDetail?.()?.[1])||0,lastWinRankScore:Array.isArray(model()?.winAwdScore)?Number(model().winAwdScore[0])||0:null,lastWinSegScore:Array.isArray(model()?.winAwdScore)?Number(model().winAwdScore[1])||0:null,remaining:model()?.getRemainCount?.()??null,freeRefresh:model()?.getCanRef?.()===true,pending:S.pending?{kind:S.pending.kind,tier:S.pending.tier,at:S.pending.at}:null,award:S.award?{kind:S.award.kind,seg:S.award.seg,at:S.award.at}:null,winsToPromotion:(()=>{const need=Number(model()?.getUpNeedScore?.()),pro=Number(model()?.getCurProScore?.());const avg=S.outcomes.wins>0?S.outcomes.scoreGain/S.outcomes.wins:0;return Number.isFinite(need)&&need>pro&&avg>0?Math.ceil((need-pro)/avg):null;})(),powerMarginPct:(()=>{const l=model()?.getFightInfo?.(),tp=Number(model()?.getTotalFightVal?.());if(!Array.isArray(l)||!(tp>0))return null;const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0&&Number(x[1])<tp).map(x=>Number(x[1]));return ps.length?Math.round((tp/Math.max(...ps)-1)*1000)/10:null;})(),weakestOpponentPower:(()=>{const l=model()?.getFightInfo?.();if(!Array.isArray(l))return null;const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0).map(x=>Number(x[1])).filter(Number.isFinite);return ps.length?Math.min(...ps):null;})(),strongestWeakerPower:(()=>{const l=model()?.getFightInfo?.(),tp=Number(model()?.getTotalFightVal?.());if(!Array.isArray(l)||!(tp>0))return null;const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0&&Number(x[1])<tp).map(x=>Number(x[1]));return ps.length?Math.max(...ps):null;})(),avgBattleMs:S.outcomes.battleCount?Math.round(S.outcomes.battleMs/S.outcomes.battleCount):null,avgBattleSec:S.outcomes.battleCount?Math.round(S.outcomes.battleMs/S.outcomes.battleCount/100)/10:null,gainPerBattle:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.scoreGain/(S.outcomes.wins+S.outcomes.losses)*10)/10:null,winsNeededForProven:Math.max(0,3-S.outcomes.wins),proven:S.outcomes.wins>=3&&S.outcomes.losses*3<=S.outcomes.wins,lossRatePct:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.losses/(S.outcomes.wins+S.outcomes.losses)*1000)/10:null,battles:S.outcomes.wins+S.outcomes.losses,gainPerMinute:S.outcomes.battleMs?Math.round(S.outcomes.scoreGain/(S.outcomes.battleMs/60000)*10)/10:null,avgGainPerWin:S.outcomes.wins?Math.round(S.outcomes.scoreGain/S.outcomes.wins*10)/10:null,scoreGain:S.outcomes.scoreGain,lastTier:S.outcomes.lastTier,lastWon:S.outcomes.lastWon,battleMs:S.outcomes.battleMs,battleCount:S.outcomes.battleCount,byTier:S.outcomes.byTier,allowKNB:false,selectedAccount:selectedAccount()}),status:__captureESMFunction((__esmLocal13=(()=>({enabled:true,reason:S.reason,lastError:S.error,entries:S.entries,freeRefreshes:S.refreshes,confirmed:S.confirmed,beatableCount:beatableCount(),
remaining:model()?.getRemainCount?.()??null,freeRefresh:model()?.getCanRef?.()===true,
freeRefreshInSec:countdownSec(model()?.getRefFightCtDown?.()),
turnRestoreInSec:countdownSec(model()?.getFightFlushTime?.()),pending:S.pending?{kind:S.pending.kind,tier:S.pending.tier,at:S.pending.at}:null,award:S.award?{kind:S.award.kind,seg:S.award.seg,at:S.award.at}:null,awardFails:{...S.awardFails},retryInMs:Math.max(0,S.retryAfter-Date.now()),
dailyAward:model()?.hasDailyAwd?.()===true,seasonAward:model()?.hasLastTimeReward?.()===true,
segAward:model()?.hasSatgeAwd?.()===true,
segAwardsClaimable:segAwardsClaimable(),
curLev:Number(model()?.getCurLev?.())||null,
rankName:model()?.getCurRankName?.(Number(model()?.getCurLev?.()))||null,
upNeedScore:Number(model()?.getUpNeedScore?.())||null,
curProScore:Number(model()?.getCurProScore?.())||0,
teamPower:Number(model()?.getTotalFightVal?.())||0,
powerMarginPct:(()=>{const l=model()?.getFightInfo?.(),tp=Number(model()?.getTotalFightVal?.());
 if(!Array.isArray(l)||!(tp>0))return null;
 const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0&&Number(x[1])<tp).map(x=>Number(x[1]));
 return ps.length?Math.round((tp/Math.max(...ps)-1)*1000)/10:null;})(),
weakestOpponentPower:(()=>{const l=model()?.getFightInfo?.();
 if(!Array.isArray(l))return null;
 const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0).map(x=>Number(x[1])).filter(Number.isFinite);
 return ps.length?Math.min(...ps):null;})(),
strongestWeakerPower:(()=>{const l=model()?.getFightInfo?.(),tp=Number(model()?.getTotalFightVal?.());
 if(!Array.isArray(l)||!(tp>0))return null;
 const ps=l.filter(x=>Array.isArray(x)&&Number(x[3])===0&&Number(x[1])<tp).map(x=>Number(x[1]));
 return ps.length?Math.max(...ps):null;})(),
myScoreDetail:Number(model()?.getScoreDetail?.()?.[0])||0,
wifeScoreDetail:Number(model()?.getScoreDetail?.()?.[1])||0,
dailySeg:Number(model()?.getDailyState?.()?.seg)||0,
dailyState:Number(model()?.getDailyState?.()?.state)||0,
segName:String(model()?.getCurSegName?.()||''),
myRankLevel:Number(model()?.getMyRankLevel?.())||0,
myRankSmallLev:Number(model()?.getMyRankSmalLev?.())||0,
teamRank:Number(model()?.getTeamRank?.())||0,
teamRankScore:Number(model()?.getTeamRankScore?.())||0,
lastTimeRank:Number(model()?.getLasTimetRank?.())||0,
lastWinRankScore:Array.isArray(model()?.winAwdScore)?Number(model().winAwdScore[0])||0:null,
lastWinSegScore:Array.isArray(model()?.winAwdScore)?Number(model().winAwdScore[1])||0:null,
winsToPromotion:(()=>{const need=Number(model()?.getUpNeedScore?.()),pro=Number(model()?.getCurProScore?.());
 const avg=S.outcomes.wins>0?S.outcomes.scoreGain/S.outcomes.wins:0;
 return Number.isFinite(need)&&need>pro&&avg>0?Math.ceil((need-pro)/avg):null;})(),
curScore:Number(model()?.getCurScore?.())||0,outcomes:{...S.outcomes,avgBattleMs:S.outcomes.battleCount?Math.round(S.outcomes.battleMs/S.outcomes.battleCount):null,
sampleEnough:S.outcomes.wins>=3,
sampleNeeded:Math.max(0,3-S.outcomes.wins),
samplePct:Math.min(100,Math.round(S.outcomes.wins/3*100)),
plannerTrust:S.outcomes.wins>=3?'trusted':'learning',
trustScore:Math.min(100,Math.round(S.outcomes.wins/3*100)),
confidence:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'high':S.outcomes.wins>=3?'mid':'low',
readinessScore:Math.round((Math.min(100,S.outcomes.wins/3*100)+((S.outcomes.wins+S.outcomes.losses)?S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*100:0))/2),
plannerAction:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'run':S.outcomes.wins>=3?'learn_losses':'collect_wins',
nextStep:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'fight_weaker':S.outcomes.wins>=3?'skip_bad_tiers':'fight_weakest',
blocker:S.outcomes.wins<3?'wins_too_few':S.outcomes.wins<S.outcomes.losses?'losses_exceed_wins':null,
plannerPriority:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?10:35,
urgency:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'mid':'low',
expectedValue:S.outcomes.wins>=3?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses||1)*100):0,
evTier:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'high':S.outcomes.wins>=3?'mid':'low',
plannerRank:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?1:S.outcomes.wins>=3?2:3,
decision:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses?'go':S.outcomes.wins>=3?'hold':'skip',
go:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,
hold:S.outcomes.wins>=3&&S.outcomes.wins<S.outcomes.losses,
skip:S.outcomes.wins<3,
active:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,
idle:!(S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses),
plannerTier:S.outcomes.wins>=3&&S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)>=0.75?'high':S.outcomes.wins>=3?'mid':'low',
plannerScore:S.outcomes.wins>=3?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*100):0,
plannerReady:S.outcomes.wins>=3&&S.outcomes.wins>=S.outcomes.losses,
avgBattleSec:S.outcomes.battleCount?Math.round(S.outcomes.battleMs/S.outcomes.battleCount/100)/10:null,
gainPerBattle:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.scoreGain/(S.outcomes.wins+S.outcomes.losses)*10)/10:null,
winsNeededForProven:Math.max(0,3-S.outcomes.wins),
proven:S.outcomes.wins>=3&&S.outcomes.losses*3<=S.outcomes.wins,
lossRatePct:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.losses/(S.outcomes.wins+S.outcomes.losses)*1000)/10:null,
battles:S.outcomes.wins+S.outcomes.losses,
gainPerMinute:S.outcomes.battleMs?Math.round(S.outcomes.scoreGain/(S.outcomes.battleMs/60000)*10)/10:null,
avgGainPerWin:S.outcomes.wins?Math.round(S.outcomes.scoreGain/S.outcomes.wins*10)/10:null,
winRatePct:(S.outcomes.wins+S.outcomes.losses)?Math.round(S.outcomes.wins/(S.outcomes.wins+S.outcomes.losses)*1000)/10:null},allowKNB:false,selectedAccount:selectedAccount()}))),"status"),_handoff:__captureESMFunction((__esmLocal14=(()=>({actor,pending:S.pending,retryAfter:S.retryAfter,lastAction:S.lastAction,queriedAt:S.queriedAt,entries:S.entries,refreshes:S.refreshes,confirmed:S.confirmed,entryTimeouts:S.entryTimeouts,lease:S.lease,stageAuto:S.stageAuto,award:S.award,awardFails:S.awardFails,outcomes:S.outcomes}))),"_handoff")});
S.timer=(__getKVPV5()?.timers?.setInterval??W.setInterval)(tick,1000);tick();

})),""))();


}
export {getKVPV_MARRY_ARENA} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MARRY_ARENA(){return globalThis.KVPV_MARRY_ARENA;},
});