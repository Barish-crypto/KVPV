/* ===== KVPV SRC =====
 * Triệu hồi Ma Thần. KVPV_MATHAN_RAGE.
 * Một lần CallBackSpiritEquipShow cho mỗi chu kỳ gốc đã sẵn: đọc endTimer, callEndTimer, msShowid.
 * Khóa theo id và call. Đang chờ ACK thì không gọi lần hai. Chết, manual, hoặc người chơi đang mở UI thì không gọi.
 * Không mua và không gọi BuyTransformingStrength. Nộ trong Thiên Quan là 09-tq-ma-than.js.
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_MATHAN_RAGE as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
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
try{W.KVPV_MATHAN_SUMMON?.stop?.();}catch(_){}
try{__getKVPV1()?.stop?.();}catch(_){}
const cfg={enabled:true,pollMs:200,ackTimeoutMs:15000};
const S={running:true,inFlight:false,halted:false,polls:0,requests:0,acks:0,confirmed:0,consecutiveReady:0,lastKey:'',reason:'Đang kiểm tra trạng thái Ma Thần',lastError:'',failures:0,nextRetryAt:0,timer:null};
let owner='';
const sleep=ms=>new Promise(resolve=>W.setTimeout(resolve,ms));
function actorId(){return String(W._Ba?._rJ?._O$?.ins?.actorId??'');}
function world(){return W._C?._Ba?.instance;}
function valid(){const id=actorId();if(!owner&&id)owner=id;return S.running&&!!owner&&id===owner&&!!world()?.getRole?.(Number(owner));}
__esmLocal1=valid;
function snapshot(){
 const m=W._Ba?._u3?._YQ?.ins,now=Number(W._Sa?.svrTime),end=Number(m?.endTimer),call=Number(m?.callEndTimer),selected=Number(m?.msShowid);
 const summoned=Number(world()?.getRole?.(Number(owner))?.property?.get?.('warcraft')?.[0])>0;
 const validClock=Number.isFinite(now)&&now>0&&Number.isFinite(end)&&end>=0&&Number.isFinite(call)&&call>=0;
 return {serverNow:now,selectedMaThan:selected,callEndTimer:call,endTimer:end,summoned,summoning:validClock&&end>now,ready:validClock&&selected>0&&!summoned&&end<=now&&call<=now,validClock};
}
__esmLocal2=snapshot;
function waitAck(event,timeout,send){
 const notify=W._Sa?.notify;
 if(!notify?.on||!notify?.off)return Promise.reject(Error('Không tìm thấy notify của client'));
 return new Promise((resolve,reject)=>{
  const token={};
  let done=false,timer;
  const cleanup=()=>{W.clearTimeout(timer);try{notify.off(event,token,onEvent);}catch(_){}};
  const finish=err=>{if(done)return;done=true;cleanup();err?reject(err):resolve(true);};
  const onEvent=()=>finish(null);
  try{notify.on(event,token,onEvent);timer=W.setTimeout(()=>finish(Error('Timeout chờ ACK '+event)),timeout);send();}catch(e){finish(e);}
 });
}
async function tick(){
 if(!valid()||!cfg.enabled||S.halted||S.inFlight)return;
 if(Date.now()<Number(S.nextRetryAt||0))return;
 S.polls++;
 const s=snapshot();
 if(!s.validClock){S.reason='Chưa có dữ liệu thời gian server';return;}
 if(!s.selectedMaThan){S.reason='Chưa chọn Ma Thần';return;}
 if(s.summoned){S.reason='Ma Thần đã được triệu hồi';S.consecutiveReady=0;return;}
 if(s.summoning){S.reason='Ma Thần đang trong thời gian triệu hồi';S.consecutiveReady=0;return;}
 if(!s.ready){S.reason='Chưa đến thời điểm có thể triệu hồi';S.consecutiveReady=0;return;}
 const key=s.selectedMaThan+'/'+s.callEndTimer;
 if(S.lastKey===key){S.reason='Chu kỳ này đã gửi yêu cầu, không gửi trùng';return;}
 S.consecutiveReady++;
 if(S.consecutiveReady<2){S.reason='Xác nhận trạng thái sẵn sàng';return;}
 S.consecutiveReady=0;S.lastKey=key;S.inFlight=true;S.requests++;
 try{
  const native=W._Ba?._u3?._ern?.ins;
  if(typeof native?.CallBackSpiritEquipShow!=='function')throw Error('Không tìm thấy hàm CallBackSpiritEquipShow');
  S.reason='Đang gửi lệnh triệu hồi, chờ server ACK';
  await waitAck(6365,cfg.ackTimeoutMs,()=>native.CallBackSpiritEquipShow());
  S.acks++;S.failures=0;S.nextRetryAt=0;
  const until=Date.now()+4500;
  while(valid()&&Date.now()<until){
   const after=snapshot();
   if(after.summoned||after.summoning||after.callEndTimer!==s.callEndTimer){S.confirmed++;S.reason='Server đã xác nhận trạng thái Ma Thần';return;}
   await sleep(250);
  }
  S.reason='Đã nhận ACK nhưng chưa xác minh được trạng thái';
 }catch(e){
  // Do not halt forever on a transient notify/timeout error. Keep the last key
  // locked for this cycle (prevents duplicate sends) and retry after a bounded
  // backoff on the next ready cycle. Only a repeated failure escalates to halt.
  S.lastError=String(e?.message||e);
  S.failures=(Number(S.failures)||0)+1;
  S.nextRetryAt=Date.now()+Math.min(30000,2000*S.failures);
  if(S.failures>=3){
   S.halted=true;S.reason='Ba lần gửi không xác minh; đã tạm dừng để tránh gửi trùng';
  }else{
   S.reason=`Chưa xác minh ACK (lần ${S.failures}); thử lại sau backoff`;
  }
  console.warn(TAG,S.lastError);
 }finally{S.inFlight=false;}
}
__esmLocal3=tick;
function status(){
 // No console table dump here: dashboards/polling call status() frequently.
 return {...snapshot(),enabled:cfg.enabled,running:S.running,halted:S.halted,polls:S.polls,requests:S.requests,acks:S.acks,confirmed:S.confirmed,failures:S.failures,nextRetryInMs:Math.max(0,Number(S.nextRetryAt||0)-Date.now()),reason:S.reason,lastError:S.lastError,allowKNB:false};
}
__esmLocal4=status;
function stop(){
 S.running=false;cfg.enabled=false;
 if(S.timer!=null){W.clearInterval(S.timer);S.timer=null;}
 if(W.KVPV_MATHAN_SUMMON===api)delete W.KVPV_MATHAN_SUMMON;
 if(W.KVPV_MATHAN_RAGE===api)delete W.KVPV_MATHAN_RAGE;
 console.info(TAG,'Đã dừng');
 return status();
}
__esmLocal5=stop;
function start(){
 S.running=true;cfg.enabled=true;S.halted=false;S.failures=0;S.nextRetryAt=0;
 if(S.timer==null)S.timer=W.setInterval(()=>{tick().catch(e=>console.warn(TAG,e));},cfg.pollMs);
 return status();
}
__esmLocal6=start;
const api={status,stop,start,sync:tick,_handoff:__captureESMFunction((__esmLocal7=(()=>({actor:owner,lastKey:S.lastKey,requests:S.requests,acks:S.acks,confirmed:S.confirmed}))),"_handoff")};
S.timer=W.setInterval(()=>{tick().catch(e=>console.warn(TAG,e));},cfg.pollMs);
W.KVPV_MATHAN_SUMMON=api;
W.KVPV_MATHAN_RAGE=api;
console.info(TAG,'Đã cài bộ tự triệu hồi độc lập');
status();
})),""))();
}
export {getKVPV_MATHAN_RAGE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MATHAN_RAGE(){return globalThis.KVPV_MATHAN_RAGE;},
});