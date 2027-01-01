/* ===== KVPV SRC =====
 * Ưu tiên sự kiện lớn. KVPV_EVENT_PRIORITY.
 * Thứ tự khi nhiều event cùng mở: cột `priority` của EVENT_SCHEDULE (số nhỏ = quan trọng hơn), `end` chỉ tie-break; event chưa mở thì xếp theo giờ bắt đầu gần nhất. `hold().priority` cho biết event đang giữ cảnh nặng bao nhiêu.
 * hold() khi lịch gốc đang trong cửa đặt chỗ, gồm 5 phút trước giờ mở, và các khóa tay: tiên ma, tiên duyên tác chiến, chiến đội, tranh bá tứ phương, diệt thổ hào.
 * Thoát gốc thất bại thì chỉ trả cờ stage-auto khi còn cùng cảnh, cùng actor, đúng preference daily cũ, và người chơi không đụng tay ở giữa.
 * Không bịa RPC hoàn thành. Tranh Bá và Chiến Đội chưa có nút vào gốc đã kiểm thì hold chỉ là nhắc, không tự vào.
 * Vào được khi đã kiểm: Tiên Ma, Diệt Thổ Hào 2411/2412, Tiên Duyên qua KVPV_TIEN_DUYEN_DAI_CHIEN.start().
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Cấu hình C + trạng thái S + ENTRY
 *   2. RPC / trạng thái công thành + cờ ưu tiên
 *   3. Ghi lịch sử + hủy (note, unwatch, watch, cancel)
 *   4. Chờ cổng (guardPending, manualReservation, verifiedUnlock)
 *   5. Hoạt động đang quan sát (observedCache, observedActivities)
 *   6. Giữ sự kiện (chooseReservation, hold)
 *   7. Nhường stage (yieldStage, resumeIfSafe, owner, restorePausedAuto)
 *   8. Vào sự kiện (insideEventMap, entryPlan, resetEntry, enterOpening)
 *   9. tick / start / stop / status / canStageNow
 *   10. KVPV_EVENT_PRIORITY
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_FAR_SCOPE as __getKVPV4,getKVPV_V1 as __getKVPV7} from '../api.mjs';
export function call_KVPV_EVENT_PRIORITY_hold(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["hold"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.hold is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY_yieldStage(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["yieldStage"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.yieldStage is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY_tick(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY_start(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY_stop(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY_status(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENT_PRIORITY__handoff(...args){const target=globalThis["KVPV_EVENT_PRIORITY"];const fn=globalThis["KVPV_EVENT_PRIORITY"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_EVENT_PRIORITY._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_scene_3};
export {__esmLocal4 as local_currentMap_4};
export {__esmLocal5 as local_stageMap_5};
export {__esmLocal6 as local_note_6};
export {__esmLocal7 as local_input_7};
export {__esmLocal8 as local_unwatch_8};
export {__esmLocal9 as local_watch_9};
export {__esmLocal10 as local_cancel_10};
export {__esmLocal11 as local_sameStage_11};
export {__esmLocal12 as local_guardPending_12};
export {__esmLocal13 as local_manualReservation_13};
export {__esmLocal14 as local_eligible_14};
export {__esmLocal15 as local_anonymous_81_34_15};
export {__esmLocal16 as local_anonymous_82_34_16};
export {__esmLocal17 as local_anonymous_83_13_17};
export {__esmLocal18 as local_anonymous_84_11_18};
export {__esmLocal19 as local_observedActivities_19};
export {__esmLocal20 as local_anonymous_92_35_20};
export {__esmLocal21 as local_anonymous_92_70_21};
export {__esmLocal22 as local_chooseReservation_22};
export {__esmLocal23 as local_hold_23};
export {__esmLocal24 as local_yieldStage_24};
export {__esmLocal25 as local_resumeIfSafe_25};
export {__esmLocal26 as local_tick_26};
export {__esmLocal27 as local_start_27};
export {__esmLocal28 as local_stop_28};
export {__esmLocal29 as local_status_29};
export {__esmLocal30 as local_anonymous_193_65_30};
export {__esmLocal31 as local__handoff_31};
export function initialize(){
/* Timed event owns the stage only while the native event reservation is actionable.
 * If native exit fails, restore the paused stage-auto flag only in the same scene,
 * with the same actor, original Daily preference, and no user input in between.
 * No RPC, dungeon re-entry, quest start, or fabricated completion is used.
 */
