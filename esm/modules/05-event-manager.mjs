/* ===== KVPV SRC =====
 * Theo lịch sự kiện và chỉ nhận thưởng đã xác minh.
 * Hành động gốc đã kiểm, đi qua hàng V8:
 *   Hộ tống: escortFairy / getFairyAward. Tự bắt đầu hộ tống vẫn tắt cho đến khi người chơi xác nhận phí trên account.
 *   Thuyền rồng hạng cũ: GetDragonBoatRandAward.
 *   Công thành: rqEtScene(3101/3102), chỉ khi trạng thái sự kiện server cho vào.
 * Sự kiện còn lại chỉ để lịch và chẩn đoán cho đến khi có lệnh gốc đã kiểm. Không đoán opcode, không replay mù, không tiêu phí.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + V8.6.23 EVENTS13 (13 sự kiện, 3 cờ native an toàn)
 *   2. Đồng hồ sự kiện: clock, range, eventTime, scheduleOf, describe
 *   3. Ghi log + trạng thái sự kiện (append, stateEscort, stateBoat, stateSiege)
 *   4. Dò sự kiện (probeEvent, pluginProbe, runDef, watch)
 *   5. start / stop / status / inspect / summary / exportReport
 *   6. V8.6.24 MAIN SOLO — thưởng sự kiện có xác minh (WorldOverlord)
 *   7. V8.6.25 EVENT ACK GUARD — một người gửi duy nhất
 *   8. KVPV_EVENTS (canonical) + KVPV_EVENTS25 + api công khai
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_DAILY_CLOCK as __getKVPV1,getKVPV_EVENTS13 as __getKVPV2,getKVPV_EVENTS24 as __getKVPV3,getKVPV_EVENTS25 as __getKVPV4,getKVPV_UPGRADES as __getKVPV5,getKVPV_V1 as __getKVPV6,getKVPV_V8 as __getKVPV7} from '../api.mjs';
export function call_KVPV_EVENTS13_start(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_stop(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_status(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_summary(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["summary"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.summary is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_inspect(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["inspect"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.inspect is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_diagnostics(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["diagnostics"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.diagnostics is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_exportReport(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["exportReport"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.exportReport is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS13_refresh(...args){const target=globalThis["KVPV_EVENTS13"];const fn=globalThis["KVPV_EVENTS13"]?.["refresh"];if(typeof fn!=='function')throw Error("KVPV_EVENTS13.refresh is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_status(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_missing(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["missing"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.missing is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_diagnostics(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["diagnostics"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.diagnostics is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_start(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_stop(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_exportReport(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["exportReport"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.exportReport is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS24_worldRewardStatus(...args){const target=globalThis["KVPV_EVENTS24"];const fn=globalThis["KVPV_EVENTS24"]?.["worldRewardStatus"];if(typeof fn!=='function')throw Error("KVPV_EVENTS24.worldRewardStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_status(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_missing(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["missing"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.missing is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_diagnostics(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["diagnostics"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.diagnostics is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_exportReport(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["exportReport"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.exportReport is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_start(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_stop(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_action(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["action"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.action is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EVENTS25_clearUnconfirmed(...args){const target=globalThis["KVPV_EVENTS25"];const fn=globalThis["KVPV_EVENTS25"]?.["clearUnconfirmed"];if(typeof fn!=='function')throw Error("KVPV_EVENTS25.clearUnconfirmed is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
let __esmLocal41;
let __esmLocal42;
let __esmLocal43;
let __esmLocal44;
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
let __esmLocal48;
let __esmLocal49;
let __esmLocal50;
let __esmLocal51;
let __esmLocal52;
let __esmLocal53;
let __esmLocal54;
let __esmLocal55;
let __esmLocal56;
let __esmLocal57;
let __esmLocal58;
let __esmLocal59;
let __esmLocal60;
let __esmLocal61;
let __esmLocal62;
let __esmLocal63;
let __esmLocal64;
let __esmLocal65;
let __esmLocal66;
let __esmLocal67;
let __esmLocal68;
let __esmLocal69;
let __esmLocal70;
let __esmLocal71;
let __esmLocal72;
let __esmLocal73;
let __esmLocal74;
let __esmLocal75;
let __esmLocal76;
let __esmLocal77;
let __esmLocal78;
let __esmLocal79;
let __esmLocal80;
let __esmLocal81;
let __esmLocal82;
let __esmLocal83;
let __esmLocal84;
let __esmLocal85;
let __esmLocal86;
let __esmLocal87;
let __esmLocal88;
let __esmLocal89;
let __esmLocal90;
let __esmLocal91;
let __esmLocal92;
let __esmLocal93;
let __esmLocal94;
let __esmLocal95;
let __esmLocal96;
let __esmLocal97;
let __esmLocal98;
let __esmLocal99;
let __esmLocal100;
let __esmLocal101;
let __esmLocal102;
let __esmLocal103;
let __esmLocal104;
let __esmLocal105;
let __esmLocal106;
let __esmLocal107;
let __esmLocal108;
let __esmLocal109;
let __esmLocal110;
let __esmLocal111;
let __esmLocal112;
let __esmLocal113;
let __esmLocal114;
let __esmLocal115;
let __esmLocal116;
let __esmLocal117;
let __esmLocal118;
let __esmLocal119;
let __esmLocal120;
let __esmLocal121;
let __esmLocal122;
let __esmLocal123;
let __esmLocal124;
let __esmLocal125;
let __esmLocal126;
let __esmLocal127;
let __esmLocal128;
let __esmLocal129;
let __esmLocal130;
let __esmLocal131;
let __esmLocal132;
let __esmLocal133;
let __esmLocal134;
let __esmLocal135;
export {__esmLocal0 as local_anonymous_14_1_0};
export {__esmLocal1 as local_now_1};
export {__esmLocal2 as local_number_2};
export {__esmLocal3 as local_int_3};
export {__esmLocal4 as local_escort_4};
export {__esmLocal5 as local_escortRpc_5};
export {__esmLocal6 as local_boat_6};
export {__esmLocal7 as local_boatRpc_7};
export {__esmLocal8 as local_siegeRpc_8};
export {__esmLocal9 as local_sceneData_9};
export {__esmLocal10 as local_isCommon_10};
export {__esmLocal11 as local_isBusy_11};
export {__esmLocal12 as local_isIdle_12};
export {__esmLocal13 as local_clock_13};
export {__esmLocal14 as local_anonymous_126_32_14};
export {__esmLocal15 as local_range_15};
export {__esmLocal16 as local_conv_16};
export {__esmLocal17 as local_eventTime_17};
export {__esmLocal18 as local_anonymous_150_36_18};
export {__esmLocal19 as local_anonymous_152_40_19};
export {__esmLocal20 as local_describe_20};
export {__esmLocal21 as local_anonymous_160_42_21};
export {__esmLocal22 as local_append_22};
export {__esmLocal23 as local_freshDay_23};
export {__esmLocal24 as local_stateEscort_24};
export {__esmLocal25 as local_stateBoat_25};
export {__esmLocal26 as local_stateSiege_26};
export {__esmLocal27 as local_probeEvent_27};
export {__esmLocal28 as local_fn_28};
export {__esmLocal29 as local_fn_29};
export {__esmLocal30 as local_fn_30};
export {__esmLocal31 as local_fn_31};
export {__esmLocal32 as local_pluginProbe_32};
export {__esmLocal33 as local_runDef_33};
export {__esmLocal34 as local_probe_34};
export {__esmLocal35 as local_run_35};
export {__esmLocal36 as local_watch_36};
export {__esmLocal37 as local_start_37};
export {__esmLocal38 as local_anonymous_402_24_38};
export {__esmLocal39 as local_stop_39};
export {__esmLocal40 as local_status_40};
export {__esmLocal41 as local_anonymous_424_47_41};
export {__esmLocal42 as local_anonymous_430_33_42};
export {__esmLocal43 as local_inspect_43};
export {__esmLocal44 as local_summary_44};
export {__esmLocal45 as local_anonymous_448_51_45};
export {__esmLocal46 as local_anonymous_450_22_46};
export {__esmLocal47 as local_anonymous_452_29_47};
export {__esmLocal48 as local_exportReport_48};
export {__esmLocal49 as local_anonymous_470_22_49};
export {__esmLocal50 as local_diagnostics_50};
export {__esmLocal51 as local_anonymous_496_1_51};
export {__esmLocal52 as local_now_52};
export {__esmLocal53 as local_world_53};
export {__esmLocal54 as local_rpc_54};
export {__esmLocal55 as local_actorOK_55};
export {__esmLocal56 as local_safeIdle_56};
export {__esmLocal57 as local_vnDay_57};
export {__esmLocal58 as local_N_58};
export {__esmLocal59 as local_log_59};
export {__esmLocal60 as local_getState_60};
export {__esmLocal61 as local_anonymous_626_50_61};
export {__esmLocal62 as local_claimProbe_62};
export {__esmLocal63 as local_onWorldInfo_63};
export {__esmLocal64 as local_onWorldRank_64};
export {__esmLocal65 as local_onWorldKill_65};
export {__esmLocal66 as local_onWorldLucky_66};
export {__esmLocal67 as local_install_67};
export {__esmLocal68 as local_anonymous_710_21_68};
export {__esmLocal69 as local_probe_69};
export {__esmLocal70 as local_run_70};
export {__esmLocal71 as local_anonymous_742_52_71};
export {__esmLocal72 as local_status_72};
export {__esmLocal73 as local_anonymous_824_26_73};
export {__esmLocal74 as local_anonymous_846_36_74};
export {__esmLocal75 as local_missing_75};
export {__esmLocal76 as local_anonymous_854_55_76};
export {__esmLocal77 as local_diagnostics_77};
export {__esmLocal78 as local_anonymous_860_70_78};
export {__esmLocal79 as local_start_79};
export {__esmLocal80 as local_stop_80};
export {__esmLocal81 as local_exportReport_81};
export {__esmLocal82 as local_anonymous_900_15_82};
export {__esmLocal83 as local_worldRewardStatus_83};
export {__esmLocal84 as local_anonymous_922_66_84};
export {__esmLocal85 as local_anonymous_944_1_85};
export {__esmLocal86 as local_identity_86};
export {__esmLocal87 as local_now_87};
export {__esmLocal88 as local_day_88};
export {__esmLocal89 as local_save_89};
export {__esmLocal90 as local_load_90};
export {__esmLocal91 as local_anonymous_996_109_91};
export {__esmLocal92 as local_note_92};
export {__esmLocal93 as local_boat_93};
export {__esmLocal94 as local_boatApi_94};
export {__esmLocal95 as local_fairy_95};
export {__esmLocal96 as local_fairyApi_96};
export {__esmLocal97 as local_siegeApi_97};
export {__esmLocal98 as local_scene_98};
export {__esmLocal99 as local_soloIdle_99};
export {__esmLocal100 as local_str_100};
export {__esmLocal101 as local_lockState_101};
export {__esmLocal102 as local_locked_102};
export {__esmLocal103 as local_makePending_103};
export {__esmLocal104 as local_confirm_104};
export {__esmLocal105 as local_checkExpired_105};
export {__esmLocal106 as local_boatState_106};
export {__esmLocal107 as local_escortState_107};
export {__esmLocal108 as local_siegeState_108};
export {__esmLocal109 as local_anonymous_1076_38_109};
export {__esmLocal110 as local_state_110};
export {__esmLocal111 as local_observe_111};
export {__esmLocal112 as local_boat_112};
export {__esmLocal113 as local_fairy_113};
export {__esmLocal114 as local_rank_114};
export {__esmLocal115 as local_offer_115};
export {__esmLocal116 as local_anonymous_1166_55_116};
export {__esmLocal117 as local_send_117};
export {__esmLocal118 as local_probe_118};
export {__esmLocal119 as local_run_119};
export {__esmLocal120 as local_start_120};
export {__esmLocal121 as local_anonymous_1290_34_121};
export {__esmLocal122 as local_anonymous_1294_39_122};
export {__esmLocal123 as local_stop_123};
export {__esmLocal124 as local_status_124};
export {__esmLocal125 as local_anonymous_1316_63_125};
export {__esmLocal126 as local_missing_126};
export {__esmLocal127 as local_anonymous_1332_71_127};
export {__esmLocal128 as local_anonymous_1336_24_128};
export {__esmLocal129 as local_diagnostics_129};
export {__esmLocal130 as local_anonymous_1340_39_130};
export {__esmLocal131 as local_exportReport_131};
export {__esmLocal132 as local_anonymous_1348_56_132};
export {__esmLocal133 as local_anonymous_1358_15_133};
export {__esmLocal134 as local_action_134};
export {__esmLocal135 as local_clearUnconfirmed_135};
export function initialize(){
  // Abigail 2026-12-31: the three legacy V8.6.23/24/25 IIFEs below all require
  // KVPV_V8 + KVPV_UPGRADES, which no canonical ESM module publishes. They
  // bailed at their own guards every ~5s and emitted 3 console.error lines
  // (2,772 lines in a 10-min live window); every canonical consumer already
  // reads KVPV_EVENTS13/24/25 with ?. and sees null/undefined today. Skip them
  // once at the top; if the legacy globals ever appear, nothing changes.
  const W=window;
  if(!W.KVPV_V8?.register||!W.KVPV_V8?.toggle||!W.KVPV_UPGRADES?.busy){
    if(W.__KVPV_EVENTS_LEGACY_SKIPPED!==W.__KVPV_BUNDLE_BUILD){
      W.__KVPV_EVENTS_LEGACY_SKIPPED=W.__KVPV_BUNDLE_BUILD;
      try{console.info('[KVPV EVENTS] legacy V8.6.23/24/25 skipped: no KVPV_V8/KVPV_UPGRADES');}catch(_){}
    }
    return;
  }
/* ---- [1] Khởi tạo + V8.6.23 EVENTS13 (13 sự kiện, 3 cờ native an toàn) ---- */
/* =============== V8.6.23 EVENTS 13 =============== */

