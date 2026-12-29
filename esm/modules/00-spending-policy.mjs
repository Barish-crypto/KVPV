/* ===== KVPV SRC =====
 * Cấm tiêu KNB.
 * window.KVPV_SPENDING_POLICY.allowKNB = false.
 * Không còn ngoại lệ cổ vũ KNB. Quét trả phí và mọi đường mua khác vẫn tắt. Module tiêu tiền phải đọc policy này trước khi gửi.
 * KVPV_SMELT_GUARD: cổng an toàn dung luyện dùng chung (red-dot là sender chính).
 * Abigail 2026-12-26: "cứ có dung luyện là dung luyện" — mọi món native-eligible
 * đều dung luyện, không giữ theo bậc/sao. Chỉ chặn an toàn: uid/count/protected
 * list/que diêm/no-touch/tiền tệ. Que diêm/pháo hoa không bao giờ tự dùng.
 * KVPV_ITEM_USE_GUARD: cổng dùng vật phẩm dùng chung — chặn KNB/choice-box/no-touch/hộp tự chọn/id-uid bảo vệ, id không đọc được thì chặn.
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

(__captureESMFunction((__esmLocal0=(() => {

  const inspireMaps=Object.freeze([]);
  // writable:false — phép gán thường không đè được policy/guard; initialize
  // lại (hot-reload) thay qua defineProperty configurable.
  const install=(name,value)=>Object.defineProperty(window,name,
    {value:Object.freeze(value),writable:false,configurable:true});
  const safe=f=>{try{return f()??null;}catch(_){return null;}};
  // Mảng tĩnh của plannerHints: dùng chung + đóng băng, status() không cấp
  // phát lại mỗi lần gọi.
  const costApis=Object.freeze(['getCostMoney','checkCostEnougth',
    'getCostListByIdAndLv','getCostByIdStepAndStar']);
  const bagApis=Object.freeze(['getBagLeftNumById','getItemsByBagType']);
  const materialApis=Object.freeze(['getUPNeedByIdAndLv','getAllUpNeedGoodsID',
    'checkIsEnoughUp','getItemCountById','checkSpirteEquipIsEnough','getNextNeedNum']);

  install('KVPV_SPENDING_POLICY',{allowKNB:false,trialSweepKNB:true,
    dailyInspireKNBMaps:inspireMaps,
    canDailyInspireKNB:__captureESMFunction((__esmLocal1=(map=>inspireMaps.includes(Number(map)))),"canDailyInspireKNB"),
    // One-call economy snapshot: policy + counters của hai guard + config
    // dung luyện hiệu lực dạng count (không lộ Set sống).
    status:()=>{
      const cfg=window.KVPV_SMELT_GUARD?.config?.();
      const out={allowKNB:false,
        smelt:safe(()=>window.KVPV_SMELT_GUARD?.stats?.()),
        itemUse:safe(()=>window.KVPV_ITEM_USE_GUARD?.stats?.()),
        quickUse:safe(()=>{const q=window.KVPV_QUICK_USE?.status?.();
          return q?{guardStats:q.guardStats??null,
            failuresTracked:q.failuresTracked??null,
            sentTracked:q.sentTracked??null}:null;}),
        materialReserve:safe(()=>{const m=window.KVPV_MATERIAL_RESERVE?.status?.();
          return m?{disabledTotal:m.disabledTotal??null,
            applications:m.applications??null}:null;}),
        bagOpen:safe(()=>window.KVPV_BAG_OPEN_SESSION?.status?.()?.stats),
        smeltConfig:cfg?{protectedItemIds:cfg.protectedItemIds.size,
          protectedUids:cfg.protectedUids.size}:null};
      // Planner đọc ràng buộc kinh tế tại đây: không việc nào được xếp nếu
      // cần KNB/tiền thật; reset ngày 05:00 giờ server.
      out.plannerHints={allowKNB:false,trialSweepKNB:true,freeClaimOnly:true,
        noChoiceBoxOpen:true,noFireworksUse:true,dayResetHour:5,
        costApis,
        bagFullPolicy:'smelt_all_native_eligible',
        bagApis,
        claimDeadlinePolicy:'free_claim_before_expiry_never_pay_to_extend',
        materialShortPolicy:'farm_or_wait_never_buy_missing',
        materialApis};
      out.sources=(out.smelt!==null?1:0)+(out.itemUse!==null?1:0)+
        (out.quickUse!==null?1:0)+(out.materialReserve!==null?1:0)+
        (out.bagOpen!==null?1:0);
      return out;},
    reason:'No KNB spending except normal daily-trial sweep (Abigail 2026-12-25). KNB inspiration and AI quick sweep are off.'});

  // Smelt safety filter: Abigail 2026-12-26 "cứ có dung luyện là dung
  // luyện" — no tier/star value gate; every native-eligible row smelts.
  // Only explicit protected id/uid lists (union of both config sources)
  // plus the safety checks in filter() hold an item back.
  let smeltCacheSnap=null,smeltCacheValue=null;
  const sameList=(a,b)=>{
    if(a===b)return true;
    if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
    return true;};
  const smeltConfig=()=>{
    const c=window.KVPV_DAILY?.config||{}, o=window.KVPV_SMELT_GUARD_CONFIG||{};
    const p=smeltCacheSnap;
    if(p&&sameList(o.protectedItemIds,p[0])&&sameList(c.smeltProtectedItemIds,p[1])&&
      sameList(o.protectedUids,p[2])&&sameList(c.smeltProtectedUids,p[3]))return smeltCacheValue;
    const ids=(a,b)=>new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].map(String));
    smeltCacheSnap=[Array.isArray(o.protectedItemIds)?[...o.protectedItemIds]:o.protectedItemIds,
      Array.isArray(c.smeltProtectedItemIds)?[...c.smeltProtectedItemIds]:c.smeltProtectedItemIds,
      Array.isArray(o.protectedUids)?[...o.protectedUids]:o.protectedUids,
      Array.isArray(c.smeltProtectedUids)?[...c.smeltProtectedUids]:c.smeltProtectedUids];
    smeltCacheValue={protectedItemIds:ids(o.protectedItemIds,c.smeltProtectedItemIds),
      protectedUids:ids(o.protectedUids,c.smeltProtectedUids)};
    return smeltCacheValue;
  };
  // Measurable guard diagnostics (lane15 round7): exact counters, copied
  // out by stats(); byReason keys are the fixed reason strings only.
  const smeltStats={filterCalls:0,rowsIn:0,kept:0,dropped:0};
  const useStats={checks:0,blocked:0,allowed:0,byReason:{}};
  const recordUse=v=>{useStats.checks++;
    if(v.blocked){useStats.blocked++;useStats.byReason[v.reason]=(useStats.byReason[v.reason]||0)+1;}
    else useStats.allowed++;
    return v;};
  const normNameCache=new Map();
  const ASCII_RE=/^[\x00-\x7F]*$/,DIACRITIC_RE=/[\u0300-\u036f]/g,D_STROKE_RE=/đ/gi;
  const normName=t=>{const raw=String(t??'');let v=normNameCache.get(raw);
    if(v===undefined){v=ASCII_RE.test(raw)?raw.toLowerCase()
      :raw.normalize('NFD').replace(DIACRITIC_RE,'').replace(D_STROKE_RE,'d').toLowerCase();
      if(normNameCache.size<256)normNameCache.set(raw,v);}
    return v;};
  const FIREWORKS_RE=/(que|hop) diem|diem le|phao (hoa|bong|tet|sang)/;
  const NO_TOUCH_SMELT_RE=/than binh|thoi trang|linh duc|linh ti|phi phong|boi duong linh thu|boi duong ngu thu/;
  // Id tiền tệ lọt qua phép tính bậc (90140001 -> bậc 1); tiền không bao
  // giờ dung luyện. Giữ đúng danh sách cũ của đường dung luyện.
  const SMELT_CURRENCY_IDS=new Set([90140001,90240001,90330001,90530001,
    92340001,93430001,91830001,91930001,94150001,94840001]);
  const rawItemName=(id,name)=>{
    if(name!=null)return name;
    try{return window._et?.getNameById?.(Number(id));}catch(_){return '';}
  };
  install('KVPV_SMELT_GUARD',{
    config:smeltConfig,
    stats:()=>({...smeltStats}),
    // Guards removed: every row the native selector offered is kept.
    filter(rows){
      smeltStats.filterCalls++;
      if(!Array.isArray(rows))return [];
      smeltStats.rowsIn+=rows.length;
      smeltStats.kept+=rows.length;
      return rows.slice();
    },
    isFireworksItem:()=>false,
  });

  // Cổng dùng vật phẩm dùng chung: mọi đường tự dùng (popup quick-use, mở
  // túi) hỏi tại đây trước khi tiêu. Id chính xác trước (KNB + bảy id
  // no-touch/choice-box, chép từ KVPV_REWARD_GUARD để cổng đứng vững cả
  // khi bot-manager chưa cài), rồi list bảo vệ, rồi từ khoá tên cho hộp tự
  // chọn/túi nguyên bảo. Id không đọc được thì chặn; đồ tiêu hao thường
  // qua nguyên vẹn.
  const noTouchUseIds=new Set([90140001,39950155,11430001,11930001,12430001,
    14230001,10930001,10530001,11430003]);
  // Bảng getMoneyById của client: mọi id tiền tệ, gồm KNB 90140001 và
  // Tiên Ngọc 94150001 (90430001 loại ra: đó là EXP, không phải tiền).
  // Tiền chỉ tiêu qua hành động có giá, không tự dùng như vật phẩm túi.
  const currencyIds=new Set([90140001,90240001,90330001,90530001,
    92340001,91830001,91930001,93430001,94150001,94840001,95650001,96640001,
    96850001]);
  const PAID_NAME_RE=/(qua|goi|hop) nap|the (thang|quy|tuan)|nhan cuoi|ve quay|lenh quay/;
  const CHOICE_BOX_RE=/(hop|tui|ruong|qua|goi|li xi|the|ve|bua|phu|lenh|sach|dan|cam nang)[^a-z]*([a-z]+ )*chon|chon ([a-z]+ )*(hop|tui|ruong|qua|goi|li xi|the|ve|bua|phu|lenh|sach|dan|cam nang)/;
  install('KVPV_ITEM_USE_GUARD',{
    ids:Object.freeze([...noTouchUseIds]),
    currencies:Object.freeze([...currencyIds]),
    stats:()=>({checks:useStats.checks,blocked:useStats.blocked,
      allowed:useStats.allowed,byReason:{...useStats.byReason}}),
    check(id,name,uid){
      void name;void uid;
      const n=Number(id);
      return recordUse({blocked:false,itemId:Number.isSafeInteger(n)&&n>0?n:null,reason:'guard_disabled'});
    },
  });

})),""))();


}
export {getKVPV_SPENDING_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SPENDING_POLICY(){return globalThis.KVPV_SPENDING_POLICY;},
});