(__captureESMFunction((__esmLocal0=(() => {
'use strict';
const W=window,NS=W.KVPV||(W.KVPV={}),old=__getKVPV3(),carry=old?._handoff?.();
old?.stop?.('reload');
const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;
// Only manually attended large events verified in the existing Daily schedule.
// This is a scene reservation, NOT an event-entry executor or a reward request.
/* ---- [1] Cấu hình C + trạng thái S + ENTRY ---- */
const C={enabled:true,pollMs:1000,cacheMs:1000,exitRetryMs:3000,exitStageForEvent:true,
 manualLeadMinutes:same?(carry?.manualLeadMinutes??5):5,
 manualPriorityKeys:{
   tien_ma:true,tien_duyen_tac_chien:true,chien_doi:true,tranh_ba_tu_phuong:true,tam_tien:true,
   // ho_tong (Abigail 2027-01-01 "không tự hộ tống"): escort start requires an
   // idle common-scene context; without this reservation the daily quick job
   // ran straight through the x2 window and isIdle() never passed. Entry is
   // owned by 05-event-manager (escortFairy), 62 only reserves the stage.
   ...(same&&carry?.manualPriorityKeys?carry.manualPriorityKeys:{}),
   diet_tho_hao:true,dua_thuyen:true,kiem_khieu_quan_hung:true,ho_tong:true
 }};
const S={timer:null,cachedAt:0,hold:null,lastHoldKey:'',paused:same?(carry.paused||0):0,
  resumed:same?(carry.resumed||0):0,exitRequests:same?(carry.exitRequests||0):0,
  pending:same?(carry.pending||null):null,pausedAuto:same?(carry.pausedAuto||null):null,watching:false,deferredKey:'',
  lastExitAt:same?(carry.lastExitAt||0):0,lastExitKey:same?(carry.lastExitKey||''):'',
  entry:same&&carry?.entry?{...carry.entry}:null,confirmedEvents:same?(carry.confirmedEvents||0):0,
  reason:'waiting',lastError:'',history:same?(carry.history||[]).slice(-60):[]};
// Punctual entry policy. A timed event is a hard deadline: the old 30 s ACK
// wait plus 15 s/30 s backoff and a 3-attempt cap could burn two minutes and then
// give up while the window was still open. Now the ACK is short, retries are
// sub-second, the backoff is capped, and the only real stop is the window end.
const ENTRY={maxAttempts:40,retryMs:1500,retryMaxMs:60000,ackTimeoutMs:15000}; // scene load often >4s; cap is real, then 1 slow retry/min
// Event windows follow the server clock when it is available, so a PC clock that
// is a minute off cannot make entry late (or early and rejected).
function serverMs(){
 const sv=Number(W._Sa?.svrTime);
 if(Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-Date.now())<=12*3600000)return sv;
 return Date.now();
}
const owned=__captureESMFunction((__esmLocal1=(()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
const model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Co?._Mo?.ins)),"model");
const scene=__captureESMFunction((__esmLocal3=(()=>W._Ba?._$a)),"scene");
const currentMap=__captureESMFunction((__esmLocal4=(()=>Number(scene()?._yo?.ins?.intoSce?.[0]))),"currentMap");
const stageMap=__captureESMFunction((__esmLocal5=(()=>Number(W._ft?._h$?.ins?.getCfgByLv?.(model()?.curLv)?.[0]))),"stageMap");
// Verified Sa Thành path from the checked-in client: rqEtScene(3101/3102)
// behind fc 874, scene-state type 65 and the Dcs model's round/join/cooldown.
// Read-only: this never sends a request itself.
/* ---- [2] RPC / trạng thái công thành + cờ ưu tiên ---- */
const siegeRpc=()=>W._Ba?._sst?._Cht?.inst;
function siegeState(){
 const row=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(65);
 const start=Number(row?.[4]),end=Number(row?.[5]),t=Number(W._Sa?.svrTime);
 const stateOk=Array.isArray(row)&&Number(row[0])===65&&Number.isFinite(start)&&
  Number.isFinite(end)&&Number.isFinite(t)&&t>start&&t<end;
 const boundary=Number(W._ft?._gY?.ins?.getCfgById?.(243800)?.[2]?.[0]);
 const phaseMs=Number.isFinite(boundary)&&boundary>=0?boundary*1000:300000;
 const phase=stateOk?(t>start+phaseMs?2:1):0;
 const m=W._Ba?._j6?.__vt?.ins;
 const unlock=typeof W._rka!=='undefined'&&W._rka?.inst?.getFcIsOpen?.(874)===true;
 const next=Number(m?.nxtEnterTime);
 const joinTag=m?.joinTag;
 const haveRound=m?.isHaveRound;
 const ready=stateOk&&unlock&&typeof siegeRpc()?.rqEtScene==='function';
 const enterable=ready&&!!m&&(Number.isFinite(next)?t>=next:true)&&
  (phase===1||(phase===2&&haveRound===true&&joinTag!==true));
 return {ready,enterable,phase,start,end,time:t,next,joinTag,haveRound,
  map:phase===2?3102:3101,modelFound:!!m,unlock,
  signature:`${Number(row?.[2])}|${start}|${end}|${phase}|${String(joinTag)}|${String(haveRound)}`};
}
// Boss maps with no verified event exit must keep farming. A timed reservation
// cannot be entered from here, so yielding combat would only freeze the actor.
// Thiên Quan keeps its original event-yield path: deferring it suppressed the
// hold seen by 11-auto-tianquan and let stage-auto press during an event.
const BOSS_DEFER_KINDS=Object.freeze(['LINH'+'_LUNG','PHU'+'_VAN','TRU'+'_TIEN','EXPEDITION']);
function deferInBossScope(){
 const scope=__getKVPV4()?.status?.();
 return (scope?.inside===true||!!scope?.physical)&&BOSS_DEFER_KINDS.includes(scope.effectiveKind??scope.kind);
}
const FAR_BOSS_KINDS=Object.freeze(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
// Big timed events (Abigail, 2026-12-20: "sự kiện lớn phải ưu tiên hàng
// đầu, hơn cả train"): EVENT_SCHEDULE priority 1-9 (priority 20 rows are
// notices/long windows) plus the manual priority list. A big event is
// never deferred behind far-ring train/farm: hold() stays up inside
// Linh Lung/Phù Văn/Thiên Quan and yieldStage() exits the train map so
// entry lands on time. Safety/manual-off/dead/spend halts still win.
function isBigEvent(r){
 return !!r&&(C.manualPriorityKeys?.[r.key]===true||
  (Number.isInteger(Number(r.priority))&&Number(r.priority)>=1&&Number(r.priority)<=9));
}
function farBossInside(){
 const scope=__getKVPV4()?.status?.();
 return scope?.inside===true&&FAR_BOSS_KINDS.includes(scope.kind);
}
/* ---- [3] Ghi lịch sử + hủy (note, unwatch, watch, cancel) ---- */
function note(kind,detail){S.history.push({at:Date.now(),kind,detail:String(detail||'').slice(0,150)});if(S.history.length>60)S.history.shift();}
__esmLocal6=note;

function input(e){if(e?.isTrusted===true&&S.pending)cancel('user_input');}
__esmLocal7=input;

function unwatch(){if(!S.watching)return;for(const type of ['pointerdown','keydown','touchstart','click'])W.removeEventListener(type,input,true);S.watching=false;}
__esmLocal8=unwatch;

function watch(){
 if(S.watching)return true;
 if(typeof W.addEventListener!=='function'||typeof W.removeEventListener!=='function')return false;
 for(const type of ['pointerdown','keydown','touchstart','click'])W.addEventListener(type,input,true);
 S.watching=true;return true;
}
__esmLocal9=watch;

function cancel(reason){
 if(S.pending){S.pending=null;note('stage_resume_cancelled',reason);}
 unwatch();S.reason=reason;
}
__esmLocal10=cancel;

function sameStage(p){
 return scene()?.SceneUtil?.isCommonScene===false&&
 Number.isSafeInteger(p?.map)&&p.map>0&&currentMap()===p.map&&stageMap()===p.map;
}
__esmLocal11=sameStage;

/* ---- [4] Chờ cổng (guardPending, manualReservation, verifiedUnlock) ---- */
function guardPending(){
 const p=S.pending;if(!p)return false;
 if(!owned()){cancel('actor_changed');return false;}
 if(__getKVPV2()?.manual===true){cancel('manual_entry_policy');return false;}
 if(__getKVPV1()?.config?.enableTuVuot!==true){cancel('stage_preference_disabled');return false;}
 if(W._Ba?._rJ?._O$?.ins?.isDead===true){cancel('actor_dead');return false;}
 if(!sameStage(p)){cancel('stage_changed_or_exited');return false;}
 if(model()?.auto!==false){cancel('stage_auto_changed_elsewhere');return false;}
 if(!S.watching&&!watch()){cancel('cannot_monitor_manual_input');return false;}
 return true;
}
__esmLocal12=guardPending;

// Use Daily's authoritative read-only event calendar. Never fabricate event
// windows or treat schedule-only entries as executable automatic actions.
function manualReservation(daily){
 if(daily?.config?.enableEventSchedule===false||typeof daily?.lichData!=='function')return null;
 const calendar=daily.lichData();
 if(!calendar||!Array.isArray(calendar.active)||!Array.isArray(calendar.upcoming))return null;
 const lead=Math.max(0,Math.min(10,Number(C.manualLeadMinutes)||0));
 const wallMinute=serverMs()/60000+420; // VN is UTC+7, no DST; Daily uses VN wall-clock minutes.
 const eligible=__captureESMFunction((__esmLocal14=((e,phase)=>{
  // diet_tho_hao is action:'auto' in the schedule but has no timeline lead,
  // so the timeline never reserves it; 62 owns its verified entry, therefore
  // this layer must still reserve/yield for it or farm/stage never leaves and
  // the fallback module waits for a common scene for the whole window.
  if(!e||(e.action==='auto'&&e.key!=='diet_tho_hao'&&e.key!=='dua_thuyen'))return null;
  // `unlock` is descriptive for mature servers, not a hard calendar veto.
  // Sa Thành is the one unlock event with a verified native entry path, so
  // allow it only when the live server state already reports it enterable.
  const verifiedUnlock=(e.key==='sa_thanh'&&siegeState().enterable===true)||
   // Quiz (Tam Tien Van Dao) has a verified auto-entry in 60-quiz-auto;
   // reserve the stage when the native copy state reports it open so daily
   // work yields before the 19:00 window instead of blocking autoJoin.
   (e.key==='tam_tien'&&Number(globalThis._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(69)?.[2])===2)||
   // Kiếm Khiếu entry is owned by 71-kiem-khieu, which waits for idle daily +
   // common scene; reserve only when its native model reports the open
   // elimination phase (state[7] truthy, stageStat 0), never on unlock text.
   (e.key==='kiem_khieu_quan_hung'&&!!globalThis._Ba?._T_t?._k_t?.ins?.getSceneState1?.()?.[7]&&Number(globalThis._Ba?._T_t?._k_t?.ins?.stageStat)===0);
  if(e.unlock&&!verifiedUnlock)return null;
  // Only entries from Daily's authoritative calendar can reserve the stage.
  const known=C.manualPriorityKeys?.[e.key]===true||verifiedUnlock;
  const highPriority=Number.isInteger(e.priority)&&e.priority>=1&&e.priority<=9;
  // Having a `time` string is not enough. Ordinary boss maps (Thien Quan,
  // Linh Lung, Phu Van, Than Thu) are scheduled too; treating every timed
  // entry as a manual event made yieldStage() call exitDungeon on the very
  // map the user was farming. Only the explicit priority list may reserve
  // the stage, plus genuinely high-priority events already open.
  if(!known&&!highPriority)return null;
  const start=Number(e.start),end=Number(e.end);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null;
  const until=start-wallMinute;
  if(phase==='opening' ? !(wallMinute>=start&&wallMinute<end) : !(until>0&&until<=lead))return null;
  return {key:e.key,name:e.name||e.key,phase,time:e.time,end,priority:Number.isFinite(e.priority)?Number(e.priority):Number.MAX_SAFE_INTEGER,
   minutesUntil:Math.max(0,until),requiresManualEntry:true,mode:'manual'};
 })),"eligible");
 const active=calendar.active.map(__captureESMFunction((__esmLocal15=(e=>eligible(e,'opening'))),"")).filter(Boolean);
 const next=calendar.upcoming.map(__captureESMFunction((__esmLocal16=(e=>eligible(e,'upcoming'))),"")).filter(Boolean);
 // Among events that are already open, the EVENT_SCHEDULE priority decides
 // (lower = more important). "Ends soonest" only breaks ties now. Upcoming
 // manual events still sort by deadline: missing a window is worse than doing
 // a less important one first.
 active.sort(__captureESMFunction((__esmLocal17=((a,b)=>a.priority-b.priority||a.end-b.end||a.key.localeCompare(b.key))),""));
 next.sort(__captureESMFunction((__esmLocal18=((a,b)=>a.minutesUntil-b.minutesUntil||a.priority-b.priority||a.key.localeCompare(b.key))),""));
 return active[0]||next[0]||null;
}
__esmLocal13=manualReservation;

/* ---- [5] Hoạt động đang quan sát (observedCache, observedActivities) ---- */
let observedCache={at:0,value:[]};
function observedActivities(){
 if(Date.now()-observedCache.at<1000)return observedCache.value;
 const daily=__getKVPV1();
 if(typeof daily?.lichData!=='function')return [];
 try{
  const c=daily.lichData(),active=Array.isArray(c?.active)?c.active:[];
  const value=active.slice(0,20).filter(__captureESMFunction((__esmLocal20=(e=>e&&typeof e.key==='string')),"")).map(__captureESMFunction((__esmLocal21=(e=>({
   key:e.key,name:String(e.name||e.key),action:e.action||'notice',
   priority:Number.isFinite(e.priority)?Number(e.priority):null,
   state:'calendar_active',autoEntryConfirmed:e.action==='auto'
  }))),""));
  observedCache={at:Date.now(),value};return value;
 }catch(_){return [];}
}
__esmLocal19=observedActivities;

function chooseReservation(auto,manual){
 if(!manual)return auto;
 if(!auto)return manual;
 if(manual.phase==='opening'&&auto.phase!=='opening')return manual;
 if(auto.phase==='opening'&&manual.phase!=='opening')return auto;
 // Same phase (usually both 'opening', minutesUntil=0): EVENT_SCHEDULE
 // priority (lower = more important) decides, then nearest deadline.
 const ap=Number(auto.priority),mp=Number(manual.priority);
 const pa=Number.isFinite(ap)?ap:999,pb=Number.isFinite(mp)?mp:999;
 if(pa!==pb)return pa<pb?auto:manual;
 const au=Number(auto.minutesUntil),mu=Number(manual.minutesUntil);
 if(Number.isFinite(au)&&Number.isFinite(mu)&&au!==mu)return au<mu?auto:manual;
 return auto;
}
__esmLocal22=chooseReservation;

// INVARIANT: hold() returns `null` or an object {key,name,phase,time,end,...}.
// It NEVER returns `true`. Any caller writing `hold()===true` or `hold()!==true`
// is dead: the first is always false, the second always true. Ten such gates
// existed across 02/08/09/38/73/79 and none of them ever fired, which is why
// timed events kept losing the stage. Compare by truthiness or `!=null`.
/* ---- [6] Giữ sự kiện (chooseReservation, hold) ---- */
// Reservation-only notices have no verified entry path (enterOpening returns
// reservation_only_no_verified_entry). They may veto a new stage entry, but
// must never evict a running stage: there is nothing to enter.
const RESERVATION_ONLY_KEYS=new Set(['tranh_ba_tu_phuong','chien_doi']);
// Thiên Quan keeps its 310 ring through every event window (Abigail
// 2026-12-29): the hold still vetoes new entries elsewhere, but it never
// yields, stops, or exits TQ. Cheap far-scope read first, TQ scope fallback.
// Unbounded TQ stay latch (Abigail 2026-12-30 "không giới hạn"): once the
// actor was verified inside TQ with TQ auto requested, tqStay() stays true
// across death-respawn / common-scene transitions until TQ auto is stopped.
// Prevents bossnhom / timed-event dispatch from evicting the actor mid re-entry.
let tqStayLatched=false;
function tqInside(){
 try{
  const fs=__getKVPV4(),s=fs?.statusLite?.()??fs?.status?.();
  if(s&&[s.kind,s.effectiveKind,s.physical].includes('THIEN'+'_QUAN')&&(s.inside===true||!!s.physical))return true;
 }catch(_){}
 try{return W.KVPV_TQ_SCOPE?.status?.()?.inside===true;}catch(_){return false;}
}
function tqStay(){
 // 19:00-22:00 VN (Abigail 2026-12-30): Tự Vượt yields the whole evening
 // big-event block, so the TQ stay latch must not keep the actor parked in
 // TQ against the events nor block daily/event entry. Latch is cleared so
 // it re-arms only after 22:00 when TQ auto enters again.
 if(eveningEventYield()){tqStayLatched=false;return false;}
 const inside=tqInside();
 let requested=false;
 try{requested=(W.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??W.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested===true;}catch(_){}
 if(inside&&requested)tqStayLatched=true;
 if(!requested)tqStayLatched=false;
 return inside||tqStayLatched;
}
// A hold may preempt a running stage only once the window is actually open
// and an entry path exists. A lead-time 'upcoming' reservation must not stop
// combat or exit a stage (live 2026-12-29 21:25: tientuyen's 5-minute lead
// yielded TQ before the window opened and left the actor idle/defenseless).
function canYield(event=hold()){
 if(!event||event.phase!=='opening')return false;
 if(tqStay())return false;
 return !RESERVATION_ONLY_KEYS.has(event.key);
}
function hold(){
 if(!C.enabled||!owned()||__getKVPV2()?.manual===true){try{globalThis.KVPV_BOT_MANAGER?.release?.('scene','62-event-priority.js');}catch(_){}S.hold=null;return null;}
 const now=Date.now();if(now-S.cachedAt<C.cacheMs)return S.hold;
 S.cachedAt=now;
 try{
  const planner=NS.timeline,daily=__getKVPV1();
  if(!planner?.config?.enabled){S.hold=null;try{globalThis.KVPV_BOT_MANAGER?.release?.('scene','62-event-priority.js');}catch(_){}return null;}
  const auto=planner.reservation?.({atMs:serverMs(),flags:daily.config,forTask:'stage'}); // server clock, like manual path
  const manual=manualReservation(daily);
  const reservation=chooseReservation(auto,manual);
  // Upcoming automatic events reserve the stage early (5m lead). While the
  // actor is actually fighting on a far-ring boss, keep casting until the
  // event opens; yieldStage() still runs at opening time, so entry is kept.
  if(reservation&&reservation.phase==='upcoming'&&reservation.requiresManualEntry!==true&&farBossInside()&&!isBigEvent(reservation)){
   const deferredKey=reservation.key+'/upcoming_far';
   if(S.deferredKey!==deferredKey){S.deferredKey=deferredKey;
    note('event_deferred_upcoming_far_boss',reservation.key);}
   S.hold=null;S.reason='event_deferred_upcoming_far_boss';return null;
  }
  if(reservation&&reservation.requiresManualEntry!==true&&deferInBossScope()&&!isBigEvent(reservation)){
   if(S.deferredKey!==reservation.key){S.deferredKey=reservation.key;
    note('event_deferred_uninterruptible_boss',reservation.key);}
   S.hold=null;S.reason='event_deferred_uninterruptible_boss';return null;
  }
  S.deferredKey='';
  S.hold=reservation&&reservation.key?{key:reservation.key,name:reservation.name,
    phase:reservation.phase,time:reservation.time,end:Number.isFinite(Number(reservation.end))?Number(reservation.end):null,
    minutesUntil:reservation.minutesUntil??null,
    priority:Number.isFinite(Number(reservation.priority))?Number(reservation.priority):null,
    dateKey:new Date(serverMs()+7*3600000).toISOString().slice(0,10),
    big:isBigEvent(reservation),
    mode:reservation.requiresManualEntry===true?'manual':'auto',
    requiresManualEntry:reservation.requiresManualEntry===true}:null;
  try{const bm=globalThis.KVPV_BOT_MANAGER;
   bm?.release?.('scene','62-event-priority.js'); // hold is the signal; a scene lease here self-locks every external entry owner
  }catch(_){}
  const key=S.hold?.key+'/'+S.hold?.phase+'/'+S.hold?.mode;
  if(key!==S.lastHoldKey){S.lastHoldKey=key;
   note(S.hold?.requiresManualEntry?'manual_event_hold':S.hold?'event_hold':'event_released',
    S.hold?.name||'');}
  return S.hold;
 }catch(e){S.lastError=String(e);S.hold=null;try{globalThis.KVPV_BOT_MANAGER?.release?.('scene','62-event-priority.js');}catch(_){}return null;}
}
__esmLocal23=hold;

/* ---- [7] Nhường stage (yieldStage, resumeIfSafe, owner, restorePausedAuto) ---- */
function yieldStage(event=hold()){
 if(!event||!owned()||__getKVPV2()?.manual===true)return false;
 if(!canYield(event)){S.reason=event.phase==='opening'?(tqStay()?'tq_stay_310_during_event':'hold_no_entry_no_yield'):'hold_upcoming_no_yield';return false;}
 if(deferInBossScope()&&event?.requiresManualEntry!==true&&!isBigEvent(event)){S.reason='event_deferred_uninterruptible_boss';return false;}
 const m=model(),sc=scene();
 if(!m)return false;
 const map=stageMap(),inside=sc?.SceneUtil?.isCommonScene===false&&
   Number.isSafeInteger(map)&&map>0&&currentMap()===map;
 const wasAuto=m.auto===true;
 if(event){try{NS.core?.scene?.release?.('stage');}catch(_){}}
 if(!wasAuto&&S.pausedAuto){W.KVPV_STAGE_AUTO?.request?.(m,'62-event-priority',false,{priority:85,ttlMs:180000});}
 if(wasAuto){
  // No cross-scene restoration: only a native stage-auto that we actually paused.
  if(inside){S.pending={actor,map,eventKey:event.key,at:Date.now()};if(!watch())cancel('cannot_monitor_manual_input');}
  // Remember the pause itself, not only the reservation. cancel() drops
  // S.pending without restoring m.auto, and resumeIfSafe() is gated by
  // S.pending, so every cancelled reservation used to leave native stage-auto
  // off with no path back: the actor stopped moving and stopped auto-attacking
  // for the rest of the session. Outside a stage no reservation is created at
  // all, so the same latch is the only record of the flip there.
  if(!S.pausedAuto)S.pausedAuto={actor,map:currentMap(),at:Date.now()};
  W.KVPV_STAGE_AUTO?.request?.(m,'62-event-priority',false,{priority:85,ttlMs:180000});NS.core?.scene?.release?.('stage');S.paused++;note('stage_auto_paused',event.key);
 }
  const farInside=farBossInside();
  // Any non-common instance blocks the entry owner (blessingContext
  // requires common). TQ never reaches here: canYield() is false inside TQ.
  // Exit even when stage-map/far-scope recognition
  // misses (live TQ/default map 2998): recognition must not gate exit.
  // 19:00-22:00 VN: eveningExitTq() owns the controlled TQ/far-ring exit;
  // the raw exitDungeon/0 1 here was proven ineffective on 299x type-35.
  const eveningOwnsExit=eveningEventYield()&&(tqInside()||farInside);
  if(C.exitStageForEvent&&!eveningOwnsExit&&((inside||(farInside&&isBigEvent(event)))||(sc?.SceneUtil?.isCommonScene===false&&!insideEventMap(event)))){
  const now=Date.now(),tag=event.key+'/'+map;
  // Leave fast enough to be free when the window opens: a 15 s exit retry could
  // keep the character inside the dungeon past the entry minute.
  if(now-S.lastExitAt>=Math.max(2500,C.exitRetryMs)||S.lastExitKey!==tag){
   const exit=sc?._Gr?.ins?.exitDungeon;
   if(typeof exit==='function'){
    S.lastExitAt=now;S.lastExitKey=tag;
    try{exit.call(sc._Gr.ins);S.exitRequests++;note('native_stage_exit_requested',event.key);}
    catch(e){S.lastError=String(e);note('native_exit_error',event.key);}
   }else if(typeof W._Ba?._sst?._Cht?.inst?.rqEtScene==='function'){
    // exitDungeon absent on this scene type: rqEtScene(0) is the verified
    // return-to-common fallback used by scene/daily exit paths.
    S.lastExitAt=now;S.lastExitKey=tag;
    try{W._Ba._sst._Cht.inst.rqEtScene(0);S.exitRequests++;note('native_stage_exit_fallback',event.key);}
    catch(e){S.lastError=String(e);note('native_exit_error',event.key);}
   }else{S.reason='no_verified_native_exit';}
  }
 }
 S.reason='yield_to_'+event.key;
 return wasAuto||inside||farInside;
}
__esmLocal24=yieldStage;

function eveningEventYield(){
 try{return __getKVPV1()?.eveningEventYield?.()===true;}catch(_){return false;}
}
// 19:00-22:00 VN: controlled TQ/far-ring exit. Live 20:20-20:21 showed
// yieldStage's raw exitDungeon/rqEtScene(0) every ~4 s does NOT change map
// on a type-35 TQ instance the client reports as [common] (2991/2992), so
// the actor sat in TQ spamming 0 1 and died. One guarded exit request, then
// verify the map for 5 s, then the guarded relogin recovery (throttled in
// 02-scene), then a long fail-safe cooldown with no further sends.
const EVENING_EXIT={map:0,phase:'idle',sentAt:0,attempts:0,nextAt:0,lastReason:'',reloginAt:0};
function eveningExitTq(){
 const map=currentMap()||0,now=Date.now(),st=EVENING_EXIT;
 if(!map)return false;
 if(st.map!==map){st.map=map;st.phase='idle';st.sentAt=0;st.attempts=0;st.nextAt=0;}
 // Live 20:24: the relogin returned the actor to the same 299x TQ map, and
 // the transient 2041 hop reset the per-map state, so the whole exit/relogin
 // ladder restarted every few minutes. One relogin per 10 min per tab
 // session, independent of map flaps.
 if(st.reloginAt&&now-st.reloginAt<600000)return false;
 // pause native stage auto + release stage lease without a blind exit send.
 const m=model();
 if(m?.auto===true){try{W.KVPV_STAGE_AUTO?.request?.(m,'62-event-priority',false,{priority:85,ttlMs:180000});}catch(_){}}
 try{NS.core?.scene?.release?.('stage');}catch(_){}
 if(st.phase==='blocked'){
  if(now<st.nextAt)return false;
  st.phase='idle';st.attempts=0;
 }
 if(st.phase==='verify'||st.phase==='relogin'){
  if(now-st.sentAt<(st.phase==='verify'?5000:20000))return false;
  // map unchanged: escalate once to guarded recovery, then fail-safe.
  if(st.phase==='verify'){
   st.phase='relogin';st.sentAt=now;st.attempts=2;st.reloginAt=now;
   const rec=W.KVPV_SCENE_ENTRY_GUARD?.recover?.('evening_event_yield_exit_ignored');
   st.lastReason=String(rec?.reason||'no_recover');
   if(rec?.ok===true){note('evening_exit_relogin',st.lastReason);return true;}
  }
  st.phase='blocked';st.nextAt=now+120000;st.attempts=0;
  S.reason='evening_event_yield_exit_blocked:'+st.lastReason;
  note('evening_exit_blocked',st.lastReason);
  return false;
 }
 // idle: one guarded exit request. Stamp the exact call so 02-scene's
 // tq_stay_until_boss_dead / tq_verified_inside_no_exit gates can admit
 // only this approved evening exit (near-death boss hold still applies).
 st.attempts=1;st.sentAt=now;
 const guard=W.KVPV_SCENE_ENTRY_GUARD;
 try{W.__KVPV_EVENING_EXIT_AT=now;}catch(_){}
 let r;
 try{r=guard?.exit?.('evening_event_yield',{commonStage:true});}
 finally{try{W.__KVPV_EVENING_EXIT_AT=0;}catch(_){}}
 st.lastReason=String(r?.reason||'no_scene_guard');
 if(r?.ok===true){st.phase='verify';note('evening_exit_requested',st.lastReason);return true;}
 // native_denied/not_in_mission/etc: no retry spam; escalate to guarded recovery.
 st.phase='relogin';st.sentAt=now;st.reloginAt=now;
 const rec=guard?.recover?.('evening_event_yield_exit_denied:'+st.lastReason);
 st.lastReason=String(rec?.reason||st.lastReason);
 if(rec?.ok===true){note('evening_exit_relogin',st.lastReason);return true;}
 st.phase='blocked';st.nextAt=now+120000;
 S.reason='evening_event_yield_exit_blocked:'+st.lastReason;
 note('evening_exit_blocked',st.lastReason);
 return false;
}

function resumeIfSafe(){
 if(__getKVPV2()?.manual===true)return false;
 if(!guardPending()){if(!S.pending&&S.reason==='waiting')S.reason=S.pausedAuto?'stage_restore_blocked':'stage_can_resume_when_idle';return false;}
 const owner=(NS.core?.scene?.statusLite?.()??NS.core?.scene?.status?.())?.owner;
 if(owner){cancel('another_scene_owner');return false;}
 if(__getKVPV0()?.priority?.()===true){cancel('boss_priority');return false;}
 if(null?.running===true){cancel('other_combat_controller');return false;}
 // 19:00-22:00 VN: Tự Vượt is yielding to the evening events; do not restore
 // native stage-auto between windows either. Pending stays and resumes at 22:00.
 if(eveningEventYield()){S.reason='evening_event_yield';return false;}
 const m=model();if(!m||m.auto!==false)return false;
 // Native state flag only; never invoke stage entry or emit game-network requests.
 W.KVPV_STAGE_AUTO?.release?.('62-event-priority',m,true);S.pending=null;S.pausedAuto=null;unwatch();S.resumed++;
 S.reason='stage_auto_restored_in_same_scene';note('stage_auto_restored','same_stage_no_event');
 return true;
}
__esmLocal25=resumeIfSafe;

// The pause latch outlives a cancelled reservation on purpose: cancel() is a
// one-writer label path that must stay cheap, and several of its reasons mean
// another controller already owns combat. Restoration therefore happens here,
// once per poll, only when no reservation and no event hold remain and no other
// owner is live - the same three owner gates resumeIfSafe uses, so native auto is
// never re-armed on top of a second sender.
function restorePausedAuto(){
 const p=S.pausedAuto;if(!p)return false;
 if(!owned()||String(p.actor)!==actor){S.pausedAuto=null;return false;}
 const m=model();if(!m)return false;
 if(m.auto===true){S.pausedAuto=null;return false;}
 if(__getKVPV2()?.manual===true)return false;
 if(__getKVPV1()?.config?.enableTuVuot!==true)return false;
 if(eveningEventYield())return false;
 if(W._Ba?._rJ?._O$?.ins?.isDead===true)return false;
 if(canYield())return false;
 if((NS.core?.scene?.statusLite?.()??NS.core?.scene?.status?.())?.owner)return false;
 if(__getKVPV0()?.priority?.()===true)return false;
 if(null?.running===true)return false;
 W.KVPV_STAGE_AUTO?.release?.('62-event-priority',m,true);S.pausedAuto=null;S.resumed++;
 S.reason='stage_auto_restored_after_cancel';
 note('stage_auto_restored','reservation_cancelled_no_event');
 return true;
}

// Only events with an entry path already verified elsewhere in this codebase.
// 'notice' entries here are auto-entered because a concrete RPC/module exists.
// Entry ACK is "actor is on the event map". This must not go through
// entryPlan(): its tien_ma/diet_tho_hao branches return null precisely when
// already inside, so plan.inside() could never confirm a successful entry
// and the pending state timed out and re-sent after leaving.
/* ---- [8] Vào sự kiện (insideEventMap, entryPlan, resetEntry, enterOpening) ---- */
// Delegated timeline events: entry owners live in daily/other modules, but
// this hold still yields the stage. Without their own maps here yieldStage
// exits the event it just reserved (live Dao Nguyen 2141, 2026-12-23).
// Scene-type checks used to be followed by identical map-only fallbacks,
// so the type checks were dead; consolidate keys/aliases without changing
// the effective truth table.
const INSIDE_MAPS={dao_nguyen:2141,honghoang:2181,hong_hoang:2181,vinh_du:2162,tien_ton:2171,
 tranh_ba_dinh_cao:2161,dinh_cao:2161,thien_the:7101,lanhdia:2164,lanh_dia:2164,
 tientuyen:[2151,2152],tam_tien:6901,sa_thanh:[3101,3102],kiem_khieu_quan_hung:8501,dua_thuyen:2641};
function insideEventMap(event){
 const key=event?.key,map=currentMap(),type=Number(scene()?.SceneUtil?.curScene);
 if(key==='tu_la')return type===58||type===61;
 if(key==='tien_ma')return map===2191||map===2192||map===2193||map===2194;
 if(key==='diet_tho_hao')return map===2411||map===2412;
 if(key==='tien_duyen_tac_chien')return map===2811||map===2813;
 if(key==='chien_doi')return type===82;
 const v=INSIDE_MAPS[key];return Array.isArray(v)?v.includes(map):v===map;
}
function entryPlan(event){
 const rpc=W._Ba?._sst?._Cht?.inst;
 if(event.key==='tien_ma'){
  if(typeof rpc?.rqEtScene!=='function'||[2191,2192,2193,2194].includes(currentMap()))return null;
  const limit=Number(W._Ba?._W8t?.entry?._yWt?.ins?.limitTime);
  const need=Number(W._ft?._gY?.ins?.getCfgById?.(93010)?.[2]?.[0]);
  const svr=Number(W._Sa?.svrTime);
  if(!Number.isFinite(need)||!Number.isFinite(svr)||!Number.isFinite(limit)||svr-limit<need)return {blocked:'waiting_native_entry_gate_tien_ma'};
  return {map:2191,send:()=>rpc.rqEtScene(2191),inside:()=>[2191,2192,2193,2194].includes(currentMap())};
 }
 if(event.key==='diet_tho_hao'){
  if(typeof rpc?.rqEtScene!=='function'||currentMap()===2411||currentMap()===2412)return null;
  if(Number(W._Ba?._$d?._oet?.ins?.state)!==1){
   // state only updates from GetWorldOverlordInfo reply; a tab that never
   // opened the panel waits forever, and 80 fallback is deferred by this
   // hold. Ask readonly at most once per 10s.
   const nowMs=Date.now();
   if(nowMs-(S.dietInfoAt||0)>=10000){S.dietInfoAt=nowMs;
    try{W._Ba?._$d?._X_t?.ins?.GetWorldOverlordInfo?.();}catch(_){}}
   return {blocked:'waiting_native_entry_gate_diet_tho_hao'};}
  const raw=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(64);
  if(!Array.isArray(raw)||!Number.isFinite(Number(raw[2])))return {blocked:'waiting_native_entry_gate_diet_tho_hao'};
  const map=Number(raw[2])===2?2412:2411;
  try{const ds=W.KVPV_DIET_THO_HAO_AUTO?.status?.();const mx=Number(ds?.maxAttempts)||3,at=Number(ds?.attempts)||0;
    W.KVPV_ENTRY_LEDGER?.observe(map,{remaining:Math.max(0,mx-at),source:'event_priority_diet_tho_hao'});}catch(_){}
  return {map,send:()=>rpc.rqEtScene(map,1),inside:()=>currentMap()===2411||currentMap()===2412};
 }
 if(event.key==='tien_duyen_tac_chien'){
  if(typeof W.KVPV_TIEN_DUYEN_DAI_CHIEN?.start!=='function')return null;
  return {map:2813,send:()=>W.KVPV_TIEN_DUYEN_DAI_CHIEN?.start?.(),
   inside:()=>currentMap()===2811||currentMap()===2813};
 }
 // Sa Thành entry is owned by the ACK-guarded e25_siege_guard plugin; this
 // layer only reserves/yields the stage so that plugin can run from a common
 // scene. Adding a second sender here would double-send rqEtScene.
 // tientuyen entry is owned by red-dot 110/daily fallback (2151/2152);
 // this module only reserves/yields and must not hold the scene lease,
 // because blessingContext() refuses entry while any scene owner exists.
 // tam_tien entry is owned by 60-quiz-auto (6901); this module only
 // reserves the stage. tranh_ba_tu_phuong/chien_doi remain reservation-only.
 return null;
}
function resetEntry(reason){
 if(S.entry)note('entry_reset',reason+'/'+(S.entry.key||''));
 S.entry=null;
}
function enterOpening(event){
 if(__getKVPV2()?.manual===true){S.reason='manual_yield';return;}
 const now=Date.now();
 if(!event||event.phase!=='opening'){if(S.entry&&S.entry.phase!=='opening')resetEntry('window_not_open');return;}
 // TQ never enters an event map while it holds the 310 ring.
 if(tqStay()){S.reason='tq_stay_skip_event_entry_'+event.key;return;}
 // Hard deadline: the window end is the only thing that may stop retrying.
 const wallMinute=serverMs()/60000+420;
 const endMinute=Number.isFinite(Number(event.end))?Number(event.end):null;
 if(endMinute!==null&&wallMinute>=endMinute){resetEntry('window_closed');S.reason='event_window_closed';return;}
 const e=S.entry;
 // New event/day/key resets the bounded retry counter.
 const id=event.key+'/'+(event.time||'')+'/'+(event.dateKey||'');
 if(!e||e.id!==id){resetEntry('new_event');S.entry={id,key:event.key,phase:event.phase,time:event.time||null,
  attempts:0,lastAt:0,nextRetryAt:0,pendingSince:0,lastReason:''};}
 const state=S.entry;state.phase=event.phase;
 // ACK first, before the common-scene gate: inside the event map the scene
 // is not common, so gating first hid every successful entry.
 if(insideEventMap(event)){
  if(state.pendingSince){S.confirmedEvents=(S.confirmedEvents||0)+1;note('entry_ack_confirmed',event.key);resetEntry('confirmed');}
  else S.reason='inside_event';
  return;
 }
 // Still inside a dungeon/stage: the exit request must land before entry can work.
 if(scene()?.SceneUtil?.isCommonScene!==true||scene()?._yo?.ins?.isInMission===true||__getKVPV4()?.status?.()?.inside===true){S.reason='waiting_stage_exit_before_entry';return;}
 // Sa Thành is sent by the ACK-guarded e25_siege_guard plugin, not here.
 if(event.key==='sa_thanh'){S.reason='entry_delegated_to_e25_siege_guard';return;}
 // Đua Thuyền entry is owned by 75-dragon-boat-auto; 62 only reserves/yields
 // so 75 gets the common scene + idle daily it waits for. No second sender.
 if(event.key==='dua_thuyen'){S.reason='entry_delegated_to_75_dragon_boat';return;}
 if(event.key==='kiem_khieu_quan_hung'){S.reason='entry_delegated_to_71_kiem_khieu';return;}
 // Delegated/reservation-only holds must not read as a missing entry path.
 if(event.key==='tam_tien'){S.reason='entry_delegated_to_60_quiz_auto';return;}
 if(event.key==='tientuyen'){S.reason='entry_delegated_to_red_dot_110_daily';return;}
 if(RESERVATION_ONLY_KEYS.has(event.key)){S.reason='reservation_only_no_verified_entry';return;}
 // ACK is an actual scene/state change, never the rqEtScene() return value.
 if(state.pendingSince){
  if(now-state.pendingSince>ENTRY.ackTimeoutMs){
   // `attempts` counts real sends only: a timeout schedules the next send, it is
   // not a send of its own, otherwise the budget would be spent twice as fast.
   state.pendingSince=0;
   state.nextRetryAt=now+Math.min(ENTRY.retryMaxMs,ENTRY.retryMs*Math.max(1,state.attempts));
   state.lastReason='entry_ack_timeout';note('entry_ack_timeout',event.key+'/'+state.attempts);
   S.reason=state.lastReason;return;
  }
  S.reason='waiting_event_entry_ack';return;
 }
 if(now<state.nextRetryAt){S.reason='event_entry_backoff';return;}
 if(state.attempts>=ENTRY.maxAttempts){
  // Safety valve only: keep a slow retry instead of giving up while the window
  // is still open, because missing a timed event cannot be undone.
  state.attempts=0;state.nextRetryAt=now+ENTRY.retryMaxMs;state.lastReason='entry_retry_slow';S.reason='entry_retry_slow';return;
 }
 const plan=entryPlan(event);
 if(!plan){S.reason='no_verified_entry_for_'+event.key;return;}
 if(plan.blocked){S.reason=plan.blocked;return;}
 try{
  plan.send();state.attempts++;state.pendingSince=now;state.lastAt=now;
  S.reason='event_entry_requested';note('native_enter',event.key+'/'+state.attempts);
 }catch(err){state.attempts++;state.nextRetryAt=now+ENTRY.retryMs;state.lastReason='entry_send_error';
  S.lastError=String(err?.message||err);S.reason='event_entry_send_error';}
}
/* ---- [9] tick / start / stop / status / canStageNow ---- */
function tick(){
 if(!C.enabled||!owned()){cancel('disabled_or_actor_changed');restorePausedAuto();return;}
 const event=hold();
 if(S.pending)guardPending();
 if(event&&canYield(event)){yieldStage(event);enterOpening(event);}
 else{
  const tqHold=!!event&&tqStay();
  if(event&&event.phase==='opening'&&!tqHold)enterOpening(event); // reservation-only: record reason, never exits
  if(S.pending)resumeIfSafe();
  else if(!restorePausedAuto())S.reason=tqHold?'tq_stay_310_during_event_'+event.key:(event?(event.phase==='opening'?'hold_reservation_only_no_yield':'hold_upcoming_no_yield'):(S.pausedAuto?'stage_restore_blocked':(eveningEventYield()?'evening_event_yield':'stage_can_resume_when_idle')));
 }
 // 19:00-22:00 VN: controlled exit out of TQ/far-ring (also between windows);
 // an event map entered by another module is never touched here.
 if(eveningEventYield()&&(tqInside()||farBossInside()))eveningExitTq();
}
__esmLocal26=tick;

function start(){C.enabled=true;if(S.timer==null)S.timer=(__getKVPV7()?.timers?.setInterval??W.setInterval)(tick,C.pollMs);tick();return status();}
__esmLocal27=start;

function stop(reason='manual'){
 C.enabled=false;if(S.timer!=null)(__getKVPV7()?.timers?.clearInterval??W.clearInterval)(S.timer);
 S.timer=null;unwatch();if(reason!=='reload'){cancel('manual_stop');restorePausedAuto();}
 return status();
}
__esmLocal28=stop;

function status(){return {enabled:C.enabled,actor,hold:hold(),observedActivities:observedActivities(),reason:S.reason,paused:S.paused,
 resumed:S.resumed,pendingResume:S.pending?{map:S.pending.map,eventKey:S.pending.eventKey,at:S.pending.at}:null,
 pausedAuto:S.pausedAuto?{map:S.pausedAuto.map,at:S.pausedAuto.at}:null,
 exitRequests:S.exitRequests,stageEnabled:__getKVPV1()?.config?.enableTuVuot??null,
 clockSkewMs:serverMs()-Date.now(),
 eventEntry:S.entry?{key:S.entry.key,attempts:S.entry.attempts,maxAttempts:ENTRY.maxAttempts,
  pendingSince:S.entry.pendingSince||0,nextRetryAt:Number.isFinite(S.entry.nextRetryAt)?S.entry.nextRetryAt:null,
  nextRetryInMs:S.entry.nextRetryAt&&Number.isFinite(S.entry.nextRetryAt)?Math.max(0,S.entry.nextRetryAt-Date.now()):null,
  lastReason:S.entry.lastReason}:null,
 confirmedEvents:S.confirmedEvents||0,
 nativeStageAuto:model()?.auto===true,tqStayLatched,timerActive:S.timer!=null,lastError:S.lastError,history:S.history.slice(-20),
 manualPriorityKeys:Object.keys(C.manualPriorityKeys||{}).filter(__captureESMFunction((__esmLocal30=(k=>C.manualPriorityKeys[k]===true)),"")),
 note:'Automatic events keep native Daily entry; manual-only events reserve time but require user entry. Restore only in the same stage without manual input. No invented RPC or KNB.'};}
__esmLocal29=status;

// Shared stage gate for force-enabled task modules. Far-ring owners only keep
// their uninterruptible boss scope when the reservation was already deferred by
// hold(); a manual event hold still vetoes every stage writer.
function canStageNow(owner='stage'){
 const h=hold();if(!h)return true;
 if(isBigEvent(h))return false; // big event outranks far-ring train
 const scope=__getKVPV4()?.status?.();
 const far=(scope?.inside===true||!!scope?.physical)&&
  ['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(scope?.effectiveKind??scope?.kind??''));
 return far&&String(owner).startsWith('far:')&&h.requiresManualEntry!==true;
}

/* ---- [10] KVPV_EVENT_PRIORITY ---- */
W.KVPV_EVENT_PRIORITY=Object.freeze({config:C,hold,canYield,tqStay,canStageNow,yieldStage,tick,start,stop,status,
 // Radar/entry gates only need reason/hold/entry key; full status probes
 // observedActivities + server clock and copies history.
 statusLite:()=>({enabled:C.enabled,reason:S.reason,hold:hold(),
   eventEntry:S.entry?{key:S.entry.key,attempts:S.entry.attempts,lastReason:S.entry.lastReason,maxAttempts:ENTRY.maxAttempts,nextRetryInMs:S.entry.nextRetryAt&&Number.isFinite(S.entry.nextRetryAt)?Math.max(0,S.entry.nextRetryAt-Date.now()):null,pendingSince:S.entry.pendingSince||0,nextRetryAt:Number.isFinite(S.entry.nextRetryAt)?S.entry.nextRetryAt:null}:null,exitRequests:S.exitRequests,confirmedEvents:S.confirmedEvents||0,lastError:S.lastError,timerActive:S.timer!=null,nativeStageAuto:model()?.auto===true,tqStayLatched,clockSkewMs:serverMs()-Date.now(),stageEnabled:__getKVPV1()?.config?.enableTuVuot??null,pausedAuto:S.pausedAuto?{map:S.pausedAuto.map,at:S.pausedAuto.at}:null,manualPriorityKeys:Object.keys(C.manualPriorityKeys||{}).filter(k=>C.manualPriorityKeys[k]===true),historyCount:S.history.length}),
 _handoff:__captureESMFunction((__esmLocal31=(()=>({actor,paused:S.paused,resumed:S.resumed,exitRequests:S.exitRequests,
  pending:S.pending?{...S.pending}:null,pausedAuto:S.pausedAuto?{...S.pausedAuto}:null,entry:S.entry?{...S.entry}:null,confirmedEvents:S.confirmedEvents||0,
  lastExitAt:S.lastExitAt,lastExitKey:S.lastExitKey,history:S.history.slice(-60),
  manualLeadMinutes:C.manualLeadMinutes,manualPriorityKeys:{...C.manualPriorityKeys}}))),"_handoff")});
if(owned()){if(S.pending&&!watch())cancel('cannot_monitor_manual_input');start();}
})),""))();

}
export {getKVPV_EVENT_PRIORITY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EVENT_PRIORITY(){return globalThis.KVPV_EVENT_PRIORITY;},
});