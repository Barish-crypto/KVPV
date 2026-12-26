/* ===== KVPV SRC =====
 * Nhặt đồ lãnh địa khi job daily đang là lanhdia.
 * Chỉ xét mục tiêu type 1, máu đọc từ property hp, tên thuộc một trong bốn nhóm: thần binh, thời trang, linh tí, linh dực.
 * Luật version 2 ghi nhóm đã thấy trong state.territoryLoot. Nhóm đã xử lý thì bỏ qua, không nhặt thêm ngoài bốn nhóm đó.
 * cutoff=0 nghĩa là đánh hết máu boss rồi mới chuyển sang boss khác; không giữ lại 11% như cũ.
 * Chỉ chạy đúng actor và khi chưa halt.
 */
import {getKVPV_DAILY as __getKVPV0} from '../api.mjs';
export function call_KVPV_TERRITORY_LOOT_decide(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["decide"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.decide is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TERRITORY_LOOT_shouldBlock(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["shouldBlock"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.shouldBlock is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TERRITORY_LOOT_percent(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["percent"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.percent is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TERRITORY_LOOT_lootKind(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["lootKind"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.lootKind is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TERRITORY_LOOT_status(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TERRITORY_LOOT_setCutoff(...args){const target=globalThis["KVPV_TERRITORY_LOOT"];const fn=globalThis["KVPV_TERRITORY_LOOT"]?.["setCutoff"];if(typeof fn!=='function')throw Error("KVPV_TERRITORY_LOOT.setCutoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_1_1_0};
export {__esmLocal1 as local_prop_1};
export {__esmLocal2 as local_lootKind_2};
export {__esmLocal3 as local_anonymous_7_203_3};
export {__esmLocal4 as local_percent_4};
export {__esmLocal5 as local_active_5};
export {__esmLocal6 as local_shouldBlock_6};
export {__esmLocal7 as local_anonymous_10_206_7};
export {__esmLocal8 as local_decide_8};
export {__esmLocal9 as local_dead_9};
export {__esmLocal10 as local_anonymous_14_71_10};
export {__esmLocal11 as local_eligible_11};
export {__esmLocal12 as local_anonymous_16_25_12};
export {__esmLocal13 as local_anonymous_16_85_13};
export {__esmLocal14 as local_anonymous_17_56_14};
export {__esmLocal15 as local_anonymous_17_91_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local_setCutoff_17};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');
  let cutoff=0,last={reason:'waiting_territory',selected:null,skipped:[]};
  const prop=__captureESMFunction((__esmLocal1=((o,k)=>o?.property?.get?.(k))),"prop");
  // Cụm tên đệm sẵn khoảng trắng hai đầu để khớp nguyên từ, không khớp
  // substring (vd "linh tinh" không dính nhóm linh ti).
  const groups={weapon:' than binh ',fashion:' thoi trang ',talisman:' linh ti ',wings:' linh duc '};
  const groupKeys=Object.keys(groups);
  const lootKindCache=new Map();
  function lootKind(name){
    const raw=String(name??'');
    let kind=lootKindCache.get(raw);
    if(kind!==undefined)return kind;
    const text=' '+raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d')
      .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
    kind=groupKeys.find(__captureESMFunction((__esmLocal3=(key=>text.includes(groups[key]))),""))??null;
    if(lootKindCache.size<128)lootKindCache.set(raw,kind);
    return kind;
  }
__esmLocal2=lootKind;

  function percent(target){
    const hp=prop(target,'hp');
    if(!Array.isArray(hp))return null;
    const current=Number(hp[0]),max=Number(hp[1]);
    return Number.isFinite(current)&&Number.isFinite(max)&&current>=0&&max>0
      ?current/max*100:null;
  }
__esmLocal4=percent;

  // Cổng rẻ (actor/halt/map) kiểm trước quickState() đắt hơn.
  function active(){
    return actor!==''&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId||'')
      &&!W.__KVPV_UNIVERSAL_HALTED
      &&Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])===2164
      &&__getKVPV0()?.quickState?.()?.job==='lanhdia';
  }
__esmLocal5=active;

  function shouldBlock(target){
    if(!active()||Number(prop(target,'type'))!==1||!lootKind(prop(target,'name')))return false;
    const pct=percent(target);
    if(pct===null||pct>cutoff)return false;
    const occ=Number(prop(target,'occ')),ids=W._Ba?._zLt?._VLt?.ins?.getBsList?.();
    return Array.isArray(ids)
      &&ids.some(__captureESMFunction((__esmLocal7=(id=>Number(id)===occ)),""));
  }
__esmLocal6=shouldBlock;

  function decide({ids,final,selected,target,state,alive,dead=__captureESMFunction((__esmLocal9=(()=>false)),"dead")}){
    // Cùng cổng active() như shouldBlock: halt/sai actor/sai map/sai job thì
    // không ghi skipped vĩnh viễn, không tuyên bố done. Để nguyên, chờ lượt sau.
    if(!active()){last={reason:'inactive_gate',selected:selected??null,skipped:[]};return {next:selected??null,done:false};}
    // Skipped theo ngày daily (reset 05:00 Asia/Saigon, công thức
    // 00-daily-clock): boss bị skip hôm qua không bị cấm cả hôm nay.
    const day=Math.floor((Date.now()+7200000)/86400000);
    let loot=state.territoryLoot;
    if(loot?.version!==2||loot?.day!==day)
      loot=state.territoryLoot={version:2,day,skipped:{},seenGroups:{}};
    const skipped=loot.skipped,seen=loot.seenGroups,list=Array.isArray(ids)?ids:[];
    const name=prop(target,'name'),kind=lootKind(name),pct=percent(target);
    if(Number(prop(target,'type'))===1&&kind){
      const occ=Number(prop(target,'occ'));
      const observed=list.find(__captureESMFunction((__esmLocal10=(id=>Number(id)===occ)),""));
      if(observed!==undefined){
        seen[kind]=true;
        if(pct!==null&&pct<=cutoff)skipped[String(observed)]=pct;
      }
    }
    // Một lượt quét list: ưu tiên selected > final > boss eligible đầu tiên.
    // alive() chỉ gọi cho id còn có thể thắng (chưa có first, hoặc đúng
    // selected/final chưa chốt), không gọi lại cho cùng một id.
    const eligible=__captureESMFunction((__esmLocal11=((id,key)=>!Object.hasOwn(skipped,key)&&alive(id)===true)),"eligible");
    const selKey=String(selected),finKey=String(final);
    const isSelected=__captureESMFunction((__esmLocal12=(key=>key===selKey)),"");
    const isFinal=__captureESMFunction((__esmLocal13=(key=>key===finKey)),"");
    let sel,fin,first,haveSel=false,haveFin=false,haveFirst=false;
    for(const id of list){
      const key=String(id),wantSel=!haveSel&&isSelected(key),wantFin=!haveFin&&isFinal(key);
      if(haveFirst&&!wantSel&&!wantFin)continue;
      if(!eligible(id,key))continue;
      if(!haveFirst){haveFirst=true;first=id;}
      if(wantSel){haveSel=true;sel=id;}
      if(wantFin){haveFin=true;fin=id;}
    }
    const next=(haveSel?sel:null)??(haveFin?fin:null)??(haveFirst?first:null)??null;
    const done=list.length>0
      &&groupKeys.every(__captureESMFunction((__esmLocal14=(key=>seen[key]===true)),""))
      &&list.every(__captureESMFunction((__esmLocal15=(id=>Object.hasOwn(skipped,String(id))||dead(id)===true)),""));
    last={reason:done?'all_reward_cutoffs_reached':next===null?'waiting_available_boss':kind?'attack_for_drops':'kill_progression_boss',
      selected:next,cutoffHPPercent:cutoff,observedHPPercent:pct,
      observedBossName:String(name??''),lootGroup:kind,
      seenLootGroups:Object.keys(seen),skipped:Object.keys(skipped)};
    return {next,done};
  }
__esmLocal8=decide;

  W.KVPV_TERRITORY_LOOT=Object.freeze({decide,shouldBlock,percent,lootKind,
    status:__captureESMFunction((__esmLocal16=(()=>({...last,cutoffHPPercent:cutoff,
      seenLootGroups:(last.seenLootGroups??[]).slice(),skipped:last.skipped.slice()}))),"status"),
    setCutoff(value=0){
__esmLocal17=__captureESMMethod(this,"setCutoff","init");
      if(!Number.isFinite(value)||value<0||value>=100)
        throw Error('HP cutoff must be 0..99.999 percent');
      cutoff=value;return cutoff;
    }});
})),""))();
}
export {getKVPV_TERRITORY_LOOT} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TERRITORY_LOOT(){return globalThis.KVPV_TERRITORY_LOOT;},
});