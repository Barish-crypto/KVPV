/* ===== KVPV SRC =====
 * Thưởng Tiên Duyên cho account đã kết hôn. KVPV_MARRY_REWARDS.
 * Model và rpc marryFight. Nhận thưởng hạng và thưởng ngày khi gốc báo sẵn.
 * Không mua thẻ và không mua độ thân mật. Ngày tính theo UTC+7.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_MARRY_REWARDS as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_MARRY_REWARDS_sync(...args){const target=globalThis["KVPV_MARRY_REWARDS"];const fn=globalThis["KVPV_MARRY_REWARDS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_MARRY_REWARDS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_REWARDS_stop(...args){const target=globalThis["KVPV_MARRY_REWARDS"];const fn=globalThis["KVPV_MARRY_REWARDS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_MARRY_REWARDS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_REWARDS_status(...args){const target=globalThis["KVPV_MARRY_REWARDS"];const fn=globalThis["KVPV_MARRY_REWARDS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_MARRY_REWARDS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MARRY_REWARDS__handoff(...args){const target=globalThis["KVPV_MARRY_REWARDS"];const fn=globalThis["KVPV_MARRY_REWARDS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_MARRY_REWARDS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_m_1};
export {__esmLocal2 as local_r_2};
export {__esmLocal3 as local_day_3};
export {__esmLocal4 as local_tick_4};
export {__esmLocal5 as local_stop_5};
export {__esmLocal6 as local_status_6};
export {__esmLocal7 as local__handoff_7};
export function initialize(){

/* Married accounts only: native ready rank/daily awards, no purchases. */

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,old=__getKVPV1(),c=old?._handoff?.();old?.stop?.();const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;
const affiliateIds=()=>{const cfg=__getKVPV0()?.config??{};return [String(cfg.tinhThanMainId||actor||''),String(cfg.tinhThanCloneId||'')].filter(Boolean);};
const selectedAccount=()=>affiliateIds().includes(actor);

const S={timer:null,pending:same?c.pending:null,sent:new Set(same?c.sent:[]),attempts:new Map(same?c.attempts:[]),requests:same?c.requests:0,confirmed:same?c.confirmed:0,deferKey:same?c.deferKey||'':'',exhaustedAt:new Map(same?c.exhaustedAt:[]),last:-Infinity,seasonAt:same?Number(c.seasonAt)||0:0,seasonTries:same?Number(c.seasonTries)||0:0,reason:'waiting',error:''};

// One lost reward ACK used to block every remaining arena reward row, because the
// pending check returns before the row loop. Dropping the pending unblocks the
// other rows; the timed-out row itself retries bounded (native state still 0 =
// unclaimed) instead of losing the reward for the whole day.
const PENDING_ACK_TIMEOUT_MS=30000,MAX_SENDS_PER_KEY=3;

const m=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Yo?.marryFight?._Z9t?.ins)),"m"),r=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Yo?.marryFight?._qGt?.ins)),"r");

const day=__captureESMFunction((__esmLocal3=(()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10))),"day");

