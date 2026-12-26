/* ===== KVPV SRC =====
 * Chính sách phiên tài khoản.
 * Đọc focus của tab: pauseWhenHidden=false, backgroundTickMs=1, unfocusedTickMs=1.
 * Module khác hỏi pollingGap() để biết được tick khi cửa sổ không focus.
 * File này không gửi RPC, không đánh, không đổi map.
 */

export function call_KVPV_ACCOUNT_POLICY_pollingGap(...args){const target=globalThis["KVPV_ACCOUNT_POLICY"];const fn=globalThis["KVPV_ACCOUNT_POLICY"]?.["pollingGap"];if(typeof fn!=='function')throw Error("KVPV_ACCOUNT_POLICY.pollingGap is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ACCOUNT_POLICY_status(...args){const target=globalThis["KVPV_ACCOUNT_POLICY"];const fn=globalThis["KVPV_ACCOUNT_POLICY"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_ACCOUNT_POLICY.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_focused_1};
export {__esmLocal2 as local_pollingGap_2};
export {__esmLocal3 as local_status_3};
export {__esmLocal4 as local_anonymous_39_87_4};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  const W=window;
  const config={pauseWhenHidden:false,backgroundTickMs:1,unfocusedTickMs:1};

  const focused=__captureESMFunction((__esmLocal1=((doc=W.document) =>
    typeof doc?.hasFocus==='function'?doc.hasFocus():null)),"focused");

  // Same mode table as rust-core kvpv_account_polling_mode (hidden ->
  // background, unfocused -> unfocused, else 0); keep the two in sync.
  // Pure JS on purpose: pollingGap() runs on caller ticks
  // (12-basic-outside), where a WASM call for two branches only adds cost
  // and a missing/late core must never throw into the tick.
  const gapFor=(hidden,focus) =>
    hidden?config.backgroundTickMs:focus===false?config.unfocusedTickMs:0;

  const pollingGap=__captureESMFunction((__esmLocal2=(() => {
    const doc=W.document;
    return gapFor(doc?.hidden===true,focused(doc));
  })),"pollingGap");

  const skillId=__captureESMFunction((__esmLocal4=(row => Number(row?.[0]))),"");

  W.KVPV_ACCOUNT_POLICY=Object.freeze({config,pollingGap,status(){
    __esmLocal3=__captureESMMethod(this,"status","init");
    const actor=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
    const owner=String(W.__KVPV_OWN_ACTOR_ID??'');
    const roles=W._C?._Ba?.instance;
    const me=roles?.getRole?.(Number(actor))??roles?.getRole?.(actor);
    const types=W._d?._Yct;
    const component=type => me?.getComponent?.(type);
    const selector=component(types?._Eet);
    const doc=W.document;
    const hidden=doc?.hidden??null;
    const focus=focused(doc);
    return {
      actorId:actor,
      ownerId:owner,
      actorMatches:!!actor&&actor===owner,
      playerLoaded:!!me,
      hidden,
      pauseWhenHidden:config.pauseWhenHidden,
      backgroundTickMs:config.backgroundTickMs,
      focused:focus,
      pollingGapMs:gapFor(hidden===true,focus),
      wasm:typeof W.__KVPV_RUST_CORE?.accountPollingMode==='function',
      components:{
        selector:!!selector,
        combat:!!component(types?._Het),
        mover:!!component(types?._zet),
      },
      nativeSkillIds:[...new Set(
        [...(selector?._rtt??[]),...(selector?._wet??[])]
          .map(skillId)
          .filter(Number.isSafeInteger))],
      note:'Per-frame session; no fixed main/clone identity. Background browser/game throttling is not bypassed.',
    };
  }});
})),""))();
}
export {getKVPV_ACCOUNT_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_ACCOUNT_POLICY(){return globalThis.KVPV_ACCOUNT_POLICY;},
});
