/* ===== KVPV SRC =====
 * Việc gắn với đúng tài khoản đang đăng nhập. Sai actor hoặc halt thì return ngay.
 * Tắt marryBattle và macLan nếu config còn cloneId. Xóa tinhThanCloneId khi id clone trống, không đúng dạng, hoặc trùng actor chính.
 * install(name, fn) giữ module đang running hoặc còn pending. Chỉ cài lại khi module cũ đã dừng sạch.
 * Các tính năng bên dưới chỉ dành cho account đã cấu hình trong file, không copy sang account khác.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khung account: kiểm tra actor, install(), sleep()
 *   2. KVPV_FAST927 — cấu hình clone, tắt marryBattle/macLan (9.2.7)
 *   3. KVPV_ASYNC928 — quét async, pauseStage/resumeStage, history (9.2.8)
 *   4. KVPV_QUEST929 — lane nhiệm vụ: taskLane / queueLane / healthLane (9.2.9)
 *   5. KVPV_RUNES930 — rune: recipe, preview, ACK
 *   6. KVPV_RUNE_INLAY931 — khảm rune
 *   7. KVPV_STAR_REWARD932 — thưởng sao
 *   8. KVPV_BEAUTY933 — ngoại hình / kích hoạt
 *   9. KVPV_ESCORT934 — hộ tống tiên nữ (chỉ x2)
 *   10. api công khai (Object.freeze)
 */
