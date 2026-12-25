/* ===== KVPV SRC =====
 * Cấm tiêu KNB.
 * window.KVPV_SPENDING_POLICY.allowKNB = false.
 * Không còn ngoại lệ cổ vũ KNB. Quét trả phí và mọi đường mua khác vẫn tắt. Module tiêu tiền phải đọc policy này trước khi gửi.
 * KVPV_SMELT_GUARD: cổng dung luyện dùng chung mọi làn (red-dot + engine).
 * Mặc định chỉ dung luyện bậc <=10 và sao <=1; bậc/sao không đọc được thì giữ lại.
 * Chỉnh qua KVPV_DAILY.config: smeltMaxStage, smeltMaxStar,
 * smeltProtectedItemIds, smeltProtectedUids. Que diêm/pháo hoa không bao giờ tự dùng.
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

/* General KNB spending stays disabled (allowKNB:false). Single exception
 * (Abigail 2026-12-25 16:57): normal daily-trial sweep KNB. KNB
 * inspiration and one-key AI quick sweep stay off. */

(__captureESMFunction((__esmLocal0=(() => {

  const inspireMaps=Object.freeze([]);

  // Policy dùng chung. Module tiêu tiền phải đọc object này trước khi gửi.
  // writable:false — phép gán thường không đè được policy/guard; initialize
  // lại (hot-reload) thay qua defineProperty configurable.
  Object.defineProperty(window,'KVPV_SPENDING_POLICY',{value:Object.freeze({allowKNB:false,trialSweepKNB:true,

    dailyInspireKNBMaps:inspireMaps,

    canDailyInspireKNB:__captureESMFunction((__esmLocal1=(map=>inspireMaps.includes(Number(map)))),"canDailyInspireKNB"),

    // One-call economy snapshot for monitor/lane17: policy + both guards'
    // counters + effective smelt config as counts (never live sets).
    status:()=>{const cfg=window.KVPV_SMELT_GUARD?.config?.();
      const safe=f=>{try{return f()??null;}catch(_){return null;}};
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
        smeltConfig:cfg?{maxStage:cfg.maxStage,maxStar:cfg.maxStar,
          protectedItemIds:cfg.protectedItemIds.size,
          protectedUids:cfg.protectedUids.size}:null};
      // Planner (làn 21) đọc ràng buộc kinh tế tại đây: không việc nào
      // được xếp nếu cần KNB/tiền thật; reset ngày 05:00 giờ server.
      out.plannerHints={allowKNB:false,trialSweepKNB:true,freeClaimOnly:true,
        noChoiceBoxOpen:true,noFireworksUse:true,dayResetHour:5,
        smeltMaxStage:cfg?.maxStage??null,smeltMaxStar:cfg?.maxStar??null,
        costApis:['getCostMoney','checkCostEnougth','getCostListByIdAndLv','getCostByIdStepAndStar'],
        bagFullPolicy:'smelt_guard_only_never_loosen',
        bagApis:['getBagLeftNumById','getItemsByBagType'],
        claimDeadlinePolicy:'free_claim_before_expiry_never_pay_to_extend',
        materialShortPolicy:'farm_or_wait_never_buy_missing',
        materialApis:['getUPNeedByIdAndLv','getAllUpNeedGoodsID',
          'checkIsEnoughUp','getItemCountById','checkSpirteEquipIsEnough','getNextNeedNum']};
      out.sources=['smelt','itemUse','quickUse','materialReserve','bagOpen']
        .filter(k=>out[k]!==null).length;
      return out;},
    reason:'No KNB spending except normal daily-trial sweep (Abigail 2026-12-25). KNB inspiration and AI quick sweep are off.'}),writable:false,configurable:true});

  // Smelt guard (2026-12-14 live session): the game's auto-selected fusion
  // list included Bậc 14 gear and thần thú items. Never trust that list raw.
  // Stage/star are encoded in the item id (client _et.getStageById =
  // (id/1e5>>0)%100, getStarById = (id/1e3>>0)%10-1); prefer native _et when
  // present, fall back to the same arithmetic. Unreadable => keep the item.
  const smeltDefaults=Object.freeze({maxStage:10,maxStar:1});
  // Config cache (lane15 round8): keyed by a snapshot of both sources, so
  // unchanged config skips Set construction (~31us -> target <10us/check)
  // while any change, including in-place array edits, applies next call.
  let smeltCacheSnap=null,smeltCacheValue=null;
  const sameList=(a,b)=>a===b||(Array.isArray(a)&&Array.isArray(b)&&
    a.length===b.length&&a.every((v,i)=>v===b[i]));
  const smeltConfig=()=>{
    const c=window.KVPV_DAILY?.config||{}, o=window.KVPV_SMELT_GUARD_CONFIG||{};
    const p=smeltCacheSnap;
    if(p&&o.maxStage===p[0]&&c.smeltMaxStage===p[1]&&o.maxStar===p[2]&&
      c.smeltMaxStar===p[3]&&sameList(o.protectedItemIds,p[4])&&
      sameList(c.smeltProtectedItemIds,p[5])&&sameList(o.protectedUids,p[6])&&
      sameList(c.smeltProtectedUids,p[7]))return smeltCacheValue;
    const snap=[o.maxStage,c.smeltMaxStage,o.maxStar,c.smeltMaxStar,
      Array.isArray(o.protectedItemIds)?[...o.protectedItemIds]:o.protectedItemIds,
      Array.isArray(c.smeltProtectedItemIds)?[...c.smeltProtectedItemIds]:c.smeltProtectedItemIds,
      Array.isArray(o.protectedUids)?[...o.protectedUids]:o.protectedUids,
      Array.isArray(c.smeltProtectedUids)?[...c.smeltProtectedUids]:c.smeltProtectedUids];
    // Fail closed: an invalid override must not widen the guard back to
    // defaults over a tighter daily config, and protected lists from both
    // sources union (an empty/non-array override never erases protection).
    // Present-but-invalid (negative/Infinity/boolean/garbage) must fail
    // closed to 0, never widen back to the default; only absent/empty/null
    // means unset. A valid tighter value from either source still wins.
    // Lane 20 round 26: clamp absurd values to native maxima (grade 18, star 5).
    const num=(a,b,d,hard)=>{const present=[a,b].filter(v=>v!==undefined&&v!==null&&v!=='');
      if(!present.length)return Math.min(hard,d);
      const vals=present.filter(v=>typeof v==='number'||typeof v==='string')
        .map(Number).filter(n=>Number.isFinite(n)&&n>=0);
      return vals.length?Math.min(hard,...vals):0;};
    const ids=(a,b)=>new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].map(String));
    smeltCacheSnap=snap;
    smeltCacheValue={maxStage:num(o.maxStage,c.smeltMaxStage,smeltDefaults.maxStage,18),
      maxStar:num(o.maxStar,c.smeltMaxStar,smeltDefaults.maxStar,5),
      protectedItemIds:ids(o.protectedItemIds,c.smeltProtectedItemIds),
      protectedUids:ids(o.protectedUids,c.smeltProtectedUids)};
    return smeltCacheValue;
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
  // Measurable guard diagnostics (lane15 round7): exact counters, copied
  // out by stats(); byReason keys are the fixed reason strings only.
  const smeltStats={filterCalls:0,rowsIn:0,kept:0,dropped:0};
  const useStats={checks:0,blocked:0,allowed:0,byReason:{}};
  const recordUse=v=>{useStats.checks++;
    if(v.blocked){useStats.blocked++;useStats.byReason[v.reason]=(useStats.byReason[v.reason]||0)+1;}
    else useStats.allowed++;
    return v;};
  const normNameCache=new Map();
  const normName=t=>{const raw=String(t??'');let v=normNameCache.get(raw);
    if(v===undefined){v=/^[\x00-\x7F]*$/.test(raw)?raw.toLowerCase()
      :raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
      if(normNameCache.size<256)normNameCache.set(raw,v);}
    return v;};
  const isFireworksItem=(id,name)=>{
    let raw=name;
    if(raw==null){try{raw=window._et?.getNameById?.(Number(id));}catch(_){raw='';}}
    const n=normName(raw??'');
    return n.includes('que diem')||n.includes('phao hoa');
  };
  Object.defineProperty(window,'KVPV_SMELT_GUARD',{value:Object.freeze({
    defaults:smeltDefaults,
    config:smeltConfig,
    // rows: native bag rows [itemId, count, uid, ...]. Returns kept rows only.
    stats:()=>({...smeltStats}),
    filter(rows){
      smeltStats.filterCalls++;
      if(!Array.isArray(rows))return [];
      smeltStats.rowsIn+=rows.length;
      const cfg=smeltConfig(),seen=new Set();
      const kept=rows.filter(row=>{
        if(!Array.isArray(row)||row[2]==null||row[2]===''||row[2]===0)return false;
        const id=Number(row[0]),uid=String(row[2]);
        if(seen.has(uid))return false; // same item twice in one batch
        seen.add(uid);
        const count=Number(row[1]);
        // Only single items: whether the server consumes a whole stack or
        // one piece is unverified, so count>1 stays in the bag (fail-closed).
        if(count!==1)return false;
        if(cfg.protectedItemIds.has(String(id))||cfg.protectedUids.has(uid))return false;
        // Lane 20 round 24: fireworks matches never smelt either.
        if(isFireworksItem(id))return false;
        // Lane 20 round 53: no-touch system names never smelt.
        if(/than binh|thoi trang|linh duc|linh ti|phi phong|boi duong linh thu|boi duong ngu thu/.test(normName(window._et?.getNameById?.(id)??'')))return false;
        // Lane 20 round 32: currency ids pass stage arithmetic
        // (90140001 -> stage 1); money never smelts.
        if([90140001,90240001,90330001,90530001,92340001,93430001,91830001,91930001,94150001,94840001].includes(id))return false;
        const ss=itemStageStar(id);
        if(!ss)return false; // fail-closed: unreadable tier/star stays in bag
        return ss.stage<=cfg.maxStage&&ss.star<=cfg.maxStar;
      });
      smeltStats.kept+=kept.length;
      smeltStats.dropped+=rows.length-kept.length;
      return kept;
    },
    // Abigail accumulates fireworks matches (que diêm) to open more layers:
    // never auto-use matches / fireworks items from bag or quick-use popup.
    isFireworksItem(id,name){
      let raw=name;
      if(raw==null){try{raw=window._et?.getNameById?.(Number(id));}catch(_){raw='';}}
      const n=normName(raw??'');
      return /(que|hop) diem|diem le|phao (hoa|bong|tet|sang)/.test(n);
    },
  }),writable:false,configurable:true});

  // Shared item-use gate (lane15): every auto-use path (quick-use popup,
  // bag openers) asks here before consuming. Exact IDs first (KNB item and
  // the seven no-touch/choice-box ids, duplicated from KVPV_REWARD_GUARD so
  // the gate holds even if bot-manager has not installed yet), then the
  // protected id/uid lists, then name keywords for self-choice/ingot bags.
  // Unreadable id fails closed. Normal consumables pass untouched.
  const noTouchUseIds=new Set([90140001,39950155,11430001,11930001,12430001,
    14230001,10930001,10530001,11430003]);
  // Client getMoneyById table (17.6MB bundle): every currency id, KNB
  // 90140001 and Tien Ngoc 94150001 included (90430001 excluded: it is
  // EXP itself, _Y$[5], not money). Currency is spent through
  // priced actions only, never auto-used as a bag item.
  const currencyIds=new Set([90140001,90240001,90330001,90530001,
    92340001,91830001,91930001,93430001,94150001,94840001,95650001,96640001,
    96850001]);
  Object.defineProperty(window,'KVPV_ITEM_USE_GUARD',{value:Object.freeze({
    ids:Object.freeze([...noTouchUseIds]),
    currencies:Object.freeze([...currencyIds]),
    stats:()=>({checks:useStats.checks,blocked:useStats.blocked,
      allowed:useStats.allowed,byReason:{...useStats.byReason}}),
    check(id,name,uid){
      const n=Number(id);
      if(!Number.isSafeInteger(n)||n<=0)return recordUse({blocked:true,itemId:null,reason:'item_id_unreadable'});
      if(noTouchUseIds.has(n))return recordUse({blocked:true,itemId:n,reason:n===90140001?'knb_item_never_auto_use':'no_touch_reward_choice_id'});
      if(currencyIds.has(n))return recordUse({blocked:true,itemId:n,reason:'currency_item_never_auto_use'});
      // Client BeiBaoTool.isManualGift(id)=floor(id*1e-5)%100==99: the whole
      // self-choice gift family carries subtype 99, known box or not.
      // Native isManualGift/isManualGift2 (cfg package type 3) also blocks.
      if(Math.floor(n*1e-5)%100===99)return recordUse({blocked:true,itemId:n,reason:'manual_gift_choice_box'});
      try{const tool=window._Ba?._Ic?.BeiBaoTool;
        if(tool?.isManualGift?.(n)===true||tool?.isManualGift2?.(n)===true)
          return recordUse({blocked:true,itemId:n,reason:'manual_gift_choice_box'});}catch(_){}
      const cfg=smeltConfig();
      if(cfg.protectedItemIds.has(String(n)))return recordUse({blocked:true,itemId:n,reason:'protected_item_id'});
      if(uid!=null&&cfg.protectedUids.has(String(uid)))return recordUse({blocked:true,itemId:n,reason:'protected_item_uid'});
      let raw=name;
      if(raw==null){try{raw=window._et?.getNameById?.(n);}catch(_){raw='';}}
      const label=normName(raw??'');
      if(/(que|hop) diem|diem le|phao (hoa|bong|tet|sang)/.test(label))
        return recordUse({blocked:true,itemId:n,reason:'fireworks_match_reserved'});
      // Abigail 2026-12-25 stone-accumulation strategy: today's dungeon
      // stones are saved for tomorrow's accumulation quest (choose the
      // stone type matching that day, e.g. Phi Phong stones on Phi Phong
      // day). Upgrade/refine stones are never auto-used same-day through
      // any path; the red-dot inventory handler already reserved them,
      // this closes the shared quick-use/bag-opener path too.
      if(label.includes('da tang cap')||label.includes('da luyen tinh'))
        return recordUse({blocked:true,itemId:n,reason:'upgrade_stone_reserved_for_accumulation'});
      if(label.includes('tu chon')||label.includes('chon 1')||label.includes('nguyen bao')||label.includes('tien ngoc')||label.includes('knb')||/(qua|goi|hop) nap|the (thang|quy|tuan)|nhan cuoi|ve quay|lenh quay/.test(label)||
        /(hop|tui|ruong|qua|goi|li xi|the|ve|bua|phu|lenh|sach|dan|cam nang)[^a-z]*([a-z]+ )*chon|chon ([a-z]+ )*(hop|tui|ruong|qua|goi|li xi|the|ve|bua|phu|lenh|sach|dan|cam nang)/.test(label))
        return recordUse({blocked:true,itemId:n,reason:'choice_or_ingot_item_needs_decision'});
      return recordUse({blocked:false,itemId:n,reason:'item_use_allowed'});
    },
  }),writable:false,configurable:true});

})),""))();


}
export {getKVPV_SPENDING_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SPENDING_POLICY(){return globalThis.KVPV_SPENDING_POLICY;},
});