/* KVPV MAIN SOLO V8.6.23 - 13 EVENT MODULES
 * Source evidence: V8.6.22 MAIN SOLO + 17,606,388-byte game client.
 * VERIFIED NATIVE ACTIONS (via shared V8 queue):
 * - Escort: _Ba._m8._bmi.ins.escortFairy() / getFairyAward()
 *   Starting escort stays OFF until user verifies the cost on their account.
 * - Dragon Boat old rank: _Ba._htt._z0n.inst.GetDragonBoatRandAward()
 * - Siege Castle: _Ba._sst._Cht.inst.rqEtScene(3101/3102), guarded by server event state
 * All remaining events are schedule/diagnostic only until concrete native execution is verified.
 * No premium spends, no random guessed opcode, no blind replay.
 */

(__captureESMFunction((__esmLocal0=(() => {

'use strict';

const W=window, D=__getKVPV0(), V=__getKVPV7(), U=__getKVPV5();

if(!D?.lichEvents || !D?.quickState || !V?.register || !V?.toggle || !U?.busy || typeof _Ba==='undefined'){

  console.error('[V8.6.23] Nap KVPV MAIN SOLO FULL dung game-frame truoc.');return;

}

if(__getKVPV2()?.start&&__getKVPV2()?.__build===window.__KVPV_BUNDLE_BUILD){__getKVPV2().start();console.log('[EVENTS13] Da co san: su dung KVPV_EVENTS13.status()');return;}
if(__getKVPV2()?.start){try{__getKVPV2().stop?.();}catch(_){}} // stale build: prev-stop so new code applies

const ACTOR=window.__KVPV_OWN_ACTOR_ID;

const who=String(_Ba?._rJ?._O$?.ins?.actorId??'');

if(who!==ACTOR){console.error('[V8.6.23] Khong dung acc chinh; tu choi nap:',who);return;}

const config={enabled:true, pollMs:2500, noticeMs:600000, autoEscortFree:true,

  autoEscortClaim:true, maxEscortStartsPerDay:3, autoBoatRankClaim:true,

  autoSaThanhJoin:true, allowPremium:false, minimumActionSpacingMs:3500,

  trackOutsideSchedule:true, verbose:false};

const keys=['tien_phuc','dua_thuyen','ho_tong','trieu_hoi','tien_ton','diet_tho_hao',

 'tranh_ba_tu_phuong','tien_ma','tien_duyen_tac_chien','chien_doi',

 'sa_thanh','tam_tien','thien_the'];

const labels={tien_phuc:'Su Kien Tien Phuc',dua_thuyen:'Dua Thuyen Rong',ho_tong:'Ho Tong x2',

 trieu_hoi:'Trieu Hoi Ho Tro',tien_ton:'Tien Ton Dau Ky',diet_tho_hao:'Diet Tho Hao',

 tranh_ba_tu_phuong:'Tranh Ba Tu Phuong',tien_ma:'Tien Ma Quyet Chien',

 tien_duyen_tac_chien:'Tien Duyen Tac Chien',chien_doi:'Chien Doi Manh Nhat',

 sa_thanh:'Quyet Chien Sa Thanh',tam_tien:'Tam Tien Van Dao',thien_the:'Thien The 8 Tang'};

const capability={

 tien_phuc:['schedule','Chua xac minh lenh su kien / dieu kien qua'],

 dua_thuyen:['auto','75-dragon-boat-auto: main tao doi/moi alt/dua, alt tro luc co tran; nhan thuong BXH cu o day'],

 ho_tong:['auto','Da xac minh bat dau bang luot mien phi va nhan thuong'],

 trieu_hoi:['schedule','Chua xac minh lenh trieu hoi tu do'],

 tien_ton:['partial-auto','Tu bat che do ghep tu dong va gui yeu cau ghep native; khong dieu khien tran dau'],

 diet_tho_hao:['partial-auto','62-event-priority tu vao 2411/2412, ACK bang map; danh boss do combat owner'],

 tranh_ba_tu_phuong:['schedule','Chua co executor vao/danh'],

 tien_ma:['partial-auto','62-event-priority tu vao 2191-2194, ACK bang map; danh do combat owner'],

 tien_duyen_tac_chien:['partial-auto','Da xac minh tu vao map 2811/2813; phan moi Tien Lu chua xu ly'],

 chien_doi:['schedule','Chua xac minh lenh chien doi su kien'],

 sa_thanh:['partial-auto','Da xac minh vao map 3101/3102, chua auto toan bo PK'],

 tam_tien:['auto','60-quiz-auto: tu vao 6901, tra loi tu kho server-confirmed, nhan thuong diem; 62 giu stage'],

 thien_the:['auto','Module 14 rqEtScene(7101), fc903']};

const S={timer:null,lastTick:0,lastAction:0,actor:who,errors:0,lastError:'',

 records:[],alerts:new Map(),plugins:new Map(),stopped:false,

 escortDay:'',escortStarts:0,attempts:new Map(),sent:0,confirmed:0,

 snapshot:null};

const escortStore='KVPV_EVENT13_ESCORT_'+ACTOR;

try{const saved=JSON.parse(W.sessionStorage?.getItem(escortStore)||'null');

 if(saved&&typeof saved==='object'&&String(saved.actor??'')===String(ACTOR)){S.escortDay=String(saved.day||'');S.escortStarts=Math.max(0,Number(saved.starts)||0);}}catch(_){__getKVPV6()?.diagnostics?.record(_);}

function saveEscort(){try{W.sessionStorage?.setItem(escortStore,JSON.stringify({actor:ACTOR,day:S.escortDay,starts:S.escortStarts}));}catch(_){__getKVPV6()?.diagnostics?.record(_);}}

const now=__captureESMFunction((__esmLocal1=(()=>Date.now())),"now");

const number=__captureESMFunction((__esmLocal2=(x=>{const n=Number(x);return Number.isFinite(n)?n:null;})),"number");

const int=__captureESMFunction((__esmLocal3=(x=>{const n=Number(x);return Number.isSafeInteger(n)?n:null;})),"int");

const escort=__captureESMFunction((__esmLocal4=(()=>_Ba?._m8?._gmi?.ins)),"escort");

const escortRpc=__captureESMFunction((__esmLocal5=(()=>_Ba?._m8?._bmi?.ins)),"escortRpc");

const boat=__captureESMFunction((__esmLocal6=(()=>_Ba?._htt?._stt?.inst)),"boat");

const boatRpc=__captureESMFunction((__esmLocal7=(()=>_Ba?._htt?._z0n?.inst)),"boatRpc");

const siegeRpc=__captureESMFunction((__esmLocal8=(()=>_Ba?._sst?._Cht?.inst)),"siegeRpc");

const sceneData=__captureESMFunction((__esmLocal9=(type=>{try{return _Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(type)

  ??_Ba?._sst?._ist?.instance?.getCpSceneStateByType?.(type)??null;}catch(_){__getKVPV6()?.diagnostics?.record?.(_);return null;}})),"sceneData");

const isCommon=__captureESMFunction((__esmLocal10=(()=>_Ba?._$a?.SceneUtil?.isCommonScene===true)),"isCommon");

const isBusy=__captureESMFunction((__esmLocal11=(()=>_Ba?._$a?._yo?.ins?.isInMission===true||_Ba?._$a?._yo?.ins?.isInArena===true)),"isBusy");

const isIdle=__captureESMFunction((__esmLocal12=((allowKey)=>{const q=D.quickState?.();
 // Non-claim work yields a big-event reservation; siege may proceed under
 // its own sa_thanh hold only.
 const holdKey=window.KVPV_EVENT_PRIORITY?.hold?.()?.key;
 return (!holdKey||holdKey===allowKey)&&(q?.running!==true||q?.job==='rảnh')&&isCommon()&&!isBusy();})),"isIdle");

let kvpvClockSec=-1,kvpvClockValue=null,kvpvClockFmt=null;
/* ---- [2] Đồng hồ sự kiện: clock, range, eventTime, scheduleOf, describe ---- */
function clock(){

 const sv=Number(W._Sa?.svrTime),local=Date.now(),
  base=Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-local)<=12*3600000?sv:local;

 const sec=Math.floor(base/1000);

 if(sec!==kvpvClockSec){

  kvpvClockFmt=kvpvClockFmt||new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',

  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});

  const parts=Object.fromEntries(kvpvClockFmt.formatToParts(new Date(base)).map(__captureESMFunction((__esmLocal14=(x=>[x.type,x.value])),"")));

  // Cache the derived primitives for this second; callers still get a
  // fresh object so nobody can mutate the shared snapshot.
  kvpvClockValue={date:`${parts.year}-${parts.month}-${parts.day}`,

   day:new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day)).getUTCDay(),

   minute:+parts.hour*60+(+parts.minute),second:+parts.second};

  kvpvClockSec=sec;

 }

 const v=kvpvClockValue;

 return {date:v.date,day:v.day,minute:v.minute,second:v.second};

}
__esmLocal13=clock;


