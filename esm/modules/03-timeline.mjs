/* ===== KVPV SRC =====
 * Lịch mốc thời gian trong ngày.
 * Đọc EVENT_SCHEDULE từ Daily đang sống rồi lập thời khóa biểu. Không tạo timer, không RPC, không chuyển cảnh, không xin thưởng.
 * 62-event-priority.js dùng lịch này để biết sự kiện nào tới giờ.
 * Thứ tự chọn: event **đang mở** thắng event chưa mở; giữa hai event cùng đang mở thì cột `priority` của EVENT_SCHEDULE quyết định (số nhỏ = quan trọng hơn), `end` chỉ còn là tie-break; giữa hai event chưa mở thì giờ bắt đầu gần nhất thắng vì trễ cửa là mất lượt.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Cấu hình + flags + flagSignature
 *   2. Giờ / ngày (parseMinute, readParts, dayAt)
 *   3. Lịch + readiness + enabledFor
 *   4. Lần xuất hiện (occurrences)
 *   5. Xếp hạng planner + activeAuto
 *   6. Giữ chỗ (reservation)
 *   7. Server time + thống kê hoàn thành + DAILY_TO_EVENT
 *   8. Ước lượng thời lượng + shadowPlan
 *   9. status
 */
import {getKVPV_DAILY as __getKVPV0} from '../api.mjs';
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
export {__esmLocal0 as local_anonymous_10_1_0};
export {__esmLocal1 as local_two_1};
export {__esmLocal2 as local_parseMinute_2};
export {__esmLocal3 as local_dayAt_3};
export {__esmLocal4 as local_anonymous_60_76_4};
export {__esmLocal5 as local_setSchedule_5};
export {__esmLocal6 as local_setReadiness_6};
export {__esmLocal7 as local_enabledFor_7};
export {__esmLocal8 as local_isReady_8};
export {__esmLocal9 as local_occurrences_9};
export {__esmLocal10 as local_anonymous_174_13_10};
export {__esmLocal11 as local_activeAuto_11};
export {__esmLocal12 as local_usable_12};
export {__esmLocal13 as local_anonymous_198_22_13};
export {__esmLocal14 as local_anonymous_198_62_14};
export {__esmLocal15 as local_reservation_15};
export {__esmLocal16 as local_anonymous_214_36_16};
export {__esmLocal17 as local_status_17};
export {__esmLocal18 as local_anonymous_254_24_18};
export {__esmLocal19 as local_anonymous_254_52_19};
export {__esmLocal20 as local_anonymous_256_26_20};
export {__esmLocal21 as local_anonymous_256_71_21};
export {__esmLocal22 as local_start_22};
export {__esmLocal23 as local_stop_23};
export function initialize(){





/* V10.2: pure timetable planner / no timer, RPC, scene transition, or reward request.
 * Uses the authoritative EVENT_SCHEDULE from the existing Daily closure.
 */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,NS=W.KVPV||(W.KVPV={});

  if(NS.timeline?.version==='10.2.23')return;

/* ---- [1] Cấu hình + flags + flagSignature ---- */
  const config={enabled:true, plannerLive:true, activeHoldMs:90000, maxPreview:12,

    leadMinutes:{

      honghoang:10, tam_tien:5, dao_nguyen:5, tien_ton:5, vinh_du:20, tu_la:15,

      tranh_ba_dinh_cao:5, tientuyen:5, lanhdia:4, tien_duyen_tac_chien:5, thien_the:5,
      diet_tho_hao:5, dua_thuyen:5, kiem_khieu_quan_hung:5

    }};

  const flags={tam_tien:'enableQuizAuto',honghoang:'enableHongHoang',dao_nguyen:'enableDaoTri',tien_ton:'enableTienTonAuto',

    vinh_du:'enableVinhDu',tu_la:'enableTuLa',thien_the:'enableThienThe',

    tranh_ba_dinh_cao:'enableDinhCao',diet_tho_hao:'enableDietThoHaoAuto',

    dua_thuyen:'enableDragonBoatAuto',kiem_khieu_quan_hung:'enableKiemKhieuAuto',

    tien_duyen_tac_chien:'enableTienDuyen'};

  const automatic=new Set(Object.keys(config.leadMinutes));

  // Tên cờ cố định: signature là bitmask số nguyên, không cấp phát
  // mảng/chuỗi mỗi lần occurrences()/shadowPlan() kiểm tra cache.
  // cfg rỗng/thiếu -> -1, phân biệt với cfg có mặt nhưng mọi cờ tắt.
  const FLAG_NAMES=Object.values(flags);
  function flagSignature(cfg){
    if(!cfg)return -1;
    let sig=0;
    for(let i=0;i<FLAG_NAMES.length;i++)if(cfg[FLAG_NAMES[i]]!==false)sig|=1<<i;
    return sig;
  }

  let registered=[],readiness=null;

  const VN_FORMATTER=new Intl.DateTimeFormat('en-GB',{

    timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',

    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'

  });

  const two=__captureESMFunction((__esmLocal1=(v=>String(v).padStart(2,'0'))),"two");

  

  // Tương đương regex ^(?:[01]\d|2[0-3]):[0-5]\d$ nhưng không split/map.
/* ---- [2] Giờ / ngày (parseMinute, readParts, dayAt) ---- */
  function parseMinute(t){
    const s=String(t);
    if(s.length!==5||s.charCodeAt(2)!==58)return null;
    const h1=s.charCodeAt(0)-48,h2=s.charCodeAt(1)-48,
      m1=s.charCodeAt(3)-48,m2=s.charCodeAt(4)-48;
    if(h1<0||h1>9||h2<0||h2>9||m1<0||m1>5||m2<0||m2>9)return null;
    const h=h1*10+h2;
    return h>23?null:h*60+m1*10+m2;
  }
__esmLocal2=parseMinute;

  // Đọc thẳng formatToParts, không dựng mảng cặp + object trung gian.
  function readParts(ms){
    let year,month,day,hour,minute,second;
    for(const part of VN_FORMATTER.formatToParts(new Date(ms))){
      switch(part.type){
        case 'year':year=part.value;break;
        case 'month':month=part.value;break;
        case 'day':day=part.value;break;
        case 'hour':hour=part.value;break;
        case 'minute':minute=part.value;break;
        case 'second':second=part.value;break;
      }
    }
    return {year,month,day,hour,minute,second};
  }
__esmLocal4=readParts;

  function dayAt(ms){
    const p=readParts(ms);
    const minute=Number(p.hour)*60+Number(p.minute);
    const wallDay=Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day));
    return {minute,epochMinute:wallDay/60000+minute+Number(p.second)/60,
      date:wallDay,weekday:new Date(wallDay).getUTCDay(),
      key:`${p.year}-${p.month}-${p.day}`,hhmm:two(p.hour)+':'+two(p.minute)};
  }