import {getKVPV_ASYNC928 as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_EVENTS25 as __getKVPV3,getKVPV_FAST927 as __getKVPV4,getKVPV_QUEST929 as __getKVPV5,getKVPV_RUNES930 as __getKVPV6,getKVPV_RUNE_INLAY931 as __getKVPV7,getKVPV_STAR_REWARD932 as __getKVPV8,getKVPV_TD925 as __getKVPV9,getKVPV_TOWER_MANUAL925 as __getKVPV10,getKVPV_UPGRADES as __getKVPV11,getKVPV_V1 as __getKVPV12,getKVPV_V8 as __getKVPV13,getKVPV_V86 as __getKVPV14,getKVPV_V866 as __getKVPV15,getKVPV_V873 as __getKVPV16,getKVPV_V876 as __getKVPV17,getKVPV_V924_STAR as __getKVPV18} from '../api.mjs';
export function call_KVPV_ACCOUNT_FEATURES_status(...args){const target=globalThis["KVPV_ACCOUNT_FEATURES"];const fn=globalThis["KVPV_ACCOUNT_FEATURES"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_ACCOUNT_FEATURES.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_start(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_stop(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_status(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_report(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["report"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.report is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_history(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["history"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.history is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_pauseStage(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["pauseStage"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.pauseStage is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ASYNC928_resumeStage(...args){const target=globalThis["KVPV_ASYNC928"];const fn=globalThis["KVPV_ASYNC928"]?.["resumeStage"];if(typeof fn!=='function')throw Error("KVPV_ASYNC928.resumeStage is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_status(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_FAST927.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_start(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_FAST927.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_diagnostics(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["diagnostics"];if(typeof fn!=='function')throw Error("KVPV_FAST927.diagnostics is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_stopMonitor(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["stopMonitor"];if(typeof fn!=='function')throw Error("KVPV_FAST927.stopMonitor is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_disableDungeons(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["disableDungeons"];if(typeof fn!=='function')throw Error("KVPV_FAST927.disableDungeons is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FAST927_enableDungeons(...args){const target=globalThis["KVPV_FAST927"];const fn=globalThis["KVPV_FAST927"]?.["enableDungeons"];if(typeof fn!=='function')throw Error("KVPV_FAST927.enableDungeons is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_status(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TD925.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_enable(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["enable"];if(typeof fn!=='function')throw Error("KVPV_TD925.enable is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TD925_disable(...args){const target=globalThis["KVPV_TD925"];const fn=globalThis["KVPV_TD925"]?.["disable"];if(typeof fn!=='function')throw Error("KVPV_TD925.disable is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_install_1};
export {__esmLocal2 as local_sleep_2};
export {__esmLocal3 as local_anonymous_37_23_3};
export {__esmLocal4 as local_finish_4};
export {__esmLocal5 as local_anonymous_45_25_5};
export {__esmLocal6 as local_anonymous_47_1_6};
export {__esmLocal7 as local_actor_7};
export {__esmLocal8 as local_copy_8};
export {__esmLocal9 as local_couple_9};
export {__esmLocal10 as local_star_10};
export {__esmLocal11 as local_pane_11};
export {__esmLocal12 as local_common_12};
export {__esmLocal13 as local_scene_13};
export {__esmLocal14 as local_inQuest_14};
export {__esmLocal15 as local_fixedTeam_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local_status_17};
export {__esmLocal18 as local_enable_18};
export {__esmLocal19 as local_disable_19};
export {__esmLocal20 as local_start_20};
export {__esmLocal21 as local_anonymous_222_25_21};
export {__esmLocal22 as local_stopMonitor_22};
export {__esmLocal23 as local_monitor_23};
export {__esmLocal24 as local_disableDungeons_24};
export {__esmLocal25 as local_anonymous_278_26_25};
export {__esmLocal26 as local_anonymous_280_1_26};
export {__esmLocal27 as local_actor_27};
export {__esmLocal28 as local_daily_28};
export {__esmLocal29 as local_tower_29};
export {__esmLocal30 as local_stage_30};
export {__esmLocal31 as local_scene_31};
export {__esmLocal32 as local_mission_32};
export {__esmLocal33 as local_clock_33};
export {__esmLocal34 as local_safeError_34};
export {__esmLocal35 as local_note_35};
export {__esmLocal36 as local_belongs_36};
export {__esmLocal37 as local_loop_37};
export {__esmLocal38 as local_observeScene_38};
export {__esmLocal39 as local_observeStage_39};
export {__esmLocal40 as local_observeBackground_40};
export {__esmLocal41 as local_anonymous_458_14_41};
export {__esmLocal42 as local_status_42};
export {__esmLocal43 as local_anonymous_490_63_43};
export {__esmLocal44 as local_report_44};
export {__esmLocal45 as local_anonymous_500_46_45};
export {__esmLocal46 as local_pauseStage_46};
export {__esmLocal47 as local_resumeStage_47};
export {__esmLocal48 as local_stop_48};
export {__esmLocal49 as local_start_49};
export {__esmLocal50 as local_history_50};
export {__esmLocal51 as local_anonymous_590_26_51};
export {__esmLocal52 as local_anonymous_592_1_52};
export {__esmLocal53 as local_actor_53};
export {__esmLocal54 as local_now_54};
export {__esmLocal55 as local_D_55};
export {__esmLocal56 as local_F_56};
export {__esmLocal57 as local_Q_57};
export {__esmLocal58 as local_U_58};
export {__esmLocal59 as local_cfg_59};
export {__esmLocal60 as local_qtask_60};
export {__esmLocal61 as local_qs_61};
export {__esmLocal62 as local_common_62};
export {__esmLocal63 as local_scene_63};
export {__esmLocal64 as local_cleanError_64};
export {__esmLocal65 as local_emit_65};
export {__esmLocal66 as local_lane_66};
export {__esmLocal67 as local_taskSignature_67};
export {__esmLocal68 as local_executor_68};
export {__esmLocal69 as local_taskLane_69};
export {__esmLocal70 as local_towerManual_70};
export {__esmLocal71 as local_recoverCatalog_71};
export {__esmLocal72 as local_queueLane_72};
export {__esmLocal73 as local_healthLane_73};
export {__esmLocal74 as local_status_74};
export {__esmLocal75 as local_anonymous_892_63_75};
export {__esmLocal76 as local_report_76};
export {__esmLocal77 as local_stop_77};
export {__esmLocal78 as local_start_78};
export {__esmLocal79 as local_history_79};
export {__esmLocal80 as local_missing_80};
export {__esmLocal81 as local_anonymous_962_49_81};
export {__esmLocal82 as local_pause_82};
export {__esmLocal83 as local_resume_83};
export {__esmLocal84 as local_anonymous_976_26_84};
export {__esmLocal85 as local_anonymous_978_1_85};
export {__esmLocal86 as local_now_86};
export {__esmLocal87 as local_integer_87};
export {__esmLocal88 as local_norm_88};
export {__esmLocal89 as local_actor_89};
export {__esmLocal90 as local_rune_90};
export {__esmLocal91 as local_rpc_91};
export {__esmLocal92 as local_cfg_92};
export {__esmLocal93 as local_bag_93};
export {__esmLocal94 as local_quest_94};
export {__esmLocal95 as local_common_95};
export {__esmLocal96 as local_history_96};
export {__esmLocal97 as local_match_97};
export {__esmLocal98 as local_materialCount_98};
export {__esmLocal99 as local_baseData_99};
export {__esmLocal100 as local_anonymous_1126_17_100};
export {__esmLocal101 as local_anonymous_1136_56_101};
export {__esmLocal102 as local_ack_102};
export {__esmLocal103 as local_watch_103};
export {__esmLocal104 as local_preview_104};
export {__esmLocal105 as local_probe_105};
export {__esmLocal106 as local_run_106};
export {__esmLocal107 as local_status_107};
export {__esmLocal108 as local_start_108};
export {__esmLocal109 as local_match_109};
export {__esmLocal110 as local_callback_110};
export {__esmLocal111 as local_stop_111};
export {__esmLocal112 as local_history_112};
export {__esmLocal113 as local_report_113};
export {__esmLocal114 as local_anonymous_1318_31_114};
export {__esmLocal115 as local_anonymous_1320_1_115};
export {__esmLocal116 as local_time_116};
export {__esmLocal117 as local_asInt_117};
export {__esmLocal118 as local_norm_118};
export {__esmLocal119 as local_actor_119};
export {__esmLocal120 as local_model_120};
export {__esmLocal121 as local_rpc_121};
export {__esmLocal122 as local_bag_122};
export {__esmLocal123 as local_runeInfo_123};
export {__esmLocal124 as local_quest_124};
export {__esmLocal125 as local_common_125};
export {__esmLocal126 as local_log_126};
export {__esmLocal127 as local_match_127};
export {__esmLocal128 as local_snapshot_128};
export {__esmLocal129 as local_anonymous_1426_31_129};
export {__esmLocal130 as local_anonymous_1480_53_130};
export {__esmLocal131 as local_anonymous_1490_20_131};
export {__esmLocal132 as local_acknowledged_132};
export {__esmLocal133 as local_watch_133};
export {__esmLocal134 as local_preview_134};
export {__esmLocal135 as local_probe_135};
export {__esmLocal136 as local_run_136};
export {__esmLocal137 as local_status_137};
export {__esmLocal138 as local_stop_138};
export {__esmLocal139 as local_start_139};
export {__esmLocal140 as local_match_140};
export {__esmLocal141 as local_tick_141};
export {__esmLocal142 as local_history_142};
export {__esmLocal143 as local_report_143};
export {__esmLocal144 as local_anonymous_1676_32_144};
export {__esmLocal145 as local_anonymous_1678_1_145};
export {__esmLocal146 as local_now_146};
export {__esmLocal147 as local_game_147};
export {__esmLocal148 as local_actor_148};
export {__esmLocal149 as local_scene_149};
export {__esmLocal150 as local_model_150};
export {__esmLocal151 as local_native_151};
export {__esmLocal152 as local_inventory_152};
export {__esmLocal153 as local_queueBusy_153};
export {__esmLocal154 as local_log_154};
export {__esmLocal155 as local_bagSnapshot_155};
export {__esmLocal156 as local_anonymous_1772_49_156};
export {__esmLocal157 as local_anonymous_1776_12_157};
export {__esmLocal158 as local_rewardReady_158};
export {__esmLocal159 as local_progress_159};
export {__esmLocal160 as local_preview_160};
export {__esmLocal161 as local_tick_161};
export {__esmLocal162 as local_status_162};
export {__esmLocal163 as local_stop_163};
export {__esmLocal164 as local_start_164};
export {__esmLocal165 as local_cb_165};
export {__esmLocal166 as local_history_166};
export {__esmLocal167 as local_report_167};
export {__esmLocal168 as local_anonymous_2054_27_168};
export {__esmLocal169 as local_anonymous_2056_1_169};
export {__esmLocal170 as local_now_170};
export {__esmLocal171 as local_getGame_171};
export {__esmLocal172 as local_getConfig_172};
export {__esmLocal173 as local_actor_173};
export {__esmLocal174 as local_model_174};
export {__esmLocal175 as local_api_175};
export {__esmLocal176 as local_bag_176};
export {__esmLocal177 as local_num_177};
export {__esmLocal178 as local_record_178};
export {__esmLocal179 as local_getLevel_179};
export {__esmLocal180 as local_material_180};
export {__esmLocal181 as local_collect_181};
export {__esmLocal182 as local_anonymous_2166_17_182};
export {__esmLocal183 as local_reconcile_183};
export {__esmLocal184 as local_preview_184};
export {__esmLocal185 as local_tick_185};
export {__esmLocal186 as local_anonymous_2284_40_186};
export {__esmLocal187 as local_status_187};
export {__esmLocal188 as local_stop_188};
export {__esmLocal189 as local_start_189};
export {__esmLocal190 as local_cb_190};
export {__esmLocal191 as local_history_191};
export {__esmLocal192 as local_report_192};
export {__esmLocal193 as local_anonymous_2388_27_193};
export {__esmLocal194 as local_anonymous_2390_1_194};
export {__esmLocal195 as local_game_195};
export {__esmLocal196 as local_actor_196};
export {__esmLocal197 as local_model_197};
export {__esmLocal198 as local_api_198};
export {__esmLocal199 as local_now_199};
export {__esmLocal200 as local_utcDayVN_200};
export {__esmLocal201 as local_cacheKey_201};
export {__esmLocal202 as local_num_202};
export {__esmLocal203 as local_note_203};
export {__esmLocal204 as local_limit_204};
export {__esmLocal205 as local_limitAssist_205};
export {__esmLocal206 as local_limitAssistTarget_206};
export {__esmLocal207 as local_snapshot_207};
export {__esmLocal208 as local_anonymous_2446_23_208};
export {__esmLocal209 as local_assistTarget_209};
export {__esmLocal210 as local_anonymous_2469_31_210};
export {__esmLocal211 as local_anonymous_2470_88_211};
export {__esmLocal212 as local_anonymous_2471_12_212};
export {__esmLocal213 as local_saveLock_213};
export {__esmLocal214 as local_restoreLock_214};
export {__esmLocal215 as local_clearOnServerAck_215};
export {__esmLocal216 as local_anonymous_2513_57_216};
export {__esmLocal217 as local_anonymous_2513_155_217};
export {__esmLocal218 as local_legacyDisable_218};
export {__esmLocal219 as local_legacyPending_219};
export {__esmLocal220 as local_anonymous_2560_63_220};
export {__esmLocal221 as local_plan_221};
export {__esmLocal222 as local_doNative_222};
export {__esmLocal223 as local_tick_223};
export {__esmLocal224 as local_onFairy_224};
export {__esmLocal225 as local_attach_225};
export {__esmLocal226 as local_detach_226};
export {__esmLocal227 as local_start_227};
export {__esmLocal228 as local_job_228};
export {__esmLocal229 as local_stop_229};
export {__esmLocal230 as local_status_230};
export {__esmLocal231 as local_report_231};
export {__esmLocal232 as local_history_232};
export {__esmLocal233 as local_check_233};
export {__esmLocal234 as local_resetUnconfirmedAfterReview_234};
export {__esmLocal235 as local_status_235};
export {__esmLocal236 as local_anonymous_2825_88_236};
export function initialize(){





/* ---- [1] Khung account: kiểm tra actor, install(), sleep() ---- */
(__captureESMFunction((__esmLocal0=(() => {

  const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||''),results=[];

  if(!actor||actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)return;

  

  for(const key of ['marryBattle','macLan']){try{const m=W.KVPV?.[key];if(m?.config?.cloneId){m.stop?.();m.config.enabled=false;m.config.cloneId='';m.config.mainId=actor;}}catch(e){__getKVPV12()?.diagnostics?.record?.(e);}}

  // Preserve only a valid, distinct configured clone actor ID; reject stale placeholders.
  // A clone profile legitimately stores its OWN actor as tinhThanCloneId, so that
  // row must not be wiped there: wiping it stripped the clone of its identity and
  // every main/clone feature ran the main branch on the clone tab (Tiên Duyên
  // stopped collecting chests on the clone).
  const dailyConfig=__getKVPV2()?.config;
  if(dailyConfig){
    const clone=String(dailyConfig.tinhThanCloneId??'');
    const confMain=String(dailyConfig.tinhThanMainId??'').trim();
    const desktopRole=(()=>{try{return String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();}catch(_){return '';}})();
    const cloneProfile=desktopRole==='clone'||(/^[1-9]\d{4,24}$/.test(confMain)&&confMain!==actor);
    if(clone && (!/^[1-9]\d{4,24}$/.test(clone)||(clone===actor&&!cloneProfile)))
      dailyConfig.tinhThanCloneId='';
  }

  // `running` is only a usable "work in flight" signal when it belongs to the
  // module that publishes it. KVPV_FAST927 publishes `running: !!quickState().job`
  // - the AUTO DAILY job - so while the Daily was running (i.e. during normal
  // play) every hot reload answered 'preserved' and the NEW module code never
  // installed: the old closure, with its old logic and its own timer, kept
  // serving until F5. That module runs no RPC from its timer, so it has no
  // in-flight work worth protecting; only a real reservation may preserve it.
  const NO_PRESERVE_ON_RUNNING=Object.freeze({KVPV_FAST927:true});
  function install(name,fn){const old=W[name];

    if(old){try{const s=old.status?.(false);
      const fields=NO_PRESERVE_ON_RUNNING[name]?['pending','blocked']:['running','pending','blocked'];
      if(fields.some((k)=>!!s?.[k])){results.push({name,state:'preserved'});return;}}

      catch(e){results.push({name,state:'preserved_unknown',error:String(e)});return;}

      try{old.stopMonitor?.();old.stop?.();delete W[name];}catch(e){results.push({name,state:'cleanup_failed',error:String(e)});return;}}

    try{fn();results.push({name,state:W[name]?'ready':'dependencies_missing'});}catch(e){results.push({name,state:'error',error:String(e)});__getKVPV12()?.diagnostics?.record?.(e);}

  }
__esmLocal1=install;


  function sleep(ms,signal){
    return new Promise(__captureESMFunction((__esmLocal3=(resolve=>{
      if(signal.aborted){resolve(false);return;}
      let timer=null;
      const finish=__captureESMFunction((__esmLocal4=(()=>{clearTimeout(timer);signal.removeEventListener('abort',finish);resolve(!signal.aborted);})),"finish");
      signal.addEventListener('abort',finish,{once:true});
      timer=setTimeout(finish,ms);
    })),""));
  }
__esmLocal2=sleep;

/* ---- [2] KVPV_FAST927 — cấu hình clone, tắt marryBattle/macLan (9.2.7) ---- */
  install("KVPV_FAST927",__captureESMFunction((__esmLocal5=(()=>{

(__captureESMFunction((__esmLocal6=(() => {

 'use strict';

 const W=window, VERSION='9.2.7';

 try{__getKVPV4()?.stopMonitor?.();}catch(_){__getKVPV12()?.diagnostics?.record(_);}

 const actor=__captureESMFunction((__esmLocal7=(()=>String(window._Ba?._rJ?._O$?.ins?.actorId??''))),"actor");

 const main=String(window.__KVPV_OWN_ACTOR_ID||'');

 const copy=__captureESMFunction((__esmLocal8=(()=>typeof _Ba!=='undefined'?_Ba?._Yo?.marryCopy?._gOt?.ins:null)),"copy");

 const couple=__captureESMFunction((__esmLocal9=(()=>typeof _Ba!=='undefined'?_Ba?._Yo?._tdt?.instance:null)),"couple");

 const star=__captureESMFunction((__esmLocal10=(()=>typeof _Ba!=='undefined'?_Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance:null)),"star");

 const pane=__captureESMFunction((__esmLocal11=(()=>typeof _ft!=='undefined'?_ft?._Y4n?.ins:null)),"pane");

 const common=__captureESMFunction((__esmLocal12=(()=>typeof _Ba!=='undefined'&&_Ba?._$a?.SceneUtil?.isCommonScene===true)),"common");

 const scene=__captureESMFunction((__esmLocal13=(()=>typeof _Ba!=='undefined'?Number(_Ba?._$a?.SceneUtil?.curScene):null)),"scene");

 const inQuest=__captureESMFunction((__esmLocal14=(()=>typeof _Ba!=='undefined'&&!!_Ba?._$a?._yo?.ins?.isInMission)),"inQuest");

 const fixedTeam=__captureESMFunction((__esmLocal15=(()=>typeof _Ba!=='undefined'&&!!_Ba?._cm?._q3t?.ins?.getHasTeams?.())),"fixedTeam");

 let timer=null;

 let note='initialized';

 

 function status(print=true){

   const D=__getKVPV2(), q=D?.quickState?.()||{}, c=D?.config||{};

   const M=copy(), B=star(), C=couple();

   const copyReady=Array.isArray(M?.copyTime)&&M.copyTime.length>0;

   const total=Number(M?.maxCopyNum), used=Number(M?.copyFightNum);

   const remaining=copyReady&&Number.isFinite(total)&&Number.isFinite(used)?Math.max(0,total-used):null;

   const married=C?.isMarry?.()===true;

   const merged=M?.isCombin===true||M?.isCombin===1;

   const busy=q.job&&q.job!=='rảnh';

   const blockers=[];

   if(actor()!==main)blockers.push('Đang ở acc khác MAIN');

   if(!q.running)blockers.push('Auto Daily chưa chạy');

   if(busy)blockers.push('Auto đang xử lý: '+q.job+' / '+q.step);

   if(!common())blockers.push('Chưa ở bản đồ thường (scene '+scene()+')');

   if(fixedTeam())blockers.push('Đang ở tổ đội loại khác');

   if(common()&&inQuest())blockers.push('Game đang auto nhiệm vụ; ưu tiên Tiên Duyên/Tinh Thần được phép xét');

   let whyTD='Sẵn sàng, chờ lượt điều phối';

   if(!c.enableTienDuyen)whyTD='Đã tắt';

   else if(!M)whyTD='Model Tiên Duyên chưa tải';

   else if(!copyReady)whyTD='Dữ liệu lượt chưa tải; chỉ yêu cầu refresh có giới hạn';

   else if(!married)whyTD='Chưa kết duyên — không dùng Nguyên Bảo';

   else if(!(remaining>0))whyTD='Hết lượt';

   else if(merged)whyTD='Gộp lượt đang bật — không tự đánh';

   let whyStar='Sẵn sàng, chờ lượt điều phối';

   if(!c.enableTinhThan)whyStar='Đã tắt';

   else if(!B)whyStar='Model Tinh Thần chưa tải';

   else if(!Number.isFinite(Number(B.strengthvalue)))whyStar='Chưa tải Nguyên Lực';

   else if(Number(B.strengthvalue)<=0)whyStar='Hết Nguyên Lực';

   else if(B.auto===1||B.auto===true)whyStar='Bật tự dùng Nguyên Lực Đơn; tool không tiêu vật phẩm';

   const panel=pane();const u=panel?.isOpened?.(605)?panel.getPanelById?.(605):null;

   const out={version:VERSION,actor:actor(),running:!!q.running,job:q.job||'rảnh',step:q.step||'-',

     scene:scene(),common:common(),inQuest:inQuest(),fixedTeam:fixedTeam(),

     towerMode:__getKVPV10()?.status?.()?.mode??'unknown',

     tienDuyen:{enabled:!!c.enableTienDuyen,reason:whyTD,modelReady:!!M,

       copyReady,remaining,married,merged,api:!!__getKVPV9()?.status,

       coreBound:__getKVPV9()?.installed===true,last:__getKVPV9()?.config? 'Native TD925 available':'TD925 API may be missing',

       active:q.job==='tienduyen'},

     tinhThan:{enabled:!!c.enableTinhThan,reason:whyStar,power:B?.strengthvalue??null,

       teamMembers:B?.teamLength??null,wantedTier:c.tinhThanTang,tierUI:u?._bvt??null,

       active:q.job==='tinhthan',team:__getKVPV18()?.team?.()??null},

     blockers, note};

   if(print){console.log('[V927 AUTO DIAGNOSTICS]',out);console.table([{

     running:out.running,job:out.job,scene:out.scene,Quest:out.inQuest,

     TienDuyen:whyTD,TinhThan:whyStar,Tower:out.towerMode,

     LyDoChung:blockers.join(' | ')||'không có'

   }]);}return out;

 }
__esmLocal16=status;


 // Some earlier running snippets reported TD925 missing. Only give a read-only

 // compatibility shim when it is absent; this does NOT claim to install engine logic.

 if(typeof __getKVPV9()?.status!=='function'){

   W.KVPV_TD925=Object.freeze({installed:false,version:VERSION+'-diagnostic-only',

     status:__captureESMFunction((__esmLocal17=(()=>{const s=status(false);return {version:VERSION,engineAvailable:false,

       remaining:s.tienDuyen.remaining,married:s.tienDuyen.married,

       reason:'Missing underlying TD925 API; use full V9.2.7 source'};})),"status"),

     enable:__captureESMFunction((__esmLocal18=(()=>{if(__getKVPV2()?.config)__getKVPV2().config.enableTienDuyen=true;})),"enable"),

     disable:__captureESMFunction((__esmLocal19=(()=>{if(__getKVPV2()?.config)__getKVPV2().config.enableTienDuyen=false;})),"disable")});

   console.warn('[V927] TD925 export absent; installed a diagnostic-only shim, not a claim/upgrade engine.');

 }

 

 function start(){

   const D=__getKVPV2();

   if(actor()!==main)throw Error('ONLY run MAIN FULL on account '+main);

   if(!D?.config)throw Error('Auto Daily core missing; reload FULL into game-frame');

   if(D.config.enableTienDuyen===undefined)D.config.enableTienDuyen=true; // seed only, never override manual-off

   if(D.config.enableTinhThan===undefined)D.config.enableTinhThan=true; // seed only, never override manual-off

   if(D.config.autoTeam===undefined)D.config.autoTeam=true; // seed only, never override manual-off

   if(D.config.autoApproveTeam===undefined)D.config.autoApproveTeam=true; // seed only, never override manual-off

   if(D.config.tienDuyenMs===undefined)D.config.tienDuyenMs=600;

   if(D.config.tinhThanMs===undefined)D.config.tinhThanMs=600;

   // Use the highest server-confirmed unlocked tier, never a fixed floor 6.
   const starModel=typeof _Ba!=='undefined'?_Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance:null;
   const tierCandidates=[starModel?.maxPassTier,starModel?.maxOpenTier,starModel?.maxTier,starModel?.highestUnlockedTier]
     .map(Number).filter(__captureESMFunction((__esmLocal21=(v=>Number.isSafeInteger(v)&&v>0&&v<=10000)),""));
   if(tierCandidates.length)D.config.tinhThanTang=Math.max(Number(D.config.tinhThanTang)||0,...tierCandidates);
   // If the native model has not published an unlocked tier yet, preserve user settings.
   if(D.config.autoTeam===undefined)D.config.autoTeam=true; // seed only, never override manual-off
   if(D.config.autoApproveTeam===undefined)D.config.autoApproveTeam=true; // seed only, never override manual-off

   // Respect existing dedicated Tower manual controls; do not call tower.start.

   if(__getKVPV16()?.config){if(__getKVPV16().config.autoChallenge===undefined)__getKVPV16().config.autoChallenge=false;if(__getKVPV16().config.autoOpen===undefined)__getKVPV16().config.autoOpen=false;}

   D.start?.({explicit:true});

   note='Running; server conditions continue to apply';

   return status(false);

 }
__esmLocal20=start;


 function stopMonitor(){try{__getKVPV12()?.timers?.clearInterval(timer);}catch(_){}clearInterval(timer);timer=null;return true;}
__esmLocal22=stopMonitor;


 function monitor(){

   if(actor()!==main){stopMonitor();return;}

   // No RPC from this timer. Never restart a stopped Daily automatically.

   const D=__getKVPV2();

   if(D?.config){

     if(__getKVPV16()?.config){if(__getKVPV16().config.autoChallenge===undefined)__getKVPV16().config.autoChallenge=false;if(__getKVPV16().config.autoOpen===undefined)__getKVPV16().config.autoOpen=false;}

     // No config overwrite for disabled user modules; only provide readout.

   }

 }
__esmLocal23=monitor;


 W.KVPV_FAST927=Object.freeze({status,start,diagnostics:status,stopMonitor,stop:stopMonitor,

   version:VERSION,disableDungeons(){
__esmLocal24=__captureESMMethod(this,"disableDungeons","init");
const c=__getKVPV2()?.config;

     if(c){c.enableTienDuyen=false;c.enableTinhThan=false;}return status(false);},

   enableDungeons:start});

 try{start();}catch(e){console.warn('[V927] Main startup:',String(e));note=String(e);}

 timer=__getKVPV12()?.timers?.setInterval(monitor,10000)??setInterval(monitor,10000); // lane11 r14: stagger/attribution/health

 console.info('[V927] Tinh Than + Tien Duyen priority loaded. Tower remains manual. KVPV_FAST927.status()');

})),""))();

  })),""));

/* ---- [3] KVPV_ASYNC928 — quét async, pauseStage/resumeStage, history (9.2.8) ---- */
  install("KVPV_ASYNC928",__captureESMFunction((__esmLocal25=(()=>{

(__captureESMFunction((__esmLocal26=(() => {

  'use strict';

  const W=window, VERSION='9.2.8', MAIN=String(window.__KVPV_OWN_ACTOR_ID||'');

  try { __getKVPV1()?.stop?.(); } catch(_){__getKVPV12()?.diagnostics?.record(_);}

  const actor=__captureESMFunction((__esmLocal27=(()=>String(typeof _Ba==='undefined'?'':(_Ba?._rJ?._O$?.ins?.actorId??'')))),"actor");

  const daily=__captureESMFunction((__esmLocal28=(()=>__getKVPV2())),"daily");

  const tower=__captureESMFunction((__esmLocal29=(()=>__getKVPV10()?.status?.())),"tower");

  const stage=__captureESMFunction((__esmLocal30=(()=>typeof _Ba!=='undefined'?_Ba?._Co?._Mo?.ins:null)),"stage");

  const scene=__captureESMFunction((__esmLocal31=(()=>typeof _Ba!=='undefined'?Number(_Ba?._$a?.SceneUtil?.curScene??-1):-1)),"scene");

  const mission=__captureESMFunction((__esmLocal32=(()=>typeof _Ba!=='undefined'&&!!_Ba?._$a?._yo?.ins?.isInMission)),"mission");

  const clock=__captureESMFunction((__esmLocal33=(()=>Date.now())),"clock");

  const safeError=__captureESMFunction((__esmLocal34=(e=>String(e?.message??e).slice(0,250))),"safeError");

  const STATE={running:false, actor:actor(), epoch:0, startedAt:0, stoppedAt:0,

    errors:0, lastError:'', scene:{lastJob:'',lastStep:'',stuckAt:0, warnings:0},

    stage:{floor:null,gains:0,paused:false,auto:false,lastGain:0,lockWarned:false,
      questFirstDeferred:false,questFirstReason:'',lastReason:''},

    background:{readyRewards:false,modules:[],scans:0},

    lanes:{scene:{runs:0,errors:0,lastAt:0,lagMaxMs:0},

           stage:{runs:0,errors:0,lastAt:0,lagMaxMs:0},

           background:{runs:0,errors:0,lastAt:0,lagMaxMs:0}},

    log:[], tasks:[], controller:null};

  

  function note(type,msg,detail){

    const record={at:new Date().toISOString(),type,msg,detail:detail??null};

    STATE.log.push(record);if(STATE.log.length>120)STATE.log.shift();

    if(type==='error'||type==='warning')console.warn('[KVPV ASYNC928]',msg,detail??'');

    return record;

  }
__esmLocal35=note;


  function belongs(){return actor()===MAIN&&actor()===STATE.actor;}
__esmLocal36=belongs;


  async function loop(name,delay,fn,signal){

    const m=STATE.lanes[name];

    let next=clock();

    while(!signal.aborted){

      if(!belongs()){

        note('warning','Tài khoản/game-frame đã thay đổi, dừng giám sát');

        stop();break;

      }

      const began=clock();

      try{await fn(signal);}

      catch(e){m.errors++;STATE.errors++;STATE.lastError=safeError(e);

        note('error',`Lỗi lane ${name}`,STATE.lastError);}

      m.runs++;m.lastAt=clock();

      next=Math.max(began+delay,clock()+100);

      m.lagMaxMs=Math.max(m.lagMaxMs,Math.max(0,m.lastAt-began-delay));

      if(!await sleep(Math.max(100,next-clock()),signal))break;

    }

  }
__esmLocal37=loop;


  function observeScene(){

    const q=daily()?.quickState?.()||{};

    const name=String(q.job||'rảnh'),step=String(q.step||'-');

    const s=STATE.scene;

    if(s.lastJob!==name||s.lastStep!==step){

      s.lastJob=name;s.lastStep=step;s.stuckAt=clock();s.warnedFor='';

      note('step',`Scene job: ${name}/${step}`);

    }

    if(name!=='rảnh'&&s.stuckAt&&clock()-s.stuckAt>120000 && s.warnedFor!==`${name}/${step}`){

      s.warnedFor=`${name}/${step}`;s.warnings++;

      note('warning',`Job ${name}/${step} giữ nguyên >120s, chờ server xác nhận`,{scene:scene()});

    }

    // Do not call dispatch directly or start a second scene job.

  }
__esmLocal38=observeScene;


  function observeStage(){

    const m=stage();if(!m)return;

    const lv=Number(m.curLv), s=STATE.stage;

    if(Number.isFinite(lv)&&lv>0){

      if(s.floor!==null&&lv>s.floor){

        s.gains+=lv-s.floor;s.lastGain=clock();

        note('progress',`Tự Vượt tăng cấp ải: ${s.floor} → ${lv}`);

      }

      s.floor=lv;

    }

    s.stageAuto=!!m.auto;

    const C=daily()?.config;

    s.paused=!!C&&!C.enableTuVuot;

    // The optional legacy Tower MANUAL925 controller is not bundled in the curated FULL.
    // A missing controller is not a missing safety lock: this observer never starts Tower.
    // Preserve native manual entry; do not synthesize a fake MANUAL925 controller.

    

    // The engine never sends raw RPC or resets server state.

  }
__esmLocal39=observeStage;


  function observeBackground(){

    const up=__getKVPV11();

    let hasReady=false;

    try{hasReady=up?.hasReadyClaims?.()===true;}catch(e){

      note('warning','Không đọc được dấu đỏ đang chờ',safeError(e));

    }

    const b=STATE.background;

    if(hasReady!==b.readyRewards){b.readyRewards=hasReady;

      note('reward',hasReady?'Có quà/dấu đỏ sẵn sàng, module hiện có sẽ nhận':'Không còn quà sẵn sàng');}

    b.scans++;

    b.modules=['KVPV_V8','KVPV_UPGRADES','KVPV_TD925','KVPV_V924_STAR','KVPV_FAST927']

      .filter(__captureESMFunction((__esmLocal41=(key=>!!W[key])),""));

    // Native V8/Upgrades modules already run in background with ACK gating.

    // No duplicate claim requests or unverified automatic purchases here.

  }
__esmLocal40=observeBackground;


  

  function status(){

    const q=daily()?.quickState?.()||{},C=daily()?.config||{},s=STATE.stage;

    return {version:VERSION,running:STATE.running,actor:STATE.actor,

      elapsedMs:STATE.running?clock()-STATE.startedAt:0,

      daily:{running:!!q.running,job:q.job||'rảnh',step:q.step||'-',scene:scene(),mission:mission()},

      stage:{...s,enabled:!!C.enableTuVuot,priority:!!C.asyncStagePriority,

        prioritySpacingMs:C.asyncStagePrioritySpacingMs||null,

        note:'Thien Quan native; choi khong gioi han; dung bang KVPV_DAILY.tuVuotStop()'},

      tinhThan:!!C.enableTinhThan,tienDuyen:!!C.enableTienDuyen,

      towerManual:tower()?.mode==='manual',

      background:{...STATE.background,modules:[...STATE.background.modules]},

      lanes:Object.fromEntries(Object.entries(STATE.lanes).map(__captureESMFunction((__esmLocal43=(([k,v])=>[k,{...v}])),""))),

      errors:STATE.errors,lastError:STATE.lastError,lastEvents:STATE.log.slice(-8)};

  }
__esmLocal42=status;


  

  function report(){const s=status();console.log('[KVPV ASYNC928]',s);

    console.table(Object.entries(s.lanes).map(__captureESMFunction((__esmLocal45=(([lane,v])=>({lane,...v}))),"")));

    return s;}
__esmLocal44=report;


  function pauseStage(){

    const c=daily()?.config;if(!c)throw Error('KVPV_DAILY chưa khởi tạo');

    c.enableTuVuot=false;

    const m=stage();if(m?.auto===true)W.KVPV_STAGE_AUTO?.request?.(m,'19-pause-stage',false,{priority:90,ttlMs:180000});


    return status().stage;

  }
__esmLocal46=pauseStage;


  let questFirstLogAt=0;
  function questFirstGate(){
    let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.();}catch(_){g=null;}
        STATE.stage.questFirstDeferred=false;STATE.stage.questFirstReason='';
    return {allow:true,decision:'clear',reason:String(g.reason||'quest_first_clear')};
  }

  function resumeStage(){

    const qf=questFirstGate();
    if(!qf.allow)return {ok:false,reason:qf.reason,questFirst:qf};

    const d=daily();if(!d?.config)throw Error('KVPV_DAILY chưa khởi tạo');

    // Only resume a user-stopped stage after explicit action.

    d.tuVuotStart?.();

    d.config.enableTuVuot=true;STATE.stage.paused=false;STATE.stage.lastReason='';


    return {ok:true};

  }
__esmLocal47=resumeStage;


  

  function stop(){

    const ctrl=STATE.controller;STATE.controller=null;

    STATE.running=false;STATE.stoppedAt=clock();STATE.epoch++;

    if(ctrl)ctrl.abort();

    return status();

  }
__esmLocal48=stop;


  

  function start(){

    if(STATE.running)return status();

    if(actor()!==MAIN)throw Error(`Bản MAIN chỉ chạy ở actor ${MAIN}; đang là ${actor()||'chưa tải'}`);

    STATE.actor=actor();STATE.startedAt=clock();STATE.controller=new AbortController();

    STATE.running=true;STATE.epoch++;

    const signal=STATE.controller.signal;

    // Promise loops are independent and non-blocking. Only one scene owner: Daily.

    STATE.tasks=[

      loop('scene',800,observeScene,signal),

      loop('stage',1200,observeStage,signal),

      loop('background',3000,observeBackground,signal)

    ];

    note('start','Đã bật 3 lane async; scene commands still serialized by existing Daily');

    return status();

  }
__esmLocal49=start;


  W.KVPV_ASYNC928=Object.freeze({version:VERSION,start,stop,status,report,

    history:__captureESMFunction((__esmLocal50=(()=>STATE.log.slice())),"history"),pauseStage,resumeStage});

  try{start();}catch(e){console.warn('[KVPV ASYNC928] Chưa bật:',safeError(e));}

})),""))();

  })),""));

/* ---- [4] KVPV_QUEST929 — lane nhiệm vụ: taskLane / queueLane / healthLane (9.2.9) ---- */
  install("KVPV_QUEST929",__captureESMFunction((__esmLocal51=(()=>{

(__captureESMFunction((__esmLocal52=(() => {

  'use strict';

  const W=window, VERSION='9.2.9', MAIN=String(window.__KVPV_OWN_ACTOR_ID||'');

  try { __getKVPV5()?.stop?.(); } catch(_){__getKVPV12()?.diagnostics?.record(_);}

  const actor=__captureESMFunction((__esmLocal53=(()=>String(typeof _Ba==='undefined'?'':_Ba?._rJ?._O$?.ins?.actorId??''))),"actor");

  const now=__captureESMFunction((__esmLocal54=(()=>Date.now())),"now");

  const D=__captureESMFunction((__esmLocal55=(()=>__getKVPV2())),"D");

  const F=__captureESMFunction((__esmLocal56=(()=>__getKVPV17())),"F");

  const Q=__captureESMFunction((__esmLocal57=(()=>__getKVPV15())),"Q");

  const U=__captureESMFunction((__esmLocal58=(()=>__getKVPV11())),"U");

  const cfg=__captureESMFunction((__esmLocal59=(()=>D()?.config||{})),"cfg");

  const qtask=__captureESMFunction((__esmLocal60=(()=>{try{return Q()?.task?.()??null;}catch(_){return null;}})),"qtask");

  const qs=__captureESMFunction((__esmLocal61=(()=>{try{return D()?.quickState?.()||{};}catch(_){return {};}})),"qs");

  const common=__captureESMFunction((__esmLocal62=(()=>typeof _Ba!=='undefined'&&_Ba?._$a?.SceneUtil?.isCommonScene===true)),"common");

  const scene=__captureESMFunction((__esmLocal63=(()=>Number(typeof _Ba==='undefined'?-1:_Ba?._$a?.SceneUtil?.curScene??-1))),"scene");

  const cleanError=__captureESMFunction((__esmLocal64=(e=>String(e?.message??e).slice(0,240))),"cleanError");

  const SETTINGS={enabled:true,enableQueueNudge:true,enableCatalogRecovery:true,

    claimNudgeCooldownMs:4000,stuckWarnMs:180000,maxLog:140,

    questPollMs:750,queuePollMs:1400,healthPollMs:3000};

  const state={running:false,controller:null,generation:0,startedAt:0,

    quest:null,questKey:'',progressAt:0,detected:0,confirmed:0,

    unknowns:new Map(),lastWarning:new Set(),latestExecutor:null,

    lastCatalogRecoveryAt:0,catalogRecoveries:0,

    lastQueueNudgeAt:0,queueNudgeKeys:new Set(),queueNudges:0,

    errors:0,lastError:'',warnings:0,redReady:false,

    lanes:{quest:{runs:0,errors:0,msMax:0},queue:{runs:0,errors:0,msMax:0},health:{runs:0,errors:0,msMax:0}},

    log:[]};

  function emit(kind,message,data){

    const row={at:new Date().toISOString(),kind,message,data:data??null};

    state.log.push(row);if(state.log.length>SETTINGS.maxLog)state.log.shift();

    if(kind==='warning'||kind==='error')console.warn('[KVPV QUEST929]',message,data??'');

    return row;

  }
__esmLocal65=emit;


  async function lane(name,interval,handler,signal,generation){

    const stat=state.lanes[name];

    while(!signal.aborted&&generation===state.generation){

      const began=now();

      if(actor()!==MAIN){emit('warning','Sai nhân vật/game-frame; dừng toàn bộ Quest929');stop();break;}

      try{await handler();}catch(e){state.errors++;stat.errors++;state.lastError=cleanError(e);

        emit('error','Lỗi lane '+name,state.lastError);}

      stat.runs++;stat.msMax=Math.max(stat.msMax,now()-began);

      let wait=interval;

      if(document?.hidden)wait=Math.max(wait,2500);

      if(!await sleep(Math.max(100,wait-(now()-began)),signal))break;

    }

  }
__esmLocal66=lane;


  const taskSignature=__captureESMFunction((__esmLocal67=(q=>JSON.stringify([q?.id??null,q?.state??null,q?.progress??null]))),"taskSignature");

  function executor(q){

    if(!q)return null;

    let info=null;

    try{info=F()?.status?.(false)||null;}catch(_){ /* diagnostic-only */ }

    if(!info||String(info.id)!==String(q.id))return {

      id:String(q.id),verified:false,executable:false,module:null,reason:'Factory chưa có dữ liệu đồng bộ'};

    const tower=/linh lung/i.test(String(q.name||''))||info.family==='linhlung';

    return {id:String(q.id),family:info.family||null,verified:!!info.verified,

      executable:!!info.executable&&!tower,module:info.module||null,


      forcedManual:tower};

  }
__esmLocal68=executor;


  function taskLane(){

    const q=qtask();

    if(!q||q.id==null)return;

    const key=taskSignature(q),was=state.quest;

    if(key!==state.questKey){

      state.questKey=key;state.quest={id:String(q.id),name:String(q.name||''),

        state:Number(q.state),actionId:Number(q.actionId||0),progress:q.progress??null};

      state.progressAt=now();state.detected++;

      if(was?.id===String(q.id)&&state.quest.state===2&&was.state!==2){state.confirmed++;

        emit('confirmed','Server báo nhiệm vụ hoàn tất',{id:String(q.id)});

      }else emit('task','Server cập nhật nhiệm vụ',{

        id:String(q.id),state:q.state,actionId:q.actionId});

      // A changed server signature merits a fresh queue evaluation, but never

      // replay the exact request or bypass an existing ACK lock.

    }

    const ex=executor(q);state.latestExecutor=ex;

    if(Number(q.state)!==2&&!ex?.executable){

      const row={id:String(q.id),name:String(q.name||''),actionId:Number(q.actionId||0),

        family:ex?.family||'unknown',reason:ex?.reason||'Thiếu executor đã xác minh',at:now()};

      state.unknowns.set(row.id,row);

      if(state.unknowns.size>80)state.unknowns.delete(state.unknowns.keys().next().value);

      const warningKey='missing:'+row.id+':'+row.reason;

      if(!state.lastWarning.has(warningKey)){

        state.lastWarning.add(warningKey);state.warnings++;

        emit('warning','Nhiệm vụ chưa có executor được phép tự chạy',row);

      }

    }

    if(Number(q.state)!==2&&state.progressAt&&now()-state.progressAt>SETTINGS.stuckWarnMs){

      const key='idle:'+String(q.id)+':'+state.questKey;

      if(!state.lastWarning.has(key)){

        state.lastWarning.add(key);state.warnings++;

        emit('warning','Tiến độ nhiệm vụ đứng yên >3 phút, không tự phát lại RPC',{

          quest:q.id,job:qs().job,scene:scene(),executor:ex?.module});

      }

    }

  }
__esmLocal69=taskLane;


  function towerManual(){

    const c=__getKVPV16()?.config;

    if(c){c.autoChallenge=false;c.autoOpen=false;}

    // Do not disable the explicit KVPV_TOWER_MANUAL925.start API.

  }
__esmLocal70=towerManual;


  function recoverCatalog(){

    if(!SETTINGS.enableCatalogRecovery||now()-state.lastCatalogRecoveryAt<60000)return;

    const f=F(),origin=typeof _ft!=='undefined'?_ft?.__Z?.ins?.originCfg:null;

    if(!f?.buildAll||!Array.isArray(origin)||!origin.length)return;

    const n=Array.isArray(f.executors?.())?f.executors().length:1;

    if(n>0)return;

    state.lastCatalogRecoveryAt=now();

    const result=f.buildAll();state.catalogRecoveries++;

    emit('recovered','Tải lại danh mục executor sau khi model game có dữ liệu',result);

  }
__esmLocal71=recoverCatalog;


  function queueLane(){

    towerManual();

    const q=qtask(),u=U(),s=qs();

    // Exactly one acceleration of the native queue when a *new* server

    // snapshot reports the main quest in completed state. No direct reward RPC.

    if(!SETTINGS.enableQueueNudge||!state.running||!q||Number(q.state)!==2||

       !u||typeof u.run!=='function'||typeof u.busy!=='function'||u.busy()||

       !__getKVPV14()?.config?.autoClaimMainQuest||

       __getKVPV14()?.config?.enabled===false||!s.running||!common()||

       now()-state.lastQueueNudgeAt<SETTINGS.claimNudgeCooldownMs)return;

    const key=taskSignature(q);

    if(state.queueNudgeKeys.has(key))return;

    state.queueNudgeKeys.add(key);

    if(state.queueNudgeKeys.size>120)state.queueNudgeKeys.delete(state.queueNudgeKeys.values().next().value);

    state.lastQueueNudgeAt=now();state.queueNudges++;

    // The existing queue owns all eligibility, prioritization and server ACK.

    u.run();

    emit('queue','Yêu cầu hàng đợi native xét nhiệm vụ đã hoàn thành',{

      id:String(q.id),state:Number(q.state)});

  }
__esmLocal72=queueLane;


  function healthLane(){

    towerManual();recoverCatalog();

    try{state.redReady=U()?.hasReadyClaims?.()===true;}catch(_){state.redReady=false;}

  }
__esmLocal73=healthLane;


  

  function status(){

    const q=qs();

    return {version:VERSION,running:state.running,actor:actor(),

      elapsedMs:state.running?now()-state.startedAt:0,

      daily:{running:!!q.running,job:q.job||'rảnh',step:q.step||'-',scene:scene()},

      quest:state.quest?{...state.quest}:null,

      executor:state.latestExecutor?{...state.latestExecutor}:null,

      waitingMs:state.progressAt?now()-state.progressAt:null,

      tower:__getKVPV10()?.status?.()?.mode||'unknown',

      tier:cfg().tinhThanTang,enableTienDuyen:!!cfg().enableTienDuyen,

      enableTinhThan:!!cfg().enableTinhThan,redReady:state.redReady,

      detected:state.detected,serverCompleted:state.confirmed,

      missingCount:state.unknowns.size,catalogRecoveries:state.catalogRecoveries,

      queueNudges:state.queueNudges,queueBusy:!!U()?.busy?.(),

      errors:state.errors,warnings:state.warnings,lastError:state.lastError,

      lanes:Object.fromEntries(Object.entries(state.lanes).map(__captureESMFunction((__esmLocal75=(([k,v])=>[k,{...v}])),""))),

      recent:state.log.slice(-8)};

  }
__esmLocal74=status;


  

  function report(){const s=status();console.log('[KVPV QUEST929]',s);

    console.table([{

      Main:s.actor,Quest:s.quest?.id||'-',Name:s.quest?.name||'-',

      State:s.quest?.state??'-',Verified:!!s.executor?.verified,

      Executable:!!s.executor?.executable,Executor:s.executor?.module||'-',

      Job:s.daily.job,Tower:s.tower,Red:s.redReady,

      Queue:s.queueBusy?'BUSY':'FREE',Warnings:s.warnings

    }]);return s;

  }
__esmLocal76=report;


  

  function stop(){state.running=false;state.generation++;

    const c=state.controller;state.controller=null;

    if(c)c.abort();return status();}
__esmLocal77=stop;


  

  function start(){

    if(state.running)return status();

    if(actor()!==MAIN)throw Error(`MAIN only (${MAIN}), actor now ${actor()||'not loaded'}`);

    if(!D()?.quickState||!Q()?.task)throw Error('V9.2.8 FULL is required in game-frame');

    state.startedAt=now();state.running=true;state.generation++;

    state.controller=new AbortController();

    const signal=state.controller.signal,generation=state.generation;

    towerManual();

    // Independent cooperative loops; no duplicate scene owner.

    lane('quest',SETTINGS.questPollMs,taskLane,signal,generation);

    lane('queue',SETTINGS.queuePollMs,queueLane,signal,generation);

    lane('health',SETTINGS.healthPollMs,healthLane,signal,generation);

    emit('start','Bật 3 lane bất đồng bộ: quest, queue và health');

    return status();

  }
__esmLocal78=start;


  const api=Object.freeze({version:VERSION,start,stop,status,report,

    history:__captureESMFunction((__esmLocal79=(()=>state.log.slice())),"history"),

    missing:__captureESMFunction((__esmLocal80=(()=>[...state.unknowns.values()].map(__captureESMFunction((__esmLocal81=(x=>({...x}))),"")))),"missing"),

    config:SETTINGS,

    pause(){
__esmLocal82=__captureESMMethod(this,"pause","init");
return stop();},resume(){
__esmLocal83=__captureESMMethod(this,"resume","init");
return start();}});

  W.KVPV_QUEST929=api;

  try{start();}catch(e){console.warn('[KVPV QUEST929] Chưa bật:',cleanError(e));}

})),""))();

  })),""));

/* ---- [5] KVPV_RUNES930 — rune: recipe, preview, ACK ---- */
  install("KVPV_RUNES930",__captureESMFunction((__esmLocal84=(()=>{

(__captureESMFunction((__esmLocal85=(() => {

  'use strict';

  const W=window,MAIN=String(window.__KVPV_OWN_ACTOR_ID||'');

  if(__getKVPV6()?.installed){__getKVPV6().start();return;}

  const F=__getKVPV17(),Q=__getKVPV15(),D=__getKVPV2();

  if(!F?.registerRecipe||!Q?.task||!D?.quickState||typeof _Ba==='undefined'||typeof _ft==='undefined'){

    console.warn('[KVPV RUNES930] Need V9.2.9 FULL and game-frame');return;

  }

  const C={enabled:true,autoRefine:true,pollMs:1000,minGapMs:1500,

    ackTimeoutMs:30000,maxAttemptsPerQuest:40,maxItemPerUpgrade:10000,

    maxRuneExpPerUpgrade:1000000000,

    requireCommonScene:true,maxHistory:80};

  const S={running:false,timer:null,registered:false,pending:null,blocked:null,

    lastSendAt:0,attempts:new Map(),success:0,sent:0,errors:0,history:[],lastError:''};

  const now=__captureESMFunction((__esmLocal86=(()=>Date.now())),"now");

  const integer=__captureESMFunction((__esmLocal87=(x=>Number.isSafeInteger(Number(x))&&Number(x)>=0?Number(x):null)),"integer");

  const norm=__captureESMFunction((__esmLocal88=(x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')

    .replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/g,' ').trim())),"norm");

  const actor=__captureESMFunction((__esmLocal89=(()=>String(_Ba?._rJ?._O$?.ins?.actorId??''))),"actor");

  const rune=__captureESMFunction((__esmLocal90=(()=>_Ba?._QV?._Bri?.ins)),"rune");

  const rpc=__captureESMFunction((__esmLocal91=(()=>_Ba?._QV?._Wri?.ins)),"rpc");

  const cfg=__captureESMFunction((__esmLocal92=(()=>_ft?._NY?.ins)),"cfg");

  const bag=__captureESMFunction((__esmLocal93=(()=>_Ba?._Ic?._aQ?.ins)),"bag");

  const quest=__captureESMFunction((__esmLocal94=(()=>Q.task?.()??null)),"quest");

  const common=__captureESMFunction((__esmLocal95=(()=>_Ba?._$a?.SceneUtil?.isCommonScene===true &&

    _Ba?._$a?._yo?.ins?.isInMission!==true && _Ba?._$a?._yo?.ins?.isInArena!==true)),"common");

  

  function history(kind,data){

    S.history.push({at:new Date().toISOString(),kind,data});

    if(S.history.length>C.maxHistory)S.history.shift();

  }
__esmLocal96=history;


  function match(q){

    if(!q||Number(q.state)===2||!/^m\d+$/.test(String(q.id)))return null;

    const name=norm(q.name);

    if(!/\bphu van\b/.test(name)||!/(?:tang|nang) cap/.test(name))return null;

    if(/(?:phan giai|kham|thay the|che tao|thu thap|tang sao|cuong hoa trang bi|phu van cam dia)/.test(name))return null;

    const times=/\b(\d{1,3})\s*lan\b/.exec(name);

    if(!times)return null;

    const target=integer(times[1]);

    if(target===null||target<=0||target>100)return null;

    return {target,actionId:integer(q.actionId),name};

  }
__esmLocal97=match;


  function materialCount(id){

    try{return id===91740001?integer(rune()?.exp):integer(bag()?.getItemCountById?.(id));}

    catch(_){return null;}

  }
__esmLocal98=materialCount;


  function baseData(q=quest()){

    const rule=match(q),r=rune(),c=cfg(),fn=rpc()?.runeRefine;

    const tab=r?.tab;

    if(!rule||!tab||typeof tab!=='object'||!c||typeof fn!=='function'){

      return {ready:false,reason:!rule?'Current quest not explicit rune-refine-times objective':

        !tab?'Server rune model not loaded':'Missing native client method/config',rule,questId:q?.id};

    }

    const options=[];

    for(let pos=1;pos<=11;pos++){

      const runeId=integer(tab[pos]);

      if(!runeId||runeId<=0)continue;

      let old=null,next=null;

      try{old=c.getCfgById?.(runeId);next=c.getCfgById?.(runeId+1);}catch(_){__getKVPV12()?.diagnostics?.record(_);}

      if(!Array.isArray(old)||!Array.isArray(next)||!Array.isArray(old[1]))continue;

      const itemId=integer(old[1][0]),need=integer(old[1][1]);

      if(!itemId||need===null||need<1||need>

         (itemId===91740001?C.maxRuneExpPerUpgrade:C.maxItemPerUpgrade))continue;

      if(itemId!==91740001 && itemId<10000)continue; // Unknown currency IDs are never spent

      const have=materialCount(itemId);

      if(have===null||have<need)continue;

      const reborn=integer(old[5]);

      if(reborn!==null&&reborn>0){

        const current=integer(_Ba?._rJ?._O$?.ins?.earLv?.());

        if(current===null||current<reborn)continue;

      }

      options.push({pos,runeId,itemId,need,have,reborn,

        isExp:itemId===91740001});

    }

    options.sort(__captureESMFunction((__esmLocal100=((a,b)=>{

      if(a.isExp!==b.isExp)return a.isExp?-1:1;

      return a.need-b.need||a.runeId-b.runeId||a.pos-b.pos;

    })),""));

    const pick=options[0]||null;

    const runeSig=JSON.stringify(Array.from({length:11},__captureESMFunction((__esmLocal101=((_,i)=>integer(tab[i+1])||0)),"")));

    const serverSig=JSON.stringify([String(q.id),q.state,q.progress??null,runeSig]);

    const sig=JSON.stringify([serverSig,pick?.pos,pick?.runeId,pick?.itemId,pick?.have]);

    return {ready:!!pick,reason:pick?'Eligible native refinement':'No equipped upgradeable rune with owned material',

      questId:String(q.id),rule,selected:pick,options:options.length,serverSig,signature:sig,

      runeSig,progressSig:JSON.stringify(q.progress??null)};

  }
__esmLocal99=baseData;


  function ack(row,q=quest()){

    if(!q||String(q.id)!==row.questId||Number(q.state)===2)return true;

    const current=baseData(q);

    return (!!current.runeSig&&current.runeSig!==row.runeSig) ||

      JSON.stringify(q.progress??null)!==row.progressSig;

  }
__esmLocal102=ack;


  

  function watch(){

    const q=quest();

    for(const key of ['pending','blocked']){

      const p=S[key];if(!p)continue;

      if(ack(p,q)){

        if(key==='pending')S.success++;

        history(key==='pending'?'server-progress':'unblocked',

          {id:p.questId,position:p.pos,previousRune:p.runeId});

        S[key]=null;

      }else if(key==='pending'&&now()-p.at>C.ackTimeoutMs){

        S.blocked=p;S.pending=null;

        console.warn('[KVPV RUNES930] Refinement did not receive server state ACK; locked for this state',p.questId);

        history('ack-timeout',{questId:p.questId,position:p.pos});

      }

    }

  }
__esmLocal103=watch;


  

  function preview(q=quest()){

    const p=baseData(q),used=S.attempts.get(String(q?.id))||0;

    const waiting=now()-S.lastSendAt<C.minGapMs;

    const ready=C.enabled&&C.autoRefine&&actor()===MAIN&&p.ready&&!S.pending&&!S.blocked&&!waiting&&

      used<C.maxAttemptsPerQuest&&(!C.requireCommonScene||common());

    return {...p,ready,used,pending:!!S.pending,blocked:!!S.blocked,

      reason:actor()!==MAIN?'MAIN only':!C.enabled||!C.autoRefine?'Executor disabled':

      S.pending?'Awaiting server model ACK':S.blocked?'Locked: no ACK for unchanged server state':

      C.requireCommonScene&&!common()?'Not in safe common scene':

      waiting?'Native command minimum gap':used>=C.maxAttemptsPerQuest?'Quest safety limit':p.reason};

  }
__esmLocal104=preview;


  

  function probe(q){const p=preview(q);return {ready:p.ready,signature:p.signature||'no-rune-state'};}
__esmLocal105=probe;


  function run(q,snap){

    const current=quest(),p=preview(current);

    if(String(current?.id)!==String(q?.id)||Number(current?.state)===2||!p.ready||

       p.signature!==snap.signature||!p.selected||typeof rpc()?.runeRefine!=='function')

      throw Error('Rune quest/model changed since shared queue probe');

    const row={questId:String(q.id),pos:p.selected.pos,runeId:p.selected.runeId,

      runeSig:p.runeSig,progressSig:p.progressSig,serverSig:p.serverSig,at:now()};

    S.pending=row;S.lastSendAt=row.at;S.attempts.set(row.questId,p.used+1);

    try{rpc().runeRefine([row.pos]);S.sent++;history('sent',{questId:row.questId,pos:row.pos,

      itemId:p.selected.itemId,need:p.selected.need});}

    catch(e){S.errors++;S.lastError=String(e);S.pending=null;S.blocked=row;throw e;}

  }
__esmLocal106=run;


  

  function status(){const p=preview();return {version:'9.3.0',running:S.running,

    actor:actor(),registered:S.registered,questId:p.questId??null,

    matched:!!p.rule,ready:p.ready,reason:p.reason,

    options:p.options??0,selected:p.selected||null,used:p.used||0,

    pending:!!S.pending,blocked:!!S.blocked,

    sent:S.sent,serverConfirmed:S.success,errors:S.errors,lastError:S.lastError,

    towerMode:'manual-only'};}
__esmLocal107=status;


  

  function start(){

    C.enabled=true;

    if(!S.registered){

      F.registerRecipe({type:'rune-refine-times',verified:true,spend:'materials',

        match:__captureESMFunction((__esmLocal109=(q=>!!match(q))),"match"),probe,run});

      S.registered=true;

    }

    if(F.config)F.config.allowMaterialRecipes=true;

    if(S.timer){if(typeof __KVPV29!=='undefined')__KVPV29.cancel(S.timer);else clearInterval(S.timer);}

    const callback=__captureESMFunction((__esmLocal110=(()=>{try{if(actor()!==MAIN){stop();return;}watch();}

      catch(e){S.errors++;S.lastError=String(e);}})),"callback");

    S.timer=typeof __KVPV29!=='undefined'&&typeof __KVPV29.every==='function'?

      __KVPV29.every(callback,C.pollMs):setInterval(callback,C.pollMs);

    S.running=true;callback();return status();

  }
__esmLocal108=start;


  

  function stop(){C.enabled=false;S.running=false;

    if(S.timer){if(typeof __KVPV29!=='undefined'&&__KVPV29.cancel)__KVPV29.cancel(S.timer);

      else clearInterval(S.timer);S.timer=null;}return status();}
__esmLocal111=stop;


  const api={installed:true,version:'9.3.0',config:C,start,stop,status,preview,

    history:__captureESMFunction((__esmLocal112=(()=>S.history.slice())),"history"),report(){
__esmLocal113=__captureESMMethod(this,"report","init");
const x=status();console.table([x]);return x;}};

  W.KVPV_RUNES930=api;

  try{start();}catch(e){S.errors++;S.lastError=String(e);

    console.warn('[KVPV RUNES930] Could not register executor',e);}

})),""))();

  })),""));

/* ---- [6] KVPV_RUNE_INLAY931 — khảm rune ---- */
  install("KVPV_RUNE_INLAY931",__captureESMFunction((__esmLocal114=(()=>{

(__captureESMFunction((__esmLocal115=(() => {

  'use strict';

  const W=window, VERSION='9.3.1', MAIN=String(window.__KVPV_OWN_ACTOR_ID||'');

  if(__getKVPV7()?.installed){__getKVPV7().start();return;}

  const F=__getKVPV17(),Q=__getKVPV15(),D=__getKVPV2();

  if(!F?.registerRecipe||!Q?.task||!D?.quickState||

     typeof _Ba==='undefined'||typeof _ft==='undefined'||typeof _et==='undefined'){

    console.warn('[KVPV INLAY931] Need V9.3.0 MAIN FULL + game-frame; no RPC sent');

    return;

  }

  const C={enabled:true,autoInlay:true,requireCommonScene:true,

    pollMs:1000,minGapMs:1600,ackTimeoutMs:30000,maxRequestsPerQuest:8,

    slots:[1,2,3,4,5,6,7,8],maxHistory:80};

  const S={installed:true,registered:false,running:false,timer:null,pending:null,blocked:null,

    lastSendAt:0,attempts:new Map(),sent:0,acked:0,errors:0,lastError:'',history:[]};

  const time=__captureESMFunction((__esmLocal116=(()=>Date.now())),"time");

  const asInt=__captureESMFunction((__esmLocal117=(v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null;})),"asInt");

  const norm=__captureESMFunction((__esmLocal118=(v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')

    .replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/g,' ').trim())),"norm");

  const actor=__captureESMFunction((__esmLocal119=(()=>String(_Ba?._rJ?._O$?.ins?.actorId??''))),"actor");

  const model=__captureESMFunction((__esmLocal120=(()=>_Ba?._QV?._Bri?.ins)),"model");

  const rpc=__captureESMFunction((__esmLocal121=(()=>_Ba?._QV?._Wri?.ins)),"rpc");

  const bag=__captureESMFunction((__esmLocal122=(()=>_Ba?._Ic?._aQ?.ins)),"bag");

  const runeInfo=__captureESMFunction((__esmLocal123=(()=>_ft?._CY?.ins)),"runeInfo");

  const quest=__captureESMFunction((__esmLocal124=(()=>Q.task?.()??null)),"quest");

  const common=__captureESMFunction((__esmLocal125=(()=>_Ba?._$a?.SceneUtil?.isCommonScene===true&&

    _Ba?._$a?._yo?.ins?.isInMission!==true&&

    _Ba?._$a?._yo?.ins?.isInArena!==true)),"common");

  

  function log(kind,data){S.history.push({when:new Date().toISOString(),kind,...data});

    if(S.history.length>C.maxHistory)S.history.shift();}
__esmLocal126=log;


  function match(q){

    if(!q||q.id==null||Number(q.state)===2||!/^m\d+$/.test(String(q.id)))return null;

    const n=norm(q.name);

    if(!/\bphu van\b/.test(n)||!/\bkham\b/.test(n))return null;

    if(/\b(?:thay|thao|phan giai|che tao|tang cap|nang cap|tang sao|ghep|doi|mua|doi tuong)\b/.test(n))return null;

    // Explicit N only. Refuse ambiguous goals, level targets and arbitrary rune actions.

    const m=/(?:\bkham\s+(\d{1,2})\s+phu van\b)|(?:\bphu van\b.{0,30}?\b(\d{1,2})\s*(?:lan|vien|cai)\b)/.exec(n);

    const count=asInt(m?.[1]??m?.[2]);

    if(count===null||count<1||count>8)return null;

    return {count,name:n};

  }
__esmLocal127=match;


  

  function snapshot(q=quest()){

    const rule=match(q),m=model(),rp=rpc(),b=bag(),ri=runeInfo();

    if(!rule)return {ready:false,reason:'Not explicit rune-inlay quest',rule:null,questId:q?.id??null};

    if(!m||typeof m.tab!=='object'||!Array.isArray(m.tips)||

       !b||typeof b.getItemsByBagType!=='function'||!ri||

       typeof rp?.inlayRune!=='function'||typeof _et.getStnTypeById!=='function'){

      return {ready:false,reason:'Game rune/bag model or native inlay API not loaded',rule,questId:q?.id};

    }

    const finish=asInt(_Ba?._IH?._ZY?.inst?.finishLv);

    if(finish===null)return {ready:false,reason:'Rune dungeon unlock level not loaded',rule,questId:q?.id};

    const occupied=C.slots.map(__captureESMFunction((__esmLocal129=(pos=>[pos,asInt(m.tab[pos])||0])),""));

    const sigBase=JSON.stringify([String(q.id),Number(q.state),q.progress??null,occupied]);

    const source=Array.isArray(m.canIlyRunes?.(0))?m.canIlyRunes(0):null;

    if(!source)return {ready:false,reason:'Native bag rune list unavailable',rule,questId:q.id,

      serverSig:sigBase};

    const candidates=[];

    for(const pos of C.slots){

      if((asInt(m.tab[pos])||0)!==0)continue;

      const unlock=m.tips[pos-1];

      if(typeof unlock!=='string')continue;

      const required=asInt(unlock.split('#').pop());

      if(required===null||finish<required)continue;

      for(const entry of source){

        if(!Array.isArray(entry))continue;

        const id=asInt(entry[0]),count=asInt(entry[1]),uid=asInt(entry[2]);

        if(!id||!count||!uid)continue;

        let subtype=null,cfg=null,quality=null,used=false;

        try{

          subtype=asInt(_et.getStnTypeById(id));

          cfg=ri.getCfgById?.(Math.floor(id/10000)*10000);

          quality=asInt(_et.getQltyById?.(id));

          used=!!m.getIsHave?.(id,pos,0);

        }catch(_){continue;}

        if(subtype===null||subtype>=90||subtype===2||!Array.isArray(cfg)||

           finish<(asInt(cfg[5])??Infinity)||used)continue;

        if(m.pttab&&m.pttab[subtype])continue;

        // Re-validate UID is still present in the server-backed bag snapshot.

        const live=(b.getItemsByBagType(5)||[]).some(__captureESMFunction((__esmLocal130=(x=>Array.isArray(x)&&

          asInt(x[0])===id&&asInt(x[2])===uid&&Number(x[1])>0)),""));

        if(live)candidates.push({pos,id,uid,quality:quality||0,required});

      }

    }

    candidates.sort(__captureESMFunction((__esmLocal131=((a,b)=>b.quality-a.quality||b.id-a.id||a.pos-b.pos)),""));

    const chosen=candidates[0]||null;

    const signature=JSON.stringify([sigBase,chosen?.pos,chosen?.id,chosen?.uid]);

    return {ready:!!chosen,reason:chosen?'Eligible empty slot with owned rune':'No empty unlocked slot and suitable owned rune',

      rule,questId:String(q.id),chosen,candidates:candidates.length,

      serverSig:sigBase,signature,progressSig:JSON.stringify(q.progress??null)};

  }
__esmLocal128=snapshot;


  function acknowledged(p){

    const q=quest(),m=model();

    if(!q||String(q.id)!==p.questId||Number(q.state)===2)return true;

    if((asInt(m?.tab?.[p.pos])||0)!==0)return true;

    return JSON.stringify(q.progress??null)!==p.progressSig;

  }
__esmLocal132=acknowledged;


  

  function watch(){

    for(const k of ['pending','blocked']){

      const p=S[k];if(!p)continue;

      if(acknowledged(p)){

        if(k==='pending')S.acked++;

        log(k==='pending'?'server-ack':'server-changed',{questId:p.questId,pos:p.pos});

        S[k]=null;

      }else if(k==='pending'&&time()-p.at>C.ackTimeoutMs){

        S.blocked=p;S.pending=null;

        log('timeout-locked',{questId:p.questId,pos:p.pos});

        console.warn('[KVPV INLAY931] No server ACK; locked without retry',p.questId);

      }

    }

  }
__esmLocal133=watch;


  

  function preview(q=quest()){

    const p=snapshot(q),used=S.attempts.get(String(q?.id))||0;

    let reason=p.reason;

    if(actor()!==MAIN)reason='MAIN account only';

    else if(!C.enabled||!C.autoInlay)reason='Disabled';

    else if(S.pending)reason='Waiting server ACK';

    else if(S.blocked)reason='Blocked until server state changes';

    else if(C.requireCommonScene&&!common())reason='In battle/instance or not a safe common scene';

    else if(used>=C.maxRequestsPerQuest)reason='Quest safety limit';

    else if(time()-S.lastSendAt<C.minGapMs)reason='Native command gap';

    const ready=p.ready&&actor()===MAIN&&C.enabled&&C.autoInlay&&

      !S.pending&&!S.blocked&&(!C.requireCommonScene||common())&&

      used<C.maxRequestsPerQuest&&time()-S.lastSendAt>=C.minGapMs;

    return {...p,ready,reason,used,pending:!!S.pending,blocked:!!S.blocked};

  }
__esmLocal134=preview;


  const probe=__captureESMFunction((__esmLocal135=(q=>{const p=preview(q);return {ready:p.ready,signature:p.signature||'missing-rune-snapshot'};})),"probe");

  function run(q,previous){

    const current=quest(),p=preview(current);

    if(String(q?.id)!==String(current?.id)||!p.ready||!p.chosen||

       p.signature!==previous.signature||typeof rpc()?.inlayRune!=='function')

      throw Error('Server quest/rune snapshot changed before native action');

    const row={at:time(),questId:String(q.id),pos:p.chosen.pos,uid:p.chosen.uid,

      id:p.chosen.id,progressSig:p.progressSig};

    S.pending=row;S.lastSendAt=row.at;

    S.attempts.set(row.questId,p.used+1);

    try{

      rpc().inlayRune([row.pos,row.uid]);

      S.sent++;log('native-inlay',{questId:row.questId,pos:row.pos,itemId:row.id});

    }catch(e){S.errors++;S.lastError=String(e);S.pending=null;S.blocked=row;throw e;}

  }
__esmLocal136=run;


  

  function status(){const p=preview();return {version:VERSION,running:S.running,actor:actor(),

    questId:p.questId??null,matched:!!p.rule,ready:p.ready,reason:p.reason,

    candidate:p.chosen||null,pending:p.pending,blocked:p.blocked,

    sent:S.sent,serverConfirmed:S.acked,errors:S.errors,lastError:S.lastError,

    tower:'manual-only'};}
__esmLocal137=status;


  

  function stop(){C.enabled=false;S.running=false;

    if(S.timer){if(typeof __KVPV29!=='undefined'&&typeof __KVPV29.cancel==='function')

      __KVPV29.cancel(S.timer);else clearInterval(S.timer);S.timer=null;}

    return status();}
__esmLocal138=stop;


  

  function start(){

    C.enabled=true;

    if(!S.registered){

      F.registerRecipe({type:'rune-inlay-empty',verified:true,spend:'materials',

        match:__captureESMFunction((__esmLocal140=(q=>!!match(q))),"match"),probe,run});S.registered=true;

    }

    if(F.config)F.config.allowMaterialRecipes=true;

    if(S.timer){if(typeof __KVPV29!=='undefined'&&typeof __KVPV29.cancel==='function')

      __KVPV29.cancel(S.timer);else clearInterval(S.timer);}

    const tick=__captureESMFunction((__esmLocal141=(()=>{try{if(actor()!==MAIN){stop();return;}watch();}

      catch(e){S.errors++;S.lastError=String(e);}})),"tick");

    S.timer=typeof __KVPV29!=='undefined'&&typeof __KVPV29.every==='function'?

      __KVPV29.every(tick,C.pollMs):setInterval(tick,C.pollMs);

    S.running=true;tick();return status();

  }
__esmLocal139=start;


  const api={installed:true,version:VERSION,config:C,start,stop,status,preview,

    history:__captureESMFunction((__esmLocal142=(()=>S.history.slice())),"history"),report(){
__esmLocal143=__captureESMMethod(this,"report","init");
const x=status();console.table([x]);return x;}};

  W.KVPV_RUNE_INLAY931=api;

  try{start();console.log('[KVPV INLAY931] Native rune inlay executor ready; tower manual');}

  catch(e){S.errors++;S.lastError=String(e);console.warn('[KVPV INLAY931] Install failed',e);}

})),""))();

  })),""));

/* ---- [7] KVPV_STAR_REWARD932 — thưởng sao ---- */
  install("KVPV_STAR_REWARD932",__captureESMFunction((__esmLocal144=(()=>{

(__captureESMFunction((__esmLocal145=(() => {

  'use strict';

  const W = window;

  const MAIN_ID = String(window.__KVPV_OWN_ACTOR_ID||'');

  const existing = __getKVPV8();

  if (existing?.installed) {

    console.info('[KVPV STAR932] Already installed, avoiding duplicate claim worker');

    return;

  }

  const config = {

    enabled: true,

    autoCollect: true,

    sceneId: 34,

    pollMs: 1000,

    minGapMs: 2500,

    ackTimeoutMs: 30000,

    maxRequestsPerVisit: 12,

    maxHistory: 80

  };

  const state = {

    installed: true, running: false, timer: null, scheduler: null,

    pending: null, blocked: null,

    lastSendAt: 0, lastScene: null, visit: 0, sentThisVisit: 0,

    sent: 0, confirmed: 0, timedOut: 0, errors: 0, lastError: '',

    observed: 0, log: []

  };

  const now = __captureESMFunction((__esmLocal146=(() => Date.now())),"now");

  const game = __captureESMFunction((__esmLocal147=(() => typeof _Ba !== 'undefined' ? _Ba : null)),"game");

  const actor = __captureESMFunction((__esmLocal148=(() => String(game()?._rJ?._O$?.ins?.actorId ?? ''))),"actor");

  const scene = __captureESMFunction((__esmLocal149=(() => Number(game()?._$a?.SceneUtil?.curScene ?? -1))),"scene");

  const model = __captureESMFunction((__esmLocal150=(() => game()?._MT?.the_secret_of_the_stars?._Gvt?.instance)),"model");

  const native = __captureESMFunction((__esmLocal151=(() => game()?._MT?.the_secret_of_the_stars?._jvt?.ins)),"native");

  const inventory = __captureESMFunction((__esmLocal152=(() => game()?._Ic?._aQ?.ins)),"inventory");

  const queueBusy = __captureESMFunction((__esmLocal153=(() => {

    try { return __getKVPV11()?.busy?.() === true; }

    catch (_) { return true; }  // fail closed if shared queue status breaks

  })),"queueBusy");

  const log = __captureESMFunction((__esmLocal154=((kind, details = {}) => {

    state.log.push({ time: new Date().toISOString(), kind, ...details });

    if (state.log.length > config.maxHistory) state.log.shift();

  })),"log");

  function bagSnapshot() {

    let rows;

    try { rows = inventory()?.getItemsByBagType?.(7); }

    catch (_) { return { available: false, count: 0, signature: null }; }

    if (!Array.isArray(rows)) return { available: false, count: 0, signature: null };

    // Only serializable primitive item fields. Never mutate the live bag array.

    const items = rows.filter(Array.isArray).map(__captureESMFunction((__esmLocal156=(r => [

      String(r[0] ?? ''), Number(r[1] ?? 0), String(r[2] ?? '')

    ])),"")).sort(__captureESMFunction((__esmLocal157=((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))),""));

    return { available: true, count: items.length,

      signature: JSON.stringify(items), items };

  }
__esmLocal155=bagSnapshot;


  function rewardReady() {

    try { return model()?.getState?.() === true; }

    catch (_) { return false; }

  }
__esmLocal158=rewardReady;


  function progress(bag) {

    // Require a *new inventory state* after a native request; scene changes,

    // timer expiry and UI animations are NOT proof of server confirmation.

    if (state.pending && bag.available && bag.signature !== state.pending.signature) {

      state.confirmed++;

      log('confirmed-server-bag-change', { previousCount: state.pending.count,

        nextCount: bag.count });

      state.pending = null;

    }

    if (state.blocked && bag.available && bag.signature !== state.blocked.signature) {

      log('unblocked-new-server-bag', { count: bag.count });

      state.blocked = null;

    }

    if (state.pending && now() - state.pending.sentAt >= config.ackTimeoutMs) {

      state.blocked = { ...state.pending };

      state.pending = null;

      state.timedOut++;

      log('timeout-locked', { count: state.blocked.count });

      console.warn('[KVPV STAR932] No confirmed server change after claim; locked until bag changes');

    }

  }
__esmLocal159=progress;


  

  function preview() {

    const bag = bagSnapshot();

    const currentScene = scene();

    let reason = 'Reward ready';

    if (actor() !== MAIN_ID) reason = 'MAIN account only';

    else if (!state.running || !config.enabled || !config.autoCollect) reason = 'Disabled';

    else if (currentScene !== config.sceneId) reason = 'Not in Tinh Than boss scene 34';

    else if (!bag.available) reason = 'Temporary bag data not loaded';

    else if (!bag.count) reason = 'No temporary rewards in bag';

    else if (typeof native()?.PickTempReward !== 'function') reason = 'Native claim API not loaded';

    else if (!rewardReady()) reason = 'Game has not enabled temporary reward claim';

    else if (state.pending) reason = 'Waiting server bag change';

    else if (state.blocked) reason = 'Server ACK timeout: waiting for new bag state';

    else if (state.sentThisVisit >= config.maxRequestsPerVisit) reason = 'Visit claim limit reached';

    else if (queueBusy()) reason = 'Shared queue busy';

    else if (now() - state.lastSendAt < config.minGapMs) reason = 'Minimum interval between native claims';

    return { ready: reason === 'Reward ready', reason, scene: currentScene,

      actor: actor(), bagAvailable: bag.available, bagCount: bag.count,

      bagSignature: bag.signature, pending: !!state.pending, blocked: !!state.blocked };

  }
__esmLocal160=preview;


  

  function tick() {

    if (!state.running) return;

    if (actor() !== MAIN_ID) { stop(); log('wrong-actor-stopped'); return; }

    const curScene = scene();

    if (state.lastScene !== curScene) {

      if (curScene === config.sceneId) {

        state.visit++;

        state.sentThisVisit = 0;

        log('entered-star-scene', { visit: state.visit });

      }

      state.lastScene = curScene;

    }

    const bag = bagSnapshot();

    if (bag.available) { state.observed++; progress(bag); }

    const p = preview();

    if (!p.ready) return;

    // Recheck all native eligibility immediately before sending.

    const before = bagSnapshot();

    if (!before.available || before.signature !== p.bagSignature ||

        !rewardReady() || queueBusy() || scene() !== config.sceneId) return;

    const req = { signature: before.signature, count: before.count, sentAt: now() };

    state.pending = req; state.lastSendAt = req.sentAt;

    state.sentThisVisit++;

    try {

      native().PickTempReward();

      state.sent++;

      log('sent-native-claim', { count: req.count, visit: state.visit });

    } catch (e) {

      state.errors++; state.lastError = String(e?.message ?? e);

      state.blocked = req; state.pending = null;

      log('native-error-locked', { error: state.lastError });

    }

  }
__esmLocal161=tick;


  

  function status() {

    const p = preview();

    return { version: '9.3.2', running: state.running, autoCollect: config.autoCollect,

      ...p, visit: state.visit, requestsThisVisit: state.sentThisVisit,

      sent: state.sent, serverConfirmed: state.confirmed, timeouts: state.timedOut,

      errors: state.errors, lastError: state.lastError,

      tower: 'manual-only' };

  }
__esmLocal162=status;


  

  function stop() {

    state.running = false;

    if (state.timer !== null) {

      if (state.scheduler === 'shared' && typeof __KVPV29 !== 'undefined') __KVPV29.cancel(state.timer);

      else clearInterval(state.timer);

    }

    state.timer = null; state.scheduler = null;

    return status();

  }
__esmLocal163=stop;


  

  function start() {

    if (state.running) return status();

    if (actor() !== MAIN_ID) {

      console.warn('[KVPV STAR932] Refuse start: MAIN-only; wrong game-frame');

      return status();

    }

    state.running = true;

    const cb = __captureESMFunction((__esmLocal165=(() => {

      try { tick(); } catch (e) {

        state.errors++; state.lastError = String(e?.message ?? e);

        log('watch-error', { error: state.lastError });

      }

    })),"cb");

    if (typeof __KVPV29 !== 'undefined' && typeof __KVPV29.every === 'function') {

      state.scheduler = 'shared';

      state.timer = __KVPV29.every(cb, config.pollMs);

    } else {

      state.scheduler = 'interval';

      state.timer = setInterval(cb, config.pollMs);

    }

    cb();

    return status();

  }
__esmLocal164=start;


  const api = {

    installed: true, version: '9.3.2', config, start, stop, status, preview,

    scan: tick,

    history: __captureESMFunction((__esmLocal166=(() => state.log.slice())),"history"),

    report() {
__esmLocal167=__captureESMMethod(this,"report","init");
 const data = status(); console.table([data]); return data; }

  };

  W.KVPV_STAR_REWARD932 = api;

  try { start(); }

  catch (e) { state.errors++; state.lastError = String(e); stop();

    console.warn('[KVPV STAR932] Unable to install', e); }

})),""))();

  })),""));

/* ---- [8] KVPV_BEAUTY933 — ngoại hình / kích hoạt ---- */
  install("KVPV_BEAUTY933",__captureESMFunction((__esmLocal168=(()=>{

(__captureESMFunction((__esmLocal169=(() => {

  'use strict';

  const W=window, MAIN=String(window.__KVPV_OWN_ACTOR_ID||''), NAME='KVPV_BEAUTY933';

  if(W[NAME]?.installed){console.info('[BEAUTY933] Already installed');return;}

  const C={enabled:true,autoActivate:true,pollMs:1000,minGapMs:1000,

    ackTimeoutMs:30000,maxCommandsSession:90,maxHistory:100};

  const S={running:false,timer:null,scheduler:null,pending:null,blocked:null,

    lastSend:0,lastModelRequest:0,modelRequests:0,commands:0,confirmed:0,

    timeouts:0,errors:0,lastError:'',notes:[]};

  const now=__captureESMFunction((__esmLocal170=(()=>Date.now())),"now");

  const getGame=__captureESMFunction((__esmLocal171=(()=>typeof _Ba==='undefined'?null:_Ba)),"getGame");

  const getConfig=__captureESMFunction((__esmLocal172=(()=>typeof _ft==='undefined'?null:_ft._Ftt?.ins)),"getConfig");

  const actor=__captureESMFunction((__esmLocal173=(()=>String(getGame()?._rJ?._O$?.ins?.actorId??''))),"actor");

  const model=__captureESMFunction((__esmLocal174=(()=>getGame()?._Q9?._ttt?.ins)),"model");

  const api=__captureESMFunction((__esmLocal175=(()=>getGame()?._Q9?._$dt?.ins)),"api");

  const bag=__captureESMFunction((__esmLocal176=(()=>getGame()?._Ic?._aQ?.ins)),"bag");

  const num=__captureESMFunction((__esmLocal177=(v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null;})),"num");

  const record=__captureESMFunction((__esmLocal178=((kind,extra={})=>{

    S.notes.push({at:new Date().toISOString(),kind,...extra});

    if(S.notes.length>C.maxHistory)S.notes.shift();

  })),"record");

  function getLevel(id){

    const book=model()?.BeautyInfodirc?.[1];

    if(!book||typeof book!=='object')return null;  // no server snapshot yet

    const lv=book[id]?.level;

    return lv==null?0:num(lv);

  }
__esmLocal179=getLevel;


  function material(id){

    try{return num(bag()?.getItemCountById?.(id));}catch(_){return null;}

  }
__esmLocal180=material;


  function collect(){

    const book=model()?.BeautyInfodirc?.[1],cfg=getConfig();

    if(!book||typeof book!=='object')return {ready:false,reason:'Dang doi du lieu Nữ Bộc tu server',options:[]};

    if(!cfg||typeof cfg.getBeautyFairyIds!=='function'||typeof cfg.getCfgByIdAndLv!=='function')

      return {ready:false,reason:'Chua tai cau hinh Nữ Bộc',options:[]};

    const ids=cfg.getBeautyFairyIds();

    if(!Array.isArray(ids)||ids.length===0)

      return {ready:false,reason:'Danh sach Nữ Bộc chua tai',options:[]};

    const options=[];let activated=0,needed=0;

    for(const rawId of ids){

      const id=num(rawId),level=getLevel(id);

      if(!id||level===null)continue;

      if(level>=9){activated++;continue;}  // never auto promote to new tiers

      needed++;

      let row;

      try{row=cfg.getCfgByIdAndLv(id,level);}catch(_){continue;}

      if(!Array.isArray(row)||num(row[0])!==id||!Array.isArray(row[5]))continue;

      const itemId=num(row[5][0]),count=num(row[5][1]),kind=num(row[2]);

      // Reject costs that might be currency or malformed configuration.

      if(!itemId||itemId<10000||!count||count>10000||kind===null)continue;

      const have=material(itemId);

      if(have===null||have<count)continue;

      options.push({id,level,materialId:itemId,need:count,have,

        nativeKind:kind,nativeId:id});

    }

    options.sort(__captureESMFunction((__esmLocal182=((a,b)=>b.level-a.level||a.need-b.need||a.id-b.id)),""));

    return {ready:options.length>0,

      reason:options.length?'Co Nữ Bộc du nguyen lieu kich hoat':

        needed===0?'Tat ca Nữ Bộc da duoc kich hoat':'Chua co Nữ Bộc du nguyen lieu kich hoat',

      options,activated,notActivated:needed,total:ids.length};

  }
__esmLocal181=collect;


  function reconcile(){

    const p=S.pending||S.blocked;

    if(!p)return;

    const lv=getLevel(p.id);

    if(lv!==null&&lv>p.level){

      if(S.pending)S.confirmed++;

      record(S.pending?'server-confirmed':'late-server-confirmed',{

        id:p.id,from:p.level,to:lv});

      S.pending=null;S.blocked=null;

      return;

    }

    if(S.pending&&now()-S.pending.sentAt>C.ackTimeoutMs){

      S.blocked=S.pending;S.pending=null;S.timeouts++;

      record('ack-timeout-locked',{id:S.blocked.id,level:S.blocked.level});

      console.warn('[BEAUTY933] Timeout: khong thay cap Nu Boc thay doi; dung gui lenh');

    }

  }
__esmLocal183=reconcile;


  

  function preview(){

    const scan=collect(),chosen=scan.options[0]||null;

    let reason=scan.reason;

    if(actor()!==MAIN)reason='Sai nhan vat MAIN';

    else if(!S.running||!C.enabled||!C.autoActivate)reason='Da tam dung';

    else if(W.__KVPV_UNIVERSAL_HALTED)reason='FULL da dung';

    else if(!scan.ready)reason=scan.reason;

    else if(typeof api()?.RiseBeauty!=='function')reason='Thieu native RiseBeauty';

    else if(S.pending)reason='Doi server ACK';

    else if(S.blocked)reason='ACK timeout: khoa de khong gui lap';

    else if(S.commands>=C.maxCommandsSession)reason='Dat gioi han hanh dong phien';

    else if(now()-S.lastSend<C.minGapMs)reason='Dang giãn cach lenh';

    else {

      try{if(__getKVPV11()?.busy?.()===true)reason='Hang doi nang cap dang ban';}

      catch(_){reason='Khong doc duoc hang doi nang cap';}

    }

    return {ready:reason===scan.reason&&scan.ready,reason,selected:chosen,

      count:scan.options.length,activated:scan.activated,notActivated:scan.notActivated,

      total:scan.total};

  }
__esmLocal184=preview;


  

  function tick(){

    if(!S.running)return;

    if(actor()!==MAIN||W.__KVPV_UNIVERSAL_HALTED){stop();return;}

    if(!model()?.BeautyInfodirc?.[1]){

      // Native read-only model request; at most once per running session.

      if(!S.modelRequests&&typeof api()?.GetBeautyHandBookInfo==='function'){

        S.modelRequests++;S.lastModelRequest=now();

        try{api().GetBeautyHandBookInfo();record('requested-model-once');}

        catch(e){S.errors++;S.lastError=String(e);}

      }

      return;

    }

    reconcile();

    const p=preview();if(!p.ready||!p.selected)return;

    const before=collect().options.find(__captureESMFunction((__esmLocal186=(x=>x.id===p.selected.id)),""));

    if(!before||before.level!==p.selected.level||before.have<before.need||

       S.pending||S.blocked||typeof api()?.RiseBeauty!=='function')return;

    const req={id:before.id,level:before.level,materialId:before.materialId,

      need:before.need,sentAt:now()};

    S.pending=req;S.lastSend=req.sentAt;

    try{

      api().RiseBeauty(before.nativeKind,before.nativeId);

      S.commands++;

      record('native-activation-sent',{id:req.id,level:req.level,

        materialId:req.materialId,need:req.need});

    }catch(e){

      S.errors++;S.lastError=String(e?.message??e);

      S.blocked=req;S.pending=null;

      record('native-error-locked',{error:S.lastError,id:req.id});

    }

  }
__esmLocal185=tick;


  

  function status(){const p=preview();return {version:'9.3.3',running:S.running,

    autoActivate:C.autoActivate,...p,pending:S.pending,blocked:S.blocked,

    sent:S.commands,serverConfirmed:S.confirmed,timeouts:S.timeouts,

    errors:S.errors,lastError:S.lastError,tower:'manual-only'};}
__esmLocal187=status;


  

  function stop(){

    S.running=false;

    if(S.timer!=null){

      if(S.scheduler==='shared'&&typeof __KVPV29!=='undefined')__KVPV29.cancel(S.timer);

      else clearInterval(S.timer);

    }

    S.timer=null;S.scheduler=null;

    return status();

  }
__esmLocal188=stop;


  

  function start(){

    if(S.running)return status();

    if(actor()!==MAIN){console.warn('[BEAUTY933] MAIN-only');return status();}

    S.running=true;

    const cb=__captureESMFunction((__esmLocal190=(()=>{try{tick();}catch(e){S.errors++;S.lastError=String(e);record('worker-error',{error:S.lastError});}})),"cb");

    if(typeof __KVPV29!=='undefined'&&typeof __KVPV29.every==='function'){

      S.scheduler='shared';S.timer=__KVPV29.every(cb,C.pollMs);

    }else{S.scheduler='interval';S.timer=setInterval(cb,C.pollMs);}

    cb();return status();

  }
__esmLocal189=start;


  const ext={installed:true,version:'9.3.3',config:C,start,stop,status,preview,

    scan:tick,history:__captureESMFunction((__esmLocal191=(()=>S.notes.slice())),"history"),report(){
__esmLocal192=__captureESMMethod(this,"report","init");
const s=status();console.table([{

      running:s.running,reason:s.reason,ready:s.ready,selected:s.selected?.id,

      currentLevel:s.selected?.level,owned:s.selected?.have,required:s.selected?.need,

      sent:s.sent,serverConfirmed:s.serverConfirmed,blocked:!!s.blocked}]);return s;}};

  W[NAME]=ext;

  try{start();}catch(e){S.lastError=String(e);S.errors++;stop();console.warn('[BEAUTY933] Start failed',e);}

})),""))();

  })),""));

/* ---- [9] KVPV_ESCORT934 — hộ tống tiên nữ (chỉ x2) ---- */
  install("KVPV_ESCORT934",__captureESMFunction((__esmLocal193=(()=>{

(__captureESMFunction((__esmLocal194=(() => {

  'use strict';

  const W=window, NAME='KVPV_ESCORT934', MAIN=String(window.__KVPV_OWN_ACTOR_ID||'');

  if(W[NAME]?.installed){console.info('[ESCORT934] Da nap san. status():',W[NAME].status());return;}

  // onlyDouble: the fairy escort only spends a daily attempt while the server
  // reports the x2 window (isDouble / scene state 23). Attempts are scarce, so
  // doing them outside x2 wastes the day. Set config.onlyDouble=false to allow
  // starting without x2.
  const C={enabled:true,autoStart:true,autoClaim:true,onlyDouble:true,

    pollMs:1000,minActionGapMs:1200,ackTimeoutMs:30000,

    refreshAfterMs:3000,readWhenNoModel:true,maxActionsPerSession:10,

    maxHistory:100};

  const S={running:false,timer:null,scheduler:null,listenerOn:false,

    pending:null,blocked:null,waitingLoad:false,modelReads:0,

    lastAction:0,sentStart:0,sentClaim:0,sentAssist:0,confirmedStart:0,confirmedClaim:0,confirmedAssist:0,lastAssistListRead:0,

    timeouts:0,errors:0,lastError:'',history:[],stoppedReason:'',lastReasonLog:'',lastReasonLogAt:0,lastInfoRefreshAt:0,retryTimer:null};

  const game=__captureESMFunction((__esmLocal195=(()=>typeof _Ba==='undefined'?null:_Ba)),"game");

  const actor=__captureESMFunction((__esmLocal196=(()=>String(game()?._rJ?._O$?.ins?.actorId??''))),"actor");

  const model=__captureESMFunction((__esmLocal197=(()=>game()?._m8?._gmi?.ins)),"model");

  const api=__captureESMFunction((__esmLocal198=(()=>game()?._m8?._bmi?.ins)),"api");

  const now=__captureESMFunction((__esmLocal199=(()=>Date.now())),"now");

  let kvpvUtcDayVnStamp=-1,kvpvUtcDayVnText='';
  const utcDayVN=__captureESMFunction((__esmLocal200=(()=>{const stamp=Math.floor((Date.now()+25200000)/86400000);if(stamp!==kvpvUtcDayVnStamp){kvpvUtcDayVnStamp=stamp;kvpvUtcDayVnText=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}return kvpvUtcDayVnText;})),"utcDayVN");

  const cacheKey=__captureESMFunction((__esmLocal201=(()=>`KVPV_ESCORT934_LOCK_${MAIN}_${utcDayVN()}`)),"cacheKey");

  const num=__captureESMFunction((__esmLocal202=(v=>(v===null||v===undefined||v==='')?null:(Number.isSafeInteger(Number(v))?Number(v):null))),"num");

  const note=__captureESMFunction((__esmLocal203=((kind,detail={})=>{S.history.push({time:new Date().toISOString(),kind,...detail});if(S.history.length>C.maxHistory)S.history.shift();})),"note");

  function limit(){try{return num(_ft?._gY?.ins?.getCfgById?.(31005)?.[2]?.[0]);}catch(_){return null;}}
__esmLocal204=limit;

  function limitAssist(){try{return num(_ft?._gY?.ins?.getCfgById?.(31006)?.[2]?.[0]);}catch(_){return null;}}
__esmLocal205=limitAssist;

  function limitAssistTarget(){try{return num(_ft?._gY?.ins?.getCfgById?.(31007)?.[2]?.[0]);}catch(_){return null;}}
__esmLocal206=limitAssistTarget;


  

  function snapshot(){

    const m=model(),a=api(),hasModel=!!m;

    const state=num(m?.sendState),used=num(m?.escort),max=limit(),intercept=num(m?.intercept),assistRows=Array.isArray(m?.esList)?m.esList:[];

    const fairy=num(m?.fairyId),endTime=num(m?.endTime),doubleRaw=m?.isDouble;

    const sceneDouble=(__captureESMFunction((__esmLocal208=(()=>{try{return Number(game()?._sst?._ist?.inst?.getCpSceneStateByType?.(23)?.[2])===2;}catch(_){return false;}})),""))();

    // Only server-owned x2 flags; never use fixed guessed clock windows to spend attempts.

    const isDouble=doubleRaw===true||doubleRaw===1||doubleRaw==='1'||sceneDouble;

    return {modelReady:hasModel&&[0,1,2].includes(state)&&used!==null&&max!==null,

      apiReady:typeof a?.escortFairy==='function'&&typeof a?.getFairyAward==='function',
      assistReady:typeof a?.interceptFairy==='function'&&typeof a?.getFairyEscortList==='function',

      state,used,max,left:(used!==null&&max!==null)?Math.max(0,max-used):null,intercept,assistMax:limitAssist(),assistRows,

      fairy,endTime,isDouble,sceneDouble,rawDouble:doubleRaw??null,

      signature:`${state??'x'}|${used??'x'}|${fairy??'x'}|${endTime??'x'}`};

  }
__esmLocal207=snapshot;


  function assistTarget(s=snapshot()){

    const own=limitAssistTarget(),serverNow=Number(_Sa?.svrTime)||0;
    if(!s.assistReady||s.intercept===null||s.assistMax===null||s.intercept>=s.assistMax||own===null||!Array.isArray(s.assistRows))return null;
    return s.assistRows.filter(__captureESMFunction((__esmLocal210=(row=>Array.isArray(row)&&Number(row[1])>0&&String(row[1])!==MAIN&&
      Number(row[3])>serverNow&&Number(row[5])<own&&Array.isArray(row[7])&&!row[7].some(__captureESMFunction((__esmLocal211=(id=>String(id)===MAIN)),"")))),""))
      .sort(__captureESMFunction((__esmLocal212=((a,b)=>Number(a[5])-Number(b[5])||Number(a[3])-Number(b[3]))),""))[0]||null;
  }
__esmLocal209=assistTarget;


  function saveLock(){

    try{

      if(S.pending||S.blocked)sessionStorage.setItem(cacheKey(),JSON.stringify({day:utcDayVN(),pending:S.pending,blocked:S.blocked}));

      else sessionStorage.removeItem(cacheKey());

    }catch(_){/* storage can be disabled */}

  }
__esmLocal213=saveLock;


  function restoreLock(){

    try{

      const value=JSON.parse(sessionStorage.getItem(cacheKey())||'null');

      if(value?.day===utcDayVN()){

        S.pending=value.pending||null;S.blocked=value.blocked||null;

        if(S.pending||S.blocked)note('restored-lock-after-reload');

      }

    }catch(_){/* no stored lock */}

  }
__esmLocal214=restoreLock;


  function clearOnServerAck(s){

    const lock=S.pending||S.blocked;

    if(!lock||!s.modelReady)return;

    const changed=lock.kind==='start'
      ? (s.state===1||s.state===2||s.used>lock.used||s.endTime!==lock.endTime)
      : lock.kind==='assist'
        ? (s.intercept>lock.intercept||s.assistRows.some(__captureESMFunction((__esmLocal216=(row=>Array.isArray(row)&&String(row[1])===String(lock.target)&&Array.isArray(row[7])&&row[7].some(__captureESMFunction((__esmLocal217=(id=>String(id)===MAIN)),"")))),"")))
        : (s.state!==2);

    if(changed){

      if(lock.kind==='start')S.confirmedStart++;
      else if(lock.kind==='assist')S.confirmedAssist++;
      else S.confirmedClaim++;

      note('server-confirmed',{action:lock.kind,from:lock.before,to:s.signature,late:!!S.blocked});

      S.pending=null;S.blocked=null;saveLock();

      return;

    }

    if(S.pending && now()-S.pending.at>=C.ackTimeoutMs){

      S.blocked={...S.pending,unconfirmedAt:now()};S.pending=null;S.timeouts++;

      note('ack-timeout-locked',{action:S.blocked.kind,before:S.blocked.before});

      saveLock();console.warn('[ESCORT934] Server chua xac nhan; khoa de tranh gui lap:',S.blocked.kind);

    }

  }
__esmLocal215=clearOnServerAck;


  function legacyDisable(){

    const V=__getKVPV13();if(typeof V?.toggle!=='function')return;

    // Old 8.6.25 reward plugin uses an over-broad daily lock;

    // old 8.6.23 start was intentionally disabled. This module owns escort only.

    for(const id of ['e23_escort_start','e23_escort_claim','e25_escort_reward_ack']){

      try{V.toggle(id,false);}catch(_){/* plugin may not exist */}

    }

  }
__esmLocal218=legacyDisable;


  function legacyPending(){

    try{return __getKVPV3()?.status?.(false)?.actions?.some(__captureESMFunction((__esmLocal220=(x=>x.key==='escort'&&x.pending)),""))===true;}

    catch(_){return false;}

  }
__esmLocal219=legacyPending;


  function plan(s=snapshot()){

    let action='wait',reason='';

    if(actor()!==MAIN)reason='Sai tai khoan MAIN';

    else if(!S.running||!C.enabled)reason='Da tam dung';

    else if(W.__KVPV_UNIVERSAL_HALTED)reason='FULL da dung';

    else if(!s.modelReady)reason='Doi du lieu Ho Tong tu server';

    else if(!s.apiReady)reason='Thieu native Ho Tong';

    else if(S.pending)reason=`Dang doi server ACK: ${S.pending.kind}`;

    else if(S.blocked)reason=`Da khoa vi khong co ACK: ${S.blocked.kind}`;

    else if(now()-S.lastAction<C.minActionGapMs)reason='Gian cach toi thieu giua thao tac';

    else if(S.sentStart+S.sentClaim+S.sentAssist>=C.maxActionsPerSession)reason='Dat gioi han lenh trong phien';

    else if(s.state===2){

      if(!C.autoClaim)reason='Tu nhan thuong dang tat';

      else if(legacyPending())reason='Dang co lenh nhan thuong cu cho ACK';

      else action='claim';

    }else if(s.state===0){

      if(!C.autoStart)reason='Tu bat dau dang tat';

      else if(C.onlyDouble&&!s.isDouble)reason='Dang cho Ho Tong x2';

      else if(s.left===null||s.left<=0)reason='Het luot ho tong';

      else if(!(s.fairy>0))reason='Chua co Tien Nu mac dinh duoc server xac nhan';

      else action='start';

    }else if(s.state!==1)reason='Trang thai chua biet';

    if(action==='wait'&&['Dang ho tong (cho server ket thuc)','Dang cho Ho Tong x2','Het luot ho tong','Tu bat dau dang tat'].includes(reason)){
      const target=assistTarget(s);if(target){action='assist';reason='Co luot tro luc mien phi';}
    }
    if(action==='wait'&&s.state===1){const target=assistTarget(s);if(target){action='assist';reason='Co luot tro luc mien phi';}else reason='Dang ho tong (cho server ket thuc)';}

    return {ready:action!=='wait',action,reason:reason||'San sang',snapshot:s,target:action==='assist'?assistTarget(s):null};

  }
__esmLocal221=plan;


  // Bounded diagnostics: one line when the blocker changes (or every 5 min),
  // so console.jsonl shows WHY Ho Tong / Tro Luc is not acting.
  function logPlan(s,p){
    const reason=p?.reason||'';
    if(reason===S.lastReasonLog&&now()-S.lastReasonLogAt<300000)return;
    S.lastReasonLog=reason;S.lastReasonLogAt=now();
    try{console.info('[ESCORT934]',p?.action||'wait',reason,
      {state:s?.state,left:s?.left,isDouble:s?.isDouble,fairy:s?.fairy,
       assistReady:s?.assistReady,assistRows:Array.isArray(s?.assistRows)?s.assistRows.length:null,
       intercept:s?.intercept,assistMax:s?.assistMax,pending:S.pending?.kind||'',blocked:S.blocked?.kind||'',running:S.running});}catch(_){}
  }


  function doNative(action,s){

    const a=api();const meth=action==='start'?'escortFairy':action==='assist'?'interceptFairy':'getFairyAward';

    if(typeof a?.[meth]!=='function')return;

    const recheck=plan();if(!recheck.ready||recheck.action!==action||recheck.snapshot.signature!==s.signature)return;

    const lock={kind:action,at:now(),before:s.signature,state:s.state,used:s.used,endTime:s.endTime,intercept:s.intercept,target:recheck.target?.[1]??null,refreshDone:false};

    S.pending=lock;S.lastAction=lock.at;saveLock();

    try{

      if(action==='assist')a[meth]([lock.target]);else a[meth]();

      if(action==='start')S.sentStart++;else if(action==='assist')S.sentAssist++;else S.sentClaim++;

      note('sent-native',{action,method:meth,before:s.signature,left:s.left,double:s.isDouble});

    }catch(e){

      // An exception does not prove that the network message was not sent.

      S.lastError=String(e?.message??e);S.errors++;

      S.blocked={...lock,error:S.lastError};S.pending=null;saveLock();

      note('native-error-locked',{action,error:S.lastError});

    }

  }
__esmLocal222=doNative;


  

  function tick(){

    if(!S.running)return;

    if(actor()!==MAIN||W.__KVPV_UNIVERSAL_HALTED){S.stoppedReason='actor-mismatch-or-full-stopped';stop();return;}

    legacyDisable();

    let s=snapshot();clearOnServerAck(s);

    // A single read-only refresh if the initial server model is missing.

    if(!s.modelReady){

      if(C.readWhenNoModel&&S.modelReads===0&&typeof api()?.getFairyInfo==='function'){

        S.modelReads++;try{api().getFairyInfo();note('read-initial-fairy-info');}

        catch(e){S.errors++;S.lastError=String(e);}

      }

      logPlan(s,plan(s));

      return;

    }

    // One re-read after a sent action, but never issue the action again without server ACK.

    if(S.pending&&!S.pending.refreshDone&&now()-S.pending.at>=C.refreshAfterMs){

      S.pending.refreshDone=true;saveLock();

      const refreshAssist=S.pending.kind==='assist';

      if(typeof api()?.getFairyInfo==='function'){

        try{api().getFairyInfo();note('refresh-info-for-ack',{action:S.pending.kind});}

        catch(e){S.errors++;S.lastError=String(e);}

      }

      if(refreshAssist&&typeof api()?.getFairyEscortList==='function')try{api().getFairyEscortList();}catch(e){S.errors++;S.lastError=String(e);}

      return;

    }

    // Keep state/left/isDouble/fairy fresh: the server x2 window opening at
    // 21:45 does not always push notify 5464, so a model read at login stayed
    // stale (onlyDouble=false -> "Dang cho Ho Tong x2" forever). Read-only.
    if(!S.pending&&!S.blocked&&now()-S.lastInfoRefreshAt>=30000){
      S.lastInfoRefreshAt=now();
      if(typeof api()?.getFairyInfo==='function')try{api().getFairyInfo();}catch(e){S.errors++;S.lastError=String(e);}
    }

    if(!S.pending&&!S.blocked&&s.assistReady&&now()-S.lastAssistListRead>=15000){
      S.lastAssistListRead=now();try{api().getFairyEscortList();}catch(e){S.errors++;S.lastError=String(e);}
    }

    const p=plan(s);logPlan(s,p);
    if(S.pending||S.blocked)return;
    if(p.ready)doNative(p.action,p.snapshot);

  }
__esmLocal223=tick;


  const listener={onFairy(){
__esmLocal224=__captureESMMethod(this,"onFairy","init");
try{tick();}catch(e){S.errors++;S.lastError=String(e);}}};

  function attach(){if(S.listenerOn||typeof _Sa==='undefined'||typeof _Sa.notify?.on!=='function')return;

    try{_Sa.notify.on(5464,listener,listener.onFairy);S.listenerOn=true;}catch(_){__getKVPV12()?.diagnostics?.record(_);}}
__esmLocal225=attach;


  function detach(){if(!S.listenerOn)return;

    try{_Sa?.notify?.off?.(5464,listener,listener.onFairy);}catch(_){__getKVPV12()?.diagnostics?.record(_);}

    S.listenerOn=false;

  }
__esmLocal226=detach;


  

  function start(){

    if(S.running)return status();

    if(actor()!==MAIN){
      // Boot/hot-reload race: the actor id can read empty before the game
      // model exists. Retry until it matches instead of staying stopped
      // forever; stop() clears retryTimer so a manual stop is respected.
      console.warn('[ESCORT934] Chi chay tai MAIN (cho actor...)');
      if(S.retryTimer==null)S.retryTimer=setTimeout(__captureESMFunction((()=>{S.retryTimer=null;try{start();}catch(_){}}),""),3000);
      return status();
    }

    S.running=true;S.stoppedReason='';legacyDisable();attach();

    const job=__captureESMFunction((__esmLocal228=(()=>{try{tick();}catch(e){S.errors++;S.lastError=String(e);note('tick-error',{error:S.lastError});}})),"job");

    if(typeof __KVPV29!=='undefined'&&typeof __KVPV29.every==='function'){

      S.scheduler='shared';S.timer=__KVPV29.every(job,C.pollMs);

    }else{S.scheduler='interval';S.timer=setInterval(job,C.pollMs);}

    job();return status();

  }
__esmLocal227=start;


  

  function stop(){

    S.running=false;
    if(S.retryTimer!=null){try{clearTimeout(S.retryTimer);}catch(_){}S.retryTimer=null;}

    if(S.timer!=null){

    if(S.scheduler==='shared'&&typeof __KVPV29!=='undefined')__KVPV29.cancel(S.timer);

    else clearInterval(S.timer);

    }

    S.timer=null;S.scheduler=null;detach();return status();

  }
__esmLocal229=stop;


  

  function status(){const s=snapshot(),p=plan(s);return {

    version:'9.3.4',running:S.running,actor:actor(),onlyDouble:C.onlyDouble,

    state:s.state,stateLabel:{0:'CHO BAT DAU',1:'DANG HO TONG',2:'NHAN THUONG'}[s.state]||'CHUA TAI',

    used:s.used,left:s.left,dailyLimit:s.max,isDouble:s.isDouble,fairyId:s.fairy,

    action:p.action,reason:p.reason,pending:S.pending,blocked:S.blocked,

    sentStart:S.sentStart,sentClaim:S.sentClaim,sentAssist:S.sentAssist,assistUsed:s.intercept,assistLimit:s.assistMax,serverConfirmedStart:S.confirmedStart,serverConfirmedAssist:S.confirmedAssist,

    serverConfirmedClaim:S.confirmedClaim,timeouts:S.timeouts,errors:S.errors,

    lastError:S.lastError,stoppedReason:S.stoppedReason,tower:'manual-only'

  };}
__esmLocal230=status;


  

  function report(){const s=status();console.table([{

    running:s.running,state:s.stateLabel,left:s.left,limit:s.dailyLimit,

    x2:s.isDouble,action:s.action,reason:s.reason,started:s.sentStart,

    claimed:s.sentClaim,ackStart:s.serverConfirmedStart,ackClaim:s.serverConfirmedClaim,

    pending:!!s.pending,blocked:!!s.blocked

  }]);return s;}
__esmLocal231=report;


  // Locks persisted across page reload; never offer unsafe instant retry.

  restoreLock();

  W[NAME]={installed:true,version:'9.3.4',config:C,start,stop,status,report,

    history:__captureESMFunction((__esmLocal232=(()=>S.history.slice())),"history"),check:__captureESMFunction((__esmLocal233=(()=>plan())),"check"),

    /* A manual reset should be used only after the player verifies in-game state. */

    resetUnconfirmedAfterReview(){
__esmLocal234=__captureESMMethod(this,"resetUnconfirmedAfterReview","init");
if(S.pending)throw Error('Dang doi ACK, khong xoa khoa');

      if(!S.blocked)return false;

      S.blocked=null;saveLock();note('lock-manually-cleared-after-review');return true;

    }};

  try{start();}catch(e){S.lastError=String(e);S.errors++;stop();console.warn('[ESCORT934] Khoi tao loi',e);}

})),""))();

  })),""));

  W.KVPV_ACCOUNT_FEATURES=Object.freeze({status:__captureESMFunction((__esmLocal235=(()=>({actorId:actor,modules:results.map(__captureESMFunction((__esmLocal236=(x=>({...x}))),""))}))),"status")});

})),""))();


}
export {getKVPV_ACCOUNT_FEATURES} from '../api.mjs';
export {getKVPV_ASYNC928} from '../api.mjs';
export {getKVPV_FAST927} from '../api.mjs';
export {getKVPV_QUEST929} from '../api.mjs';
export {getKVPV_RUNES930} from '../api.mjs';
export {getKVPV_RUNE_INLAY931} from '../api.mjs';
export {getKVPV_STAR_REWARD932} from '../api.mjs';
export {getKVPV_TD925} from '../api.mjs';
/* ---- [10] api công khai (Object.freeze) ---- */
export const api=Object.freeze({
  get KVPV_ACCOUNT_FEATURES(){return globalThis.KVPV_ACCOUNT_FEATURES;},
  get KVPV_ASYNC928(){return globalThis.KVPV_ASYNC928;},
  get KVPV_FAST927(){return globalThis.KVPV_FAST927;},
  get KVPV_QUEST929(){return globalThis.KVPV_QUEST929;},
  get KVPV_RUNES930(){return globalThis.KVPV_RUNES930;},
  get KVPV_RUNE_INLAY931(){return globalThis.KVPV_RUNE_INLAY931;},
  get KVPV_STAR_REWARD932(){return globalThis.KVPV_STAR_REWARD932;},
  get KVPV_TD925(){return globalThis.KVPV_TD925;},
});