const conv=__captureESMFunction((__esmLocal16=(z=>{const [h,m]=z.split(':').map(Number);return h*60+m;})),"conv");

function range(s,c){const [a,b]=s.split('-');if(!a||!b)return false;

 const from=conv(a),to=conv(b);
 // Overnight slots (e.g. 06:00-03:00 in the Daily calendar) wrap midnight;
 // the plain from<=minute<to test could never be active for them.
 return from<=to?c.minute>=from&&c.minute<to:c.minute>=from||c.minute<to;

}
__esmLocal15=range;


function eventTime(item,c,parsed){

 if(!item)return {active:false,reason:'not-in-schedule'};

 if(item.days?.length&&!item.days.includes(c.day))return {active:false,reason:'not-scheduled-day'};

 // describe() passes the parsed schedule so watch/status probes do not
 // re-split slot strings every poll; direct callers keep the raw path.
 const active=parsed?parsed.slotRanges.some(([from,to])=>from<=to?c.minute>=from&&c.minute<to:c.minute>=from||c.minute<to)

  :(item.slots||[]).some(__captureESMFunction((__esmLocal18=(x=>range(x,c))),""));

 const instant=parsed?parsed.instantMins.some(m=>c.minute===m)

  :(item.instants||[]).some(__captureESMFunction((__esmLocal19=(x=>conv(x)===c.minute)),""));

 return {active:active||instant,reason:active?'inside-window':instant?'at-announcement':'outside-window'};

}
__esmLocal17=eventTime;


let lichCache=null,lichCacheAt=0;
// lichEvents() returns shallow copies sharing the slots/instants arrays, so
// identity of those arrays is a sound cache key for the parsed schedule
// (slot ranges, instant minutes, sorted start minutes, display times).
// watch() probes every key each poll; parsing/sorting per probe was pure
// repeated work. name/priority/days are still read fresh from the source.
const scheduleCache=new Map();
function scheduleOf(k,source){

 const slots=source?.slots,instants=source?.instants,hit=scheduleCache.get(k);

 if(hit&&hit.slots===slots&&hit.instants===instants)return hit.parsed;

 const slotList=slots||[],instantList=instants||[],slotRanges=[];

 for(const x of slotList){const [a,b]=x.split('-');if(a&&b)slotRanges.push([conv(a),conv(b)]);}

 const parsed={slotRanges,instantMins:instantList.map(conv),

  starts:[...slotList.map(x=>x.split('-')[0]),...instantList].map(conv)

   .filter(x=>Number.isFinite(x)).sort((a,b)=>a-b),

  times:[...slotList,...instantList]};

 scheduleCache.set(k,{slots,instants,parsed});

 return parsed;

}
function describe(k){

 // watch() probes every key each poll; lichEvents() rebuilds the whole
 // calendar per call. Cache it for 1s (slots are minute-granular).
 const t0=Date.now();

 if(!lichCache||t0-lichCacheAt>1000){lichCache=D.lichEvents?.()||[];lichCacheAt=t0;}

 const source=lichCache.find(__captureESMFunction((__esmLocal21=(x=>x.key===k)),""));

 const c=clock(),parsed=scheduleOf(k,source),t=eventTime(source,c,parsed),allStarts=parsed.starts;

 // Weekday-scheduled events: countdown must count whole days to the next
 // scheduled day, not read tomorrow's slot as minutes away today.
 const days=Array.isArray(source?.days)&&source.days.length?source.days:null;

 let starts=allStarts.filter(x=>x>c.minute);

 if(days&&!days.includes(c.day))starts=[];

 if(!starts.length&&allStarts.length){

  let ahead=1;while(ahead<=7&&days&&!days.includes((c.day+ahead)%7))ahead++;

  starts=[allStarts[0]+1440*ahead];

 }

 const cap=capability[k];

 return {key:k,name:source?.name||labels[k],mode:cap[0],note:cap[1],

  active:t.active,reason:t.reason,dayList:source?.days??null,

  priority:number(source?.priority)??99,

  minutesUntilNext:t.active?0:(starts.length?starts[0]-c.minute:null),

  times:[...parsed.times]};

}
__esmLocal20=describe;


/* ---- [3] Ghi log + trạng thái sự kiện ---- */
function append(msg,extra){S.records.push({at:new Date().toISOString(),msg,extra:extra??null});

 if(S.records.length>180)S.records.shift();if(config.verbose)console.log('[EVENTS13]',msg,extra??'');}
__esmLocal22=append;


function freshDay(){let date=clock().date;if(date!==S.escortDay){S.escortDay=date;S.escortStarts=0;saveEscort();}}
__esmLocal23=freshDay;


let escortTimesCfg=null;
function stateEscort(){freshDay();const m=escort(),f=escortRpc();if(!m||!f)return {ready:false,reason:'missing-model-or-rpc'};

 if(escortTimesCfg===null)escortTimesCfg=int(_ft?._gY?.ins?.getCfgById?.(31005)?.[2]?.[0]);

 const times=escortTimesCfg;

 const count=int(m.escort),left=times!==null&&count!==null?times-count:null;

 const es=int(m.sendState),isDouble=m.isDouble===true, fairy=int(m.fairyId);

 return {state:es,left,count,fairy,isDouble,day:S.escortDay,starts:S.escortStarts,

  signature:`${es}|${count}|${m.endTime}|${fairy}|${isDouble}|${S.escortDay}`};

}
__esmLocal24=stateEscort;


function stateBoat(){const b=boat(),rpc=boatRpc();if(!b||!rpc)return {ready:false,reason:'missing-model-or-rpc'};

 return {beforeFlag:b.beforeFlag===true||b.beforeFlag===1,

  claimed:b.flag===1||b.flag===true,ranking:int(b.myRanking),isopen:b.isopen===true,

  isHave:b.isHave===true,ready:typeof rpc.GetDragonBoatRandAward==='function',

  signature:`${Number(b.beforeFlag||0)}|${Number(b.flag||0)}|${Number(b.myRanking||0)}`};

}
__esmLocal25=stateBoat;


let siegePhaseCfg=null;
function stateSiege(){const row=sceneData(65),rpc=siegeRpc();

 const start=number(row?.[4]),end=number(row?.[5]),t=number(_Sa?.svrTime);

 const stateOk=Array.isArray(row)&&Number(row[0])===65&&start!==null&&end!==null&&t!==null&&t>start&&t<end;

 if(siegePhaseCfg===null)siegePhaseCfg=number(_ft?._gY?.ins?.getCfgById?.(243800)?.[2]?.[0]);

 const phaseBoundary=siegePhaseCfg;

 const phaseMs=phaseBoundary!==null&&phaseBoundary>=0?phaseBoundary*1000:300000;

 const phase=stateOk?(t>start+phaseMs?2:1):0;

 const eventModel=_Ba?._j6?.__vt?.ins;

 const fcUnlock=typeof _rka!=='undefined'&&_rka?.inst?.getFcIsOpen?.(874)===true;

 const unlock=fcUnlock;

 const next=number(eventModel?.nxtEnterTime);

 // Native getter is `_aMt || _Sa.svrTime`, so with no cooldown `next` is
 // already this same server instant. A fresh read after the getter avoids
 // rejecting a fresh event by a few milliseconds.
 const gateNow=number(_Sa?.svrTime);

 const cooldownReady=next===null||(gateNow!==null&&gateNow>=next);

 const joinTag=eventModel?.joinTag;

 return {ready:stateOk&&unlock&&typeof rpc?.rqEtScene==='function',start,end,time:t,

  phase,unlock,nextEnter:next,cooldownReady,joinTag,haveRound:eventModel?.isHaveRound,

  modelFound:!!eventModel,signature:`${Number(row?.[2])}|${start}|${end}|${phase}|${String(joinTag)}|${String(eventModel?.isHaveRound)}`};

}
__esmLocal26=stateSiege;


// Turn schedule records into a UI + server diagnostics list; no unverified RPC.

/* ---- [4] Dò sự kiện (probeEvent, pluginProbe, runDef, watch) ---- */
function probeEvent(k){

 const e=describe(k),base={...e,executable:false,action:'none',blocked:''};

 if(k==='ho_tong'){

  const x=stateEscort(),rpc=escortRpc();const claim=x.state===2&&config.autoEscortClaim&&typeof rpc?.getFairyAward==='function';

  const start=x.state===0&&x.left>0&&x.fairy>0&&x.isDouble&&e.active&&

     S.escortStarts<config.maxEscortStartsPerDay&&config.autoEscortFree&&

     typeof rpc?.escortFairy==='function';

  const idle=!claim&&isIdle('ho_tong');

  return {...base,...x,executable:!!(claim||(start&&idle)||!e.active),action:claim?'claim':start?'start':!e.active?'delegated_upcoming':'wait',

   blocked:claim||(start&&idle)?'':start?'waiting_idle_context':!config.autoEscortFree&&x.state===0?'Can xac minh chi phi roi bat autoEscortFree':x.state===2?'waiting_claim_ack_or_config':!e.active?'waiting_escort_x2_window':!x.isDouble?'waiting_double_flag':x.left===0?'Het luot':x.state===1?'Dang ho tong':!(x.fairy>0)?'waiting_fairy_id':S.escortStarts>=config.maxEscortStartsPerDay?'escort_start_limit_today':!idle?'waiting_idle_context':'Khong co dieu kien send/claim'};

 }

 if(k==='dua_thuyen'){

  const x=stateBoat();const claim=x.ready&&x.beforeFlag&&!x.claimed&&config.autoBoatRankClaim;

  // Entry owner is 75-dragon-boat-auto; active/upcoming boat is planner
  // work even when no rank claim is ready.
  return {...base,...x,executable:true,action:claim?'claim-rank':e.active?'delegated_entry':'delegated_upcoming',

   blocked:''};

 }

 if(k==='sa_thanh'){

  const x=stateSiege();const enter=x.ready&&e.active&&config.autoSaThanhJoin&&

   x.cooldownReady&&x.modelFound&&

   (x.phase===1||(x.phase===2&&x.haveRound===true&&x.joinTag!==true));

  return {...base,...x,executable:enter||!e.active,action:enter?'enter':!e.active?'delegated_upcoming':'wait',

   blocked:enter?'':!x.ready?'Server/event/chuc nang chua san sang':

    x.phase===2&&x.haveRound!==true?'Vong da day':'Chua den gio vao'};

 }

 // Auto/partial-auto events have a verified entry owner elsewhere; they
 // are executable work for the planner active or upcoming (reserve next),
 // not schedule-only rows. Entry itself stays with the owning module.
 const mode=capability[k][0];if(mode==='auto'||mode==='partial-auto')
  return {...base,executable:true,action:e.active?'delegated_entry':'delegated_upcoming',blocked:''};
 return {...base,blocked:capability[k][1]};

}
__esmLocal27=probeEvent;


// Each call runs inside the established V8 shared queue; never bypass its pending lock.