__esmLocal3=dayAt;


  

/* ---- [3] Lịch + readiness + enabledFor ---- */
  function setSchedule(source){

    if(!Array.isArray(source))return false;

    const next=[];

    for(const item of source){
      if(!item||typeof item.key!=='string')continue;
      // Field dùng chung cho mọi slot của item: đọc một lần.
      const name=String(item.name||item.key),action=item.action||'notice',
        itemDays=Array.isArray(item.days)?item.days:null,
        priority=Number(item.priority)||10,unlock=item.unlock||null;
      for(const slot of item.slots||[]){
        const text=String(slot),dash=text.indexOf('-');
        if(dash<0||text.indexOf('-',dash+1)>=0)continue;
        const a=parseMinute(text.slice(0,dash)),b=parseMinute(text.slice(dash+1));
        if(a===null||b===null||a===b)continue;
        next.push({key:item.key,name,from:a,to:b,display:slot,action,
          days:itemDays?itemDays.slice():null,priority,unlock});
      }
    }

    registered=next;occCache.value=null;return true;

  }
__esmLocal5=setSchedule;


  

  function setReadiness(checker){readiness=typeof checker==='function'?checker:null;}
__esmLocal6=setReadiness;


  function enabledFor(slot,cfg){

    if(!automatic.has(slot.key)||slot.action!=='auto')return false;

    // Do not make reservations before the Daily config is available.

    if(!cfg || typeof cfg!=='object'||cfg.enableEventSchedule===false)return false;

    const flag=flags[slot.key];if(flag&&cfg[flag]===false)return false;

    return true;

  }
