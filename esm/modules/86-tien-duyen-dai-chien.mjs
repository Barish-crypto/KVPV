/* ===== KVPV SRC =====
 * Tiên Duyên Đại Chiến. KVPV_TIEN_DUYEN_DAI_CHIEN.
 * Role được lấy runtime từ marryBattle.config / cấu hình Tiến Thần, không gán cứng actor ID.
 * Mỗi actor kết nối extension tự xác định main/clone trong tab của chính nó.
 * Map giai đoạn 2811 và 2813, boss 2812. Cross global thì chọn 2813, không thì 2811.
 * Tự vào thứ Hai 20:00-20:25 VN (lịch daily hoặc cửa tự tính), poll 250ms
 * trong cửa/trong cảnh, ngủ tối đa 30s ngoài cửa. Boss chết rời map 2812 =
 * done latch cả ngày, không vào lại. Attempts reset theo ngày, tối đa 6 lần
 * gửi/ngày. Không tiêu KNB.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + cấu hình G
 *   2. Vai trò + cửa sổ ngày (controlRole, resolveIds, clock, syncDay, weekdayWindow, doneToday)
 *   3. Vào sự kiện (enterEvent, eventOpen, restore, releaseHooks, hook)
 *   4. Việc chính + clone (mainBoss, cloneChestWork, castPackage)
 *   5. reconcile + tick
 *   6. start / stop / status + KVPV_TIEN_DUYEN_DAI_CHIEN
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_TIEN_DUYEN_DAI_CHIEN as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_TIEN_DUYEN_DAI_CHIEN_start(...args){const target=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"];const fn=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_TIEN_DUYEN_DAI_CHIEN.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TIEN_DUYEN_DAI_CHIEN_stop(...args){const target=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"];const fn=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TIEN_DUYEN_DAI_CHIEN.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TIEN_DUYEN_DAI_CHIEN_tick(...args){const target=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"];const fn=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_TIEN_DUYEN_DAI_CHIEN.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TIEN_DUYEN_DAI_CHIEN_status(...args){const target=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"];const fn=globalThis["KVPV_TIEN_DUYEN_DAI_CHIEN"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TIEN_DUYEN_DAI_CHIEN.status is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_role_2};
export {__esmLocal3 as local_map_3};
export {__esmLocal4 as local_inEvent_4};
export {__esmLocal5 as local_common_5};
export {__esmLocal6 as local_hasTeam_6};
export {__esmLocal7 as local_married_7};
export {__esmLocal8 as local_entryRpc_8};
export {__esmLocal9 as local_enterEvent_9};
export {__esmLocal10 as local_eventOpen_10};
export {__esmLocal11 as local_anonymous_34_74_11};
export {__esmLocal12 as local_component_12};
export {__esmLocal13 as local_restore_13};
export {__esmLocal14 as local_releaseHooks_14};
export {__esmLocal15 as local_hook_15};
export {__esmLocal16 as local_mainBoss_16};
export {__esmLocal17 as local_installMain8001_17};
export {__esmLocal18 as local_anonymous_50_34_18};
export {__esmLocal19 as local_anonymous_50_42_19};
export {__esmLocal20 as local_anonymous_53_47_20};
export {__esmLocal21 as local_anonymous_54_47_21};
export {__esmLocal22 as local_anonymous_60_32_22};
export {__esmLocal23 as local_anonymous_60_40_23};
export {__esmLocal24 as local_reconcile_24};
export {__esmLocal25 as local_tick_25};
export {__esmLocal26 as local_start_26};
export {__esmLocal27 as local_stop_27};
export {__esmLocal28 as local_status_28};
/* ---- [1] Khởi tạo + cấu hình G ---- */
export function initialize(){
 
(__captureESMFunction((__esmLocal0=(()=>{'use strict';
 const W=window,K=W.KVPV||(W.KVPV={}),old=__getKVPV1();
 const carry=old?._handoff?.();try{old?.stop?.('reload');}catch(_){}
 const BOSS=2812,ID_RE=/^[1-9]\d{4,24}$/;
 let snap=null; // per-tick {c,inside,open} snapshot, consumed by nextDelay()
 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor,S={enabled:false,timer:null,reason:'waiting_event',filtered:0,skillCalls:0,packageCasts:0,packageFallback:0,packageHeld:0,sweep:{},error:'',entryPending:same?carry.entryPending===true:false,entryAt:same?carry.entryAt||0:0,entryMap:same?carry.entryMap||0:0,entrySent:same?carry.entrySent||0:0,entryConfirmed:same?carry.entryConfirmed||0:0,entryAttempts:same?carry.entryAttempts||0:0,entryNextRetry:same?carry.entryNextRetry||0:0,dayKey:same?carry.dayKey||'':'',doneDay:same?carry.doneDay||'':'',wasInBoss:same?carry.wasInBoss===true:false,bossExitAt:same?Number(carry.bossExitAt)||0:0,enteredToday:same?carry.enteredToday===true:false,lastPackageCastAt:0,nextDelayMs:250};
 // Reload used to lose doneDay/entryAttempts: after boss exit a reload
 // inside the window re-entered the finished event, and the entry
 // batch reset. Handoff preserves both (syncDay clears on new day).
 const G={selector:null,combat:null},actorNum=Number(actor);
 // marryBattle keeps a per-tab default (mainId = the actor owning this tab), so
 // reading marryBattle.config first made the clone tab resolve mainId to itself
 // and run the MAIN branch: it attacked the Boss and never gathered a chest.
 // Resolve the explicit desktop role first, then the configured pair, and only
 // then the local defaults, so every connected actor still runs the event
 // without a hardcoded ID whitelist.
/* ---- [2] Vai trò + cửa sổ ngày (controlRole, resolveIds, clock, syncDay) ---- */
 const controlRole=()=>{try{const r=String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();return r==='main'||r==='clone'?r:'';}catch(_){return '';}};
 // One snapshot per caller: configured pair wins, then explicit desktop
 // role, then local defaults (untrimmed, exactly as the old fallbacks).
 // control:null marks the pair path, where controlRole() was never probed.
 const resolveIds=()=>{const cfg=__getKVPV0()?.config,mRaw=String(cfg?.tinhThanMainId||''),cRaw=String(cfg?.tinhThanCloneId||''),m=mRaw.trim(),c=cRaw.trim();
  if(ID_RE.test(m)&&ID_RE.test(c)&&m!==c)return{main:m,clone:c,control:null};
  const control=controlRole();
  return{main:control==='clone'?'':(mRaw||actor),clone:control==='clone'?actor:cRaw,control};};
 const roleOf=ids=>actor===ids.main?'main':actor===ids.clone?'clone':'none';
 const owned=__captureESMFunction((__esmLocal1=(()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
 const role=__captureESMFunction((__esmLocal2=(()=>roleOf(resolveIds()))),"role");
 const map=__captureESMFunction((__esmLocal3=(()=>Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID))),"map");
 const inEvent=__captureESMFunction((__esmLocal4=((m=map())=>m===2811||m===2813||m===BOSS)),"inEvent");
 const common=__captureESMFunction((__esmLocal5=(()=>{try{return W._Ba?._$a?.SceneUtil?.isCommonSceneByType?.(W._Ba?._$a?.SceneUtil?.curScene)===true;}catch(_){return W._Ba?._$a?.SceneUtil?.isCommonScene===true;}})),"common");
 const hasTeam=__captureESMFunction((__esmLocal6=(()=>!!W._Ba?._cm?._q3t?.ins?.getHasTeams?.())),"hasTeam");
 const married=__captureESMFunction((__esmLocal7=(()=>W._Ba?._Yo?._tdt?.instance?.isMarry?.()===true)),"married");
 const entryRpc=__captureESMFunction((__esmLocal8=(()=>W._Ba?._sst?._Cht?.inst)),"entryRpc");
 const vnFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 let clockSec=-1,clockVal=null;
 function clock(){const sv=Number(W._Sa?.svrTime),local=Date.now(),base=Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-local)<=12*3600000?sv:local;const sec=Math.floor(base/1000);if(sec===clockSec)return clockVal;
  let year,month,day,hour,minute,second;
  for(const x of vnFmt.formatToParts(new Date(sec*1000)))switch(x.type){
   case 'year':year=x.value;break;case 'month':month=x.value;break;case 'day':day=x.value;break;
   case 'hour':hour=x.value;break;case 'minute':minute=x.value;break;case 'second':second=x.value;break;}
  clockSec=sec;
  return clockVal={dayKey:year+'-'+month+'-'+day,weekday:new Date(Date.UTC(+year,+month-1,+day)).getUTCDay(),minute:+hour*60+(+minute),second:+second};}
 function syncDay(){const c=clock();if(S.dayKey!==c.dayKey){S.dayKey=c.dayKey;S.entryAttempts=0;S.entryNextRetry=0;S.entryPending=false;S.doneDay='';S.wasInBoss=false;S.bossExitAt=0;S.enteredToday=false;}return c;}
 // Monday 20:00-20:25 VN, same slot as EVENT_SCHEDULE tien_duyen_tac_chien.
 function weekdayWindow(c=clock()){return c.weekday===1&&c.minute>=1200&&c.minute<1225;}
 function doneToday(){return S.doneDay!==''&&S.doneDay===S.dayKey;}

 const retryDelay=longCap=>longCap&&S.entryAttempts>=6?300000:Math.min(30000,10000*Math.max(1,S.entryAttempts));
/* ---- [3] Vào sự kiện (enterEvent, eventOpen, restore, releaseHooks, hook) ---- */
 function enterEvent(ctx){
  const open=ctx?ctx.open:eventOpen(),inside=ctx?ctx.inside:inEvent(),now=Date.now();
  if(!open||inside){S.reason=inside?'event_scene_confirmed':'waiting_tien_duyen_tac_chien_window';return false;}
  if(W.KVPV_ENTRY_POLICY?.manual===true){S.reason='yield_manual_entry_policy';return false;}
  if(S.entryPending){
   if(now-S.entryAt<30000){S.reason='waiting_event_entry_ack';return false;}
   // ACK never arrived. Attempts count real sends only (incremented at
   // send below); a timeout just schedules the next bounded retry.
   S.entryPending=false;
   S.entryNextRetry=now+retryDelay(true);
   S.reason=S.entryAttempts>=6?'event_entry_retry_limit':'event_entry_timeout_will_retry';return false;
  }
  if(doneToday()){S.reason='done_today';return false;}
  if(S.entryAttempts>=6){
   // Six failed sends used to latch the whole 25-minute window even if
   // the server recovered minutes later. Cool down 5 minutes, then a
   // fresh bounded batch while the window is still open.
   if(now<S.entryNextRetry){S.reason='event_entry_retry_limit';return false;}
   S.entryAttempts=0;
  }
  if(now<S.entryNextRetry){S.reason='event_entry_backoff';return false;}
  if(!common()){S.reason='waiting_common_scene';return false;}
  const holdKey=W.KVPV_EVENT_PRIORITY?.hold?.()?.key;
  if(holdKey&&holdKey!=='tien_duyen_tac_chien'){S.reason='waiting_event_hold';return false;}
  if(hasTeam()){S.reason='leave_team_before_event_entry';return false;}
  if(!married()){S.reason='need_marry_unlock_859';return false;}
  if(W._rka?.inst?.getFcIsOpen?.(859)!==true){S.reason='event_feature_859_closed';return false;}
  const rpc=entryRpc();if(typeof rpc?.rqEtScene!=='function'){S.reason='native_entry_rpc_unavailable';return false;}
  const target=W._Ba?._B_?._I_t?.ins?.getIsCrossGlobal?.()===true?2813:2811;
  try{W.KVPV_ENTRY_LEDGER?.observe(target,{remaining:doneToday()?0:1,source:'tien_duyen_done_today'});}catch(_){}
  S.entryPending=true;S.entryAt=now;S.entryMap=target;S.entrySent++;S.entryAttempts++;
  try{const ok=rpc.rqEtScene(target);if(ok===false){S.entryPending=false;
   // Local reject (transient team/cooldown) counted as an attempt and
   // retried next tick: six rejects burned the batch in seconds.
   S.entryNextRetry=now+retryDelay(true);
   S.reason='event_entry_rejected_locally';return false;}}
  catch(e){S.entryPending=false;S.entryNextRetry=now+retryDelay(false);throw e;}
  S.reason='event_entry_requested';return false;
 }
__esmLocal9=enterEvent;

 const isTienDuyen=__captureESMFunction((__esmLocal11=(e=>e?.key==='tien_duyen_tac_chien')),"");
 function eventOpen(c){if(weekdayWindow(c))return true;try{return __getKVPV0()?.lichData?.()?.active?.some(isTienDuyen)===true;}catch(_){return false;}}
__esmLocal10=eventOpen;

 const component=__captureESMFunction((__esmLocal12=((key,roleObj)=>{const r=roleObj===undefined?W._C?._Ba?.instance?.getRole?.(actorNum):roleObj,id=W._d?._Yct?.[key];return id?r?.getComponent?.(id):null;})),"component");
 function restore(h){if(!h?.obj)return;if(h.chain&&W.KVPV_HOOK_CHAIN?.remove?.(h.obj,h.key,'86-tien-duyen-dai-chien'))return;if(h.obj[h.key]!==h.wrapper)return;try{if(h.descriptor)Object.defineProperty(h.obj,h.key,h.descriptor);else delete h.obj[h.key];}catch(e){S.error=String(e?.message??e);}}
__esmLocal13=restore;

 function releaseHooks(){restore(G.selector);restore(G.combat);G.selector=G.combat=null;}
__esmLocal14=releaseHooks;

 function hook(slot,obj,key,factory){
  if(!obj||typeof obj[key]!=='function')return null;
  const prior=G[slot];if(prior?.obj===obj&&(obj[key]===prior.wrapper||(prior.chain&&W.KVPV_HOOK_CHAIN?.status?.(obj,key)?.some(e=>e.owner==='86-tien-duyen-dai-chien'&&e.enabled)===true)))return prior;
  restore(prior);G[slot]=null;
  const descriptor=Object.getOwnPropertyDescriptor(obj,key),native=obj[key];
  const token=W.KVPV_HOOK_CHAIN?.install?.(obj,key,'86-tien-duyen-dai-chien',(next,self,args)=>factory((...a)=>next(...a)).apply(self,args));
  if(token)return G[slot]={obj,key,wrapper:obj[key],descriptor,chain:true};
  const wrapper=factory(native);
  try{Object.defineProperty(wrapper,'__KVPV_HOOK_OWNER',{value:'86-tien-duyen-dai-chien'});Object.defineProperty(obj,key,{configurable:descriptor?.configurable??true,writable:descriptor?.writable??true,enumerable:descriptor?.enumerable??false,value:wrapper});return G[slot]={obj,key,wrapper,descriptor,chain:false};}
  catch(e){S.error=String(e?.message??e);return null;}
 }
__esmLocal15=hook;

/* ---- [4] Việc chính + clone (mainBoss, cloneChestWork, castPackage) ---- */
 function mainBoss(r){return S.enabled&&owned()&&(r??role())!=='none'&&map()===BOSS;}
__esmLocal16=mainBoss;

 // The clone's job in this event is the chest, not the Boss. Casting the shared
 // package retargets the native selection and cancels a gather, so the clone
 // yields while a gather runs, a selection is pending, or a free chest waits.
 // That was the "acc phụ không nhặt đồ" symptom: the main was fine because it
 // only attacks.
 function cloneChestWork(r,battleStatus){
  if((r??role())!=='clone')return false;
  const battle=battleStatus===undefined?K.marryBattle?.status?.():battleStatus;
  if(battle?.gameGathering===true||battle?.pendingId!=null)return true;
  const chests=battle?.chests;
  if(Array.isArray(chests))for(const chest of chests){const owner=chest?.owner;if(Number(owner)===0||String(owner)===actor)return true;}
  return false;
 }

 // Tiên Duyên boss used to force only 8001 and blocked the shared PvE skill
 // package. Keep native chest/auto-attack ownership, but let each connected
 // actor choose from the one shared skill package. If the sweep has no ready
 // skill, fall back to the native request so the event never goes idle.
 // Cast from this module's own 250ms tick instead of wrapping native
 // selector/combat. Wrapping those methods made sweepPick() re-enter our own
 // wrapper through the native picker and crash with _h._mvt is not a function.
 // marryBattle keeps its native chest/auto-attack path untouched; this is an
 // additional package cast through the shared verified-cast helper.
 function castPackage(r,battleStatus){
  if(!mainBoss(r))return;
  if(cloneChestWork(r,battleStatus)){S.packageHeld++;S.reason='clone_collecting_chest';return;}
  const now=Date.now();
  if(now-S.lastPackageCastAt<300)return;
  const roleObj=W._C?._Ba?.instance?.getRole?.(actorNum),combat=component('_Het',roleObj),selector=component('_Eet',roleObj);
  if(!combat||!selector||combat.isValidTarget?.()===false||combat.isCooldown?.()===true)return;
  const askPrior=W.KVPV_PLAYER_ASK_AT,gap=Number(W.KVPV_ASK_GAP_MS??50);
  if(now-Number(askPrior??-Infinity)<gap)W.KVPV_PLAYER_ASK_AT=now-gap-1;
  let selected=-1;
  try{selected=Number(W.KVPV_MAP_SKILL_SWEEP?.(selector,S.sweep,selector._f7t?.bind?.(selector))??-1);}
  finally{W.KVPV_PLAYER_ASK_AT=askPrior;}
  if(selected<=0||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,selected)!==true){
   S.packageFallback++;return;
  }
  const combatLane=W.KVPV?.core?.scene?.combat;
  if(typeof combatLane?.claim==='function'&&combatLane.claim('86-tien-duyen',85)!==true){W.KVPV_MAP_SKILL_SWEEP_ABORT?.(selected);S.reason='player_lane_busy';return;}
  S.lastPackageCastAt=now;S.skillCalls++;S.packageCasts++;
  try{
   if(typeof W.KVPV_SKILL_CAST_VERIFY?.cast==='function'){W.KVPV_SKILL_CAST_VERIFY.cast(selected,combat.target,combat,'86-tien-duyen');W.KVPV_MAP_SKILL_SWEEP_CASTED?.(selected);}
   else W.KVPV_MAP_SKILL_SWEEP_ABORT?.(selected);
  }
  catch(e){W.KVPV_MAP_SKILL_SWEEP_ABORT?.(selected);S.error=String(e?.message??e);S.filtered++;}
  finally{W.KVPV?.core?.scene?.combat?.withdraw?.('86-tien-duyen');}
 }
__esmLocal17=castPackage;

/* ---- [5] reconcile + tick ---- */
 function reconcile(){
  const c=syncDay();snap={c,inside:false,open:null};
  if(!owned()){releaseHooks();K.marryBattle?.stop?.();S.reason='actor_changed_or_halted';return;}
 if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='waiting_revive';return;} // dead: entry sends only burn the batch
  const ids=resolveIds(),r=roleOf(ids);
  if(r==='none'){releaseHooks();K.marryBattle?.stop?.();S.reason='account_not_assigned';return;}
  const m=map(),inside=inEvent(m);snap.inside=inside;
  if(m===BOSS){S.wasInBoss=true;S.enteredToday=true;}
  else if(inside)S.enteredToday=true;
  // Boss dead -> server exits the event (~20:12 live). That is completion,
  // not a kick: latch done for the day so the still-open window until
  // 20:25 does not re-enter. Require a short, stable common-scene exit
  // before latching so a transient scene flicker or kick mid-boss cannot
  // falsely finish the event. Leaving a stage map before the boss does not
  // latch; bounded re-entry still applies there.
  if(S.wasInBoss&&!inside&&!doneToday()){
    if(!common()){S.bossExitAt=0;S.reason='waiting_boss_exit_common_scene';}
    else{
      const outAt=S.bossExitAt||Date.now();S.bossExitAt=outAt;S.entryPending=false;
      if(Date.now()-outAt<2000){S.reason='confirming_boss_completion';return;}
      S.doneDay=S.dayKey;S.bossExitAt=0;
    }
  }else S.bossExitAt=0;
  if(doneToday()){const battle=K.marryBattle;if(battle?.status?.().enabled===true)battle.stop();S.reason='done_today';return;}
  const open=inside?null:eventOpen(c);snap.open=open;
  if(open&&!inside){enterEvent(snap);castPackage(r);return;}
  let battleStatus;
  if(inside){
   const battle=K.marryBattle;
   if(!battle||battle.version!=='11.8.0'){S.reason='native_battle_module_unavailable';return;}
   battle.config.mainId=ids.main;battle.config.cloneId=ids.clone;
   if(S.entryPending){S.entryPending=false;S.entryConfirmed++;S.entryAttempts=0;S.entryNextRetry=0;}
   battleStatus=battle.status?.();
   // Fresh status after start() may carry new gather/chest state; only an
   // already-enabled snapshot is safe to reuse in cloneChestWork().
   if(battleStatus?.enabled!==true){battle.start();battleStatus=undefined;}
   S.reason=m===BOSS?'boss_skill_package':'native_20_box_stage';
  }else{
   const battle=K.marryBattle;
   if(battle?.status?.().enabled===true)battle.stop();
   S.reason='waiting_tien_duyen_tac_chien_window';
  }
  castPackage(r,battleStatus);
 }
__esmLocal24=reconcile;

 function tick(){try{reconcile();}catch(e){S.error=String(e?.message??e);S.reason='error';}}
__esmLocal25=tick;

 function mondayDelay(c){if(c.weekday===1&&c.minute<1200){const mins=1200-c.minute;return mins<=1?250:Math.min(30000,mins*60000);}return 30000;}
 function nextDelay(){try{const s=snap;
   if(s?.inside||s?.open)return 250;
   if(s?.open===false)return mondayDelay(s.c);
   if(inEvent()||eventOpen())return 250;
   return mondayDelay(clock());}catch(_){return 30000;}}
 function scheduleNext(){if(!S.enabled||S.timer!==null)return;S.nextDelayMs=nextDelay();
   S.timer=(__getKVPV2()?.timers?.setTimeout??W.setTimeout)(()=>{S.timer=null;tick();scheduleNext();},S.nextDelayMs);}
/* ---- [6] start / stop / status + KVPV_TIEN_DUYEN_DAI_CHIEN ---- */
 function start(){S.enabled=true;if(S.timer!==null){(__getKVPV2()?.timers?.clearTimeout??W.clearTimeout)(S.timer);S.timer=null;}tick();scheduleNext();return status();}
__esmLocal26=start;

 function stop(reason='manual'){S.enabled=false;if(S.timer!==null){(__getKVPV2()?.timers?.clearTimeout??W.clearTimeout)(S.timer);S.timer=null;}releaseHooks();const battle=K.marryBattle;if(battle?.status?.().enabled===true)battle.stop();S.reason=reason;return status();}
__esmLocal27=stop;

 function status(){const ids=resolveIds(),c=clock();return {enabled:S.enabled,actor,role:roleOf(ids),roleSource:(ids.control??controlRole())||'actor_id_pair',mainId:ids.main,cloneId:ids.clone,map:map(),eventOpen:eventOpen(c),reason:S.reason,entry:{pending:S.entryPending,target:S.entryMap,sent:S.entrySent,confirmed:S.entryConfirmed,attempts:S.entryAttempts,maxAttempts:6,nextRetryInMs:Math.max(0,S.entryNextRetry-Date.now())},dayKey:S.dayKey,doneToday:doneToday(),enteredToday:S.enteredToday,weekdayWindow:weekdayWindow(c),nextDelayMs:S.nextDelayMs,mainSkill:null,filtered:S.filtered,skillCalls:S.skillCalls,packageCasts:S.packageCasts,packageFallback:S.packageFallback,packageHeld:S.packageHeld,battle:K.marryBattle?.status?.()??null,error:S.error};}
__esmLocal28=status;

 W.KVPV_TIEN_DUYEN_DAI_CHIEN=Object.freeze({start,stop,tick,status,_handoff:()=>({actor,dayKey:S.dayKey,doneDay:S.doneDay,wasInBoss:S.wasInBoss,bossExitAt:S.bossExitAt,enteredToday:S.enteredToday,entryPending:S.entryPending,entryAt:S.entryAt,entryMap:S.entryMap,entryAttempts:S.entryAttempts,entryNextRetry:S.entryNextRetry,entrySent:S.entrySent,entryConfirmed:S.entryConfirmed})});
 start(); // always arm the timer: actor/role may resolve after boot; reconcile guards both
})),""))();

}
export {getKVPV_TIEN_DUYEN_DAI_CHIEN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TIEN_DUYEN_DAI_CHIEN(){return globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;},
});