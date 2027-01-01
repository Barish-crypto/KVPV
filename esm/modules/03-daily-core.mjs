/* ===== KVPV SRC =====
 * Lõi việc ngày bản cũ, khôi phục từ Daily V11.5.
 * Nếu KVPV_DAILY.config đã có thì return ngay để giữ job, ACK và pending của bản đang chạy.
 * Bản hiện hành là file này (04-engine.js đã bị xoá 2026-12-30).
 * File này không tự bật timer nâng cấp cũ.
 *
 * MỤC LỤC (theo tên hàm, không phụ thuộc số dòng):
 *   Tự Vượt ải (tv* / tuVuot*) · Vinh Dự (vinh*) · Tranh Bá Đỉnh Cao (dc*) · Tụ La (tuLa*)
 *   Đạo Nguyên (dao*) · timeline/sự kiện (eventSchedule*) · Tiên Tôn trace (tienTon*)
 *   Luyện đồ (smelt*) · Hồng Hoang (hong*) · Tiên Duyên (td925* / TienDuyen)
 *   Thủy Tinh (crystal*) · Tổ đội/sao (team* / star*) · Ghép trang bị (compose*) · Tuyệt Học (tuyetHoc*)
 *   Điều phối (begin/finish/enter, redDotDispatch, dispatch*, follow, tick, stop, reset)
 *   remainingWork · status · API: KVPV_DAILY, KVPV_RED_DOT_TASKS, KVPV_TD925, KVPV_TULA27
 */
import {getKVPV_BEAST_ISLAND as __getKVPV0,getKVPV_BOSS_TEAM as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_EXP_4ACC as __getKVPV4,getKVPV_GEAR36 as __getKVPV5,getKVPV_MAIN_SOLO as __getKVPV6,getKVPV_RED_DOT_MODULE as __getKVPV7,getKVPV_UPGRADES as __getKVPV11,getKVPV_V1 as __getKVPV12,getKVPV_V881 as __getKVPV13} from '../api.mjs';
export function call_KVPV_DAILY_quickState(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["quickState"];if(typeof fn!=='function')throw Error("KVPV_DAILY.quickState is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_delegateThanThu(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["delegateThanThu"];if(typeof fn!=='function')throw Error("KVPV_DAILY.delegateThanThu is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_configureTimeline(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["configureTimeline"];if(typeof fn!=='function')throw Error("KVPV_DAILY.configureTimeline is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_redDotDispatch(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["redDotDispatch"];if(typeof fn!=='function')throw Error("KVPV_DAILY.redDotDispatch is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_redDotTick(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["redDotTick"];if(typeof fn!=='function')throw Error("KVPV_DAILY.redDotTick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_smelt25Status(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["smelt25Status"];if(typeof fn!=='function')throw Error("KVPV_DAILY.smelt25Status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_smelt25Stop(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["smelt25Stop"];if(typeof fn!=='function')throw Error("KVPV_DAILY.smelt25Stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_smelt25Start(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["smelt25Start"];if(typeof fn!=='function')throw Error("KVPV_DAILY.smelt25Start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotCanRun(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotCanRun"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotCanRun is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotIdle(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotIdle"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotIdle is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotProgressTick(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotProgressTick"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotProgressTick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_stop(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_DAILY.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_reset(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["reset"];if(typeof fn!=='function')throw Error("KVPV_DAILY.reset is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_check(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["check"];if(typeof fn!=='function')throw Error("KVPV_DAILY.check is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_status(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_DAILY.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_teamStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["teamStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.teamStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_lich(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["lich"];if(typeof fn!=='function')throw Error("KVPV_DAILY.lich is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_lichDay(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["lichDay"];if(typeof fn!=='function')throw Error("KVPV_DAILY.lichDay is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_lichData(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["lichData"];if(typeof fn!=='function')throw Error("KVPV_DAILY.lichData is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_lichEvents(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["lichEvents"];if(typeof fn!=='function')throw Error("KVPV_DAILY.lichEvents is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotReset(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotReset"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotReset is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotStart(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotStart"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotStart is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuVuotStop(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuVuotStop"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuVuotStop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_composeStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["composeStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.composeStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_composePreview(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["composePreview"];if(typeof fn!=='function')throw Error("KVPV_DAILY.composePreview is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuyetHocStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuyetHocStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuyetHocStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_tuLaStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["tuLaStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.tuLaStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_dinhCaoStatus(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["dinhCaoStatus"];if(typeof fn!=='function')throw Error("KVPV_DAILY.dinhCaoStatus is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_vinhDu(...args){const target=globalThis["KVPV_DAILY"];const fn=globalThis["KVPV_DAILY"]?.["vinhDu"];if(typeof fn!=='function')throw Error("KVPV_DAILY.vinhDu is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RED_DOT_TASKS_dispatch(...args){const target=globalThis["KVPV_RED_DOT_TASKS"];const fn=globalThis["KVPV_RED_DOT_TASKS"]?.["dispatch"];if(typeof fn!=='function')throw Error("KVPV_RED_DOT_TASKS.dispatch is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RED_DOT_TASKS_tick(...args){const target=globalThis["KVPV_RED_DOT_TASKS"];const fn=globalThis["KVPV_RED_DOT_TASKS"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_RED_DOT_TASKS.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_status(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TD925.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_history(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["history"];if(typeof fn!=='function')throw Error("KVPV_TD925.history is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_diag(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["diag"];if(typeof fn!=='function')throw Error("KVPV_TD925.diag is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_enable(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["enable"];if(typeof fn!=='function')throw Error("KVPV_TD925.enable is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_disable(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["disable"];if(typeof fn!=='function')throw Error("KVPV_TD925.disable is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TULA27_status(...args){const target=globalThis["KVPV_TULA27"];const fn=globalThis["KVPV_TULA27"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TULA27.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TULA27_diagnostics(...args){const target=globalThis["KVPV_TULA27"];const fn=globalThis["KVPV_TULA27"]?.["diagnostics"];if(typeof fn!=='function')throw Error("KVPV_TULA27.diagnostics is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
// Tự Vượt bật sau khi tích đủ 3 quái/wave, không đợi giết đủ cfg[2].
// Nếu ải yêu cầu ít hơn 3 thì dùng số của ải đó.
export const TU_VUOT_WAVE_GATE=3;
export function tuVuotWaveReady(curWare,needed){
  const wave=Number(curWare);
  if(!Number.isFinite(wave))return false;
  const raw=Number(needed);
  const required=Number.isFinite(raw)&&raw>=0?Math.min(TU_VUOT_WAVE_GATE,raw):TU_VUOT_WAVE_GATE;
  return wave>=required;
}
// Shared by every writer of the native stage-auto flag, on every map.
// Native auto challenges in the same tick it is written; hold it briefly so
// the next boss/mob can spawn. No per-occ or per-target classification.
export const TU_VUOT_SETTLE_MS=5000;
export function tuVuotSettleElapsed(level,wave){
  const raw=Number(globalThis.__KVPV_TQ_AUTO_VUOT_SETTLE_MS);
  const settle=Number.isFinite(raw)&&raw>=0?raw:TU_VUOT_SETTLE_MS;
  const key=String(level)+'|'+String(wave);
  if(globalThis.__KVPV_AUTO_VUOT_READY_KEY!==key){
    globalThis.__KVPV_AUTO_VUOT_READY_KEY=key;
    globalThis.__KVPV_AUTO_VUOT_READY_AT=Date.now();
  }
  return Date.now()-(Number(globalThis.__KVPV_AUTO_VUOT_READY_AT)||0)>=settle;
}
export function tuVuotSettleClear(){
  globalThis.__KVPV_AUTO_VUOT_READY_KEY='';
  globalThis.__KVPV_AUTO_VUOT_READY_AT=0;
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
let __esmLocal136;
let __esmLocal137;
let __esmLocal138;
let __esmLocal139;
let __esmLocal140;
let __esmLocal141;
let __esmLocal142;
let __esmLocal143;
let __esmLocal144;
let __esmLocal145;
let __esmLocal146;
let __esmLocal147;
let __esmLocal148;
let __esmLocal149;
let __esmLocal150;
let __esmLocal151;
let __esmLocal152;
let __esmLocal153;
let __esmLocal154;
let __esmLocal155;
let __esmLocal156;
let __esmLocal157;
let __esmLocal158;
let __esmLocal159;
let __esmLocal160;
let __esmLocal161;
let __esmLocal162;
let __esmLocal163;
let __esmLocal164;
let __esmLocal165;
let __esmLocal166;
let __esmLocal167;
let __esmLocal168;
let __esmLocal169;
let __esmLocal170;
let __esmLocal171;
let __esmLocal172;
let __esmLocal173;
let __esmLocal174;
let __esmLocal175;
let __esmLocal176;
let __esmLocal177;
let __esmLocal178;
let __esmLocal179;
let __esmLocal180;
let __esmLocal181;
let __esmLocal182;
let __esmLocal183;
let __esmLocal184;
let __esmLocal185;
let __esmLocal186;
let __esmLocal187;
let __esmLocal188;
let __esmLocal189;
let __esmLocal190;
let __esmLocal191;
let __esmLocal192;
let __esmLocal193;
let __esmLocal194;
let __esmLocal195;
let __esmLocal196;
let __esmLocal197;
let __esmLocal198;
let __esmLocal199;
let __esmLocal200;
let __esmLocal201;
let __esmLocal202;
let __esmLocal203;
let __esmLocal204;
let __esmLocal205;
let __esmLocal206;
let __esmLocal207;
let __esmLocal208;
let __esmLocal209;
let __esmLocal210;
let __esmLocal211;
let __esmLocal212;
let __esmLocal213;
let __esmLocal214;
let __esmLocal215;
let __esmLocal216;
let __esmLocal217;
let __esmLocal218;
let __esmLocal219;
let __esmLocal220;
let __esmLocal221;
let __esmLocal222;
let __esmLocal223;
let __esmLocal224;
let __esmLocal225;
let __esmLocal226;
let __esmLocal227;
let __esmLocal228;
let __esmLocal229;
let __esmLocal230;
let __esmLocal231;
let __esmLocal232;
let __esmLocal233;
let __esmLocal234;
let __esmLocal235;
let __esmLocal236;
let __esmLocal237;
let __esmLocal238;
let __esmLocal239;
let __esmLocal240;
let __esmLocal241;
let __esmLocal242;
let __esmLocal243;
let __esmLocal244;
let __esmLocal245;
let __esmLocal246;
let __esmLocal247;
let __esmLocal248;
let __esmLocal249;
let __esmLocal250;
let __esmLocal251;
let __esmLocal252;
let __esmLocal253;
let __esmLocal254;
let __esmLocal255;
let __esmLocal256;
let __esmLocal257;
let __esmLocal258;
let __esmLocal259;
let __esmLocal260;
let __esmLocal261;
let __esmLocal262;
let __esmLocal263;
let __esmLocal264;
let __esmLocal265;
let __esmLocal266;
let __esmLocal267;
let __esmLocal268;
let __esmLocal269;
let __esmLocal270;
let __esmLocal271;
let __esmLocal272;
let __esmLocal273;
let __esmLocal274;
let __esmLocal275;
let __esmLocal276;
let __esmLocal277;
let __esmLocal278;
let __esmLocal279;
let __esmLocal280;
let __esmLocal281;
let __esmLocal282;
let __esmLocal283;
let __esmLocal284;
let __esmLocal285;
let __esmLocal286;
let __esmLocal287;
let __esmLocal288;
let __esmLocal289;
let __esmLocal290;
let __esmLocal291;
let __esmLocal292;
let __esmLocal293;
let __esmLocal294;
let __esmLocal295;
let __esmLocal296;
let __esmLocal297;
let __esmLocal298;
let __esmLocal299;
let __esmLocal300;
let __esmLocal301;
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_every_1};
export {__esmLocal2 as local_cancel_2};
export {__esmLocal3 as local_tag_3};
export {__esmLocal4 as local_anonymous_17_1_4};
export {__esmLocal5 as local_now_5};
export {__esmLocal6 as local_num_6};
export {__esmLocal7 as local_alive_7};
export {__esmLocal8 as local_dead_8};
export {__esmLocal9 as local_common_9};
export {__esmLocal10 as local_scene_10};
export {__esmLocal11 as local_mapNow_11};
export {__esmLocal12 as local_inMission_12};
export {__esmLocal13 as local_inTeam_13};
export {__esmLocal14 as local_red_14};
export {__esmLocal15 as local_api_15};
export {__esmLocal16 as local_boss_16};
export {__esmLocal17 as local_bossFlag_17};
export {__esmLocal18 as local_exitDungeon_18};
export {__esmLocal19 as local_log_19};
export {__esmLocal20 as local_vnTime_20};
export {__esmLocal21 as local_anonymous_224_37_21};
export {__esmLocal22 as local_tvData_22};
export {__esmLocal23 as local_tvDisable_23};
export {__esmLocal24 as local_tvLock_24};
export {__esmLocal25 as local_tvWin_25};
export {__esmLocal26 as local_tvFail_26};
export {__esmLocal27 as local_tuVuotObserve_27};
export {__esmLocal28 as local_tuVuotIdle_28};
export {__esmLocal29 as local_tuVuotStop_29};
export {__esmLocal30 as local_tuVuotStart_30};
export {__esmLocal31 as local_tuVuotReset_31};
export {__esmLocal32 as local_tuVuotStatus_32};
export {__esmLocal33 as local_vinhMinute_33};
export {__esmLocal34 as local_vinhWindow_34};
export {__esmLocal35 as local_vinhPrep_35};
export {__esmLocal36 as local_vinhData_36};
export {__esmLocal37 as local_vinhSyncDay_37};
export {__esmLocal38 as local_vinhNotice_38};
export {__esmLocal39 as local_vinhRefresh_39};
export {__esmLocal40 as local_startVinhDu_40};
export {__esmLocal41 as local_followVinhDu_41};
export {__esmLocal42 as local_dcFloor_42};
export {__esmLocal43 as local_dcOnTop_43};
export {__esmLocal44 as local_dcOnGatherSuccess_44};
export {__esmLocal45 as local_dcWatchClaim_45};
export {__esmLocal46 as local_dcUnwatchClaim_46};
export {__esmLocal47 as local_dcTopNpcId_47};
export {__esmLocal48 as local_dcClaimTopReward_48};
export {__esmLocal49 as local_dcMinute_49};
export {__esmLocal50 as local_dcWindow_50};
export {__esmLocal51 as local_dcPrepare_51};
export {__esmLocal52 as local_dcInside_52};
export {__esmLocal53 as local_dcData_53};
export {__esmLocal54 as local_dcSyncDay_54};
export {__esmLocal55 as local_dcWarn_55};
export {__esmLocal56 as local_startDinhCao_56};
export {__esmLocal57 as local_dcAutoTarget_57};
export {__esmLocal58 as local_followDinhCao_58};
export {__esmLocal59 as local_dinhCaoStatus_59};
export {__esmLocal60 as local_saveTuLaLocks_60};
export {__esmLocal61 as local_loadTuLaLocks_61};
export {__esmLocal62 as local_tuLaClock_62};
export {__esmLocal63 as local_tuLaDay_63};
export {__esmLocal64 as local_tuLaWindow_64};
export {__esmLocal65 as local_tuLaPrepare_65};
export {__esmLocal66 as local_tuLaInside_66};
export {__esmLocal67 as local_tuLaData_67};
export {__esmLocal68 as local_tuLaNewDay_68};
export {__esmLocal69 as local_tuLaNotice_69};
export {__esmLocal70 as local_tuLaRefreshRewards_70};
export {__esmLocal71 as local_tuLaTarget_71};
export {__esmLocal72 as local_startTuLa_72};
export {__esmLocal73 as local_followTuLa_73};
export {__esmLocal74 as local_tuLaStatus_74};
export {__esmLocal75 as local_anonymous_994_61_75};
export {__esmLocal76 as local_anonymous_997_60_76};
export {__esmLocal77 as local_anonymous_998_64_77};
export {__esmLocal78 as local_tuLaDiagnostics_78};
export {__esmLocal79 as local_anonymous_1006_56_79};
export {__esmLocal80 as local_daoWindow_80};
export {__esmLocal81 as local_daoData_81};
export {__esmLocal82 as local_startDaoTri_82};
export {__esmLocal83 as local_daoFishTick_83};
export {__esmLocal84 as local_followDaoTri_84};
export {__esmLocal85 as local_anonymous_1191_64_85};
export {__esmLocal86 as local_timelineReadiness_86};
export {__esmLocal87 as local_configureTimeline_87};
export {__esmLocal88 as local_vnClock_88};
export {__esmLocal89 as local_anonymous_1223_37_89};
export {__esmLocal90 as local_atMinute_90};
export {__esmLocal91 as local_hhmm_91};
export {__esmLocal92 as local_eventOccurrences_92};
export {__esmLocal93 as local_anonymous_1263_17_93};
export {__esmLocal94 as local_eventScheduleStatus_94};
export {__esmLocal95 as local_anonymous_1269_32_95};
export {__esmLocal96 as local_anonymous_1270_34_96};
export {__esmLocal97 as local_eventScheduleTick_97};
export {__esmLocal98 as local_preparingHongHoang_98};
export {__esmLocal99 as local_anonymous_1298_26_99};
export {__esmLocal100 as local_tienTonWindow_100};
export {__esmLocal101 as local_tienTonCompact_101};
export {__esmLocal102 as local_anonymous_1332_38_102};
export {__esmLocal103 as local_tienTonRecord_103};
export {__esmLocal104 as local_anonymous_1352_20_104};
export {__esmLocal105 as local_tienTonHook_105};
export {__esmLocal106 as local_wrapped_106};
export {__esmLocal107 as local_tienTonTraceInstall_107};
export {__esmLocal108 as local_tienTonTraceUninstall_108};
export {__esmLocal109 as local_tienTonTraceSync_109};
export {__esmLocal110 as local_start_110};
export {__esmLocal111 as local_stop_111};
export {__esmLocal112 as local_resumeAuto_112};
export {__esmLocal113 as local_clear_113};
export {__esmLocal114 as local_calls_114};
export {__esmLocal115 as local_anonymous_1444_43_115};
export {__esmLocal116 as local_status_116};
export {__esmLocal117 as local_anonymous_1452_42_117};
export {__esmLocal118 as local_smeltData_118};
export {__esmLocal119 as local_getList_119};
export {__esmLocal120 as local_holyHasGold_120};
export {__esmLocal121 as local_smeltEligible_121};
export {__esmLocal122 as local_anonymous_1506_23_122};
export {__esmLocal123 as local_smeltCandidate_123};
export {__esmLocal124 as local_anonymous_1511_23_124};
export {__esmLocal125 as local_watchSmeltAcks_125};
export {__esmLocal126 as local_callback_126};
export {__esmLocal127 as local_unwatchSmeltAcks_127};
export {__esmLocal128 as local_smeltRequest_128};
export {__esmLocal129 as local_smeltSkipTab_129};
export {__esmLocal130 as local_hongMaps_130};
export {__esmLocal131 as local_anonymous_1581_14_131};
export {__esmLocal132 as local_anonymous_1582_11_132};
export {__esmLocal133 as local_hongData_133};
export {__esmLocal134 as local_startHong_134};
export {__esmLocal135 as local_followHong_135};
export {__esmLocal136 as local_expData_136};
export {__esmLocal137 as local_tienDuyenData_137};
export {__esmLocal138 as local_td925Log_138};
export {__esmLocal139 as local_td925Ring_139};
export {__esmLocal140 as local_td925Tasks_140};
export {__esmLocal141 as local_anonymous_1761_27_141};
export {__esmLocal142 as local_anonymous_1762_13_142};
export {__esmLocal143 as local_td925Card_143};
export {__esmLocal144 as local_td925Status_144};
export {__esmLocal145 as local_startTienDuyen_145};
export {__esmLocal146 as local_followTienDuyen_146};
export {__esmLocal147 as local_dialog_147};
export {__esmLocal148 as local_anonymous_1956_34_148};
export {__esmLocal149 as local_crystalData_149};
export {__esmLocal150 as local_anonymous_2085_48_150};
export {__esmLocal151 as local_startCrystal_151};
export {__esmLocal152 as local_crystalLeaveOwnTeam_152};
export {__esmLocal153 as local_followCrystal_153};
export {__esmLocal154 as local_anonymous_2169_26_154};
export {__esmLocal155 as local_anonymous_2170_25_155};
export {__esmLocal156 as local_anonymous_2183_65_156};
export {__esmLocal157 as local_thanThuData_157};
export {__esmLocal158 as local_anonymous_2259_39_158};
export {__esmLocal159 as local_anonymous_2263_47_159};
export {__esmLocal160 as local_anonymous_2265_15_160};
export {__esmLocal161 as local_anonymous_2267_22_161};
export {__esmLocal162 as local_anonymous_2268_23_162};
export {__esmLocal163 as local_nhomData_163};
export {__esmLocal164 as local_anonymous_2277_33_164};
export {__esmLocal165 as local_manData_165};
export {__esmLocal166 as local_anonymous_2291_25_166};
export {__esmLocal167 as local_anonymous_2291_45_167};
export {__esmLocal168 as local_yeuData_168};
export {__esmLocal169 as local_anonymous_2303_25_169};
export {__esmLocal170 as local_timedData_170};
export {__esmLocal171 as local_anonymous_2311_28_171};
export {__esmLocal172 as local_anonymous_2312_29_172};
export {__esmLocal173 as local_anonymous_2313_30_173};
export {__esmLocal174 as local_starRefs_174};
export {__esmLocal175 as local_starRows_175};
export {__esmLocal176 as local_anonymous_2333_45_176};
export {__esmLocal177 as local_anonymous_2333_92_177};
export {__esmLocal178 as local_teamReset_178};
export {__esmLocal179 as local_normalize_179};
export {__esmLocal180 as local_isTeamPrompt_180};
export {__esmLocal181 as local_hookTeamAlerts_181};
export {__esmLocal182 as local_newAlert_182};
export {__esmLocal183 as local_unhookTeamAlerts_183};
export {__esmLocal184 as local_existingTeamPrompt_184};
export {__esmLocal185 as local_teamMembers_185};
export {__esmLocal186 as local_teamLeader_186};
export {__esmLocal187 as local_anonymous_2397_18_187};
export {__esmLocal188 as local_teamTick_188};
export {__esmLocal189 as local_startStar_189};
export {__esmLocal190 as local_adoptStar_190};
export {__esmLocal191 as local_anonymous_2484_17_191};
export {__esmLocal192 as local_anonymous_2486_42_192};
export {__esmLocal193 as local_starHighestUnlocked_193};
export {__esmLocal194 as local_followStar_194};
export {__esmLocal195 as local_anonymous_2546_37_195};
export {__esmLocal196 as local_anonymous_2547_20_196};
export {__esmLocal197 as local_anonymous_2553_46_197};
export {__esmLocal198 as local_anonymous_2572_37_198};
export {__esmLocal199 as local_anonymous_2575_30_199};
export {__esmLocal200 as local_anonymous_2576_23_200};
export {__esmLocal201 as local_composeBag_201};
export {__esmLocal202 as local_composeRecipes_202};
export {__esmLocal203 as local_anonymous_2625_43_203};
export {__esmLocal204 as local_composeCandidates_204};
export {__esmLocal205 as local_anonymous_2675_20_205};
export {__esmLocal206 as local_composeAckHandler_206};
export {__esmLocal207 as local_watchComposeAcks_207};
export {__esmLocal208 as local_unwatchComposeAcks_208};
export {__esmLocal209 as local_startCompose_209};
export {__esmLocal210 as local_anonymous_2703_30_210};
export {__esmLocal211 as local_followCompose_211};
export {__esmLocal212 as local_anonymous_2718_39_212};
export {__esmLocal213 as local_composeStatus_213};
export {__esmLocal214 as local_anonymous_2770_25_214};
export {__esmLocal215 as local_anonymous_2771_28_215};
export {__esmLocal216 as local_composePreview_216};
export {__esmLocal217 as local_anonymous_2778_11_217};
export {__esmLocal218 as local_tuyetHocModel_218};
export {__esmLocal219 as local_tuyetHocRpc_219};
export {__esmLocal220 as local_tuyetHocData_220};
export {__esmLocal221 as local_anonymous_2805_38_221};
export {__esmLocal222 as local_tuyetHocAck_222};
export {__esmLocal223 as local_watchTuyetHocAcks_223};
export {__esmLocal224 as local_unwatchTuyetHocAcks_224};
export {__esmLocal225 as local_startTuyetHoc_225};
export {__esmLocal226 as local_followTuyetHoc_226};
export {__esmLocal227 as local_tuyetHocStatus_227};
export {__esmLocal228 as local_begin_228};
export {__esmLocal229 as local_finish_229};
export {__esmLocal230 as local_blocked_230};
export {__esmLocal231 as local_startSmelt_231};
export {__esmLocal232 as local_anonymous_2920_31_232};
export {__esmLocal233 as local_enter_233};
export {__esmLocal234 as local_redDotDispatch_234};
export {__esmLocal235 as local_anonymous_2957_54_235};
export {__esmLocal236 as local_anonymous_2964_54_236};
export {__esmLocal237 as local_anonymous_2981_35_237};
export {__esmLocal238 as local_anonymous_2981_90_238};
export {__esmLocal239 as local_anonymous_2987_71_239};
export {__esmLocal240 as local_resumeDeferredRedDotJob_240};
export {__esmLocal241 as local_redDotTick_241};
export {__esmLocal242 as local_dispatchFixedWindowV102_242};
export {__esmLocal243 as local_anonymous_3080_61_243};
export {__esmLocal244 as local_anonymous_3091_41_244};
export {__esmLocal245 as local_dispatch_245};
export {__esmLocal246 as local_anonymous_3206_35_246};
export {__esmLocal247 as local_anonymous_3213_55_247};
export {__esmLocal248 as local_anonymous_3318_55_248};
export {__esmLocal249 as local_anonymous_3323_24_249};
export {__esmLocal250 as local_anonymous_3326_11_250};
export {__esmLocal251 as local_anonymous_3343_56_251};
export {__esmLocal252 as local_anonymous_3354_38_252};
export {__esmLocal253 as local_anonymous_3355_21_253};
export {__esmLocal254 as local_anonymous_3360_49_254};
export {__esmLocal255 as local_anonymous_3369_56_255};
export {__esmLocal256 as local_follow_256};
export {__esmLocal257 as local_anonymous_3404_35_257};
export {__esmLocal258 as local_anonymous_3415_36_258};
export {__esmLocal259 as local_anonymous_3445_57_259};
export {__esmLocal260 as local_anonymous_3446_37_260};
export {__esmLocal261 as local_anonymous_3502_28_261};
export {__esmLocal262 as local_anonymous_3510_21_262};
export {__esmLocal263 as local_anonymous_3524_40_263};
export {__esmLocal264 as local_anonymous_3548_41_264};
export {__esmLocal265 as local_anonymous_3567_37_265};
export {__esmLocal266 as local_anonymous_3572_59_266};
export {__esmLocal267 as local_updateFishTimer_267};
export {__esmLocal268 as local_anonymous_3601_32_268};
export {__esmLocal269 as local_tick_269};
export {__esmLocal270 as local_stop_270};
export {__esmLocal271 as local_reset_271};
export {__esmLocal272 as local_anonymous_3647_29_272};
export {__esmLocal273 as local_status_273};
export {__esmLocal274 as local_anonymous_3674_72_274};
export {__esmLocal275 as local_check_275};
export {__esmLocal276 as local_lich_276};
export {__esmLocal277 as local_anonymous_3711_52_277};
export {__esmLocal278 as local_anonymous_3713_34_278};
export {__esmLocal279 as local_lichDay_279};
export {__esmLocal280 as local_anonymous_3718_35_280};
export {__esmLocal281 as local_anonymous_3719_68_281};
export {__esmLocal282 as local_anonymous_3720_28_282};
export {__esmLocal283 as local_rewards_283};
export {__esmLocal284 as local_anonymous_3728_53_284};
export {__esmLocal285 as local_quickState_285};
export {__esmLocal286 as local_delegateThanThu_286};
export {__esmLocal287 as local_smelt25Status_287};
export {__esmLocal288 as local_anonymous_3733_76_288};
export {__esmLocal289 as local_smelt25Stop_289};
export {__esmLocal290 as local_smelt25Start_290};
export {__esmLocal291 as local_tuVuotCanRun_291};
export {__esmLocal292 as local_teamStatus_292};
export {__esmLocal293 as local_lichData_293};
export {__esmLocal294 as local_lichEvents_294};
export {__esmLocal295 as local_anonymous_3739_246_295};
export {__esmLocal296 as local_vinhDu_296};
export {__esmLocal297 as local_handler_297};
export {__esmLocal298 as local_history_298};
export {__esmLocal299 as local_diag_299};
export {__esmLocal300 as local_enable_300};
export {__esmLocal301 as local_disable_301};
export function initialize(){
/* Recovered native Daily core from verified historical V11.5 user file. No legacy timer/upgrade controller auto-start. */
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';
 const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');
 if(!__getKVPV12()||!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return;
 const prevDaily=__getKVPV2();
 if(prevDaily?.config&&prevDaily.__build===W.__KVPV_BUNDLE_BUILD)return; // same build: preserve jobs/ACK
 if(prevDaily?.config){
   // Preserve-if-busy: a running job/pending ACK keeps the old closure until
   // idle (next reload/F5 applies new code); idle daily prev-stops so the new
   // build's handlers install immediately.
   const qs=prevDaily.quickState?.();
   if(qs?.running&&qs?.job&&qs.job!=='rảnh')return;
   try{prevDaily.stop?.();}catch(_){} W.__KVPV_DAILY_PREV_CONFIG=prevDaily.config;
 }
 const timers=__getKVPV12().timers;
 const __KVPV29={
  every(fn,ms){
__esmLocal1=__captureESMMethod(this,"every","init");
return timers.setInterval(fn,Math.max(1000,Number(ms)||1000));},
  cancel(id){
__esmLocal2=__captureESMMethod(this,"cancel","init");
if(id!=null)timers.clearInterval(id);},
  tag(){
__esmLocal3=__captureESMMethod(this,"tag","init");
return true;}
 };




(__captureESMFunction((__esmLocal4=(() => {
  // SOLO ACCOUNT HARD LOCK: check BEFORE stopping/reconfiguring any other script.
  const MAIN_CHARACTER_ID = window.__KVPV_OWN_ACTOR_ID;
  const charId = (typeof _Ba === 'undefined') ? '' :
    String(_Ba?._rJ?._O$?.ins?.actorId ?? '');
  if (charId !== MAIN_CHARACTER_ID || typeof _ft === 'undefined') {
    console.error('[V8.6.22 SOLO] Dung lai: sai game-frame, chua tai nhan vat hoac khong phai acc chinh.',
      {expected:MAIN_CHARACTER_ID,actual:charId || '(unavailable)'});
    return;
  }
  if (__getKVPV6()?.installed&&__getKVPV6()?.__build===window.__KVPV_BUNDLE_BUILD) {
    console.info('[V8.6.22 SOLO] Da cai; dung KVPV_MAIN_SOLO.status()');
    return;
  }
  if (__getKVPV6()?.installed){try{__getKVPV6().stop?.();}catch(_){}} // stale build: prev-stop, re-init below
  if (__getKVPV13()?.installed&&__getKVPV13()?.__build===window.__KVPV_BUNDLE_BUILD) {
    console.error('[V8.6.22 SOLO] Phien cu dang ton tai. F5 trang game roi nap lai FULL de khong trung provider/timer.');
    return;
  }
  // Preserve active FULL workers and pending server actions on hot update.
  if (typeof _Ba === 'undefined' || typeof _ft === 'undefined') {
    console.error('❌ Chọn đúng game-frame trong F12 Console trước!');
    return;
  }

  // Khai báo số lượt còn lại cho sổ lượt nhập cảnh chung (02-scene).
  function observeEntryQuota(target,info){
    try{W.KVPV_ENTRY_LEDGER?.observe(Number(target),info);}catch(_){}
  }
  const C = {
    tickMs: 600, 
    // V8.6.28: only shorten cooldown after confirmed completion in common scene.
    postJobSuccessCooldownMs: 0,
    smeltMs: 8000, // V3.4: check every 8 seconds when idle
    expMs: 20000,
    enableExp: false, // SOLO: no 4-account expedition
    tienDuyenMs: 600,  
    enableTienDuyen: true,
    tienDuyenNoMerge: true, 
    tienDuyenBattleTimeoutMs: 20 * 60000,
    thanThuMs: 190 * 60000,  
    bossNhomMs: 5 * 60000,   
    manHoangMs: 30000,
    yeuVuongMs: 60000,
    tinhThanMs: 600, 
    tinhThanTang: 6,
    enableTinhThan: true, 
    autoTeam: true, 
    autoApproveTeam: true, 
    tinhThanCloneId: '', // optionally configured clone; empty means every connected actor acts on its own tab
    tinhThanMainId: String(window.__KVPV_OWN_ACTOR_ID || ''), // main actor is the owner of this tab/profile
    tinhThanInviteCloneMs: 30 * 1000, 
    tinhThanFirstPublicDelayMs: 0, 
    tinhThanPublicInviteMs: 30 * 1000, 
    tinhThanPublicMaxPerVisit: 3,
    tinhThanWaitTeamMs: 0, 
    
    smeltAckTimeoutMs: 18000,
    smeltHardLimitMs: 120000, // yield to other tasks every 2 minutes; resume draining
    smeltMaxBatchesPerTab: 100,
    smeltMaxTotalBatches: 100,
    smeltBackoffMs: 180000,
    smeltEnabled: {equip:false, holy:false, pet:false}, // V3.4 explicit: equip only; respect native game eligible filter
    
    
    enableCompose: false, // preserve scarce materials while unattended
    composeStone: true,              
    composeProps: true,              
    composeCheckMs: 3 * 60000,
    composeMaxBatchesPerRun: 6,
    composeMaxPerRecipe: 10,
    composeRunTimeoutMs: 80000,
    composeAckTimeoutMs: 15000,
    composeNoAckBackoffMs: 15 * 60000,
    composeFailedRecipeBackoffMs: 30 * 60000,
    composeExcludedRecipes: [],     
    composeProtectedItems: [],      
    composeKeepByItemId: {},        
    
    redFirst: true, 
    enableTuyetHoc: false,
    tuyetHocCheckMs: 30000,
    tuyetHocAckTimeoutMs: 18000,
    tuyetHocMaxRequestsPerRun: 12,
    tuyetHocMaxRunMs: 90000,
    tuyetHocBetweenRequestsMs: 3000,
    tuyetHocNoAckBackoffMs: 15 * 60000,

    fightTimeoutMs: 20 * 60000,
    enterTimeoutMs: 45000,
    deadConfirmMs: 5000,
    enableYeuVuong: true,
    
    enableHongHoang: true,
    hongHoangMs: 20000,
    hongHoangMap: 0, 
    hongHoangEnterTimeoutMs: 45000,
    hongHoangNoProgressMs: 120000,
    hongHoangRetargetMs: 4000,
    hongHoangRetryMs: 30000, // retry inside the 15-min window, not after it
    
    enableCrystal: true, // main creates room, invites clone; clone accepts main invite
    crystalCheckMs: 60000,
    crystalDifficulty: 3, // Chu Tuoc Canh (Abigail default) 
    crystalMinPlayers: 2, 
    crystalLeaderId: window.__KVPV_OWN_ACTOR_ID,
    crystalCloneIds: [], // SOLO: no clone accounts
    crystalRequireExactTeam: false,
    crystalTeamWaitMs: 180000,
    crystalStartTimeoutMs: 65000,
    crystalCooldownMs: 300000,
    crystalAutoTower: true, 
    crystalNoMerge: true,
    crystalBattleWarnMs: 30 * 60000,
    
    enableEventSchedule: true,
    enableQuizAuto: true,
    enableTienTonAuto: true,
    enableDragonBoatAuto: true,
    enableDietThoHaoAuto: true,
    enableKiemKhieuAuto: true,
    eventNoticeMinutes: 5,
    reserveHongHoangBeforeMs: 10 * 60000,
    reserveHongHoang: true,
    eventConsoleNotices: true,
    
    
    enableTienTonTrace: true,
    tienTonTraceConsole: true,
    tienTonTraceMaxCalls: 150,
    tienTonTraceStacks: false,
    
    enableVinhDu: true,
    vinhDuPrepareMinutes: 20, 
    vinhDuCheckMs: 2000,
    vinhDuRefreshMs: 20000,
    vinhDuRetryMs: 15000,
    vinhDuEnterTimeoutMs: 20000,
    vinhDuMaxEnterAttempts: 35,
    vinhDuExitGraceMs: 90000, 
    timedEntryRetryMs: 15000,
    timedEntryMaxAttempts: 40, // retry to window end (15s spacing), server-open gates remain
    
    
    enableDinhCao: true,
    dinhCaoPrepareMinutes: 5,
    dinhCaoRetryMs: 10000,
    dinhCaoEnterTimeoutMs: 12000,
    dinhCaoMaxAttempts: 40, // 20s spacing covers the 21:00-21:30 window
    dinhCaoTargetRefreshMs: 12000,
    dinhCaoExitGraceMs: 35000,
    
    dinhCaoClaimTop: true,
    dinhCaoClaimRetryMs: 18000,
    dinhCaoClaimMaxAttempts: 8,
    dinhCaoClaimWaitAfterEndMs: 150000, 
    dinhCaoRequireConfigMatch: true,  
    // TU LA LOI DAI: 20:30-20:45 (CN, T2, T3, T4, T5)
    enableTuLa: true,
    enableThienThe: true,
    tuLaPrepareMinutes: 15,   
    tuLaRetryMs: 20000, // wait before another scene-entry request
    tuLaEnterTimeoutMs: 28000, // give server time to acknowledge scene change
    tuLaMaxEntries: 6, // no repeated scene-entry loop during a 15-minute event
    tuLaRewardAckWarnMs: 90000, // no blind reward retry even after this timeout
    tuLaAutoTarget: false,      
    tuLaTargetRefreshMs: 12000,
    tuLaClaimReward: true,    
    tuLaRewardRetryMs: 30000,
    
    enableDaoTri: true,
    daoTriMap: 2141,
    daoTriCheckMs: 1000,
    daoTriFishScanMs: 60, 
    daoTriFishMarginPx: 15, 
    daoTriCatchCooldownMs: 900,
    daoTriAckTimeoutMs: 18000,
    daoTriEnterTimeoutMs: 45000,
    daoTriAutoClaimAfterEvent: true,
    enableTuVuot: true,
    
    // interrupting reserved events, Tien Duyen, Tinh Than or an owned scene.
    asyncStagePriority: true,
    asyncStagePrioritySpacingMs: 30000, 
    asyncStageNativeGraceMs: 30000,
    tuVuotMaxConsecutiveFailures: 3, 
    tuVuotMaxRejectedEntries: Infinity, 
    tuVuotExitConfirmMs: 5000, 
    tuVuotRetryPauseMs: 8000, // khoang nghi sau khi thua
    tuVuotEnterRetryMs: 30000 
  };

  let starTierCap=0,starFightSince=0;
  const due = {honghoang:0, daotri:0, vinhdu:0, tula:0, dinhcao:0, smelt:0, compose:0, tuyethoc:0, exp:0, tienduyen:0, crystal:0, thanthu:0, bossnhom:0, manhoang:0, yeuvuong:0, tinhthan:0};
  const blocks = {};                    
  const attempts = {
    tientuyen:{slot:'',count:0,nextAt:0},
    lanhdia:{slot:'',count:0,nextAt:0}
  };
  const completed = {};
  let completedDay='';
  let ghostReleases=0;
  function syncCompletedDay(){const c=vnClock(),k=c.h<5?new Date(Date.UTC(c.y,c.m-1,c.d-1)).toISOString().slice(0,10):c.dateKey;if(completedDay!==k){completedDay=k;for(const x of Object.keys(completed))delete completed[x];}}
  let timer = null, daoFishTimer = null, fishTimerInterval = 0,
      job = null, idleUntil = 0, lastMsg = '';
    let quickStateDepth=0;
  const redGate = {holdFrom:0, retryAfter:0, cachedUntil:0, active:false};
  let asyncStagePriorityAt = 0; 
  const now = __captureESMFunction((__esmLocal5=(() => Date.now())),"now");
  const num = __captureESMFunction((__esmLocal6=(x => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x)))),"num");
  const alive = __captureESMFunction((__esmLocal7=(x => x === 0 || x === false)),"alive");
  const dead = __captureESMFunction((__esmLocal8=(x => x === 1 || x === true)),"dead");
  // Thien Quan type-35 reads as common scene; without the far-ring exclusion
  // daily kept trying to switch dungeon mid-boss (live banner "Trong pho ban
  // khong the doi sang pho ban khac"). Inside a far ring is never common.
  const inFarRing = () => { try { return window.KVPV_FAR_SCOPE?.status?.()?.inside === true; } catch { return false; } };
  const common = __captureESMFunction((__esmLocal9=(() => _Ba?._$a?.SceneUtil?.isCommonScene === true && !inFarRing())),"common");
  const scene = __captureESMFunction((__esmLocal10=(() => Number(_Ba?._$a?.SceneUtil?.curScene))),"scene");
  const mapNow = __captureESMFunction((__esmLocal11=(() => Number(_Ba?._$a?._yo?.ins?.intoSce?.[0]))),"mapNow");
  // Timed event entry sent in the same tick as an exit (e.g. 2181 -> common at
  // 21:00:00) was dropped by the server: require the live map to stay the same
  // for a short settle before any timed rqEtScene goes out.
  let stableMapId=-1,stableMapAt=0;
  function mapStable(t,ms=900){
    const m=mapNow();
    if(!(m>0)){stableMapId=-1;stableMapAt=0;return false;}
    if(stableMapId!==m){stableMapId=m;stableMapAt=t;return false;}
    return t-stableMapAt>=ms;
  }
  const inMission = __captureESMFunction((__esmLocal12=(() => Boolean(_Ba?._$a?._yo?.ins?.isInMission))),"inMission");
  const inTeam = __captureESMFunction((__esmLocal13=(() => Boolean(_Ba?._cm?._q3t?.ins?.getHasTeams?.()))),"inTeam");
  const red = __captureESMFunction((__esmLocal14=(id => _Ba?._Xo?._Ko?.instance?.getRpKeyState?.(id) === true)),"red");
  const api = __captureESMFunction((__esmLocal15=(() => _Ba?._sst?._Cht?.inst)),"api");
  const boss = __captureESMFunction((__esmLocal16=(() => _Ba?._sst?._ist?.inst)),"boss");
  const bossFlag = __captureESMFunction((__esmLocal17=(id => boss()?.getBsInfoById?.(id)?.[2]?.[0])),"bossFlag");
  // ids.every(alive||dead) && ids.some(alive) in one pass, one flag read per id.
  const bossIdsReady = ids => { let anyAlive=false;
    for(const id of ids){const f=bossFlag(id);
      if(alive(f))anyAlive=true; else if(!dead(f))return false;}
    return anyAlive; };
  const exitDungeon = __captureESMFunction((__esmLocal18=(() => _Ba?._$a?._Gr?.ins?.exitDungeon?.())),"exitDungeon");
  const logSeenAt=new Map();
  const log = __captureESMFunction((__esmLocal19=(msg => { const at=Date.now();
    // Start/stop alternation defeated consecutive dedupe live (~1 line/s
    // with CONTEXT/ATTR); same message at most once a minute.
    if(msg!==lastMsg&&at-(logSeenAt.get(msg)||0)>=60000){console.log('[KVPV V7.5.16]', msg);logSeenAt.set(msg,at);
      if(logSeenAt.size>128){let drop=64;for(const k of logSeenAt.keys()){logSeenAt.delete(k);if(--drop<=0)break;}}}
    lastMsg = msg; })),"log");
  // Tick catches used to console.warn on every 600ms tick (40-60ms for the
  // fish loop): a persistent fault flooded the console and left no bounded
  // record. Route them to KVPV_V1 diagnostics (rate-limited there) and warn
  // at most once a minute per site.
  const diagWarnAt = new Map();
  function diagWarn(site, msg, e) {
    __getKVPV12()?.diagnostics?.record?.(e);
    const at = Date.now();
    if (at - (diagWarnAt.get(site) ?? -Infinity) >= 60000) { diagWarnAt.set(site, at); console.warn(msg, e); }
  }

  // vnTime runs on the 600ms daily tick (and per red-dot dispatch). Building
  // an Intl.DateTimeFormat per call was the same 7%-of-main-thread cost the
  // vnClock cache below removed; keep one formatter for the module lifetime.
  // Semantics unchanged: VN wall-clock hour/minute, calendar-day key (the
  // 05:00 logical day stays KVPV_DAILY_CLOCK.key, not this key), same event
  // windows. Lazy init so a first call before the VN_CLOCK_FMT const below
  // cannot hit its TDZ.
  // Cached per second like vnClock below: the wall clock only moves once a
  // second, and untimed() in remainingWork calls this per item. Hand back a
  // copy so a caller mutating its result cannot poison the cache.
  let vnTimeFmt = null, vnTimeAt = -1, vnTimeValue = null;
  function vnTime() {
    // Event windows (frontline 12:00-12:25 / 21:30-22:00, territory) follow the
    // server clock so a PC clock that is off cannot open/close them late.
    const svr=Number(_Sa?.svrTime),local=Date.now();
    const at = Math.floor((Number.isFinite(svr)&&svr>1e12&&Math.abs(svr-local)<=12*3600000?svr:local) / 1000);
    if (vnTimeAt !== at) {
      vnTimeFmt = vnTimeFmt || Intl.DateTimeFormat('en-GB', {
        timeZone:'Asia/Ho_Chi_Minh', year:'numeric', month:'2-digit', day:'2-digit',
        hour:'2-digit', minute:'2-digit', hourCycle:'h23'
      });
      let hour, minute, year, month, day;
      for (const part of vnTimeFmt.formatToParts(new Date(at * 1000))) {
        if (part.type === 'hour') hour = part.value;
        else if (part.type === 'minute') minute = part.value;
        else if (part.type === 'year') year = part.value;
        else if (part.type === 'month') month = part.value;
        else if (part.type === 'day') day = part.value;
      }
      const m = Number(hour) * 60 + Number(minute);
      vnTimeValue = {
        hour, minute, key:`${year}-${month}-${day}`,
        // Client scene_limittime: Chiến Tuyến 12:00-12:30, deliberately cut at
        // :25 so the Lãnh Địa team can be built in the 12:25-12:30 gap (#47).
        // Evening block 21:30-22:00 has no follow-up, keep the full window.
        frontline: m >= 720 && m < 745 ? '12:00' : m >= 1290 && m < 1320 ? '21:30' : null,
        territory: m >= 750 && m < 765,
        ldTeam: m >= 745 && m < 750
      };
      vnTimeAt = at;
    }
    return {...vnTimeValue};
  }
__esmLocal20=vnTime;


  // =============================================================
  
  
  // _ft._h$.ins.getCfgByLv(m.curLv)[0] la map ai, [2] la so quai can diet.
  
  
  
  // =============================================================
  /* ---- Tự Vượt ải (tv* / tuVuot*) ---- */
  const tuVuot = {
    failures:0, rejected:0, stopped:false, reason:'',
    run:null, lastLevel:null, nextTryAt:0, totalWins:0,
    stoppedAt:0, noticed:false,lastObservedAt:0
  };
  function tvData() {
    const m=_Ba?._Co?._Mo?.ins;
    let cfg=null;
    try {cfg=_ft?._h$?.ins?.getCfgByLv?.(m?.curLv);}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
    const level=Number(m?.curLv);
    const targetMap=Number(cfg?.[0]);
    const needed=Number(cfg?.[2]);
    return {m,cfg,level,targetMap,needed,
      valid:!!m&&!!cfg&&Number.isFinite(level)&&
        Number.isFinite(targetMap)&&targetMap>0};
  }
__esmLocal22=tvData;

  // Abigail 2026-12-30: 19:00-22:00 VN is the evening big-event block
  // (Đảo Nguyên, Tiên Tôn, Vinh Dự, Diệt Thổ Hào, Tu La, Hồng Hoang,
  // Thiên Thể/Đỉnh Cao, Chiến Tuyến). Tự Vượt yields the whole block,
  // gaps included, so the actor stays free to focus on events and resumes
  // by itself at 22:00. Follows the same VN/server wall clock as events.
  const TUVUOT_EVENT_YIELD_START=19*60,TUVUOT_EVENT_YIELD_END=22*60;
  function tuVuotEveningYield(){
    const c=vnClock(),m=c.h*60+c.min;
    return m>=TUVUOT_EVENT_YIELD_START&&m<TUVUOT_EVENT_YIELD_END;
  }

  // Abigail 2026-12-31 ("đưa module event lên đầu, tự vượt phải khi rảnh"):
  // Tự Vượt is strictly the idle fallback, at every hour. The 19-22h block
  // stays a hard yield, and outside it any event reservation in
  // KVPV_EVENT_PRIORITY.hold() or any active Daily job preempts Tự Vượt.
  // Returns '' when idle, else a short machine reason. Kept separate from
  // eveningEventYield() so 62's evening-exit state machine stays time-only.
  function tuVuotIdleBlock(){
    if(tuVuotEveningYield())return 'event_evening_yield';
    let h=null;try{h=__getKVPV3()?.hold?.();}catch(_){}
    if(h)return 'event_hold_'+String(h.key||'active');
    if(job)return 'daily_job_'+String(job.type||'active');
    return '';
  }

  function tvDisable() {
    const m=_Ba?._Co?._Mo?.ins;
    if(m?.auto) W.KVPV_STAGE_AUTO?.request?.(m,'03-daily-tuvuot',false,{priority:50,ttlMs:30000});
    window.KVPV?.core?.scene?.release?.('stage');
  }
__esmLocal23=tvDisable;

  function tvLock(reason) {
    tuVuot.stopped=true;
    tuVuot.reason=reason;
    tuVuot.stoppedAt=now();
    tuVuot.run=null;
    tvDisable();
    console.warn('[TỰ VƯỢT] 🛑 '+reason+
      '. Khóa Tự Vượt, vẫn train và chạy các sự kiện khác. '+
      'Muốn mở lại: KVPV_DAILY.tuVuotReset()');
  }
__esmLocal24=tvLock;

  function tvWin(level) {
    const stageBeforeWin=tuVuot.run?.level ?? tuVuot.lastLevel;
    try{__getKVPV5()?.onStageResult?.({outcome:'win',level:stageBeforeWin,to:level});}catch(e){console.warn('[GEAR36] win-hook',e);}
    tuVuot.totalWins++;
    tuVuot.failures=0;
    tuVuot.rejected=0;
    tuVuot.run=null;
    tuVuot.nextTryAt=0;
    console.log('[TỰ VƯỢT] ✅ Qua ải, lên '+level+'. Đặt lại chuỗi thua = 0');
  }
__esmLocal25=tvWin;

  function tvFail(reason, reject=false) {
    const stageBeforeFail=tuVuot.run?.level ?? tuVuot.lastLevel;
    try{__getKVPV5()?.onStageResult?.({outcome:reject?'reject':'lose',level:stageBeforeFail,reject,reason});}catch(e){console.warn('[GEAR36] fail-hook',e);}
    const x=reject?'rejected':'failures';
    tuVuot[x]++;
    tuVuot.run=null;
    tuVuot.nextTryAt=now()+Math.max(5000,Number(C.tuVuotRetryPauseMs)||8000);
    tvDisable();
    const configured=Number(reject ? C.tuVuotMaxRejectedEntries : C.tuVuotMaxConsecutiveFailures);
    const unlimited=!Number.isFinite(configured);
    const max=unlimited ? Infinity : Math.max(1,Math.floor(configured||10));
    console.warn('[TỰ VƯỢT] '+(reject?'⚠️ Không vào được ải':'❌ Không qua ải')+
      ' ('+tuVuot[x]+'/'+(unlimited?'∞':max)+'): '+reason);
    if(!unlimited && tuVuot[x]>=max) {
      tvLock(reject?'Thử vào ải không thành công '+max+' lần':
        'stage_too_hard_no_exp: Thất bại liên tiếp '+max+' lần');
    }
  }
__esmLocal26=tvFail;

  function tuVuotObserve() {
    const t=now();
    if(t-tuVuot.lastObservedAt<500)return;
    tuVuot.lastObservedAt=t;
    const d=tvData(),r=tuVuot.run;
    if(!d.m) return;
    if(Number.isFinite(d.level))tuVuot.lastLevel=d.level;
    // Event-first / idle-only: Tự Vượt yields (native stage-auto off) on
    // every map, far rings included, during 19-22h, any event hold or any
    // active Daily job. 11-auto-tianquan reads the same
    // KVPV_DAILY.tuVuotIdleBlock() gate, so both writers stand down and it
    // is not bypassed inside Thiên Quan/Linh Lung/Phù Văn. Leaving a stage
    // for an event is not a defeat: drop the run record.
    const busy=tuVuotIdleBlock();
    if(busy) {
      if(tuVuot.run)tuVuot.run=null;
      tvDisable();
      tuVuot.reason=busy;
      return;
    }
    // Never renew a stage lease that Daily no longer owns. tvDisable() below
    // clears m.auto and releases the lease, but this renewal sat BEFORE the job
    // guard: an assigned job (live: 'ranh', blockedReason 'Cho tich du 3 quai')
    // re-armed a stage lease every 500 ms while native auto was still on. The
    // lease then made scene.conflict('combat') return 'native Tu Vuot', combat owner
    // stayed OFF, and the caster returned at trutien_combat owner_wait with zero casts
    // and zero movement until tvDisable happened to win the next race.
    if(d.m.auto===true&&C.enableTuVuot&&!tuVuot.stopped&&!job)
      window.KVPV?.core?.scene?.renew?.('stage');
    if(!C.enableTuVuot||tuVuot.stopped || __getKVPV5()?.blocking?.()) {tvDisable();return;}
    // Bounded watchdog: when an auto entry from a 2990-2999 stage-cycle map
    // was refused ('mapId:2011 is repeat'), far-scope flickers inside right
    // after challenge() and the 30s unconfirmed-entry check below was skipped
    // by inFarRing(), so failures/nextTryAt never engaged (live 23:00-23:02).
    const live=scene();
    if(r&&!r.entered&&live>=2990&&live<=2999&&!job&&t-r.requestedAt>=
      Math.max(8000,Number(C.tuVuotEnterRetryMs)||30000)){
      tvFail('Game tu tat Tu Vuot truoc khi vao map '+r.map,true);return;
    }
    // Inside a far ring, 11 owns the native auto flag; a leftover daily job or
    // the cfg-map mismatch (instance id != cfg[0]) must not clear it mid-wave.
    if(inFarRing())return;

    
    // CRITICAL: any assigned job owns navigation, including non-common PvP scenes.
    // Exception (Abigail, 2026-12-20): đủ 3 stack thì bấm Tự Vượt vào
    // Thiên Quan — a full stack preempts the daily job instead of being
    // cleared by it; the job resumes after the stage.
    if(job&&!tuVuotWaveReady(d.m.curWare,d.needed)) {
      if(r && !r.entered)tuVuot.run=null;
      tvDisable();
      return;
    }
    // V8.6.28: a foreign event scene exclusively owns movement even in the
    // small interval BEFORE its scheduler has assigned `job`.
    if(!common() && mapNow()!==d.targetMap) {
      if(tuVuot.run)tuVuot.run=null; // do not count server relocation as stage defeat
      tvDisable();
      return;
    }
    if(!d.valid) {if(!common())tvDisable();return;}

    
    if(r && d.level>r.level) {tvWin(d.level);return;}

    
    const inStage=!common()&&mapNow()===d.targetMap;
    if(inStage && !tuVuot.run) {
      tuVuot.run={level:d.level,map:d.targetMap,requestedAt:t,
        entered:true,enteredAt:t,leftAt:0,auto:d.m.auto};
      return;
    }
    if(!tuVuot.run)return;
    const a=tuVuot.run;
    if(!a.entered) {
      if(!common()&&mapNow()===a.map) {
        a.entered=true;a.enteredAt=t;a.leftAt=0;
        return;
      }
      
      
      if(common()&&!job&&!d.m.auto&&t-a.requestedAt>=
        Math.max(8000,Number(C.tuVuotEnterRetryMs)||30000)) {
        tvFail('Game tu tat Tu Vuot truoc khi vao map '+a.map,true);
      }
      return;
    }
    if(!common()&&mapNow()===a.map) {a.leftAt=0;return;}

    
    if(!a.leftAt) {a.leftAt=t;return;}
    if(t-a.leftAt<Math.max(2500,Number(C.tuVuotExitConfirmMs)||5000))return;
    if(d.level>a.level) {tvWin(d.level);return;}
    if(d.level===a.level) {
      tvFail('Rời ải '+a.level+' mà server chưa tăng cấp ải');
    } else {
      
      tuVuot.run=null;
    }
  }
__esmLocal27=tuVuotObserve;

  function tuVuotIdle() {
    // Event-first / idle-only: never start Tự Vượt while an event hold or
    // Daily job owns the actor (19-22h included); it resumes when idle.
    const busy=tuVuotIdleBlock();
    if(busy){tuVuot.reason=busy;return false;}
    // Quest-first (Abigail, 2026-12-17): chưa xong hết nhiệm vụ thì không
    // chạy Thiên Quan — bản sao tuVuotIdle ở 03 cũng phải qua cổng, và
    // kết quả request stage-auto=false (02 từ chối) không được coi là đã vào.
    const questGate=window.KVPV_CONTEXT_BRAIN?.farRingGate?.();
    if(!questGate||questGate.allow!==true||questGate.decision!=='clear'){
      tuVuot.reason=questGate?.reason||'quest_first_gate_unavailable';return false;}
    if(__getKVPV3()?.hold?.())return false;
    if (window.KVPV?.core?.scene?.can?.('stage')===false) return false;
    if(__getKVPV5()?.blocking?.())return false; // wait for safe equipment ACK
    if(!C.enableTuVuot||tuVuot.stopped)return false;
    if(now()<tuVuot.nextTryAt)return false;
    const d=tvData();
    if(!d.valid||!common()||inTeam()||inMission())return false;
    // 2990-2999 are Thiên Quan stage-cycle maps the client calls [common];
    // challenge(2011) from there answers 'mapId:2011 is repeat' and leaves
    // intoSce/_hut stuck at 2011. Stage-cycle maps are never a press origin
    // (same invariant as 11-auto-tianquan.trueCommon), so refuse auto entry
    // here instead of looping 2011 -> death -> reset -> 2011 forever.
    const live=scene();
    if(live>=2990&&live<=2999){tuVuot.reason='stage_cycle_map_no_auto_entry';return false;}
    if(d.m.auto)return false;
    // Chỉ cần 3 quái/wave đã tích thì bật auto; không chờ đủ d.needed.
    // Đủ 3 stack cũng vượt job daily đang chạy (Abigail, 2026-12-20).
    if(!tuVuotWaveReady(d.m.curWare,d.needed))return false;
    // Same settle as the in-stage path: native auto challenges on the same
    // tick it is written, so give every boss/mob on every map time to spawn.
    if(!tuVuotSettleElapsed(d.level,d.m.curWare))return false;
    tuVuot.run={level:d.level,map:d.targetMap,requestedAt:now(),
      entered:false,enteredAt:0,leftAt:0};
    if(window.KVPV?.core?.scene?.acquire?.('stage','tu-vuot')===false){tuVuot.run=null;return false;}
    let stageGranted=false;
    try {stageGranted=W.KVPV_STAGE_AUTO?.request?.(d.m,'03-daily-tuvuot',true,{priority:50,ttlMs:30000})===true;}
    catch(e){window.KVPV?.core?.scene?.release?.('stage');throw e;}
    if(!stageGranted){window.KVPV?.core?.scene?.release?.('stage');tuVuot.run=null;
      tuVuot.reason='quest_first_unfinished_quest';return false;}
    tuVuotSettleClear();
    log('✅ Tự Vượt bật (thua '+tuVuot.failures+' / tối đa 3 lần liên tiếp)');
    return true;
  }
__esmLocal28=tuVuotIdle;

  function tuVuotStop() {
    
    C.enableTuVuot=false;
    tuVuot.stopped=true;
    tuVuot.reason='Dung thu cong';
    tuVuot.stoppedAt=now();
    tuVuot.run=null;
    asyncStagePriorityAt=0;
    tvDisable();
    console.log('[TỰ VƯỢT] Da dung thu cong; Auto Daily van chay.');
    return tuVuotStatus();
  }
__esmLocal29=tuVuotStop;

  function tuVuotStart(force=false) {
    // Canonical choke point: an automatic tuVuotStart() from engine/restart/
    // resume paths must not clear a real 3-consecutive-failure lock (tvLock).
    // Otherwise each restart re-entered Thiên Quan map 2011 and died, and
    // Thiên Quan entry backoff never survived. Only explicit tuVuotReset()
    // unlocks it.
    if(!force&&tuVuot.stopped===true&&/too_hard|Thất bại liên tiếp|Thử vào ải/.test(String(tuVuot.reason??'')))
      return tuVuotStatus(false);
    C.tuVuotMaxConsecutiveFailures=3;
    C.tuVuotMaxRejectedEntries=Infinity;
    C.enableTuVuot=true;
    tuVuot.stopped=false;
    tuVuot.reason='';
    tuVuot.stoppedAt=0;
    tuVuot.run=null;
    tuVuot.nextTryAt=0;
    asyncStagePriorityAt=0;
    console.log(tuVuotEveningYield()?
      '[TỰ VƯỢT] Da bat; dang nhuong event toi 19-22h, se chay sau 22h.':
      '[TỰ VƯỢT] Da bat (toi da 3 thua lien tiep); se tiep tuc khi ranh.');
    return tuVuotStatus();
  }
__esmLocal30=tuVuotStart;

  function tuVuotReset() {
    
    tvDisable();
    tuVuot.failures=0;
    tuVuot.rejected=0;
    tuVuot.noticed=false;
    return tuVuotStart(true);
  }
__esmLocal31=tuVuotReset;

  function tuVuotStatus(print=true) {
    const d=tvData();
    const wave=Number(d.m?.curWare);
    const waveReady=tuVuotWaveReady(d.m?.curWare,d.needed);
    const idleBlock=tuVuotIdleBlock();
    const ret={level:d.level,map:d.targetMap,gameAuto:!!d.m?.auto,
      wave:Number.isFinite(wave)?wave:null,needed:d.needed,
      waveGate:Math.min(TU_VUOT_WAVE_GATE,Math.max(0,d.needed)),waveReady,
      failures:tuVuot.failures,failStreak:tuVuot.failures,maxFailures:C.tuVuotMaxConsecutiveFailures,
      expPerMin:'unknown',expPerMinReason:'exp_field_unverified_no_guess',
      rejected:tuVuot.rejected,maxRejected:C.tuVuotMaxRejectedEntries,
      locked:tuVuot.stopped,reason:tuVuot.reason,
      eveningEventYield:tuVuotEveningYield(),
      idleBlock,
      inStage:!!tuVuot.run?.entered,
      totalWins:tuVuot.totalWins,enabled:C.enableTuVuot,
      nextRetrySeconds:Math.ceil(Math.max(0,tuVuot.nextTryAt-now())/1000),
      unlimitedFailures:!Number.isFinite(Number(C.tuVuotMaxConsecutiveFailures)),
      unlimitedRejected:!Number.isFinite(Number(C.tuVuotMaxRejectedEntries)),
      dailyRunning:!!timer,
      progressOwner:__getKVPV7()?.ownsProgression?.()?'red-dot':timer?'daily':'stopped',
      currentJob:job?.type||'ranh',
      blockedReason:!C.enableTuVuot?'Da tat thu cong':
        tuVuot.stopped?(tuVuot.reason||'Da khoa'):
        !timer&&!__getKVPV7()?.ownsProgression?.()?'Auto Daily dang dung':
        idleBlock.startsWith('event_')?('Dang nhuong su kien ('+idleBlock+')'):
        job?('Dang lam '+job.type):
        inMission()?'Dang lam nhiem vu':inTeam()?'Dang trong doi':
        !common()?'Dang o canh khac':
        !waveReady?'Cho tich du '+Math.min(TU_VUOT_WAVE_GATE,Math.max(0,d.needed))+' quai':
        now()<tuVuot.nextTryAt?'Cho retry':
        __getKVPV5()?.blocking?.()?'Dang cho ACK trang bi':'San sang khi scheduler ranh'};
    if(print!==false)console.table([ret]);return ret;
  }
__esmLocal32=tuVuotStatus;


  // =============================================================
  
  
  //   _Ba._Zpt._Jpt.inst.enterTime, _Ba._a1._h1.inst.hasFightTeam(),
  //   _Ba._sst._Cht.inst.rqEtScene(2162), scene type 42.
  
  
  // =============================================================
  /* ---- Vinh Dự giờ vàng (vinh*) ---- */
  let vinhDate='', vinhEnterAttempts=0, vinhLastRefresh=0, vinhLastTry=0;
  let vinhLastNotice='', vinhConfirmed=0, vinhReason='waiting_window';
  const vinhMinute=__captureESMFunction((__esmLocal33=(()=>{const c=vnClock();return c.h*60+c.min+c.sec/60;})),"vinhMinute");
  const vinhWindow=__captureESMFunction((__esmLocal34=(()=>{const m=vinhMinute();return m>=1185 && m<1200;})),"vinhWindow");
  const vinhPrep=__captureESMFunction((__esmLocal35=(()=>{
    if(!C.enableVinhDu)return false;
    const m=vinhMinute(), lead=Math.max(0,Math.min(40,Number(C.vinhDuPrepareMinutes)||0));
    return m>=1185-lead && m<1200;
  })),"vinhPrep");
  function vinhData(){
    const model=_Ba?._Zpt?._Jpt?.inst;
    const rpc=_Ba?._Zpt?._nZt?.ins;
    const ft=_Ba?._a1?._h1?.inst;
    const server=boss()?.getCpSceneStateByType?.(42);
    const serverNow=Number(typeof _Sa!=='undefined'?_Sa.svrTime:NaN);
    const enterTime=Number(model?.enterTime);
    return {
      model,rpc,ft,server,serverNow,enterTime,
      hasTeam:typeof ft?.hasFightTeam==='function' && ft.hasFightTeam()===true,
      open:Number(server?.[2])===2,
      inside:scene()===42,
      map:mapNow(),
      ready:Number.isFinite(serverNow)&&Number.isFinite(enterTime)&&
        (enterTime<=0||serverNow>=enterTime)
    };
  }
__esmLocal36=vinhData;

  function vinhSyncDay(){
    const key=vnClock().dateKey;
    if(key!==vinhDate){
      vinhDate=key;vinhEnterAttempts=0;vinhLastRefresh=0;
      vinhLastTry=0;vinhLastNotice='';vinhConfirmed=0;
    }
  }
__esmLocal37=vinhSyncDay;

  function vinhNotice(sig,msg){
    if(vinhLastNotice!==vinhDate+'/'+sig){
      vinhLastNotice=vinhDate+'/'+sig;
      console.warn('[KVPV VINH DỰ]',msg);
    }
  }
__esmLocal38=vinhNotice;

  function vinhRefresh(t){
    const d=vinhData();
    if(typeof d.rpc?.GetFightTeamCopyEnterTime==='function' &&
       t-vinhLastRefresh>Math.max(5000,C.vinhDuRefreshMs)){
      vinhLastRefresh=t;
      d.rpc.GetFightTeamCopyEnterTime();
    }
  }
__esmLocal39=vinhRefresh;

  function startVinhDu(adopt=false){
    if(!C.enableVinhDu){vinhReason='disabled';return false;}
    if(blocked('vinhdu')){vinhReason='blocked_backoff';return false;}
    vinhSyncDay();
    const d=vinhData(),t=now();
    if(d.inside){
      vinhReason='inside_fighting';
      begin('vinhdu','fighting',{insideAt:t,adopted:true});
      vinhConfirmed++;
      log('🏅 Đã tiếp quản Chiến Trường Vinh Dự (scene 42)');
      return true;
    }
    if(adopt){vinhReason='waiting_adopt';return false;}
    if(!vinhWindow()){vinhReason='outside_1945_2000';return false;}
    if(!common()&&!inFarRing()){vinhReason='waiting_common_map';return false;}
    if(inTeam()){vinhReason='waiting_leave_team';return false;}
    if(inMission()&&!inFarRing()){vinhReason='waiting_mission_end';return false;}
    if(!d.hasTeam){
      vinhReason='need_fight_team';
      vinhNotice('no-team','Chưa gia nhập Chiến Đội. Game bắt buộc có Chiến Đội trước khi vào Vinh Dự.');
      return false;
    }
    if(!d.open){
      vinhReason='waiting_server_open';
      vinhNotice('not-open','Server chưa xác nhận mở Chiến Trường Vinh Dự (scene 42).');
      return false;
    }
    vinhRefresh(t);
    if(!d.ready){
      vinhReason='waiting_enter_cooldown';
      vinhNotice('cooldown','Server đang đặt thời gian chờ vào lại Chiến Trường Vinh Dự.');
      return false;
    }
    if(vinhEnterAttempts>=C.vinhDuMaxEnterAttempts){
      vinhReason='entry_retry_limit';
      vinhNotice('limit','Đã đạt giới hạn thử vào trận hôm nay.');
      return false;
    }
    if(t-vinhLastTry<C.vinhDuRetryMs){vinhReason='entry_backoff';return false;}
    const rq=api()?.rqEtScene;
    if(typeof rq!=='function'){
      vinhReason='native_entry_unavailable';
      vinhNotice('no-rpc','Chưa có hàm vào trận gốc của game.');
      return false;
    }
    vinhLastTry=t;vinhEnterAttempts++;vinhReason='entry_requested';
    begin('vinhdu','entering',{attempt:vinhEnterAttempts,lastTry:t});
    rq.call(api(),2162);
    log(`🏅 Vinh Dự 19:45: yêu cầu vào map 2162, lần ${vinhEnterAttempts}`);
    return true;
  }
__esmLocal40=startVinhDu;

  function followVinhDu(j,t){
    const d=vinhData();
    if(j.step==='entering'){
      if(d.inside){
        j.step='fighting';j.at=t;j.target.insideAt=t;
        vinhConfirmed++;
        log('✅ Server xác nhận: đã vào Chiến Trường Vinh Dự (scene 42)');
        return;
      }
      if(!vinhWindow() && t-j.at>2500)
        return finish(false,'Vinh Dự hết khung giờ trước khi xác nhận vào',60000);
      if(t-j.at>=C.vinhDuEnterTimeoutMs){
        due.vinhdu=t+C.vinhDuRetryMs;
        return finish(false,'Chưa chuyển sang scene 42, sẽ thử lại nếu server còn mở',3000);
      }
      return;
    }
    if(j.step==='fighting'){
      if(d.inside){
        
        // Exit at 20:00 sharp: Tiên Duyên Tác Chiến (Mon) and the next
        // timed events need a common scene; waiting for the server-open
        // flag plus a grace period used to strand the actor inside.
        if(vinhMinute()>=1200){
          j.step='exiting';j.at=t;vinhReason='exiting_2000';
          exitDungeon();
          log('🏅 Vinh Dự hết giờ 20:00; yêu cầu Thoát');
        }
        return;
      }
      if(common()){
        due.vinhdu=t+C.vinhDuRetryMs;
        return finish(true,'Đã ra Chiến Trường Vinh Dự; Auto tiếp tục theo lịch');
      }
      // V9: a foreign scene after the battle is not proof of success.
      // Release the scheduler after a bounded grace period without navigating.
      if(!d.inside){
        j.target.foreignAt=j.target.foreignAt||t;
        if(t-j.target.foreignAt>30000)
          return finish(false,'Vinh Dự: server chuyển qua cảnh lạ, không tự thoát',60000);
      }
      return;
    }
    if(j.step==='exiting'){
      if(common())return finish(true,'Vinh Dự đã Thoát, chuyển việc tiếp theo');
      if(t-j.at>30000 && !j.target.fallback){
        j.target.fallback=true;api()?.rqEtScene?.(0);
      }
      if(t-j.at>60000)return finish(false,'Chưa xác nhận Thoát Vinh Dự',60000);
    }
  }
__esmLocal41=followVinhDu;


  // =============================================================
  // TRANH BA DINH CAO (21:00-21:30): Peak Arena activity id 120.
  // Source client: _Ba._CP._K1i._E1i() -> rqEtScene(2161).
  // Actual map 2161 = scene 14; model topPkData[2] cooldown server.
  // Before entering, require scene state(type 14)==2, plus activity
  // configuration agrees with map/type and game opens its function.
  // Not Peak Duel tournament (panels 421/425, type32).
  // =============================================================
  /* ---- Tranh Bá Đỉnh Cao (dc*) ---- */
  let dcDate='',dcTries=0,dcEntries=0,dcLastTry=0,dcLastAttack=0,dcLastNotice='',dcReason='waiting_window';
  
  
  const dcTop={claimed:false,tries:0,npcId:0,lastSelect:0,lastRequest:0,
    pending:false,ackTime:0,reason:'',endAt:0};
  const dcClaimListener={};
  let dcClaimListening=false;
  const dcFloor=__captureESMFunction((__esmLocal42=(()=>Number(_Ba?._$a?._yo?.ins?.intoSce?.[3]))),"dcFloor");
  const dcOnTop=__captureESMFunction((__esmLocal43=(()=>scene()===14&&dcFloor()===9)),"dcOnTop");
  function dcOnGatherSuccess(){
    if(!dcOnTop()||!dcTop.pending||now()-dcTop.lastRequest>60000)return;
    dcTop.claimed=true;dcTop.pending=false;dcTop.ackTime=now();
    dcTop.reason='Server da xac nhan gather thanh cong (notify 5038)';
    // Notification is generic; only this UI's pending+on-top gate narrows its context.
    try{window.KVPV?.eventAudit?.recordProof?.({key:'dinhcao',kind:'reward-context-confirmed',source:'native 5038 while floor 9 and claim pending'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
    log('🎁 ĐỈNH CAO TẦNG 9: ĐÃ NHẬN RƯƠNG (ACK 5038)');
  }
__esmLocal44=dcOnGatherSuccess;

  function dcWatchClaim(){
    if(dcClaimListening||typeof _Sa==='undefined'||typeof _Sa.notify?.on!=='function')return;
    _Sa.notify.on(5038,dcClaimListener,dcOnGatherSuccess);dcClaimListening=true;
  }
__esmLocal45=dcWatchClaim;

  function dcUnwatchClaim(){
    if(!dcClaimListening)return;
    try{_Sa.notify.off(5038,dcClaimListener,dcOnGatherSuccess);}catch(_){}
    dcClaimListening=false;
  }
__esmLocal46=dcUnwatchClaim;

  function dcTopNpcId(){
    
    
    let steps=null;
    try{steps=_ft?._wHt?.ins?.getCfgByLevel?.(9)?.[8];}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
    const rank=Number(_Ba?._CP?._n2t?.ins?.scenePromote?.[2]);
    if(!Array.isArray(steps)||!Number.isFinite(rank))return 0;
    for(let i=steps.length-1;i>=0;i--){
      const pair=steps[i];
      if(Array.isArray(pair)&&rank>=Number(pair[0])){
        const id=Number(pair[1]);
        return Number.isSafeInteger(id)&&id>0?id:0;
      }
    }
    return 0;
  }
__esmLocal47=dcTopNpcId;

  function dcClaimTopReward(t){
    if(!C.dinhCaoClaimTop||!dcOnTop()||dcTop.claimed)return;
    dcWatchClaim();
    const id=dcTopNpcId();
    if(!id){dcTop.reason='Chua co hang scenePromote[2] hoac ID ruong tu cfg level9[8]';return;}
    if(dcTop.npcId!==id){dcTop.npcId=id;dcTop.pending=false;dcTop.lastSelect=0;}
    
    
    
    const world=typeof _C!=='undefined'? _C?._Ba?.instance:null;
    if(typeof world?.getRole==='function'&&!world.getRole(id)){
      dcTop.reason='Dang cho NPC ruong #'+id+' xuat hien';return;
    }
    if(t-dcTop.lastSelect>=7000){
      dcTop.lastSelect=t;
      _Ba?._rJ?._O$?.ins?.selectTar?.(3,id); 
    }
    
    if(t-dcTop.lastSelect<3000)return;
    if(_Ba?._K_t?._Z7t?.ins?.gathering===true){
      dcTop.reason='Dang thu thap, cho server xac nhan';return;
    }
    if(dcTop.tries>=Math.max(1,Number(C.dinhCaoClaimMaxAttempts)||8)){
      dcTop.reason='Da dat gioi han '+dcTop.tries+' lan gui thu thap';return;
    }
    if(t-dcTop.lastRequest<Math.max(10000,Number(C.dinhCaoClaimRetryMs)||18000))return;
    const rpc=_Ba?._K_t?._q_t?.ins;
    if(typeof rpc?.gather!=='function'){
      dcTop.reason='Thieu ham gather native';return;
    }
    dcTop.lastRequest=t;dcTop.tries++;dcTop.pending=true;
    dcTop.reason='Da gui gather, dang cho ACK 5038';
    rpc.gather(id,0); // native: TAQx [tNpcId, mode=0]
    log('🎁 Đỉnh Cao tầng 9: thu thập Rương #'+id+'; lần '+dcTop.tries+'/8');
  }
__esmLocal48=dcClaimTopReward;


  const dcMinute=__captureESMFunction((__esmLocal49=(()=>{const c=vnClock();return c.h*60+c.min+c.sec/60;})),"dcMinute");
  const dcWindow=__captureESMFunction((__esmLocal50=(()=>{const m=dcMinute();return m>=1260&&m<1290;})),"dcWindow");
  // Mature-server days Tue/Thu/Sat (scene_limittime 2161); a young server that
  // really opens daily still prepares via dcData().open. Without this gate the
  // prepare-hold idled the bot 20:55-21:30 on Thien The nights (Sun/Mon/Wed/Fri).
  function dcDay(){const custom=window.KVPV_DESKTOP_CONTROL?.eventDays?.('tranh_ba_dinh_cao');const days=Array.isArray(custom)?custom:[2,4,6];return days.includes(vnClock().day);}
  const dcPrepare=__captureESMFunction((__esmLocal51=(()=>{const m=dcMinute();return C.enableDinhCao&&
    m>=1260-Math.max(0,Math.min(15,Number(C.dinhCaoPrepareMinutes)||0))&&m<1290&&
    (dcDay()||dcData().open);})),"dcPrepare");
  const dcInside=__captureESMFunction((__esmLocal52=(()=>scene()===14)),"dcInside");
  function dcData(){
    let cfg=null;
    try{cfg=_ft?._gZ?.inst?.getCfgById?.(120)||null;}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
    const m=_Ba?._CP?._n2t?.ins;
    const state=boss()?.getCpSceneStateByType?.(14);
    const gate=_Ba?._Do?._Ho?.inst;
    const targetFromCfg=Number(cfg?.[9]);
    const sceneFromCfg=Number(cfg?.[7]);
    // Avoid assuming which navigation style the activity server uses.
    const configMatch=!!cfg && (sceneFromCfg===14||targetFromCfg===2161);
    const eventTimeMatch=!!cfg && String(cfg[2]??'').includes('21:00') &&
      String(cfg[2]??'').includes('21:30');
    const unlockId=Number(cfg?.[11]);
    const unlocked=Number.isInteger(unlockId)&&unlockId>0&&
      typeof gate?.getFcIsOpen==='function'?gate.getFcIsOpen(unlockId)===true:false;
    const time=Number(typeof _Sa==='undefined'?NaN:_Sa.svrTime);
    const cooldown=Number(m?.topPkData?.[2]);
    const ready=Number.isFinite(time)&&Number.isFinite(cooldown)&&cooldown<=time;
    return {cfg,m,state,configMatch,eventTimeMatch,unlocked,inside:dcInside(),
      open:Number(state?.[2])===2,ready,cooldown,time,map:mapNow(),
      attemptsRemaining:Number(m?.topPkData?.[0])};
  }
__esmLocal53=dcData;

  function dcSyncDay(){const d=vnClock().dateKey;
    if(d!==dcDate){dcDate=d;dcTries=0;dcEntries=0;dcLastTry=0;
      dcLastAttack=0;dcLastNotice='';
      Object.assign(dcTop,{claimed:false,tries:0,npcId:0,lastSelect:0,
        lastRequest:0,pending:false,ackTime:0,reason:'',endAt:0});}

  }
__esmLocal54=dcSyncDay;

  function dcWarn(k,msg){if(dcLastNotice===k)return;dcLastNotice=k;
    console.warn('[ĐỈNH CAO]',msg);}
__esmLocal55=dcWarn;

  function startDinhCao(adopt=false){
    if(!C.enableDinhCao){dcReason='disabled';return false;}
    if(blocked('dinhcao')){dcReason='blocked_backoff';return false;}
    dcSyncDay();const d=dcData(),t=now();
    if(d.inside){dcReason='inside_fighting';begin('dinhcao','fighting',{map:2161,lastAttack:0,exitTry:0});
      dcEntries++;log('🏔️ Tiếp quản Tranh Bá Đỉnh Cao scene 14');return true;}
    if(adopt){dcReason='waiting_adopt';return false;}
    if(!dcWindow()){dcReason='outside_2100_2130';return false;}
    if(!common()&&!inFarRing()){dcReason='waiting_common_map';return false;}
    if(inTeam()){dcReason='waiting_leave_team';return false;}
    if(inMission()&&!inFarRing()){dcReason='waiting_mission_end';return false;}
    if(C.dinhCaoRequireConfigMatch&&(!d.configMatch||!d.eventTimeMatch)){
      dcReason='waiting_config_match';
      dcWarn('config','Config ID120 chưa khớp scene14/map2161 và lịch 21:00-21:30; KHÔNG vào nhầm. Xem KVPV_DAILY.dinhCaoStatus()');
      return false;
    }
    if(!d.unlocked){dcReason='waiting_feature_unlock';dcWarn('unlock','Game chưa xác nhận mở chức năng Peak Arena ID120');return false;}
    if(!d.open){dcReason='waiting_server_open';dcWarn('open','Server chưa xác nhận mở scene 14');return false;}
    if(!d.ready){dcReason='waiting_enter_cooldown';dcWarn('cooldown','Server đang chờ hết thời gian được vào lại');return false;}
    if(dcTries>=Math.max(1,Number(C.dinhCaoMaxAttempts)||40)){
      dcReason='entry_retry_limit';
      dcWarn('limit','Đã chạm giới hạn thử vào Đỉnh Cao hôm nay');return false;}
    if(t-dcLastTry<Math.max(10000,Number(C.dinhCaoRetryMs)||20000)){dcReason='entry_backoff';return false;}
    if(typeof api()?.rqEtScene!=='function'){
      dcReason='native_entry_unavailable';
      dcWarn('api','Chưa tìm được hàm vào bản đồ');return false;}
    dcLastTry=t;dcTries++;dcReason='entry_requested';
    begin('dinhcao','entering',{map:2161,exitTry:0,lastAttack:0});
    api().rqEtScene(2161);
    log('🏔️ Tranh Bá Đỉnh Cao: yêu cầu vào map2161 lần '+dcTries);
    return true;
  }
__esmLocal56=startDinhCao;

  function dcAutoTarget(j,t){
    if(t-(j.target.lastAttack||0)<Math.max(5000,Number(C.dinhCaoTargetRefreshMs)||12000))return;
    j.target.lastAttack=t;
    if(_Ba?._rJ?._O$?.ins?.isDead===true)return;
    const m=dcData().m;
    if(typeof m?.getAutoTarget!=='function'||typeof m?.setAutoTarget!=='function')return;
    const id=Number(m.getAutoTarget());
    if(Number.isInteger(id)&&id>0)m.setAutoTarget(id,true);
  }
__esmLocal57=dcAutoTarget;

  function followDinhCao(j,t){
    const d=dcData();
    if(j.step==='entering'){
      if(d.inside){dcEntries++;j.step='fighting';j.at=t;
        log('✅ Đỉnh Cao: server chuyển đến scene 14');return;}
      if(!dcWindow()&&t-j.at>3000)return finish(false,'Đỉnh Cao hết giờ trước khi vào',30000);
      if(t-j.at>Math.max(12000,Number(C.dinhCaoEnterTimeoutMs)||25000)){
        due.dinhcao=t+Math.max(10000,Number(C.dinhCaoRetryMs)||20000);
        return finish(false,'Chưa được server chuyển cảnh, sẽ thử lại có giới hạn');}
      return;
    }
    if(j.step==='fighting'){
      if(d.inside){
        
        
        if(dcOnTop()) dcClaimTopReward(t);
        if(dcMinute()>=1290){
          if(!j.target.afterEnd)j.target.afterEnd=t;
          
          
          if(dcOnTop()&&!dcTop.claimed){
            const maxWait=Math.max(35000,Number(C.dinhCaoClaimWaitAfterEndMs)||150000);
            if(t-j.target.afterEnd<maxWait)return;
            dcWarn('claimTimeout','Tầng 9 chưa xác nhận nhận rương sau '+Math.round(maxWait/1000)+' giây; sẽ thoát để tránh kẹt Auto. '+dcTop.reason);
          } else if(t-j.target.afterEnd<=Math.max(10000,Number(C.dinhCaoExitGraceMs)||35000)){
            return;
          }
          j.step='exiting';j.at=t;j.target.exitTry=1;
          exitDungeon();log('🚪 Đỉnh Cao hết giờ, yêu cầu thoát (Rương='+
            (dcTop.claimed?'đã nhận':dcOnTop()?'chưa xác nhận':'chưa tới tầng 9')+')');
          return;
        }
        if(!dcOnTop())dcAutoTarget(j,t);
        return;
      }
      if(common())return finish(true,'Rời Đỉnh Cao; tiếp tục train/hoạt động khác');
      if(t-j.at>30000)return finish(false,'Server chuyển đến cảnh khác; không can thiệp',30000);
      return;
    }
    if(j.step==='exiting'){
      if(common())return finish(true,'Đã thoát Đỉnh Cao');
      if(t-j.at>12000&&j.target.exitTry===1){
        j.target.exitTry=2;api()?.rqEtScene?.(0);
        log('🚪 Đỉnh Cao: yêu cầu thoát dự phòng');}
      if(t-j.at>50000)return finish(false,'Chưa thoát được Đỉnh Cao',60000);
    }
  }
__esmLocal58=followDinhCao;

  function dinhCaoStatus(){
    const d=dcData();const o={
      gioVN:kvpvViClockText(),
      trongGio:dcWindow(),dangGiuCho:dcPrepare(),
      cfgId:120,cfgScene:d.cfg?.[7],cfgMap:d.cfg?.[9],
      cfgTime:d.cfg?.[2],cfgMatch:d.configMatch,gioKhopp:d.eventTimeMatch,
      chucNangMo:d.unlocked,serverMo:d.open,hetHoiVao:d.ready,
      scene:scene(),dangTrongTran:d.inside,soLanThu:dcTries,soLanVao:dcEntries,
      soLanHoiSinh:d.attemptsRemaining,
      tang:dcFloor(),daClaimRuong:dcTop.claimed,ruongNpcId:dcTop.npcId,
      soLanThuClaim:dcTop.tries,dangChoClaim:dcTop.pending,reason:dcReason,
      lyDoClaim:dcTop.reason,daGanListenClaim:dcClaimListening};
    console.table([o]);return o;
  }
__esmLocal59=dinhCaoStatus;


  // =============================================================
  
  
  // UI._EQi(): if(model.funIsOpen) rqEtScene(model.mapId);
  // funIsOpen = getFcIsOpen(818) + state(type 58 OR 61)==2.
  // model.mapId = server getCpSceneStateByType(58/61)[8].
  
  
  // =============================================================
  /* ---- Tụ La 27 (tuLa*) ---- */
  let tuLaDate='',tuLaTries=0,tuLaLastEnter=0,tuLaLastNotice='',tuLaLastTarget=0;
  let tuLaJoined=0,tuLaLastClaimQuery=0,tuLaReason='waiting_window',tuLaDoneDay='';
  const tuLaClaims=new Map(); // id -> {status, at, note}; one RPC until server state changes
  const TU_LA_LOCK_KEY='KVPV_TULA27_REWARDS_'+window.__KVPV_OWN_ACTOR_ID;
  let tuLaAcked=0,tuLaUnconfirmed=0;
  function saveTuLaLocks(){
    try{sessionStorage.setItem(TU_LA_LOCK_KEY,JSON.stringify({day:tuLaDate,
      claims:Array.from(tuLaClaims.entries())}));}catch(_){}
  }
__esmLocal60=saveTuLaLocks;

  function loadTuLaLocks(){
    try{const x=JSON.parse(sessionStorage.getItem(TU_LA_LOCK_KEY)||'null');
      if(x?.day!==tuLaDate||!Array.isArray(x.claims))return;
      for(const [id,row] of x.claims){
        if(Number.isInteger(id)&&id>0&&row&&['waiting','unconfirmed','acked'].includes(row.status))
          tuLaClaims.set(id,row);
      }
    }catch(_){}
  }
__esmLocal61=loadTuLaLocks;

  function tuLaClock(){const c=vnClock();return {c,m:c.h*60+c.min+c.sec/60};}
__esmLocal62=tuLaClock;

  const tuLaDay=__captureESMFunction((__esmLocal63=(()=>{const custom=window.KVPV_DESKTOP_CONTROL?.eventDays?.('tu_la');const days=Array.isArray(custom)?custom:[0,1,2,3];return days.includes(vnClock().day);})),"tuLaDay");
  const tuLaWindow=__captureESMFunction((__esmLocal64=(()=>{const {m}=tuLaClock();return tuLaDay()&&m>=1230&&m<1245;})),"tuLaWindow");
  const tuLaPrepare=__captureESMFunction((__esmLocal65=(()=>{const {m}=tuLaClock();return C.enableTuLa&&tuLaDay()&&
    m>=1230-Math.max(0,Math.min(30,Number(C.tuLaPrepareMinutes)||0))&&m<1245;})),"tuLaPrepare");
  const tuLaInside=__captureESMFunction((__esmLocal66=(()=>[58,61].includes(scene()))),"tuLaInside");
  function tuLaData(){
    const m=_Ba?._hE?._olt?.inst;
    const r=_Ba?._hE?._D1n?.inst;
    const st58=boss()?.getCpSceneStateByType?.(58);
    const st61=boss()?.getCpSceneStateByType?.(61);
    const st=Number(st58?.[2])===2?st58:Number(st61?.[2])===2?st61:null;
    const map=Number(st?.[8]);
    const opened=!!m && m.funIsOpen===true && st!==null;
    const ownMap=Number(m?.mapId);
    return {m,r,st58,st61,inside:tuLaInside(),opened,
      map:opened&&Number.isInteger(map)&&map>0&&map===ownMap?map:0,
      stage:Number(m?.stage),score:Number(m?.score),
      currentMap:mapNow()};
  }
__esmLocal67=tuLaData;

  function tuLaNewDay(){
    const key=vnClock().dateKey;
    if(key!==tuLaDate){tuLaDate=key;tuLaTries=0;tuLaLastEnter=0;
      tuLaJoined=0;tuLaLastTarget=0;tuLaLastNotice='';
      tuLaLastClaimQuery=0;tuLaClaims.clear();tuLaAcked=0;tuLaUnconfirmed=0;
      loadTuLaLocks();}
  }
__esmLocal68=tuLaNewDay;

  function tuLaNotice(key,msg){
    if(tuLaLastNotice===key)return;
    tuLaLastNotice=key;
    console.warn('[KVPV TU LA]',msg);
  }
__esmLocal69=tuLaNotice;

  function tuLaRefreshRewards(t){
    tuLaNewDay();
    const d=tuLaData();
    if(!C.tuLaClaimReward||!d.r||!d.m)return;
    // Native Tnff/ToVt have no scene condition and the panel claims
    // outside the arena: a state-1 reward left after leaving/time-end
    // must still be claimed from a common map, not stranded forever.
    if(!d.inside&&!common())return;
    // Read-only refresh every minute; gameplay stays under the native combat AI.
    if(t-tuLaLastClaimQuery>60000&&typeof d.r.getShuraArenaTaskInfo==='function'){
      tuLaLastClaimQuery=t;d.r.getShuraArenaTaskInfo();
    }
    const ls=d.m._Sui;
    if(!Array.isArray(ls)||!ls.length||typeof d.r.getShuraArenaTaskReward!=='function')return;
    for(const item of ls){
      if(!Array.isArray(item)||item.length<3)continue;
      const id=Number(item[0]),state=Number(item[2]);
      if(!Number.isSafeInteger(id)||id<=0)continue;
      const lock=tuLaClaims.get(id);
      // Only the authoritative task state can confirm that a reward was handled.
      if(lock&&state===2){
        if(lock.status!=='acked'){tuLaAcked++;lock.status='acked';
          lock.note='Server confirmed claimed state=2';lock.ackAt=t;saveTuLaLocks();}
        continue;
      }
      // Other server states are not proof of claim; never claim a false ACK.
      if(state!==1)continue;
      if(lock){
        if(lock.status==='waiting'&&t-lock.at>=Math.max(30000,Number(C.tuLaRewardAckWarnMs)||90000)){
          lock.status='unconfirmed';lock.note='No server ACK; requires inspection';
          tuLaUnconfirmed++;saveTuLaLocks();
          console.warn('[TU LA V8.6.27] Phan thuong '+id+' chua co ACK: khoa gui lai, khong spam RPC.');
        }
        continue; // NEVER automatically replay the same uncertain reward RPC
      }
      const row={status:'waiting',at:t,note:'Reward request sent once'};
      tuLaClaims.set(id,row);saveTuLaLocks(); // lock before calling native RPC
      try{
        const result=d.r.getShuraArenaTaskReward(id);
        if(result===false)throw Error('Native reward function returned false');
        log('🏆 Tu La: đã yêu cầu nhận thưởng đủ điều kiện '+id+', chờ server');
      }catch(e){
        // An exception after a transport send is also uncertain: retain the lock.
        row.note='Native call raised: '+String(e);saveTuLaLocks();
        console.warn('[TU LA V8.6.27] Reward request uncertain; locked',id,e);
      }
      return; // at most one reward RPC per tick
    }
  }
__esmLocal70=tuLaRefreshRewards;

  function tuLaTarget(t){
    const d=tuLaData();
    if(!C.tuLaAutoTarget||!d.inside||!d.m||
      !Number.isFinite(d.stage)||d.stage<1||
      typeof d.m.updAttack!=='function'||
      t-tuLaLastTarget<Math.max(5000,Number(C.tuLaTargetRefreshMs)||12000))return;
    if(_Ba?._rJ?._O$?.ins?.isDead === true)return;
    tuLaLastTarget=t;
    d.m.updAttack(); 
  }
__esmLocal71=tuLaTarget;

  function startTuLa(adopt=false){
    if(!C.enableTuLa){tuLaReason='disabled';return false;}
    if(blocked('tula')){tuLaReason='blocked_backoff';return false;}
    tuLaNewDay();
    const d=tuLaData(),t=now();
    if(d.inside){
      tuLaReason='inside_fighting';
      begin('tula','fighting',{adopted:true,lastInside:t,exitTry:0});
      tuLaJoined++;
      log('⚔️ Đã tiếp quản Tu La Lôi Đài scene '+scene());
      return true;
    }
    if(tuLaDoneDay===tuLaDate){tuLaReason='done_today';return false;}
    if(adopt){tuLaReason='adopt_only';return false;}
    if(!tuLaWindow()){tuLaReason='waiting_window';return false;}
    if(!common()&&!inFarRing()){tuLaReason='waiting_common_map';return false;}
    if(inTeam()){tuLaReason='waiting_leave_team';return false;}
    // Big timed event outranks quest AFK in a common map: rqEtScene leaves it.
    if(!d.m){tuLaReason='waiting_native_model';return false;}
    if(d.m.funIsOpen!==true){tuLaReason='waiting_function_open';return false;}
    if(!d.opened){tuLaReason='waiting_server_open';return false;}
    if(!d.map){tuLaReason='waiting_server_map_id';tuLaNotice('closed','Tu La mapId chưa hợp lệ');return false;}
    if(tuLaTries>=Math.max(1,Number(C.tuLaMaxEntries)||6)){
      tuLaReason='entry_attempt_limit_today';
      tuLaNotice('limit','Đã hết số lần thử vào Tu La hôm nay');return false;
    }
    if(t-tuLaLastEnter<Math.max(10000,Number(C.tuLaRetryMs)||20000)){tuLaReason='entry_retry_backoff';return false;}
    const f=api()?.rqEtScene;
    if(typeof f!=='function'){tuLaReason='native_entry_unavailable';tuLaNotice('api','Thiếu hàm vào bản đồ');return false;}
    tuLaReason='entry_requested';
    tuLaLastEnter=t;tuLaTries++;
    begin('tula','entering',{map:d.map,exitTry:0});
    f.call(api(),d.map);
    log('⚔️ Tu La: tự yêu cầu vào map server '+d.map+' (lần '+tuLaTries+')');
    return true;
  }
__esmLocal72=startTuLa;

  function followTuLa(j,t){
    const d=tuLaData();
    if(j.step==='entering'){
      if(d.inside){
        j.step='fighting';j.at=t;j.target.lastInside=t;
        tuLaJoined++;
        log('✅ Tu La: server đã chuyển đến scene '+scene());return;
      }
      if(!tuLaWindow()&&t-j.at>3000)
        return finish(false,'Tu La đã hết giờ trước khi vào',30000);
      if(t-j.at>Math.max(10000,Number(C.tuLaEnterTimeoutMs)||22000)){
        due.tula=t+Math.max(10000,Number(C.tuLaRetryMs)||18000);
        return finish(false,'Tu La chưa chuyển cảnh, thử lại có giới hạn');
      }
      return;
    }
    if(j.step==='fighting'){
      if(d.inside){
        
        const minute=tuLaClock().m;
        if(!tuLaWindow()&&minute>=1245){
          j.step='exiting';j.at=t;j.target.exitTry=1;
          exitDungeon();
          log('⏰ Tu La hết 20:45, yêu cầu Thoát để vào Hồng Hoang');return;
        }
        tuLaTarget(t);
        tuLaRefreshRewards(t);
        return;
      }
      if(common()){
        if(!tuLaWindow()){tuLaDoneDay=tuLaDate;tuLaReason='done_today';}
        due.tula=t+Math.max(10000,Number(C.tuLaRetryMs)||20000);
        return finish(true,'Rời Tu La; xét tiếp lịch hoạt động');
      }
      
      if(t-j.at>15000)return finish(false,'Đã chuyển khỏi scene Tu La, không can thiệp cảnh lạ',30000);
      return;
    }
    if(j.step==='exiting'){
      if(common())return finish(true,'Thoát Tu La thành công; ưu tiên Hồng Hoang');
      if(t-j.at>12000&&j.target.exitTry===1){
        j.target.exitTry=2;api()?.rqEtScene?.(0);
        log('🚪 Tu La: thử lệnh thoát dự phòng');
      }
      if(t-j.at>45000)return finish(false,'Tu La chưa xác nhận Thoát, cần kiểm tra game',60000);
    }
  }
__esmLocal73=followTuLa;

  // Status readers build the same vi-VN clock many times per second.
  // Cache the formatted text for one second; Intl construction is the costly part.
  let kvpvViClockTextSec=-1,kvpvViClockTextValue='';
  function kvpvViClockText(){const sec=Math.floor(Date.now()/1000);if(sec!==kvpvViClockTextSec){kvpvViClockTextSec=sec;kvpvViClockTextValue=new Date().toLocaleString("vi-VN",{timeZone:'Asia/Ho_Chi_Minh'});}return kvpvViClockTextValue;}
  // Reuse one vi-VN formatter for the status() check timestamps instead of building
  // a new Intl.DateTimeFormat on every poll. No timeZone option: identical to
  // Date#toLocaleString('vi-VN') in the browser's own timezone.
  let kvpvViDateFmt=null;
  function kvpvViDateTime(ms){kvpvViDateFmt=kvpvViDateFmt||new Intl.DateTimeFormat('vi-VN');return kvpvViDateFmt.format(new Date(ms));}

  function tuLaStatus(print=true){
    const d=tuLaData();
    const o={gioVN:kvpvViClockText(),reason:tuLaReason,doneToday:tuLaDoneDay===tuLaDate,
      thuHopLe:tuLaDay(),trongGio:tuLaWindow(),dangGiuCho:tuLaPrepare(),
      serverMo:d.opened,banDoServer:d.map,canh:scene(),dangTrongTran:d.inside,
      giaiDoan:d.stage,diem:d.score,soLanThuVao:tuLaTries,soLanDaVao:tuLaJoined,
      choNhanThuong:Array.isArray(d.m?._Sui)?d.m._Sui.filter(__captureESMFunction((__esmLocal75=(x=>Number(x?.[2])===1)),"")).length:0,
      scriptRetarget:C.tuLaAutoTarget===true,
      tuVuotNativeAuto:_Ba?._Co?._Mo?.ins?.auto===true,
      pendingRewards:Array.from(tuLaClaims.values()).filter(__captureESMFunction((__esmLocal76=(x=>x.status==='waiting')),"")).length,
      unconfirmedRewards:Array.from(tuLaClaims.values()).filter(__captureESMFunction((__esmLocal77=(x=>x.status==='unconfirmed')),"")).length,
      ackedRewards:tuLaAcked,
      nativeCombatMode:d.m?.autoSelType??null};
    if(print)console.table([o]);return o;
  }
__esmLocal74=tuLaStatus;

  function tuLaDiagnostics(){
    const st=tuLaStatus(false);
    return {version:'8.6.27',status:st,
      rewardClaims:Array.from(tuLaClaims.entries()).map(__captureESMFunction((__esmLocal79=(([id,row])=>({id,...row}))),"")),
      tuLaEntry:{tries:tuLaTries,joined:tuLaJoined,lastAttempt:tuLaLastEnter},
      note:'No forced movement. No blind reward RPC retry. Native Tu La AI remains in control.'};
  }
__esmLocal78=tuLaDiagnostics;


  // ==========================================================
  
  
  
  
  // ==========================================================
  /* ---- Đạo Nguyên (dao*) ---- */
  function daoWindow() {
    const c=vnClock();
    const minute=c.h*60+c.min;
    const custom=window.KVPV_DESKTOP_CONTROL?.eventDays?.('dao_nguyen');
    const days=Array.isArray(custom)?custom:[0,1,3,5];
    return days.includes(c.day) && minute>=19*60 && minute<19*60+30;
  }
__esmLocal80=daoWindow;

  function daoData() {
    const m=_Ba?._d_t?._p_t?.ins;
    const rpc=_Ba?._d_t?._aIt?.ins;
    const ui=_ft?._Y4n?.ins;
    const st=boss()?.getCpSceneStateByType?.(22);
    const cfg=_ft?._po?.ins?.getCfgById?.(C.daoTriMap);
    const remaining=m && num(m.maxCount) && num(m.count)
      ? Math.max(0,Number(m.maxCount)-Number(m.count)) : null;
    return {m,rpc,ui,st,remaining,
      map:C.daoTriMap,
      mapValid:Number(cfg?.[7])===22,
      inside:scene()===22 && mapNow()===C.daoTriMap,
      open:Number(st?.[2])===2,
      serverSeconds:typeof _Sa!=='undefined'?Number(_Sa.svrTime):NaN};
  }
__esmLocal81=daoData;

  const daoFishAckState={watching:false};
  function daoFishAckHandler(){
    if(job?.type!=='daotri'||job.target?.awaiting!==true)return;
    const result=daoData().m?.result;
    if(num(result)&&Number(result)!==1){
      job.target.awaiting=false;
      job.target.uiRecovered=false;
      job.target.lastResponse=now();
      log('🐟 Bắt cá thất bại theo phản hồi máy chủ; sẽ thử lại có giới hạn tốc độ');
    }
  }
  function watchDaoFishAck(){
    if(daoFishAckState.watching)return true;
    const notify=typeof _Sa!=='undefined'?_Sa?.notify:null;
    if(typeof notify?.on!=='function'||typeof notify?.off!=='function')return false;
    try{
      notify.on(5453,daoFishAckState,daoFishAckHandler);
      daoFishAckState.watching=true;
      return true;
    }catch(e){
      console.warn('[ĐÀO TRÌ] Không theo dõi được ACK bắt cá:',e);
      return false;
    }
  }
  function unwatchDaoFishAck(){
    if(!daoFishAckState.watching)return;
    const notify=typeof _Sa!=='undefined'?_Sa?.notify:null;
    try{notify?.off?.(5453,daoFishAckState,daoFishAckHandler);}
    catch(e){console.warn('[ĐÀO TRÌ] Không gỡ được ACK bắt cá:',e);}
    daoFishAckState.watching=false;
  }

  const daoState={reason:'idle',doneDay:'',day:'',attempts:0,lastTryAt:0};
  function daoDayKey(){try{return vnTime().key;}catch(_){return '';}}
  function startDaoTri(adopt=false) {
    if(daoState.day!==daoDayKey()){daoState.day=daoDayKey();daoState.attempts=0;daoState.lastTryAt=0;}
    if(!C.enableDaoTri){daoState.reason='disabled';return false;}
    if(blocked('daotri')){daoState.reason='blocked_backoff';return false;}
    if(daoState.doneDay===daoDayKey()&&scene()!==22){daoState.reason='done_today';return false;}
    const d=daoData();
    if(!d.m || !d.ui || !d.rpc){daoState.reason='waiting_models';return false;}
    if(d.inside) {
      begin('daotri','collecting',{
        firstCount:Number(d.m.count)||0, catches:0,
        lastCatch:0, lastResponse:now(), awaiting:false,
        rewardSent:false, exitSent:false, uiRecovered:false
      });
      log('🌸 Đã tiếp quản Đào Nguyên Dao Trì; canh vùng bắt cá');
      return true;
    }
    if(adopt){daoState.reason='adopt_only';return false;}
    if(!daoWindow()){daoState.reason='outside_window';return false;}
    if(!common()&&!inFarRing()){daoState.reason='waiting_common_map';return false;}
    if(inTeam()){daoState.reason='waiting_team';return false;}
    if(inMission()&&!inFarRing()){daoState.reason='waiting_mission';return false;}
    if(!d.open){daoState.reason='waiting_server_open';return false;}
    if(!d.mapValid){daoState.reason='map_config_mismatch';return false;}
    const tNow=now();
    if(daoState.attempts>=8&&tNow-daoState.lastTryAt<120000){daoState.reason='entry_attempts_exhausted';return false;}
    if(tNow-daoState.lastTryAt<5000){daoState.reason='entry_retry_wait';return false;}
    const enterApi=api();
    if(typeof enterApi?.rqEtScene!=='function'){
      log('⚠️ Dao Trì: chưa có API vào map, chưa nhận quyền điều khiển cảnh');
      return false;
    }
    begin('daotri','entering',{
      firstCount:Number(d.m.count)||0, catches:0,
      lastCatch:0,lastResponse:now(),awaiting:false,
      rewardSent:false,exitSent:false,uiRecovered:false
    });
    observeEntryQuota(d.map,{remaining:d.remaining,source:'daotri_max_minus_count'});
    daoState.attempts++;daoState.lastTryAt=tNow;daoState.reason='entering';
    const sent=enterApi.rqEtScene(d.map);
    if(sent===false){daoState.reason='entry_denied';finish(false,'Dao Trì: game từ chối vào cảnh',30000);return false;}
    log('🌸 Đã yêu cầu vào Đào Nguyên Dao Trì (2141)');
    return true;
  }
__esmLocal82=startDaoTri;

  function daoFishTick() {
    if(!C.enableDaoTri || job?.type!=='daotri' ||
       job.step!=='collecting' || scene()!==22 || !daoWindow())return;
    const d=daoData(), p=d.ui?.isOpened?.(219)
      ? d.ui.getPanelById?.(219):null;
    if(!p || p.destroyed || !p.parent ||
       !d.remaining || d.remaining<=0 || !p._qui || p._Kui ||
       typeof p._sjn!=='function')return;
    const f=p.curfish, range=p.effectiveRangeImg;
    if(!f || f.destroyed || !f.visible || f.ISzhua || !range)return;
    const x=Number(f.x), left=Number(range.x), width=Number(range.width);
    if(![x,left,width].every(Number.isFinite) || width<=0)return;
    const margin=Math.min(Math.max(0,Number(C.daoTriFishMarginPx)||0),width*0.25);
    if(x<left+margin || x>left+width-margin)return;
    const t=now();
    // V8.6.28: never click twice while the previous catch lacks a server ACK.
    // The old code only rate-limited to 900ms and could double-consume a turn.
    if(job.target.awaiting===true)return;
    if(t-(job.target.lastCatch||0)<C.daoTriCatchCooldownMs)return;
    watchDaoFishAck();
    job.target.lastCatch=t;
    job.target.catches=(job.target.catches||0)+1;
    job.target.awaiting=true;
    job.target.uiRecovered=false;
    p._sjn.call(p); 
    log(`🐟 Tự Bắt: cá x=${x.toFixed(1)}, vùng=${left.toFixed(1)}-${(left+width).toFixed(1)}, còn ${d.remaining} lượt`);
  }
__esmLocal83=daoFishTick;

  function followDaoTri(j,t) {
    const d=daoData();
    if(j.step==='entering') {
      if(d.inside) {
        j.step='collecting';j.at=t;
        log('✅ Vào Dao Trì; đứng nhận EXP và bắt cá tự động');
      } else if(t-j.at>C.daoTriEnterTimeoutMs) {
        daoState.reason='entry_timeout';
        return finish(false,'Đảo Nguyên Dao Trì không vào được',30000);
      }
      return;
    }
    if(j.step==='exiting') {
      if(common()) {due.daotri=t+C.daoTriCheckMs;
        return finish(true,'Đã rời Dao Trì; chuyển nhiệm vụ tiếp');}
      if(t-j.at>45000)return finish(false,'Dao Trì chưa thoát; chờ game tự ra',120000);
      return;
    }
    if(!d.inside) {
      if(common()) {due.daotri=t+C.daoTriCheckMs;
        return finish(true,'Đảo Nguyên Dao Trì đã kết thúc');}
      // Cảnh lạ: grace hữu hạn rồi tự bỏ job chuyển việc, không kẹt vô hạn.
      j.target.foreignAt=j.target.foreignAt||t;
      if(t-j.target.foreignAt>30000)
        return finish(false,'Đào Trì: server chuyển qua cảnh lạ, tự bỏ job chuyển việc',60000);
      return;
    }
    j.target.foreignAt=0;
    
    const cnt=Number(d.m?.count);
    if(Number.isFinite(cnt) && cnt!==j.target.firstCount) {
      j.target.firstCount=cnt;
      j.target.awaiting=false;
      j.target.lastResponse=t;
      log(`🐟 Dao Trì còn ${d.remaining}/${d.m.maxCount} lượt bắt`);
    }
    
    
    if(j.target.awaiting && t-j.target.lastCatch>C.daoTriAckTimeoutMs &&
       !j.target.uiRecovered) {
      j.target.uiRecovered=true;
      // Keep awaiting=true until the authoritative remaining-count changes.
      // A UI refresh is NOT proof that the previous GrabSoap request failed.
      try {d.ui?.close?.(219);d.ui?.open?.(219);}
      catch(e) {console.warn('[ĐÀO TRÌ] Làm mới màn hình bắt cá:',e);}
      log('⏳ Chờ cá/server quá lâu, làm mới giao diện 219 một lần');
    }
    if(j.target.awaiting && t-j.target.lastCatch>25000){
      // Lost ACK must not kill fishing for the whole soak.
      j.target.awaiting=false;j.target.uiRecovered=false;j.target.lastCatch=t;
      log('🐟 ACK bắt cá thất lạc >25s, mở khóa thử lại có giới hạn');
    }
    
    
    const clock=vnClock(),minuteOfDay=clock.h*60+clock.min;
    const hardExit=minuteOfDay>=19*60+29&&clock.sec>=30||minuteOfDay>=19*60+30;
    const ended=hardExit||!daoWindow();
    if(ended) {
      const awardAt=Number(d.m?.time);
      const canClaim=C.daoTriAutoClaimAfterEvent && Number.isFinite(awardAt) &&
        awardAt>1000000000 && Number.isFinite(d.serverSeconds) &&
        d.serverSeconds>=awardAt;
      if(canClaim && !j.target.rewardSent &&
         typeof d.rpc?.GetInCopyAward==='function') {
        j.target.rewardSent=true;
        d.rpc.GetInCopyAward();
        // Sent/attempted is NOT confirmed reward. Never trigger a second request here.
        try{window.KVPV?.eventAudit?.recordProof?.({key:'daotri',kind:'reward-requested',source:'native GetInCopyAward called'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
        log('🎁 Dao Trì: yêu cầu nhận thưởng sau khi đã hết thời gian (chưa xác nhận ACK)');
      }
      if(!j.target.exitSent && (hardExit||!Number.isFinite(awardAt) ||
         !Number.isFinite(d.serverSeconds) || d.serverSeconds>=awardAt)) {
        daoState.doneDay=daoDayKey();daoState.reason='done_today';daoState.attempts=0;
        j.target.exitSent=true;
        j.step='exiting';j.at=t;
        exitDungeon();
        log('🚪 Dao Trì hết giờ, yêu cầu Thoát');
      }
    }
  }
__esmLocal84=followDaoTri;


  // ==========================================================
  
  
  
  
  
  
  
  
  // ==========================================================
  // priority: 1 = highest timed-event rank. Actions that already have a verified
  // native entry path may be auto; notice events need the player unless an
  // entry RPC is explicitly registered in KVPV_EVENT_PRIORITY.
  // Ranks are unique per window so overlap resolution is deterministic.
  // The table is kept in priority order (rank 1 first: Hồng Hoang Bí Bảo),
  // then ascending rank, so every list/readout of the calendar shows the
  // top-priority event first.
  const EVENT_SCHEDULE = [
    {key:'honghoang', name:'Hồng Hoang Bí Bảo', slots:['11:30-12:00','20:45-21:00'], action:'auto', priority:1},
    {key:'thien_the', name:'Thiên Thể 8 Tầng', slots:['21:00-21:30'], days:[0,1,3,5], action:'auto', unlock:'Liên server đủ 30 ngày', entry:'thien_the', priority:2},
    {key:'tientuyen', name:'BOSS Chiến Tuyến Lv.1300', slots:['12:00-12:25','21:30-22:00'], action:'auto', priority:2},
    {key:'lanhdia', name:'Lãnh Địa BOSS', slots:['12:30-12:45'], action:'auto', priority:2},
    // Client scene_limittime (scene 2161): mature servers (day >=30) run Tue/Thu/Sat
    // (complementary to thien_the Sun/Mon/Wed/Fri 21:00); newer servers (day <30)
    // run daily. The schedule/reservation uses the mature days; startDinhCao still
    // enters any day the server itself reports open (dcData().open), so a young
    // server is not locked out; native eventTimeMatch remains the final gate.
    // Restored 2026-12-20: days had been dropped, making a phantom 21:00 hold
    // every Thien The night (incl. Sunday).
    {key:'tranh_ba_dinh_cao', name:'Tranh Bá Đỉnh Cao', slots:['21:00-21:30'], days:[2,4,6], action:'auto', entry:'tranh_ba_dinh_cao', priority:3},
    {key:'tu_la', name:'Tu La Lôi Đài', slots:['20:30-20:45'], days:[0,1,2,3], action:'auto', priority:4},
    {key:'kiem_khieu_quan_hung', name:'Kiếm Khiếu Quần Hùng', slots:['20:00-20:30'], days:[0], action:'auto', entry:'kiem_khieu_quan_hung', unlock:'Liên server đủ 18 ngày', priority:4}, // big event (Abigail 2026-12-20 live: train tab never left TQ): 71 registers c2sName(1581) + enters rqEtScene(8501) straight from far-ring train
    {key:'tien_ton', name:'Tiên Tôn Đấu Kỹ', slots:['19:30-19:45'], action:'auto', priority:5},
    {key:'dao_nguyen', name:'Đảo Nguyên Dao Trì', slots:['19:00-19:30'], days:[0,1,3,5], action:'auto', priority:6},
    {key:'vinh_du', name:'Chiến Trường Vinh Dự', slots:['19:45-20:00'],action:'auto', priority:6},
    {key:'dua_thuyen', name:'Đua Thuyền Rồng', slots:['15:00-15:30'], action:'auto', priority:6},
    {key:'diet_tho_hao', name:'Diệt Thổ Hào', slots:['20:00-20:30'], days:[4,5,6], action:'auto', entry:'diet_tho_hao', priority:7},
    {key:'tranh_ba_tu_phuong', name:'Tranh Bá Tứ Phương', slots:['20:30-20:45'],days:[6], action:'notice', entry:'tranh_ba_tu_phuong', priority:8},
    {key:'tien_ma', name:'Tiên Ma Quyết Chiến', slots:['20:30-20:45'], days:[5], action:'notice', entry:'tien_ma', priority:8},
    {key:'tien_duyen_tac_chien', name:'Tiên Duyên Tác Chiến', slots:['20:00-20:25'], days:[1], action:'auto', entry:'tien_duyen_tac_chien', priority:8},
    {key:'chien_doi', name:'Chiến Đội Mạnh Nhất', slots:['20:00-20:27'], days:[3], action:'notice', priority:9},
    {key:'sa_thanh', name:'Quyết Chiến Sa Thành', slots:['20:00-20:30'], days:[2], unlock:'Liên server đủ 45 ngày', entry:'sa_thanh', priority:9},
    {key:'tam_tien', name:'Tầm Tiên Vấn Đạo', slots:['19:00-19:30'], days:[2,6], unlock:'Liên server đủ 30 ngày', entry:'tam_tien', priority:9},
    {key:'tien_phuc', name:'Sự Kiện Tiên Phúc', instants:['15:00','15:30','18:00','18:30','23:00'], priority:20},
    {key:'ho_tong', name:'Hộ Tống x2', slots:['15:15-17:00','21:45-22:45'], priority:20},
    {key:'trieu_hoi', name:'Triệu Hồi Hỗ Trợ', slots:['12:40-13:45'], priority:20},
    // Additional windows decoded from game client scene_limittime / activity_all.
    // unlock = server-day gate from native config; native getActIsOpen/getFcIsOpen
    // remains the final authority. No auto entry is granted by listing them here.
    {key:'dau_phap_dinh_cao', name:'Đấu Pháp Đỉnh Cao', slots:['20:00-20:30'], days:[0], unlock:'Máy dưới 18 ngày', priority:20},
    {key:'tien_vuc_tranh_phong', name:'Tiên Vực Tranh Phong', slots:['20:30-20:45'], days:[5], unlock:'Chưa mở bản này', priority:20},
    {key:'di_tich_co_than', name:'Di Tích Cổ Thần', slots:['20:30-20:45'], days:[4], unlock:'Liên server đủ 45 ngày', priority:20},
    {key:'kiem_tien_dau_phap', name:'Kiếm Tiên Đấu Pháp', slots:['20:00-20:30'], days:[1,2,3,4,5,6], unlock:'Máy 1-7 ngày', priority:20},
    {key:'cong_thanh_chien', name:'Công Thành Chiến', slots:['10:00-22:00'], unlock:'Máy 2-7 ngày', priority:20},
    {key:'tru_tien_dai_chien', name:'Tru Tiên Đại Chiến', slots:['10:00-22:00'], days:[3,4,5,6,0], unlock:'Liên server đủ 15 ngày', priority:20},
    {key:'boss_thien_mo', name:'BOSS Thiên Mộ', slots:['06:00-03:00'], unlock:'Liên server đủ 28 ngày', priority:20},
    {key:'quan_hung_truc_loc', name:'Quần Hùng Trục Lộc', slots:['10:00-23:00'], unlock:'Liên server đủ 45 ngày', priority:20},
    {key:'tho_hao_lsv', name:'Thổ Hào LSV', slots:['20:00-20:30'], days:[4,5,6], unlock:'Liên server đủ 45 ngày', priority:20}
  ];
  const SCHEDULE_BY_KEY = Object.fromEntries(EVENT_SCHEDULE.map(__captureESMFunction((__esmLocal85=(x => [x.key,x])),"")));
  let configuredTimeline=null;
  const timelineReadiness=__captureESMFunction((__esmLocal86=(key=>{
    switch(key){
      case 'honghoang': {
        const h=hongData();return !!(C.enableHongHoang&&h.m&&!h.full&&h.map&&h.xianFa>0);
      }
      case 'vinh_du':return !!(C.enableVinhDu&&vinhData().hasTeam);
      case 'tranh_ba_dinh_cao': {
        const d=dcData();return !!(C.enableDinhCao&&d.configMatch&&d.eventTimeMatch&&d.unlocked);
      }
      case 'tu_la':return !!(C.enableTuLa && tuLaDay());
      case 'dao_nguyen':return !!C.enableDaoTri;
      case 'thien_the':{const e=(window.KVPV_EIGHT_FLOOR?.statusLite?.()??window.KVPV_EIGHT_FLOOR?.status?.());return !!(C.enableThienThe!==false&&e&&(e.scheduled||e.upcoming)&&e.unlocked&&!e.doneToday&&!e.passed);}
      case 'kiem_khieu_quan_hung':{const st=window._Ba?._T_t?._k_t?.ins?.getSceneState1?.();
        const inside=Number(window._ft?._po?.ins?.getCfgById?.(Number(window._C?._Mn?._Cn?.currentID))?.[7])===84;
        return !!(Array.isArray(st)&&st[7]&&!inside);} // native window is authority; no phantom hold on young servers, release once inside 8501
      default:return true;
    }
  })),"timelineReadiness");
  let timelineConfiguredAt=0;
  function configureTimeline(){
    const timeline=window.KVPV?.timeline;
    if(!timeline)return false;
    // Only re-assert if the timeline instance was replaced (e.g. hot reload).
    // 04-engine no longer overwrites the schedule with a stale copy, so the
    // old 5 s periodic re-assert was redundant work on every red-dot tick.
    if(timeline===configuredTimeline)return false;
    const t=Date.now();
    timeline.setSchedule?.(EVENT_SCHEDULE);
    timeline.setReadiness?.(timelineReadiness);
    configuredTimeline=timeline;timelineConfiguredAt=t;
    return true;
  }
__esmLocal87=configureTimeline;

  // V10.2: use the same verified schedule in the pure reservation planner.
  configureTimeline();
  const eventAnnouncements = new Set();

  // Event windows must follow the SERVER clock, not the player's PC clock. A PC
  // that is a minute off would otherwise enter a timed event late (or early and
  // get rejected). `_Sa.svrTime` is epoch milliseconds; a bogus or missing value
  // falls back to the local clock instead of trusting nonsense.
  function serverMs(){
    const local=Date.now(),sv=Number(typeof _Sa!=='undefined'?_Sa.svrTime:NaN);
    return Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-local)<=12*3600000?sv:local;
  }

  // Constructing an Intl.DateTimeFormat per call was 7% of the main thread in a
  // CDP profile - by far the most expensive thing in this module, and it showed
  // up as "lag" long before any combat code did. The formatter is the costly
  // part and the clock only moves once per second, so keep one formatter and one
  // result per second. Hand back a copy: a caller that mutates its clock must not
  // be able to poison the cache for everyone else.
  const VN_CLOCK_FMT=Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
  let vnClockAt=-1,vnClockValue=null;
  function vnClock() {
    const now=serverMs(),at=Math.floor(now/1000);
    if(vnClockAt!==at){
      let year,month,day,hour,minute,second;
      for(const part of VN_CLOCK_FMT.formatToParts(new Date(now))){
        if(part.type==='year')year=part.value;
        else if(part.type==='month')month=part.value;
        else if(part.type==='day')day=part.value;
        else if(part.type==='hour')hour=part.value;
        else if(part.type==='minute')minute=part.value;
        else if(part.type==='second')second=part.value;
      }
      const y=+year, m=+month, d=+day, h=+hour, min=+minute;
      vnClockValue={
        y,m,d,h,min,sec:+second,
        day:new Date(Date.UTC(y,m-1,d)).getUTCDay(),
        localMinute:Date.UTC(y,m-1,d,h,min)/60000,
        dateKey:`${year}-${month}-${day}`
      };
      vnClockAt=at;
    }
    return {...vnClockValue};
  }
__esmLocal88=vnClock;

  const atMinute = __captureESMFunction((__esmLocal90=(text => {
    const v=String(text).split(':').map(Number);
    return v[0]*60+v[1];
  })),"atMinute");
  const hhmm = __captureESMFunction((__esmLocal91=(n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`)),"hhmm");

  // Slot/instant text is static schedule data; parse it once instead of
  // split+atMinute per event per day on the 250ms schedule tick.
  const EVENT_PARSED=EVENT_SCHEDULE.map(ev=>({ev,
    slots:(ev.slots||[]).map(slot=>{const i=slot.indexOf('-');
      return {slot,a:atMinute(i<0?slot:slot.slice(0,i)),b:i<0?NaN:atMinute(slot.slice(i+1))};}),
    instants:(ev.instants||[]).map(tm=>({tm,start:atMinute(tm)}))}));

  let resolvedCache={sig:'',value:null},occurrencesCache={key:'',value:null};
  function eventOccurrences(daysForward=7) {
    const clock=vnClock();
    const today=Date.UTC(clock.y,clock.m-1,clock.d)/60000;
    const daysSource=window.KVPV_DESKTOP_CONTROL?.eventDays;
    const hasCustom=typeof daysSource==='function';
    let sig='';
    if(hasCustom)for(const p of EVENT_PARSED)sig+=String(daysSource(p.ev.key)??'')+'|';
    let resolved=resolvedCache.sig===sig?resolvedCache.value:null;
    if(!resolved){
      // Custom days are per-event config, not per-day: resolve only when changed.
      resolved=EVENT_PARSED.map(p=>{
        const customDays=hasCustom?daysSource(p.ev.key):null;
        return {p,days:Array.isArray(customDays)?customDays:p.ev.days};
      });
      resolvedCache={sig,value:resolved};
    }
    const cacheKey=today+'|'+daysForward+'|'+sig;
    if(occurrencesCache.key===cacheKey)return {nowMinute:clock.localMinute+clock.sec/60,entries:occurrencesCache.value};
    const entries=[];
    for(let offset=0;offset<=daysForward;offset++) {
      const base=today+offset*1440;
      const weekday=(clock.day+offset)%7;
      const dateKey=new Date(base*60000).toISOString().slice(0,10);
      for(const {p,days} of resolved) {
        if(Array.isArray(days) && !days.includes(weekday))continue;
        const ev=p.ev;
        for(const s of p.slots) {
          const start=base+s.a;
          let end=base+s.b;if(end<=start)end+=1440;
          entries.push({key:ev.key,name:ev.name,start,end,dateKey,
            time:s.slot,action:ev.action||'nhắc lịch',unlock:ev.unlock||'',priority:ev.priority||10});
        }
        for(const s of p.instants) {
          const start=base+s.start;
          entries.push({key:ev.key,name:ev.name,start,end:start+1,dateKey,
            time:s.tm+' (mốc)',instant:true,action:'nhắc lịch',unlock:ev.unlock||'',priority:ev.priority||10});
        }
      }
    }
    entries.sort(__captureESMFunction((__esmLocal93=((a,b)=>a.start-b.start || a.priority-b.priority)),""));
    occurrencesCache={key:cacheKey,value:entries};
    return {nowMinute:clock.localMinute+clock.sec/60,entries};
  }
__esmLocal92=eventOccurrences;


  function eventScheduleStatus() {
    const {nowMinute,entries}=eventOccurrences();
    const active=[],upcoming=[];
    for(const x of entries){
      if(nowMinute>=x.start&&nowMinute<x.end)active.push(x);
      else if(x.start>nowMinute&&upcoming.length<10)upcoming.push(x);
    }
    // Active list is shown in arbitration order: highest priority (rank 1 =
    // Hồng Hoang) first, then earliest end/start, then key.
    active.sort((a,b)=>a.priority-b.priority||a.end-b.end||a.start-b.start||a.key.localeCompare(b.key));
    return {
      tz:'Asia/Ho_Chi_Minh',
      localTime:kvpvViClockText(),
      active,upcoming
    };
  }
__esmLocal94=eventScheduleStatus;

  function eventScheduleTick() {
    if(!C.enableEventSchedule || !C.eventConsoleNotices)return;
    const {nowMinute,entries}=eventOccurrences(1);
    const lead=Math.max(0,Number(C.eventNoticeMinutes)||0);
    for(const ev of entries) {
      const delta=ev.start-nowMinute;
      if(delta > lead || nowMinute >= ev.end)continue;
      const phase=delta>0?'soon':'start';
      const sig=`${ev.dateKey}/${ev.key}/${ev.time}/${phase}`;
      if(eventAnnouncements.has(sig))continue;
      eventAnnouncements.add(sig);
      const hint=ev.action==='auto'?'đã có module tự chạy':ev.action==='trace'?'ghi thao tác để hoàn thiện Auto, chưa tự vào':'theo dõi lịch, chưa tự vào';
      const prefix=delta>0?`⏳ Còn ${Math.ceil(delta)} phút`:'🕒 ĐANG TRONG GIỜ';
      console.log(`[LỊCH KVPV] ${prefix}: ${ev.name} ${ev.time} (${hint})${ev.unlock?' | '+ev.unlock:''}`);
    }
    
    if(eventAnnouncements.size>500)eventAnnouncements.clear();
  }
__esmLocal97=eventScheduleTick;

  function preparingHongHoang() {
    if(!C.enableEventSchedule || !C.reserveHongHoang || !C.enableHongHoang)return null;
    const {nowMinute,entries}=eventOccurrences(1);
    const hh=entries.find(__captureESMFunction((__esmLocal99=(x=>x.key==='honghoang' &&
      x.start>nowMinute &&
      (x.start-nowMinute)*60000<=Math.max(0,Number(C.reserveHongHoangBeforeMs)||0))),""));
    if(!hh)return null;
    const h=hongData();
    
    if(!h?.m || h.full || !h.map || !(h.xianFa>0))return null;
    return hh;
  }
__esmLocal98=preparingHongHoang;


  // ==========================================================
  
  
  
  
  // ==========================================================
  const tienTonState = {
    active:false, manual:false, paused:false,
    startedAt:0, stoppedAt:0, hooks:[], calls:[]
  };

  function tienTonWindow() {
    const c=vnClock();
    const minutes=c.h*60+c.min;
    return minutes>=19*60+30 && minutes<19*60+45;
  }
__esmLocal100=tienTonWindow;


  function tienTonCompact(value,depth=0) {
    try {
      if (value===null || value===undefined) return value??null;
      if (['string','number','boolean'].includes(typeof value)) return value;
      if (typeof value==='function') return '[function]';
      if (depth>=2) return '[object]';
      if (Array.isArray(value)) {
        const a=value.slice(0,20).map(__captureESMFunction((__esmLocal102=(x=>tienTonCompact(x,depth+1))),""));
        if (value.length>20) a.push('...');
        return a;
      }
      if (typeof value==='object') {
        const o={};
        for (const key of Object.keys(value).slice(0,8)) {
          o[key]=tienTonCompact(value[key],depth+1);
        }
        return o;
      }
      return String(value);
    } catch {return '[unreadable]';}
  }
__esmLocal101=tienTonCompact;


  function tienTonRecord(name,args) {
    const c=vnClock();
    const entry={
      time:`${String(c.h).padStart(2,'0')}:${String(c.min).padStart(2,'0')}:${String(c.sec).padStart(2,'0')}`,
      method:name,
      args:args.map(__captureESMFunction((__esmLocal104=(x=>tienTonCompact(x))),"")),
      scene:scene(),map:mapNow(),
      job:job?.type||'rảnh'
    };
    if (C.tienTonTraceStacks) {
      entry.stack=new Error().stack?.split('\n').slice(2,6).join('\n')||'';
    }
    tienTonState.calls.push(entry);
    const cap=Math.max(10,Math.min(1000,Number(C.tienTonTraceMaxCalls)||150));
    if (tienTonState.calls.length>cap) {
      tienTonState.calls.splice(0,tienTonState.calls.length-cap);
    }
    if (C.tienTonTraceConsole) {
      console.log('[TIÊN TÔN TRACE]',entry.time,name,entry.args,'scene='+entry.scene,'job='+entry.job);
    }
  }
__esmLocal103=tienTonRecord;


  function tienTonHook(obj,key,label) {
    if (!obj || typeof obj[key]!=='function')return;
    const original=obj[key];
    // 03 and 04 both install this trace, and a reload creates a fresh
    // closure: without a chain marker each install wraps the previous
    // wrapper and every UI.open records N times.
    for(let f=original;f;f=f.__KVPV_ORIGINAL)if(f.__KVPV_TIEN_TON_HOOK===label)return;
    function wrapped(...args) {
      try {tienTonRecord(label,args);} catch(e) {
        console.warn('[TIÊN TÔN] Không ghi được thao tác:',e);
      }
      return original.apply(this,args);
    }
__esmLocal106=wrapped;
    wrapped.__KVPV_ORIGINAL=original;wrapped.__KVPV_TIEN_TON_HOOK=label;

    try {
      obj[key]=wrapped;
      if (obj[key]===wrapped) {
        tienTonState.hooks.push({obj,key,original,wrapped});
      }
    } catch(e) {
      console.warn('[TIÊN TÔN] Không theo dõi được '+label,e);
    }
  }
__esmLocal105=tienTonHook;


  function tienTonTraceInstall() {
    if (tienTonState.active)return true;
    const ui=_ft?._Y4n?.ins;
    const nav=_Ba?._xf?._Kf?.instance;
    const mapApi=api();
    const matcher=_Ba?._cm?._u3t?.ins;
    tienTonHook(ui,'open','UI.open');
    tienTonHook(nav,'openPanelByEnterId','Khác / mở chức năng');
    tienTonHook(nav,'openPanelByPanelId','Mở giao diện chức năng');
    tienTonHook(mapApi,'rqEtScene','Vào bản đồ');
    tienTonHook(matcher,'creSerAreRoom','Ghép tổ đội');
    tienTonState.active=tienTonState.hooks.length>0;
    if (tienTonState.active) {
      tienTonState.startedAt=now();
      console.log('[TIÊN TÔN] 🔎 Đã bật ghi thao tác (chưa tự đánh).');
    }
    return tienTonState.active;
  }
__esmLocal107=tienTonTraceInstall;


  function tienTonTraceUninstall() {
    if (!tienTonState.active && !tienTonState.hooks.length)return;
    for (const h of tienTonState.hooks.reverse()) {
      try {
        if (h.obj[h.key]===h.wrapped)h.obj[h.key]=h.original;
      } catch(e) {console.warn('[TIÊN TÔN] Lỗi hoàn tác:',e);}
    }
    tienTonState.hooks=[];
    tienTonState.active=false;
    tienTonState.stoppedAt=now();
    console.log('[TIÊN TÔN] Đã dừng ghi thao tác. Dữ liệu vẫn giữ trong tienTonTrace.calls().');
  }
__esmLocal108=tienTonTraceUninstall;


  function tienTonTraceSync() {
    const shouldRun=C.enableTienTonTrace && !tienTonState.paused &&
      (tienTonState.manual || tienTonWindow());
    if (shouldRun && !tienTonState.active) tienTonTraceInstall();
    else if (!shouldRun && tienTonState.active) tienTonTraceUninstall();
  }
__esmLocal109=tienTonTraceSync;


  const tienTonTrace={
    start() {
__esmLocal110=__captureESMMethod(this,"start","init");

      tienTonState.manual=true;
      tienTonState.paused=false;
      return tienTonTraceInstall();
    },
    stop() {
__esmLocal111=__captureESMMethod(this,"stop","init");

      tienTonState.manual=false;
      tienTonState.paused=true;
      tienTonTraceUninstall();
    },
    resumeAuto() {
__esmLocal112=__captureESMMethod(this,"resumeAuto","init");

      tienTonState.manual=false;
      tienTonState.paused=false;
      tienTonTraceSync();
    },
    clear() {
__esmLocal113=__captureESMMethod(this,"clear","init");
tienTonState.calls.length=0;},
    calls() {
__esmLocal114=__captureESMMethod(this,"calls","init");
return tienTonState.calls.map(__captureESMFunction((__esmLocal115=(x=>({...x,args:[...x.args]}))),""));},
    status() {
__esmLocal116=__captureESMMethod(this,"status","init");

      const s={
        dangGhi:tienTonState.active,
        trongGio:tienTonWindow(),
        cheDoThuCong:tienTonState.manual,
        tamDung:tienTonState.paused,
        soLenh:tienTonState.calls.length,
        phuongThuc:tienTonState.hooks.map(__captureESMFunction((__esmLocal117=(x=>x.key)),"")),
        scene:scene(),map:mapNow(),job:job?.type||'rảnh'
      };
      console.table([s]);return s;
    }
  };

    
  
  
  
  
  
  const SMELTS = [
    {key:'equip', name:'Trang Bị', event:5081, batchSize:25},
    {key:'holy', name:'Thánh Trang', event:5765, batchSize:15},
    {key:'pet', name:'Thần Thú', event:6297, batchSize:30}
  ];
  /* ---- Luyện/ghép đồ 25 (smelt*) ---- */
  const smeltBackoff={equip:0,holy:0,pet:0};
  const smeltAck={equip:0,holy:0,pet:0};
  const smeltHandlers={};
  let smeltListenersInstalled=false;
  let holyRefreshAt=0;
  let smeltDrainEquip=false; // once >=25 native-eligible items, drain the remainder to zero

  function smeltData() {
    const b=_Ba?._Ic?._aQ?.ins;
    const ui=_ft?._Y4n?.ins;
    const im=_Ba?._MT?.immortalsEquipSb?._Mtt?.ins;
    if (!b || !ui || typeof b.getCanFusionItems!=='function' ||
        typeof b.getAnmlFusions!=='function') return null;
    if (job?.type!=='smelt' && now()>=holyRefreshAt &&
        !ui.isOpened?.(528) && typeof im?._wtt==='function') {
      im._wtt();holyRefreshAt=now()+60000;
    }
    const getList=__captureESMFunction((__esmLocal119=(key=>{
      try {
        const arr=key==='equip'?b.getCanFusionItems():
          key==='pet'?b.getAnmlFusions(850):im?.getSmeltRank?.();
        return Array.isArray(arr)?arr:null;
      } catch(e) { console.warn('Đọc danh sách dung luyện',key,e);return null; }
    })),"getList");
    const e=getList('equip'), h=getList('holy'), p=getList('pet');
    return {b,ui,im,equip:e,holy:h,pet:p,
      counts:{equip:e?.length??null,holy:h?.length??null,pet:p?.length??null},
      free:Number(b.getBagLeftNumById?.(1)),
      threshold:Number(_ft?._gY?.ins?.getCfgById?.(10007)?.[2]?.[0])};
  }
__esmLocal118=smeltData;

  function holyHasGold(x) {
    return Array.isArray(x?.[4]?.[1]) && x[4][1].length>0;
  }
__esmLocal120=holyHasGold;

  function smeltEligible(s,key) {
    const list=s?.[key];
    if (!Array.isArray(list)) return [];
    const guard=W.KVPV_SMELT_GUARD;
    if (typeof guard?.filter!=='function') return [];
    return guard.filter(list).filter(__captureESMFunction((__esmLocal122=(x=>Array.isArray(x) && x[2]!=null &&
      (key!=='holy' || !holyHasGold(x)))),""));
  }
__esmLocal121=smeltEligible;

  function smeltCandidate(s,j) {
    if (!s) return null;
    return SMELTS.find(__captureESMFunction((__esmLocal124=(x=>C.smeltEnabled[x.key] &&
      !blocked('smelt_'+x.key) && now()>=smeltBackoff[x.key] &&
      !(j?.target?.skipped?.[x.key]) &&
      (j?.target?.batchesByTab?.[x.key]??0)<C.smeltMaxBatchesPerTab &&
      (x.key!=='equip' || smeltDrainEquip) &&
      smeltEligible(s,x.key).length>0)),""));
  }
__esmLocal123=smeltCandidate;

  function watchSmeltAcks() {
    if (smeltListenersInstalled) return true;
    const n=typeof _Sa!=='undefined'?_Sa?.notify:null;
    if (!n || typeof n.on!=='function' || typeof n.off!=='function') {
      log('⚠️ Không có notify từ game; tạm bỏ qua dung luyện');
      return false;
    }
    try {
      for (const x of SMELTS) {
        const callback=__captureESMFunction((__esmLocal126=(()=>{smeltAck[x.key]++;})),"callback");
        smeltHandlers[x.key]=callback;
        n.on(x.event,smeltHandlers,callback);
      }
      smeltListenersInstalled=true;
      return true;
    } catch(e) {
      console.warn('Không đăng ký được tín hiệu dung luyện',e);
      unwatchSmeltAcks();return false;
    }
  }
__esmLocal125=watchSmeltAcks;

  function unwatchSmeltAcks() {
    const n=typeof _Sa!=='undefined'?_Sa?.notify:null;
    if (n?.off) for(const x of SMELTS) {
      if(smeltHandlers[x.key]) {
        try {n.off(x.event,smeltHandlers,smeltHandlers[x.key]);} catch(e){}
      }
    }
    for(const k of Object.keys(smeltHandlers)) delete smeltHandlers[k];
    smeltListenersInstalled=false;
  }
__esmLocal127=unwatchSmeltAcks;

  function smeltRequest(key,ids) {
    if (!ids.length) return false;
    if (key==='equip') {
      const rpc=_Ba?._Ic?._oJ?.instance;
      if (typeof rpc?.c2sOneKeyFusion!=='function') return false;
      rpc.c2sOneKeyFusion(ids);
    } else if (key==='holy') {
      const rpc=_Ba?._MT?.immortalsEquipSb?._xtt?.ins;
      if(typeof rpc?.oneKeySmelt!=='function') return false;
      rpc.oneKeySmelt(ids);
    } else if (key==='pet') {
      const rpc=_Ba?._Ol?._C0n?.ins;
      if(typeof rpc?.oneKeyResolve!=='function') return false;
      rpc.oneKeyResolve([ids]);
    } else return false;
    return true;
  }
__esmLocal128=smeltRequest;

  function smeltSkipTab(j,key,msg,delay=C.smeltBackoffMs) {
    smeltBackoff[key]=now()+delay;
    j.target.skipped[key]=true;
    j.step='choosePart';j.at=now();
    j.target.sent=null;
    log('⚠️ '+key+': '+msg+'; hoãn tab, Auto Daily vẫn chạy');
  }
__esmLocal129=smeltSkipTab;


  // ==========================================================
  
  
  // ==========================================================
  /* ---- Hồng Hoang (hong*) ---- */
  function hongMaps() {
    const table = _ft?._po?.ins?._gh;
    if (!table) return [];
    return [...new Set(Object.values(table)
      .filter(__captureESMFunction((__esmLocal131=(row => Array.isArray(row) && Number(row[7]) === 17 && Number(row[0]) > 0)),""))
      .map(__captureESMFunction((__esmLocal132=(row => Number(row[0]))),"")))];
  }
__esmLocal130=hongMaps;

  function hongData() {
    const m = _Ba?._OBt?._WBt?.inst;
    const ui = _ft?._Y4n?.ins;
    const state = boss()?.getCpSceneStateByType?.(17);
    const maps = hongMaps();
    const preset = Number(C.hongHoangMap);
    const map = preset > 0 && maps.includes(preset)
      ? preset : preset === 0 && maps.length === 1 ? maps[0] : null;
    const count = Number(m?.gathCount);
    const max = Number(m?.maxNum);
    return {
      m, ui, state, maps, map, count, max,
      eventOpen: Number(state?.[2]) === 2,
      full: Boolean(m?.getGathCountIsMax?.()),
      xianFa: Number(m?.xFId),
      xianLing: Number(m?.xLId),
      isInside: scene() === 17
    };
  }
__esmLocal133=hongData;

  let hongReason='waiting_window',hongSlot='',hongAttempts=0,hongDoneSlot='';
  function hongSlotKey(){const c=vnClock();const m=c.h*60+c.min;return c.dateKey+'/'+(m<720?'1130':'2045');}
  function startHong() {
    const h = hongData();
    const slot=hongSlotKey();
    if(hongSlot!==slot){hongSlot=slot;hongAttempts=0;}
    if(hongDoneSlot===slot&&!h.isInside){hongReason='done_this_slot';return false;}
    if (!C.enableHongHoang) { hongReason='disabled'; return false; }
    if (blocked('honghoang')) { hongReason='blocked_backoff'; return false; }
    if (!h.m) { hongReason='waiting_native_model'; return false; }
    if (!(Number.isFinite(h.xianFa) && h.xianFa > 0)) { hongReason='waiting_xianfa_chest_id'; return false; }
    if (h.isInside) {
      hongReason='inside_collecting';
      begin('honghoang','collecting', {
        baseline:h.count, lastProgress:now(), lastRetargetAt:0,
        lastRetargetCount:h.count, exitAttempts:0, reentries:0
      });
      log('🎁 Hồng Hoang ưu tiên số 1: chỉ Rương Pháp Thuật');
      return true;
    }
    if (!common()&&!inFarRing()) { hongReason='waiting_common_map'; return false; }
    if (inTeam()) { hongReason='waiting_leave_team'; return false; }
    if (inMission()&&!inFarRing()) { hongReason='waiting_mission_end'; return false; }
    if (!h.eventOpen) { hongReason='waiting_server_open'; return false; }
    if (h.full) { hongDoneSlot=slot;hongReason='done_full'; return false; }
    if (hongAttempts>=4) { hongReason='entry_attempt_limit_slot'; return false; }
    if (!h.map) { hongReason=h.maps.length>1?'waiting_map_choice_ambiguous':'waiting_map_config'; return false; }
    // Do not claim ownership of a job until the verified native entry API exists.
    const enterApi=api();
    if(typeof enterApi?.rqEtScene!=='function'){
      hongReason='native_entry_unavailable';
      log('⚠️ Hồng Hoang: chưa có API vào map; giữ Auto Daily rảnh để thử ở lần sau');
      return false;
    }
    begin('honghoang','entering', {
      map:h.map, baseline:h.count, lastProgress:now(), lastRetargetAt:0,
      lastRetargetCount:h.count, exitAttempts:0, reentries:0
    });
    hongReason='entry_requested';hongAttempts++;
    const sentHong=enterApi.rqEtScene(h.map); if(sentHong===false||sentHong===1){hongReason='native_entry_denied_retry';due.honghoang=now()+5000;finish(false,'Hồng Hoang native chặn vào, thử lại sau 5s');return true;}
    try{window.KVPV?.actions?.recordCall?.({kind:'hong-enter',targetMap:h.map,baseline:h.count});window.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',module:'03-daily-core',reason:'honghoang_entry',target:String(h.map),result:'requested'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
    log('🚀 Hồng Hoang: gửi yêu cầu vào map ' + h.map);
    return true;
  }
__esmLocal134=startHong;

  function followHong(j,t) {
    const h=hongData();
    if (j.step==='entering') {
      if (h.isInside) {
        j.step='collecting'; j.at=t;
        j.target.lastProgress=t;
        log('✅ Đã vào Hồng Hoang');
      } else if (t-j.at > C.hongHoangEnterTimeoutMs) {
        return finish(false,'Hồng Hoang không chuyển cảnh',C.hongHoangRetryMs);
      }
      return;
    }
    if (j.step==='exiting') {
      if (common()) {
        due.honghoang=t+C.hongHoangMs;
        return finish(true,'Đã thoát Hồng Hoang');
      }
      if (t-j.at > 16000 && !j.target.exitAttempts) {
        j.target.exitAttempts=1;
        const exitApi=api();
        if(typeof exitApi?.rqEtScene==='function'){
          exitApi.rqEtScene(0); // existing fallback native call
          try{window.KVPV?.actions?.recordCall?.({kind:'hong-exit'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
        }
        log('🚪 Hồng Hoang: thử yêu cầu Thoát dự phòng');
      }
      if (t-j.at > 45000)
        return finish(false,'Chưa xác nhận thoát Hồng Hoang',C.hongHoangRetryMs);
      return;
    }
    if (!h.isInside) {
      if (common()) {
        const enterApi=api();
        if (h.eventOpen && !h.full && !blocked('honghoang') && !inTeam() && !inMission() &&
            h.map && typeof enterApi?.rqEtScene==='function' &&
            Number(j.target.reentries||0)<2 && t-Number(j.target.lastReentryAt||0)>3000) {
          j.target.reentries=Number(j.target.reentries||0)+1;
          j.target.lastReentryAt=t;j.step='entering';j.at=t;j.target.lastProgress=t;
          enterApi.rqEtScene(h.map);
          try{window.KVPV?.actions?.recordCall?.({kind:'hong-enter',targetMap:h.map,baseline:h.count});window.KVPV_ATTRIBUTION?.record?.({kind:'scene.request',module:'03-daily-core',reason:'honghoang_entry',target:String(h.map),result:'requested'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
          log('🔁 Hồng Hoang: rời map, thử vào lại ('+j.target.reentries+'/2)');
          return;
        }
        return finish(false,'Rời Hồng Hoang trước khi hoàn tất',C.hongHoangRetryMs);
      }
      // Cảnh lạ (server kéo sang mission/PvP/phó bản khác): grace hữu hạn
      // như followVinhDu, hết grace tự bỏ job chuyển việc — không giữ job
      // chết chặn daily/quest-first tới khi người reload.
      j.target.foreignAt=j.target.foreignAt||t;
      if(t-j.target.foreignAt>30000)
        return finish(false,'Hồng Hoang: server chuyển qua cảnh lạ, tự bỏ job chuyển việc',C.hongHoangRetryMs);
      return;
    }
    j.target.foreignAt=0;
    if (h.full || (h.state && !h.eventOpen)) {
      if(h.full)hongDoneSlot=hongSlotKey();
      hongReason=h.full?'done_full_exiting':'window_closed_exiting';
      j.step='exiting'; j.at=t;
      exitDungeon();
      try{window.KVPV?.actions?.recordCall?.({kind:'hong-exit'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
      log(h.full?'🎁 Hồng Hoang đã đủ lượt; Thoát':'⏰ Hết giờ Hồng Hoang; Thoát');
      return;
    }
    if (Number.isFinite(h.count) && h.count!==j.target.baseline) {
      j.target.baseline=h.count; j.target.lastProgress=t;
      j.target.lastRetargetCount=h.count;
      j.target.lastRetargetAt=0;
      log(`🎁 Hồng Hoang ${h.count}/${h.max}`);
    }
    if (t-j.target.lastProgress>C.hongHoangNoProgressMs) {
      j.step='exiting'; j.at=t;
      due.honghoang=t+C.hongHoangRetryMs;
      exitDungeon();
      try{window.KVPV?.actions?.recordCall?.({kind:'hong-exit'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
      log('⚠️ Hồng Hoang không tiến triển 2 phút; Thoát để tránh kẹt');
      return;
    }
    let p=h.ui?.isOpened?.(215)?h.ui.getPanelById?.(215):null;
    if (!p || p.destroyed || !p.parent || typeof p._Igi!=='function') { hongReason='panel_215_unavailable';
      if (h.ui && typeof h.ui.open==='function' &&
          t-(j.target.lastPanelOpenAt||j.at)>=1000) {
        h.ui.open?.(215);
        j.target.lastPanelOpenAt=t;
      }
      return;
    }
    // Native panel chain leak: __et=xLId (2181002 Rương Ngự Thú) restarts
    // itself 100ms after each gather; waiting while gathering loses that
    // race. Sanitize chain/current occ before the gathering wait.
    {
      const gather=_Ba?._K_t?._Z7t?.ins;
      const role=window._C?._Ba?.instance?.getRole?.(gather?.tNpcId);
      const occ=Number(role?.property?.get?.('occ'));
      const verdict=window.KVPV_NO_TOUCH_SCENE?.checkGather?.(occ,role?.property?.get?.('name'));
      if(Number(p.__et)===h.xianLing||occ===h.xianLing||verdict?.blocked){
        const v=verdict?.blocked?verdict:{blocked:true,occ:h.xianLing,system:'ngu_thu',reason:'no_touch_chest_ngu_thu'};
        if(gather?.gathering===true)window.KVPV_NO_TOUCH_SCENE?.interruptGather?.(v,'03-daily-core');
        p.__et=h.xianFa;
        try{window.KVPV_ATTRIBUTION?.record?.({kind:'gather.interrupt',module:'03-daily-core',reason:v.reason,target:String(v.occ??h.xianLing),result:'native_chain_sanitized_to_phap_thuat'});}catch(_){}
        p._Igi.call(p);j.target.lastRetargetAt=t;j.target.lastRetargetCount=h.count;
        log('⛔ Hồng Hoang: ngắt chain Rương Ngự Thú, chuyển Rương Pháp Thuật');
        return;
      }
    }
    if (_Ba?._K_t?._Z7t?.ins?.gathering===true) return;
    if (!j.target.lastRetargetAt ||
        t-j.target.lastRetargetAt>=C.hongHoangRetargetMs) {
      p._Igi.call(p);
      j.target.lastRetargetAt=t;
      j.target.lastRetargetCount=h.count;
      try{window.KVPV?.actions?.recordCall?.({kind:'hong-target',baseline:h.count});window.KVPV_ATTRIBUTION?.record?.({kind:'gather.request',module:'03-daily-core',reason:'honghoang_chest_phap_thuat',target:String(h.xianFa),result:'requested'});}catch(_){__getKVPV12()?.diagnostics?.record?.(_);}
      log(`🎯 Rương Pháp Thuật ${h.count}/${h.max}`);
    }
  }
__esmLocal135=followHong;


  function expData() {
    const m = _Ba?._cm?._vJ?.ins, matcher = _Ba?._cm?._u3t?.ins;
    return m && num(m.remainTimes) && typeof matcher?.creSerAreRoom === 'function'
      ? {n:Number(m.remainTimes), yes:red(53), matcher} : null;
  }
__esmLocal136=expData;

  
  
  
  function tienDuyenData() {
    const m=_Ba?._Yo?.marryCopy?._gOt?.ins;
    const rpc=_Ba?._Yo?.marryCopy?._mOt?.ins;
    const marriage=_Ba?._Yo?._tdt?.instance;
    const ui=_ft?._Y4n?.ins;
    if (!m || !ui || !marriage || typeof marriage.isMarry!=='function') return null;
    const copyTime=m.copyTime;
    const readied=Array.isArray(copyTime) && copyTime.length>0;
    const total=Number(m.maxCopyNum);
    const spent=Number(m.copyFightNum);
    return {
      m,rpc,marriage,ui,readied,
      married:marriage.isMarry()===true,
      total,spent,
      remaining:readied && Number.isFinite(total) && Number.isFinite(spent)
        ? Math.max(0,total-spent) : null,
      merge:m.isCombin===true || m.isCombin===1,
      yes:red(377)
    };
  }
__esmLocal137=tienDuyenData;

  let tienDuyenRefreshAt=0;
  
  
  const td925 = {runs:0, confirmedRuns:0, unverified:0, taskClaims:0, cardClaims:0,
    ringRequests:0, ringConfirmed:0, last:'Chưa chạy', history:[], taskSeen:new Set()};
  const td925Cfg = {
    enableRewards:false, enableRingUpgrade:false, enableCardDaily:false,
    maxRingRequestsPerRun:25, maxTaskClaimsPerRun:8,
    verificationTimeoutMs:23000, ackTimeoutMs:10000
  };
  function td925Log(note){
    td925.last=note;
    td925.history.push({at:new Date().toISOString(),note});
    if(td925.history.length>40)td925.history.shift();
    log('💞 V9.2.5 '+note);
  }
__esmLocal138=td925Log;

  function td925Ring(){
    const model=_Ba?._Yo?.marryRing?._Wo?.ins;
    const rpc=_Ba?._Yo?.marryRing?._gGt?.ins;
    const bag=_Ba?._Ic?._aQ?.ins;
    const cfg=_ft?._gY?.ins?.getCfgById?.(81016);
    const itemId=Number(cfg?.[2]?.[0]);
    const qty=Number(bag?.getItemCountById?.(itemId));
    const lv=Number(model?._level), exp=Number(model?._exp);
    const type=Number(model?._type);
    const feed=_ft?._MWi?.ins;
    const max=Number(feed?.getMaxLvByType?.(type));
    return {model,rpc,itemId,qty,lv,exp,type,max,
      ready:Number.isInteger(itemId)&&itemId>0&&Number.isFinite(qty)&&
       Number.isFinite(lv)&&Number.isFinite(exp)&&Number.isFinite(max)&&max>0&&
       !!model&&typeof rpc?.AddMarryRingExp==='function',
      can:!!model?.checkRingUPRP?.()};
  }
__esmLocal139=td925Ring;

  function td925Tasks(){
    const model=_Ba?._Yo?.marryTask?._eOt?.ins;
    const rpc=_Ba?._Yo?.marryTask?._fOt?.ins;
    const rows=[...(model?.getTask?.(1)||[]),...(model?.getTask?.(2)||[])];
    return {model,rpc,ready:!!model&&Array.isArray(model?.getTask?.(1))&&Array.isArray(model?.getTask?.(2)),
      eligible:rows.filter(__captureESMFunction((__esmLocal141=(r=>Array.isArray(r)&&r[3]===1&&Number.isInteger(Number(r[0])))),""))
        .map(__captureESMFunction((__esmLocal142=(r=>Number(r[0]))),""))};
  }
__esmLocal140=td925Tasks;

  function td925Card(){
    const m=_Ba?._Yo?.marryCard?._YGt?.ins;
    const rpc=_Ba?._Yo?.marryCard?._QGt?.ins;
    return {m,rpc,available:Number(m?.marryRewardItemState)===1&&
      Number(m?.marryRewardState)===1};
  }
__esmLocal143=td925Card;

  function td925Status(){
    const s=tienDuyenData(),r=td925Ring(),ts=td925Tasks(),c=td925Card();
    const out={version:'9.2.5',actor:String(_Ba?._rJ?._O$?.ins?.actorId||''),
      inDungeon:scene()===36||mapNow()===2381,
      copyUsed:s?.spent??null,copyRemaining:s?.remaining??null,married:s?.married??null,
      activeJob:job?.type==='tienduyen'?job.step:null,
      confirmedRuns:td925.confirmedRuns,unverifiedRuns:td925.unverified,
      taskClaims:td925.taskClaims,cardClaims:td925.cardClaims,
      ringRequests:td925.ringRequests,ringConfirmed:td925.ringConfirmed,
      ringLevel:r.lv,ringExp:r.exp,ringItems:r.qty,
      readyMarriageTasks:ts.eligible,cardRewardReady:c.available,
      last:td925.last};
    console.table([out]);return out;
  }
__esmLocal144=td925Status;

  /* ---- Tiên Duyên 925 (td925* / TienDuyen) ---- */
  function startTienDuyen(s) {
    if (!s) {
      if(td925.last==='Chưa chạy')td925.last='Chờ dữ liệu Tiên Duyên từ client';
      return false;
    }
    if (!s.readied) {
      if (now()>=tienDuyenRefreshAt) {
        s.rpc?.GetMarryCopyTimes?.();
        tienDuyenRefreshAt=now()+8000; 
      }
      return false;
    }
    if (!(s.remaining>0) || !s.married) {
      if(td925.last==='Chưa chạy')td925.last=!s.married?'Chưa Kết Duyên':'Không còn lượt Tiên Duyên';
      return false;
    }
    if (C.tienDuyenNoMerge && s.merge) {
      log('⚠️ Tiên Duyên đang bật Gộp lượt, không dùng cả hai lượt');
      return false;
    }
    const nav=_Ba?._xf?._Kf?.instance;
    const direct = typeof nav?.openPanelByPanelId==='function';
    const viaEntry = typeof nav?.openPanelByEnterId==='function';
    const viaUI = typeof s.ui.open==='function';
    // Use the first confirmed native path; don't demand unrelated UI methods.
    if (!direct && !viaEntry && !viaUI) {
      td925Log('Không tìm thấy đường mở Nhẫn Cưới (616/316)');
      return false;
    }
    begin('tienduyen',viaEntry&&!direct&&!viaUI?'routeMenu':'routeRing',{
      before:s.spent,route:'Nhẫn Cưới → Phó Bản → Khiêu chiến',routeFallback:false,
      entryOnly:viaEntry&&!direct&&!viaUI
    });
    if(direct) nav.openPanelByPanelId(616);
    else if(viaUI) s.ui.open(616);
    else nav.openPanelByEnterId(316);
    td925Log(`Còn ${s.remaining}/${s.total} lượt; đang mở Nhẫn Cưới qua đường native`);
    return true;
  }
__esmLocal145=startTienDuyen;

  function followTienDuyen(j,t) {
    const s=tienDuyenData();
    if (!s) return finish(false,'Không đọc được Tiên Duyên',8000);
    const nav=_Ba?._xf?._Kf?.instance;
    const dialog=__captureESMFunction((__esmLocal147=(()=>s.ui.isOpened?.(628) ? s.ui.getDialogById?.(628) : null)),"dialog");

    
    
    if (['routeMenu','routeRing','routeDungeon','routeChallenge'].includes(j.step) &&
        dialog()?.parent && typeof dialog()?._tYi==='function') {
      j.step='routeChallenge'; j.at=t;
    }

    if (j.step==='routeMenu') {
      if (t-j.at>15000) return finish(false,'Không mở được mục Tiên Duyên',8000);
      // Wait for the native menu to expose Ring; avoid repeatedly reopening it.
      if (typeof nav?.openPanelByPanelId==='function') nav.openPanelByPanelId(616);
      else if (typeof s.ui.open==='function') s.ui.open(616);
      else if (!s.ui.getPanelById?.(616)?.parent) return;
      j.step='routeRing';j.at=t;
      log('💞 Tiên Duyên → Nhẫn Cưới (616)');
      return;
    }
    if (j.step==='routeRing') {
      if (t-j.at>15000) return finish(false,'Không tải được Nhẫn Cưới (616)',8000);
      const ring=s.ui.getPanelById?.(616);
      if (!ring || ring.destroyed || !ring.parent || typeof ring._jWi!=='function') {
        
        if (!j.target.routeFallback && t-j.at>1000) {
          j.target.routeFallback=true;
          if(typeof nav?.openPanelByEnterId==='function')nav.openPanelByEnterId(316);
          if(typeof nav?.openPanelByPanelId==='function')nav.openPanelByPanelId(616);
          else s.ui.open?.(616);
          td925Log('Thử đường dự phòng mở Nhẫn Cưới');
        }
        return;
      }
      
      ring._jWi.call(ring);
      j.step='routeDungeon';j.at=t;
      log('💞 Nhẫn Cưới → Phó Bản Tiên Duyên (628)');
      return;
    }
    if (j.step==='routeDungeon') {
      if (t-j.at>15000) return finish(false,'Dialog Tiên Duyên không xuất hiện',8000);
      const p=dialog();
      if (!p || p.destroyed || !p.parent || typeof p._tYi!=='function') return;
      j.step='routeChallenge';j.at=t;
      return;
    }
    if (j.step==='routeChallenge') {
      const p=dialog();
      if (!p || p.destroyed || !p.parent || typeof p._tYi!=='function') {
        if (t-j.at>12000) return finish(false,'Nút Khiêu chiến không tải',8000);
        return;
      }
      if (!(s.remaining>0)) return finish(false,'Tiên Duyên hết lượt',300000);
      if (!s.married) return finish(false,'Chưa Kết Duyên - tránh phí Nguyên Bảo',600000);
      if (C.tienDuyenNoMerge && (s.merge || p.ckBox?.selected===true))
        return finish(false,'Đang bật gộp lượt, không tự khiêu chiến',300000);
      
      
      j.step='entering';j.at=t;
      p._tYi.call(p);
      log(`💞 Đã bấm Khiêu chiến Tiên Duyên, còn ${s.remaining} lượt trước khi vào`);
      return;
    }
    if (j.step==='entering') {
      if (!common()) {
        if (scene()===36 || mapNow()===2381) {
          j.step='fighting';j.at=t;
          log('✅ Đã vào phó bản Tiên Duyên, để game tự chiến đấu');
          return;
        }
        return finish(false,'Chuyển sang bản đồ khác, không can thiệp',180000);
      }
      if (t-j.at>C.enterTimeoutMs)
        return finish(false,'Khiêu chiến không chuyển cảnh sau 45 giây',180000);
      return;
    }
    if (j.step==='fighting') {
      if (common()) {
        j.step='verifyServer';j.at=t;
        j.target.verifyReqAt=0;j.target.verifyN=0;
        td925.runs++;
        td925Log('Đã về bản đồ thường; cần server xác nhận lượt phó bản.');
        return;
      }
      if (t-j.at>C.tienDuyenBattleTimeoutMs)
        return finish(false,'Tiên Duyên quá 20 phút, không tự Thoát để tránh mất thưởng',300000);
      return;
    }
    if(j.step==='verifyServer'){
      if(!common()){
        // Cảnh lạ không được chặn timeout xác nhận: hết hạn tự bỏ job.
        if(t-j.at>td925Cfg.verificationTimeoutMs){
          td925.unverified++;
          return finish(false,'Chưa xác nhận phó bản hoàn thành trên server (cảnh lạ)',300000);
        }
        return;
      }
      const before=j.target.before==null ? NaN : Number(j.target.before);
      
      if(Number.isFinite(before)&&s.readied&&s.spent>before){
        td925.confirmedRuns++;
        td925Log('Server đã trừ '+(s.spent-before)+' lượt. Quà trận đấu do game phân phối.');
        j.step='rewardRefresh';j.at=t;j.target.post={
          taskSent:new Set(),tasksClaimed:0,ringSent:0,cardSent:false,
          taskFetch:false,cardFetch:false,ringFetch:false};
        return;
      }
      if(!j.target.verifyReqAt || t-j.target.verifyReqAt>=1500){
        if(j.target.verifyN<3 && typeof s.rpc?.GetMarryCopyTimes==='function'){
          s.rpc.GetMarryCopyTimes();j.target.verifyN++;j.target.verifyReqAt=t;
        }
      }
      if(t-j.at>td925Cfg.verificationTimeoutMs){
        td925.unverified++;
        td925Log('Không xác nhận được lượt server; KHÔNG coi là thắng hoặc nâng cấp theo trận.');
        return finish(false,'Chưa xác nhận phó bản hoàn thành trên server',300000);
      }
      return;
    }
    
    if(['rewardRefresh','rewardTasks','rewardTaskWait','rewardCard','rewardCardWait',
        'ringReady','ringWait'].includes(j.step) && !common()){
      // Bước nhận quà chỉ chạy ở common scene; cảnh lạ quá grace 30s thì
      // tự bỏ job chuyển việc thay vì giữ job vô hạn.
      j.target.foreignAt=j.target.foreignAt||t;
      if(t-j.target.foreignAt>30000)
        return finish(false,'Tiên Duyên: cảnh lạ khi nhận quà, tự bỏ job chuyển việc',300000);
      return;
    }
    if(j.target)j.target.foreignAt=0;
    if(j.step==='rewardRefresh'){
      if(!td925Cfg.enableRewards){j.step='ringReady';j.at=t;return;}
      const ts=td925Tasks(),card=td925Card();
      if(!j.target.post.taskFetch && typeof ts.rpc?.GetMarryTaskInfo==='function'){
        ts.rpc.GetMarryTaskInfo();j.target.post.taskFetch=true;
      }
      if(!j.target.post.cardFetch && typeof card.rpc?.GetMarryRewardCardInfo==='function'){
        card.rpc.GetMarryRewardCardInfo();j.target.post.cardFetch=true;
      }
      j.step='rewardTasks';j.at=t;return;
    }
    if(j.step==='rewardTasks'){
      const p=j.target.post;
      const ts=td925Tasks();
      const next=ts.eligible.find(__captureESMFunction((__esmLocal148=(id=>!p.taskSent.has(id)&&!td925.taskSeen.has(vnTime().key+':'+id))),""));
      if(next!==undefined && p.tasksClaimed<td925Cfg.maxTaskClaimsPerRun &&
         typeof ts.rpc?.GetMarryTaskReward==='function'){
        p.taskSent.add(next);td925.taskSeen.add(vnTime().key+':'+next);p.tasksClaimed++;
        p.taskRefreshAt=0;
        p.pendingTaskId=next;p.pendingTaskAt=t;
        ts.rpc.GetMarryTaskReward(next);
        td925Log('Đã gửi yêu cầu nhận quà nhiệm vụ Tiên Duyên '+next+', đang đợi server.');
        j.step='rewardTaskWait';j.at=t;return;
      }
      j.step='rewardCard';j.at=t;return;
    }
    if(j.step==='rewardTaskWait'){
      const p=j.target.post,ts=td925Tasks();
      if(ts.ready&&!ts.eligible.includes(p.pendingTaskId)){
        td925.taskClaims++;
        td925Log('Server đã cập nhật trạng thái quà nhiệm vụ '+p.pendingTaskId+'.');
        j.step='rewardTasks';j.at=t;return;
      }
      if(t-j.at>2200 && !p.taskRefreshAt &&
         typeof ts.rpc?.GetMarryTaskInfo==='function'){
        ts.rpc.GetMarryTaskInfo();p.taskRefreshAt=t;
      }
      if(t-j.at>td925Cfg.ackTimeoutMs){
        td925Log('Chưa xác nhận quà '+p.pendingTaskId+'; không gửi lại, sang bước kế tiếp.');
        j.step='rewardCard';j.at=t;
      }
      return;
    }
    if(j.step==='rewardCard'){
      const p=j.target.post,card=td925Card();
      if(td925Cfg.enableCardDaily && !p.cardSent&&card.available &&
         typeof card.rpc?.GetMarryRewardCardReward==='function'){
        p.cardSent=true;
        card.rpc.GetMarryRewardCardReward();
        td925Log('Gửi yêu cầu quà Cây Tiền ĐÃ KÍCH HOẠT (không mua thẻ).');
        j.step='rewardCardWait';j.at=t;return;
      }
      j.step='ringReady';j.at=t;return;
    }
    if(j.step==='rewardCardWait'){
      if(Number(td925Card().m?.marryRewardItemState)===2){
        td925.cardClaims++;
        td925Log('Server xác nhận đã nhận quà Cây Tiền.');
        j.step='ringReady';j.at=t;return;
      }
      if(t-j.at>td925Cfg.ackTimeoutMs){
        td925Log('Chưa thấy xác nhận Cây Tiền; không yêu cầu lần hai.');
        j.step='ringReady';j.at=t;
      }
      return;
    }
    if(j.step==='ringReady'){
      if(!td925Cfg.enableRingUpgrade){
        due.tienduyen=t;
        return finish(true,'Phó bản được ghi nhận, đã quét quà; tắt nâng Nhẫn',0);
      }
      const p=j.target.post,r=td925Ring();
      if(!s.married || !r.ready || !r.can || r.qty<=0 || r.lv>=r.max ||
          p.ringSent>=td925Cfg.maxRingRequestsPerRun){
        td925Log('Kết thúc: quà đã quét, Nhẫn Cưới Lv'+(r.lv??'?')+
          ', nguyên liệu '+(Number.isFinite(r.qty)?r.qty:'?')+'.');
        due.tienduyen=t;
        return finish(true,'Tiên Duyên có xác nhận lượt; hậu kỳ Nhẫn Cưới hoàn tất',0);
      }
      
      if(!p.ringFetch){
        p.ringFetch=true;
        r.rpc.GetMarryRingInfo?.();j.at=t;return;
      }
      const latest=td925Ring();
      if(!latest.ready||!latest.can||latest.qty<=0||latest.lv>=latest.max){
        j.at=t;return;
      }
      p.ringBefore={lv:latest.lv,exp:latest.exp,qty:latest.qty};
      p.ringSent++;td925.ringRequests++;
      latest.rpc.AddMarryRingExp();
      td925Log('Nâng Nhẫn Cưới lần '+p.ringSent+' bằng vật liệu '+latest.itemId+'.');
      j.step='ringWait';j.at=t;return;
    }
    if(j.step==='ringWait'){
      const p=j.target.post,r=td925Ring(),b=p.ringBefore;
      if(r.ready && (r.qty<b.qty || r.lv>b.lv || r.exp!==b.exp)){
        td925.ringConfirmed++;
        td925Log('Nâng Nhẫn được xác nhận: Lv'+b.lv+' → '+r.lv+', vật liệu '+b.qty+' → '+r.qty+'.');
        j.step='ringReady';j.at=t;p.ringFetch=true;return;
      }
      if(t-j.at>1500 && !p.ringVerifyAt && typeof r.rpc?.GetMarryRingInfo==='function'){
        r.rpc.GetMarryRingInfo();p.ringVerifyAt=t;
      }
      if(t-j.at>td925Cfg.ackTimeoutMs){
        td925Log('Không thấy phản hồi nâng Nhẫn; dừng KHÔNG gửi trùng.');
        due.tienduyen=t+300000;
        return finish(false,'Nâng Nhẫn không có ACK; giữ nguyên an toàn',300000);
      }
    }
  }
__esmLocal146=followTienDuyen;

  
  
  
  
  /* ---- Thủy Tinh (crystal*) ---- */
  function crystalData() {
    const m=_Ba?._n4t?._t4t?.ins;
    const rpc=_Ba?._n4t?._oun?.ins;
    const party=_Ba?._cm?._q3t?.ins;
    const rooms=_Ba?._cm?._u3t?.ins;
    const ui=_ft?._Y4n?.ins;
    if (!m || !rpc || !party || !rooms || !ui) return null;
    const pane=ui.isOpened?.(1291) ? ui.getPanelById?.(1291) : null;
    const raw=Number(pane?._Qh);
    const tabIndex=Number(pane?._FSn?.selIdx);
    const selected=Number.isInteger(raw)&&raw>=1&&raw<=5 ? raw :
      Number.isInteger(tabIndex)&&tabIndex>=0&&tabIndex<5 ? tabIndex+1 : null;
    const maxIndex=Number(_Ba?._Lk?._yQ?.instance?.openMaxIndex);
    const unlocked=Number.isInteger(maxIndex) && maxIndex>=0 && maxIndex<5 ? maxIndex+1 : null;
    const configured=Number(C.crystalDifficulty);
    const difficulty=configured>=1 && configured<=5 ? configured : selected;
    const members=party.getHasTeamByType?.(6) ? (party.getTeamAllMembers?.()||[]).length : 0;
    return {
      m,rpc,party,rooms,ui,pane,
      remaining:Number(m.remainTimes),
      mark:red(627),
      merge:m.isCombin===true || m.isCombin===1,
      autoTower:m.autoTower===1 || m.autoTower===true,
      difficulty,unlocked,
      team6:!!party.getHasTeamByType?.(6),
      otherTeam:!!party.getHasTeams?.()&&!party.getHasTeamByType?.(6),
      members,
      memberIds:party.getHasTeamByType?.(6)
        ? (party.getTeamAllMembers?.()||[]).map(__captureESMFunction((__esmLocal150=(x=>String(x?.[0]??''))),"")):[],
      leader:party.isLeader===true,
      inBattle:scene()===53
    };
  }
__esmLocal149=crystalData;


  function startCrystal(inside=false) {
    if (!C.enableCrystal || blocked('crystal')) return false;
    const r=crystalData();
    if (!r) return false;
    if (inside && r.inBattle) {
      begin('crystal','fighting',{ownTeam:false, fromInside:true, result:null,
        lastWave:0, warned:false});
      log('💎 Tiếp quản trận Thủ Hộ Thủy Tinh đang diễn ra');
      return true;
    }
    if (inside && r.team6) {
      begin('crystal','waitingTeam',{ownTeam:false, fromInside:true,
        difficulty:Number(r.party.roomMapLv)||null, startSent:false});
      log('👥 Tiếp quản phòng Thủ Hộ Thủy Tinh hiện có');
      return true;
    }
    const crystalMainId=String(C.tinhThanMainId||C.crystalLeaderId||'');
    const crystalCloneId=String(C.tinhThanCloneId||C.crystalCloneIds?.[0]||'');
    const crystalActorId=String(_Ba?._rJ?._O$?.ins?.actorId??'');
    if (crystalActorId===crystalCloneId && crystalActorId!==crystalMainId) {
      if (!common() || r.otherTeam || r.team6) return false;
      const inbox=r.party.getAskLs?.(_Ba?._cm?.TeamTypeToFuncId?.[6]);
      const invite=Array.isArray(inbox)?inbox.find(x=>Array.isArray(x)&&Number(x[1])===6&&String(x[5])===crystalMainId&&Number(x[4])===3):null;
      if (!invite || typeof r.rooms.agrInviUSARoom!=='function') return false;
      begin('crystal','waitingTeam',{ownTeam:false, fromInvite:true, difficulty:3, startSent:false});
      r.rooms.agrInviUSARoom([6,invite[2],invite[4]]);
      log('👥 Acc phụ nhận lời mời Thủ Hộ Thủy Tinh Chu Tước Cảnh từ acc chính');
      return true;
    }
    if (crystalMainId && crystalActorId!==crystalMainId) return false;
    if (!common() || r.otherTeam || r.team6 ||
        !Number.isFinite(r.remaining) || r.remaining<=0 ||
        !r.mark || (C.crystalNoMerge && r.merge)) return false;
    
    
    if (_Ba?._cm?._vJ?.ins) _Ba._cm._vJ.ins.autoStart=false;
    begin('crystal','opening',{ownTeam:false, startSent:false, lastWave:0, result:null});
    if (!r.ui.isOpened?.(1291)) r.ui.open(1291);
    log('💎 Mở Thủ Hộ Thủy Tinh, kiểm tra tầng và số lượt');
    return true;
  }
__esmLocal151=startCrystal;


  function crystalLeaveOwnTeam(j,r) {
    
    if (!j.target.ownTeam || !r.team6) return;
    if (typeof r.rooms.exitSerAreRoom==='function') {
      r.rooms.exitSerAreRoom([6]);
      log('👥 Rời phòng Auto tự tạo để không khóa các nhiệm vụ khác');
    }
  }
__esmLocal152=crystalLeaveOwnTeam;


  function followCrystal(j,t) {
    const r=crystalData();
    if (!r) return finish(false,'Thiếu dữ liệu Thủ Hộ Thủy Tinh',C.crystalCooldownMs);
    const k=j.target;

    if (j.step==='opening') {
      if (t-j.at>18000) return finish(false,'Mở phó bản quá 18 giây',C.crystalCooldownMs);
      if (!r.ui.isOpened?.(1291)||!r.pane||r.pane.destroyed||!r.pane.parent) return;
      if (!Number.isFinite(r.remaining)||r.remaining<=0) return finish(false,'Thủ Hộ Thủy Tinh hết lượt',C.crystalCooldownMs);
      if (C.crystalNoMerge && (r.merge || r.pane.ckBox?.selected===true))
        return finish(false,'Đang gộp lượt; không tự tiêu nhiều lượt',C.crystalCooldownMs);
      if (!r.difficulty || (r.unlocked && r.difficulty>r.unlocked))
        return finish(false,'Chưa xác nhận độ khó đã mở',C.crystalCooldownMs);
      if (typeof r.rooms.creSerAreRoom!=='function') return finish(false,'Thiếu lệnh tạo phòng',C.crystalCooldownMs);
      k.difficulty=r.difficulty;
      j.step='creating';j.at=t;
      
      r.rooms.creSerAreRoom([6,'Tên Phòng',2702,k.difficulty,0,0,0,1,false,false]);
      log('👥 Tạo phòng Thủ Hộ Thủy Tinh tầng '+k.difficulty);
      return;
    }
    if (j.step==='creating') {
      if (r.inBattle) {j.step='fighting';j.at=t;return;}
      if (r.team6) {
        k.ownTeam=true;j.step='waitingTeam';j.at=t;
        log('👥 Đã có phòng, đang chờ đủ '+C.crystalMinPlayers+' người');
        return;
      }
      if (t-j.at>25000) return finish(false,'Server chưa xác nhận tạo phòng',C.crystalCooldownMs);
      return;
    }
    if (j.step==='waitingTeam') {
      if (r.inBattle) {j.step='fighting';j.at=t;return;}
      if (!r.team6) return finish(false,'Đã rời phòng Thủ Hộ Thủy Tinh',C.crystalCooldownMs);
      if (r.remaining<=0) {crystalLeaveOwnTeam(j,r);return finish(false,'Đã hết lượt',C.crystalCooldownMs);}
      const crystalMainId=String(C.tinhThanMainId||C.crystalLeaderId||'');
      const crystalCloneId=String(C.tinhThanCloneId||C.crystalCloneIds?.[0]||'');
      if (r.leader && crystalCloneId && !(r.memberIds||[]).includes(crystalCloneId) &&
          t-(k.inviteAt||0)>=3000 && typeof r.rooms.inviUserSARoom==='function') {
        k.inviteAt=t;
        r.rooms.inviUserSARoom([6,0,[Number(crystalCloneId)]]);
        log('👥 Acc chính mời acc phụ vào Thủ Hộ Thủy Tinh Chu Tước Cảnh');
      }
      const requiredIds=[String(C.crystalLeaderId),...(C.crystalCloneIds||[]).map(String)];
      const currentIds=r.memberIds||[];
      const exactTeam=requiredIds.length===4 && new Set(requiredIds).size===4 &&
        currentIds.length===4 && new Set(currentIds).size===4 &&
        requiredIds.every(__captureESMFunction((__esmLocal154=(id=>currentIds.includes(id))),"")) &&
        currentIds.every(__captureESMFunction((__esmLocal155=(id=>requiredIds.includes(id))),""));
      
      if (r.members>=Math.max(1,Math.min(4,Number(C.crystalMinPlayers)||4)) &&
          r.leader && (!C.crystalRequireExactTeam || exactTeam)) {
        if (!k.startSent && typeof r.rooms.startTeamBossCopy==='function') {
          k.startSent=true;
          j.step='entering';j.at=t;
          r.rooms.startTeamBossCopy([6]);
          log('🚀 Thủ Hộ Thủy Tinh đủ '+r.members+' người → Bắt đầu ngay');
        }
        return;
      }
      if (t-j.at>C.crystalTeamWaitMs) {
        const missing=(C.crystalCloneIds||[]).map(String).filter(__captureESMFunction((__esmLocal156=(id=>!(r.memberIds||[]).includes(id))),""));
        crystalLeaveOwnTeam(j,r);
        return finish(false,'Chua du 4 clone; thieu '+missing.join(', ')+
          '; doi acc clone du cap roi thu lai',C.crystalCooldownMs);
      }
      return;
    }
    if (j.step==='entering') {
      if (r.inBattle) {j.step='fighting';j.at=t;log('💎 Đã vào trận, ưu tiên bảo vệ thủy tinh');return;}
      if (t-j.at>C.crystalStartTimeoutMs) {
        crystalLeaveOwnTeam(j,r);
        return finish(false,'Bắt đầu trận quá thời gian',C.crystalCooldownMs);
      }
      return;
    }
    if (j.step==='fighting') {
      if (r.inBattle) {
        if (C.crystalAutoTower && !r.autoTower &&
            t-(k.lastAutoTowerAt||0)>=30000 &&
            typeof r.rpc.setTrigramCopyAutoTower==='function') {
          k.lastAutoTowerAt=t;
          r.rpc.setTrigramCopyAutoTower(1);
          log('🏰 Bật tự đặt tháp của game');
        }
        const wave=Number(r.m.curWare);
        if (Number.isFinite(wave) && wave!==k.lastWave) {
          k.lastWave=wave;
          log('🌊 Thủ Hộ Thủy Tinh đợt '+wave);
        }
        const resultPanel=r.ui.isOpened?.(1293) ? r.ui.getDialogById?.(1293) : null;
        if (resultPanel && !resultPanel.destroyed) {
          k.result=resultPanel.winImg?.visible===true?'win':
            resultPanel.loseImg?.visible===true?'lose':'unknown';
          j.step='result';j.at=t;
          log('🏁 Thủ Hộ Thủy Tinh: '+k.result+', chuẩn bị đóng kết quả');
          return;
        }
        if (!k.warned && t-j.started>C.crystalBattleWarnMs) {
          k.warned=true;log('⚠️ Trận quá 30 phút; không cưỡng bức Thoát để tránh mất thưởng');
        }
        return;
      }
      if (common()) {
        due.crystal=t+C.crystalCooldownMs;
        return finish(k.result==='win',k.result==='win'?'Đã thắng Thủ Hộ Thủy Tinh':'Đã rời trận (chưa thấy kết quả thắng)',C.crystalCooldownMs);
      }
      return;
    }
    if (j.step==='result') {
      if (common()) {
        due.crystal=t+C.crystalCooldownMs;
        return finish(k.result==='win','Thủ Hộ Thủy Tinh '+(k.result||'unknown'),C.crystalCooldownMs);
      }
      const p=r.ui.isOpened?.(1293) ? r.ui.getDialogById?.(1293) : null;
      if (p && t-j.at>=3500 && typeof p.close==='function') {
        j.step='exiting';j.at=t;
        p.close(); 
        log('🚪 Đã đóng bảng kết quả, chờ về cảnh thường');
      } else if (!p && t-j.at>=12000) {
        j.step='exiting';j.at=t;
      }
      return;
    }
    if (j.step==='exiting') {
      if (common()) {
        due.crystal=t+C.crystalCooldownMs;
        return finish(k.result==='win','Thủ Hộ Thủy Tinh xong; '+(k.result||'chưa xác nhận'),C.crystalCooldownMs);
      }
      if (t-j.at>50000) return finish(false,'Chưa thấy về cảnh thường; không gửi lệnh Thoát trùng',C.crystalCooldownMs);
    }
  }
__esmLocal153=followCrystal;


  function thanThuData() {
    const m = _Ba?._dP?._P5t?.ins, cf = _ft?._gci?.ins;
    if (!m || typeof m.getSingleLiveAndFollow !== 'function' ||
        typeof cf?.getSingleInfo !== 'function') return null;
    const tab = m.getTabData?.()?.find(__captureESMFunction((__esmLocal158=(x => Number(x.type) === 48)),""));
    const rows = m.getSingleBossInfoArr?.() || [];
    
    
    const all = Array.isArray(rows) ? rows.map(__captureESMFunction((__esmLocal159=(x => ({
      area:x?.[0], id:x?.[1], rawState:x?.[2]
    }))),"")).filter(__captureESMFunction((__esmLocal160=(x => x.area != null && x.id != null)),"")) : [];
    const valid3 = all.length === 3 &&
      new Set(all.map(__captureESMFunction((__esmLocal161=(x => String(x.area))),""))).size === 3;
    const t = all.find(__captureESMFunction((__esmLocal162=(x =>
      m.getSingleLiveAndFollow(x.area) &&
      num(cf.getSingleInfo(x.id)?.[0]))),""));
    return {m, tab, t, cf, all, valid3, yes:red(561)};
  }
__esmLocal157=thanThuData;

  function nhomData() {
    const m = boss(), cfgs = _ft?._pat?.ins?.cfgs, role = _Ba?._rJ?._O$?.ins;
    const n = m?.getBsTimesBySceneType?.(4)?.[2];
    if (!m || !Array.isArray(cfgs) || !role || !num(n)) return null;
    const t = cfgs.slice(1).find(__captureESMFunction((__esmLocal164=(x => Array.isArray(x) &&
      num(x[0]) && num(x[1]) && num(x[2]) &&
      Number(role.level) >= Number(x[4]) && Number(role.eraLevel) >= Number(x[3]) &&
      m.getFlowBsById?.(x[2])?.[1] && alive(bossFlag(x[2])))),""));
    return {n:Number(n), t, yes:red(36)};
  }
__esmLocal163=nhomData;

  function manData() {
    const m = _Ba?._Fvt?._Evt?.inst, cf = _ft?._TZ?.ins;
    if (!m || typeof m.getMaxCCEnter !== 'function' || !cf) return null;
    const grade = m.getMaxCCEnter();
    const row = grade >= 0 ? cf.getCfgsByGrade?.(grade, 0) : null;
    const rows = grade >= 0 ? cf.getBossInfoByGrade?.(grade) : null;
    if (!row || !Array.isArray(rows)) return null;
    const map = Number(row[0]), layer = Number(row[1]);
    const ids = rows.map(__captureESMFunction((__esmLocal166=(x => x?.[3])),"")).filter(__captureESMFunction((__esmLocal167=(x => x != null)),""));
    return {m, grade, map, layer, ids,
      type:Number(_ft?._po?.ins?.getCfgById?.(map)?.[7]),
      strength:Number(m.stength), autoItem:m._bollZD === true || m._bollZD === 1,
      yes:red(44)};
  }
__esmLocal165=manData;

  function yeuData() {
    const m = boss(), role = _Ba?._rJ?._O$?.ins, cf = _ft?._$st?.ins?.cfgs;
    if (!m || !role || !Array.isArray(cf)) return null;
    const remain = m.getBsTimesBySceneType?.(10)?.[2];
    if (!num(remain)) return null;
    const era = Number(role.eraLevel);
    const ts = cf.filter(__captureESMFunction((__esmLocal169=(x => Array.isArray(x) && Array.isArray(x[3]) &&
      era >= Number(x[3][0]) && era <= Number(x[3][1]) &&
      Number(_ft?._po?.ins?.getCfgById?.(x[0])?.[7]) === 10 && alive(bossFlag(x[2])))),""));
    return {n:Number(remain), t:ts.at(-1)};
  }
__esmLocal168=yeuData;

  function timedData(kind) {
    const m = boss();
    const type = kind === 'tientuyen' ? [21,68] : [44];
    const states = type.map(__captureESMFunction((__esmLocal171=(x => m?.getCpSceneStateByType?.(x))),""));
    const open = states.find(__captureESMFunction((__esmLocal172=(x => x && Number(x[2]) === 2)),""));
    const ready = states.find(__captureESMFunction((__esmLocal173=(x => x && Number(x[2]) === 2 && Boolean(x[7]))),""));
    return {open:!!open, ready:!!ready,
      map:kind === 'tientuyen' ? (ready === states[1] ? 2152 : 2151) : 2164};
  }
__esmLocal170=timedData;
  // Abigail 2026-12-25: frontline rewards sit on the server unclaimed;
  // stone ids in the reward table are not client stones and must not
  // lock entry/sweep. Bag guards protect stones once received.
  function frontlineRewardBlocked(){return false;}



  
  /* ---- Tổ đội / sao (team* / star*) ---- */
  const team={mode:'idle',pending:null,nextList:0,readyAt:0,created:false,approved:false,handled:null,
    cloneAt:0,shareAt:0,firstAt:0,publicCount:0,cloneSeen:false,leaderConfirmed:false,
    cloneInvites:0,lastTeamId:null,notice:''};
  let oldAlert=null, newAlert=null;
  function starRefs() {
    const star=_Ba?._MT?.the_secret_of_the_stars;
    const model=star?._Gvt?.instance, party=star?._jvt?.ins;
    const ui=_ft?._Y4n?.ins, cfg=_ft?._xat?.ins;
    return model && party && ui && cfg ? {model,party,ui,cfg} : null;
  }
__esmLocal174=starRefs;

  function starRows(r,type,layer,line) {
    if (!num(type) || !num(layer) || !num(line)) return [];
    const rows=r.cfg.getBossInfosByTypeAndLayer?.(type,layer);
    return Array.isArray(rows) ? rows.filter(__captureESMFunction((__esmLocal176=(x=>Array.isArray(x) && x[5] && x[4]!=null)),"")).map(__captureESMFunction((__esmLocal177=(x=>({
      raw:x,id:x[4], flag:r.model.getBossInfo?.(x[0],x[2],line,x[4])?.[2]?.[0]
    }))),"")) : [];
  }
__esmLocal175=starRows;

  function teamReset() {
    team.mode='idle';team.pending=null;team.nextList=0;team.readyAt=0;
    team.created=false;team.approved=false;team.handled=null;
    team.cloneAt=0;team.shareAt=0;team.firstAt=0;team.publicCount=0;
    team.cloneSeen=false;team.leaderConfirmed=false;team.cloneInvites=0;
    team.lastTeamId=null;team.notice='';
  }
__esmLocal178=teamReset;

  const normalize=__captureESMFunction((__esmLocal179=(x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase())),"normalize");
  function isTeamPrompt(txt) {
    const s=normalize(txt);
    return s.includes('to doi khieu chien') &&
      (s.includes('dong y xin vao') || s.includes('co moi nguoi khac vao'));
  }
__esmLocal180=isTeamPrompt;

  function hookTeamAlerts() {
    const a=_ft?._iZ;
    if (!a || newAlert || typeof a.alert!=='function') return;
    oldAlert=a.alert;
    newAlert=__captureESMFunction((__esmLocal182=(function(title,content,handlers) {
      const eligible=job?.type==='tinhthan' && scene()===34 && !C.autoTeam && isTeamPrompt(content);
      if (eligible) {
        const h=handlers?.[0];
        const members=Number(starRefs()?.model?.teamLength)||0;
        if (members===0 && typeof h?.run==='function') {
          h.run();log('👥 Đã Đồng ý lời mời Tinh Thần');return;
        }
      }
      return oldAlert.apply(this,arguments);
    })),"newAlert");
    a.alert=newAlert;
  }
__esmLocal181=hookTeamAlerts;

  function unhookTeamAlerts() {
    const a=_ft?._iZ;
    if (a && newAlert && a.alert===newAlert) a.alert=oldAlert;
    newAlert=null;oldAlert=null;
  }
__esmLocal183=unhookTeamAlerts;

  function existingTeamPrompt(r) {
    const ui=r.ui,p=ui.isOpened?.(12)?ui.getPanelById?.(12):null;
    if (!p || p.destroyed || p===team.handled) return;
    const txt=p.contentTxt?.innerHTML||p.contentTxt?.text||p.content||'';
    if (!isTeamPrompt(txt) || C.autoTeam) return;
    const count=Number(r.model.teamLength)||0;
    if (count>0) return; 
    if (typeof p._aBn==='function') {
      team.handled=p;
      p._aBn();
      log('👥 Đã bấm Đồng ý tổ đội đang hiện');
    }
  }
__esmLocal184=existingTeamPrompt;

  function teamMembers(r) {
    const ids=new Set();
    for(const x of r?.model?.teamPlayerData||[]) {
      if(Array.isArray(x)&&x[0]!=null&&String(x[0])!=='0')ids.add(String(x[0]));
    }
    return ids;
  }
__esmLocal185=teamMembers;

  function teamLeader(r) {
    
    const mine=String(_ot?.ins?.actorId||'');
    const a=r?.model?.teamPlayerData;
    if(!Array.isArray(a))return false;
    return a.some(__captureESMFunction((__esmLocal187=(x=>Array.isArray(x)&&String(x[0])===mine&&Number(x[7])===1)),""));
  }
__esmLocal186=teamLeader;

  function teamTick(r,t) {
    if(!C.autoTeam || !C.enableTinhThan || scene()!==34)return;
    if(__getKVPV1()?.ownsBossTeams?.()===true){team.mode='private_team_module';return;}
    const party=r.party;
    const n=Number(r.model.teamLength)||0;
    const ids=teamMembers(r);
    const clone=String(C.tinhThanCloneId||'').trim();
    team.cloneSeen=clone!==''&&ids.has(clone);
    const leader=teamLeader(r);
    team.leaderConfirmed=leader;
    if(!team.firstAt)team.firstAt=t;
    if(n>0) {
      team.mode=leader?'leader_team':'member_team';
      team.pending=null;
      if(!leader)return; 
      
      if(C.autoApproveTeam && !team.approved &&
          Number(r.model.autoAgreeApplyStarsSecretTeam)!==1 &&
          typeof party.setAutoAgreeApplyStarsSecretTeam==='function') {
        party.setAutoAgreeApplyStarsSecretTeam(1);
        team.approved=true;
        log('👥 Tinh Than: bat duyet nguoi xin vao doi');
        return;
      }
      if(n>=4)return;
      
      if(clone && !team.cloneSeen && t-team.cloneAt>=C.tinhThanInviteCloneMs &&
          typeof party.InvitePlayerStarsSecretTeam==='function') {
        party.InvitePlayerStarsSecretTeam([clone]);
        team.cloneAt=t;
        team.cloneInvites++;
        log('👥 Tinh Than: moi clone '+clone+' (#'+team.cloneInvites+')');
        return;
      }
      
      
      const publicReady=team.cloneSeen || t-team.firstAt>=C.tinhThanFirstPublicDelayMs;
      if(publicReady && C.tinhThanPublicMaxPerVisit>team.publicCount &&
          t-team.shareAt>=C.tinhThanPublicInviteMs &&
          typeof party.sendInviteChatInfo==='function') {
        
        if(Number(r.model.coolTime)===30) {
          party.sendInviteChatInfo();
          r.model.clearLoop?.();
          r.model.startCoolLoop?.();
          team.shareAt=t; team.publicCount++;
          log('📣 Tinh Than: da gui loi moi qua Tam Gioi (#'+team.publicCount+')');
        }
      }
      return;
    }
    if(team.pending) {
      const since=t-team.pending.at;
      if(since<120000)return;
      
      team.notice='Tao doi chua co ACK sau 120s';
      team.pending=null;team.mode='cooldown';team.nextList=t+120000;
      return;
    }
    if(t<team.nextList)return;
    
    if(typeof party.CreateStarsSecretTeam==='function') {
      party.CreateStarsSecretTeam();
      team.created=true;
      team.pending={action:'create',at:t};team.mode='creating';
      team.nextList=t+120000;
      log('👥 Tinh Than: tao doi rieng cho main + 1 clone + Tam Gioi');
    }
  }
__esmLocal188=teamTick;

  function bossPair(){
    const accounts=window.KVPV_TEAM_COORDINATOR?.status?.()?.accounts??[];
    const mine=String(window.__KVPV_OWN_ACTOR_ID||'');
    const peers=accounts.filter(a=>String(a?.actor)!==mine&&/^[1-9]\d{4,24}$/.test(String(a?.actor??'')));
    const role=String((window.KVPV_DESKTOP_CONTROL?.statusLite?.()??window.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();
    const self=accounts.find(a=>String(a?.actor)===mine);
    const myPower=Number(self?.power)||Number(_Ba?._qo?._Ro?.ins?.fight)||0;
    const clone=peers.find(a=>a?.role==='clone')||(peers.length===1?peers[0]:null);
    const bothOnline=!!clone;
    const leader=role==='main'||(role!=='clone'&&bothOnline&&myPower>=Number(clone?.power||0));
    return {bothOnline,leader,cloneId:clone?String(clone.actor):'',role};
  }
  function startStar() {
    const pair=bossPair();
    if(!pair.bothOnline){team.mode='waiting_both_accounts_online';return false;}
    if(!pair.leader){team.mode='clone_waiting_main_invite';return false;}
    const r=starRefs();
    if(r?.model)observeEntryQuota(2371,{remaining:Number(r.model.strengthvalue),source:'tinh_than_strengthvalue'});
    if (!r || !num(r.model.strengthvalue) || Number(r.model.strengthvalue)<=0 ||
       r.model.auto===true || r.model.auto===1) return false;
    begin('tinhthan','opening',{});teamReset();
    if (!r.ui.isOpened?.(605)) r.ui.open(605);
    log('🌟 Mở Tinh Thần tầng 5');return true;
  }
__esmLocal189=startStar;

  function adoptStar() {
    if (!C.enableTinhThan || scene()!==34) return false;
    const r=starRefs();if (!r) return false;
    const type=Number(r.model.curBossTypeScene),layer=Number(r.model.curBosslayerScene),
      line=Number(r.model.curlineScene);
    const rows=starRows(r,type,layer,line);
    const wantedTier=Number(job?.target?.tier)||Number(C.tinhThanTang);
    const valid=type===wantedTier && line>0 && rows.length>0 &&
      rows.every(__captureESMFunction((__esmLocal191=(x=>alive(x.flag)||dead(x.flag))),""));
    begin('tinhthan',valid?'fighting':'team_only',{
      type,layer,line,rows:valid?rows.map(__captureESMFunction((__esmLocal192=(x=>x.raw)),"")):[],selected:null,lastSelect:0
    });teamReset();
    log('🌟 Tiếp quản Tinh Thần (tổ đội tự động)');return true;
  }
__esmLocal190=adoptStar;

  function starHighestUnlocked(p) {
    const list=p?._wWn;
    if (!list || !Array.isArray(list.arrs) || typeof p._CJ!=='function') return Number(C.tinhThanTang)||0;
    for (let tier=Math.min(list.arrs.length,starTierCap||list.arrs.length); tier>=1; tier--) {
      try { const unlocked=p._CJ(tier); if (unlocked===true || unlocked===1) return tier; } catch (_) {__getKVPV12()?.diagnostics?.record?.(_);}
    }
    return Number(C.tinhThanTang)||0;
  }
__esmLocal193=starHighestUnlocked;

  function followStar(j,t) {
    const r=starRefs();
    if (!r) return finish(false,'Không tải được Tinh Thần',8000);
    if (j.step==='opening') {
      if (t-j.at>20000) return finish(false,'Mở Tinh Thần quá giờ',8000);
      const p=r.ui.isOpened?.(605)?r.ui.getPanelById?.(605):null;
      if (!p || p.destroyed || !p.parent) return;
      const type=Number(p._bvt),layer=Number(p._wvt),line=Number(p._Tvt);
      const targetTier=starHighestUnlocked(p);
      j.target.tier=targetTier;
      if (type!==targetTier) {
        
        
        const idx=targetTier-1, list=p._wWn;
        if (!j.target.tierChangeAttempted && list && Array.isArray(list.arrs) &&
            idx>=0 && idx<list.arrs.length && typeof p._CJ==='function' &&
            typeof p._gRn==='function') {
          let unlocked=false;
          try{unlocked=p._CJ(targetTier)===true;}catch(e){
            log('🌟 Chưa đọc được điều kiện mở Tinh Thần: '+String(e));
          }
          if(unlocked){
            j.target.tierChangeAttempted=true;
            try{
              list.selIdx=idx;p._gRn.call(p);
              log('🌟 Tinh Thần: chọn tầng cao nhất đã mở ('+targetTier+') bằng nút native');
              return; 
            }catch(e){
              r.ui.close?.(605);
              return finish(false,'Lỗi chuyển loại Tinh Thần: '+String(e),15000);
            }
          }
        }
        if (t-j.started<8000)return;
        r.ui.close?.(605);
        return finish(false,'Không chọn được tầng Tinh Thần cao nhất đã mở ('+targetTier+')',15000);
      }
      if (!num(line) || line<1) {
        if (!j.target.lineRefreshAttempted && typeof p._GQn==='function') {
          j.target.lineRefreshAttempted=true;p._GQn.call(p);
        }
        if(t-j.started<8000)return;
        r.ui.close?.(605);return finish(false,'Không có kênh Tinh Thần hợp lệ',15000);
      }
      if (Number(r.model.strengthvalue)<=0 || r.model.auto===1 || r.model.auto===true) {
        r.ui.close?.(605);return finish(false,'Hết Nguyên Lực hoặc bật tự dùng thuốc',8000);
      }
      const rows=starRows(r,type,layer,line);
      if (!rows.length || !rows.some(__captureESMFunction((__esmLocal195=(x=>alive(x.flag))),"")) ||
          rows.some(__captureESMFunction((__esmLocal196=(x=>!alive(x.flag)&&!dead(x.flag))),""))) {
        
        if(t-j.started<8000)return;
        r.ui.close?.(605);return finish(false,'Tinh Thần không có boss sống/đã đồng bộ',15000);
      }
      if (typeof p._SKi!=='function') return finish(false,'Không tìm thấy nút Đến',8000);
      j.target={type,layer,line,rows:rows.map(__captureESMFunction((__esmLocal197=(x=>x.raw)),"")),selected:null,lastSelect:0};
      p._SKi();j.step='entering';j.at=t;log('🌟 Đang vào Tinh Thần');return;
    }
    if (j.step==='entering') {
      if (scene()===34) {j.step='fighting';j.at=t;teamReset();}
      else if (t-j.at>C.enterTimeoutMs) return finish(false,'Không vào được Tinh Thần',15000);
      return;
    }
    if (common()) {
      teamReset();due.tinhthan=t+Math.max(C.tinhThanMs,j.step==='exiting'?C.tinhThanMs:600000);starFightSince=0;
      return finish(j.step==='exiting','Đã rời Tinh Thần');
    }
    if (scene()!==34) {if(!j.target.foreignAt)j.target.foreignAt=t;else if(t-j.target.foreignAt>30000)return finish(false,'Tinh Thần bị kéo sang cảnh lạ, tự bỏ job',60000);return;}
    if(j.target.foreignAt)j.target.foreignAt=0;
    teamTick(r,t);
    if (j.step==='team_only') {if(t-j.at>180000){exitDungeon();j.step='exiting';j.at=t;log('🌟 Tinh Thần team_only quá 180s, tự thoát');}return;}
    if (j.step==='exiting') {
      if (t-j.at>45000) return finish(false,'Thoát Tinh Thần quá thời gian',300000);
      return;
    }
    const bs=(j.target.rows||[]).map(__captureESMFunction((__esmLocal198=(x=>({
      id:x[4],flag:r.model.getBossInfo?.(x[0],x[2],j.target.line,x[4])?.[2]?.[0]
    }))),""));
    if (!bs.length || bs.some(__captureESMFunction((__esmLocal199=(x=>!alive(x.flag)&&!dead(x.flag))),""))) return;
    const live=bs.find(__captureESMFunction((__esmLocal200=(x=>alive(x.flag))),""));
    if (live) {
      if(!starFightSince)starFightSince=t;
      if(t-starFightSince>180000){starTierCap=Math.max(1,(Number(j.target.type)||1)-1);starFightSince=0;due.tinhthan=t+600000;exitDungeon();j.step='exiting';j.at=t;log('🌟 Tinh Thần kẹt boss >180s, hạ tầng tối đa '+starTierCap+' và backoff 10 phút');return;}
      
      
      j.deadAt=0;
      const m=_Ba?._Fvt?._Evt?.inst;
      if ((j.target.selected!==live.id || t-j.target.lastSelect>=15000) &&
          typeof m?.setSelTarget==='function') {
        m.setSelTarget(live.id,true);j.target.selected=live.id;j.target.lastSelect=t;
        log('🌟 Tinh Thần đánh boss '+live.id+' | Đội '+(r.model.teamLength||0));
      }
      return;
    }
    starFightSince=0;
    if (!j.deadAt) {j.deadAt=t;return;}
    if (t-j.deadAt<C.deadConfirmMs) return;
    exitDungeon();j.step='exiting';j.at=t;log('🚪 Thoát Tinh Thần sau khi hết boss');
  }
__esmLocal194=followStar;



  // =============================================================
  
  // Client: _ft._NZ.ins (item_compose), bag _Ba._Ic._aQ.ins.
  
  
  
  const composeState = {
    watcher: false, ack:0, lastResult:null,
    success:{stone:0, props:0}, fail:0,
    blockedRecipes:new Map(), lastRecipe:0, lastReason:'',
    onAck:null
  };
  /* ---- Ghép trang bị (compose*) ---- */
  function composeBag() {
    const b=_Ba?._Ic?._aQ?.ins;
    return !!b?.isBagInited &&
      typeof b.getItemCountById==='function' &&
      typeof b.getItemsById==='function' ? b:null;
  }
__esmLocal201=composeBag;

  function composeRecipes() {
    let rows=null;
    try {
      const cfg=_ft?._NZ?.ins;
      if (typeof cfg?.getComposeCfgByTclass==='function') {
        rows=[...(cfg.getComposeCfgByTclass(1)||[]),
              ...(cfg.getComposeCfgByTclass(2)||[])];
      }
    } catch(e){console.warn('[GHÉP] Không đọc được cfg model:',e);}
    if (!Array.isArray(rows) || !rows.length) {
      try { rows=_Sa?.getCfg?.('item_compose'); } catch(e) {__getKVPV12()?.diagnostics?.record?.(e);return [];}
    }
    return Array.isArray(rows)?rows.filter(__captureESMFunction((__esmLocal203=(x=>Array.isArray(x))),"")):[];
  }
__esmLocal202=composeRecipes;

  function composeCandidates() {
    const b=composeBag();
    if(!b) return [];
    const t=now(),out=[];
    const protectedIds=new Set(C.composeProtectedItems.map(Number));
    const excluded=new Set(C.composeExcludedRecipes.map(Number));
    const seen=new Set();
    for (const r of composeRecipes()) {
      const id=Number(r?.[0]),result=Number(r?.[1]);
      const kind=Number(r?.[3]?.[0]);
      if (!Number.isSafeInteger(id) || id<=0 || seen.has(id) ||
          ![1,2].includes(kind) ||
          (kind===1&&!C.composeStone) || (kind===2&&!C.composeProps) ||
          !Number.isSafeInteger(result) || result<=0 ||
          excluded.has(id) || (composeState.blockedRecipes.get(id)||0)>t) continue;
      seen.add(id);
      const materials=r[6];
      if (!Array.isArray(materials) || materials.length<1 ||
          materials.length>4) continue;
      let possible=Infinity,good=true;
      const uidList=[],matIds=[];
      for (const mat of materials) {
        const itemId=Number(mat?.[0]),need=Number(mat?.[1]);
        if(!Number.isSafeInteger(itemId)||itemId<=0||
           !Number.isSafeInteger(need)||need<=0||
           protectedIds.has(itemId)||matIds.includes(itemId)) {
          good=false;break;
        }
        const reserve=Math.max(0,Number(C.composeKeepByItemId[itemId])||0);
        const have=Number(b.getItemCountById(itemId));
        const entries=b.getItemsById(itemId);
        if(!Number.isFinite(have)||have-reserve<need ||
           !Array.isArray(entries)||!entries.length ||
           entries[0]?.[2]==null) {good=false;break;}
        const firstStack=Number(entries[0]?.[1]);
        const amount=Math.min(Math.floor((have-reserve)/need),
          Math.floor(firstStack/need));
        if(amount<1){good=false;break;}
        possible=Math.min(possible,amount);
        uidList.push(entries[0][2]);
        matIds.push(itemId);
      }
      if(!good || !Number.isFinite(possible)||possible<1)continue;
      out.push({id,result,kind,qty:Math.min(possible,
        Math.max(1,Math.floor(Number(C.composeMaxPerRecipe)||1))),
        uidList,matIds});
    }
    
    return out.sort(__captureESMFunction((__esmLocal205=((a,b)=>a.kind-b.kind || a.id-b.id)),""));
  }
__esmLocal204=composeCandidates;

  function composeAckHandler() {
    const val=_Ba?._Zgt?._n6t?.ins?.ComposeReply;
    composeState.ack++;
    composeState.lastResult=Array.isArray(val)?Number(val[0]):null;
  }
__esmLocal206=composeAckHandler;

  function watchComposeAcks() {
    if(composeState.watcher)return true;
    const n=typeof _Sa!=='undefined'?_Sa?.notify:null;
    if(!n?.on||!n?.off)return false;
    try {
      composeState.onAck=composeAckHandler;
      n.on(5225,composeState,composeAckHandler);
      composeState.watcher=true;return true;
    }catch(e){console.warn('[GHÉP] Không cài được nhận phản hồi:',e);return false;}
  }
__esmLocal207=watchComposeAcks;

  function unwatchComposeAcks() {
    if(composeState.watcher)try{
      _Sa.notify.off(5225,composeState,composeState.onAck);
    }catch(e){}
    composeState.watcher=false;composeState.onAck=null;
  }
__esmLocal208=unwatchComposeAcks;

  function startCompose() {
    if(!composeState.watcher || !composeBag())return false;
    if(!_Ba?._$a?.SceneUtil?.isCommonScene || inTeam() || inMission())return false;
    const ui=_ft?._Y4n?.ins;
    
    if([76,108,528,1688].some(__captureESMFunction((__esmLocal210=(id=>ui?.isOpened?.(id))),"")))return false;
    if(!composeCandidates().length)return false;
    begin('compose','select',{count:0, sent:null, tried:new Set()});
    log('💎 Bắt đầu ghép Đá Hồn và Đạo Cụ khi đang rảnh');
    return true;
  }
__esmLocal209=startCompose;

  function followCompose(j,t) {
    if(t-j.started>C.composeRunTimeoutMs ||
       j.target.count>=C.composeMaxBatchesPerRun) {
      due.compose=t+C.composeCheckMs;
      return finish(true,'Kết thúc đợt ghép, tiếp tục công việc khác');
    }
    if(j.step==='select') {
      
      if(!common()||inTeam()||inMission())return finish(false,'Không còn ở cảnh rảnh');
      const r=composeCandidates().find(__captureESMFunction((__esmLocal212=(x=>!j.target.tried.has(x.id))),""));
      if(!r) {
        due.compose=t+C.composeCheckMs;
        return finish(true,'Đã ghép hết công thức đủ nguyên liệu trong đợt này');
      }
      if(typeof _v==='undefined' || typeof _v?.ins?.send!=='function') {
        return finish(false,'Không tìm thấy hàm gửi gốc của game',C.composeNoAckBackoffMs);
      }
      const before=composeState.ack;
      j.target.sent={...r,before,at:t};
      j.target.tried.add(r.id);
      j.step='waiting';j.at=t;
      composeState.lastRecipe=r.id;
      
      _v.ins.send('TdKp',[r.id,r.uidList,r.qty,0]);
      log('💎 Ghép '+(r.kind===1?'Đá Hồn':'Đạo Cụ')+' recipe '+r.id+' x'+r.qty);
      return;
    }
    if(j.step==='waiting') {
      const s=j.target.sent;
      if(composeState.ack>s.before) {
        if(composeState.lastResult===0) {
          composeState.success[s.kind===1?'stone':'props']+=s.qty;
          j.target.count++;
          
          j.step='select'; j.at=t;
          due.compose=t+C.composeCheckMs;
          log('✅ Ghép '+(s.kind===1?'Đá Hồn':'Đạo Cụ')+' thành công x'+s.qty);
          return;
        }
        composeState.fail++;
        composeState.blockedRecipes.set(s.id,t+C.composeFailedRecipeBackoffMs);
        composeState.lastReason='Server trả mã lỗi '+String(composeState.lastResult);
        j.step='select';j.at=t;
        log('⚠️ Bỏ qua công thức '+s.id+': '+composeState.lastReason);
        return;
      }
      if(t-s.at>=C.composeAckTimeoutMs) {
        composeState.fail++;
        composeState.lastReason='Không có ACK 5225; KHÔNG gửi trùng';
        composeState.blockedRecipes.set(s.id,t+C.composeNoAckBackoffMs);
        due.compose=t+C.composeNoAckBackoffMs;
        return finish(false,'Ghép không có phản hồi, hoãn 15 phút',C.composeNoAckBackoffMs);
      }
    }
  }
__esmLocal211=followCompose;

  function composeStatus() {
    const ready=composeCandidates();
    const out={dangChay:job?.type==='compose',
      daGhepDa:composeState.success.stone,daGhepDaoCu:composeState.success.props,
      soLoi:composeState.fail,choPhanHoi:composeState.watcher,
      congThucCoTheGhep:ready.length,
      daCon:ready.filter(__captureESMFunction((__esmLocal214=(x=>x.kind===1)),"")).length,
      daoCuCon:ready.filter(__captureESMFunction((__esmLocal215=(x=>x.kind===2)),"")).length,
      congThucCuoi:composeState.lastRecipe,loiCuoi:composeState.lastReason,
      sapKiemTra:new Date(Math.max(now(),due.compose)).toLocaleTimeString('vi-VN')};
    console.table([out]);return out;
  }
__esmLocal213=composeStatus;

  function composePreview(limit=20) {
    const rows=composeCandidates().slice(0,Math.min(100,Math.max(1,Number(limit)||20)))
      .map(__captureESMFunction((__esmLocal217=(x=>({Nhom:x.kind===1?'Đá Hồn':'Đạo Cụ',congThuc:x.id,
        sanPham:x.result,soLuong:x.qty,nguyenLieu:x.matIds.join(',')}))),""));
    console.table(rows);return rows;
  }
__esmLocal216=composePreview;



  // =============================================================
  // TUYET HOC / PHAP THUAT - GOC GAME: P_SpellsView (panel 43)
  // UI "Tang nhanh" => _Ba._Jtt._unt.ins.addSkillLevelOfAll()
  // Server: TdKP; model up => TqNo => notify 5213.
  // Redpoint 19, chi chi tai nguyen 90530001 co san.
  // =============================================================
  /* ---- Tuyệt Học (tuyetHoc*) ---- */
  const tuyetHocState={requests:0,success:0,failed:0,acks:0,last:'-',lastAt:0,watching:false,onAck:null};
  const tuyetHocModel=__captureESMFunction((__esmLocal218=(()=>_Ba?._Jtt?._ant?.ins)),"tuyetHocModel");
  const tuyetHocRpc=__captureESMFunction((__esmLocal219=(()=>_Ba?._Jtt?._unt?.ins)),"tuyetHocRpc");
  function tuyetHocData(refresh=false) {
    const m=tuyetHocModel(), list=m?.spcialSkills;
    const max=Number(m?.maxlv);
    if(!Array.isArray(list)||!list.length||!Number.isFinite(max)||max<1 ||
       typeof m?.checkLvUp!=='function')return null;
    
    if(refresh && typeof m.checkRP==='function')try{m.checkRP();}catch(e){__getKVPV12()?.diagnostics?.record?.(e);}
    let can=false;
    for(let i=0;i<list.length;i++){
      const lv=Number(list[i]?.[1]);
      if(Number.isFinite(lv) && lv<max && m.checkLvUp(i)===true){can=true;break;}
    }
    const sig=JSON.stringify(list.map(__captureESMFunction((__esmLocal221=(a=>[a?.[0],a?.[1]])),"")));
    return {m,can,max,red:red(19),sig,count:list.length,
      currency:Number(_Ba?._rJ?._O$?.ins?.getMoneyById?.(90530001))};
  }
__esmLocal220=tuyetHocData;

  function tuyetHocAck() {tuyetHocState.acks++;}
__esmLocal222=tuyetHocAck;

  function watchTuyetHocAcks() {
    if(tuyetHocState.watching)return true;
    if(typeof _Sa==='undefined'||!_Sa?.notify?.on)return false;
    try {
      tuyetHocState.onAck=tuyetHocAck;
      _Sa.notify.on(5213,tuyetHocState,tuyetHocAck);
      tuyetHocState.watching=true;
      return true;
    }catch(e){console.warn('[TUYỆT HỌC] Không thể theo dõi cập nhật kỹ năng:',e);return false;}
  }
__esmLocal223=watchTuyetHocAcks;

  function unwatchTuyetHocAcks() {
    if(tuyetHocState.watching)try{
      _Sa.notify.off(5213,tuyetHocState,tuyetHocState.onAck);
    }catch(e){}
    tuyetHocState.watching=false;
    tuyetHocState.onAck=null;
  }
__esmLocal224=unwatchTuyetHocAcks;

  function startTuyetHoc() {
    if(!C.enableTuyetHoc || !common() || inTeam() || inMission())return false;
    const d=tuyetHocData(true);
    
    if(!d||!d.red||!d.can||typeof tuyetHocRpc()?.addSkillLevelOfAll!=='function')return false;
    begin('tuyethoc','send',{sent:0,pending:null});
    log('📘 Có dấu đỏ Tuyệt Học: Tăng nhanh bằng tài nguyên có sẵn');
    return true;
  }
__esmLocal225=startTuyetHoc;

  function followTuyetHoc(j,t) {
    if(!C.enableTuyetHoc || !common() || inTeam() || inMission()) {
      due.tuyethoc=t+C.tuyetHocCheckMs;
      return finish(false,'Tuyệt Học: tạm dừng vì bận hoạt động khác');
    }
    if(t-j.started>=C.tuyetHocMaxRunMs ||
       j.target.sent>=C.tuyetHocMaxRequestsPerRun && j.step!=='waiting') {
      due.tuyethoc=t+C.tuyetHocCheckMs;
      return finish(true,'Hết hạn đợt Tăng nhanh; quay lại train / nhiệm vụ');
    }
    if(j.step==='send') {
      if(t-j.at<C.tuyetHocBetweenRequestsMs)return;
      const d=tuyetHocData(true);
      if(!d||!d.red||!d.can){
        due.tuyethoc=t+C.tuyetHocCheckMs;
        return finish(true,'Không còn dấu đỏ / hết điều kiện nâng Tuyệt Học');
      }
      const rpc=tuyetHocRpc();
      if(typeof rpc?.addSkillLevelOfAll!=='function'){
        due.tuyethoc=t+C.tuyetHocNoAckBackoffMs;
        return finish(false,'Không tìm thấy lệnh gốc Tăng nhanh',C.tuyetHocNoAckBackoffMs);
      }
      j.target.pending={sig:d.sig,at:t,ack:tuyetHocState.acks};
      j.target.sent++;
      j.step='waiting';j.at=t;
      tuyetHocState.requests++;
      tuyetHocState.lastAt=t;
      
      
      rpc.addSkillLevelOfAll();
      log('📘 Tuyệt Học Tăng nhanh '+j.target.sent+'/'+C.tuyetHocMaxRequestsPerRun+'; chờ server cập nhật cấp');
      return;
    }
    if(j.step==='waiting'){
      const d=tuyetHocData(false), p=j.target.pending;
      if(d && d.sig!==p.sig){
        tuyetHocState.success++;
        tuyetHocState.last='Server cập nhật cấp Tuyệt Học';
        j.target.pending=null;
        j.step='send';j.at=t;
        return;
      }
      if(t-p.at>=C.tuyetHocAckTimeoutMs){
        tuyetHocState.failed++;
        tuyetHocState.last='Hết thời gian chờ cấp cập nhật; tạm hoãn, KHÔNG gửi lặp';
        due.tuyethoc=t+C.tuyetHocNoAckBackoffMs;
        return finish(false,tuyetHocState.last,C.tuyetHocNoAckBackoffMs);
      }
    }
  }
__esmLocal226=followTuyetHoc;

  function tuyetHocStatus(){
    const d=tuyetHocData(false);
    const v={bat:C.enableTuyetHoc,red19:d?.red??false,
      duDieuKien:d?.can??false,soKyNang:d?.count??0,giaiHan:d?.max??null,
      taiNguyen:d?.currency??null,daGui:tuyetHocState.requests,
      daCapNhat:tuyetHocState.success,loi:tuyetHocState.failed,
      dangNang:job?.type==='tuyethoc',lanTrongDot:job?.type==='tuyethoc'?job.target.sent:0,
      ghiChu:tuyetHocState.last};
    console.table([v]);return v;
  }
__esmLocal227=tuyetHocStatus;


  let sceneLeaseClaimAt=0;
  /* ---- Điều phối job: begin/finish/enter, redDot, dispatch, follow, tick ---- */
  function claimSceneLease(){
    // Daily/quest P1 must pull the bot off world-map training: farm
    // (12-basic-outside, rank 40) yields on a scene lease holder, but
    // daily never claimed one, so only quickState job visibility
    // preempted farm. Claim on begin, renew throttled, release on finish.
    const t=now();if(t-sceneLeaseClaimAt<60000)return;sceneLeaseClaimAt=t;
    try{window.KVPV_BOT_MANAGER?.acquire?.('scene','03-daily-core.js',180000);}catch(e){}
  }
  function staleTimedJob(j,t){
    if(!TIMED_SLOTS[j.type])return false; // slot+grace passed = stale; a stuck exiting job must not block the next timed event for 2h
    const minute=Number(vnTime()?.hour)*60+Number(vnTime()?.minute);
    return !TIMED_SLOTS[j.type].some(([a,b])=>minute>=a-15&&minute<b+15);
  }
  function releaseStaleJob(){
    if(!job)return;
    const vnHour=Number(vnTime()?.hour);
    if(staleTimedJob(job,now()))finish(false,'job timed quá slot + ân hạn, tự nhả');
    else if(!TIMED_JOB_TYPES.includes(job.type)&&!BOSS_JOB_TYPES.includes(job.type)&&Number.isFinite(vnHour)&&(vnHour<5||vnHour>=17))
      finish(false,'ngoài cửa sổ 05-17h, nhả job untimed tới sáng');
  }
  const TIMED_SLOTS={tientuyen:[[720,745],[1290,1320]],lanhdia:[[750,765]],daotri:[[1140,1170]],vinhdu:[[1185,1200]],tula:[[1230,1245]],dinhcao:[[1260,1290]],honghoang:[[690,720],[1245,1260]]};
  const TIMED_JOB_TYPES=['tientuyen','lanhdia','daotri','vinhdu','tula','dinhcao','honghoang'];
  const BOSS_JOB_TYPES=['tinhthan','bossnhom','manhoang','yeuvuong','thanthu'];
  function begin(type, step, target={}) {
    const vnHour=Number(vnTime()?.hour);
    if(!TIMED_JOB_TYPES.includes(type)&&!BOSS_JOB_TYPES.includes(type)&&Number.isFinite(vnHour)&&(vnHour<5||vnHour>=17))return false;
    if(TIMED_SLOTS[type]){const c=vnClock(),minute=c.h*60+c.min+c.sec/60;if(TIMED_SLOTS[type].some(([a,b])=>minute>=a&&minute<b&&b-minute<2))return false;}
    job = {type, step, target, at:now(), started:now(), deadAt:0};
    window.KVPV?.core?.scene?.acquire?.('daily',type);
    sceneLeaseClaimAt=0;claimSceneLease();
    return true;
  }
__esmLocal228=begin;

  function finish(ok, msg, blockFor=0) {
    const k = job?.type || '?';
    if(/tự nhả|nhả job/.test(msg))ghostReleases++;
    if(k==='daotri')unwatchDaoFishAck();
    syncCompletedDay();
    if (ok) completed[k] = (completed[k] || 0) + 1;
    if(job&&!/tự nhả|nhả job/.test(msg)){const p=successRate.get(k),v=ok?1:0;successRate.set(k,p?{rate:p.rate*0.8+v*0.2,n:p.n+1}:{rate:v,n:1});}
    if(job?.started&&!/tự nhả|nhả job/.test(msg)){const d=now()-job.started;if(d>=1000&&d<=7200000){const p=learnedDuration.get(k);learnedDuration.set(k,p?{ms:Math.round(p.ms*0.65+d*0.35),n:p.n+1}:{ms:d,n:1});}}
    if (blockFor) blocks[k] = now() + blockFor;
    log(`${ok ? '✅' : '⚠️'} ${k}: ${msg}`);
    job = null;
    window.KVPV?.core?.scene?.release?.('daily',k);
    try{window.KVPV_BOT_MANAGER?.release?.('scene','03-daily-core.js');}catch(e){}
    const safelyBackInTown = ok && common() && !inMission() && !inTeam();
    // V8.6.28: fast next task ONLY when server scene is already confirmed safe.
    // Failure or uncertain scene transitions retain the previous 4s barrier.
    idleUntil = now() + (safelyBackInTown ?
      Math.max(0,Number(C.postJobSuccessCooldownMs)||0) : 600);
    
  }
__esmLocal229=finish;

  function blocked(k) { return now() < (blocks[k] || 0); }
__esmLocal230=blocked;

  function startSmelt(s) {
    if (!s || !smeltListenersInstalled) return false;
    
    
    if ([76,108,528,1688].some(__captureESMFunction((__esmLocal232=(id=>s.ui.isOpened?.(id))),""))) return false;
    // Do not start for 1..24 items. Once started, finish even the last partial batch.
    const eligibleCount=smeltEligible(s,'equip').length;
    if (!smeltDrainEquip && eligibleCount>=25 && C.smeltEnabled.equip) smeltDrainEquip=true;
    if (!smeltCandidate(s)) {
      if (eligibleCount===0) smeltDrainEquip=false;
      return false;
    }
    begin('smelt','choosePart',{
      sent:null,batches:0,batchesByTab:{equip:0,holy:0,pet:0},
      skipped:{equip:false,holy:false,pet:false}
    });
    log('🔥 Dung luyện trang bị: >=25 món hợp lệ bắt đầu, sau đó xử lý hết món còn lại; ACK từng lô');
    return true;
  }
__esmLocal231=startSmelt;

  function enter(type, target, call) {
    if(!begin(type,'entering',target))return false;
    call();
    log(`⚔️ Gửi yêu cầu vào ${type}`);
    return true;
  }
__esmLocal233=enter;


  
  // starting the general daily scheduler.
  const redDotNextAt={36:0,37:0,44:0,377:0};
  function redDotDispatch(id) {
    // Actor/halt gate: never dispatch boss entry for another actor or while
    // universally halted (03 previously relied on init-time checks only).
    if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)
      return {handled:false,reason:'actor_or_halt_gate'};
    const vnHour=Number(vnTime()?.hour);
    if(Number.isFinite(vnHour)&&(vnHour<5||vnHour>=17))
      return {handled:false,reason:'night_pause_untimed_daily'};
    id=Number(id);
    if((id!==36&&id!==37&&id!==44&&id!==377)||!red(id))return {handled:false,reason:'red_dot_inactive'};
    if(now()<redDotNextAt[id])return {handled:false,reason:'red_dot_dispatch_cooldown',nextAt:redDotNextAt[id]};
    // finish() backoff (blocks[]) is the failure cooldown; without this the
    // 10s dispatch cooldown alone re-entered a failing job every ~15-55s
    // forever, holding the job slot and starving other daily work.
    const typeById={36:'bossnhom',37:'yeuvuong',44:'manhoang',377:'tienduyen'};
    if(blocked(typeById[id]))return {handled:false,reason:'job_backoff',nextAt:blocks[typeById[id]]};
    if(job)return {handled:job.redDotId===id,reason:job.redDotId===id?'job_running':'another_job_running'};
    if(!common()||inTeam()||inMission()||_Ba?._rJ?._O$?.ins?.isDead===true)
      return {handled:false,reason:'unsafe_scene_context'};
    // Verified-inside TQ keeps its 310 ring: boss entry must not evict it
    // (live 2026-12-30 02:44: bossnhom 2614 entry right after a client exit).
    if(__getKVPV3()?.tqStay?.()===true)
      return {handled:false,reason:'tq_verified_inside_no_boss_entry'};
    const stage=_Ba?._Co?._Mo?.ins;
    if(stage?.auto===true)return {handled:false,reason:'waiting_stage_stop'};
    if(id!==53&&id!==377&&typeof api()?.rqEtScene!=='function')return {handled:false,reason:'native_scene_rpc_unavailable'};
    if(id===36){
      const s=nhomData();
      if(s)observeEntryQuota(s.t?.[0],{remaining:s.n,source:'boss_nhom'});
      if(!s?.yes||s.n<=0||!s.t)return {handled:false,reason:'group_boss_not_eligible'};
      enter('bossnhom',{map:Number(s.t[0]),id:s.t[2]},__captureESMFunction((__esmLocal235=(()=>api()?.rqEtScene?.(s.t[0],s.t[1],[],0,s.t[2]))),""));
      job.redDotId=36;redDotNextAt[36]=now()+10000;
      return {handled:true,reason:'group_boss_entry_requested'};
    }
    if(id===37){
      const s=yeuData();
      if(s)observeEntryQuota(s.t?.[0],{remaining:s.n,source:'yeu_vuong'});
      if(!s?.n||!s.t)return {handled:false,reason:'demon_boss_not_eligible'};
      enter('yeuvuong',{map:Number(s.t[0]),id:s.t[2]},__captureESMFunction((__esmLocal236=(()=>api()?.rqEtScene?.(s.t[0],s.t[1],[],0,s.t[2]))),""));
      job.redDotId=37;redDotNextAt[37]=now()+10000;
      return {handled:true,reason:'demon_boss_entry_requested'};
    }
    if(id===377){
      const s=tienDuyenData();
      if(!s?.yes)return {handled:false,reason:'marriage_copy_red_dot_clear'};
      if(!s.readied){startTienDuyen(s);return {handled:false,reason:'waiting_marriage_copy_times'};}
      if(!s.married)return {handled:false,reason:'not_married_no_entry'};
      if(!(s.remaining>0))return {handled:false,reason:'no_free_marriage_copy_attempts'};
      if(C.tienDuyenNoMerge&&s.merge)return {handled:false,reason:'merged_attempts_disabled'};
      if(!startTienDuyen(s))return {handled:false,reason:'marriage_copy_not_started'};
      job.redDotId=377;redDotNextAt[377]=now()+10000;
      return {handled:true,reason:'marriage_copy_entry_requested',remaining:s.remaining};
    }
    const s=manData();
    if(s)observeEntryQuota(s.map,{remaining:s.strength,source:'manhoang_strength'});
    if(!s?.yes||!(s.strength>0)||s.autoItem||(s.type!==31&&s.type!==54)||!num(s.map)||!num(s.layer)||
       !s.ids.length||!bossIdsReady(s.ids))
      return {handled:false,reason:'manhuang_not_eligible'};
    const free=Number(_Ba?._Ic?._aQ?.ins?.getBagLeftNumById?.(1));
    const threshold=Number(_ft?._gY?.ins?.getCfgById?.(10007)?.[2]?.[0]);
    if(!Number.isFinite(free)||!Number.isFinite(threshold)||free<=threshold)
      return {handled:false,reason:'manhuang_bag_space_guard'};
    enter('manhoang',{map:s.map,layer:s.layer,grade:s.grade,ids:s.ids},__captureESMFunction((__esmLocal239=(()=>api()?.rqEtScene?.(s.map,s.layer))),""));
    log(`👹 Mãn Hoang: vào tầng cao nhất đã mở (grade ${s.grade}, layer ${s.layer}); chỉ dùng thể lực sẵn có`);
    job.redDotId=44;redDotNextAt[44]=now()+10000;
    return {handled:true,reason:'manhuang_highest_unlocked_floor_entry_requested',grade:s.grade,layer:s.layer};
  }
__esmLocal234=redDotDispatch;

  const priorityEventJobs=new Set(['honghoang','vinhdu','daotri','tula','dinhcao','tientuyen','lanhdia']);
  let redDotEventCheckAt=0;
  let deferredRedDotJob=null;
  function resumeDeferredRedDotJob(){
    if(job||!deferredRedDotJob)return false;
    if(now()-deferredRedDotJob.started>7200000||staleTimedJob(deferredRedDotJob,now())){deferredRedDotJob=null;return false;}
    if(__getKVPV3()?.hold?.())return false;
    job=deferredRedDotJob;deferredRedDotJob=null;
    window.KVPV?.core?.scene?.acquire?.('daily',job.type);
    return true;
  }
__esmLocal240=resumeDeferredRedDotJob;

  function redDotTick(){
    releaseStaleJob();
    // Baseline tự động hoá toàn bộ: lỗi timeline/follow không được giết tick
    // hay giữ job kẹt vô hạn chờ người reload. Mirror tick() của 04-engine.
    try{configureTimeline();}
    catch(e){diagWarn('redDotTimeline','[LỊCH KVPV] Lỗi configureTimeline (red-dot tick vẫn chạy):',e);}
    const t=now();
    // Claim leftover Tu La rewards even with no job / outside the arena.
    try{if(tuLaClock().m>=1230)tuLaRefreshRewards(t);}catch(e){diagWarn('tuLaReward','[TU LA] Lỗi claim thưởng sót:',e);}
    if(t>=redDotEventCheckAt){
      redDotEventCheckAt=t+250;
      try{
        eventScheduleTick();
        if(job&&!priorityEventJobs.has(job.type)){
          const suspended=job;job=null;
          try{dispatchFixedWindowV102(t,vnTime());}
          catch(e){job=suspended;throw e;}
          if(job&&priorityEventJobs.has(job.type))deferredRedDotJob=suspended;
          else job=suspended;
        }else if(!job){dispatchFixedWindowV102(t,vnTime());if(!job)dispatchBoss(t);}
      }catch(e){console.warn('[LỊCH KVPV] Lỗi ưu tiên event:',e);}
    }
    if(job){const id=job.redDotId;
      try{follow();}
      catch(e){diagWarn('redDotFollow','[KVPV DAILY] Lỗi follow '+job?.type+'; tự bỏ job, chuyển việc khác:',e);
        if(job)finish(false,'gặp lỗi; bỏ qua tạm 2 phút',120000);}
      if(id&&!job)redDotNextAt[id]=now()+10000;
      if(!job&&deferredRedDotJob)resumeDeferredRedDotJob();
      try{updateFishTimer();}catch(e){console.warn('[ĐÀO TRÌ] Timer update failed:',e);}
      if(deferredRedDotJob&&!job&&__getKVPV3()?.hold?.())
        return {active:true,eventPriority:true,job:'event_hold',step:'waiting_event_window_end'};
      return {active:!!job,eventPriority:!!job&&priorityEventJobs.has(job.type),job:job?.type||'idle',step:job?.step||'-'};}
    resumeDeferredRedDotJob();
    try{updateFishTimer();}catch(e){console.warn('[ĐÀO TRÌ] Timer update failed:',e);}
    return {active:!!job,eventPriority:!!job&&priorityEventJobs.has(job.type),job:job?.type||'idle',step:job?.step||'-'};
  }
__esmLocal241=redDotTick;

  function timedEntryState(kind,slot){
    const state=attempts[kind];
    if(state.slot!==slot){
      state.slot=slot;state.count=0;state.nextAt=0;
    }
    return state;
  }

  function startTimedEntry(kind,map,slot,t){
    const state=timedEntryState(kind,slot),enterApi=api();
    if(state.count>=C.timedEntryMaxAttempts||t<state.nextAt)return false;
    if(typeof enterApi?.rqEtScene!=='function'){
      state.nextAt=t+C.timedEntryRetryMs;
      return false;
    }
    state.count++;state.nextAt=t+C.timedEntryRetryMs;
    begin(kind,'entering',{map,slot,attempt:state.count});
    try{enterApi.rqEtScene(map);}
    catch(e){
      console.warn('[LỊCH KVPV] Gửi yêu cầu vào '+kind+' thất bại:',e);
      state.nextAt=now()+C.timedEntryRetryMs;
      finish(false,'lệnh vào event lỗi; sẽ thử lại có giới hạn');
      return false;
    }
    log(`⚔️ ${kind}: gửi yêu cầu vào map ${map} (lần ${state.count}/${C.timedEntryMaxAttempts})`);
    return true;
  }


  // V10.2: eligibility callbacks contain only read-only model checks.
  // The timeline remains standalone and can be unit-tested without the game.
  function dispatchFixedWindowV102(t,c){
    // Big timed events outrank train (Abigail 2026-12-20): inside a far
    // ring this switch is the ONLY daily work allowed, and entry goes
    // straight rqEtScene(eventMap) from the train map. Live 2026-12-20
    // 19:11: exitDungeon rqEtScene(0,1) never left Thien Quan, this
    // early return + common()/inMission() gates in start* meant Dao Tri
    // was never entered; Abigail entered 2141 by hand and it worked.
    const planner=window.KVPV?.timeline;
    if(!planner?.config?.enabled)return false;
    // Thiên Quan keeps its 310 ring while an event runs: never enter a timed
    // event map from inside TQ. Non-TQ far rings keep entering as before.
    if(__getKVPV3()?.tqStay?.()===true)return false;
    const active=planner.activeAuto({atMs:t,flags:C});
    for(const e of active){
      switch(e.key){
        case 'dao_nguyen':
          if(C.enableDaoTri&&!blocked('daotri') &&
             (scene()===22||((common()||inFarRing())&&t>=due.daotri&&daoWindow()))){
            if(startDaoTri(scene()===22))return true;
            due.daotri=t+C.daoTriCheckMs;
          }
          break;
        case 'vinh_du':
          if(C.enableVinhDu&&!blocked('vinhdu') &&
             (scene()===42||((common()||inFarRing())&&t>=due.vinhdu&&vinhWindow()))){
            if(startVinhDu(scene()===42))return true;
            due.vinhdu=t+C.vinhDuCheckMs;
          }
          break;
        case 'tu_la':
          if(C.enableTuLa&&!blocked('tula') &&
             (tuLaInside()||((common()||inFarRing())&&t>=due.tula&&tuLaWindow()))){
            if(startTuLa(tuLaInside()))return true;
            due.tula=t+6000;
          }
          break;
        case 'tranh_ba_dinh_cao':
          if(C.enableDinhCao&&!blocked('dinhcao') &&
             (dcInside()||((common()||inFarRing())&&t>=due.dinhcao&&dcWindow()&&mapStable(t)))){
            if(startDinhCao(dcInside()))return true;
            due.dinhcao=t+6000;
          }
          break;
        case 'honghoang': {
          
          const hold=scene()===17?null:planner.reservation({atMs:t,flags:C,forTask:'honghoang',
            excludeKeys:['honghoang']});
          // An open Hong Hoang window must not yield to an UPCOMING event
          // (e.g. Tranh Ba Dinh Cao 21:00 entering its 5-min lead at 20:55):
          // only another currently-opening event outranks it.
          if((!hold||hold.phase!=='opening')&&C.enableHongHoang&&!blocked('honghoang')&&
             (scene()===17||((common()||inFarRing())&&t>=due.honghoang&&mapStable(t)))){
            if(startHong())return true;
            due.honghoang=t+C.hongHoangMs;
          }
          break;
        }
        case 'thien_the': {
          // Module 14 owns entry (rqEtScene 7101) but requires daily idle;
          // hold untimed daily work while its window is server-open.
          const e=(window.KVPV_EIGHT_FLOOR?.statusLite?.()??window.KVPV_EIGHT_FLOOR?.status?.());
          if(C.enableThienThe!==false&&e?.scheduled&&e?.unlocked&&!e?.doneToday&&!e?.passed)return true;
          break;
        }
        case 'tientuyen':
          if((common()||inFarRing())&&c.frontline&&!blocked('tientuyen')&&!red(110)){ // red-dot 110 owns entry while its dot is active; daily is re-entry fallback only
            const slot=`${c.key}/${c.frontline}`,attempt=timedEntryState('tientuyen',slot);
            const d=timedData('tientuyen'),reward=_Ba?._XLt?._YLt?.inst;
            if(attempt.count<C.timedEntryMaxAttempts&&t>=attempt.nextAt&&d.open&&d.ready&&
               num(reward?.remainTimes)&&Number(reward.remainTimes)>0&&!frontlineRewardBlocked()){
              observeEntryQuota(d.map,{remaining:Number(reward.remainTimes),source:'tientuyen_remainTimes'});
              if(startTimedEntry('tientuyen',d.map,slot,t))return true;
            }
          }
          break;
        case 'lanhdia':
          if((common()||inFarRing())&&c.territory&&!blocked('lanhdia')){
            const attempt=timedEntryState('lanhdia',c.key);
            const d=timedData('lanhdia'),m=_Ba?._zLt?._VLt?.ins;
            if(attempt.count<C.timedEntryMaxAttempts&&t>=attempt.nextAt&&d.open&&m?.actionActIsOpen?.()===true&&
              Number(m?.enterTime||0)<=Number(typeof _Sa!=='undefined'?_Sa.svrTime:t)){
              if(startTimedEntry('lanhdia',2164,c.key,t))return true;
            }
          }
          break;
      }
    }
    return false;
  }
__esmLocal242=dispatchFixedWindowV102;


  
  // Boss entry (Tinh Than/Boss Nhom/Man Hoang/Yeu Vuong) outranks train
  // and quest AFK, and runs at night outside the 19-22h event block: it used
  // to sit at the bottom of dispatch behind tuVuotIdle() train re-entry, and
  // begin() rejected untimed jobs >=17h, so these bosses never auto-entered.
  function dispatchBoss(t){
    // 19:00-22:00 VN evening big-event block (Abigail 2026-12-30, duyệt A):
    // never start untimed bosses (Tinh Than/Boss Nhom/Man Hoang/Yeu Vuong).
    // Live 20:58 manhoang 2351 and 21:00:01 yeuvuong 2101 trapped the actor in
    // a mission map exactly when the timed event opened. Gaps stay on TQ farm.
    if(tuVuotEveningYield())return false;
    if(!common()||inTeam())return false;
    // Same TQ hold as dispatchFixedWindowV102: bossnhom/manhoang entries
    // bypass 02-scene.requestSceneExit and evicted a live TQ at 02:44.
    if(__getKVPV3()?.tqStay?.()===true)return false;
    if (C.enableTinhThan && t>=due.tinhthan && !blocked('tinhthan')) {
      due.tinhthan=t+C.tinhThanMs;
      if (startStar()) return true;
    }
    if (t >= due.bossnhom && !blocked('bossnhom')) {
      due.bossnhom = t + C.bossNhomMs;
      const s = nhomData();
      if(s)observeEntryQuota(s.t?.[0],{remaining:s.n,source:'boss_nhom'});
      if (s?.yes && s.n > 0 && s.t) {
        enter('bossnhom',{map:Number(s.t[0]),id:s.t[2]},__captureESMFunction((__esmLocal251=(() =>
          api()?.rqEtScene?.(s.t[0],s.t[1],[],0,s.t[2]))),"")); return true;
      }
    }
    
    
    if (t >= due.manhoang && !blocked('manhoang')) {
      due.manhoang = t + C.manHoangMs;
      const s = manData();
      if(s)observeEntryQuota(s.map,{remaining:s.strength,source:'manhoang_strength'});
      if (s?.yes && s.strength > 0 && !s.autoItem &&
          (s.type===31||s.type===54) && num(s.map) && num(s.layer) &&
          s.ids.length && bossIdsReady(s.ids)) {
        const b=smeltData(); if (b && num(b.free) && num(b.threshold) && b.free <= b.threshold) {
          if (!blocked('smelt') && startSmelt(b)) return true;
          log('⚠️ Túi đầy, chưa dung luyện được; BỎ QUA Mãn Hoang, Auto vẫn chạy');
        } else {
          enter('manhoang',{map:s.map,ids:s.ids},__captureESMFunction((__esmLocal254=(() => api()?.rqEtScene?.(s.map,s.layer))),"")); return true;
        }
      }
    }
    
    if (C.enableYeuVuong && t >= due.yeuvuong && !blocked('yeuvuong')) {
      due.yeuvuong = t + C.yeuVuongMs;
      const s = yeuData();
      if(s)observeEntryQuota(s.t?.[0],{remaining:s.n,source:'yeu_vuong'});
      if (s?.n > 0 && s.t) {
        enter('yeuvuong',{map:Number(s.t[0]),id:s.t[2]},__captureESMFunction((__esmLocal255=(() =>
          api()?.rqEtScene?.(s.t[0],s.t[1],[],0,s.t[2]))),"")); return true;
      }
    }
    
    return false;
  }

  function dispatch() {
    releaseStaleJob();
    // Defer untimed dungeon/daily while inside Thien Quan/far ring, but
    // big timed events still enter straight from the train map.
    const t = now(), c = vnTime();
    if (inFarRing()) { dispatchFixedWindowV102(t,c); return; }
    if (window.KVPV?.core?.scene?.can?.('daily')===false) return;
    vinhSyncDay();
    if (t < idleUntil) return;
    // V10.2: time-critical existing native entry points run before untimed HH.
    if(dispatchFixedWindowV102(t,c))return;
    if(__getKVPV3()?.hold?.())return;
    
    
    const hhHold=scene()===17?null:window.KVPV?.timeline?.reservation?.({
      atMs:t,flags:C,forTask:'honghoang',excludeKeys:['honghoang']
    });
    if ((!hhHold||hhHold.phase!=='opening') && C.enableHongHoang && !blocked('honghoang') &&
        (scene()===17 || (common() && t>=due.honghoang && mapStable(t)))) {
      if (startHong()) return;
      due.honghoang=t+C.hongHoangMs;
    }

    
    if(C.enableDinhCao && !blocked('dinhcao') &&
      (dcInside() || (common() && t>=due.dinhcao && dcWindow() && mapStable(t)))){
      if(startDinhCao(dcInside()))return;
      due.dinhcao=t+6000;
    }

    
    
    if(C.enableDaoTri && !blocked('daotri') &&
      (scene()===22 || (common() && t>=due.daotri))) {
      if(startDaoTri(scene()===22))return;
      due.daotri=t+C.daoTriCheckMs;
    }

    
    if(C.enableVinhDu && !blocked('vinhdu') &&
      (scene()===42 || (common() && t>=due.vinhdu && vinhWindow()))) {
      if(startVinhDu(scene()===42))return;
      due.vinhdu=t+C.vinhDuCheckMs;
    }

    // TU LA LOI DAI: scene 58/61; 20:30-20:45 CN,T2-T5.
    if(C.enableTuLa && !blocked('tula') &&
      (tuLaInside() || ((common()||inFarRing()) && t>=due.tula && tuLaWindow()))){
      if(startTuLa(tuLaInside()))return;
      due.tula=t+6000;
    }

    
    if (C.enableTienDuyen && !common() && (scene()===36 || mapNow()===2381)) {
      begin('tienduyen','fighting',{before:null,adopted:true});
      log('💞 Tiếp quản Phó Bản Tiên Duyên đang đánh');
      return;
    }
    if (scene()===34 && adoptStar()) return;
    
    if (C.enableCrystal && !blocked('crystal') &&
        (scene()===53 || _Ba?._cm?._q3t?.ins?.getHasTeamByType?.(6))) {
      if (startCrystal(true)) return;
    }

    // 'isInMission' also covers ordinary AFK quest auto-fighting in a common map.
    // User explicitly prioritizes the two dungeons. Do not abort an owned job,
    // leave a special scene, or leave another team. Other normal jobs still wait.
    if (!common() || inTeam()) return;

    
    
    if(vinhPrep() && vinhData().hasTeam) {
      vinhSyncDay();vinhRefresh(t);
      if(!vinhWindow()) log('🏅 Đang giữ chỗ để 19:45 vào Chiến Trường Vinh Dự');
      return;
    }

    
    
    if(tuLaPrepare()){
      const d=tuLaData(),tw=tuLaWindow();
      // V9: a loaded model does not mean the event will open.
      if(tw || d.opened===true){
        log(tw?'⚔️ Đang chờ server mở Tu La Lôi Đài':'⚔️ Giữ chỗ Tu La 20:30');
        return;
      }
    }

    
    
    const dcPrep=dcPrepare()?dcData():null;
    if(dcPrep && dcPrep.configMatch && dcPrep.eventTimeMatch && dcPrep.unlocked){
      log(dcWindow()?'🏔️ Chờ server xác nhận mở Tranh Bá Đỉnh Cao':'🏔️ Giữ chỗ Tranh Bá Đỉnh Cao 21:00');
      return;
    }

    
    
    const hhSoon=preparingHongHoang();
    if (hhSoon) {
      log('🎁 Giữ chỗ ưu tiên Hồng Hoang '+hhSoon.time+'; không bắt đầu phó bản mới');
      return;
    }

    if (c.territory && !blocked('lanhdia')) {
      const attempt=timedEntryState('lanhdia',c.key),s = timedData('lanhdia');
      const model = _Ba?._zLt?._VLt?.ins;
      if (attempt.count<C.timedEntryMaxAttempts&&t>=attempt.nextAt&&s.open &&
          model?.actionActIsOpen?.() === true &&
          Number(model?.enterTime || 0) <= Number(typeof _Sa !== 'undefined' ? _Sa.svrTime : t)) {
        if(startTimedEntry('lanhdia',2164,c.key,t))return;
      }
    }
    if (c.frontline && !blocked('tientuyen') && !red(110)) { // see dispatchFixedWindowV102: one entry owner
      const slot=`${c.key}/${c.frontline}`,attempt=timedEntryState('tientuyen',slot);
      const s = timedData('tientuyen'), reward = _Ba?._XLt?._YLt?.inst;
      if (attempt.count<C.timedEntryMaxAttempts&&t>=attempt.nextAt&&s.open&&s.ready&&
          num(reward?.remainTimes)&&Number(reward.remainTimes)>0&&!frontlineRewardBlocked()) {
        if(startTimedEntry('tientuyen',s.map,slot,t))return;
      }
    }

    // V10.2: keep the actor idle during a RESERVED imminent event.
    // RED FIRST background consumers still run on their separate registered lanes.
    const timedHold=window.KVPV?.timeline?.reservation?.({
      atMs:t,flags:C,forTask:'long'
    });
    if(timedHold){
      log('⏳ Giữ chỗ '+timedHold.name+' '+timedHold.time+' ('+timedHold.phase+')');
      return;
    }
    if(dispatchBoss(t))return;

    
    
    if (C.enableTienDuyen && t>=due.tienduyen && !blocked('tienduyen')) {
      due.tienduyen=t+C.tienDuyenMs;
      if (startTienDuyen(tienDuyenData())) return;
    }
    // Never let the remaining daily executors interrupt an active ordinary quest.
    if(inMission())return;
    
    
    
    
    // event reservations, Tien Duyen, Tinh Than, BEFORE slow routine jobs.
    // Uses EXISTING tuVuotIdle(): no raw RPC, no extra attempts and retains
    // unlimited by default, both still use native ACK/retry pacing.
    if (C.asyncStagePriority && C.enableTuVuot && !tuVuot.stopped && !inMission()) {
      const spacing=Math.max(30000, Number(C.asyncStagePrioritySpacingMs)||90000);
      const grace=Math.min(45000, Math.max(5000, Number(C.asyncStageNativeGraceMs)||30000));
      if (asyncStagePriorityAt && t-asyncStagePriorityAt < grace) {
        const nativeStage=tvData();
        if (nativeStage?.valid && nativeStage.m?.auto===true) return;
      }
      if (!asyncStagePriorityAt || t-asyncStagePriorityAt>=spacing) {
        if(tuVuotIdle()) {
          asyncStagePriorityAt=t;
          return;
        }
      }
    }

    
    
    
    const b = smeltData();
    if (t >= due.smelt && !blocked('smelt')) {
      due.smelt = t + C.smeltMs;
      if (startSmelt(b)) return;
    }
    // EXP pb ngay (rank 3, sau dung luyen rank 2)
    if (C.enableExp && t >= due.exp && !blocked('exp')) {
      due.exp = t + C.expMs;
      const s = expData();
      
      
      if (s?.yes && s.n > 0 && __getKVPV4()?.role === 'leader') {
        begin('exp','matching',{before:s.n, seen:false, readyAt:0});
        
        if (_Ba?._cm?._vJ?.ins) _Ba._cm._vJ.ins.autoStart=false;
        
        
        s.matcher.creSerAreRoom([2,'EXP 4 ACC',2091,1,0,0,0,1,false,false]);
        log(`⚡ EXP 4 ACC tao phong; con ${s.n} luot, cho 3 clone`); return;
      }
    }
    // EXP pb ngay rank 3 (Abigail 2026-12-26): smelt 2 -> EXP 3 ->
    // red-dot claim gate/tuyet hoc/daily con lai. Pair flow giu nguyen.
    if (C.redFirst && t >= redGate.retryAfter) {
      if (t>=redGate.cachedUntil) {
        redGate.active=__getKVPV11()?.hasReadyClaims?.() === true;
        redGate.cachedUntil=t+5000;
      }
      if (redGate.active) {
        if (!redGate.holdFrom) redGate.holdFrom = t;
        if (t - redGate.holdFrom < 90000) {
          log('🎁 Ưu tiên nhận thưởng có sẵn (Tiên Vị/Tiên Phủ)');
          return;
        }
        redGate.holdFrom = 0;
        redGate.retryAfter = t + 60000;
      } else redGate.holdFrom = 0;
    }

    if(C.enableTuyetHoc && t>=due.tuyethoc && !blocked('tuyethoc')) {
      due.tuyethoc=t+C.tuyetHocCheckMs;
      if(startTuyetHoc())return;
    }

    
    
    if (C.enableCrystal && t>=due.crystal && !blocked('crystal')) {
      due.crystal=t+C.crystalCheckMs;
      if (startCrystal()) return;
    }
    
    if (t >= due.thanthu && !blocked('thanthu') && !__getKVPV0()?.handlesInfinite?.()) {
      due.thanthu = t + C.thanThuMs;
      const s = thanThuData();
      if (s?.yes && s.tab && s.t && s.valid3) {
        const map = Number(s.cf.getSingleInfo(s.t.id)[0]);
        
        const witnessed = Object.fromEntries(s.all.map(__captureESMFunction((__esmLocal248=(x => [
          String(x.area), x.rawState != null && Number(x.rawState) === 0
        ])),"")));
        enter('thanthu', {
          map, area:s.t.area, id:s.t.id,
          all:s.all.map(__captureESMFunction((__esmLocal249=(x => ({area:x.area, id:x.id}))),"")),
          witnessed, defeated:{}, diedAt:{},
          selected:null, lastSelectAt:0
        }, __captureESMFunction((__esmLocal250=(() => {
          api()?.rqEtScene?.(map,s.tab.lv);
          s.m.setTempTargetOcc?.(s.t.id,1);
        })),""));
        log('🐉 Thần Thú: phải hạ đủ 3/3 mới Thoát');
        return;
      }
      if (s?.yes && !s.valid3) {
        due.thanthu = t + 30000;
        log('⏳ Thần Thú chưa đồng bộ đủ 3 boss; thử lại sau 30 giây');
      }
    }
    
    if (C.enableCompose && t >= due.compose && !blocked('compose')) {
      due.compose=t+C.composeCheckMs;
      if(startCompose())return;
    }
    
    if (tuVuotIdle()) return;
    log('💤 Rảnh, Auto Daily vẫn chạy và chờ lịch tiếp theo');
  }
__esmLocal245=dispatch;


  const watchdogFails={};
  function jobWatchdog(j,t){
    for(const k of Object.keys(watchdogFails))if(t-watchdogFails[k].at>3600000)delete watchdogFails[k];
    // General progress watchdog: untimed jobs whose step+scene
    // fingerprint stands still 600s are stuck by definition; finish
    // with escalating backoff instead of holding the slot forever.
    // Timed-window jobs are exempt (their window end exits them).
    if(TIMED_JOB_TYPES.includes(j.type))return false;
    const fp=j.type+'/'+j.step+'/'+scene();
    const wd=j.target._wd||(j.target._wd={fp,since:t});
    if(wd.fp!==fp){wd.fp=fp;wd.since=t;return false;}
    if(t-wd.since>600000){
      const prev=watchdogFails[j.type];
      const fails=(prev&&t-prev.at<3600000?prev.n:0)+1;
      watchdogFails[j.type]={n:fails,at:t};
      finish(false,'watchdog: '+fp+' đứng 600s không tiến triển, tự bỏ job lần '+fails,Math.min(1800000,120000*2**Math.min(4,fails-1)));
      return true;
    }
    return false;
  }
  function follow() {
    claimSceneLease();
    const j = job, t = now(); if (!j) return;
    if(jobWatchdog(j,t))return;
    if(staleTimedJob(j,t))return finish(false,'job timed quá slot + ân hạn, tự nhả');
    if (j.type==='thanthu' && __getKVPV0()?.handlesInfinite?.())
      return finish(true,'Thần Thú chuyển cho bộ điều khiển Vô Hạn → tầng 2');
    if (j.type==='crystal') return followCrystal(j,t);
    if (j.type==='vinhdu') return followVinhDu(j,t);
    if (j.type==='tula') return followTuLa(j,t);
    if (j.type==='dinhcao') return followDinhCao(j,t);
    if (j.type === 'compose') return followCompose(j,t);
    if (j.type === 'tuyethoc') return followTuyetHoc(j,t);
    if (j.type === 'smelt') {
      const s=smeltData();
      if (!s || !smeltListenersInstalled) return finish(false,'Thiếu dữ liệu / phản hồi dung luyện',C.smeltBackoffMs);
      const k=j.target;
      
      if (t-j.started>C.smeltHardLimitMs || k.batches>=C.smeltMaxTotalBatches) {
        due.smelt=t+C.smeltMs;
        return finish(true,'Dừng đợt dung luyện theo giới hạn an toàn; hoạt động khác tiếp tục');
      }
      if (j.step==='choosePart') {
        
        if ([76,108,528,1688].some(__captureESMFunction((__esmLocal257=(id=>s.ui.isOpened?.(id))),""))) {
          due.smelt=t+C.smeltMs;
          return finish(false,'Có giao diện dung luyện hoặc kết quả đang mở; chờ đóng thủ công');
        }
        const x=smeltCandidate(s,j);
        if(!x) {
          due.smelt=t+C.smeltMs;
          if (!smeltEligible(s,'equip').length) smeltDrainEquip=false;
          return finish(true,'Đã xử lý các tab có đồ hợp lệ');
        }
        const ids=[...new Set(smeltEligible(s,x.key)
          .slice(0,x.batchSize).map(__captureESMFunction((__esmLocal258=(a=>a[2])),"")))];
        if(!ids.length){k.skipped[x.key]=true;return;}
        const before=smeltAck[x.key];
        if(!smeltRequest(x.key,ids)) {
          return smeltSkipTab(j,x.key,'Không tìm được RPC gốc');
        }
        k.batches++;
        k.batchesByTab[x.key]++;
        k.sent={key:x.key,name:x.name,ids,at:t,ackBefore:before,ackAt:0};
        j.step='waitingAck';j.at=t;
        log('🔥 '+x.name+': gửi '+ids.length+' món, chờ server xác nhận');
        return;
      }
      if (j.step==='waitingAck') {
        const a=k.sent;
        if(!a){j.step='choosePart';return;}
        if(smeltAck[a.key]>a.ackBefore) {
          a.ackAt=t;
          j.step='verifying';
          log('✅ '+a.name+': server đã phản hồi; đang xác nhận túi đồ');
          return;
        }
        if(t-a.at>C.smeltAckTimeoutMs) {
          return smeltSkipTab(j,a.key,'Server không phản hồi trong '+C.smeltAckTimeoutMs/1000+' giây; không gửi trùng');
        }
        return;
      }
      if(j.step==='verifying') {
        const a=k.sent;
        if(!a){j.step='choosePart';return;}
        const current=new Set(smeltEligible(s,a.key).map(__captureESMFunction((__esmLocal259=(x=>x[2])),"")));
        const remaining=a.ids.filter(__captureESMFunction((__esmLocal260=(id=>current.has(id))),""));
        if(remaining.length===0) {
          log('📦 '+a.name+': '+a.ids.length+' món đã ra khỏi danh sách dung luyện');
          k.sent=null;j.step='choosePart';j.at=t;
          return;
        }
        if(t-a.ackAt>7000) {
          return smeltSkipTab(j,a.key,'Server có phản hồi nhưng '+remaining.length+' món chưa cập nhật, không gửi lại');
        }
        return;
      }
      return;
    }
    if (j.type==='tienduyen') return followTienDuyen(j,t);
    if (j.type==='tinhthan') return followStar(j,t);
    if (j.type === 'daotri') return followDaoTri(j,t);
    if (j.type === 'honghoang') return followHong(j,t);
    if (j.type === 'exp') {
      const s=expData(), ready=common() && !inTeam() && !inMission();
      if (!ready) j.target.seen=true;
      if (j.target.seen && ready) {
        if (!j.target.readyAt) j.target.readyAt=t;
        if (t-j.target.readyAt >= 5000) {due.exp=t+5000; return finish(true,'đã trở về, xét lượt tiếp');}
      } else j.target.readyAt=0;
      if (!j.target.seen && s && s.n<=0 && t-j.at > 15000) return finish(false,'EXP hết lượt (0), đóng việc ghép',600000);
      if (!j.target.seen && t-j.at > 90000) return finish(false,'không ghép được đội, hoãn 10 phút',600000);
      if (t-j.started > C.fightTimeoutMs) return finish(false,'quá 20 phút; chờ kiểm tra',600000);
      return;
    }

    const s=scene();
    if (j.step === 'entering') {
      if (!common()) {
        const valid= j.type==='thanthu' ? s===48 :
          j.type==='bossnhom' ? s===4 :
          j.type==='manhoang' ? [31,54].includes(s) && mapNow()===j.target.map :
          j.type==='yeuvuong' ? s===10 :
          j.type==='tientuyen' ? [21,68].includes(s) :
          j.type==='lanhdia' ? s===44 && mapNow()===2164 : false;
        if (!valid) return finish(false,'đang ở bản đồ khác; không can thiệp',120000);
        j.step='fighting';j.at=t; log('✅ Đã vào '+j.type); return;
      }
      if (t-j.at > C.enterTimeoutMs) {
        if(j.type==='tientuyen'||j.type==='lanhdia'){
          const slot=j.target.slot;
          if(slot)timedEntryState(j.type,slot).nextAt=t+C.timedEntryRetryMs;
          return finish(false,'chưa xác nhận vào event; sẽ thử lại nếu event còn mở');
        }
        return finish(false,'vào bản đồ quá 45 giây',120000);
      }
      return;
    }
    if (j.step === 'fighting') {
      if (common()) return finish(true,'đã ra cảnh thường');
      if (t-j.at > C.fightTimeoutMs && !['lanhdia','tientuyen','thanthu'].includes(j.type)) return finish(false,'đánh quá 20 phút',600000);
      if (j.type==='tientuyen' || j.type==='lanhdia') {
        const c=vnTime(), stillOpen=j.type==='lanhdia'?c.territory:!!c.frontline;
        if (!stillOpen) {
          exitDungeon(); j.step='exiting';j.at=t;log('🚪 Hết ca '+j.type+', đang Thoát');return;
        }
        if (j.type==='tientuyen') {
          
          const r=_Ba?._XLt?._YLt?.inst, state=boss()?.getCpSceneStateByType?.(s);
          const ids=_ft?._q6i?.ins?.getOccAll?.(state?.[8]) || [];
          const id=ids.find(__captureESMFunction((__esmLocal261=(x=>Number(r?.getCfgByid?.(x)?.[6])===1300 && alive(bossFlag(x)))),""));
          // Re-arm on respawn: a killed Lv.1300 revives under the same occ id
          // while the native selection was invalidated by its death, so a
          // changed-id-only guard never re-selects. Same 15s re-issue as the
          // Tinh Than flow (setSelTarget periodic re-arm).
          if (id!=null && (j.target.selected!==id || t-Number(j.target.lastSelect||0)>=15000) && typeof r?.setSelTarget==='function') {
            r.setSelTarget(id);j.target.selected=id;j.target.lastSelect=t;log('🎯 Chiến Tuyến chỉ chọn Boss Lv1300');
          }
        } else {
          const m=_Ba?._zLt?._VLt?.ins, ids=m?.getBsList?.() || [];
          const final=m?.getShowBsOcc?.();
          const id=ids.includes(final) && alive(m?.getBsInfoById?.(final)?.[2]?.[0]) ? final :
            ids.find(__captureESMFunction((__esmLocal262=(x=>alive(m?.getBsInfoById?.(x)?.[2]?.[0]))),""));
          if (id!=null && j.target.selected!==id && typeof m?.setSelTarget==='function') {
            m.setSelTarget(id,true);j.target.selected=id;log('🎯 Lãnh Địa chọn Boss '+id);
          }
        }
        return;
      }
      let isDead=false;
      if (j.type==='thanthu') {
        if (s!==48) return finish(false,'không còn trong Thần Thú',120000);
        const model = _Ba?._dP?._P5t?.ins;
        const rows = model?.getSingleBossInfoArr?.();
        if (!Array.isArray(rows) || rows.length !== 3 ||
            !Array.isArray(j.target.all) || j.target.all.length !== 3) return;
        const byArea = new Map(rows.map(__captureESMFunction((__esmLocal263=(r => [String(r?.[0]), r])),"")));
        
        for (const b of j.target.all) {
          const key = String(b.area), row = byArea.get(key);
          if (!row || String(row[1]) !== String(b.id)) return;
          const raw = row[2];
          const st = raw == null ? NaN : Number(raw);
          if (st === 0) {
            j.target.witnessed[key] = true;
            delete j.target.diedAt[key];
          } else if (Number.isFinite(st) && st > 0 &&
                     j.target.witnessed[key] && !j.target.defeated[key]) {
            if (!j.target.diedAt[key]) j.target.diedAt[key] = t;
            if (t - j.target.diedAt[key] >= C.deadConfirmMs) {
              j.target.defeated[key] = true;
              log('🐉 Đã hạ boss '+b.id+' | '+
                Object.keys(j.target.defeated).length+'/3');
            }
          }
        }
        const killed = Object.keys(j.target.defeated).length;
        if (killed !== 3) {
          
          
          const next = j.target.all.find(__captureESMFunction((__esmLocal264=(b =>
            !j.target.defeated[String(b.area)] &&
            Number(byArea.get(String(b.area))?.[2]) === 0)),"")
          );
          if (next && typeof model.setTarget === 'function' &&
              (j.target.selected !== next.id ||
               t - j.target.lastSelectAt >= 15000)) {
            model.setTarget(next.id, 1, 48);
            j.target.selected = next.id;
            j.target.lastSelectAt = t;
            log('🎯 Thần Thú '+killed+'/3 → đánh boss '+next.id);
          }
          return; 
        }
        isDead = true;
      } else if (j.type==='bossnhom' || j.type==='yeuvuong') {
        isDead=dead(bossFlag(j.target.id));
      } else if (j.type==='manhoang') {
        if (![31,54].includes(s) || mapNow()!==j.target.map) return finish(false,'khác bản đồ Mãn Hoang',120000);
        const live=j.target.ids.find(__captureESMFunction((__esmLocal265=(x=>alive(bossFlag(x)))),""));
        const m=_Ba?._Fvt?._Evt?.inst;
        if (live!=null && j.target.selected!==live && typeof m?.setSelTarget==='function') {
          m.setSelTarget(live,true);j.target.selected=live;
        }
        isDead=j.target.ids.length>0 && j.target.ids.every(__captureESMFunction((__esmLocal266=(x=>dead(bossFlag(x)))),""));
      }
      if (!isDead) {j.deadAt=0;return;}
      if (!j.deadAt) {j.deadAt=t;log('💀 Boss chết, xác nhận...');return;}
      if (t-j.deadAt<C.deadConfirmMs || t-j.at<8000) return;
      if (j.type==='bossnhom') api()?.rqEtScene?.(0);
      else exitDungeon();
      j.step='exiting';j.at=t; log('🚪 Đã yêu cầu Thoát '+j.type);return;
    }
    if (j.step==='exiting') {
      if (common()) return finish(true,'đã Thoát, chuyển việc tiếp theo');
      if (t-j.at>45000) return finish(false,'chưa xác nhận Thoát; tự kiểm tra lại sau',120000);
    }
  }
__esmLocal256=follow;


  function updateFishTimer(){
    // Enable the high-frequency fish loop only while the event job owns Dao Tri.
    const fishing=C.enableDaoTri&&job?.type==='daotri'&&
      job?.step==='collecting'&&scene()===22&&daoWindow();
    if(!fishing){
      if(daoFishTimer!==null){__KVPV29.cancel(daoFishTimer);daoFishTimer=null;}
      fishTimerInterval=0;
      return;
    }
    const delay=Math.max(40,Number(C.daoTriFishScanMs)||60);
    if(daoFishTimer!==null&&fishTimerInterval===delay)return;
    if(daoFishTimer!==null)__KVPV29.cancel(daoFishTimer);
    fishTimerInterval=delay;
    daoFishTimer=__KVPV29.every(__captureESMFunction((__esmLocal268=(()=>{
      try{daoFishTick();}catch(e){diagWarn('dao-fish','[ĐÀO TRÌ] Lỗi bắt cá:',e);}
    })),""),delay);
  }
__esmLocal267=updateFishTimer;

  /* ---- Vòng lặp chính ---- */
  function tick() {
    if (!timer) return;
    const vnHour=Number(vnTime()?.hour);
    if(Number.isFinite(vnHour)&&(vnHour<5||vnHour>=17)){
      if(job&&!TIMED_JOB_TYPES.includes(job.type)&&!BOSS_JOB_TYPES.includes(job.type)){
        finish(false,'ngoài cửa sổ 05-17h, nhả job untimed tới sáng');
      }
      // Untimed daily stays 05-17h, but timed evening events (Tu La 20:30,
      // Hong Hoang 20:45, Thien The hold 21:00) must not depend solely on
      // the red-dot loop calling redDotTick.
      if(!job){
        try{if(dispatchFixedWindowV102(now(),vnTime()))return;}catch(e){diagWarn('evening-timed','[LICH KVPV] Loi event toi:',e);}
        try{if(dispatchBoss(now()))return;}catch(e){diagWarn('evening-boss','[BOSS] Loi vao boss toi:',e);}
        window.KVPV?.core?.scene?.release?.('daily',job?.type||'night-pause');return;
      }
    }
    if(__getKVPV7()?.ownsProgression?.()){
      // The red-dot main loop owns progression and calls redDotTick for any handoff job.
      return;
    }
    
    try { tienTonTraceSync(); }
    catch(e) { diagWarn('tien-ton-trace','[TIÊN TÔN] Lỗi ghi thao tác, Auto Daily vẫn chạy:',e); }
    try {
      if(C.enableVinhDu && vinhPrep()) {
        vinhSyncDay();vinhRefresh(now());
      }
    } catch(e){diagWarn('vinh-du','[VINH DỰ] Lỗi cập nhật thời gian vào trận:',e);}
    try { eventScheduleTick(); }
    catch(e) { diagWarn('event-schedule','[LỊCH KVPV] Lỗi lịch sự kiện (Auto Daily vẫn chạy):',e); }
    try { tuVuotObserve(); }
    catch(e) {diagWarn('tu-vuot','[TỰ VƯỢT] Lỗi theo dõi; Auto Daily vẫn chạy:',e);}
    try { if (job) follow(); else dispatch(); }
    catch (e) {
      diagWarn('daily-tick','[KVPV V7.5.16] Lỗi module: '+(job?.type||'-'),e);
      
      if (job) finish(false,'gặp lỗi; bỏ qua tạm 2 phút',120000);
      else idleUntil=now()+10000;
    }
    try{updateFishTimer();}catch(e){diagWarn('dao-fish-timer','[DAO TRI] Timer update failed',e);}
  }
__esmLocal269=tick;

  function stop() {
    unwatchBossTable();
    __KVPV29.cancel(timer);timer=null;
    unwatchDaoFishAck();
    dcUnwatchClaim();
    __KVPV29.cancel(daoFishTimer);daoFishTimer=null;fishTimerInterval=0;
    unhookTeamAlerts();
    unwatchSmeltAcks();
    unwatchComposeAcks();
    unwatchTuyetHocAcks();
    tienTonState.manual=false;
    tienTonTraceUninstall();
    log('🛑 Đã dừng Auto Daily theo yêu cầu');
  }
__esmLocal270=stop;

  function reset() {
    if (timer) stop();
    job=null;idleUntil=0;lastMsg='';
    Object.keys(due).forEach(__captureESMFunction((__esmLocal272=(k=>due[k]=0)),""));
    console.log('↻ Đã reset trạng thái tác vụ; chỉ red-dot điều phối tiếp.');
  }
__esmLocal271=reset;

  // Cheap leaf for the quest-first far-ring gate: read-only classification
  // from own config/due/blocks/job state plus the existing native data
  // helpers. No status()/check() (heavy, console), no smeltData() (it can
  // fire a native refresh), no RPC. Timed jobs outside their window are
  // deferred with the next window start instead of unknown forever; an
  // enabled job whose remaining cannot be proven is unknown, never a
  // false clear. tuVuot itself is excluded: it is the far-ring work the
  // gate guards, counting it would self-block. The daily timer may be
  // owned by 04-engine/red-dot, so API presence means owner loaded and
  // per-job config-off is the recorded policy exclusion.
  const unknownSince=new Map();
  const learnedDuration=new Map(); // EWMA ms + samples per job type, planner feed
  const successRate=new Map(); // EWMA ok-rate per job type, planner EV
  /* ---- Còn việc gì + báo cáo ---- */
  function remainingWork(){
    const at=now(),items=[],seen=new Set();
    const clock=vnClock(),minute=clock.h*60+clock.min+clock.sec/60;
    for(const [k,first] of unknownSince)if(at-first>86400000)unknownSince.delete(k);
    vinhSyncDay();dcSyncDay();
    // Ghost 03 job: tick() is dead (timer never assigned), only redDotTick
    // drives this closure. Red off => nobody drives it, yet it reported
    // current_job actionable forever. Release it for the 04 engine.
    if(job&&__getKVPV7()?.ownsProgression?.()!==true){
      deferredRedDotJob=null;
      finish(false,'red-dot tắt, job 03 không ai lái, tự nhả cho engine');
    }
    const add=(id,label,state,reason,nextAt=null)=>{
      if(seen.has(id))return;seen.add(id);
      // Unknown must not block quest-first forever: after 10 continuous
      // minutes it degrades to deferred with a recheck time.
      if(state==='unknown'){
        const key=id+'/'+reason,first=unknownSince.get(key);
        if(first===undefined)unknownSince.set(key,at);
        else if(at-first>600000){state='deferred';nextAt=at+60000;reason='unknown_stale_deferred:'+reason;}
      }else for(const k of unknownSince.keys())if(k.startsWith(id+'/'))unknownSince.delete(k);
      // Planner fields (lane 21 live consumer): when to run, by when,
      // how long, how much it is worth. Timed = slot end/length, EV 20;
      // untimed = 17:00 VN close, 15m prior, EV 10.
      const plan=()=>{
        const slots=TIMED_SLOTS[id];
        let endMinute=minute<1020?1020:1020+1440,durationMs=900000,ev=10;
        if(slots){ev=20;let best=null;
          for(let off=0;off<=1;off++)for(const [a,b] of slots){
            const end=off*1440+b;
            if(end>minute&&(best===null||end<best)){best=end;durationMs=(b-a)*60000;}}
          if(best!==null)endMinute=best;}
        const learned=learnedDuration.get(id);if(learned)durationMs=Math.min(Math.max(learned.ms,60000),durationMs*1.5);
        const sr=successRate.get(id);if(sr)ev=Math.round(ev*(0.5+0.5*sr.rate)*10)/10;
        const releaseAt=nextAt??at,deadlineAt=at+Math.max(0,endMinute-minute)*60000,slackMs=Math.round(deadlineAt-releaseAt-durationMs);
        return {rank:id==='exp'?3:slots?5:30,releaseAt,deadlineAt,slackMs,feasible:slackMs>=0,durationMs:Math.round(durationMs),durationSamples:learned?.n||0,ev,successRate:sr?Math.round(sr.rate*100)/100:null,successSamples:sr?.n||0};};
      items.push({id,label,state,reason,nextAt,owner:'daily',...plan()});};
    const slice=(quality,unknownReason)=>({source:'daily',actor,at,ttlMs:3000,
      enabled:true,manualOff:false,quality,unknownReason,items});
    try{
      add('tuVuot','Thiên Quan tự vượt','excluded','far_ring_quest_first_gate');
      if(job&&staleTimedJob(job,at)){finish(false,'job timed quá slot + ân hạn, tự nhả');}
      if(job)add(job.type,'Daily '+job.type,'actionable','current_job_'+(job.step||'running'));
      const act=(id,label,reason)=>{
        if(blocked(id))add(id,label,'deferred','cooldown_backoff',blocks[id]);
        else add(id,label,'actionable',reason);};
      const windowOf=(slots,days)=>{
        let best=null;
        for(let off=0;off<=7;off++){
          if(days&&!days.includes((clock.day+off)%7))continue;
          for(const [a,b] of slots){
            const start=off*1440+a,end=off*1440+b;
            if(minute>=start&&minute<end)
              return {inside:true,endAt:at+(end-minute)*60000};
            if(start>minute&&(best===null||start<best))best=start;
          }
        }
        return {inside:false,nextAt:best===null?null:at+(best-minute)*60000};
      };
      const timed=(id,label,enabled,slots,days,classify)=>{
        if(seen.has(id))return;
        if(!enabled){add(id,label,'excluded','config_off_policy');return;}
        const w=windowOf(slots,days);
        if(!w.inside){add(id,label,'deferred','future_window',w.nextAt);return;}
        try{classify(w);}catch(e){add(id,label,'unknown','remaining_read_error');}
      };
      const untimed=(id,label,enabled,classify)=>{
        if(seen.has(id))return;
        if(!enabled){add(id,label,'excluded','config_off_policy');return;}
        const vnHour=Number(vnTime()?.hour);
        if(Number.isFinite(vnHour)&&(vnHour<5||vnHour>=17)){add(id,label,'deferred','night_pause_untimed_daily',at+((300-minute+1440)%1440)*60000);return;}
        try{classify();}catch(e){add(id,label,'unknown','remaining_read_error');}
      };
      const waitingOpen=(id,label,w)=>
        add(id,label,'deferred','waiting_server_open',Math.min(w.endAt,at+60000));
      // Native RP red-dot is the client's own "reward available" verdict:
      // when the model read is unproven, trust RP instead of unknown.
      const rpClassify=(id,label,rpId)=>{
        if(red(rpId))act(id,label,'remaining_rp_'+rpId);
        else add(id,label,'deferred','rp_off_recheck',at+60000);};

      const daoDays=window.KVPV_DESKTOP_CONTROL?.eventDays?.('dao_nguyen');
      timed('daotri','Đào Nguyên Dao Trì',C.enableDaoTri,TIMED_SLOTS.daotri,
        Array.isArray(daoDays)?daoDays:[0,1,3,4,5],w=>{
          if(daoState.doneDay===daoDayKey()){add('daotri','Đào Nguyên Dao Trì','done','done_today');return;}
          const d=daoData();
          if(!d.m)add('daotri','Đào Nguyên Dao Trì','unknown','model_missing');
          else if(d.remaining===null)add('daotri','Đào Nguyên Dao Trì','unknown','remaining_unproven');
          else if(d.remaining>0&&!d.open&&!d.inside)waitingOpen('daotri','Đào Nguyên Dao Trì',w);
          else if(d.remaining>0)act('daotri','Đào Nguyên Dao Trì','catches_remaining_'+d.remaining);
          else add('daotri','Đào Nguyên Dao Trì','done','no_catches_remaining');
        });
      timed('vinhdu','Chiến Trường Vinh Dự',C.enableVinhDu,TIMED_SLOTS.vinhdu,null,w=>{
        if(vinhConfirmed>0){add('vinhdu','Chiến Trường Vinh Dự','done','entered_this_window');return;}
        const d=vinhData();
        if(!d.model)add('vinhdu','Chiến Trường Vinh Dự','unknown','model_missing');
        else if(!d.hasTeam)add('vinhdu','Chiến Trường Vinh Dự','unknown','no_fight_team');
        else if(!d.open)waitingOpen('vinhdu','Chiến Trường Vinh Dự',w);
        else act('vinhdu','Chiến Trường Vinh Dự','window_open_not_entered');
      });
      const tuLaDays=window.KVPV_DESKTOP_CONTROL?.eventDays?.('tu_la');
      timed('tula','Tu La Lôi Đài',C.enableTuLa,TIMED_SLOTS.tula,
        Array.isArray(tuLaDays)?tuLaDays:[0,1,2,3],w=>{
          if(tuLaDoneDay===clock.dateKey){add('tula','Tu La Lôi Đài','done','done_today');return;}
          const d=tuLaData();
          if(!d.m)add('tula','Tu La Lôi Đài','unknown','model_missing');
          else if(!d.opened)waitingOpen('tula','Tu La Lôi Đài',w);
          else act('tula','Tu La Lôi Đài','window_open_not_entered');
        });
      timed('dinhcao','Tranh Bá Đỉnh Cao',C.enableDinhCao,TIMED_SLOTS.dinhcao,null,w=>{
        if(dcEntries>0){add('dinhcao','Tranh Bá Đỉnh Cao','done','entered_this_window');return;}
        const d=dcData();
        if(!d.m)add('dinhcao','Tranh Bá Đỉnh Cao','unknown','model_missing');
        else if(Number.isFinite(d.attemptsRemaining)&&d.attemptsRemaining<=0)
          add('dinhcao','Tranh Bá Đỉnh Cao','done','no_attempts_remaining');
        else if(C.dinhCaoRequireConfigMatch&&(!d.configMatch||!d.eventTimeMatch))
          add('dinhcao','Tranh Bá Đỉnh Cao','unknown','config_unproven');
        else if(!d.open)waitingOpen('dinhcao','Tranh Bá Đỉnh Cao',w);
        else act('dinhcao','Tranh Bá Đỉnh Cao','window_open_not_entered');
      });
      timed('honghoang','Hồng Hoang Bí Bảo',C.enableHongHoang,TIMED_SLOTS.honghoang,null,w=>{
        const h=hongData();
        if(hongDoneSlot===hongSlotKey()||h.full)
          add('honghoang','Hồng Hoang Bí Bảo','done','done_this_slot');
        else if(!h.m)add('honghoang','Hồng Hoang Bí Bảo','unknown','model_missing');
        else if(!h.eventOpen)waitingOpen('honghoang','Hồng Hoang Bí Bảo',w);
        else act('honghoang','Hồng Hoang Bí Bảo','window_open_not_full');
      });
      timed('tientuyen','BOSS Chiến Tuyến',true,TIMED_SLOTS.tientuyen,null,w=>{
        const reward=_Ba?._XLt?._YLt?.inst;
        if(!num(reward?.remainTimes))
          add('tientuyen','BOSS Chiến Tuyến','unknown','model_missing');
        else if(Number(reward.remainTimes)>0&&!timedData('tientuyen').open)waitingOpen('tientuyen','BOSS Chiến Tuyến',w);
        else if(Number(reward.remainTimes)>0)
          act('tientuyen','BOSS Chiến Tuyến',red(110)?'remaining_red_dot_owns_entry':'remaining_known');
        else add('tientuyen','BOSS Chiến Tuyến','done','no_remaining');
      });
      timed('lanhdia','Lãnh Địa BOSS',true,TIMED_SLOTS.lanhdia,null,w=>{
        const m=_Ba?._zLt?._VLt?.ins;
        if(!m||typeof m.actionActIsOpen!=='function')
          add('lanhdia','Lãnh Địa BOSS','unknown','model_missing');
        else if(m.actionActIsOpen()!==true)waitingOpen('lanhdia','Lãnh Địa BOSS',w);
        else act('lanhdia','Lãnh Địa BOSS','window_open_not_entered');
      });

      untimed('tienduyen','Phó Bản Tiên Duyên',C.enableTienDuyen,()=>{
        const d=tienDuyenData();
        if(!d)add('tienduyen','Phó Bản Tiên Duyên','unknown','model_missing');
        else if(!d.readied){try{startTienDuyen(d);}catch(e){}add('tienduyen','Phó Bản Tiên Duyên','unknown','remaining_not_loaded');}
        else if(!d.married)add('tienduyen','Phó Bản Tiên Duyên','excluded','not_married');
        else if(d.remaining>0&&C.tienDuyenNoMerge&&d.merge)
          add('tienduyen','Phó Bản Tiên Duyên','excluded','merge_enabled_policy');
        else if(d.remaining>0)act('tienduyen','Phó Bản Tiên Duyên','remaining_'+d.remaining);
        else if(d.remaining===0)add('tienduyen','Phó Bản Tiên Duyên','done','no_remaining');
        else add('tienduyen','Phó Bản Tiên Duyên','unknown','remaining_unproven');
      });
      untimed('tinhthan','Tinh Thần',C.enableTinhThan,()=>{
        const r=starRefs();
        if(!r)add('tinhthan','Tinh Thần','unknown','model_missing');
        else if(!num(r.model.strengthvalue))
          add('tinhthan','Tinh Thần','unknown','remaining_unproven');
        else if(Number(r.model.strengthvalue)>0)
          act('tinhthan','Tinh Thần',r.model.auto===true||r.model.auto===1
            ?'native_auto_running':'strength_remaining');
        else add('tinhthan','Tinh Thần','done','no_strength_remaining');
      });
      untimed('crystal','Thủ Hộ Thủy Tinh',C.enableCrystal,()=>{
        const d=crystalData();
        if(!d)add('crystal','Thủ Hộ Thủy Tinh','unknown','model_missing');
        else if(!Number.isFinite(d.remaining))
          add('crystal','Thủ Hộ Thủy Tinh','unknown','remaining_unproven');
        else if(d.remaining>0)act('crystal','Thủ Hộ Thủy Tinh','remaining_'+d.remaining);
        else add('crystal','Thủ Hộ Thủy Tinh','done','no_remaining');
      });
      untimed('exp','EXP',C.enableExp,()=>{
        const d=expData();
        if(!d)add('exp','EXP','unknown','model_missing');
        else if(d.n>0)act('exp','EXP','remaining_'+d.n);
        else add('exp','EXP','done','no_remaining');
      });
      untimed('thanthu','Thần Thú',true,()=>{
        if(__getKVPV0()?.handlesInfinite?.()){
          add('thanthu','Thần Thú','excluded','handled_by_infinite_controller');return;}
        const d=thanThuData();
        if(!d)rpClassify('thanthu','Thần Thú',561);
        else if(d.yes&&d.tab&&d.t&&d.valid3)act('thanthu','Thần Thú','boss_remaining');
        else if(d.yes)act('thanthu','Thần Thú','boss_sync_incomplete_rp_on');
        else add('thanthu','Thần Thú','deferred','no_red_dot',Math.max(due.thanthu,at+60000));
      });
      untimed('bossnhom','Boss Nhóm',true,()=>{
        const d=nhomData();
        if(!d)rpClassify('bossnhom','Boss Nhóm',36);
        else if(d.n===0)add('bossnhom','Boss Nhóm','done','no_remaining');
        else if(d.n>0&&d.t&&d.yes)act('bossnhom','Boss Nhóm','remaining_'+d.n);
        else if(d.n>0)add('bossnhom','Boss Nhóm','deferred','waiting_eligible_boss',
          Math.max(due.bossnhom,at+60000));
        else rpClassify('bossnhom','Boss Nhóm',36);
      });
      untimed('manhoang','Boss Mãn Hoang',true,()=>{
        const d=manData();
        if(!d)rpClassify('manhoang','Boss Mãn Hoang',44);
        else if(d.autoItem)add('manhoang','Boss Mãn Hoang','excluded','auto_item_policy');
        else if(!Number.isFinite(d.strength))
          rpClassify('manhoang','Boss Mãn Hoang',44);
        else if(d.strength<=0)add('manhoang','Boss Mãn Hoang','done','no_strength_remaining');
        else if(d.yes&&d.ids.some(id=>alive(bossFlag(id))))
          act('manhoang','Boss Mãn Hoang','boss_remaining');
        else add('manhoang','Boss Mãn Hoang','deferred','waiting_boss_or_red_dot',
          Math.max(due.manhoang,at+60000));
      });
      untimed('yeuvuong','Yêu Vương',C.enableYeuVuong,()=>{
        const d=yeuData();
        if(!d)rpClassify('yeuvuong','Yêu Vương',37);
        else if(d.n===0)add('yeuvuong','Yêu Vương','done','no_remaining');
        else if(d.n>0&&d.t)act('yeuvuong','Yêu Vương','remaining_'+d.n);
        else if(d.n>0)add('yeuvuong','Yêu Vương','deferred','waiting_eligible_boss',
          Math.max(due.yeuvuong,at+60000));
        else rpClassify('yeuvuong','Yêu Vương',37);
      });
      untimed('compose','Ghép Đá Hồn/Đạo Cụ',C.enableCompose,()=>{
        if(!composeBag())add('compose','Ghép Đá Hồn/Đạo Cụ','unknown','model_missing');
        else if(composeCandidates().length>0)
          act('compose','Ghép Đá Hồn/Đạo Cụ','recipe_ready');
        else add('compose','Ghép Đá Hồn/Đạo Cụ','done','no_recipe_ready');
      });
      untimed('tuyethoc','Tuyệt Học',C.enableTuyetHoc,()=>{
        const d=tuyetHocData(false);
        if(!d)add('tuyethoc','Tuyệt Học','unknown','model_missing');
        else if(d.can)act('tuyethoc','Tuyệt Học','upgrade_available');
        else add('tuyethoc','Tuyệt Học','done','no_upgrade_available');
      });
      untimed('smelt','Dung Luyện',
        !!(C.smeltEnabled.equip||C.smeltEnabled.holy||C.smeltEnabled.pet),()=>{
        const b=_Ba?._Ic?._aQ?.ins,im=_Ba?._MT?.immortalsEquipSb?._Mtt?.ins;
        if(!b||typeof b.getCanFusionItems!=='function'||
           typeof b.getAnmlFusions!=='function'){
          add('smelt','Dung Luyện','unknown','model_missing');return;}
        // Same lists smeltData() reads, minus its native refresh call.
        const s={equip:b.getCanFusionItems(),holy:im?.getSmeltRank?.(),
          pet:b.getAnmlFusions(850)};
        let deferredAt=0,belowDrain=false;
        for(const key of ['equip','holy','pet']){
          if(!C.smeltEnabled[key])continue;
          const n=smeltEligible(s,key).length;
          if(!n)continue;
          if(key==='equip'&&!smeltDrainEquip&&n<25){belowDrain=true;continue;}
          if(blocked('smelt')||blocked('smelt_'+key)||at<smeltBackoff[key]){
            deferredAt=Math.max(deferredAt,blocks.smelt||0,
              blocks['smelt_'+key]||0,smeltBackoff[key]||0);continue;}
          act('smelt','Dung Luyện','eligible_'+key+'_'+n);return;
        }
        if(deferredAt>at)add('smelt','Dung Luyện','deferred','cooldown_backoff',deferredAt);
        else if(belowDrain)add('smelt','Dung Luyện','excluded','drain_not_armed_below_25');
        else add('smelt','Dung Luyện','done','nothing_eligible');
      });
      return slice('ok',null);
    }catch(e){
      items.length=0;seen.clear();
      add('daily','Daily','unknown','remaining_work_error');
      return slice('unknown','remaining_work_error');
    }
  }

  function status(print=false) {
    releaseStaleJob();
    for(const k of Object.keys(blocks))if(blocks[k]<=now())delete blocks[k];
    const hong=job?.type==='honghoang'?hongData():null;
    const dcSt=dcData(),thSt=tuyetHocData(false);
    const rw=remainingWork(),rwAll=rw.items,rwItems=rwAll.filter(i=>i.state==='actionable');
    const out={running:!!timer,job:job?.type||'rảnh',step:job?.step||'-',
      hongHoangJob:hong?{
        step:job.step,count:hong.count,max:hong.max,
        gathering:_Ba?._K_t?._Z7t?.ins?.gathering===true,
        panelOpen:hong.ui?.isOpened?.(215)===true,
        lastPanelOpenAt:Number(job.target?.lastPanelOpenAt)||0,
        lastRetargetAt:Number(job.target?.lastRetargetAt)||0
      }:null,
      daoTri:{reason:daoState.reason,attempts:daoState.attempts,doneToday:daoState.doneDay===daoDayKey(),step:job?.type==='daotri'?job.step:null,luotCon:job?.type==='daotri'?daoData().remaining:null,soLanBam:job?.type==='daotri'?(job.target?.catches||0):0,choServer:job?.type==='daotri'?job.target?.awaiting:null},
      dinhCao:{reason:dcReason,khungGio:dcWindow(),daVao:dcEntries,thuVao:dcTries,serverMo:dcSt.open,
        cfgMatch:dcSt.configMatch,scene:scene(),tang:dcFloor(),ruong:{daNhan:dcTop.claimed,
        soLanThu:dcTop.tries,npcId:dcTop.npcId,lyDo:dcTop.reason}},
      tuLa:{reason:tuLaReason,khungGio:tuLaWindow(),daVao:tuLaJoined,thuVao:tuLaTries,serverMo:tuLaData().opened,scene:scene(),doneToday:tuLaDoneDay===tuLaDate},
      vinhDu:{reason:vinhReason,khungGio:vinhWindow(),daVao:vinhConfirmed,thuVao:vinhEnterAttempts,coChienDoi:vinhData().hasTeam,serverMo:vinhData().open,scene:scene()},hongHoang:{reason:hongReason,attempts:hongAttempts,slot:hongSlot,doneSlot:hongDoneSlot===hongSlotKey()},
      smelt:!!timer && job?.type==='smelt'?'Auto vẫn BẬT':'-',
      smeltTab:job?.type==='smelt' ? job.target?.sent?.name || '-' : '-',
      tuyetHoc:{red19:thSt?.red??false,duNang:thSt?.can??false,gui:tuyetHocState.requests,capNhat:tuyetHocState.success,loi:tuyetHocState.failed,dangXuLy:job?.type==='tuyethoc'},
      ghep:{da:composeState.success.stone,daoCu:composeState.success.props,loi:composeState.fail,dangGhep:job?.type==='compose',ack:composeState.watcher},
      smeltBatches:job?.type==='smelt' ? job.target?.batches : 0,
      smeltAckReady:smeltListenersInstalled,
      done:{...completed},
      blocks:{...blocks},
      deferredJob:deferredRedDotJob?.type||null,
      deferredAgeMs:deferredRedDotJob?now()-deferredRedDotJob.started:null,
      deferredStepAgeMs:deferredRedDotJob?now()-deferredRedDotJob.at:null,
      unknownSince:Object.fromEntries(unknownSince),
      completedDay,
      ghostReleases,
      jobStuck:!!job&&now()-job.started>300000,
      serverDriftMs:serverMs()-Date.now(),
      msToReset05:((300-(vnClock().h*60+vnClock().min)+1440)%1440)*60000,
      msToClose17:((1020-(vnClock().h*60+vnClock().min)+1440)%1440)*60000,
      vnClock:vnClock(),
      jobAgeMs:job?now()-job.started:null,
      jobStepAgeMs:job?now()-job.at:null,
      jobDeadMs:job&&job.deadAt?now()-job.deadAt:null,
      idleUntilMs:Math.max(0,idleUntil-now()),
      scene:scene(),common:common(),
      completedCount:Object.values(completed).reduce((a,b)=>a+b,0),
      completedTypes:Object.keys(completed).length,
      watchdogFails:{...watchdogFails},
      dueCount:Object.values(due).filter(v=>v>now()).length,
      blocksCount:Object.keys(blocks).length,
      blocksLongestMs:Object.keys(blocks).length?Math.max(...Object.values(blocks))-now():null,
      unknownCount:unknownSince.size,
      unknownOldestMs:unknownSince.size?now()-Math.min(...unknownSince.values()):null,
      unknownBlockingTimed:unknownSince.size>0&&rwItems.some(i=>i.rank===5&&i.slackMs<900000),
      timedCrossReset:rwItems.some(i=>i.rank===5&&i.deadlineAt>now()+((300-(vnClock().h*60+vnClock().min)+1440)%1440)*60000),
      redDotCooldownCount:Object.values(redDotNextAt).filter(v=>v>now()).length,
      summary:`job=${job?.type||'none'} done=${Object.values(completed).reduce((a,b)=>a+b,0)} unknown=${unknownSince.size} urgent=${rwItems.filter(i=>i.slackMs<900000).length} timed=${rwItems.filter(i=>i.rank===5).sort((a,b)=>a.deadlineAt-b.deadlineAt)[0]?.id||'none'} ghost=${ghostReleases} health=${unknownSince.size||Object.keys(watchdogFails).length||(job&&now()-job.started>300000)||rwItems.some(i=>i.slackMs<900000)||now()-rw.at>rw.ttlMs?'warn':'ok'} drift=${serverMs()-Date.now()} unknown=${unknownSince.size} next=${rwItems.filter(i=>i.rank===5).sort((a,b)=>a.deadlineAt-b.deadlineAt)[0]?.id||'none'} job=${job?.type||'none'} deferred=${deferredRedDotJob?.type||'none'} close=${((1020-(vnClock().h*60+vnClock().min)+1440)%1440)*60000} reset=${((300-(vnClock().h*60+vnClock().min)+1440)%1440)*60000} done=${Object.values(completed).reduce((a,b)=>a+b,0)} types=${Object.keys(completed).length} act=${rwItems.length} def=${rwAll.filter(i=>i.state==='deferred').length} rw=${rwAll.length} exc=${rwAll.filter(i=>i.state==='excluded').length} unk=${rwAll.filter(i=>i.state==='unknown').length} qual=${rw.quality} why=${rw.unknownReason??'none'} ttl=${rw.ttlMs} src=${rw.source} actor=${rw.actor??'none'} rwage=${now()-rw.at} fresh=${now()-rw.at<=rw.ttlMs} trank=${rwItems.filter(i=>i.rank===5).sort((a,b)=>a.deadlineAt-b.deadlineAt)[0]?.rank??'none'} tcount=${rwItems.filter(i=>i.rank===5).length} dcount=${rwItems.filter(i=>i.rank===30).length} minrank=${rwItems.length?Math.min(...rwItems.map(i=>i.rank)):'none'} maxrank=${rwItems.length?Math.max(...rwItems.map(i=>i.rank)):'none'} rspread=${rwItems.length?Math.max(...rwItems.map(i=>i.rank))-Math.min(...rwItems.map(i=>i.rank)):'none'} avgrank=${rwItems.length?(rwItems.reduce((a,i)=>a+i.rank,0)/rwItems.length).toFixed(1):'none'} ev=${rwItems.reduce((a,i)=>a+(i.ev||0),0).toFixed(1)} dur=${Math.round(rwItems.reduce((a,i)=>a+(i.durationMs||0),0)/60000)}m slack=${Math.round(rwItems.reduce((a,i)=>a+(i.slackMs||0),0)/60000)}m feas=${rwItems.filter(i=>i.feasible).length} deadline=${rwItems.length?Math.round((Math.min(...rwItems.map(i=>i.deadlineAt))-now())/60000)+'m':'none'} last=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.deadlineAt))-now())/60000)+'m':'none'} spread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.deadlineAt))-Math.min(...rwItems.map(i=>i.deadlineAt)))/60000)+'m':'none'} relspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.releaseAt))-Math.min(...rwItems.map(i=>i.releaseAt)))/60000)+'m':'none'} evspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.ev||0))-Math.min(...rwItems.map(i=>i.ev||0)))*10)/10:'none'} durspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.durationMs||0))-Math.min(...rwItems.map(i=>i.durationMs||0)))/60000)+'m':'none'} slackspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.slackMs||0))-Math.min(...rwItems.map(i=>i.slackMs||0)))/60000)+'m':'none'} succspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.successRate||0))-Math.min(...rwItems.map(i=>i.successRate||0)))*100)/100:'none'} winspread=${rwItems.length?Math.round((Math.max(...rwItems.map(i=>i.deadlineAt-i.releaseAt))-Math.min(...rwItems.map(i=>i.deadlineAt-i.releaseAt)))/60000)+'m':'none'} avgwin=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-i.releaseAt),0)/rwItems.length/60000)+'m':'none'} avgsl=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.slackMs||0),0)/rwItems.length/60000)+'m':'none'} avgdur=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.durationMs||0),0)/rwItems.length/60000)+'m':'none'} avgev=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.ev||0),0)/rwItems.length*100)/100:'none'} avgsucc=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.successRate||0),0)/rwItems.length*100)/100:'none'} maxev=${rwItems.length?Math.max(...rwItems.map(i=>i.ev||0)):'none'} minev=${rwItems.length?Math.min(...rwItems.map(i=>i.ev||0)):'none'} maxsucc=${rwItems.length?Math.max(...rwItems.map(i=>i.successRate||0)):'none'} minsucc=${rwItems.length?Math.min(...rwItems.map(i=>i.successRate||0)):'none'} maxdur=${rwItems.length?Math.round(Math.max(...rwItems.map(i=>i.durationMs||0))/60000):'none'}m mindig=${rwItems.length?Math.round(Math.min(...rwItems.map(i=>i.durationMs||0))/60000):'none'}m maxsl=${rwItems.length?Math.round(Math.max(...rwItems.map(i=>i.slackMs||0))/60000):'none'}m maxwin=${rwItems.length?Math.round(Math.max(...rwItems.map(i=>i.deadlineAt-i.releaseAt))/60000):'none'}m minwin=${rwItems.length?Math.round(Math.min(...rwItems.map(i=>i.deadlineAt-i.releaseAt))/60000):'none'}m wintot=${Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-i.releaseAt),0)/60000)}m ranktot=${rwItems.reduce((a,i)=>a+i.rank,0)} succtot=${Math.round(rwItems.reduce((a,i)=>a+(i.successRate||0),0)*100)/100} deadtot=${Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-now()),0)/60000)}m reltot=${Math.round(rwItems.reduce((a,i)=>a+(i.releaseAt-now()),0)/60000)}m avgdead=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-now()),0)/rwItems.length/60000):'none'}m avgrel=${rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.releaseAt-now()),0)/rwItems.length/60000):'none'}m medsl=${rwItems.length?Math.round([...rwItems].sort((a,b)=>a.slackMs-b.slackMs)[Math.floor(rwItems.length/2)].slackMs/60000):'none'}m meddur=${rwItems.length?Math.round([...rwItems].sort((a,b)=>a.durationMs-b.durationMs)[Math.floor(rwItems.length/2)].durationMs/60000):'none'}m medev=${rwItems.length?[...rwItems].sort((a,b)=>a.ev-b.ev)[Math.floor(rwItems.length/2)].ev.toFixed(1):'none'} medsucc=${rwItems.length?[...rwItems].sort((a,b)=>a.successRate-b.successRate)[Math.floor(rwItems.length/2)].successRate.toFixed(2):'none'} medrank=${rwItems.length?[...rwItems].sort((a,b)=>a.rank-b.rank)[Math.floor(rwItems.length/2)].rank:'none'} medwin=${rwItems.length?Math.round(((i)=>i.deadlineAt-i.releaseAt)([...rwItems].sort((a,b)=>(a.deadlineAt-a.releaseAt)-(b.deadlineAt-b.releaseAt))[Math.floor(rwItems.length/2)])/60000):'none'}m meddead=${rwItems.length?Math.round(([...rwItems].sort((a,b)=>a.deadlineAt-b.deadlineAt)[Math.floor(rwItems.length/2)].deadlineAt-now())/60000):'none'}m medrel=${rwItems.length?Math.round(([...rwItems].sort((a,b)=>a.releaseAt-b.releaseAt)[Math.floor(rwItems.length/2)].releaseAt-now())/60000):'none'}m q1sl=${rwItems.length?Math.round([...rwItems].sort((a,b)=>a.slackMs-b.slackMs)[Math.floor(rwItems.length/4)].slackMs/60000):'none'}m`,
      health:unknownSince.size||Object.keys(watchdogFails).length||(job&&now()-job.started>300000)||rwItems.some(i=>i.slackMs<900000)||now()-rw.at>rw.ttlMs?'warn':'ok',
      nextDueInMs:Math.min(...Object.values(due).filter(v=>v>now()),Infinity)===Infinity?null:Math.min(...Object.values(due).filter(v=>v>now()))-now(),
      learnedJobs:learnedDuration.size,
      durationSamples:[...learnedDuration.values()].reduce((a,v)=>a+v.n,0),
      avgSuccessRate:successRate.size?Math.round([...successRate.values()].reduce((a,v)=>a+v.rate,0)/successRate.size*100)/100:null,
      successSamples:[...successRate.values()].reduce((a,v)=>a+v.n,0),
      actionableCount:rwItems.length,
      deferredCount:rwAll.filter(i=>i.state==='deferred').length,
      doneCount:rwAll.filter(i=>i.state==='done').length,
      excludedCount:rwAll.filter(i=>i.state==='excluded').length,
      unknownRwCount:rwAll.filter(i=>i.state==='unknown').length,
      rwQuality:rw.quality,
      rwUnknownReason:rw.unknownReason??null,
      rwTtlMs:rw.ttlMs,
      rwSource:rw.source,
      rwActor:rw.actor,
      rwAtAgeMs:now()-rw.at,
      rwFresh:now()-rw.at<=rw.ttlMs,
      urgentCount:rwItems.filter(i=>i.slackMs<900000).length,
      infeasibleCount:rwItems.filter(i=>!i.feasible).length,
      timedOverlap:rwItems.filter(i=>i.rank===5).length,
      nextTimedId:rwItems.filter(i=>i.rank===5).sort((a,b)=>a.deadlineAt-b.deadlineAt)[0]?.id||null,
      nextTimedRank:rwItems.filter(i=>i.rank===5).sort((a,b)=>a.deadlineAt-b.deadlineAt)[0]?.rank??null,
      timedCount:rwItems.filter(i=>i.rank===5).length,
      dailyCount:rwItems.filter(i=>i.rank===30).length,
      minRank:rwItems.length?Math.min(...rwItems.map(i=>i.rank)):null,
      maxRank:rwItems.length?Math.max(...rwItems.map(i=>i.rank)):null,
      rankSpread:rwItems.length?Math.max(...rwItems.map(i=>i.rank))-Math.min(...rwItems.map(i=>i.rank)):null,
      avgRank:rwItems.length?rwItems.reduce((a,i)=>a+i.rank,0)/rwItems.length:null,
      evTotal:rwItems.reduce((a,i)=>a+(i.ev||0),0),
      durationTotalMs:rwItems.reduce((a,i)=>a+(i.durationMs||0),0),
      slackTotalMs:rwItems.reduce((a,i)=>a+(i.slackMs||0),0),
      feasibleCount:rwItems.filter(i=>i.feasible).length,
      nextDeadlineMs:rwItems.length?Math.min(...rwItems.map(i=>i.deadlineAt))-now():null,
      lastDeadlineMs:rwItems.length?Math.max(...rwItems.map(i=>i.deadlineAt))-now():null,
      deadlineSpreadMs:rwItems.length?Math.max(...rwItems.map(i=>i.deadlineAt))-Math.min(...rwItems.map(i=>i.deadlineAt)):null,
      releaseSpreadMs:rwItems.length?Math.max(...rwItems.map(i=>i.releaseAt))-Math.min(...rwItems.map(i=>i.releaseAt)):null,
      evSpread:rwItems.length?Math.max(...rwItems.map(i=>i.ev||0))-Math.min(...rwItems.map(i=>i.ev||0)):null,
      durationSpreadMs:rwItems.length?Math.max(...rwItems.map(i=>i.durationMs||0))-Math.min(...rwItems.map(i=>i.durationMs||0)):null,
      slackSpreadMs:rwItems.length?Math.max(...rwItems.map(i=>i.slackMs||0))-Math.min(...rwItems.map(i=>i.slackMs||0)):null,
      successSpread:rwItems.length?Math.max(...rwItems.map(i=>i.successRate||0))-Math.min(...rwItems.map(i=>i.successRate||0)):null,
      windowSpreadMs:rwItems.length?Math.max(...rwItems.map(i=>i.deadlineAt-i.releaseAt))-Math.min(...rwItems.map(i=>i.deadlineAt-i.releaseAt)):null,
      avgWindowMs:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-i.releaseAt),0)/rwItems.length):null,
      avgSlackMs:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.slackMs||0),0)/rwItems.length):null,
      avgDurationMs:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.durationMs||0),0)/rwItems.length):null,
      avgEv:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.ev||0),0)/rwItems.length*100)/100:null,
      avgSuccess:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.successRate||0),0)/rwItems.length*100)/100:null,
      maxEv:rwItems.length?Math.max(...rwItems.map(i=>i.ev||0)):null,
      minEv:rwItems.length?Math.min(...rwItems.map(i=>i.ev||0)):null,
      maxSuccess:rwItems.length?Math.max(...rwItems.map(i=>i.successRate||0)):null,
      minSuccess:rwItems.length?Math.min(...rwItems.map(i=>i.successRate||0)):null,
      maxDurationMs:rwItems.length?Math.max(...rwItems.map(i=>i.durationMs||0)):null,
      minDurationMs:rwItems.length?Math.min(...rwItems.map(i=>i.durationMs||0)):null,
      maxSlackMs:rwItems.length?Math.max(...rwItems.map(i=>i.slackMs||0)):null,
      maxWindowMs:rwItems.length?Math.max(...rwItems.map(i=>i.deadlineAt-i.releaseAt)):null,
      minWindowMs:rwItems.length?Math.min(...rwItems.map(i=>i.deadlineAt-i.releaseAt)):null,
      windowTotalMs:rwItems.reduce((a,i)=>a+(i.deadlineAt-i.releaseAt),0),
      rankTotal:rwItems.reduce((a,i)=>a+i.rank,0),
      successTotal:Math.round(rwItems.reduce((a,i)=>a+(i.successRate||0),0)*100)/100,
      deadlineTotalMs:rwItems.reduce((a,i)=>a+(i.deadlineAt-now()),0),
      releaseTotalMs:rwItems.reduce((a,i)=>a+(i.releaseAt-now()),0),
      avgDeadlineMs:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.deadlineAt-now()),0)/rwItems.length):null,
      avgReleaseMs:rwItems.length?Math.round(rwItems.reduce((a,i)=>a+(i.releaseAt-now()),0)/rwItems.length):null,
      medianSlackMs:rwItems.length?[...rwItems].sort((a,b)=>a.slackMs-b.slackMs)[Math.floor(rwItems.length/2)].slackMs:null,
      medianDurationMs:rwItems.length?[...rwItems].sort((a,b)=>a.durationMs-b.durationMs)[Math.floor(rwItems.length/2)].durationMs:null,
      medianEv:rwItems.length?[...rwItems].sort((a,b)=>a.ev-b.ev)[Math.floor(rwItems.length/2)].ev:null,
      medianSuccess:rwItems.length?[...rwItems].sort((a,b)=>a.successRate-b.successRate)[Math.floor(rwItems.length/2)].successRate:null,
      medianRank:rwItems.length?[...rwItems].sort((a,b)=>a.rank-b.rank)[Math.floor(rwItems.length/2)].rank:null,
      medianWindowMs:rwItems.length?((i)=>i.deadlineAt-i.releaseAt)([...rwItems].sort((a,b)=>(a.deadlineAt-a.releaseAt)-(b.deadlineAt-b.releaseAt))[Math.floor(rwItems.length/2)]):null,
      medianDeadlineMs:rwItems.length?[...rwItems].sort((a,b)=>a.deadlineAt-b.deadlineAt)[Math.floor(rwItems.length/2)].deadlineAt-now():null,
      medianReleaseMs:rwItems.length?[...rwItems].sort((a,b)=>a.releaseAt-b.releaseAt)[Math.floor(rwItems.length/2)].releaseAt-now():null,
      q1SlackMs:rwItems.length?[...rwItems].sort((a,b)=>a.slackMs-b.slackMs)[Math.floor(rwItems.length/4)].slackMs:null,
      nextTimedInMs:rwItems.filter(i=>i.rank===5).length?Math.min(...rwItems.filter(i=>i.rank===5).map(i=>i.releaseAt))-now():null,
      minSlackMs:rwItems.length?Math.min(...rwItems.map(i=>i.slackMs)):null,
      cpSceneStates:Object.fromEntries([21,68,44,22].map(t=>[t,boss()?.getCpSceneStateByType?.(t)??null])),
      questNative:(()=>{const m=_Ba?._zIt?._FIt?.ins;return m?{taskInfo:m.taskInfo??null,lastAward:m.getLastGotAwardTaskId?.()??null,finished:m.taskInfo?m.isTaskFinished?.(m.taskInfo[0])??null:null}:null;})(),
      redDotNextAt:Object.fromEntries(Object.entries(redDotNextAt).filter(([,v])=>v>now())),
      due:Object.fromEntries(Object.entries(due).filter(([,v])=>v>now())),
      team:job?.type==='tinhthan'?{...team,members:Number(starRefs()?.model?.teamLength)||0}:null,
      tienDuyen:job?.type==='tienduyen' ? {step:job.step,before:job.target?.before} : null,
      thuHoThuyTinhJob:job?.type==='crystal'?(()=>{const cd=crystalData();return {step:job.step,doKho:job.target?.difficulty,soNguoi:cd?.members,lanDanh:cd?.m?.curWare,ketQua:job.target?.result};})():null,
      thanThuProgress:job?.type==='thanthu' ? Object.keys(job.target?.defeated||{}).length+'/3' : '-',
      thanThuCheck:kvpvViDateTime(Math.max(now(),due.thanthu)),
      bossNhomCheck:kvpvViDateTime(Math.max(now(),due.bossnhom)),
      tuVuot:{fails:tuVuot.failures,max:C.tuVuotMaxConsecutiveFailures,
        loiVao:tuVuot.rejected,daKhoa:tuVuot.stopped,lyDo:tuVuot.reason},
      lichDangMo:C.enableEventSchedule?eventScheduleStatus().active.map(__captureESMFunction((__esmLocal274=(x=>x.name)),"")):[],
      tienTonTrace:{dangGhi:tienTonState.active,soLenh:tienTonState.calls.length,trongGio:tienTonWindow()},
      hongHoangSapMo:preparingHongHoang()?.time||'-'};
    if(print)console.log(out);return out;
  }
__esmLocal273=status;

  function check() {
    const cry=crystalData();
    const a=smeltData(), e=expData(),td=tienDuyenData(),th=thanThuData(),bn=nhomData(),mh=manData(),yv=yeuData(),star=starRefs();
    const c=vnTime();
    const hong=hongData(),dc=dcData(),tl=tuLaData(),vd=vinhData(),dao=daoData(),thoc=tuyetHocData(false);
    const out={
      TranhBaDinhCao:C.enableDinhCao?`21:00-21:30; cfg=${dc.configMatch}; server mở=${dc.open}; vào=${dcEntries}; thử=${dcTries}`:'đã tắt',
      TuLaLoiDai:C.enableTuLa?`CN,T2-T5 20:30-20:45; server mở=${tl.opened}; map=${tl.map}; đã thử=${tuLaTries}; đã vào=${tuLaJoined}`:'đã tắt',
      ChienTruongVinhDu:C.enableVinhDu?`19:45-20:00; cảnh=${scene()}; server mở=${vd.open}; Chiến Đội=${vd.hasTeam}; đã thử=${vinhEnterAttempts}; đã vào=${vinhConfirmed}`:'đã tắt',
      DaoNguyenDaoTri:C.enableDaoTri?`19:00-19:30; scene=${scene()}; map=${mapNow()}; trong cảnh=${dao.inside}; còn bắt=${dao.remaining}; server mở=${dao.open}`:'đã tắt',
      HongHoang:C.enableHongHoang ? `ƯU TIÊN 1; mở=${hong.eventOpen}; lượt=${hong.count}/${hong.max}; map=${hong.map??'?'}; ứng viên=${hong.maps.join(',')||'?'}; Rương Pháp Thuật` : 'đã tắt',
      DungLuyen:a ? `Trang Bị=${a.counts.equip}; Thánh Trang hợp lệ=${smeltEligible(a,'holy').length}; Thần Thú=${a.counts.pet}; phản hồi=${smeltListenersInstalled}` : '?',
      TuyetHoc:C.enableTuyetHoc?`dấu19=${thoc?.red??false}; đủ nâng=${thoc?.can??false}; đã nâng=${tuyetHocState.success}; lỗi=${tuyetHocState.failed}`:'đã tắt',
      GhepDaHon_DaoCu:C.enableCompose?`Đá=${composeState.success.stone}; đạo cụ=${composeState.success.props}; có công thức=${composeCandidates().length}`:'đã tắt',EXP:e?`${e.n} lượt; dấu53=${e.yes}`:'?',
      ThuHoThuyTinh:cry ? `lượt=${cry.remaining}; dấu627=${cry.mark}; độ khó=${cry.difficulty??'?'}; tầng cao nhất=${cry.unlocked??'?'}; đội=${cry.members}/4; tự dựng tháp=${cry.autoTower}` : '?',
      TienDuyen:td?(td.readied ? `${td.remaining}/${td.total} lượt; dấu377=${td.yes}; kết duyên=${td.married}; gộp=${td.merge}` : 'đang tải số lượt'):'?',
      ThanThu:th?`dấu561=${th.yes}; boss=${th.all?.length??0}/3; theo dõi=${th.t?.id??'-'}`:'?',
      TinhThan:star?`Nguyên Lực=${star.model.strengthvalue}; Đội=${star.model.teamLength||0}`:'?',
      BossNhom:bn?`${bn.n} lượt; dấu36=${bn.yes}; boss=${bn.t?.[2]??'-'}`:'?',
      ManHoang:mh?`dấu44=${mh.yes}; thể lực=${mh.strength}`:'?',
      YeuVuong:yv?`${yv.n} lượt; boss=${yv.t?.[2]??'-'}`:'?',
      TienTuyen:c.frontline||'ngoài giờ',LanhDia:c.territory?'đang trong giờ':'ngoài giờ',
      HongHoangMode:C.enableHongHoang?'Ưu tiên 1: chỉ Rương Pháp Thuật':'đã tắt',
      TuVuot:`Thua ${tuVuot.failures} lần (tối đa 3 liên tiếp); lỗi vào ${tuVuot.rejected} lần; dừng=${tuVuot.stopped||!C.enableTuVuot}` ,
      LichSuKien:C.enableEventSchedule?`Bật; ${EVENT_SCHEDULE.length} loại sự kiện, KVPV_DAILY.lich()`:'tắt',
      TienTonDauKy:`19:30-19:45; tự ghép trận bằng luồng native; không điều khiển trận đấu`
    };
    console.table([out]);return out;
  }
__esmLocal275=check;

  function lich() {
    const ss=eventScheduleStatus();
    console.log('[LỊCH KVPV] Giờ VN:',ss.localTime);
    if(ss.active.length)console.table(ss.active.map(__captureESMFunction((__esmLocal277=(x=>({Sự_kiện:x.name,Giờ:x.time,Chế_độ:x.action,Điều_kiện:x.unlock||'-'}))),"")));
    else console.log('[LỊCH KVPV] Hiện không có sự kiện trong giờ.');
    console.table(ss.upcoming.map(__captureESMFunction((__esmLocal278=(x=>({Ngày:x.dateKey,Sự_kiện:x.name,Giờ:x.time,Chế_độ:x.action,Điều_kiện:x.unlock||'-'}))),"")));
    return ss;
  }
__esmLocal276=lich;

  function lichDay() {
    const wd=['CN','T2','T3','T4','T5','T6','T7'];
    const table=EVENT_SCHEDULE.map(__captureESMFunction((__esmLocal280=(e=>({
      Sự_kiện:e.name, Giờ:[...(e.slots||[]),...(e.instants||[]).map(__captureESMFunction((__esmLocal281=(x=>x+' (mốc)')),""))].join('; '),
      Thứ:e.days?e.days.map(__captureESMFunction((__esmLocal282=(d=>wd[d])),"")).join(', '):'Mỗi ngày',
      Chế_độ:e.action==='auto'?'Đã có auto':e.action==='trace'?'Ghi thao tác (chưa tự vào)':'Nhắc lịch', Điều_kiện:e.unlock||'-'
    }))),""));
    console.table(table);return table;
  }
__esmLocal279=lichDay;

  window.KVPV_TULA27=Object.freeze({version:'8.6.27',
    status:tuLaStatus,diagnostics:tuLaDiagnostics,
    // Read-only: uncertain reward locks can only clear on server state change/new day.
    rewards:__captureESMFunction((__esmLocal283=(()=>Array.from(tuLaClaims.entries()).map(__captureESMFunction((__esmLocal284=(([id,row])=>({id,...row}))),"")))),"rewards")});
  window.KVPV_DAILY={__build:window.__KVPV_BUNDLE_BUILD,vnTime:__captureESMFunction((()=>vnTime()),"vnTime"),
    quickState:__captureESMFunction((__esmLocal285=(()=>{const base={running:!!timer,owner:__getKVPV7()?.ownsProgression?.()===true?'red-dot':timer?'daily':'stopped',stoppedReason:null,job:job?.type||'rảnh',step:job?.step||'-',scene:scene(),jobStartedAt:job?.started??null,jobUpdatedAt:job?.at??null};
      // Reentrancy guard: common()->tower status->inOtherJob->quickState
      // recursed ~20 deep per call (live stack 2026-12-19), a real lag
      // source. Nested calls return the lite shape without common().
      if(quickStateDepth>0)return {...base,common:null};
      quickStateDepth++;try{return {...base,common:common()};}finally{quickStateDepth--;}
    })),"quickState"),
    delegateThanThu:__captureESMFunction((__esmLocal286=(()=>{if(job?.type!=='thanthu')return false;finish(true,'Thần Thú chuyển cho bộ điều khiển Vô Hạn → tầng 2');return true;})),"delegateThanThu"),
    configureTimeline,
    redDotDispatch,redDotTick,
    smelt25Status:__captureESMFunction((__esmLocal287=(()=>{const d=smeltData(),ids=smeltEligible(d,'equip').map(__captureESMFunction((__esmLocal288=(x=>Number(x[2]))),""));const r={enabled:C.smeltEnabled.equip,eligible:ids.length,threshold:25,draining:smeltDrainEquip,currentJob:job?.type||'rảnh',lastAck:smeltAck.equip,backoffUntil:smeltBackoff.equip||0,firstIds:ids.slice(0,25)};console.log('[SMELT25]',r);return r;})),"smelt25Status"),
    smelt25Stop:__captureESMFunction((__esmLocal289=(()=>{C.smeltEnabled.equip=false;smeltDrainEquip=false;return C.smeltEnabled.equip;})),"smelt25Stop"),
    smelt25Start:__captureESMFunction((__esmLocal290=(()=>{C.smeltEnabled.equip=true;due.smelt=0;return C.smeltEnabled.equip;})),"smelt25Start"),
    tuVuotCanRun:__captureESMFunction((__esmLocal291=(()=>C.enableTuVuot&&!tuVuot.stopped)),"tuVuotCanRun"),
    eveningEventYield:tuVuotEveningYield,
    tuVuotIdleBlock,
    tuVuotIdle,
    tuVuotProgressTick:tuVuotObserve,
    start:()=>status(),stop,reset,check,status,remainingWork,config:C,teamStatus:__captureESMFunction((__esmLocal292=(()=>({...team,cloneId:C.tinhThanCloneId,enabled:C.enableTinhThan,members:Number(starRefs()?.model?.teamLength)||0}))),"teamStatus"),lich,lichDay,lichData:__captureESMFunction((__esmLocal293=(()=>eventScheduleStatus())),"lichData"),lichEvents:__captureESMFunction((__esmLocal294=(()=>EVENT_SCHEDULE.map(__captureESMFunction((__esmLocal295=(x=>({...x}))),"")))),"lichEvents"),tienTonTrace,tuVuotStatus,tuVuotReset,tuVuotStart,tuVuotStop,composeStatus,composePreview,tuyetHocStatus,tuLaStatus,dinhCaoStatus,vinhDu:__captureESMFunction((__esmLocal296=(()=>{const d=vinhData();const x={reason:vinhReason,gioVN:kvpvViClockText(),trongGio:vinhWindow(),coChienDoi:d.hasTeam,serverMo:d.open,hetCho:d.ready,dangTrongTran:d.inside,soLanThu:vinhEnterAttempts,soLanDaVao:vinhConfirmed};console.table([x]);return x;})),"vinhDu")};
  window.KVPV_EVENING_STATUS=()=>({tuLa:{reason:tuLaReason,doneToday:tuLaDoneDay===tuLaDate,tries:tuLaTries},hongHoang:{reason:hongReason,attempts:hongAttempts,doneSlot:hongDoneSlot===hongSlotKey()}});
  window.KVPV_RED_DOT_TASKS=Object.freeze({dispatch:redDotDispatch,tick:redDotTick});
  for(const id of [36,37,44])__getKVPV7()?.register?.(id,{name:({36:'Boss Nhóm',37:'Yêu Vương',44:'Boss Mãn Hoang'})[id],module:'src/03-daily-core.js',route:'red-dot targeted dispatcher using verified existing handler',automatic:true,handler:__captureESMFunction((__esmLocal297=(()=>redDotDispatch(id))),"handler")});
  // 5118 bảng boss vừa đồng bộ, 5122 boss chết/hồi sinh, 5120 số lần còn lại. Chạy sau notify để không đụng giữa updBsInfos.
  const bossTableListener={ready:false,queued:false,on(){
    if(bossTableListener.queued)return;bossTableListener.queued=true;
    const later=W.setTimeout;
    if(typeof later!=='function'){bossTableListener.queued=false;return;}
    later(()=>{bossTableListener.queued=false;for(const id of [36,37,44]){try{redDotDispatch(id);}catch(e){console.warn('[KVPV bảng boss]',id,e);}}});
  }};
  function watchBossTable(){
    const notify=W._Sa?.notify;
    if(bossTableListener.ready||typeof notify?.on!=='function'||typeof notify?.off!=='function')return;
    for(const code of [5118,5122,5120])notify.on(code,bossTableListener,bossTableListener.on);
    bossTableListener.ready=true;
  }
  function unwatchBossTable(){
    const notify=W._Sa?.notify;
    if(!bossTableListener.ready||typeof notify?.off!=='function')return;
    for(const code of [5118,5122,5120])notify.off(code,bossTableListener,bossTableListener.on);
    bossTableListener.ready=false;
  }
  watchBossTable();
  window.KVPV_TD925=Object.freeze({installed:true,version:'9.2.5',config:td925Cfg,
    status:td925Status,history:__captureESMFunction((__esmLocal298=(()=>td925.history.slice())),"history"),
    diag:__captureESMFunction((__esmLocal299=(()=>({run:td925Status(),pending:job?.type==='tienduyen'?job.target:null}))),"diag"),
    
    enable:__captureESMFunction((__esmLocal300=(()=>{C.enableTienDuyen=true;return true;})),"enable"),
    disable:__captureESMFunction((__esmLocal301=(()=>{C.enableTienDuyen=false;return true;})),"disable")});
  console.log('✅ Red-dot task handlers đã nạp; bộ điều phối daily đã tắt.');
})),""))();

 if(__getKVPV2()?.config){
  const c=__getKVPV2().config;
  c.enableCompose=false;c.enableTuyetHoc=false;c.enableRingUpgrade=false;
  if(c.smeltEnabled)Object.assign(c.smeltEnabled,{equip:false,holy:false,pet:false});
  W.__KVPV_DAILY_MIGRATION={actor,source:'historical-v11.5',safety:'no-upgrade',at:Date.now()};
 }
})),""))();

}
export {getKVPV_DAILY} from '../api.mjs';
export {getKVPV_RED_DOT_TASKS} from '../api.mjs';
export {getKVPV_TD925} from '../api.mjs';
export {getKVPV_TULA27} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_DAILY(){return globalThis.KVPV_DAILY;},
  get KVPV_RED_DOT_TASKS(){return globalThis.KVPV_RED_DOT_TASKS;},
  get KVPV_TD925(){return globalThis.KVPV_TD925;},
  get KVPV_TULA27(){return globalThis.KVPV_TULA27;},
});