__esmLocal7=enabledFor;


  function isReady(key){
    // An exhausted native Tien Ton quota must not reserve the scene until closing time.
    if(key==='tien_ton'){
      const score=W._Ba?._Xit?._nst?.inst?.ttiScore;
      const left=Array.isArray(score)?Number(score[3]):NaN;
      if(Number.isFinite(left)&&left<=0)return false;
    }

    if(!readiness)return true;

    try{return readiness(key)!==false;}

    catch(_){return false;}

  }
__esmLocal8=isReady;


  

  // conflict() asks reservation() on every scene probe; occurrences only
  // change per second (epochMinute granularity) and per flag toggle.
/* ---- [4] Lần xuất hiện (occurrences) ---- */
  let occCache={sec:-1,sig:0,len:-1,value:null};
  function occurrences(atMs=Date.now(),cfg=null){
    const sec=Math.floor(atMs/1000),sig=flagSignature(cfg);
    if(occCache.value&&occCache.sec===sec&&occCache.sig===sig&&
      occCache.len===registered.length)return occCache.value;

    const clock=dayAt(atMs),all=[];

    // cfg chưa có/không phải object thì enabledFor tắt mọi slot: khỏi quét.
    if(cfg&&typeof cfg==='object'){
      // The -1/0/+1 day offsets depend only on the clock, not on the slot, so
      // resolve them once instead of rebuilding Date/ISO strings per slot.
      const days=[];
      for(const offset of [-1,0,1]){
        const base=clock.date+offset*86400000,date=new Date(base);
        days.push({minute:base/60000,weekday:date.getUTCDay(),
          day:date.toISOString().slice(0,10)});
      }
      for(const s of registered){
        if(!enabledFor(s,cfg))continue;
        const span=s.to+(s.to<s.from?1440:0);
        for(const d of days){
          if(s.days&&!s.days.includes(d.weekday))continue;
          all.push({key:s.key,name:s.name,from:s.from,to:s.to,display:s.display,
            action:s.action,days:s.days,priority:s.priority,unlock:s.unlock,
            start:d.minute+s.from,end:d.minute+span,day:d.day});
        }
      }
      all.sort(__captureESMFunction((__esmLocal10=((a,b)=>a.start-b.start||a.priority-b.priority||a.key.localeCompare(b.key))),""));
    }

    const value={clock,all};
    occCache.sec=sec;occCache.sig=sig;occCache.len=registered.length;occCache.value=value;
    return value;
  }
__esmLocal9=occurrences;


  // Abigail 2026-12-21: planner is a live consumer, bounded: it only
  // reorders ready/active-or-soon events, never creates a sender, and
  // falls back to the old order when its measured EV delta is negative.
  // shadowPlan cache theo phút nên cùng một object quay lại nhiều probe:
  // rank Map dựng một lần cho object đó, không dựng lại mỗi reservation().
  let rankCacheShadow=null,rankCacheMap=null;
/* ---- [5] Xếp hạng planner + activeAuto ---- */
  function plannerRank(atMs,cfg){
    if(!config.plannerLive)return null;
    try{
      const shadow=shadowPlan({atMs,flags:cfg});
      if(!shadow||shadow.evDelta<0)return null;
      if(shadow!==rankCacheShadow){
        rankCacheShadow=shadow;
        rankCacheMap=new Map(shadow.plannedOrder.map((key,i)=>[key,i]));
      }
      return rankCacheMap;
    }catch(_){return null;}
  }
  function activeAuto({atMs:atMsIn,flags:cfg=null}={}){

    if(!config.enabled)return [];

    const atMs=serverNowMs(atMsIn);
    const {clock,all}=occurrences(atMs,cfg),n=clock.epochMinute;

    // Read potentially expensive game models only for events active NOW.

    const readinessCache=new Map();

    const usable=__captureESMFunction((__esmLocal12=(e=>{

      if(!readinessCache.has(e.key))readinessCache.set(e.key,isReady(e.key));

      return readinessCache.get(e.key);

    })),"usable");

    const rank=plannerRank(atMs,cfg);
    return all.filter(__captureESMFunction((__esmLocal13=(x=>n>=x.start&&n<x.end&&usable(x))),"")).sort(__captureESMFunction((__esmLocal14=((a,b)=>
      (rank?(rank.get(a.key)??999)-(rank.get(b.key)??999):0)||

      // Both rows are open right now, so the configured importance decides.
      // "Ends soonest" used to outrank it and made the EVENT_SCHEDULE priority
      // column decorative: a priority-1 event could lose to a priority-8 one
      // only because it ran longer. Lower number = more important.

      a.priority-b.priority||a.end-b.end||a.start-b.start||a.key.localeCompare(b.key))),""));

  }