const defs=[

 {id:'e23_escort_claim',kind:'claim',k:'ho_tong',act:'claim',fn:__captureESMFunction((__esmLocal28=(p=>escortRpc().getFairyAward())),"fn"),

  max:8,spend:'none'},

 {id:'e23_escort_start',kind:'work',k:'ho_tong',act:'start',fn:__captureESMFunction((__esmLocal29=(p=>{

    freshDay();escortRpc().escortFairy();S.escortStarts++;saveEscort();})),"fn"),max:3,spend:'none'},

 {id:'e23_boat_rank',kind:'claim',k:'dua_thuyen',act:'claim-rank',fn:__captureESMFunction((__esmLocal30=(p=>boatRpc().GetDragonBoatRandAward())),"fn"),

  max:2,spend:'none'},

 {id:'e23_siege_enter',kind:'work',k:'sa_thanh',act:'enter',fn:__captureESMFunction((__esmLocal31=(p=>{

   const x=stateSiege();

   if(!x.ready||x.phase!==p.phase||x.signature!==p.signature||

      (x.phase===2&&(x.haveRound!==true||x.joinTag===true)))throw Error('Siege state changed');

   const map=x.phase===2?3102:3101;

   const ok=siegeRpc().rqEtScene(map);

   if(ok===false)throw Error('Client did not request siege entry');

 })),"fn"),max:3,spend:'none'}

];

const LEGACY_E23=new Set(['e23_escort_claim','e23_boat_rank','e23_siege_enter','e23_escort_start']);

function pluginProbe(d){if(!config.enabled||(d.kind!=='claim'&&!isIdle(d.k==='sa_thanh'||d.k==='ho_tong'?d.k:null)))return {ready:false,signature:'inactive'};

 const p=probeEvent(d.k);const limitSpacing=now()-S.lastAction>=config.minimumActionSpacingMs;

 return {ready:limitSpacing&&p.executable&&p.action===d.act,

  signature:p.signature||'none',p};

}
__esmLocal32=pluginProbe;


function runDef(d,old){

 const current=pluginProbe(d);

 if(!current.ready||String(current.signature)!==String(old.signature))throw Error('Event state changed before queue execution');

 if(d.kind!=='claim'&&!isIdle(d.k==='sa_thanh'||d.k==='ho_tong'?d.k:null))throw Error('Another event or quest is running');

 S.lastAction=now();S.sent++;d.fn(current.p);append('SENT '+d.id,{event:d.k,action:d.act});

}
__esmLocal33=runDef;


for(const d of defs){

 try{

  V.register({id:d.id,name:`Su kien ${labels[d.k]} / ${d.act}`,kind:d.kind,enabled:true,

   verified:true,redIds:[],spend:d.spend,background:false,hourlyLimit:d.max,

   cooldownMs:10000,probe:__captureESMFunction((__esmLocal34=(()=>pluginProbe(d))),"probe"),run:__captureESMFunction((__esmLocal35=(old=>runDef(d,old))),"run")});

  S.plugins.set(d.id,true);

 }catch(e){S.errors++;S.lastError=String(e);console.warn('[EVENTS13] Register',d.id,e);}

}



function watch(){if(!config.enabled || String(_Ba?._rJ?._O$?.ins?.actorId??'')!==ACTOR)return;

 const rows=keys.map(probeEvent),t=now();S.snapshot=rows;S.lastTick=t;

 let date=null;

 for(const r of rows){

   if(!r.active)continue;

   if(date===null){date=clock().date;

     // Alert ids embed the date; yesterday's can never match again.
     if(S.alertDay!==date){S.alertDay=date;

       for(const id of S.alerts.keys())if(!id.startsWith(date+':'))S.alerts.delete(id);}

   }

   const id=`${date}:${r.key}:${r.mode}`;

   if(t-(S.alerts.get(id)||0)>config.noticeMs){S.alerts.set(id,t);

     console.info(`[EVENTS13] ${r.name}: ${r.mode}${r.executable?' (ready)':''}`,

       r.mode==='schedule'||r.mode==='trace'?r.blocked:r.action);

   }

 }

}
__esmLocal36=watch;




/* ---- [5] start / stop / status / inspect / summary / exportReport ---- */
function start(){if(S.timer)return true;config.enabled=true;S.stopped=false;

 const has25=!!__getKVPV4();

 for(const id of S.plugins.keys()){

   // V9: ACK-guarded V8.6.25 owns these actions, never run two senders.

   if(has25&&LEGACY_E23.has(id)){

     try{V.toggle(id,false);}catch(_){__getKVPV6()?.diagnostics?.record(_);}continue;

   }

   try{V.toggle(id,true);}catch(_){__getKVPV6()?.diagnostics?.record(_);}

 }

 S.timer=(__getKVPV6()?.timers?.setInterval??W.setInterval)(
   __captureESMFunction((__esmLocal38=(()=>{try{watch();}catch(e){S.errors++;S.lastError=String(e);}})),""),config.pollMs);

 watch();return true;

}
__esmLocal37=start;




function stop(){config.enabled=false;S.stopped=true;if(S.timer)(__getKVPV6()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;

 for(const id of S.plugins.keys())try{V.toggle(id,false);}catch(_){__getKVPV6()?.diagnostics?.record(_);}return true;

}
__esmLocal39=stop;




function status(print=false){const rows=keys.map(probeEvent);

 // One pass for every derived count/candidate; this used to re-filter and
 // re-sort the same 13 rows ~30 times per status/statusLite call.
 let exec=0,active=0,activeExec=0,verifiedAuto=0,trace=0,schedule=0,readySoon=false;

 let nextExec=null,nextExecKey=0,nextEvent=null;

 for(const x of rows){

  if(x.executable){exec++;

   if(x.active){activeExec++;readySoon=true;}

   else if(x.minutesUntilNext!=null&&x.minutesUntilNext<=30)readySoon=true;

   if(x.active||x.minutesUntilNext!=null){

    const key=x.active?0:x.minutesUntilNext,pri=x.priority??99;

    if(!nextExec||key<nextExecKey||(key===nextExecKey&&pri<(nextExec.priority??99))){

     nextExec=x;nextExecKey=key;}

   }

  }

  if(x.active)active++;

  else if(x.minutesUntilNext!=null){

   const pri=x.priority??99;

   if(!nextEvent||x.minutesUntilNext<nextEvent.minutesUntilNext||

      (x.minutesUntilNext===nextEvent.minutesUntilNext&&pri<(nextEvent.priority??99)))nextEvent=x;

  }

  if(x.mode==='auto'||x.mode==='partial-auto')verifiedAuto++;

  else if(x.mode==='trace')trace++;

  else if(x.mode==='schedule')schedule++;

 }

 const total=rows.length,enough=exec>=3,anyActiveExec=activeExec>0;

 const samplePct=Math.min(100,Math.round(exec/3*100));

 const out={enabled:config.enabled,actor:S.actor,autoDaily:D.quickState(),

  pluginCount:S.plugins.size,ready:activeExec,

  activeExecutableEvents:activeExec,executableEvents:exec,totalEvents:total,

  inactiveEvents:total-active,

  activePct:total?Math.round(active/total*1000)/10:0,

  scheduleOnlyPct:total?Math.round((total-exec)/total*1000)/10:0,

  executableCoveragePct:total?Math.round(exec/total*1000)/10:0,

  activeEvents:active,verifiedAutoEvents:verifiedAuto,

  traceEvents:trace,scheduleOnlyEvents:schedule,

  sampleEnough:enough,sampleNeeded:Math.max(0,3-exec),samplePct,

  plannerTrust:enough?'trusted':'learning',trustScore:samplePct,

  confidence:enough&&anyActiveExec?'high':enough?'mid':'low',

  readinessScore:Math.round((samplePct+(total?exec/total*100:0))/2),

  plannerAction:anyActiveExec?'run':enough?'wait_next':'build_entry',

  nextStep:anyActiveExec?'enter_active':enough?'reserve_next':'verify_entry_path',

  blocker:!enough?'entry_paths_too_few':anyActiveExec?null:'no_active_executable',

  plannerPriority:anyActiveExec?5:enough?10:35,

  urgency:anyActiveExec?'high':enough?'mid':'low',

  expectedValue:enough?Math.round(exec/(total||1)*100):0,

  evTier:anyActiveExec?'high':enough?'mid':'low',

  plannerRank:anyActiveExec?1:enough?2:3,

  decision:anyActiveExec?'go':enough?'hold':'skip',

  go:anyActiveExec,hold:!anyActiveExec&&enough,skip:!enough,

  active:anyActiveExec,idle:!anyActiveExec,

  plannerTier:enough&&exec/total>=0.5?'high':enough?'mid':'low',

  plannerScore:enough?Math.round(exec/total*100):0,

  plannerReady:enough&&readySoon,

  plannerNextExecutable:nextExec?{key:nextExec.key,active:nextExec.active,

   minutesUntilNext:nextExec.minutesUntilNext,priority:nextExec.priority??99}:null,

  nextEvent:nextEvent?{key:nextEvent.key,name:nextEvent.name,mode:nextEvent.mode,

   executable:nextEvent.executable,minutesUntilNext:nextEvent.minutesUntilNext,

   priority:nextEvent.priority??99}:null,

  sent:S.sent,errors:S.errors,lastError:S.lastError,rows};

 if(print)console.table(rows.map(__captureESMFunction((__esmLocal42=(x=>({SuKien:x.name,Gio:x.times.join('; '),

  CheDo:x.mode,TrongGio:x.active,TacVu:x.action,DungDuoc:x.executable,

  GhiChu:x.executable?'Sẵn sàng':x.blocked}))),"")));return out;

}
__esmLocal40=status;


function inspect(k,verbose=false){if(!keys.includes(k))throw Error('Unknown event: '+k);

 const r=probeEvent(k);if(verbose)console.log('[EVENTS13] INSPECT',r);

 return r;

}
__esmLocal43=inspect;


function summary(precomputed){const r=Array.isArray(precomputed)?{rows:precomputed}:status(false);const cnt={total:r.rows.length,verifiedNative:r.rows.filter(x=>x.mode==='auto').length,verifiedAuto:r.rows.filter(x=>x.mode==='auto'||x.mode==='partial-auto').length,

  fullCombatAutomation:0,partialAuto:r.rows.filter(__captureESMFunction((__esmLocal45=(x=>['auto','partial-auto'].includes(x.mode))),"")).length,

  trace:r.rows.filter(__captureESMFunction((__esmLocal46=(x=>x.mode==='trace')),"")).length,

  scheduleOnly:r.rows.filter(__captureESMFunction((__esmLocal47=(x=>x.mode==='schedule')),"")).length};

 console.table([cnt]);return cnt;

}
__esmLocal44=summary;




function exportReport(){

 const st=status(false);

 const content=JSON.stringify({version:'8.6.23',at:new Date().toISOString(),actor:S.actor,

  summary:summary(st.rows),status:st,logs:S.records.slice(-70)},null,2);

 const blob=new Blob([content],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob);

 const a=document.createElement('a');a.href=url;a.download=`KVPV_EVENTS13_${clock().date}.json`;

 a.click();setTimeout(__captureESMFunction((__esmLocal49=(()=>URL.revokeObjectURL(url))),""),2000);return a.download;

}
__esmLocal48=exportReport;


W.KVPV_EVENTS13={__build:window.__KVPV_BUNDLE_BUILD,config,keys:[...keys],start,stop,status,statusLite:()=>{const st=status(false);return {enabled:st.enabled,ready:st.ready,activeEvents:st.activeEvents,activeExecutableEvents:st.activeExecutableEvents,plannerReady:st.plannerReady,plannerNextExecutable:st.plannerNextExecutable,nextEvent:st.nextEvent,sent:st.sent,errors:st.errors,executableEvents:st.executableEvents,totalEvents:st.totalEvents,scheduleOnlyEvents:st.scheduleOnlyEvents,verifiedAutoEvents:st.verifiedAutoEvents,traceEvents:st.traceEvents,activePct:st.activePct,inactiveEvents:st.inactiveEvents,executableCoveragePct:st.executableCoveragePct,scheduleOnlyPct:st.scheduleOnlyPct,plannerScore:st.plannerScore,plannerTier:st.plannerTier,decision:st.decision,confidence:st.confidence,urgency:st.urgency,expectedValue:st.expectedValue,evTier:st.evTier,plannerRank:st.plannerRank,go:st.go,hold:st.hold,skip:st.skip,active:st.active,idle:st.idle,sampleEnough:st.sampleEnough,sampleNeeded:st.sampleNeeded,samplePct:st.samplePct,plannerTrust:st.plannerTrust,trustScore:st.trustScore,readinessScore:st.readinessScore,plannerAction:st.plannerAction,nextStep:st.nextStep,blocker:st.blocker,plannerPriority:st.plannerPriority,lastError:st.lastError};},summary,inspect,probe:probeEvent,

  diagnostics:__captureESMFunction((__esmLocal50=(()=>{const st=status(false);return {summary:summary(st.rows),status:st,logs:S.records.slice(-40),plugins:[...S.plugins.keys()]};})),"diagnostics"),

  exportReport,refresh:watch,version:'8.6.23'};

start();

console.log('[V8.6.23] 13 su kien da dang ky. 3 co native actions an toan (Ho Tong, Dua Thuyen nhan BXH, Sa Thanh vao tran); 1 trace; 9 can xac minh lenh. KVPV_EVENTS13.status()');

})),""))();



