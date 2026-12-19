/* ===== KVPV SRC =====
 * Native adapter một cửa (deep-dive 2026-12-20, mục 1 lộ trình).
 * Bốn đường native nóng/mong manh nhất gom về đây: nhân vật
 * (_Ba._rJ._O$.ins, 372 lượt), scene (_Ba._$a._yo.ins, 196), bảng skill
 * selector (_rtt/_wet), panel manager (_ft._Y4n.ins / window_WinMgr).
 * Khi native còn nguyên, adapter trả đúng object cũ, không đổi hành vi.
 * Chỉ khi tên biến đổi sau update game mới đi đường dự phòng: quét các
 * đường thay thế đã biết và kiểm chứng hình dạng object (actorId/isDead,
 * intoSce/curSceneId, open/close/isOpened, mảng row skill) trước khi nhận.
 * Caller chuyển dần sang KVPV_NATIVE; đường trực tiếp cũ vẫn chạy.
 */
export function call_KVPV_NATIVE_user(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["user"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.user is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_scene(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["scene"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.scene is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_panelManager(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["panelManager"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.panelManager is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_selectorRows(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["selectorRows"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.selectorRows is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_status(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_1};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_scene_2};
export {__esmLocal3 as local_panelManager_3};
export {__esmLocal4 as local_selectorRows_4};
export {__esmLocal5 as local_status_5};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';const W=window;
 const isObj=v=>!!v&&(typeof v==='object'||typeof v==='function');
 const safe=fn=>{try{return fn();}catch(_){return null;}};
 // Hình dạng nhân vật: có actorId hoặc cờ isDead. Không đoán theo tên.
 const looksUser=v=>isObj(v)&&('actorId' in v||'isDead' in v);
 const looksScene=v=>isObj(v)&&('intoSce' in v||'curSceneId' in v||'isInMission' in v);
 const looksPanel=v=>isObj(v)&&typeof v.open==='function'&&(typeof v.isOpened==='function'||typeof v.close==='function');
 const user=__captureESMFunction((__esmLocal1=(()=>{
   const primary=safe(()=>W._Ba?._rJ?._O$?.ins);
   if(looksUser(primary))return primary;
   // Dự phòng khi _rJ/_O$ đổi tên: nhánh _Ba nào có .ins mang actorId.
   const ba=safe(()=>W._Ba);
   if(isObj(ba))for(const k of Object.keys(ba)){
     const cand=safe(()=>ba[k]?._O$?.ins)??safe(()=>ba[k]?.ins);
     if(looksUser(cand))return cand;
   }
   return primary??null;
 })),"user");
 const scene=__captureESMFunction((__esmLocal2=(()=>{
   const primary=safe(()=>W._Ba?._$a?._yo?.ins);
   if(looksScene(primary))return primary;
   const ba=safe(()=>W._Ba);
   if(isObj(ba))for(const k of Object.keys(ba)){
     const cand=safe(()=>ba[k]?._yo?.ins)??safe(()=>ba[k]?.ins);
     if(looksScene(cand))return cand;
   }
   return primary??null;
 })),"scene");
 const panelManager=__captureESMFunction((__esmLocal3=(()=>{
   const candidates=[safe(()=>W._ft?._Y4n?.ins),safe(()=>W.window_WinMgr),safe(()=>W._j?.ins)];
   for(const c of candidates)if(looksPanel(c))return c;
   return candidates[0]??null;
 })),"panelManager");
 // Bảng skill selector: _rtt (active) / _wet (common). Dự phòng: thuộc
 // tính mảng nào mà row đầu là mảng có phần tử đầu là số skill id.
 const rowArray=v=>Array.isArray(v)&&v.every(r=>Array.isArray(r));
 const selectorRows=__captureESMFunction((__esmLocal4=((selector)=>{
   if(!isObj(selector))return {active:[],common:[],source:'none'};
   if(rowArray(selector._rtt)||rowArray(selector._wet))
     return {active:rowArray(selector._rtt)?selector._rtt:[],common:rowArray(selector._wet)?selector._wet:[],source:'native'};
   const arrays=Object.keys(selector).filter(k=>rowArray(selector[k])&&selector[k].length&&Number.isFinite(Number(selector[k][0]?.[0])));
   return {active:arrays.length?selector[arrays[0]]:[],common:arrays.length>1?selector[arrays[1]]:[],source:arrays.length?'fallback':'none'};
 })),"selectorRows");
 const status=__captureESMFunction((__esmLocal5=(()=>({
   user:looksUser(safe(()=>W._Ba?._rJ?._O$?.ins))?'native':(user()?'fallback':'missing'),
   scene:looksScene(safe(()=>W._Ba?._$a?._yo?.ins))?'native':(scene()?'fallback':'missing'),
   panelManager:looksPanel(safe(()=>W._ft?._Y4n?.ins))?'native':(panelManager()?'fallback':'missing'),
 }))),"status");
 W.KVPV_NATIVE=Object.freeze({user,scene,panelManager,selectorRows,status});
})),""))();
}
export {getKVPV_NATIVE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_NATIVE(){return globalThis.KVPV_NATIVE;},
});
