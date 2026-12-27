/* ===== KVPV SRC =====
 * Ghi số liệu combat để xem. KVPV_COMBAT_METRICS.create().
 * Theo dõi trạng thái fighting, native_cooldown, skill_readiness, waiting_pace, waiting_burst_gap, dungeon_native_finish_2pct.
 * Chỉ lưu mẫu trên client. Không gửi lệnh vào game.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Hàm thuần: addCapped, rate, combatBurstWindow, bySkill
 *   2. initialize: thu thập số liệu combat
 *   3. api công khai
 */

const COUNT_CAP=1e9;
const DAMAGE_CAP=1e15;
const EVENT_DAMAGE_CAP=1e12;
const TIME_CAP=1e12;
const DAY_MS=86400000;
const BURST_WINDOW_MS=30000;
const ROLLING_WINDOW_MS=10000;
const MAX_COMPLETED=20;
const MAX_SKILLS=64;
const MAX_PENDING=250;
const MAX_CAST_EVENTS=256;
const MAX_DAMAGE_EVENTS=1024;
const MAX_PACE_HISTORY=60;
const MAX_GROUP_CACHE=512;
const GROUP_KEYS=['basic','tuyetHoc','other'];
const COMBAT_STATES=new Set(['fighting','native_cooldown','skill_readiness','waiting_pace','waiting_burst_gap','dungeon_native_finish_2pct']);
const POSITIONING_RE=/position|move_wait|unknown_position/;
// Every reason that means a cast was actually issued has to land in
// COMBAT_STATES, or the tick is charged as dead time and the attack window
// under-reports the work the sweep really did. Measured on Phu Van:
// th_gap_basic_native_attempt and burst_dispatched fire far more often than
// casting_native_skill, and both used to fall through to the raw reason,
// i.e. outside the window.
const REASON_STATES=new Map([
  ['waiting_native_cooldown','native_cooldown'],
  ['waiting_ready_tuyet_hoc','skill_readiness'],
  ['waiting_ready_skill_thuong_or_tuyet_hoc','skill_readiness'],
  ['th_gap_no_ready_basic','skill_readiness'],
  ['hidden_tab','hidden'],
  ['casting_native_skill','fighting'],
  ['holding_far','fighting'],
  ['th_gap_basic_native_attempt','fighting'],
  ['burst_dispatched','fighting'],
]);
const ANIMATION_ATTRIBUTION='FIGHT animation-blocked time attributed to the latest observed controller cast, not proven skill duration or server lock. In-progress waits are included in total only; waits ended by a cast or encounter close are censored.';
const INTERPRETATION='Matched direct-hit DPS only; may omit DOT/later multi-hit/companion damage. Encounter DPS includes positioning/dodge/recovery. Attack-window contribution divides by controller FIGHT attack/readiness time, not individual skill duration. Unconfirmed is not a proven miss. Rolling DPS uses at most 10 seconds and a bounded event buffer. burst30s covers only the first 30 seconds of the encounter and uses the same bounded direct-hit events. No automatic combo changes.';

/* ---- [1] Hàm thuần: addCapped, rate, combatBurstWindow, bySkill ---- */
const addCapped=(value,amount,cap)=>Math.min(value+amount,cap);
const incCapped=value=>Math.min(value+1,COUNT_CAP);
const cappedDamage=amount=>Math.min(amount,EVENT_DAMAGE_CAP);
const rate=(damage,ms)=>ms>0?damage*1000/ms:null;

export function call_KVPV_COMBAT_METRICS_create(...args){const target=globalThis["KVPV_COMBAT_METRICS"];const fn=globalThis["KVPV_COMBAT_METRICS"]?.["create"];if(typeof fn!=='function')throw Error("KVPV_COMBAT_METRICS.create is not available");return Reflect.apply(fn,target,args);}