/* ---- [6] V8.6.24 MAIN SOLO — thưởng sự kiện có xác minh ---- */
/* KVPV MAIN SOLO V8.6.24 - VERIFIED EVENT REWARDS + AUDIT
 * Extends V8.6.23. No speculative entry/combat, premium currency, or auto-spending.
 * Client source: 17,606,388-byte JS, _Ba._$d._X_t.ins (WorldOverlord / Tho Hao).
 * Auto: rank reward, boss-kill reward, eligible personal lucky reward.
 * Read-only event-info refresh via GetWorldOverlordInfo, server ACK 5874.
 * Actual claims verified by native success notifications 5875/5883.
 */

(__captureESMFunction((__esmLocal51=(() => {

  'use strict';

  const W=window, E=__getKVPV2(), V=__getKVPV7(), D=__getKVPV0();

  const ID=window.__KVPV_OWN_ACTOR_ID;

  if (!E?.inspect || !V?.register || !V?.toggle || !D?.quickState ||

      typeof _Ba==='undefined' || typeof _Sa==='undefined') {

    console.error('[V8.6.24] Nap V8.6.23 MAIN SOLO truoc, dung game-frame');return;

  }

  const actor=String(_Ba?._rJ?._O$?.ins?.actorId??'');

  if(actor!==ID){console.error('[V8.6.24] Sai acc chinh; khong nap:',actor);return;}

  if(__getKVPV3()?.version==='8.6.24'&&__getKVPV3()?.__build===window.__KVPV_BUNDLE_BUILD){

    __getKVPV3().start();console.info('[V8.6.24] Da nap truoc do');return;

  }
  if(__getKVPV3()?.version==='8.6.24'){try{__getKVPV3().stop?.();}catch(_){}}

  // Explicitly disable potentially costly/unsupported operations on the main account.

  E.config.allowPremium=false; // escort start verified free in client (20đ task, spend none); premium stays off

  const C={enabled:true,autoWorldRankReward:true,autoWorldKillReward:true,autoWorldLuckyReward:true,

    autoWorldInfoRefresh:true,refreshIntervalMs:20*60*1000,

    // Only the 'info' key is gated by blockUntil (rank/kill/lucky block for the
    // whole VN day via `lock.day`), so this value is the diệt thổ hào window.
    // It used to be 90 min, which is longer than that event's own 30-minute
    // window: one lost ACK burned the entire window and the claim could never
    // be retried. User chose 5 min on 2026-12-10, accepting that a server that
    // ACKs slower than that could see a second send; the pre-send state check
    // above ('Changed server state or not idle') still guards the obvious case.
    noAckLockMs:5*60*1000,allowPremium:false,recordLimit:150,persistLocks:true,

    alertStaleMinutes:30,verbose:false};

  const S={registrations:[],records:[],hooks:[], errors:0,lastError:'',

    acks:{info:0,rank:0,kill:0,lucky:0},locks:{},sent:{info:0,rank:0,kill:0,lucky:0},

    lastRefreshAt:0,lastAckDay:{rank:'',kill:'',lucky:''},disabled:false,traceStartedByUs:false,

    pendingInfo:false,lastEventState:new Map()};

  const now=__captureESMFunction((__esmLocal52=(()=>Date.now())),"now");

  const world=__captureESMFunction((__esmLocal53=(()=>_Ba?._$d?._oet?.ins)),"world");

  const rpc=__captureESMFunction((__esmLocal54=(()=>_Ba?._$d?._X_t?.ins)),"rpc");

  const actorOK=__captureESMFunction((__esmLocal55=(()=>String(_Ba?._rJ?._O$?.ins?.actorId??'')===ID)),"actorOK");

  const safeIdle=__captureESMFunction((__esmLocal56=(()=>{const st=D.quickState?.();return actorOK()&&(st?.running!==true||st?.job==='rảnh')&&

    st?.common===true&&_Ba?._$a?.SceneUtil?.isCommonScene===true&&

    _Ba?._$a?._yo?.ins?.isInMission!==true&&_Ba?._$a?._yo?.ins?.isInArena!==true;})),"safeIdle");

  const vnDay=__captureESMFunction((__esmLocal57=(()=>__getKVPV1()?.key?.()??new Date(Date.now()+2*3600000).toISOString().slice(0,10))),"vnDay");

  const N=__captureESMFunction((__esmLocal58=(x=>{const n=Number(x);return Number.isFinite(n)?n:null;})),"N");

  const store24='KVPV_EVENT24_MAIN_SOLO_'+actor;
  function save24(){if(!C.persistLocks)return;
    try{W.sessionStorage?.setItem(store24,JSON.stringify({day:vnDay(),locks:S.locks,sent:S.sent,lastAckDay:S.lastAckDay,pendingInfo:S.pendingInfo}));}catch(_){}}
  function load24(){
    try{const row=JSON.parse(W.sessionStorage?.getItem(store24)||'null'),today=vnDay();
      if(!row||!row.locks||typeof row.locks!=='object'||Array.isArray(row.locks))return;
      const sameDay=row.day===today;
      if(!sameDay&&!Object.values(row.locks).some(l=>l&&typeof l==='object'&&l.uncertain===true))return;
      S.locks=sameDay?row.locks:{};
      if(sameDay){
        for(const k of Object.keys(S.sent))if(Number.isFinite(Number(row.sent?.[k])))
          S.sent[k]=Math.max(0,Number(row.sent[k])||0);
        S.lastAckDay={...S.lastAckDay,...(row.lastAckDay||{})};
        S.pendingInfo=row.pendingInfo===true||!!S.locks.info;
      }
    }catch(_){}}
  load24();

  

  function log(msg,details){

    S.records.push({at:new Date().toISOString(),msg,details:details??null});

    if(S.records.length>C.recordLimit)S.records.shift();

    if(C.verbose)console.info('[EVENTS24]',msg,details??'');

  }
__esmLocal59=log;


  function getState(k){

    const m=world(),r=rpc();

    if(!m||!r)return {ready:false,signature:'missing-model',reason:'Model/RPC Tho Hao chua tai'};

    if(k==='rank'){

      const val=N(m.rankRState),first=m.isFirst===true;

      const signature=`rank|${val}|${first}|ack:${S.acks.rank}`;

      return {ready:C.autoWorldRankReward&&val===1&&!first&&

        typeof r.GetWorldOverlordRankReward==='function',signature,rankState:val,isFirst:first};

    }

    if(k==='kill'){

      const arr=Array.isArray(m.allRewards)?m.allRewards:[];

      const signature=`kill|${JSON.stringify(arr).slice(0,500)}|ack:${S.acks.kill}`;

      return {ready:C.autoWorldKillReward&&arr.length>0&&

        typeof r.GetWorldOverlordKillReward==='function',signature,remaining:arr.length};

    }

    if(k==='lucky'){

      const rows=Array.isArray(m.worldOverlordLuckyRecord)?m.worldOverlordLuckyRecord:[];

      // Client's successful handler shifts the FIRST record, so require that

      // the first record is ours (not just any row in a shared list).

      const row=rows[0],token=N(row?.[2]),mine=String(row?.[0]??'')===ID;

      const claimState=token!==null&&typeof m.getLuckstate==='function'?N(m.getLuckstate(token)):null;

      const signature=`lucky|${String(token)}|${mine}|${claimState}|ack:${S.acks.lucky}`;

      return {ready:C.autoWorldLuckyReward&&mine&&token!==null&&token>=0&&

        claimState===0&&typeof r.GetWorldOverlordLucky==='function',

        signature,token,mine,claimState};

    }

    if(k==='info'){

      // E is this module (getKVPV_EVENTS13), so E.status(false) rebuilt all ~30
      // event rows via keys.map(probeEvent) plus quickState() just to read one
      // window flag. describe(k) always sets key:k, so the row for this key is
      // the same value; probe only that one. Same live read, same freshness.
      const available=E.probe('diet_tho_hao')?.active===true;

      const signature=`info|${vnDay()}|ack:${S.acks.info}|world:${N(m.worldOverlordNum)}`;

      return {ready:C.autoWorldInfoRefresh&&available&&

        now()-S.lastRefreshAt>=C.refreshIntervalMs&&

        typeof r.GetWorldOverlordInfo==='function',signature,inEvent:available};

    }

    return {ready:false,signature:'unknown'};

  }
__esmLocal60=getState;


  function claimProbe(k){

    const p=getState(k),lock=S.locks[k],t=now(),today=vnDay();

    if(!C.enabled||S.disabled||!safeIdle())return {ready:false,signature:p.signature};

    if((k==='rank'||k==='kill'||k==='lucky')&&S.lastAckDay[k]===today)

      return {ready:false,signature:p.signature,reason:'Already confirmed reward claim today'};

    if(lock&&k!=='info'&&lock.at&&today===lock.day){

      return {ready:false,signature:p.signature,reason:'Claim sent; wait for ACK or next day'};

    }

    if(lock&&lock.signature===p.signature&&(k!=='info'||t<lock.blockUntil)){

      return {ready:false,signature:p.signature,reason:'Waiting for server update, no duplicate send'};

    }

    if(lock&&t<lock.blockUntil&&k==='info')return {ready:false,signature:p.signature};

    return {ready:p.ready===true,signature:p.signature,detail:p};

  }
__esmLocal62=claimProbe;


  // Original client notification signals are emitted AFTER success.

  // 5875 = successful WorldOverlord rank reward; 5883 = successful kill reward;

  // 5874 = updated info. Callbacks may also come from UI, so never treat

  // a notification as a verified transaction if we did not send one.

  const notify=_Sa?.notify;

  const observer={

    onWorldInfo(){
__esmLocal63=__captureESMMethod(this,"onWorldInfo","init");
if(S.pendingInfo){S.pendingInfo=false;S.acks.info++;log('ACK info Tho Hao');save24();}},

    onWorldRank(){
__esmLocal64=__captureESMMethod(this,"onWorldRank","init");
if(S.sent.rank>0){S.acks.rank++;S.sent.rank--;S.lastAckDay.rank=vnDay();log('ACK rank Tho Hao');save24();}},

    onWorldKill(){
__esmLocal65=__captureESMMethod(this,"onWorldKill","init");
if(S.sent.kill>0){S.acks.kill++;S.sent.kill--;S.lastAckDay.kill=vnDay();log('ACK kill reward Tho Hao');save24();}},

    onWorldLucky(){
__esmLocal66=__captureESMMethod(this,"onWorldLucky","init");
if(S.sent.lucky>0){S.acks.lucky++;S.sent.lucky--;S.lastAckDay.lucky=vnDay();log('ACK lucky reward Tho Hao');save24();}}

  };

  const HOOKS24=[[5874,'onWorldInfo'],[5875,'onWorldRank'],[5883,'onWorldKill'],[5880,'onWorldLucky']];
  function installHooks24(){
    if(typeof W._Sa?.notify?.on!=='function')return;
    for(const [code,cb] of HOOKS24){
      if(S.hooks.some(h=>h.code===code))continue;
      try{W._Sa.notify.on(code,observer,observer[cb]);S.hooks.push({code,cb,observer,fn:observer[cb]});}
      catch(e){S.errors++;S.lastError=String(e);}
    }
  }
  function removeHooks24(){
    for(const h of S.hooks){try{W._Sa?.notify?.off?.(h.code,h.observer,h.fn);}catch(e){S.errors++;S.lastError=String(e);}}
    S.hooks=[];
  }
  installHooks24();

  // Do not register native actions without their server notification listener.

  function install(k,kind,action){

    const required=k==='rank'?5875:k==='kill'?5883:k==='lucky'?5880:5874;

    if(!S.hooks.some(__captureESMFunction((__esmLocal68=(x=>x.code===required)),""))){

      log('SKIP plugin: missing notification hook',{k,required});return;

    }

    const id=`e24_world_${k}`;

    V.register({id,name:`Tho Hao / ${k} (native, server ACK)`,kind,

      enabled:true,verified:true,redIds:[],spend:'none',background:false,

      hourlyLimit:k==='info'?3:2,cooldownMs:k==='info'?180000:120000,

      probe:__captureESMFunction((__esmLocal69=(()=>claimProbe(k))),"probe"),run:__captureESMFunction((__esmLocal70=(old=>{

        const fresh=claimProbe(k);

        if(!fresh.ready||fresh.signature!==old.signature||!actorOK()||!safeIdle())

          throw Error('Changed server state or not idle');

        const m=world(),r=rpc();

        if(!m||!r||typeof r[action]!=='function')throw Error('RPC not loaded');

        if(k==='rank'&&(N(m.rankRState)!==1||m.isFirst===true))throw Error('Rank reward not claimable');

        if(k==='kill'&&(!Array.isArray(m.allRewards)||m.allRewards.length===0))throw Error('Kill reward not claimable');

        if(k==='lucky'&&!getState('lucky').ready)throw Error('Lucky reward not claimable');

        if(k==='info'&&E.probe('diet_tho_hao')?.active!==true)throw Error('Event already closed');

        // Lock BEFORE sending: a timed-out action is not blindly repeated.

        S.locks[k]={signature:fresh.signature,at:now(),day:vnDay(),blockUntil:now()+C.noAckLockMs};

        if(k==='info'){S.lastRefreshAt=now();S.pendingInfo=true;}

        else S.sent[k]++;

        save24();

        try{if(k==='lucky')r[action](fresh.detail.token);

          else r[action]();log('SENT '+id,{signature:fresh.signature});}

        catch(e){

          // V9: never replay an unacknowledged reward request merely due to client exceptions.

          const lock=S.locks[k];if(lock){lock.error=String(e);lock.uncertain=true;}

          save24();

          log('UNCERTAIN '+id,{error:String(e),locked:true});

          throw e;

        }

      })),"run")});

    S.registrations.push(id);

  }
__esmLocal67=install;


  try{install('rank','claim','GetWorldOverlordRankReward');}

  catch(e){S.errors++;S.lastError=String(e);console.warn('[EVENTS24] rank registration',e);}

  try{install('kill','claim','GetWorldOverlordKillReward');}

  catch(e){S.errors++;S.lastError=String(e);console.warn('[EVENTS24] kill registration',e);}

  try{install('lucky','claim','GetWorldOverlordLucky');}

  catch(e){S.errors++;S.lastError=String(e);console.warn('[EVENTS24] lucky registration',e);}

  try{install('info','work','GetWorldOverlordInfo');}

  catch(e){S.errors++;S.lastError=String(e);console.warn('[EVENTS24] info registration',e);}

  const categories={

    tien_phuc:'Cần xác minh nút/điều kiện Tiên Phúc; thời điểm hiển thị có thể chỉ là thông báo',

    dua_thuyen:'Có nhận thưởng BXH; Trợ uy dùng Nguyên Bảo nên KHÔNG auto; chưa tự đua',

    ho_tong:'Tự nhận thưởng, chưa tự bắt đầu nếu chưa xác minh chi phí',

    trieu_hoi:'Thiếu lệnh triệu hồi và cách xác nhận không tốn tài nguyên',

    tien_ton:'Có trình theo dõi thao tác; chưa tìm đủ lệnh khiêu chiến',

    diet_tho_hao:'Bổ sung nhận thưởng xếp hạng/diệt BOSS/may mắn và tải thông tin, chưa tự đánh',

    tranh_ba_tu_phuong:'Chưa xác minh lệnh vào và phân biệt với Tranh Bá Đỉnh Cao',

    tien_ma:'Chưa xác minh lệnh tham chiến và trạng thái server',

    tien_duyen_tac_chien:'Tự gửi lệnh vào map 2811/2813 khi lịch mở; chưa tự mời Tiên Lữ',

    chien_doi:'Chưa xác minh lệnh vào và vai trò đội',

    sa_thanh:'Có vào bản đồ theo trạng thái vòng; chưa tự PK/nhiệm vụ bên trong',

    tam_tien:'Chưa xác minh lệnh và điều kiện liên server 30 ngày',

    thien_the:'Module 14 tự vào map 7101 khi server mở + fc903'};

  

  function status(print=false){

    const b=E.status(false);

    // One getState per action, reused for the diet_tho_hao row flag and the
    // actions block (was 3 extra probes inside the row map).
    const actions={rank:getState('rank'),kill:getState('kill'),lucky:getState('lucky'),info:getState('info')};

    const rows=b.rows.map(__captureESMFunction((__esmLocal73=(x=>({

      key:x.key,event:x.name,time:x.times.join(', '),active:x.active,

      mode:x.key==='diet_tho_hao'?'auto-reward-only':x.mode,

      readyNative:x.executable===true||x.key==='diet_tho_hao'&&

        (actions.rank.ready||actions.kill.ready||actions.lucky.ready),

      details:categories[x.key]??x.blocked}))),""));

    const out={version:'8.6.24',actor,enabled:C.enabled,autoDaily:D.quickState(),

      eventCount:rows.length,registered:S.registrations.length,

      actions,acks:{...S.acks},locks:{...S.locks},errors:S.errors,

      lastError:S.lastError,rows};

    if(print)console.table(rows.map(__captureESMFunction((__esmLocal74=(x=>({SuKien:x.event,TrongGio:x.active,CheDo:x.mode,

      SanSang:x.readyNative,ConThieu:x.details}))),"")));

    return out;

  }
__esmLocal72=status;


  function missing(){const x=status(false).rows.filter(__captureESMFunction((__esmLocal76=(y=>y.mode!=='auto'&&y.mode!=='partial-auto'&&y.mode!=='auto-reward-only')),""));

    console.table(x);return x;}
__esmLocal75=missing;


  function diagnostics(){const out={...status(false),

    event23:E.diagnostics?.(),eventsQueue:V.report?.().plugins.filter(__captureESMFunction((__esmLocal78=(x=>

      x.id?.startsWith('e24_')||x.id?.startsWith('e23_'))),"")),

    recentRecords:S.records.slice(-40),escortAllowed:E.config.autoEscortFree===true,

    unsafeCheerEnabled:false};console.log(out);return out;}
__esmLocal77=diagnostics;


  

  function start(){if(!actorOK())return false;S.disabled=false;C.enabled=true;

    installHooks24();

    for(const id of S.registrations)try{V.toggle(id,true);}catch(e){log('toggle-error',String(e));}

    return true;}
__esmLocal79=start;


  

  function stop(){C.enabled=false;S.disabled=true;

    for(const id of S.registrations)try{V.toggle(id,false);}catch(_){__getKVPV6()?.diagnostics?.record(_);}

    removeHooks24();save24();

    return true;}
__esmLocal80=stop;


  

  function exportReport(){

    const data={date:new Date().toISOString(),version:'8.6.24',

      status:status(false),diagnostics:{lastError:S.lastError,logs:S.records.slice(-50)}};

    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});

    const url=URL.createObjectURL(blob),el=document.createElement('a');

    el.href=url;el.download=`KVPV_EVENTS24_${vnDay()}.json`;el.click();

    setTimeout(__captureESMFunction((__esmLocal82=(()=>URL.revokeObjectURL(url))),""),5000);return el.download;

  }
__esmLocal81=exportReport;


  W.KVPV_EVENTS24={__build:window.__KVPV_BUNDLE_BUILD,version:'8.6.24',config:C,status,missing,diagnostics,

    start,stop,exportReport,worldRewardStatus:__captureESMFunction((__esmLocal83=(()=>({rank:getState('rank'),

      kill:getState('kill'),lucky:getState('lucky'),info:getState('info'),acks:{...S.acks}}))),"worldRewardStatus"),

    clientEvidence:{rank:'GetWorldOverlordRankReward / rankRState=1',

      kill:'GetWorldOverlordKillReward / allRewards.length>0',

      lucky:'GetWorldOverlordLucky / own first record / getLuckstate(token)=0',

      info:'GetWorldOverlordInfo / notify 5874',

      premiumCheer:'DragonBoatCheer(0) uses Trợ Uy Nguyên Bảo; disabled'}};

  console.info('[V8.6.24] Main Solo event audit READY',

    {registered:S.registrations,missing:status(false).rows.filter(__captureESMFunction((__esmLocal84=(x=>x.mode==='schedule')),"")).length,

      premiumDragonCheer:'disabled'});

})),""))();



