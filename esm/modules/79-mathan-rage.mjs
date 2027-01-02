/* ===== KVPV SRC =====
 * Triệu hồi Ma Thần. KVPV_MATHAN_RAGE.
 * Một lần CallBackSpiritEquipShow cho mỗi chu kỳ gốc đã sẵn: đọc endTimer, callEndTimer, msShowid.
 * MỌI map, liên tục (Abigail 2026-12-20): không nhường sự kiện/UI. Đang chờ ACK thì không gọi lần hai.
 * Chỉ nhường chết, manual-off, halt toàn cục. Khóa chu kỳ tự mở khi trạng thái rời ready.
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_MATHAN_RAGE as __getKVPV1} from '../api.mjs';
export function call_KVPV_MATHAN_RAGE_start(...args){const target=globalThis["KVPV_MATHAN_RAGE"];const fn=globalThis["KVPV_MATHAN_RAGE"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_MATHAN_RAGE.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATHAN_RAGE_stop(...args){const target=globalThis["KVPV_MATHAN_RAGE"];const fn=globalThis["KVPV_MATHAN_RAGE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_MATHAN_RAGE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATHAN_RAGE_sync(...args){const target=globalThis["KVPV_MATHAN_RAGE"];const fn=globalThis["KVPV_MATHAN_RAGE"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_MATHAN_RAGE.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATHAN_RAGE_status(...args){const target=globalThis["KVPV_MATHAN_RAGE"];const fn=globalThis["KVPV_MATHAN_RAGE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_MATHAN_RAGE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATHAN_RAGE__handoff(...args){const target=globalThis["KVPV_MATHAN_RAGE"];const fn=globalThis["KVPV_MATHAN_RAGE"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_MATHAN_RAGE._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_ok_1};
export {__esmLocal2 as local_snapshot_2};
export {__esmLocal3 as local_tick_3};
export {__esmLocal4 as local_status_4};
export {__esmLocal5 as local_stop_5};
export {__esmLocal6 as local_start_6};
export {__esmLocal7 as local__handoff_7};
export function initialize(){
/* Ma Than summon pasted by the user: one CallBackSpiritEquipShow per ready cycle, event 6365, no purchases. */
(__captureESMFunction((__esmLocal0=(()=>{'use strict';
const W=window,TAG='[KVPV MA THAN SUMMON]';
// Hand off from a previous injection without ever unregistering the globals.
// `stop()` used to `delete` KVPV_MATHAN_RAGE / KVPV_MATHAN_SUMMON, so this very
// handoff erased the public API; if anything later in the load chain failed,
// `KVPV_MATHAN_RAGE` stayed undefined and the console threw
// "Uncaught ReferenceError: KVPV_MATHAN_RAGE is not defined". Only stop objects
// that are really ours (we are the only module publishing `_handoff`), so the
// engine's own KVPV_MATHAN_SUMMON is never disabled from here.
try{const prev=W.KVPV_MATHAN_SUMMON;if(typeof prev?._handoff==='function')prev.stop?.();}catch(_){}
try{__getKVPV1()?.stop?.();}catch(_){}
const cfg={enabled:true,pollMs:200,ackTimeoutMs:15000,maxBackoffMs:30000,maxAttemptsPerCycle:4};
const S={running:true,inFlight:false,halted:false,polls:0,requests:0,acks:0,confirmed:0,consecutiveReady:0,lastKey:'',reason:'Đang kiểm tra trạng thái Ma Thần',lastError:'',failures:0,nextRetryAt:0,timer:null,cycleKey:'',doneKey:'',attemptsThisCycle:0,ackNote:''};
let owner='';
const sleep=ms=>new Promise(resolve=>W.setTimeout(resolve,ms));
function actorId(){return String(W._Ba?._rJ?._O$?.ins?.actorId??'');}
function world(){return W._C?._Ba?.instance;}
function valid(){const id=actorId();if(!owner&&id)owner=id;return S.running&&!!owner&&id===owner&&!!world()?.getRole?.(Number(owner));}
__esmLocal1=valid;
function snapshot(){
 const m=W._Ba?._u3?._YQ?.ins,now=Number(W._Sa?.svrTime),end=Number(m?.endTimer),callRaw=m?.callEndTimer,call=Number(callRaw),selected=Number(m?.msShowid);
 const warcraft=Number(world()?.getRole?.(Number(owner))?.property?.get?.('warcraft')?.[0])||0;
 const summoned=warcraft>0;
 // callEndTimer is optional (the cycle-key fallback below already assumes
 // a client build may not expose it); requiring it in validClock made the
 // summon never fire on such a build, on every map. endTimer stays required.
 const hasCall=callRaw!=null&&Number.isFinite(call)&&call>=0;
 const validClock=Number.isFinite(now)&&now>0&&Number.isFinite(end)&&end>=0;
 return {serverNow:now,selectedMaThan:selected,callEndTimer:hasCall?call:NaN,endTimer:end,warcraft,summoned,summoning:validClock&&end>now,ready:validClock&&selected>0&&!summoned&&end<=now&&(!hasCall||call<=now),validClock};
}
__esmLocal2=snapshot;
// The client event bus is OPTIONAL. Every other module in this project treats
// `_Sa.notify` that way (`typeof notify?.on !== 'function'` -> skip, never
// fail); this module used to reject when it was missing, so on a client build
// without the bus every summon attempt died with "Không tìm thấy notify" and
// the button looked permanently unavailable. Now the call always goes out and
// the result is verified by polling the native state, which is the only signal
// that actually proves a summon happened.
function waitAck(event,timeout,send){
 const notify=W._Sa?.notify;
 if(typeof notify?.on!=='function'||typeof notify?.off!=='function'){
  try{send();}catch(e){return Promise.resolve({acked:false,error:String(e?.message||e)});}
  return Promise.resolve({acked:false,error:'notify_unavailable'});
 }
 return new Promise(resolve=>{
  const token={};
  let done=false,timer;
  const cleanup=()=>{W.clearTimeout(timer);try{notify.off(event,token,onEvent);}catch(_){}};
  const finish=result=>{if(done)return;done=true;cleanup();resolve(result);};
  const onEvent=()=>finish({acked:true});
  try{
   notify.on(event,token,onEvent);
   timer=W.setTimeout(()=>finish({acked:false,error:'ack_timeout'}),timeout);
   send();
  }catch(e){finish({acked:false,error:String(e?.message||e)});}
 });
}
async function tick(){
 publish();
 if(api&&W.KVPV_MATHAN_SUMMON&&W.KVPV_MATHAN_SUMMON!==api){S.reason='mathan_summon_owned_elsewhere';return;}
 if(!valid()){S.reason='Chưa nhận đúng nhân vật đang điều khiển';return;}
 if(!cfg.enabled){S.reason='Đã tắt';return;}
 if(S.inFlight)return;
 // Never summon while the player is driving, an event owns priority, the actor
 // is dead, or a native panel is open. No purchase path exists in this module.
 if(W.__KVPV_UNIVERSAL_HALTED===true){S.reason='universal_halt';return;}
 if(__getKVPV0()?.manual===true){S.reason='manual_combat';return;}
 if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return;}
 if(Date.now()<Number(S.nextRetryAt||0))return;
 S.polls++;
 const s=snapshot();
 if(!s.validClock){S.reason='Chưa có dữ liệu thời gian server';return;}
 if(!s.selectedMaThan){S.reason='Chưa chọn Ma Thần';return;}
 // Leaving the ready state ends the cycle: clear every latch so the next
 // ready window fires again even when callEndTimer never changes (constant
 // key used to block every later summon for the rest of the session).
 if(s.summoned){S.reason='Ma Thần đã được triệu hồi';S.consecutiveReady=0;S.doneKey='';S.cycleKey='';S.attemptsThisCycle=0;return;}
 if(s.summoning){S.reason='Ma Thần đang trong thời gian triệu hồi';S.consecutiveReady=0;S.doneKey='';S.cycleKey='';S.attemptsThisCycle=0;return;}
 if(!s.ready){S.reason='Chưa đến thời điểm có thể triệu hồi';S.consecutiveReady=0;S.doneKey='';S.cycleKey='';S.attemptsThisCycle=0;return;}
 // A cycle key must change every time a new summon becomes available. When the
 // client does not expose callEndTimer the raw key collapses to a constant, and
 // `doneKey` would then block every later summon for the rest of the session —
 // the "kích nộ vài lần rồi đơ" symptom. Fall back to a one-minute bucket.
 const key=Number.isFinite(s.callEndTimer)
  ?s.selectedMaThan+'/'+s.callEndTimer
  :s.selectedMaThan+'/t'+Math.floor(Date.now()/60000);
 // A new cycle resets the attempt budget, so one bad cycle can never poison the
 // next one. Within a cycle the budget is bounded, and a confirmed summon marks
 // the cycle done instead of locking a global "halted" flag.
 if(S.cycleKey!==key){S.cycleKey=key;S.attemptsThisCycle=0;if(S.doneKey!==key)S.doneKey='';}
 if(S.doneKey===key){S.reason='Chu kỳ này đã triệu hồi xong';return;}
 if(S.attemptsThisCycle>=cfg.maxAttemptsPerCycle){
  // Still ready after the whole budget: reopen after a bounded pause rather
  // than waiting for a new cycle key that may never arrive (liên tục).
  S.attemptsThisCycle=0;S.nextRetryAt=Date.now()+cfg.maxBackoffMs;
  S.reason='Đã thử tối đa chu kỳ này, giãn cách rồi thử tiếp';return;}
 S.consecutiveReady++;
 if(S.consecutiveReady<2){S.reason='Xác nhận trạng thái sẵn sàng';return;}
 S.consecutiveReady=0;S.attemptsThisCycle++;S.lastKey=key;S.inFlight=true;S.requests++;
 try{
  const native=W._Ba?._u3?._ern?.ins;
  if(typeof native?.CallBackSpiritEquipShow!=='function')throw Error('Không tìm thấy hàm CallBackSpiritEquipShow');
  S.reason='Đang gửi lệnh triệu hồi, chờ server ACK';
  const result=await waitAck(6365,cfg.ackTimeoutMs,()=>native.CallBackSpiritEquipShow());
  if(result.acked)S.acks++;else S.ackNote=String(result.error||'no_ack');
  S.failures=0;S.nextRetryAt=0;
  // The native state is the only proof of a summon; the event is a shortcut.
  // Bound by a fixed iteration count as well as by wall clock: a frozen or
  // mocked clock must never turn this verification into an infinite loop.
  const VERIFY_STEP_MS=250,steps=result.acked?18:6;
  const until=Date.now()+steps*VERIFY_STEP_MS;
  for(let step=0;step<steps&&valid()&&Date.now()<until;step++){
   const after=snapshot();
   if(after.summoned||after.summoning||(Number.isFinite(s.callEndTimer)&&after.callEndTimer!==s.callEndTimer)){S.confirmed++;S.doneKey=key;S.reason='Server đã xác nhận trạng thái Ma Thần';return;}
   await sleep(VERIFY_STEP_MS);
  }
  if(result.acked){
   S.doneKey=key;S.reason='Đã nhận ACK nhưng chưa xác minh được trạng thái';
  }else{
   // No event and no state change is NOT proof of a server rejection, so the
   // cycle stays open and the bounded per-cycle budget retries instead of
   // latching a permanent stop.
   S.nextRetryAt=Date.now()+1500;
   S.reason='Chưa thấy phản hồi ('+S.ackNote+'); thử lại lần '+S.attemptsThisCycle+'/'+cfg.maxAttemptsPerCycle;
  }
 }catch(e){
  // Never latch a permanent stop on transient notify/timeout errors. Escalating
  // backoff keeps the module alive: a few bad cycles used to freeze it for the
  // rest of the session, which is exactly the "kích nộ vài lần rồi đơ" symptom.
  S.lastError=String(e?.message||e);
  S.failures=(Number(S.failures)||0)+1;
  S.nextRetryAt=Date.now()+Math.min(cfg.maxBackoffMs,2000*Math.pow(2,Math.min(S.failures-1,4)));
  S.reason=`Chưa xác minh ACK (lần ${S.failures}); thử lại sau backoff`;
  console.warn(TAG,S.lastError);
 }finally{S.inFlight=false;}
}
__esmLocal3=tick;
function status(){
 // No console table dump here: dashboards/polling call status() frequently.
 const s=snapshot();
 const model=!!W._Ba?._u3?._YQ?.ins;
 const rpc=typeof W._Ba?._u3?._ern?.ins?.CallBackSpiritEquipShow==='function';
 const text=!S.running?'đã tắt (gọi KVPV_MATHAN_RAGE.start() để bật lại)'
  :!valid()?'chưa nhận đúng nhân vật (owner='+(owner||'trống')+', actorId='+(actorId()||'trống')+', world='+(world()?'có':'không')+')'
  :!model?'không đọc được model Ma Thần của client (_Ba._u3._YQ.ins)'
  :!rpc?'không tìm thấy hàm CallBackSpiritEquipShow của client'
  :!s.validClock?'client chưa trả về mốc thời gian Ma Thần (endTimer/callEndTimer)'
  :!s.selectedMaThan?'chưa chọn Ma Thần trong game (msShowid = 0)'
  :s.summoned?'client báo đang có Ma Thần (warcraft = '+s.warcraft+')'
  :s.summoning?'đang trong thời gian triệu hồi'
  :!s.ready?'chưa tới lượt triệu hồi (còn '+Math.max(0,Math.round((Number(s.endTimer)-Number(s.serverNow))/1000))+' giây)'
  :'sẵn sàng triệu hồi';
 return {...s,enabled:cfg.enabled,running:S.running,halted:S.halted,polls:S.polls,requests:S.requests,acks:S.acks,confirmed:S.confirmed,failures:S.failures,attemptsThisCycle:S.attemptsThisCycle,maxAttemptsPerCycle:cfg.maxAttemptsPerCycle,nextRetryInMs:Math.max(0,Number(S.nextRetryAt||0)-Date.now()),reason:S.reason,diagnosis:text,valid:valid(),owner:owner||'',actorId:actorId(),modelFound:model,rpcFound:rpc,ackNote:S.ackNote||'',lastError:S.lastError,published:W.KVPV_MATHAN_RAGE===api,allowKNB:false};
}
__esmLocal4=status;
// Declared before status()/publish() so neither can hit a temporal-dead-zone
// ReferenceError while the module is still wiring itself up.
let api;
// Keep the public API registered. A module that deletes its own global is the
// reason `KVPV_MATHAN_RAGE` disappeared from the console after a stop/handoff,
// so the global is now re-asserted on every poll and on start/stop instead.
// KVPV_MATHAN_SUMMON is only filled in when nothing usable owns it: the engine
// (04-engine) publishes its own KVPV_MATHAN_SUMMON and defers to us through its
// `W.KVPV_MATHAN_SUMMON !== maAPI` guard, so we must not steal a live one.
function publish(){
 try{
  if(!api)return;
  if(typeof W.KVPV_MATHAN_SUMMON?.status!=='function')W.KVPV_MATHAN_SUMMON=api;
  if(W.KVPV_MATHAN_RAGE!==api&&(typeof W.KVPV_MATHAN_RAGE?.status!=='function'||W.KVPV_MATHAN_RAGE?._handoff?.()?.actor===owner))W.KVPV_MATHAN_RAGE=api;
 }catch(_){}
}
function stop(){
 S.running=false;cfg.enabled=false;
 if(S.timer!=null){W.clearInterval(S.timer);S.timer=null;}
 publish();
 console.info(TAG,'Đã dừng');
 return status();
}
__esmLocal5=stop;
function start(){
 S.running=true;cfg.enabled=true;S.halted=false;S.failures=0;S.nextRetryAt=0;S.attemptsThisCycle=0;S.cycleKey='';S.doneKey='';S.lastKey='';S.consecutiveReady=0;S.ackNote='';
 if(S.timer==null)S.timer=(W.KVPV_V1?.timers?.setInterval??W.setInterval)(()=>{tick().catch(e=>console.warn(TAG,e));},cfg.pollMs);
 publish();
 return status();
}
__esmLocal6=start;
api={status,stop,start,sync:tick,_handoff:__captureESMFunction((__esmLocal7=(()=>({actor:owner,lastKey:S.lastKey,requests:S.requests,acks:S.acks,confirmed:S.confirmed}))),"_handoff")};
S.timer=(W.KVPV_V1?.timers?.setInterval??W.setInterval)(()=>{tick().catch(e=>console.warn(TAG,e));},cfg.pollMs);
publish();
console.info(TAG,'Đã cài bộ tự triệu hồi độc lập');
status();
})),""))();
}
export {getKVPV_MATHAN_RAGE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MATHAN_RAGE(){return globalThis.KVPV_MATHAN_RAGE;},
});