__esmLocal11=activeAuto;


  

  const FOR_TASKS=new Set(['long','combat','stage','honghoang']);
/* ---- [6] Giữ chỗ (reservation) ---- */
  function reservation({atMs:atMsIn,flags:cfg=null,excludeKeys=[],forTask='long'}={}){
    if(!config.enabled||!FOR_TASKS.has(forTask))return null;
    const atMs=serverNowMs(atMsIn);
    const {clock,all}=occurrences(atMs,cfg),n=clock.epochMinute;
    const skips=Array.isArray(excludeKeys)&&!excludeKeys.length?null:new Set(excludeKeys);
    const rank=plannerRank(atMs,cfg);

    // Chỉ event đang mở hoặc sắp mở trong lead (tối đa 30 phút) mới có thể
    // thắng: lọc trước rồi sort riêng nhóm ứng viên nhỏ đó, thay vì
    // slice+sort toàn bộ occurrences (kèm localeCompare) mỗi lần probe.
    // Thứ tự thắng và isReady vẫn xét đúng như cũ trên nhóm này.
    const candidates=[];
    for(const e of all){
      if((skips&&skips.has(e.key))||forTask===e.key)continue;
      if(n>=e.start&&n<e.end){candidates.push(e);continue;}
      const until=e.start-n;
      if(until<=0||until>30)continue;
      const lead=Math.max(0,Math.min(30,Number(config.leadMinutes[e.key])||0));
      if(until<=lead)candidates.push(e);
    }
    candidates.sort(__captureESMFunction((__esmLocal16=((a,b)=>{
      const activeA=n>=a.start&&n<a.end,activeB=n>=b.start&&n<b.end;
      // An event that is already open always beats one that has not opened yet.
      // Between two open events the EVENT_SCHEDULE priority decides; between two
      // upcoming ones the deadline (nearest start) still wins, because missing a
      // window is worse than doing a less important one first.
      return Number(activeB)-Number(activeA)||
        (rank&&activeA===activeB?(rank.get(a.key)??999)-(rank.get(b.key)??999):0)||
        (activeA?a.priority-b.priority:a.start-b.start)||
        (activeA?a.end-b.end:0)||a.key.localeCompare(b.key);
    })),""));
    for(const e of candidates){
      // Avoid scanning heavy model/config tables outside the reservation window.
      if(isReady(e.key))return {key:e.key,name:e.name,time:e.display,
        phase:n<e.start?'upcoming':'opening',minutesUntil:Math.max(0,e.start-n),
        priority:e.priority,day:e.day,reason:'Reserve scene for scheduled event'};
    }
    return null;
  }
__esmLocal15=reservation;


  


  // Lane 21 round 7: real owner estimates for the shadow planner. Every
  // automatic event occurrence in the next 12h becomes a job whose duration
  // is its slot length, deadline its slot end, release its slot start, and
  // expected value derives from the owner's EVENT_SCHEDULE priority
  // (priority 1 -> 20, priority 20 -> 1). Coverage is therefore 1 for this
  // owner instead of the round-6 default estimates. Shadow only: the
  // reservation order above remains the live decision.
