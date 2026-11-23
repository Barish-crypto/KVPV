/* ===== KVPV SRC =====
 * Đổi tốc độ chạy hiển thị phía client. KVPV_MOVE_VISUAL99, hệ số 9999.
 * Chỉ tween hình. Không sửa tọa độ thế giới, tốc độ đi bộ server, RPC, hay hồi chiêu.
 * Tranh Bá đang active mà chưa xác nhận đúng map thì không áp, tránh tăng hình trước khi combo PvP xác nhận cảnh.
 */
/* Movement animation visuals only. Never modify world coordinates, walk speed, RPC or cooldown. */
(()=>{'use strict';
const W=window,old=W.KVPV_MOVE_VISUAL99;old?.stop?.('reload');
const actor=String(W.__KVPV_OWN_ACTOR_ID??'');
const VISUAL_FACTOR=9999;
const S={enabled:true,timer:null,hook:null,applied:0,reason:'waiting_avatar',error:'',lastAction:null,observed:[],matched:0};
const owned=()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED;
const excluded=()=>{
 const e=W.KVPV_TRANH_BA_TU_PHUONG?.status?.();
 // In the timed PK event, movement animation speed is allowed only after the
 // dedicated combo has confirmed the current map. Fail closed before that.
 if(e?.eventActive===true&&W._Ba?._$a?.SceneUtil?.isCommonScene===false&&e?.inside!==true)return true;
 return false;
};
function release(){const h=S.hook;if(!h)return;S.hook=null;
 try{if(h.avatar.getActionTween===h.wrapper){if(h.descriptor)Object.defineProperty(h.avatar,'getActionTween',h.descriptor);else delete h.avatar.getActionTween;}}
 catch(e){S.error=String(e?.message??e);}
}
const movement=a=>typeof a==='string'&&/(?:run|walk|move|ride|mount|zou|pao|奔跑|跑步|行走|移动)/i.test(a)&&!/(?:attack|skill|hit|hurt|die|idle|cast)/i.test(a);
function tick(){
 try{
  if(!S.enabled||!owned()){release();S.reason='actor_or_disabled';return;}
  if(excluded()){release();S.reason='excluded_tranh_ba_tu_phuong';return;}
  const role=W._C?._Ba?.instance?.getRole?.(Number(actor));
  const combat=role?.getComponent?.(W._d?._Yct?._Het);
  const avatar=role?.property?.get?.('avatar')??combat?._Qrt;
  if(!avatar||typeof avatar.getActionTween!=='function'){release();S.reason='waiting_avatar';return;}
  if(S.hook?.avatar===avatar&&avatar.getActionTween===S.hook.wrapper){S.reason='visual99_armed';return;}
  release();
  const original=avatar.getActionTween,descriptor=Object.getOwnPropertyDescriptor(avatar,'getActionTween');
  if(descriptor&&descriptor.configurable===false){S.reason='native_visual_nonconfigurable';return;}
  const wrapper=function(...args){
   if(S.enabled&&owned()&&!excluded()){
    const name=String(args[0]??'');if(name&&!S.observed.includes(name)){S.observed.push(name);if(S.observed.length>24)S.observed.shift();}
   }
   if(S.enabled&&owned()&&!excluded()&&movement(args[0])){
    const speed=Number(args[2]??1);
    if(Number.isFinite(speed)&&speed>0){args[2]=Math.min(9999,speed*VISUAL_FACTOR);S.applied++;S.matched++;S.lastAction=args[0];}
   }
   return original.apply(this,args);
  };
  Object.defineProperty(avatar,'getActionTween',{configurable:true,writable:true,enumerable:descriptor?.enumerable??false,value:wrapper});
  S.hook={avatar,descriptor,wrapper};S.reason='visual99_armed';
 }catch(e){S.error=String(e?.message??e);S.reason='error';}
}
function stop(reason='stopped'){S.enabled=false;release();const clear=W.KVPV_V1?.timers?.clearInterval??W.clearInterval;if(S.timer!=null&&typeof clear==='function')clear(S.timer);S.timer=null;S.reason=reason;}
function status(){return {enabled:S.enabled,actorMatch:!!owned(),excluded:excluded(),pollMs:1000,visualFactor:VISUAL_FACTOR,hookActive:!!S.hook,applied:S.applied,observedActions:S.observed.slice(),matched:S.matched,lastAction:S.lastAction,reason:S.reason,error:S.error,visualOnly:true,nativeMovementPreserved:true};}
W.KVPV_MOVE_VISUAL99=Object.freeze({tick,stop,status});
const schedule=W.KVPV_V1?.timers?.setInterval??W.setInterval;
if(typeof W.setInterval==='function'&&typeof schedule==='function')S.timer=schedule(tick,1000);
tick();
})();