export function combatBurstWindow(s,windowMs=BURST_WINDOW_MS){
  const spanMs=Number.isSafeInteger(windowMs)&&windowMs>0?windowMs:BURST_WINDOW_MS;
  const start=Number(s?.startedAt),end=Number(s?.endedAt??Date.now());
  if(!Number.isFinite(start)||!Number.isFinite(end))return null;
  const cutoff=start+spanMs;
  const elapsedMs=Math.max(0,Math.min(end-start,spanMs));
  const bySkill={};
  const rowFor=id=>bySkill[id]??(bySkill[id]={id,casts:0,hits:0,matchedDamage:0});
  let casts=0,matchedDamage=0;
  if(Array.isArray(s?.damageEvents)){
    for(const event of s.damageEvents){
      const at=Number(event?.at);
      if(!Number.isFinite(at)||at<start||at>=cutoff)continue;
      const id=Number(event?.id),damage=Number(event?.damage);
      if(!Number.isSafeInteger(id)||!Number.isFinite(damage)||damage<=0)continue;
      const amount=cappedDamage(damage),row=rowFor(id);
      matchedDamage=addCapped(matchedDamage,amount,DAMAGE_CAP);
      row.hits=incCapped(row.hits);
      row.matchedDamage=addCapped(row.matchedDamage,amount,DAMAGE_CAP);
    }
  }
  if(Array.isArray(s?.castEvents)){
    for(const cast of s.castEvents){
      const at=Number(cast?.at);
      if(!Number.isFinite(at)||at<start||at>=cutoff)continue;
      casts+=1;
      const id=Number(cast?.id);
      if(Number.isSafeInteger(id)){
        const row=rowFor(id);
        row.casts=incCapped(row.casts);
      }
    }
  }
  return {windowMs:spanMs,elapsedMs,complete:end>=cutoff,casts,matchedDamage,
    matchedDps:rate(matchedDamage,elapsedMs),bySkill:Object.values(bySkill)};
}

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
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_create_1};
export {__esmLocal2 as local_at_2};
export {__esmLocal3 as local_group_3};
export {__esmLocal4 as local_rate_4};
export {__esmLocal5 as local_finishAnimation_5};
export {__esmLocal6 as local_charge_6};
export {__esmLocal7 as local_row_7};
export {__esmLocal8 as local_snapshot_8};
export {__esmLocal9 as local_anonymous_16_41_9};
export {__esmLocal10 as local_anonymous_17_46_10};
export {__esmLocal11 as local_anonymous_18_71_11};
export {__esmLocal12 as local_anonymous_18_106_12};
export {__esmLocal13 as local_anonymous_18_147_13};
export {__esmLocal14 as local_anonymous_18_203_14};
export {__esmLocal15 as local_anonymous_18_232_15};
export {__esmLocal16 as local_anonymous_18_308_16};
export {__esmLocal17 as local_anonymous_18_352_17};
export {__esmLocal18 as local_anonymous_19_40_18};
export {__esmLocal19 as local_anonymous_22_175_19};
export {__esmLocal20 as local_anonymous_23_362_20};
export {__esmLocal21 as local_close_21};
export {__esmLocal22 as local_open_22};
export {__esmLocal23 as local_state_23};
export {__esmLocal24 as local_cast_24};
export {__esmLocal25 as local_result_25};
export {__esmLocal26 as local_resume_26};
export {__esmLocal27 as local_report_27};
/* ---- [2] initialize: thu thập số liệu combat ---- */
export function initialize(){
  (__captureESMFunction((__esmLocal0=(() => {
    window.KVPV_COMBAT_METRICS=Object.freeze({create(){
      __esmLocal1=__captureESMMethod(this,"create","init");

      let active=null,completedClone=null;
      const completed=[],groupCache=new Map();
      const at=__captureESMFunction((__esmLocal2=(()=>Date.now())),"at");
      const group=__captureESMFunction((__esmLocal3=(id=>{
        let g=groupCache.get(id);
        if(g===undefined){
          const catalog=globalThis.KVPV_SKILL_CATALOG;
          g=catalog?.isBasic?.(id)?'basic':catalog?.isActive?.(id)?'tuyetHoc':'other';
          // Only cache once the catalog exists: caching 'other' before it
          // loads would stick for the whole encounter.
          if(catalog&&groupCache.size<MAX_GROUP_CACHE)groupCache.set(id,g);
        }
        return g;
      })),"group");
      __esmLocal4=__captureESMFunction(rate,"rate");

      function finishAnimation(now,interrupted=false){
        const wait=active?.animation;
        if(!wait)return;
        const r=active.skills.get(wait.id),duration=Math.max(0,now-wait.startedAt);
        if(r){
          r.animationWaitMs=addCapped(r.animationWaitMs,Math.min(duration,DAY_MS),TIME_CAP);
          r.animationWaitEpisodes=incCapped(r.animationWaitEpisodes);
          if(duration>r.animationWaitMaxMs)r.animationWaitMaxMs=duration;
        }
        if(interrupted)active.animationCensored=incCapped(active.animationCensored);
        active.animation=null;
      }
      __esmLocal5=finishAnimation;

      function charge(now){
        if(!active)return;
        const delta=Math.min(Math.max(0,now-active.updatedAt),DAY_MS);
        active.timeMs[active.state]=addCapped(active.timeMs[active.state]||0,delta,TIME_CAP);
        if(active.eligible)active.attackWindowMs=addCapped(active.attackWindowMs,delta,TIME_CAP);
        active.updatedAt=now;
      }
      __esmLocal6=charge;

      function row(id){
        if(!active)return null;
        let r=active.skills.get(id);
        if(!r&&active.skills.size<MAX_SKILLS){
          r={id,attempts:0,hits:0,matchedDamage:0,unconfirmed:0,interrupted:0,lastPaceMs:null,
            animationWaitMs:0,animationWaitEpisodes:0,animationWaitMaxMs:0};
          active.skills.set(id,r);
        }
        return r;
      }
      __esmLocal7=row;

      function burstRow(id){
        let brow=active.burst.bySkill.get(id);
        if(!brow){
          brow={id,casts:0,hits:0,matchedDamage:0};
          active.burst.bySkill.set(id,brow);
        }
        return brow;
      }

      function snapshot(s,now){
        const isActive=s===active,end=s.endedAt??now;
        const deltaMs=isActive?Math.min(Math.max(0,now-s.updatedAt),DAY_MS):0;
        const timeMs={...s.timeMs};
        if(isActive)timeMs[s.state]=addCapped(timeMs[s.state]||0,deltaMs,TIME_CAP);
        const elapsedMs=Math.min(Math.max(0,end-s.startedAt),TIME_CAP);
        const attackWindowMs=Math.min(s.attackWindowMs+(isActive&&s.eligible?deltaMs:0),TIME_CAP);
        const windowMs=Math.min(ROLLING_WINDOW_MS,elapsedMs);
        const pending=new Map(),rolling=new Map(),rollingGroup={basic:0,tuyetHoc:0,other:0};
        let recentDamage=0;
        for(const id of s.pending.values())pending.set(id,incCapped(pending.get(id)||0));
        const rollingCutoff=end-ROLLING_WINDOW_MS;
        for(const e of s.damageEvents){
          if(e.at<=rollingCutoff||e.at>end)continue;
          const amount=cappedDamage(e.damage),g=group(e.id);
          recentDamage=addCapped(recentDamage,amount,DAMAGE_CAP);
          rolling.set(e.id,addCapped(rolling.get(e.id)||0,amount,DAMAGE_CAP));
          rollingGroup[g]=addCapped(rollingGroup[g],amount,DAMAGE_CAP);
        }
        const animation=isActive?s.animation:null;
        const animationOngoingMs=animation?Math.min(Math.max(0,now-animation.startedAt),DAY_MS):0;
        const skills=[...s.skills.values()].map(__captureESMFunction((__esmLocal10=(r=>{
          const ongoingMs=animation?.id===r.id?animationOngoingMs:0;
          return {...r,
            animationWaitMs:addCapped(r.animationWaitMs,ongoingMs,TIME_CAP),
            animationWaitOngoingMs:ongoingMs,
            animationWaitAverageMs:r.animationWaitEpisodes?r.animationWaitMs/r.animationWaitEpisodes:null,
            group:group(r.id),
            pending:pending.get(r.id)||0,
            matchedDps:rate(r.matchedDamage,elapsedMs),
            attackWindowContributionDps:rate(r.matchedDamage,attackWindowMs),
            rolling10sMatchedDps:rate(rolling.get(r.id)||0,windowMs),
            averageMatchedDamage:r.hits?r.matchedDamage/r.hits:null,
            confirmationRate:r.hits+r.unconfirmed>0?r.hits/(r.hits+r.unconfirmed):null};
        })),""));
        const emptyTotals=()=>({matchedDamage:0,hits:0,attempts:0});
        const groupTotals={basic:emptyTotals(),tuyetHoc:emptyTotals(),other:emptyTotals()};
        let matchedDamage=0;
        for(const r of skills){
          const t=groupTotals[r.group];
          t.matchedDamage=addCapped(t.matchedDamage,r.matchedDamage,DAMAGE_CAP);
          t.hits=addCapped(t.hits,r.hits,COUNT_CAP);
          t.attempts=addCapped(t.attempts,r.attempts,COUNT_CAP);
          matchedDamage=addCapped(matchedDamage,r.matchedDamage,DAMAGE_CAP);
        }
        const groups={};
        for(const key of GROUP_KEYS){
          const t=groupTotals[key];
          groups[key]={matchedDamage:t.matchedDamage,hits:t.hits,attempts:t.attempts,
            matchedDps:rate(t.matchedDamage,elapsedMs),
            attackWindowContributionDps:rate(t.matchedDamage,attackWindowMs),
            rolling10sMatchedDps:rate(rollingGroup[key],windowMs)};
        }
        const burstElapsedMs=Math.max(0,Math.min(elapsedMs,BURST_WINDOW_MS));
        return {key:s.key,bossId:s.bossId,occ:s.occ,scene:s.scene,startedAt:s.startedAt,endedAt:s.endedAt,reason:s.reason,
          bossName:s.bossName??'',actor:s.actor??null,elapsedMs,attackWindowMs,state:s.state,timeMs,recoveryResumes:s.resumes,
          summary:{matchedDamage,matchedDps:rate(matchedDamage,elapsedMs),
            attackWindowContributionDps:rate(matchedDamage,attackWindowMs),
            rolling10sMatchedDps:rate(recentDamage,windowMs),rollingWindowMs:windowMs,
            rollingBufferTruncated:s.rollingTruncated},
          groups,
          burst30s:s.burst?{windowMs:BURST_WINDOW_MS,elapsedMs:burstElapsedMs,complete:elapsedMs>=BURST_WINDOW_MS,
            casts:s.burst.casts,matchedDamage:s.burst.matchedDamage,
            matchedDps:rate(s.burst.matchedDamage,burstElapsedMs),
            bySkill:[...s.burst.bySkill.values()].map(r=>({...r}))}:combatBurstWindow(s),
          animationAttribution:ANIMATION_ATTRIBUTION,animationCensored:s.animationCensored,
          paceMs:s.paceMs,paceReason:s.paceReason,
          paceHistory:s.paceHistory.map(__captureESMFunction((__esmLocal20=(x=>({...x}))),"")),
          skills};
      }
      __esmLocal8=snapshot;

      function close(reason='target_changed'){
        if(!active)return;
        const now=at();
        charge(now);
        finishAnimation(now,true);
        for(const id of active.pending.values()){
          const r=active.skills.get(id);
          if(r)r.interrupted=incCapped(r.interrupted);
        }
        active.pending.clear();
        active.endedAt=now;
        active.reason=reason;
        completed.push(snapshot(active,now));
        if(completed.length>MAX_COMPLETED)completed.shift();
        completedClone=null;
        active=null;
      }
      __esmLocal21=close;

      return Object.freeze({
        open(info){
          __esmLocal22=__captureESMMethod(this,"open","init");
          if(active&&active.key===info?.key)return;
          close();
          const now=at();
          active={...info,startedAt:now,endedAt:null,reason:'active',lastCastId:null,
            animation:null,animationCensored:0,updatedAt:now,state:'initializing',timeMs:{},
            attackWindowMs:0,eligible:false,damageEvents:[],castEvents:[],rollingTruncated:false,
            skills:new Map(),pending:new Map(),resumes:0,paceMs:null,paceReason:null,paceHistory:[],
            burst:{casts:0,matchedDamage:0,bySkill:new Map()}};
        },
        close,
        state(reason,phase,pace,paceReason){
          __esmLocal23=__captureESMMethod(this,"state","init");
          if(!active)return;
          const now=at();
          charge(now);
          active.state=phase==='RETREAT'?'recovery':phase==='DODGE'?'dodge':phase==='KITE'?'kite':
            REASON_STATES.get(reason)??(POSITIONING_RE.test(reason)?'positioning':reason);
          const animationId=phase==='FIGHT'&&active.state==='waiting_native_animation'?active.lastCastId:null;
          if(active.animation&&active.animation.id!==animationId)finishAnimation(now,phase!=='FIGHT');
          if(animationId!==null&&!active.animation)active.animation={id:animationId,startedAt:now};
          active.eligible=phase==='FIGHT'&&COMBAT_STATES.has(active.state);
          const paceReasonOrNull=paceReason??null;
          if(active.paceMs!==pace||active.paceReason!==paceReasonOrNull){
            active.paceHistory.push({at:now,paceMs:pace,reason:paceReasonOrNull});
            if(active.paceHistory.length>MAX_PACE_HISTORY)active.paceHistory.shift();
          }
          active.paceMs=pace;
          active.paceReason=paceReasonOrNull;
        },
        cast(serial,id,pace){
          __esmLocal24=__captureESMMethod(this,"cast","init");
          const r=row(id);
          if(!r)return;
          const now=at();
          finishAnimation(now,true);
          active.lastCastId=id;
          r.attempts=incCapped(r.attempts);
          r.lastPaceMs=pace;
          active.castEvents.push({id,at:now});
          // Chunk evict: shift() memmoved 255/cast (bench 500k: 389ms -> 78ms).
          if(active.castEvents.length>MAX_CAST_EVENTS)active.castEvents.splice(0,64);
          if(now<active.startedAt+BURST_WINDOW_MS){
            active.burst.casts=incCapped(active.burst.casts);
            const brow=burstRow(id);
            brow.casts=incCapped(brow.casts);
          }
          if(active.pending.size>=MAX_PENDING){
            const [oldSerial,oldId]=active.pending.entries().next().value;
            const orow=active.skills.get(oldId);
            if(orow)orow.interrupted=incCapped(orow.interrupted);
            active.pending.delete(oldSerial);
          }
          active.pending.set(serial,id);
        },
        result(serial,hit,damage=0,interrupted=false){
          __esmLocal25=__captureESMMethod(this,"result","init");
          if(!active?.pending.has(serial))return;
          const id=active.pending.get(serial);
          active.pending.delete(serial);
          const r=active.skills.get(id);
          if(!r)return;
          if(!hit){
            if(interrupted)r.interrupted=incCapped(r.interrupted);
            else r.unconfirmed=incCapped(r.unconfirmed);
            return;
          }
          const rawDamage=Number(damage);
          const amount=Number.isFinite(rawDamage)&&rawDamage>0?cappedDamage(rawDamage):0;
          r.hits=incCapped(r.hits);
          if(amount<=0)return;
          r.matchedDamage=addCapped(r.matchedDamage,amount,DAMAGE_CAP);
          const now=at(),ev=active.damageEvents;
          ev.push({id,damage:amount,at:now});
          if(now<active.startedAt+BURST_WINDOW_MS){
            active.burst.matchedDamage=addCapped(active.burst.matchedDamage,amount,DAMAGE_CAP);
            const brow=burstRow(id);
            brow.hits=incCapped(brow.hits);
            brow.matchedDamage=addCapped(brow.matchedDamage,amount,DAMAGE_CAP);
          }
          let drop=0;
          while(drop<ev.length&&ev[drop].at<=now-BURST_WINDOW_MS)drop++;
          if(ev.length-drop>MAX_DAMAGE_EVENTS){
            drop=ev.length-MAX_DAMAGE_EVENTS;
            active.rollingTruncated=true;
          }
          if(drop)ev.splice(0,drop);
        },
        resume(){
          __esmLocal26=__captureESMMethod(this,"resume","init");
          if(active)active.resumes=incCapped(active.resumes);
        },
        report(){
          __esmLocal27=__captureESMMethod(this,"report","init");
          return {current:active?snapshot(active,at()):null,
            completed:completedClone??(completedClone=JSON.parse(JSON.stringify(completed))),
            limits:{completedBosses:MAX_COMPLETED,skillsPerBoss:MAX_SKILLS,pendingCasts:MAX_PENDING,
              rollingDamageEvents:MAX_DAMAGE_EVENTS,burstWindowMs:BURST_WINDOW_MS,burstCastEvents:MAX_CAST_EVENTS},
            interpretation:INTERPRETATION};
        },
      });
    }});
  })),""))();
}
export {getKVPV_COMBAT_METRICS} from '../api.mjs';
/* ---- [3] api công khai ---- */
export const api=Object.freeze({
  get KVPV_COMBAT_METRICS(){return globalThis.KVPV_COMBAT_METRICS;},
});