/* ---- [7] V8.6.25 EVENT ACK GUARD — một người gửi duy nhất ---- */
/* V8.6.25 EVENT ACK GUARD - SOLO MAIN ONLY */

/* KVPV MAIN SOLO V8.6.25 - EVENT ACK GUARD / NO-BLIND-RETRY
 * Extends FULL V8.6.24, main character only.
 * Evidence checked in 17,606,388-byte KVPV client:
 * DragonBoat: GetDragonBoatRandAward -> native _P0n -> model.getRankAward; on code=0 notify 6315.
 * Escort: getFairyAward -> native _Gkh (code=0 opens reward panel, no notify);
 *         fairy model updates -> notify 5464, require sendState leave state 2.
 * Siege: rqEtScene(3101/3102), require scene/state change before further attempt.
 * Read-only dragon race standings: GetDragonBoatRandData.
 * All requests sent only via KVPV_V8 shared queue; no auto currency spending,
 * no betting/cheering, no random guessed opcode, no team or clone account.
 */

(__captureESMFunction((__esmLocal85=(() => {

  'use strict';

  const W=window, D=__getKVPV0(), V=__getKVPV7(), E=__getKVPV2();

  const ACCOUNT=window.__KVPV_OWN_ACTOR_ID, VERSION='8.6.25';

  if(__getKVPV4()?.version===VERSION&&__getKVPV4()?.__build===window.__KVPV_BUNDLE_BUILD){__getKVPV4().start();return;}
  if(__getKVPV4()?.version===VERSION){try{__getKVPV4().stop?.();}catch(_){}}

  if(!D?.quickState || !V?.register || !V?.toggle || !E?.status || !__getKVPV3() ||

     typeof _Ba==='undefined'||typeof _Sa==='undefined'){

    console.error('[EVENTS25] Need V8.6.24 FULL in game frame');return;

  }

  const identity=__captureESMFunction((__esmLocal86=(()=>String(_Ba?._rJ?._O$?.ins?.actorId??''))),"identity");

  if(identity()!==ACCOUNT){console.error('[EVENTS25] Refused wrong character',identity());return;}

  const cfg={enabled:true,boatRankClaim:true,escortRewardClaim:true,

    boatInfoRefresh:true,siegeJoin:true,allowPremium:false,

    pollMs:1100,infoCooldownMs:20*60000,ackDeadlineMs:180000,

    minimumSpacingMs:3500,

    persistLocks:true,verbose:false};

  const S={ids:[],hooks:[],timer:null,lastSend:0,logs:[],errors:0,lastError:'',

    sent:{boat:0,escort:0,siege:0,info:0},acks:{boat:0,escort:0,siege:0,info:0},

    pending:{},locks:{},lastInfo:0,lastScene:null,enabled:true,siegeDiagAt:0};

  const now=__captureESMFunction((__esmLocal87=(()=>Date.now())),"now");

  const day=__captureESMFunction((__esmLocal88=(()=>__getKVPV1()?.key?.()??new Date(Date.now()+2*3600000).toISOString().slice(0,10))),"day");

  const storeKey='KVPV_EVENT25_MAIN_SOLO_'+ACCOUNT;

  function save(){if(!cfg.persistLocks)return;

    try{sessionStorage.setItem(storeKey,JSON.stringify({day:day(),locks:S.locks}));}catch(_){__getKVPV6()?.diagnostics?.record(_);}}
__esmLocal89=save;


  function load(){if(!cfg.persistLocks)return;

    try{const row=JSON.parse(sessionStorage.getItem(storeKey)||'null'),today=day();

      if(row?.locks&&typeof row.locks==='object')S.locks=Object.fromEntries(Object.entries(row.locks).filter(__captureESMFunction((__esmLocal91=(([,lock])=>row.day===today||lock?.status==='waiting'||lock?.status==='unconfirmed')),"")));

    }catch(_){__getKVPV6()?.diagnostics?.record(_);}}
__esmLocal90=load;


  load();

  const note=__captureESMFunction((__esmLocal92=((msg,data)=>{S.logs.push({at:new Date().toISOString(),msg,data:data??null});

    if(S.logs.length>100)S.logs.shift();if(cfg.verbose)console.info('[EVENTS25]',msg,data??'');})),"note");

  const boat=__captureESMFunction((__esmLocal93=(()=>_Ba?._htt?._stt?.inst)),"boat");

  const boatApi=__captureESMFunction((__esmLocal94=(()=>_Ba?._htt?._z0n?.inst)),"boatApi");

  const fairy=__captureESMFunction((__esmLocal95=(()=>_Ba?._m8?._gmi?.ins)),"fairy");

  const fairyApi=__captureESMFunction((__esmLocal96=(()=>_Ba?._m8?._bmi?.ins)),"fairyApi");

  const siegeApi=__captureESMFunction((__esmLocal97=(()=>_Ba?._sst?._Cht?.inst)),"siegeApi");

  const scene=__captureESMFunction((__esmLocal98=(()=>Number(_Ba?._$a?.SceneUtil?.curScene))),"scene");

  // Reward claims are plain RPCs (arena-award precedent): only identity,
  // enabled, alive and no user-UI pause them. Siege entry keeps soloIdle.
  function claimReady(){return cfg.enabled&&S.enabled&&identity()===ACCOUNT&&
    _Ba?._rJ?._O$?.ins?.isDead===false&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0);}
  function soloIdle(){const d=D.quickState?.();
    // With 62 holding sa_thanh, daily already yielded; bypass only the
    // busy job label, common/mission/arena gates stay.
    const holdKey=window.KVPV_EVENT_PRIORITY?.hold?.()?.key;
    const reserved=holdKey==='sa_thanh';
    if(holdKey&&!reserved)return false;
    if(W.KVPV_ENTRY_POLICY?.manual===true)return false;
    return cfg.enabled&&S.enabled&&identity()===ACCOUNT&&

    (reserved||d?.running!==true||d?.job==='rảnh')&&d?.common===true&&

    _Ba?._$a?.SceneUtil?.isCommonScene===true&&

    _Ba?._$a?._yo?.ins?.isInMission!==true&&_Ba?._$a?._yo?.ins?.isInArena!==true;}
__esmLocal99=soloIdle;


  const str=__captureESMFunction((__esmLocal100=((x)=>String(x??''))),"str");

  function lockState(k){const l=S.locks[k];if(!l)return null;

    if(l.day!==day()&&l.status!=='waiting'&&l.status!=='unconfirmed'){delete S.locks[k];save();return null;}

    return l;}
__esmLocal101=lockState;


  const locked=__captureESMFunction((__esmLocal102=(k=>{const l=lockState(k);if((k==='info'||k==='siege')&&l?.status==='confirmed')return false;

    return !!l&&(l.status==='waiting'||l.status==='unconfirmed'||l.status==='confirmed');})),"locked");

  function makePending(k,sig){const x={day:day(),at:now(),status:'waiting',signature:sig};

    S.locks[k]=x;S.pending[k]=x;save();return x;}
__esmLocal103=makePending;


  function confirm(k,reason){const x=S.pending[k];if(!x)return;

    x.status='confirmed';x.ackAt=now();x.reason=reason;S.acks[k]++;delete S.pending[k];save();note('ACK '+k,{reason});}
__esmLocal104=confirm;


  function checkExpired(entries,t){for(const [k,l] of entries){

      // Scan locks, not only S.pending: a 'waiting' lock restored from
      // sessionStorage after reload has no pending entry, so it never
      // expired and locked the action forever.
      if(l.status==='waiting'&&t-l.at>=cfg.ackDeadlineMs){l.status='unconfirmed';delete S.pending[k];save();

        note('UNCONFIRMED; bounded retry after second deadline '+k,{sentAt:l.at});

        console.warn('[EVENTS25] Chua co ACK, khoa tam tranh gui trung:',k);}

    }}
__esmLocal105=checkExpired;


  const boatState=__captureESMFunction((__esmLocal106=(()=>{const m=boat();return {

    supported:!!m&&typeof boatApi()?.GetDragonBoatRandAward==='function',

    oldRank:Boolean(m?.beforeFlag),rank:Number(m?.myRanking||0),claimed:Boolean(m?.flag),

    signature:`${m?.beforeFlag??'x'}|${m?.myRanking??'x'}|${m?.flag??'x'}`};})),"boatState");

  const escortState=__captureESMFunction((__esmLocal107=(()=>{const m=fairy();return {supported:!!m&&typeof fairyApi()?.getFairyAward==='function',

    sendState:Number(m?.sendState),escortCount:Number(m?.escort),fairyId:Number(m?.fairyId),

    signature:`${m?.sendState??'x'}|${m?.escort??'x'}|${m?.endTime??'x'}|${m?.fairyId??'x'}`};})),"escortState");

  function siegeState(){

    // E.inspect() emits a Console INSPECT every ~1.1s even on non-siege days.

    // The legacy observer must use the silent probe, never open/enter a scene.

    // Same as getState('info'): status(false) rebuilt every row to find one.
    // 'sa_thanh' is a static member of keys, so find() always hit.
    const p=E.probe('sa_thanh');

    return p||{ready:false,signature:'none'};

  }
__esmLocal108=siegeState;


  function state(k){

    if(k==='boat')return boatState();

    if(k==='escort')return escortState();

    if(k==='siege')return siegeState();

    if(k==='info')return {signature:`info|${day()}|${S.acks.info}`,supported:!!boatApi()?.GetDragonBoatRandData};

    return {signature:'invalid'};

  }
__esmLocal110=state;


  function observe(){const entries=Object.entries(S.locks),t=now();

    checkExpired(entries,t);

    const b=boatState(),f=escortState(),s=scene();

    if(S.pending.boat&&b.claimed)confirm('boat','server model: DragonBoat.flag=1');

    if(S.pending.escort&&f.sendState!==2&&Number.isFinite(f.sendState))

      confirm('escort','server model: Fairy.sendState != 2');

    // V9: scene 65 alone is not enough if the server placed us in an unrelated map.

    // Never release the entry lock on arbitrary scene transitions.

    const siegeMap=Number(_Ba?._$a?._yo?.ins?.intoSce?.[0]);

    const onSiegeMap=siegeMap===3101||siegeMap===3102;

    if(S.pending.siege&&s===65&&onSiegeMap)

      confirm('siege','server confirmed castle scene 65 / map '+siegeMap);

    // Baseline: no human clearUnconfirmed() step. An unconfirmed lock used
    // to persist across days and block the claim/siege entry forever. After
    // a second ACK deadline, if server state still shows the action did
    // not land (boat unclaimed, escort still state 2, not on siege map),
    // clear the lock for one bounded retry; the V8 hourly limits and the
    // pre-send state checks still guard duplicates. Same principle as
    // EVENTS24 noAckLockMs (user-approved 2026-12-10).
    for(const [k,l] of entries){

      if(l.status!=='unconfirmed'||t-l.at<2*cfg.ackDeadlineMs)continue;

      const notDone=k==='boat'?!b.claimed:k==='escort'?f.sendState===2:

        k==='siege'?!onSiegeMap:true;

      if(notDone){delete S.locks[k];save();

        note('UNCONFIRMED cleared for bounded retry '+k,{sentAt:l.at});}

    }

    S.lastScene=s;

  }
__esmLocal111=observe;


  const listener={boat(){
__esmLocal112=__captureESMMethod(this,"boat","init");
if(S.pending.boat)confirm('boat','native notify 6315');},

    fairy(){
__esmLocal113=__captureESMMethod(this,"fairy","init");
const f=escortState();if(S.pending.escort&&f.sendState!==2&&Number.isFinite(f.sendState))

      confirm('escort','native notify 5464 + state change');},

    rank(){
__esmLocal114=__captureESMMethod(this,"rank","init");
if(S.pending.info)confirm('info','native notify 6310: rank data updated');}};

  let boatAckSubscribed=false;

  const HOOKS25=[[6315,'boat'],[5464,'fairy'],[6310,'rank']];
  function installHooks25(){
    if(typeof _Sa?.notify?.on!=='function')return;
    for(const [id,m] of HOOKS25){
      if(S.hooks.some(h=>h.code===id))continue;
      try{_Sa.notify.on(id,listener,listener[m]);S.hooks.push({code:id,observer:listener,fn:listener[m]});
        if(id===6315)boatAckSubscribed=true;}
      catch(e){S.errors++;S.lastError=str(e);}
    }
  }
  function removeHooks25(){
    for(const h of S.hooks){try{_Sa?.notify?.off?.(h.code,h.observer,h.fn);}catch(e){S.errors++;S.lastError=str(e);}}
    S.hooks=[];boatAckSubscribed=false;
  }
  installHooks25();

  function offer(k,skipObserve){if(!skipObserve)observe();const p=state(k);

    let reason='';

    if(k==='siege'?!soloIdle():!claimReady())reason='Auto busy / not on main';

    else if(now()-S.lastSend<cfg.minimumSpacingMs)reason='Spacing';

    else if(locked(k))reason='Sent, ACK confirmed/awaiting or locked until next day';

    else if(k==='boat'&&(!cfg.boatRankClaim||!boatAckSubscribed||!p.supported||

      !p.oldRank||p.claimed||p.rank<=0))reason='Boat rank not claimable / ACK hook missing';

    else if(k==='escort'&&(!cfg.escortRewardClaim||!p.supported||p.sendState!==2))reason='Escort reward not claimable';

    else if(k==='siege'){

      if(!cfg.siegeJoin||!p.executable||p.action!=='enter'||!p.active)reason='Siege not enterable';

    }else if(k==='info'){

      const b=boat(),api=boatApi();const r=E.probe('dua_thuyen');

      if(!cfg.boatInfoRefresh||typeof api?.GetDragonBoatRandData!=='function'||

         !r?.active||now()-S.lastInfo<cfg.infoCooldownMs||!b)reason='Race inactive / refresh cooldown';

    }

    if(k==='siege'&&reason&&cfg.siegeJoin&&p.active&&now()-S.siegeDiagAt>=30000){
      S.siegeDiagAt=now();
      console.info('[EVENTS25] Sa Thanh chua vao:',reason,
        {hold:W.KVPV_EVENT_PRIORITY?.hold?.()?.key||'',lock:S.locks.siege?.status||'',
         scene:scene(),map:Number(W._C?._Mn?._Cn?.currentID)});
    }

    const sig=p.signature??'none';

    return {ready:!reason,signature:str(sig)+'|serverAck:'+S.acks[k],reason,detail:p};

  }
__esmLocal115=offer;


  function send(k,previous){const x=offer(k);

    if(!x.ready||x.signature!==str(previous.signature)||(k==='siege'?!soloIdle():!claimReady()))throw Error('State changed or no longer idle');

    const a=k==='boat'?boatApi():k==='escort'?fairyApi():k==='siege'?siegeApi():boatApi();

    const op=k==='boat'?'GetDragonBoatRandAward':k==='escort'?'getFairyAward':

      k==='siege'?'rqEtScene':'GetDragonBoatRandData';

    if(typeof a?.[op]!=='function')throw Error('Native method not available');

    let args=[];

    if(k==='siege'){

      const p=x.detail;

      if(!p.ready||!p.executable||!p.phase)throw Error('Siege phase not ready');

      args=[p.phase===2?3102:3101];

    }

    const l=makePending(k,x.signature);

    S.lastSend=now();S.sent[k]++;

    if(k==='info')S.lastInfo=now();

    try{const result=a[op](...args);

      if(result===false)throw Error('Native call rejected');

      note('SENT '+k,{op,args,signature:x.signature});

    }catch(e){

      // V9: an exception or false return does NOT prove that the RPC was not sent.

      // Keep the durable pending lock until a confirmed response / next-day review.

      const pending=S.pending[k];

      if(pending){pending.error=String(e);pending.status='waiting';save();}

      // Retain pending so a later legitimate server ACK can still confirm it.

      // The existing deadline will mark it unconfirmed without allowing replay.

      note('UNCERTAIN '+k+'; no automatic retry',{error:String(e)});

      throw e;

    }

    // No fake ACK on RPC return; only listener/server state confirms.

  }
__esmLocal117=send;


  const defs=[

    {k:'boat',id:'e25_boat_rank_ack',kind:'claim',name:'Dua Thuyen: BXH, native ACK 6315',hourly:1,cd:120000},

    {k:'escort',id:'e25_escort_reward_ack',kind:'claim',name:'Ho Tong: nhan thuong, state ACK',hourly:1,cd:120000},

    {k:'siege',id:'e25_siege_guard',kind:'work',name:'Sa Thanh: vao theo cooldown va vong server, state ACK',hourly:60,cd:3500},

    {k:'info',id:'e25_boat_rank_refresh',kind:'work',name:'Dua Thuyen: lam moi BXH (read-only)',hourly:3,cd:cfg.infoCooldownMs}

  ];

  const legacy={boat:'e23_boat_rank',escort:'e23_escort_claim',siege:'e23_siege_enter'};

  for(const d of defs){

    try{

      V.register({id:d.id,name:d.name,kind:d.kind,enabled:true,verified:true,
        priority:d.k==='siege',
        redIds:[],spend:'none',background:false,hourlyLimit:d.hourly,

        cooldownMs:d.cd,probe:__captureESMFunction((__esmLocal118=(()=>offer(d.k))),"probe"),run:__captureESMFunction((__esmLocal119=(old=>send(d.k,old))),"run")});

      S.ids.push(d.id);

      if(legacy[d.k])try{V.toggle(legacy[d.k],false);}catch(_){/* no older plugin */}

    }catch(e){S.errors++;S.lastError=str(e);console.warn('[EVENTS25] Could not register',d.id,e);}

  }

  // Escort start verified free from client (lilian 1021, 20đ, spend none,
  // x2 windows 15:15/21:45): legacy e23 start stays enabled, claim is e25.

  

  function start(){if(identity()!==ACCOUNT)return false;

    cfg.enabled=true;S.enabled=true;installHooks25();

    for(const id of S.ids)try{V.toggle(id,true);}catch(_){__getKVPV6()?.diagnostics?.record(_);}

    // Disabled legacy while ACK-safe replacements are enabled.

    for(const k of ['boat','escort','siege'])

      if(S.ids.includes(defs.find(__captureESMFunction((__esmLocal121=(d=>d.k===k)),""))?.id))try{V.toggle(legacy[k],false);}catch(_){__getKVPV6()?.diagnostics?.record(_);}

    if(!S.timer)S.timer=(__getKVPV6()?.timers?.setInterval??W.setInterval)(
      __captureESMFunction((__esmLocal122=(()=>{try{observe();}catch(e){S.errors++;S.lastError=str(e);}})),""),cfg.pollMs);

    observe();return true;

  }
__esmLocal120=start;


  

  function stop(){S.enabled=false;cfg.enabled=false;

    if(S.timer){(__getKVPV6()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}

    for(const id of S.ids)try{V.toggle(id,false);}catch(_){__getKVPV6()?.diagnostics?.record(_);}

    removeHooks25();save();

    return true;

  }
__esmLocal123=stop;


  

  function status(print=false){observe();const actions=defs.map(__captureESMFunction((__esmLocal125=(d=>{const p=offer(d.k,true);return {

      key:d.k,module:d.id,registered:S.ids.includes(d.id),ready:p.ready,

      reason:p.reason,pending:!!S.pending[d.k],lock:lockState(d.k)?.status||'',

      sent:S.sent[d.k],acks:S.acks[d.k],signature:p.signature};})),""));

    const result={version:VERSION,actor:identity(),running:!!S.timer&&S.enabled,

      modules:S.ids.length,legacyAutoEscortDisabled:E.config.autoEscortFree===false,

      premiumDisabled:true,actions,errors:S.errors,lastError:S.lastError};

    if(print)console.table(actions);return result;}
__esmLocal124=status;


  function missing(){const x=__getKVPV3().status(false).rows.filter(__captureESMFunction((__esmLocal127=(y=>

      y.mode!=='auto'&&y.mode!=='partial-auto'&&y.mode!=='auto-reward-only')),""));

    console.table(x.map(__captureESMFunction((__esmLocal128=(y=>({Event:y.event,Mode:y.mode,Missing:y.details}))),"")));return x;}
__esmLocal126=missing;


  function diagnostics(){return {status:status(false),locks:S.locks,

    queue:V.report?.().plugins?.filter(__captureESMFunction((__esmLocal130=(x=>x.id.startsWith('e2'))),"")),

    event24:__getKVPV3().worldRewardStatus?.(),recent:S.logs.slice(-40)};}
__esmLocal129=diagnostics;


  

  function exportReport(){const out={at:new Date().toISOString(),status:status(false),

      missing:__getKVPV3().status(false).rows.filter(__captureESMFunction((__esmLocal132=(x=>x.mode==='schedule'||x.mode==='trace')),"")),

      diagnostics:diagnostics()};

    const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});

    const url=URL.createObjectURL(blob),a=document.createElement('a');

    a.href=url;a.download='KVPV_EVENTS25_'+day()+'.json';a.click();

    setTimeout(__captureESMFunction((__esmLocal133=(()=>URL.revokeObjectURL(url))),""),5000);return a.download;}
__esmLocal131=exportReport;


  /* Canonical events surface; EVENTS13/24/25 stay as aliases. */
/* ---- [8] KVPV_EVENTS (canonical) + KVPV_EVENTS25 + api công khai ---- */
  W.KVPV_EVENTS=Object.freeze({version:'canonical-1',
    aliases:Object.freeze(['KVPV_EVENTS13','KVPV_EVENTS24','KVPV_EVENTS25']),
    status(){const out={};for(const n of this.aliases){
      try{out[n]=W[n]?.status?.(false)??null;}catch(_){out[n]=null;}}
      return {canonical:'KVPV_EVENTS',parts:out};}});
  W.KVPV_EVENTS25={__build:window.__KVPV_BUNDLE_BUILD,version:VERSION,config:cfg,status,missing,diagnostics,

    exportReport,start,stop,action:__captureESMFunction((__esmLocal134=(k=>offer(k))),"action"),clearUnconfirmed(k){
__esmLocal135=__captureESMMethod(this,"clearUnconfirmed","init");


      if(k!=='boat'&&k!=='escort'&&k!=='siege'&&k!=='info')throw Error('Unknown key');

      // Do not permit immediate re-issue after no ACK: only clear after server changed

      // or explicit manual intervention. Users can inspect first.

      const row=lockState(k);

      if(row?.status==='waiting'||row?.status==='unconfirmed')

        throw Error('Unsafe to clear lock without server confirmation');

      delete S.locks[k];save();return true;

    }};

  start();

  console.info('[V8.6.25] MAIN SOLO Event ACK Guard ready',

    {registered:S.ids,boatAck:boatAckSubscribed,neverAutoSpendPremium:true,

     missingAreStillDiagnostic:true});

})),""))();




}
export {getKVPV_EVENTS13} from '../api.mjs';
export {getKVPV_EVENTS24} from '../api.mjs';
export {getKVPV_EVENTS25} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EVENTS13(){return globalThis.KVPV_EVENTS13;},
  get KVPV_EVENTS24(){return globalThis.KVPV_EVENTS24;},
  get KVPV_EVENTS25(){return globalThis.KVPV_EVENTS25;},
});