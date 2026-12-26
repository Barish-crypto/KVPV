/* ===== KVPV SRC =====
 * Kiểm tra game và nhân vật đã sẵn sàng trước khi module khác chạy.
 * window.KVPV_CHECK() chỉ đọc trạng thái bundle. Không start combat, không mở map, không gửi RPC.
 * Thiếu WASM hoặc WASM lỗi thì kết luận bằng JS, không ném lỗi vào caller.
 */
import {getKVPV_BOSS_LOG as __getKVPV0, getKVPV_COMBAT_ENGINE as __getKVPV2, getKVPV_RED_DOT_MODULE as __getKVPV3, getKVPV_V1 as __getKVPV4} from '../api.mjs';
import {call_KVPV_COMBAT_ENGINE_status as __callKVPV0} from "./09-combat-engine.mjs";
export function call_KVPV_CHECK(...args){const fn=globalThis["KVPV_CHECK"];if(typeof fn!=='function')throw Error("KVPV_CHECK is not available");return Reflect.apply(fn,fn,args);}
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
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_KVPV_CHECK_1};
export {__esmLocal2 as local_check_2};
export {__esmLocal3 as local_anonymous_20_20_3};
export {__esmLocal4 as local_anonymous_22_27_4};
export {__esmLocal5 as local_anonymous_23_37_5};
export {__esmLocal6 as local_anonymous_24_31_6};
export {__esmLocal7 as local_anonymous_25_23_7};
export {__esmLocal8 as local_anonymous_29_34_8};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  window.KVPV_CHECK=__captureESMFunction((__esmLocal1=(function KVPV_CHECK(){
    const W=window,checks=[];
    let v1;

    function check(name,fn){
      try{checks.push({name,ok:fn()===true});}
      catch(error){checks.push({name,ok:false,error:String(error?.message??error).slice(0,160)});}
    }
    __esmLocal2=check;

    // Giữ lại v1 của check session để đọc build/diagnostics ở cuối,
    // khỏi gọi getter thêm hai lần; v1 rỗng thì đọc lại như cũ.
    check('session',__captureESMFunction((__esmLocal3=(()=>{
      v1=__getKVPV4();
      return !!v1&&!W.__KVPV_UNIVERSAL_HALTED;
    })),""));
    check('actor identity',__captureESMFunction((__esmLocal4=(()=>{
      const ownId=String(W.__KVPV_OWN_ACTOR_ID||'');
      return ownId!==''&&ownId===String(W._Ba?._rJ?._O$?.ins?.actorId??'');
    })),""));
    check('Red-dot progression core',__captureESMFunction((__esmLocal5=(()=>{
      const redDot=__getKVPV3();
      return typeof redDot?.start==='function'&&typeof redDot?.register==='function';
    })),""));
    check('single Boss combat',__captureESMFunction((__esmLocal6=(()=>
      typeof __getKVPV2()?.status==='function'&&__callKVPV0()?.singleSender===true)),""));
    check('combat log',__captureESMFunction((__esmLocal7=(()=>
      typeof __getKVPV0()?.start==='function')),""));

    const rustCore=W.__KVPV_RUST_CORE;
    const checkCount=checks.length;
    const wasm=typeof rustCore?.preflightReady==='function'&&checkCount<=32;
    const checkMask=checks.reduce(__captureESMFunction((__esmLocal8=((mask,item,index)=>
      item.ok?mask|(1<<index):mask)),""),0);
    const requiredMask=checkCount===32?0xFFFF_FFFF:(1<<checkCount)-1;
    // ready suy thẳng từ mask, khỏi duyệt checks thêm một lượt every().
    let ready=(checkMask>>>0)===requiredMask;
    if(wasm){try{ready=rustCore.preflightReady(checkMask,requiredMask)===1;}catch{/* fall through to the JS result above */}}
    const bundle=v1??__getKVPV4();
    return {ready,wasm,build:bundle?.build??null,checks,
      diagnostics:bundle?.diagnostics?.status?.()??null,
      note:'Readiness only; game movement, healing and server reach still require an observed fight.'};
  })),"KVPV_CHECK");
})),""))();
}
export {getKVPV_CHECK} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CHECK(){return globalThis.KVPV_CHECK;},
});
