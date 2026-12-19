/* ===== KVPV SRC =====
 * Cấm tiêu KNB.
 * window.KVPV_SPENDING_POLICY.allowKNB = false.
 * Không còn ngoại lệ cổ vũ KNB. Quét trả phí và mọi đường mua khác vẫn tắt. Module tiêu tiền phải đọc policy này trước khi gửi.
 * KVPV_SMELT_GUARD: cổng dung luyện dùng chung mọi làn (red-dot + engine).
 * Mặc định chỉ dung luyện bậc <=10 và sao <=1; bậc/sao không đọc được thì giữ lại.
 * Chỉnh qua KVPV_DAILY.config: smeltMaxStage, smeltMaxStar,
 * smeltProtectedItemIds, smeltProtectedUids. Que diêm/pháo hoa không bao giờ tự dùng.
 */

export function call_KVPV_SPENDING_POLICY_canDailyInspireKNB(...args){const target=globalThis["KVPV_SPENDING_POLICY"];const fn=globalThis["KVPV_SPENDING_POLICY"]?.["canDailyInspireKNB"];if(typeof fn!=='function')throw Error("KVPV_SPENDING_POLICY.canDailyInspireKNB is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_canDailyInspireKNB_1};
export function initialize(){

/* General KNB spending stays disabled. Paid sweeps and KNB inspiration stay off. */

(__captureESMFunction((__esmLocal0=(() => {

  const inspireMaps=Object.freeze([]);

  // Policy dùng chung. Module tiêu tiền phải đọc object này trước khi gửi.
  window.KVPV_SPENDING_POLICY=Object.freeze({allowKNB:false,

    dailyInspireKNBMaps:inspireMaps,

    canDailyInspireKNB:__captureESMFunction((__esmLocal1=(map=>inspireMaps.includes(Number(map)))),"canDailyInspireKNB"),

    reason:'No KNB spending. Paid dungeon sweeps and KNB inspiration are off.'});

  // Smelt guard (2026-12-14 live session): the game's auto-selected fusion
  // list included Bậc 14 gear and thần thú items. Never trust that list raw.
  // Stage/star are encoded in the item id (client _et.getStageById =
  // (id/1e5>>0)%100, getStarById = (id/1e3>>0)%10-1); prefer native _et when
  // present, fall back to the same arithmetic. Unreadable => keep the item.
  const smeltDefaults=Object.freeze({maxStage:10,maxStar:1});
  const smeltConfig=()=>{
    const c=window.KVPV_DAILY?.config||{}, o=window.KVPV_SMELT_GUARD_CONFIG||{};
    // Fail closed: an invalid override must not widen the guard back to
    // defaults over a tighter daily config, and protected lists from both
    // sources union (an empty/non-array override never erases protection).
    const num=(a,b,d)=>{const vals=[a,b].map(Number).filter(n=>Number.isFinite(n)&&n>=0);
      return vals.length?Math.min(...vals):d;};
    const ids=(a,b)=>new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].map(String));
    return {maxStage:num(o.maxStage,c.smeltMaxStage,smeltDefaults.maxStage),
      maxStar:num(o.maxStar,c.smeltMaxStar,smeltDefaults.maxStar),
      protectedItemIds:ids(o.protectedItemIds,c.smeltProtectedItemIds),
      protectedUids:ids(o.protectedUids,c.smeltProtectedUids)};
  };
  const itemStageStar=id=>{
    const n=Number(id);
    if(!Number.isSafeInteger(n)||n<=0)return null;
    const et=window._et;
    let stage=typeof et?.getStageById==='function'?Number(et.getStageById(n)):NaN;
    let star=typeof et?.getStarById==='function'?Number(et.getStarById(n)):NaN;
    if(!Number.isInteger(stage))stage=Math.floor(n/1e5)%100;
    if(!Number.isInteger(star))star=Math.floor(n/1e3)%10-1;
    if(!Number.isInteger(stage)||stage<0||!Number.isInteger(star)||star<-1)return null;
    return {stage,star:Math.max(0,star)};
  };
  const normName=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  window.KVPV_SMELT_GUARD=Object.freeze({
    defaults:smeltDefaults,
    config:smeltConfig,
    // rows: native bag rows [itemId, count, uid, ...]. Returns kept rows only.
    filter(rows){
      if(!Array.isArray(rows))return [];
      const cfg=smeltConfig();
      return rows.filter(row=>{
        if(!Array.isArray(row)||row[2]==null)return false;
        const id=Number(row[0]),uid=String(row[2]);
        if(cfg.protectedItemIds.has(String(id))||cfg.protectedUids.has(uid))return false;
        const ss=itemStageStar(id);
        if(!ss)return false; // fail-closed: unreadable tier/star stays in bag
        return ss.stage<=cfg.maxStage&&ss.star<=cfg.maxStar;
      });
    },
    // Abigail accumulates fireworks matches (que diêm) to open more layers:
    // never auto-use matches / fireworks items from bag or quick-use popup.
    isFireworksItem(id,name){
      const n=normName(name??window._et?.getNameById?.(Number(id))??'');
      return n.includes('que diem')||n.includes('phao hoa');
    },
  });

})),""))();


}
export {getKVPV_SPENDING_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SPENDING_POLICY(){return globalThis.KVPV_SPENDING_POLICY;},
});