/* ---- [7] Server time + thống kê hoàn thành + DAILY_TO_EVENT ---- */
  let shadowCache={minute:-1,len:-1,sig:0,value:null};
  // _Sa.svrTime is epoch milliseconds (same convention as 62/03-daily-core/05).
  let lastServerMs=0;
  function serverNowMs(atMs){
    if(Number.isFinite(atMs))return atMs;
    const svr=Number(W._Sa?.svrTime),local=Date.now();
    // Scenario: svrTime jumps backwards (reconnect/resync) or is far
    // from local clock; planner time must stay monotonic and sane.
    const svrMs=Number.isFinite(svr)&&svr>1e12&&Math.abs(svr-local)<=12*3600000?svr:null;
    if(svrMs===null)return local;
    if(svrMs<lastServerMs-60000)lastServerMs=svrMs;
    else lastServerMs=Math.max(lastServerMs,svrMs);
    return lastServerMs;
  }
  let verdictStreak={minute:-1,streak:0,counts:{},evEwma:null};
  try{const saved=JSON.parse(W.localStorage?.getItem('kvpv.timeline.verdict.v1')||'null');
    if(saved&&Number.isFinite(saved.minute)&&Number.isFinite(saved.streak))
      verdictStreak={minute:saved.minute,streak:Math.max(0,Math.min(10000,saved.streak)),counts:(saved.counts&&typeof saved.counts==='object')?saved.counts:{},evEwma:Number.isFinite(saved.evEwma)?saved.evEwma:null};}catch(_){}
  // Round 9: learned completion durations. Only server-confirmed samples
  // count; EWMA alpha 0.35, estimate shrinks toward the slot-length prior
  // with pseudo-count 2 and is capped at 1.5x slot, so a few fast samples
  // cannot make the planner recklessly optimistic.
  const completionStats=new Map();
  const COMPLETION_KEY='kvpv.timeline.completion.v1';
  try{
    const saved=JSON.parse(W.localStorage?.getItem(COMPLETION_KEY)||'[]');
    if(Array.isArray(saved))for(const [key,stat] of saved.slice(0,128)){
      const n=Math.floor(Number(stat?.n)),ewmaMs=Number(stat?.ewmaMs),at=Number(stat?.at)||0,maeMs=Math.max(0,Number(stat?.maeMs)||0),maeN=Math.floor(Number(stat?.maeN)||0);
      if(typeof key==='string'&&key&&n>0&&n<=10000&&ewmaMs>0&&ewmaMs<=86400000)
        completionStats.set(key.slice(0,60),{n,ewmaMs,at,maeMs:Math.min(86400000,maeMs),maeN:Math.min(10000,maeN)});
    }
  }catch(_){}
  function saveCompletionStats(){
    try{W.localStorage?.setItem(COMPLETION_KEY,
      JSON.stringify([...completionStats.entries()]));}catch(_){}
  }
  function observeCompletion(key,durationMs,confirmed,atMs=Date.now()){
    if(confirmed!==true)return false;
    const id=String(key||'').slice(0,60),duration=Number(durationMs);
    if(!id||!(duration>0)||duration>86400000)return false;
    const prev=completionStats.get(id);
    // Round 13 forecast MAE: error of the prior EWMA prediction against
    // this confirmed completion, EWMA-smoothed the same way.
    const error=prev?Math.abs(duration-prev.ewmaMs):0;
    completionStats.set(id,prev
      ?{n:prev.n+1,ewmaMs:prev.ewmaMs+0.35*(duration-prev.ewmaMs),at:atMs,
        maeMs:prev.maeN?prev.maeMs+0.35*(error-prev.maeMs):error,
        maeN:(prev.maeN||0)+1}
      :{n:1,ewmaMs:duration,at:atMs,maeMs:0,maeN:0});
    if(completionStats.size>128)completionStats.delete(completionStats.keys().next().value);
    saveCompletionStats();
    shadowCache.value=null;
    return true;
  }
  // Round 10 producer: daily remainingWork only reports a timed event
  // actionable inside its window and done from the server model, so an
  // actionable -> done transition is a real confirmed completion sample.
  const DAILY_TO_EVENT={daotri:'dao_nguyen',vinhdu:'vinh_du',tula:'tu_la',
    dinhcao:'tranh_ba_dinh_cao',honghoang:'honghoang',tientuyen:'tientuyen',
    lanhdia:'lanhdia'};
  const pendingStarts=new Map();let producerLearned=0;