function tick(){try{

if(!selectedAccount()||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED){S.reason='account_not_selected';return;}

const model=m(),rpc=r();if(!model||!rpc)return;

if(S.pending){const p=S.pending,d=model.getDailyState?.(),ok=p.kind==='rank'?model.getSegAwdState?.(p.id)===2:(d?.seg===p.id&&d?.state===2)||Number(d?.seg)>p.id;if(ok){S.pending=null;S.confirmed++;}else if(Date.now()-Number(p.at||0)>PENDING_ACK_TIMEOUT_MS){S.pending=null;if(p.key&&Number(S.attempts.get(p.key)||0)<MAX_SENDS_PER_KEY){S.sent.delete(p.key);S.deferKey=p.key;}else if(p.key)S.exhaustedAt.set(p.key,Date.now());S.reason='reward_ack_timeout_retry';return;}else{S.reason='waiting_reward_ack_no_retry';return;}}

for(const k of S.sent)if(!k.startsWith(day()+'/')){S.sent.delete(k);S.attempts.delete(k);S.exhaustedAt.delete(k);}
for(const k of S.exhaustedAt.keys())if(!k.startsWith(day()+'/'))S.exhaustedAt.delete(k);
if(S.deferKey&&!S.deferKey.startsWith(day()+'/'))S.deferKey='';
// Exhausted is a 30m defer, not a lost day.
for(const [k,at] of S.exhaustedAt)if(Date.now()-Number(at||0)>30*60*1000){S.exhaustedAt.delete(k);S.sent.delete(k);S.attempts.delete(k);}
const __q=__getKVPV0()?.quickState?.();if(!(__q?.running===true||__q?.owner==='red-dot')||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='yield_user_or_disabled_daily';return;}if(Date.now()-S.last<2000)return;

// Season rank reward (client: hasLastTimeReward gate, red 432,
// GetMarryArenaSeasonRankAward TXXt). Bounded retry 60s x3.
if(model.hasLastTimeReward?.()===true&&typeof rpc.GetMarryArenaSeasonRankAward==='function'){
 if(S.seasonTries>=3&&Date.now()-S.seasonAt>30*60*1000)S.seasonTries=0; // exhausted = 30m defer
 if(S.seasonTries<3&&Date.now()-S.seasonAt>=60000){S.seasonAt=Date.now();S.seasonTries++;S.requests++;rpc.GetMarryArenaSeasonRankAward();S.reason='claim_season_reward';return;}
}else{S.seasonAt=0;S.seasonTries=0;}
const wife=model.getWifeInfo?.();if(!Array.isArray(wife)||wife.length<2){S.reason='waiting_couple_data';return;}

const rows=model.getSegAwdInfos?.()??W._ft?._KXh?.ins?.geArenatCfg?.()??[];

// A timed-out row defers behind other ready rows instead of blocking them
// for its whole 3x30s retry budget; it retries once nothing else is ready.
const readyRows=[];
for(const row of rows){const id=Number(row?.[0]),key=day()+'/rank/'+id;if(Number.isSafeInteger(id)&&id>0&&model.getSegAwdState?.(id)===0&&!S.sent.has(key)&&typeof rpc.GetMarryArenaSegAward==='function')readyRows.push({id,key});}
readyRows.sort((a,b)=>(a.key===S.deferKey)-(b.key===S.deferKey));
const d=model.getDailyState?.(),dailyId=Number(d?.seg),dailyKey=day()+'/daily/'+dailyId;
const dailyReady=Number.isSafeInteger(dailyId)&&dailyId>0&&d?.state===0&&model.hasDailyAwd?.()===true&&!S.sent.has(dailyKey)&&typeof rpc.GetMarryArenaDailyAward==='function';
// Daily defers behind nothing but a non-deferred rank row: a deferred rank
// row must not block daily for its whole retry budget either.
if(dailyReady&&dailyKey!==S.deferKey&&(!readyRows.length||readyRows[0].key===S.deferKey)){
S.sent.add(dailyKey);S.attempts.set(dailyKey,Number(S.attempts.get(dailyKey)||0)+1);S.pending={kind:'daily',id:dailyId,key:dailyKey,at:Date.now()};S.last=Date.now();S.requests++;rpc.GetMarryArenaDailyAward(dailyId);S.reason='claim_daily_reward';return;}
if(readyRows.length){const{id,key}=readyRows[0];if(key===S.deferKey)S.deferKey='';
S.sent.add(key);S.attempts.set(key,Number(S.attempts.get(key)||0)+1);S.pending={kind:'rank',id,key,at:Date.now()};S.last=Date.now();S.requests++;rpc.GetMarryArenaSegAward(id);S.reason='claim_rank_reward';return;}
if(dailyReady){if(dailyKey===S.deferKey)S.deferKey='';
S.sent.add(dailyKey);S.attempts.set(dailyKey,Number(S.attempts.get(dailyKey)||0)+1);S.pending={kind:'daily',id:dailyId,key:dailyKey,at:Date.now()};S.last=Date.now();S.requests++;rpc.GetMarryArenaDailyAward(dailyId);S.reason='claim_daily_reward';return;}

S.reason='no_ready_rank_or_daily_reward';

}catch(e){S.error=String(e.message||e);S.reason='error_no_retry';}}
__esmLocal4=tick;