/* ---- [8] Ước lượng thời lượng + shadowPlan ---- */
  function observeRemainingWork(items,atMs=Date.now()){
    if(!Array.isArray(items))return 0;
    let learned=0;
    for(const item of items){
      const key=DAILY_TO_EVENT[item?.id];if(!key)continue;
      if(item.state==='actionable'){
        if(!pendingStarts.has(key))pendingStarts.set(key,atMs);
      }else if(item.state==='done'&&pendingStarts.has(key)){
        const durationMs=atMs-pendingStarts.get(key);
        pendingStarts.delete(key);
        if(durationMs>=60000&&durationMs<=7200000&&
           observeCompletion(key,durationMs,true,atMs)){learned++;producerLearned++;}
      }
    }
    return learned;
  }
  function durationEstimate(e,atMs=Date.now()){
    const slotMs=Math.max(60000,(e.end-e.start)*60000);
    const stat=completionStats.get(e.key);
    if(!stat)return{ms:slotMs,learned:false,samples:0,effectiveSamples:0,maeMs:0,maeN:0,safetyMarginMs:0};
    // Round 12: 14-day half-life on sample weight, so a meta change is
    // not locked in by old completions (14d -> 0.5x, 30d -> ~0.226x).
    const ageDays=stat.at?Math.max(0,(atMs-stat.at)/86400000):0;
    const effectiveSamples=stat.n*Math.pow(0.5,ageDays/14);
    const blended=(slotMs*2+stat.ewmaMs*effectiveSamples)/(2+effectiveSamples);
    // Round 14: risk-adjusted duration = estimate + 0.5 x forecast MAE.
    const safetyMarginMs=0.5*(stat.maeMs||0);
    return{ms:Math.max(60000,Math.min(slotMs*1.5,blended+safetyMarginMs)),learned:true,
      samples:stat.n,effectiveSamples,maeMs:stat.maeMs||0,maeN:stat.maeN||0,safetyMarginMs};
  }
  function shadowPlan({atMs:atMsIn,flags:cfg=null}={}){
    const atMs=serverNowMs(atMsIn);
    const planner=W.KVPV_BOT_MANAGER?.planJobs;
    if(typeof planner!=='function')return null;
    const minuteKey=Math.floor(atMs/60000),sig=flagSignature(cfg);
    if(shadowCache.value&&shadowCache.minute===minuteKey&&
      shadowCache.len===registered.length&&shadowCache.sig===sig)return shadowCache.value;
    try{observeRemainingWork(__getKVPV0()?.remainingWork?.()?.items,atMs);}catch(_){}
    const {clock,all}=occurrences(atMs,cfg),n=clock.epochMinute;
    const seen=new Set(),jobs=[],events=[];let learnedJobs=0,completionSamples=0,effectiveSamples=0,maeWeighted=0,maeSamples=0,safetyMarginMs=0;
    for(const e of all){
      if(e.end<=n||e.start>=n+720||seen.has(e.key))continue;
      seen.add(e.key);
      events.push(e);
      const estimate=durationEstimate(e,atMs);
      if(estimate.learned){learnedJobs++;completionSamples+=estimate.samples;effectiveSamples+=estimate.effectiveSamples;maeWeighted+=estimate.maeMs*estimate.maeN;maeSamples+=estimate.maeN;safetyMarginMs+=estimate.safetyMarginMs;}
      jobs.push({id:e.key,tier:1,
        durationMs:estimate.ms,
        expectedValue:Math.max(1,21-(Number(e.priority)||10)),
        releaseMs:atMs+(e.start-n)*60000,
        deadlineMs:atMs+(e.end-n)*60000});
    }
    const result=planner(jobs,{now:atMs});
    const plannedOrder=result.plan.map(job=>job.id);
    // Round 8 divergence: replay the live ordering rule (active first by
    // priority/end, then upcoming by start/priority) over the same jobs and
    // simulate it sequentially, so the shadow gain is a measured EV delta
    // rather than an assertion. Live reservation remains untouched.
    const jobById=new Map(jobs.map(job=>[job.id,job]));
    const currentOrder=events.sort((a,b)=>{
      const activeA=n>=a.start&&n<a.end,activeB=n>=b.start&&n<b.end;
      return Number(activeB)-Number(activeA)||
        (activeA?a.priority-b.priority||a.end-b.end:a.start-b.start||a.priority-b.priority)||
        a.key.localeCompare(b.key);
    }).map(e=>e.key);
    let cursor=atMs,currentExpectedValueOnTime=0;
    for(const id of currentOrder){
      const job=jobById.get(id);
      cursor=Math.max(cursor,job.releaseMs)+job.durationMs;
      if(cursor<=job.deadlineMs)currentExpectedValueOnTime+=job.expectedValue;
    }
    const evDelta=result.expectedValueOnTime-currentExpectedValueOnTime;
    const rank=new Map(plannedOrder.map((id,index)=>[id,index]));
    let inversions=0,firstDivergenceIndex=-1;
    for(let i=0;i<currentOrder.length;i++){
      if(firstDivergenceIndex<0&&currentOrder[i]!==plannedOrder[i])firstDivergenceIndex=i;
      for(let j=i+1;j<currentOrder.length;j++)
        if(rank.get(currentOrder[i])>rank.get(currentOrder[j]))inversions++;
    }
    // Round 15 verdict: one readable decision for the integration lane.
    const forecastMaeMs=maeSamples?Math.round(maeWeighted/maeSamples):null;
    const verdictReasons=[];
    if(effectiveSamples<20)verdictReasons.push('effective_samples<20');
    if(maeSamples<10)verdictReasons.push('mae_samples<10');
    if(forecastMaeMs!==null&&forecastMaeMs>300000)verdictReasons.push('mae>5m');
    if(evDelta<=0)verdictReasons.push('ev_delta<=0');
    const baseVerdict=(evDelta<0||
        (forecastMaeMs!==null&&forecastMaeMs>600000))?'investigate'
      :verdictReasons.length===0?'ready_to_discuss_live'
      :(effectiveSamples<20||maeSamples<10)?'collecting':'keep_shadow';
    // Round 18: ready must hold 3 consecutive minutes before it counts.
    const minute=Math.floor(atMs/60000);
    if(minute!==verdictStreak.minute){
      const counts={...verdictStreak.counts};
      counts[baseVerdict]=Math.min(100000,(counts[baseVerdict]||0)+1);
      // Round 23: halve history past one day of minutes so recent
      // verdicts outweigh ancient ones (khong chap kien: no frozen past).
      if(Object.values(counts).reduce((a,b)=>a+b,0)>1440)
        for(const k of Object.keys(counts)){
          counts[k]=Math.floor(counts[k]/2);if(!counts[k])delete counts[k];
        }
      verdictStreak={minute,streak:baseVerdict==='ready_to_discuss_live'
        ?(verdictStreak.minute===minute-1?verdictStreak.streak+1:1):0,counts,
        evEwma:verdictStreak.evEwma===null?evDelta
          :Math.round(100*(0.8*verdictStreak.evEwma+0.2*evDelta))/100};
      try{W.localStorage?.setItem('kvpv.timeline.verdict.v1',
        JSON.stringify(verdictStreak));}catch(_){}
    }
    const readyStreak=verdictStreak.streak;
    let verdict=baseVerdict;
    if(baseVerdict==='ready_to_discuss_live'&&readyStreak<3){
      verdict='keep_shadow';verdictReasons.push('ready_streak<3');
    }
    const verdictTotal=Object.values(verdictStreak.counts).reduce((a,b)=>a+b,0);
    const readyRatio=verdictTotal?Math.round(1000*(verdictStreak.counts.ready_to_discuss_live||0)/verdictTotal)/1000:0;
    const z2=3.8416,readyWilsonLow=verdictTotal?Math.round(1000*Math.max(0,
      (readyRatio+z2/(2*verdictTotal)-1.96*Math.sqrt(
        readyRatio*(1-readyRatio)/verdictTotal+z2/(4*verdictTotal*verdictTotal)))/
      (1+z2/verdictTotal)))/1000:0;
    if(verdict==='ready_to_discuss_live'&&readyWilsonLow<0.5){
      verdict='keep_shadow';verdictReasons.push('wilson_lb<0.5');
    }
    if(verdict==='ready_to_discuss_live'&&!(verdictStreak.evEwma>0)){
      verdict='keep_shadow';verdictReasons.push('ev_avg<=0');
    }
    const summary=('shadow '+verdict+' evDelta='+
      (evDelta)+
      ' mae='+(forecastMaeMs===null?'na':Math.round(forecastMaeMs/6000)/10+'m')+
      ' eff='+Math.round(effectiveSamples*10)/10+' streak='+readyStreak+' ready='+Math.round(readyRatio*100)+'% lb='+Math.round(readyWilsonLow*100)+'% evAvg='+(verdictStreak.evEwma??0)).slice(0,120);
    const value={jobs:jobs.length,coverage:jobs.length?1:0,verdict,verdictReasons,readyStreak,verdictCounts:{...verdictStreak.counts},readyRatio,readyWilsonLow,evDeltaEwma:verdictStreak.evEwma,summary,
      plannedOrder,currentOrder,
      expectedValueOnTime:result.expectedValueOnTime,
      currentExpectedValueOnTime,
      evDelta,
      inversions,firstDivergenceIndex,
      lateCount:result.lateCount,exactTiers:result.exactTiers,learnedJobs,completionSamples,effectiveSamples:Math.round(effectiveSamples*100)/100,forecastMaeMs,forecastMaeSamples:maeSamples,safetyMarginMs:Math.round(safetyMarginMs),producer:{pending:pendingStarts.size,learnedTotal:producerLearned,persistedKeys:completionStats.size}};
    shadowCache.minute=minuteKey;shadowCache.len=registered.length;shadowCache.sig=sig;shadowCache.value=value;
    return value;
  }