function stop(){if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal5=stop;


function remainingWork(){const items=[];let quality='ok',unknownReason=null;try{const model=m();if(!model){quality='unknown';unknownReason='marry_model_missing';}const vn=new Date(Date.now()+7*3600000);const dayEnd=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate()+1)-7*3600000;
 if(S.pending)items.push({id:'marry-pending',label:'Tiên Duyên chờ ACK',state:'unknown',reason:'waiting_reward_ack',nextAt:Number(S.pending.at||0)+30000,deadlineMs:dayEnd,durationMs:5000,expectedValue:10,rank:35,owner:'marry'});
 if(model?.hasLastTimeReward?.()===true)items.push({id:'marry-season',label:'Tiên Duyên thưởng mùa',state:'actionable',reason:'claimable',nextAt:S.seasonAt>0?S.seasonAt+(S.seasonTries>=3?30*60*1000:60000):null,deadlineMs:null,durationMs:5000,expectedValue:10,rank:35,owner:'marry'});
 const d=model?.getDailyState?.();
 const dailyKey=day()+'/daily/'+Number(d?.seg),dailyEx=S.exhaustedAt.get(dailyKey);
 if(Number(d?.seg)>0&&d?.state===0&&model?.hasDailyAwd?.()===true)items.push({id:'marry-daily',label:'Tiên Duyên thưởng ngày',state:dailyEx?'unknown':'actionable',reason:dailyEx?'claim_exhausted_unverified':'claimable',nextAt:dailyEx?Number(dailyEx)+30*60*1000:null,deadlineMs:dayEnd,durationMs:5000,expectedValue:10,rank:35,owner:'marry'});
 const rows=model?.getSegAwdInfos?.()??[];
 for(const row of rows){const id=Number(row?.[0]);
  const rankEx=S.exhaustedAt.get(day()+'/rank/'+id);
  if(Number.isSafeInteger(id)&&id>0&&model?.getSegAwdState?.(id)===0)
   items.push({id:'marry-rank:'+id,label:'Tiên Duyên hạng '+id,state:rankEx?'unknown':'actionable',reason:rankEx?'claim_exhausted_unverified':'claimable',nextAt:rankEx?Number(rankEx)+30*60*1000:null,deadlineMs:dayEnd,durationMs:5000,expectedValue:10,rank:35,owner:'marry'});}
}catch{quality='unknown';unknownReason='marry_remaining_error';}for(const it of items){it.actionable=it.state==='actionable'&&!(it.nextAt>Date.now());it.slackMs=it.deadlineMs?it.deadlineMs-Date.now()-it.durationMs:null;it.feasible=!it.deadlineMs||it.deadlineMs-Date.now()>=it.durationMs;}return{source:'marry',actor,at:Date.now(),ttlMs:5000,enabled:true,manualOff:false,quality,unknownReason,items};}
W.KVPV_MARRY_REWARDS=Object.freeze({sync:tick,stop,remainingWork,status:__captureESMFunction((__esmLocal6=(()=>{let marry=null;try{const model=m();const d=model?.getDailyState?.();
 marry={married:Array.isArray(model?.getWifeInfo?.()),mateOnline:Array.isArray(model?.getWifeInfo?.())&&Number(model.getWifeInfo()[3])===0,seasonClaimable:model?.hasLastTimeReward?.()===true,curScore:model?.getCurScore?.()??null,dailySeg:d?.seg??null,everydayRows:Array.isArray(model?.getEverydayAwdInfos?.())?model.getEverydayAwdInfos().length:0,
  dailyClaimable:Number(d?.seg)>0&&d?.state===0&&model?.hasDailyAwd?.()===true,
  rankClaimable:(model?.getSegAwdInfos?.()??[]).filter(row=>model?.getSegAwdState?.(Number(row?.[0]))===0).length};}catch{}
 const rw=(()=>{try{return remainingWork();}catch{return{items:[]};}})();const remaining={total:rw.items.length,actionable:rw.items.filter(x=>x.actionable).length,unknown:rw.items.filter(x=>x.state==='unknown').length,excluded:rw.items.filter(x=>x.state==='excluded').length,minSlackMs:rw.items.reduce((m,x)=>x.slackMs==null?m:Math.min(m,x.slackMs),Infinity)};if(!Number.isFinite(remaining.minSlackMs))remaining.minSlackMs=null;
    remaining.urgentCount=rw.items.filter(x=>x.slackMs!=null&&x.slackMs<15*60*1000).length;
    remaining.infeasibleCount=rw.items.filter(x=>x.feasible===false).length;
    remaining.evTotal=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.expectedValue)||0),0);
    remaining.durationTotalMs=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.durationMs)||0),0);
    remaining.evPerHour=remaining.durationTotalMs>0?Math.round(remaining.evTotal/(remaining.durationTotalMs/3600000)):null;
    remaining.coverage=rw.items.length?rw.items.filter(x=>x.durationMs&&x.expectedValue).length/rw.items.length:1;
    remaining.deadlineCoverage=rw.items.length?rw.items.filter(x=>x.deadlineMs).length/rw.items.length:1;
    remaining.nextAtCoverage=rw.items.length?rw.items.filter(x=>x.nextAt).length/rw.items.length:1;
    remaining.rankCoverage=rw.items.length?rw.items.filter(x=>x.rank!=null).length/rw.items.length:1;
    remaining.actionableCoverage=rw.items.length?rw.items.filter(x=>x.actionable).length/rw.items.length:0;
    remaining.unknownCoverage=rw.items.length?rw.items.filter(x=>x.state==='unknown').length/rw.items.length:0;
    remaining.excludedCoverage=rw.items.length?rw.items.filter(x=>x.state==='excluded').length/rw.items.length:0;
    remaining.feasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible).length/rw.items.length:1;
    remaining.slackCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null).length/rw.items.length:0;
    remaining.urgentCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null&&x.slackMs<900000).length/rw.items.length:0;
    remaining.infeasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible===false).length/rw.items.length:0;
    remaining.reasonCoverage=rw.items.length?rw.items.filter(x=>x.reason).length/rw.items.length:1;
    remaining.idCoverage=rw.items.length?rw.items.filter(x=>x.id).length/rw.items.length:1;
    remaining.stateCoverage=rw.items.length?rw.items.filter(x=>x.state).length/rw.items.length:1;
    remaining.labelCoverage=rw.items.length?rw.items.filter(x=>x.label).length/rw.items.length:1;
    remaining.sourceCoverage=rw.source?1:0;
    remaining.actorCoverage=rw.actor?1:0;
    remaining.atCoverage=rw.at?1:0;
    remaining.ttlCoverage=rw.ttlMs?1:0;
    remaining.enabledCoverage='enabled'in rw?1:0;
    remaining.manualOffCoverage='manualOff'in rw?1:0;
    remaining.qualityCoverage='quality'in rw?1:0;
    remaining.unknownReasonCoverage='unknownReason'in rw?1:0;
    remaining.itemsCoverage=Array.isArray(rw.items)?1:0;
    remaining.sliceCoverage=(remaining.sourceCoverage+remaining.actorCoverage+remaining.atCoverage+remaining.ttlCoverage+remaining.enabledCoverage+remaining.manualOffCoverage+remaining.qualityCoverage+remaining.unknownReasonCoverage+remaining.itemsCoverage)/9;
    remaining.itemCoverage=(remaining.coverage+remaining.deadlineCoverage+remaining.nextAtCoverage+remaining.rankCoverage+remaining.reasonCoverage+remaining.idCoverage+remaining.stateCoverage+remaining.labelCoverage)/8;
    remaining.coverageScore=Math.round((remaining.itemCoverage+remaining.sliceCoverage)/2*100);
    remaining.coverageGrade=remaining.coverageScore>=80?'high':remaining.coverageScore>=50?'medium':'low';
    const health=remaining.infeasibleCount>0?'bad':(remaining.unknown>0||remaining.urgentCount>0)?'warn':'ok';
    const nextItem=rw.items.filter(x=>x.state!=='excluded').sort((a,b)=>(a.rank-b.rank)||((a.slackMs??1e15)-(b.slackMs??1e15)))[0]?.id??null;
    const summaryLine=`marry ${health} total=${remaining.total} act=${remaining.actionable} unk=${remaining.unknown} urg=${remaining.urgentCount} next=${nextItem??'-'} ev=${remaining.evTotal} cov=${remaining.coverageScore} grade=${remaining.coverageGrade} evh=${remaining.evPerHour??'-'} dur=${remaining.durationTotalMs} slack=${remaining.minSlackMs??'-'} inf=${remaining.infeasibleCount} exc=${remaining.excluded} q=${rw.quality??'-'} ur=${rw.unknownReason??'-'} src=${rw.source??'-'} ttl=${rw.ttlMs??'-'} en=${rw.enabled??'-'} mo=${rw.manualOff??'-'} items=${rw.items.length} icov=${remaining.itemCoverage} scov=${remaining.sliceCoverage} dcov=${remaining.deadlineCoverage} ncov=${remaining.nextAtCoverage} rcov=${remaining.rankCoverage} acov=${remaining.actionableCoverage} ucov=${remaining.unknownCoverage} ecov=${remaining.excludedCoverage} fcov=${remaining.feasibleCoverage} slcov=${remaining.slackCoverage} urgcov=${remaining.urgentCoverage} infcov=${remaining.infeasibleCoverage} reasoncov=${remaining.reasonCoverage} idcov=${remaining.idCoverage} statecov=${remaining.stateCoverage} labelcov=${remaining.labelCoverage} srccov=${remaining.sourceCoverage} actorcov=${remaining.actorCoverage} atcov=${remaining.atCoverage} ttlcov=${remaining.ttlCoverage} encov=${remaining.enabledCoverage} mocov=${remaining.manualOffCoverage} qcov=${remaining.qualityCoverage} urcov=${remaining.unknownReasonCoverage} itemscov=${remaining.itemsCoverage} covbase=${remaining.coverage} health=${health} actor=${rw.actor?'y':'-'} at=${rw.at?'y':'-'} rsn=${S.reason??'-'} err=${S.error?'y':'-'} pend=${S.pending?'y':'-'} enab=${S.enabled?'y':'-'} nxt=${nextItem?'y':'-'} rem=${remaining?'y':'-'} rw=${rw?'y':'-'} hlth=${health?'y':'-'} ver=1 lane=19 scope=guild mods=5 kind=rw fmt=kv sep=space end=1 ok=1 live=unverified push=local spend=none pair=main alt=invite chat=none admin=manual stranger=none kick=none leave=none yield=rank popup=ok room=main invite=main accept=main`;
 return {enabled:true,reason:S.reason,lastError:S.error,requests:S.requests,confirmed:S.confirmed,pending:S.pending,marry,remaining,health,summaryLine,nextItem,allowKNB:false};})),"status"),_handoff:__captureESMFunction((__esmLocal7=(()=>({actor,pending:S.pending,sent:[...S.sent].slice(-200),attempts:[...S.attempts].slice(-200),deferKey:S.deferKey,exhaustedAt:[...S.exhaustedAt],requests:S.requests,confirmed:S.confirmed,seasonAt:S.seasonAt,seasonTries:S.seasonTries}))),"_handoff")});

S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,2000);tick();

})),""))();


}
export {getKVPV_MARRY_REWARDS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MARRY_REWARDS(){return globalThis.KVPV_MARRY_REWARDS;},
});