/* ---- [9] status ---- */
  function status(atMsIn,cfg=__getKVPV0()?.config||null){

    const atMs=serverNowMs(atMsIn);
    const {clock,all}=occurrences(atMs,cfg),n=clock.epochMinute;
    const shadow=shadowPlan({atMs,flags:cfg});

    return {version:'10.2.23',enabled:config.enabled,scheduleLoaded:registered.length>0,

      eventSlots:registered.length,vietnamDate:clock.key,vietnamTime:clock.hhmm,

      reservation:reservation({atMs,flags:cfg}),shadowPlan:shadow,shadowSummary:shadow?.summary||null,
      plannerLive:{enabled:config.plannerLive,mode:'bounded_reorder',evDelta:shadow?.evDelta??null,verdict:shadow?.verdict||null,plannedOrder:shadow?.plannedOrder||[]},

      // Same order the reservation uses, so the panel shows which event would
      // actually win instead of the raw schedule order.
      active:all.filter(__captureESMFunction((__esmLocal18=(e=>n>=e.start&&n<e.end)),"")).sort((a,b)=>a.priority-b.priority||a.end-b.end||a.key.localeCompare(b.key)).map(__captureESMFunction((__esmLocal19=(e=>({key:e.key,name:e.name,slot:e.display,priority:e.priority}))),"")),

      upcoming:all.filter(__captureESMFunction((__esmLocal20=(e=>e.start>n)),"")).slice(0,config.maxPreview).map(__captureESMFunction((__esmLocal21=(e=>({

        key:e.key,name:e.name,slot:e.display,day:e.day,minutesUntil:Math.ceil(e.start-n)}))),""))};

  }
__esmLocal17=status;


  NS.timeline=Object.freeze({version:'10.2.23',config,setSchedule,setReadiness,

    activeAuto,reservation,shadowPlan,observeCompletion,observeRemainingWork,status,start(){
__esmLocal22=__captureESMMethod(this,"start","init");
config.enabled=true;return status();},

    stop(){
__esmLocal23=__captureESMMethod(this,"stop","init");
config.enabled=false;return status();}});

  // Daily loads before the timeline, so complete its deferred registration now.
  __getKVPV0()?.configureTimeline?.();

})),""))();


}
export const api=Object.freeze({
});