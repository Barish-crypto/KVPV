/* ===== KVPV SRC =====
 * Một bộ skill chung cho PvE. KVPV_MAP_SKILL_SWEEP và KVPV_MAP_SKILL_SWEEP_COMMIT.
 * Skill thường 8001-8005, thêm skill nhảy 8006 và tuyệt học 1001-1008. 12 đòn thường và 5000 ms rồi mới đến tuyệt học.
 * Hỏi lại theo KVPV_ASK_GAP_MS (mặc định 50 ms) qua KVPV_PLAYER_ASK_AT. Có thể đặt lại 2000 ms trong console nếu vẫn quá tải, hoặc 8 ms để về bản nhanh cũ.
 * _f7t phải gọi với selector làm this, qua pick.call hoặc guardedNative. guardedNative đóng dấu đồng hồ trước khi gọi gốc, kể cả pick bị từ chối, để không hỏi lại mỗi 16 ms.
 * Truyền bản sao hàng [id,0,0] để timestamp hồi chiêu thật không bị viết lại. Tuyệt học KHÔNG dùng combat.isCooldown(), nhưng CÓ giữ hồi chiêu native: hàng selector của skill chủ động là [id, nextReadyAt, durationMs] (row[1] là mốc sẵn sàng kế tiếp, client _f7t đóng dấu row[1]=now+row[2]), lấy row[2] làm độ dài và tự đóng dấu lúc commit. Đang hồi chiêu thì bỏ qua, nhường slot cho skill thường. Cooldown thật là mặc định (2026-12-14): chỉ window.KVPV_TH_COOLDOWN_ZERO=true mới zero hoá để A/B.
 * Bỏ qua skill loại 2 và 3 vì combat() gốc mở panel. Skill nhảy 8006 được đưa vào combo; sau cast phải lùi về vòng 310.
 * Sau một lần nhảy hoặc lao thật sự làm lệch vị trí, lùi về vòng 310 trước câu hỏi kế, giữ tối đa khoảng 2.5 giây. gapHolding trả -1 trong lúc đang lùi.
 * Đang biến thân thì đoạn này không gửi thường hoặc tuyệt học. Skill dạng hiện tại đi mode 2, vẫn chung đồng hồ KVPV_ASK_GAP_MS.
 * KVPV_SKILL_SWEEP_CALL bắt hook _f7t của Skill Package và map treo trả thẳng hàng sweep, không thay bộ skill.
 * KVPV_SKILL_SWEEP_CAST cho hook combat của Skill Package gửi kết quả sweep mà không cổng animation hay hồi chiêu.
 * Linh Thú, Phúc Oa, Phi Phong, Ngự Thú không nằm trong bộ này. Chúng để hồi chiêu gốc.
 * Trong burst, luật "12 thường + 5 giây" được thay bằng `burstThGapMs` (mặc định 1500 ms), KHÔNG phải bỏ hẳn:
 * bản cũ bỏ hẳn nên mỗi trận bắn ~8 tuyệt học/giây và client giật. Hạ `burstThGapMs` nếu máy còn theo kịp.
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: bộ Skill Package — sweep/cast skill, giữ vòng 305, centre-tap sau khi boss
 *   chết và centre-probe khi native client chưa phát hiện boss.
 * Never: không RPC, không sửa cooldown native. Probe chỉ chiếm lane movement;
 *   nó KHÔNG select target, KHÔNG cast, KHÔNG đổi cooldown. Cast đi qua claim
 *   '08-range-evidence' trên lane player.
 * Watch: ST.lastReason là lý do early-return gần nhất; ST.centreTap giữ
 *   phase/key/doneKey/probe/probeAttempts; ST.lastBossPos là điểm neo centre.
 * Probe budget: 3 probe nhanh/wave (cooldown 8s), sau đó retry chậm
 *   30s→60s cap, key không dùng id/occ boss. Post-boss tap reset budget.
 * Debug: KVPV_SKILL_PACKAGE_PLAYER.status(false) -> lastReason, castBlock, fastCasts,
 *   centreTap, positioning, lastBossPos.
 * Read order: tick() -> eligible() -> fastCast() -> centreTapTick().
 */
import {getKVPV_ACCOUNT_POLICY as __getKVPV0,getKVPV_BASIC10 as __getKVPV1,getKVPV_COMBAT_METRICS as __getKVPV2,getKVPV_DESKTOP_CONTROL as __getKVPV3,getKVPV_FAR_SCOPE as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_MODE as __getKVPV6,getKVPV_RANGE281 as __getKVPV7,getKVPV_SKILL_PACING as __getKVPV9,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV10,getKVPV_TQ112 as __getKVPV11,getKVPV_TQ113 as __getKVPV12,getKVPV_TQ_BASIC_PROFILE as __getKVPV15,getKVPV_TQ_POSITION_ONLY as __getKVPV16,getKVPV_TQ_SCOPE as __getKVPV17,getKVPV_TQ_SINGLE_STRONGEST_TH as __getKVPV18,getKVPV_TRANSFORM10 as __getKVPV19,getKVPV_V1 as __getKVPV20} from '../api.mjs';

import {call_KVPV_FAR_SCOPE_eligible as __callKVPV1} from "./00-far-scope.mjs";
import {SKILL_CATALOG_META,SKILL_CATALOG_BASIC_IDS,SKILL_CATALOG_ACTIVE_IDS,
  SKILL_CATALOG_EXCLUDED_IDS,SKILL_CATALOG_ACTIVE_ORDER,
  SKILL_CATALOG_BASIC_ORDER,SKILL_CATALOG_DEFAULT_BASIC_ORDER,SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,
  SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS} from '../data/skill-catalog.generated.mjs';
import {SKILL_CATALOG_API} from '../data/skill-catalog-api.mjs';

const catalogBasicId=SKILL_CATALOG_API.isBasic;
const catalogActiveId=SKILL_CATALOG_API.isActive;
const catalogComboId=SKILL_CATALOG_API.isCombo;
const catalogDamage=SKILL_CATALOG_API.damageOf;
const PLAYER_BASIC_IDS=Object.freeze([...SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,8006]);
const PLAYER_BASIC_SET=new Set(PLAYER_BASIC_IDS);
const BOSS_ZERO_MS_BASIC_IDS=SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS;
globalThis.KVPV_SKILL_CATALOG=SKILL_CATALOG_API;
// 30s boss burst: reorder only already-ready, variety-safe active rows by the
// client's direct damage multiplier. The native selector still validates range,
// target and cooldown; this never calls a proc row or rewrites a cooldown.
function rankMapOf(order){const rank=new Map();
  if(Array.isArray(order))for(let index=0;index<order.length;index++){
    const n=Number(order[index]);if(!rank.has(n))rank.set(n,index);}
  return rank;}
export function bossBurstActiveOrder(ids,order,damageOf){
  const rank=rankMapOf(order);
  const unique=[],seen=new Set();
  for(const value of Array.isArray(ids)?ids:[]){
    const id=Number(value);
    if(Number.isSafeInteger(id)&&id>0&&!seen.has(id)){seen.add(id);unique.push(id);}
  }
  return unique.sort((a,b)=>{
    const da=Number(damageOf?.(a))||0,db=Number(damageOf?.(b))||0;
    if(da!==db)return db-da;
    return (rank.get(a)??1e6)-(rank.get(b)??1e6)||a-b;
  });
}

// Client skill config names 8006 "Nhân vật nhảy tấn công". It is the only
// basic-range jump/sprint skill in this kit, so every combo may offer it but
// must route it through the existing 310-ring gap-retreat gate.
const JUMP_SKILL_IDS=Object.freeze([8006]);
const JUMP_SKILL_SET=new Set(JUMP_SKILL_IDS);
// Verified in configs_yuenan.mpacks: 3021/3031/3061 are passive type-4 Thanh Trang
// effects. 3022/3032 are their type-1, 0ms, variety-2 child rows ("-Chu Dong"),
// created only when the passive procs on an attack. Native mode may display them,
// but combat() opens panel 724 for variety 2, so they are never manual combo casts.
const HOLY_RELIC_PROC=Object.freeze({
  parentIds:Object.freeze([3021,3031,3061]),
  childIds:Object.freeze([3022,3032]),
  childVariety:2,
  excludedFromCombo:true,
  nativeMayDisplay:true,
  reason:'Thánh Trang là nội tại theo đòn đánh; 3022/3032 là skill con variety 2 do client mở panel, không phải chiêu đánh tay.'
});
// Native mode is the fallback order when no verified damage evidence exists.
// The client sorts _rtt by descending skill id and cycles _wet only after that.
const COMBO_SOURCES=Object.freeze(['native','custom']);
const nativeOrderState={basic:[],th:[],at:0,scene:'',fallback:false,
  holy:{parents:[],children:[],seen:{},at:0,count:0,transform:false}};
// Opt-in Holy Relic proc tag: step into native range for exactly one real cast,
// then let the 310 keeper take the actor back out. Never calls proc rows itself.
const holyTagState={enabled:false,active:false,goal:null,requestedAt:0,expiresAt:0,lastCastAt:0,
  attempts:0,casts:0,cooldownMs:35000,timeoutMs:9000,minGoal:90,step:40,reason:'off',
  samples:0,lastDistance:null,lastSampleAt:0};
import {call_KVPV_TRANSFORM10_has as __callKVPV2} from "./13-transform-skills.mjs";

import {call_KVPV_TRANSFORM10_skills as __callKVPV4} from "./13-transform-skills.mjs";
import {combatBurstWindow} from "./00-combat-metrics.mjs";
export function call_KVPV_TQ_BASIC_PROFILE_create(...args){const target=globalThis["KVPV_TQ_BASIC_PROFILE"];const fn=globalThis["KVPV_TQ_BASIC_PROFILE"]?.["create"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_PROFILE.create is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal67;
let __esmLocal68;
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
let __esmLocal111;
let __esmLocal117;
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
let __esmLocal302;
let __esmLocal303;
let __esmLocal304;
let __esmLocal305;
let __esmLocal306;
let __esmLocal307;
let __esmLocal308;
let __esmLocal309;
let __esmLocal310;
let __esmLocal311;
let __esmLocal312;
let __esmLocal313;
let __esmLocal314;
let __esmLocal315;
let __esmLocal316;
let __esmLocal317;
let __esmLocal318;
let __esmLocal319;
let __esmLocal320;
let __esmLocal321;
let __esmLocal322;
let __esmLocal325;
let __esmLocal326;
let __esmLocal327;
let __esmLocal328;
let __esmLocal329;
let __esmLocal330;
let __esmLocal331;
let __esmLocal332;
let __esmLocal333;
let __esmLocal334;
let __esmLocal335;
let __esmLocal336;
let __esmLocal337;
let __esmLocal338;
let __esmLocal339;
let __esmLocal340;
let __esmLocal341;
let __esmLocal342;
let __esmLocal343;
let __esmLocal344;
let __esmLocal345;
let __esmLocal346;
let __esmLocal347;
let __esmLocal348;
let __esmLocal349;
let __esmLocal350;
let __esmLocal351;
let __esmLocal352;
let __esmLocal354;
let __esmLocal355;
let __esmLocal356;
let __esmLocal357;
let __esmLocal358;
let __esmLocal359;
let __esmLocal360;
let __esmLocal361;
let __esmLocal362;
let __esmLocal363;
let __esmLocal364;
let __esmLocal365;
let __esmLocal366;
let __esmLocal367;
let __esmLocal368;
let __esmLocal369;
let __esmLocal370;
let __esmLocal371;
let __esmLocal372;
let __esmLocal373;
let __esmLocal374;
let __esmLocal375;
let __esmLocal376;
let __esmLocal377;
let __esmLocal378;
let __esmLocal379;
let __esmLocal380;
let __esmLocal381;
let __esmLocal382;
let __esmLocal383;
let __esmLocal384;
let __esmLocal385;
let __esmLocal386;
let __esmLocal389;
let __esmLocal393;
let __esmLocal394;
let __esmLocal395;
let __esmLocal398;
let __esmLocal399;
let __esmLocal402;
export {__esmLocal33 as local_anonymous_55_1_33};
export {__esmLocal34 as local_scopedCombat_34};
export {__esmLocal35 as local_tqDistanceOnly_35};
export {__esmLocal36 as local_tqConfiguredGoal_36};
export {__esmLocal37 as local_get_37};
export {__esmLocal38 as local_set_38};
export {__esmLocal39 as local_transforming_39};
export {__esmLocal40 as local_isTransformSkill_40};
export {__esmLocal41 as local_currentPace_41};
export {__esmLocal42 as local_setClientPace_42};
export {__esmLocal43 as local_setScanInterval_43};
export {__esmLocal44 as local_luoFengActive_44};
export {__esmLocal45 as local_keepRecentHit_45};
export {__esmLocal46 as local_apexDamage_46};
export {__esmLocal47 as local_anonymous_130_26_47};
export {__esmLocal48 as local_apexRobustDamage_48};
export {__esmLocal49 as local_anonymous_138_30_49};
export {__esmLocal50 as local_anonymous_138_63_50};
export {__esmLocal51 as local_anonymous_142_23_51};
export {__esmLocal52 as local_resetApexRhythm_52};
export {__esmLocal53 as local_observeApexRhythm_53};
export {__esmLocal54 as local_apexRhythmReport_54};
export {__esmLocal55 as local_anonymous_172_46_55};
export {__esmLocal56 as local_median_56};
export {__esmLocal57 as local_anonymous_175_69_57};
export {__esmLocal58 as local_pilot4100Active_58};
export {__esmLocal59 as local_resetPilot4100_59};
export {__esmLocal60 as local_pilot4100THOnly_60};
export {__esmLocal61 as local_observePilot4100_61};
export {__esmLocal62 as local_pilot4100Status_62};
export {__esmLocal63 as local_basicSolo4100Active_63};
export {__esmLocal64 as local_setTianQuan4100BasicSolo_64};
export {__esmLocal65 as local_basicSolo4100Status_65};
export {__esmLocal67 as local_localLogCleanupStatus_67};
export {__esmLocal68 as local_setLocalLogAutoClear_68};
export {__esmLocal70 as local_localLogCleanupSync_70};
export {__esmLocal71 as local_cosmicActive_71};
export {__esmLocal72 as local_cosmicReset_72};
export {__esmLocal73 as local_cosmicScore_73};
export {__esmLocal74 as local_cosmicRank_74};
export {__esmLocal75 as local_anonymous_307_21_75};
export {__esmLocal76 as local_resetThGap_76};
export {__esmLocal77 as local_thGapActive_77};
export {__esmLocal78 as local_thGapNativeReady_78};
export {__esmLocal79 as local_strongestThGapBasic_79};
export {__esmLocal80 as local_anonymous_322_64_80};
export {__esmLocal81 as local_anonymous_322_130_81};
export {__esmLocal82 as local_anonymous_323_14_82};
export {__esmLocal83 as local_scope_83};
export {__esmLocal84 as local_context_84};
export {__esmLocal85 as local_phase_85};
export {__esmLocal86 as local_hp_86};
export {__esmLocal87 as local_learned_87};
export {__esmLocal88 as local_anonymous_325_417_88};
export {__esmLocal89 as local_get_89};
export {__esmLocal90 as local_set_90};
export {__esmLocal91 as local_isBasic_91};
export {__esmLocal92 as local_selectedBasic_92};
export {__esmLocal93 as local_learnedBasics_93};
export {__esmLocal94 as local_anonymous_338_103_94};
export {__esmLocal95 as local_anonymous_338_129_95};
export {__esmLocal96 as local_anonymous_338_198_96};
export {__esmLocal97 as local_ensureTianQuanRotation_97};
export {__esmLocal98 as local_anonymous_348_67_98};
export {__esmLocal99 as local_anonymous_350_17_99};
export {__esmLocal100 as local_basicRotation_100};
export {__esmLocal101 as local_anonymous_356_118_101};
export {__esmLocal102 as local_basicQuota_102};
export {__esmLocal103 as local_primaryBasicId_103};
export {__esmLocal111 as local_setConfirmedTailCut_111};
export {__esmLocal117 as local_restoreSpeedClips_117};
export {__esmLocal122 as local_animationTrialCall_122};
export {__esmLocal123 as local_wrapped_123};
export {__esmLocal124 as local_onNativeCast_124};
export {__esmLocal125 as local_detachDispatch_125};
export {__esmLocal126 as local_attachDispatch_126};
export {__esmLocal127 as local_invokeNative_127};
export {__esmLocal128 as local_prop_128};
export {__esmLocal129 as local_identity_129};
export {__esmLocal130 as local_loc_130};
export {__esmLocal131 as local_radius_131};
export {__esmLocal132 as local_role_132};
export {__esmLocal133 as local_stageOcc_133};
export {__esmLocal134 as local_eligible_134};
export {__esmLocal135 as local_key_135};
export {__esmLocal136 as local_scene_136};
export {__esmLocal137 as local_skill1008Info_137};
export {__esmLocal138 as local_read_138};
export {__esmLocal139 as local_pack_139};
export {__esmLocal140 as local_anonymous_646_169_140};
export {__esmLocal141 as local_anonymous_647_17_141};
export {__esmLocal142 as local_anonymous_647_42_142};
export {__esmLocal143 as local_anonymous_647_116_143};
export {__esmLocal144 as local_anonymous_648_22_144};
export {__esmLocal145 as local_anonymous_648_89_145};
export {__esmLocal146 as local_anonymous_649_261_146};
export {__esmLocal147 as local_anonymous_649_294_147};
export {__esmLocal148 as local_anonymous_649_324_148};
export {__esmLocal149 as local_anonymous_649_386_149};
export {__esmLocal157 as local_candidate_157};
export {__esmLocal158 as local_anonymous_666_53_158};
export {__esmLocal159 as local_anonymous_666_90_159};
export {__esmLocal160 as local_isTuyetHocSkill_160};
export {__esmLocal161 as local_tianQuanThMode_161};
export {__esmLocal162 as local_tuyetHocCalibration_162};
export {__esmLocal163 as local_anonymous_675_34_163};
export {__esmLocal164 as local_anonymous_676_26_164};
export {__esmLocal165 as local_anonymous_678_45_165};
export {__esmLocal166 as local_anonymous_679_31_166};
export {__esmLocal167 as local_anonymous_680_12_167};
export {__esmLocal168 as local_updateTuyetHocCalibration_168};
export {__esmLocal169 as local_anonymous_693_31_169};
export {__esmLocal170 as local_hangMaSkillName_170};
export {__esmLocal171 as local_anonymous_703_79_171};
export {__esmLocal172 as local_tqMpackExtraAllowed_172};
export {__esmLocal173 as local_anonymous_721_52_173};
export {__esmLocal174 as local_anonymous_730_18_174};
export {__esmLocal175 as local_tqActiveExtraIds_175};
export {__esmLocal176 as local_anonymous_737_56_176};
export {__esmLocal177 as local_anonymous_738_36_177};
export {__esmLocal178 as local_anonymous_739_48_178};
export {__esmLocal179 as local_tqSelectableNative_179};
export {__esmLocal180 as local_setTianQuanMpackExtras_180};
export {__esmLocal181 as local_bossRange_181};
export {__esmLocal182 as local_outside_182};
export {__esmLocal183 as local_combatOwner_183};
export {__esmLocal184 as local_towerFinish_184};
export {__esmLocal185 as local_canFight_185};
export {__esmLocal186 as local_stats_186};
export {__esmLocal187 as local_settle_187};
export {__esmLocal188 as local_expire_188};
export {__esmLocal189 as local_supportedDistance_189};
export {__esmLocal190 as local_anonymous_807_84_190};
export {__esmLocal191 as local_anonymous_807_132_191};
export {__esmLocal192 as local_verified_192};
export {__esmLocal194 as local_basicPendingBlocks_194};
export {__esmLocal195 as local_anonymous_819_306_195};
export {__esmLocal196 as local_basicQuotaSatisfied_196};
export {__esmLocal197 as local_allowed_197};
export {__esmLocal198 as local_anonymous_823_760_198};
export {__esmLocal199 as local_anonymous_823_797_199};
export {__esmLocal200 as local_anonymous_825_19_200};
export {__esmLocal201 as local_anonymous_829_48_201};
export {__esmLocal202 as local_anonymous_830_36_202};
export {__esmLocal203 as local_tqNativeReadyRepeat_203};
export {__esmLocal204 as local_anonymous_852_59_204};
export {__esmLocal205 as local_anonymous_863_39_205};
export {__esmLocal206 as local_targetDistance_206};
export {__esmLocal207 as local_anonymous_873_55_207};
export {__esmLocal208 as local_anonymous_873_82_208};
export {__esmLocal209 as local_note_209};
export {__esmLocal210 as local_restore_210};
export {__esmLocal211 as local_hook_211};
export {__esmLocal212 as local_legacy_212};
export {__esmLocal213 as local_unbind_213};
export {__esmLocal214 as local_atPosition_214};
export {__esmLocal215 as local_castReady_215};
export {__esmLocal216 as local_guardMovement_216};
export {__esmLocal217 as local_entryGuard_217};
export {__esmLocal218 as local_anonymous_971_31_218};
export {__esmLocal219 as local_anonymous_971_39_219};
export {__esmLocal220 as local_anonymous_991_37_220};
export {__esmLocal221 as local_anonymous_991_45_221};
export {__esmLocal222 as local_animationPlaying_222};
export {__esmLocal223 as local_basicTailReady_223};
export {__esmLocal224 as local_confirmedTailSkill_224};
export {__esmLocal225 as local_nativeReady_225};
export {__esmLocal226 as local_anonymous_1027_37_226};
export {__esmLocal227 as local_tqBasicDispatchReady_227};
export {__esmLocal228 as local_burstCast_228};
export {__esmLocal229 as local_anonymous_1065_53_229};
export {__esmLocal230 as local_anonymous_1066_47_230};
export {__esmLocal231 as local_anonymous_1068_13_231};
export {__esmLocal232 as local_anonymous_1069_30_232};
export {__esmLocal233 as local_anonymous_1069_46_233};
export {__esmLocal234 as local_anonymous_1101_74_234};
export {__esmLocal236 as local_thGapCast_236};
export {__esmLocal237 as local_fastCast_237};
export {__esmLocal238 as local_dungeonFinishBasic_238};
export {__esmLocal239 as local_anonymous_1182_65_239};
export {__esmLocal240 as local_onHit_240};
export {__esmLocal241 as local_reject_241};
export {__esmLocal242 as local_anonymous_1227_54_242};
export {__esmLocal243 as local_anonymous_1237_41_243};
export {__esmLocal244 as local_anonymous_1239_40_244};
export {__esmLocal245 as local_anonymous_1258_58_245};
export {__esmLocal246 as local_unlisten_246};
export {__esmLocal247 as local_listen_247};
export {__esmLocal257 as local_selectBasic_257};
export {__esmLocal258 as local_basicFallback_258};
export {__esmLocal259 as local_anonymous_1309_26_259};
export {__esmLocal260 as local_anonymous_1311_11_260};
export {__esmLocal261 as local_anonymous_1317_14_261};
export {__esmLocal262 as local_anonymous_1319_12_262};
export {__esmLocal263 as local_anonymous_1325_46_263};
export {__esmLocal264 as local_anonymous_1325_129_264};
export {__esmLocal265 as local_anonymous_1329_50_265};
export {__esmLocal266 as local_bind_266};
export {__esmLocal267 as local_anonymous_1353_28_267};
export {__esmLocal268 as local_anonymous_1353_36_268};
export {__esmLocal269 as local_pickBasic_269};
export {__esmLocal270 as local_anonymous_1358_34_270};
export {__esmLocal271 as local_anonymous_1364_38_271};
export {__esmLocal272 as local_pickTH_272};
export {__esmLocal273 as local_anonymous_1367_43_273};
export {__esmLocal274 as local_anonymous_1367_182_274};
export {__esmLocal275 as local_anonymous_1369_23_275};
export {__esmLocal276 as local_anonymous_1382_102_276};
export {__esmLocal277 as local_filter_277};
export {__esmLocal278 as local_anonymous_1392_59_278};
export {__esmLocal279 as local_filter_279};
export {__esmLocal280 as local_anonymous_1404_64_280};
export {__esmLocal281 as local_filter_281};
export {__esmLocal282 as local_anonymous_1434_55_282};
export {__esmLocal283 as local_anonymous_1440_36_283};
export {__esmLocal284 as local_anonymous_1440_52_284};
export {__esmLocal285 as local_score_285};
export {__esmLocal286 as local_ranked_286};
export {__esmLocal287 as local_anonymous_1448_43_287};
export {__esmLocal288 as local_anonymous_1472_30_288};
export {__esmLocal289 as local_anonymous_1472_38_289};
export {__esmLocal290 as local_anonymous_1490_50_290};
export {__esmLocal291 as local_anonymous_1512_38_291};
export {__esmLocal292 as local_anonymous_1523_26_292};
export {__esmLocal293 as local_tick_293};
export {__esmLocal294 as local_skillNames_294};
export {__esmLocal295 as local_anonymous_1859_154_295};
export {__esmLocal296 as local_anonymous_1859_205_296};
export {__esmLocal297 as local_anonymous_1861_19_297};
export {__esmLocal298 as local_anonymous_1861_111_298};
export {__esmLocal299 as local_status_299};
export {__esmLocal300 as local_statusImpl_300};
export {__esmLocal301 as local_anonymous_1869_93_301};
export {__esmLocal302 as local_anonymous_1869_120_302};
export {__esmLocal303 as local_anonymous_1871_118_303};
export {__esmLocal304 as local_anonymous_1871_151_304};
export {__esmLocal305 as local_anonymous_1882_456_305};
export {__esmLocal306 as local_anonymous_1886_23_306};
export {__esmLocal307 as local_anonymous_1899_50_307};
export {__esmLocal308 as local_anonymous_1899_74_308};
export {__esmLocal309 as local_anonymous_1900_53_309};
export {__esmLocal310 as local_anonymous_1909_44_310};
export {__esmLocal311 as local_anonymous_1910_45_311};
export {__esmLocal312 as local_anonymous_1915_41_312};
export {__esmLocal313 as local_anonymous_1922_73_313};
export {__esmLocal314 as local_anonymous_1922_93_314};
export {__esmLocal315 as local_anonymous_1942_37_315};
export {__esmLocal316 as local_start_316};
export {__esmLocal317 as local_repairPolling_317};
export {__esmLocal318 as local_stop_318};
export {__esmLocal319 as local_report_319};
export {__esmLocal320 as local_anonymous_1996_212_320};
export {__esmLocal321 as local_anonymous_1996_254_321};
export {__esmLocal322 as local_anonymous_1996_310_322};
export {__esmLocal325 as local_setDistance_325};
export {__esmLocal326 as local_performance_326};
export {__esmLocal327 as local_bossInfo_327};
export {__esmLocal328 as local_read_328};
export {__esmLocal329 as local_snapshot_329};
export {__esmLocal330 as local_anonymous_2015_31_330};
export {__esmLocal331 as local_raw_331};
export {__esmLocal332 as local_anonymous_2016_58_332};
export {__esmLocal333 as local_anonymous_2017_17_333};
export {__esmLocal334 as local_anonymous_2018_26_334};
export {__esmLocal335 as local_anonymous_2023_19_335};
export {__esmLocal336 as local_anonymous_2024_18_336};
export {__esmLocal337 as local_anonymous_2024_65_337};
export {__esmLocal338 as local_anonymous_2025_20_338};
export {__esmLocal339 as local_anonymous_2025_67_339};
export {__esmLocal340 as local_anonymous_2030_39_340};
export {__esmLocal341 as local_anonymous_2030_77_341};
export {__esmLocal342 as local_anonymous_2030_147_342};
export {__esmLocal343 as local_anonymous_2031_25_343};
export {__esmLocal344 as local_anonymous_2032_22_344};
export {__esmLocal345 as local_anonymous_2032_71_345};
export {__esmLocal346 as local_anonymous_2033_201_346};
export {__esmLocal347 as local_anonymous_2033_310_347};
export {__esmLocal348 as local_anonymous_2036_379_348};
export {__esmLocal349 as local_dps_349};
export {__esmLocal350 as local_anonymous_2039_331_350};
export {__esmLocal351 as local_anonymous_2039_406_351};
export {__esmLocal352 as local_setBurst_352};
export {__esmLocal354 as local_setInterleaved_354};
export {__esmLocal355 as local_setBasicPace_355};
export {__esmLocal357 as local_setAfterTHWait_357};
export {__esmLocal360 as local_anonymous_2065_193_360};
export {__esmLocal361 as local_releaseOutsideScope_361};
export {__esmLocal363 as local_tianQuan4100Diagnosis_363};
export {__esmLocal364 as local_anonymous_2090_42_364};
export {__esmLocal365 as local_anonymous_2091_66_365};
export {__esmLocal366 as local_anonymous_2092_61_366};
export {__esmLocal367 as local_anonymous_2093_25_367};
export {__esmLocal368 as local_groupInfo_368};
export {__esmLocal369 as local_anonymous_2094_46_369};
export {__esmLocal370 as local_anonymous_2095_29_370};
export {__esmLocal371 as local_anonymous_2095_72_371};
export {__esmLocal372 as local_anonymous_2096_31_372};
export {__esmLocal373 as local_spent_373};
export {__esmLocal374 as local_setTianQuan4100Pilot_374};
export {__esmLocal375 as local_setTianQuanLuoFeng_375};
export {__esmLocal376 as local_setTianQuanCosmic_376};
export {__esmLocal377 as local_setTianQuanIdleFill_377};
export {__esmLocal378 as local_setTianQuanTHGapBasics_378};
export {__esmLocal379 as local_setTianQuanTuyetHocVisualSpeed_379};
export {__esmLocal380 as local_setTianQuanBasicVisualSpeed_380};
export {__esmLocal381 as local_setTianQuanVisualSpeed_381};
export {__esmLocal382 as local_setBasicAnimationSpeed_382};
export {__esmLocal383 as local_setTianQuanFiveBasics_383};
export {__esmLocal386 as local_setTianQuanTuyetHoc_386};
export {__esmLocal393 as local_isBasicOnly_393};
export {__esmLocal394 as local_export_394};
export {__esmLocal395 as local_history_395};
export function initialize(){
/* ===========================================================================
 * KVPV V12.9.6 — 300+ TUYET HOC RANGE VERIFICATION
 * Distinguishes cast-start range from damage callback range. STRICT only uses
 * skills with >=2 independent matching cast->hit pairs, both observed >300.
 * SCAN observes native non-basic active skills at a configurable distance.
 * No radius in static skill config has been confirmed; measured =/= guaranteed.
 * =========================================================================== */

(__captureESMFunction((__esmLocal33=(() => {

  'use strict';

  const W=window,TAG='[Skill Package V12.9.6]',actorId=String(W.__KVPV_OWN_ACTOR_ID||'');

  __getKVPV1()?.release?.();

  try{__getKVPV10()?.stop?.('reload');}catch(_){__getKVPV20()?.diagnostics?.record(_);}

  const Skill=W._d?._Yct?._Eet,Combat=W._d?._Yct?._Het,Move=W._d?._Yct?._zet;

  if(!actorId||!Skill||!Combat||!Move){
    // Init race (own actor id / component keys not published yet) used to
    // return with no API installed and no retry: the always-on cast owner
    // stayed dead until a reload. Retry initialize on a bounded 1s timer;
    // a single pending retry is kept on window so loader calls cannot stack.
    console?.warn?.(TAG,'Chưa vào game-frame');
    if(W.__KVPV_08_INIT_RETRY==null&&typeof W.setTimeout==='function'){
      W.__KVPV_08_INIT_RETRY=W.setTimeout(()=>{W.__KVPV_08_INIT_RETRY=null;initialize();},1000);
    }
    return;
  }

  

  // Shared Phu Van-style Skill Package config is the default on every in-game map:
  // basic-only off, mpack extras on, Tuyet Hoc allowed, client animation 99,
  // 1ms scan and interleaved basics/TH. The tower modules call the same setters
  // again (idempotent); tqFive.active() still gates the five-basics profile to
  // the three tower scopes, so other maps keep their native range/owner gates.
  const CFG={min:305,max:310,goal:302,tolerance:5,scanMs:1,basicOnly:false,basicAnimationSpeed:99,tqBasicVisualSpeed:1,tqTuyetHocVisualSpeed:99,clientPaceMs:null,afterTHWaitMs:0,moveWaitMs:150,castTtlMs:3500,minCastConfirmations:2,paceMs:1,tqThPaceMs:1,basicAskMs:10,basicRetryMs:0,targetGraceMs:1500,basicBiasEvery:1,basicFairEvery:12,askDedupeMs:0,basicNativeOrder:true,thAnimGuardMs:400,thAnimMaxMs:2500,tailCutWindowMs:250,positionCastBypassMs:2500,commitWindowMs:120,stallMs:1500,stallRetryMs:1000,towerBasicFirst:false};
  // Abigail order 2026-12-16: all three far-ring scopes stand at exactly
  // 305. goal=min=max=305; this triple is only the standalone fallback for
  // the single source in 00-far-scope. Cast acceptance is separate below.
  const FAR_RING_GOAL=305,FAR_RING_MIN=305,FAR_RING_MAX=305;
  const FAR_SETTLE_EPSILON=0.5;
  const FAR_MELEE_GOAL=240,FAR_MELEE_MIN=220,FAR_MELEE_MAX=260;
  // The waypoint epsilon absorbs Math.hypot float noise. FAR_SETTLE_EPSILON
  // is the arrival deadband around the exact 305 waypoint.
  const TQ_GOAL_EPSILON=0.001;
  function tqAtGoal(d,goal=305){
    return Number.isFinite(d)&&Number.isFinite(goal)&&Math.abs(d-goal)<=TQ_GOAL_EPSILON;
  }
  // Standing and casting are separate: the waypoint/settle point is 305,
  // while cast acceptance allows the actor to keep firing during the short
  // correction back to 305. Cast band is 304.5..312 (goal+7): parked at
  // 310.5..312 the old 310 cap made castReady false and the recovering cast
  // died on native isValidRange (false at 305+), a hard freeze with a live
  // boss. Client accepts casts to ~320; keeper still pulls back to exactly
  // 305. The band must never be used as the movement settle condition.
  const TQ_CAST_BAND=7;
  function inRingCastBand(d,goal){return tqCastBand(d,goal);} // unified cast band 304.5..312
  function tqCastBand(d,goal=305){
    return Number.isFinite(d)&&Number.isFinite(goal)&&d>=goal-FAR_SETTLE_EPSILON&&d<=goal+TQ_CAST_BAND;
  }
  function atFarGoal(d,goal){return Number.isFinite(d)&&Number.isFinite(goal)&&Math.abs(d-goal)<=FAR_SETTLE_EPSILON;}
  function resetRingRecovery(){
    ST.ringRecoveryAt=null;ST.ringRecoveryDistance=null;ST.ringRecoveryRetries=0;ST.ringRecoveryFrom=null;
  }
  // Temporary melee/dodge trial. Every far-ring gate reads the shared toggle
  // (or the raw flag in standalone mode) so no controller is left behind.
  function farStandoffOff(){return (W.KVPV_FAR_STANDOFF?.off??(W.__KVPV_FAR_STANDOFF_OFF===true))===true;}
  function farRingMin(){return Number(W.KVPV_FAR_STANDOFF?.min??(farStandoffOff()?FAR_MELEE_MIN:FAR_RING_MIN));}
  function farRingMax(){return Number(W.KVPV_FAR_STANDOFF?.max??(farStandoffOff()?FAR_MELEE_MAX:FAR_RING_MAX));}
  const FAR_RING_SCOPES=Object.freeze(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
  function isFarRingKind(kind){const k=String(kind??'');
    return k==='THIEN'+'_QUAN'||k==='LINH'+'_LUNG'||k==='PHU'+'_VAN';}
  // FAR_SCOPE.status() was re-probed ~30x per tick through helpers;
  // 25ms memo keeps scope flips responsive while collapsing the probes.
  let scopeCacheAt=0,scopeCache=null;
  function scopeStatus(){const now=Date.now();
    if(scopeCache&&now-scopeCacheAt<25)return scopeCache;
    scopeCache=__getKVPV4()?.status?.()??null;scopeCacheAt=now;return scopeCache;}
  const askGap=(kind)=>{const n=Number(W.KVPV_ASK_GAP_MS??25);
    // Far-ring ask gap is authoritative so it can also be raised above the
    // shared value; the shared value still applies on every other map and in
    // KVPV_SKILL_PACING.status(), so existing profiles/dashboards keep meaning.
    const far=Number(W.KVPV_FAR_ASK_GAP_MS??10);
    if(isFarRingKind(kind??scopeStatus()?.kind)&&
       Number.isFinite(far)&&far>=1&&far<=5000)return far;
    return Number.isFinite(n)&&n>=1&&n<=5000?n:50;};
  // Scanning faster than the shared ask gate only burns wakeups: the sweep
  // cannot ask again before askGap() anyway. Keep the configured scanMs as a
  // floor for compatibility but never schedule below the current ask gap, so
  // the visual governor's throttling also reduces timer pressure.
  // tick() reschedules when this value changes on far-ring entry/exit.
  // During a centre tap the in->out leg change must land immediately, not
  // one ask-gap later: poll at 1 ms only while the bounded tap is active.
  const effectiveScanMs=(kind)=>{
    const floor=Number(W.__KVPV_PERF_GOVERNOR?.scanFloorMs)||0;
    // Centre tap: 1ms bypassed the governor entirely (1000 full combat
    // ticks/s). 4ms is still immediate for the leg change; under governor
    // pressure it stretches, capped at 25ms so the tap stays responsive.
    if(ST?.centerTap?.active===true)return Math.max(4,Math.min(floor||4,25));
    // No live target outside far-ring: 100ms is plenty to notice a spawn;
    // the 10ms ask loop only burned main-thread while idle/farming gaps.
    const idle=!ST?.target&&!isFarRingKind(String(kind??''));
    return Math.max(Number(CFG.scanMs)||1,askGap(kind),floor,idle?100:0);
  };
  // Hard native-cast rate cap. The server drops the session when the client is
  // held in a cooldown state: the game itself throws
  // "冷却状态中已持续10秒 : mapid=1009, isCooldown=true" and the socket then dies.
  // An 80 ms tick that dispatches a whole batch, on top of a 1 ms ask loop,
  // reached 30..51 real casts/s here (measured). That is far past anything the
  // native cooldown can produce, and entering a team dungeon (Tinh Than) is when
  // the client is least able to absorb it. The native cooldown stays the primary
  // gate; this bucket only stops the package from outrunning it.
  // Order history: 2026-12-09 raised to 100/s; 2026-12-10 raised again to 1e29
  // ("bat chap") after being shown the threshold above, which removed the
  // self-throttle and made the disconnect an accepted risk. Later the same day
  // the user reported the disconnects and ordered them fixed, so the cap is back
  // to the documented safe value of 14/s.
  // Runtime override: window.KVPV_MAX_CASTS_PER_SEC (1..1e29). The ceiling stays
  // 1e29 on purpose - lowering the default must not also take away the escape
  // hatch for a player who wants the old speed back without a rebuild.
  const CAST_RATE_LIMIT=25,CAST_RATE_CEIL=1e29,CAST_RATE_TOWER=CAST_RATE_LIMIT,CAST_RATE_OTHER=CAST_RATE_LIMIT;
  // castBudgetOk() runs on every ask of a 1 ms scan, and with the cap binding it
  // is refused on almost every tick (measured: 4656 skips against 544 casts, ~44
  // asks/s). Each of those asks used to build a fresh FAR_SCOPE.status() object
  // just to read the scope kind, which cannot change inside a quarter second.
  // Memoise the kind lookup; the explicit override is still read on every call.
  let capAt=0,capValue=CAST_RATE_OTHER;
  const castRateCap=()=>{
    const n=Number(W.KVPV_MAX_CASTS_PER_SEC);
    if(Number.isFinite(n)&&n>=1&&n<=CAST_RATE_CEIL)return n;
    const now=Date.now();
    if(now-capAt<250)return capValue;
    capAt=now;
    capValue=isFarRingKind(scopeStatus()?.kind)?CAST_RATE_TOWER:CAST_RATE_OTHER;
    return capValue;
  };
  const castBudget={tokens:0,at:0,secAt:0,secCount:0,skips:0};
  function castBudgetOk(consume=true){
    const now=Date.now(),cap=castRateCap();
    if(!castBudget.at){castBudget.at=now;castBudget.tokens=cap;castBudget.secAt=now;castBudget.secCount=0;}
    const dt=Math.max(0,now-castBudget.at);
    castBudget.at=now;
    castBudget.tokens=Math.min(cap,castBudget.tokens+dt*cap/1000);
    // Sliding one-second guard: a token refill must never allow more than `cap`
    // dispatches in a wall-clock second, because that is the number the server
    // actually sees. The bucket alone would let a long idle refill burst.
    if(now-castBudget.secAt>=1000){castBudget.secAt=now;castBudget.secCount=0;}
    if(castBudget.secCount>=cap||castBudget.tokens<1){if(consume)castBudget.skips++;return false;}
    if(!consume)return true; // peek: budget is spent only on an actual ask
    castBudget.tokens-=1;castBudget.secCount++;
    return true;
  }
  function restartScanTimer(kind){const ms=effectiveScanMs(kind);if(ST.timer!==null){(__getKVPV20()?.timers?.clearInterval??W.clearInterval)(ST.timer);}ST.scheduledScanMs=ms;const schedule=__getKVPV20()?.timers?.setInterval??W.setInterval;ST.timer=typeof schedule==='function'?schedule(tick,ms):null;return ms;}
  const STAGE_KIND='THIEN'+'_QUAN',TOWER_KIND='LINH'+'_LUNG',RUNE_KIND='PHU'+'_VAN';
  // Linh Lung / Phu Van used to pin the basic roster to 8005 (highest measured
  // multiplier) while keeping Tuyet Hoc. That starved the rest of the native
  // basic kit. They now use the same player basic order as every other scope;
  // #73 rotates the ready rows instead of retrying 8005 forever. 8006 stays
  // gated by towerJump/gapRetreat below.
  const TOWER_BASIC_IDS=Object.freeze(copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER));
  const TOWER_BASIC_SET=new Set(TOWER_BASIC_IDS);
  const TOWER_BASIC_SCOPES=Object.freeze(['LINH'+'_LUNG','PHU'+'_VAN']);
  const farKindOf=(sc)=>String(sc?.effectiveKind??sc?.kind??'');
  const currentFarKind=()=>farKindOf(scopeStatus());
  function isTowerKind(kind){const k=String(kind??'');
    return k==='LINH'+'_LUNG'||k==='PHU'+'_VAN';}
  const towerBasicScope=__captureESMFunction((()=>isTowerKind(currentFarKind())),"towerBasicScope");
  // All three far-ring scopes now use the fixed-waypoint/cast-band split that
  // Thiên Quan introduced, so standing still also applies to Linh Lung / Phù Văn.
  const tqStandStill=__captureESMFunction(((__k)=>isFarRingKind(__k??currentFarKind())&&W.KVPV_MOVE_ATTACK?.standStill?.()===true),"tqStandStill");
  const tqDistanceOnly=__captureESMFunction((__esmLocal35=(()=>__getKVPV16()?.enabled===true&&scopeStatus()?.kind===STAGE_KIND)),"tqDistanceOnly");
  const tqConfiguredGoal=__captureESMFunction((__esmLocal36=(()=>{const p=__getKVPV16(),d=Number(p?.distance);return p?.enabled===false&&scopeStatus()?.kind===STAGE_KIND&&Number.isFinite(d)&&d>280&&d<=600?d:null;})),"tqConfiguredGoal");
  const stageOcc=__captureESMFunction((__esmLocal37=((kind=String(scopeStatus()?.kind??''))=>{if(kind===TOWER_KIND||kind===RUNE_KIND||kind==='TRU_TIEN'){const t=role().c?.target;return __callKVPV1(t)?Number(prop(t,'occ')):null;}try{const lv=Number(W._Ba?._Co?._Mo?.ins?.curLv),c=W._ft?._h$?.ins?.getCfgByLv?.(lv);const n=c?Number(W._ft._h$.ins.occ(c,lv)):NaN;return Number.isSafeInteger(n)&&n>0?n:null;}catch(_){return null;}})),"stageOcc");
  let statusReentrant=false;

  const scopedCombat=__captureESMFunction((__esmLocal34=(()=>__getKVPV3()?.scopeProfile?.(scopeStatus()?.kind)??null)),"scopedCombat");
  // Honor the explicitly configured Tian Quan goal even when an older desktop
  // combat profile still supplies distance 302; leave its mode/pace settings alone.
  // These three Bosses must always be fought from the far ring. The floor is
  // applied to the cast distance itself (not just to the walk target) so
  // atPosition()/castReady() keep agreeing with where the orbit stands.
  const farRingBoss=__captureESMFunction((()=>isFarRingKind(currentFarKind())),"farRingBoss");
  // Goal from the shared helper, with the current kind passed explicitly:
  // exactly 305 on Thien Quan, Linh Lung and Phu Van. No second per-map
  // offset and no clamp may move it (the old CFG.min+4 clamp forced 309).
  function farGoalForCurrent(){
    const kind=currentFarKind();
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??(farStandoffOff()?FAR_MELEE_GOAL:FAR_RING_GOAL));
  }
  const farRingGoal=__captureESMFunction((()=>farStandoffOff()?FAR_MELEE_GOAL:farGoalForCurrent()),"farRingGoal");

  // Trial range (06-range) defaults to 281/disabled and was only enabled by
  // 09-modes handoff; entering a far ring through any other path left native
  // isValidRange false at the 305 ring. Ensure 310 enabled on far-ring entry
  // (throttled, only writes when the owner reports it off/short).
  let trialRangeAt=0;
  function ensureTrialRange(){
    const now=Date.now();
    if(now-trialRangeAt<5000)return;
    trialRangeAt=now;
    try{
      const trial=__getKVPV7();
      if(!trial?.enable||!trial?.setTrialRange)return;
      const st=trial.status?.(false);
      if(st?.enabled===true&&Number(st?.trialRange)>=310)return;
      trial.setTrialRange(310);trial.enable(true);
    }catch(_){}
  }
  for(const key of ['goal','min','max','basicOnly']){let base=CFG[key];Object.defineProperty(CFG,key,{enumerable:true,configurable:true,get(){
__esmLocal37=__captureESMMethod(this,"get","init");
if(farRingBoss()&&key!=='basicOnly'){if(farStandoffOff()){if(key==='goal')return FAR_MELEE_GOAL;if(key==='min')return FAR_MELEE_MIN;if(key==='max')return FAR_MELEE_MAX;}if(key==='goal')return farGoalForCurrent();if(key==='min')return farRingMin();if(key==='max')return farRingMax();}const fixed=tqConfiguredGoal();if(fixed!==null&&key!=='basicOnly'){if(key==='goal')return fixed;if(key==='max')return fixed+10;return fixed===300?295:fixed>300?300:280;}if(tqDistanceOnly()){if(key==='goal')return farGoalForCurrent();if(key==='min')return farRingMin();if(key==='max')return farRingMax();}const p=scopedCombat();if(!p)return base;if(key==='basicOnly')return p.mode==='basic8001';if(key==='goal')return p.distance;if(key==='max')return p.distance+10;return p.distance===300?295:p.distance>300?300:280;},set(value){
__esmLocal38=__captureESMMethod(this,"set","init");
base=value;}});}

  const metrics=__getKVPV2()?.create?.()??null;

  const pacer=__getKVPV9()?.create?.()??null;

  // transforming() probed ~21x across tick/ask; same-ms memo, and one
  // module lookup instead of two per call.
  var transformingMemoAt=-1,transformingMemo=false;
  const transforming=__captureESMFunction((__esmLocal39=(()=>{
    const nowMs=Date.now();
    if(nowMs===transformingMemoAt)return transformingMemo;
    const t=__getKVPV19();
    transformingMemo=!!(t?.transformed?.()&&t?.isEnabled?.()===true);
    transformingMemoAt=nowMs;
    return transformingMemo;
  })),"transforming");
  const isTransformSkill=__captureESMFunction((__esmLocal40=(id=>transforming()&&__getKVPV19()?.has?.(Number(id))===true)),"isTransformSkill");

  const currentPace=__captureESMFunction((__esmLocal41=(()=>tqFive?.active()?CFG.tqThPaceMs:(mixed.enabled&&skillPriority==='interleaved'&&
    (scopedCombat()?.intervalMs??CFG.clientPaceMs??(transforming()?10:(mixed.enabled&&mixed.wantBasic&&mixed.basicPaceMs!==null?mixed.basicPaceMs:(pacer?.pace()??CFG.paceMs))))))),"currentPace");

  function setClientPace(value=1){if(value===null){CFG.clientPaceMs=null;return {clientPaceMs:null};}const n=Number(value);if(!Number.isFinite(n)||n<0||n>1000)throw Error('Client pace must be 0..1000 ms');CFG.clientPaceMs=n;return {clientPaceMs:n};}
__esmLocal42=setClientPace;

  function setScanInterval(value=10){const n=Number(value);if(!Number.isInteger(n)||n<1||n>100)throw Error('Scan interval must be 1..100 ms');CFG.scanMs=n;const after=effectiveScanMs();if(ST.timer!==null&&ST.scheduledScanMs!==after)restartScanTimer();return {scanMs:CFG.scanMs,scheduledMs:ST.scheduledScanMs||effectiveScanMs(),running:ST.running,nativeCooldownPreserved:true};}
__esmLocal43=setScanInterval;


  // KVPV_MODE.stop() -> Skill Package.stop() -> KVPV_MODE.stop() is a legitimate
  // hook-release chain; latch it so it cannot recurse.
  let thStopping=false;
  const ST={running:false,mode:'OFF',s:null,c:null,target:null,targetOcc:null,targetLostAt:0,targetGraceHits:0,graceStreak:0,graceReacquireAt:0,graceReacquires:0,owner:{},lastMove:0,

    timer:null,lastTickAt:null,timerRepairs:0,casts:[],proofs:new Map(),evidence:new Map(),stats:new Map(),seen:new Set(),blocked:0,skillWaits:0,

    moves:0,castAttempts:0,confirmedPairs:0,positioningSince:0,positionCastBypass:0,positionStaleClears:0,lastDispatchAt:0,stallRecoveries:0,stallLast:null,stallNextAt:0,strictStallSince:0,strictFallbacks:0,ownerRestarts:0,ownerFailStreak:0,ownerLast:null,ownerNextAt:0,basicImpactSerial:null,basicImpactAt:null,basicTailReleases:0,lastDistance:null,lastHitDistance:null,

    arrivalSample:null,arrivalSnap:false,positionSample:null,positionRetries:0,positionOffset:0,positionCommands:0,positionPause:null,positionRecovery:0,movement:[],positioning:true,ownMove:false,moveGoal:null,lastInvocation:-Infinity,lastTHAt:-Infinity,fastCasts:0,blockedSteering:0,tqWeaveTuyet:false,tqTuyetCursor:0,askTries:0,askFallbacks:0,askMisses:0,askFirstHit:0,thCooldownSkips:0,thCooldownBasicFills:0,thBasicFirstSkips:0,thCastAt:{},extraHits:0,jumpInBasicSkips:0,farRingJumpSkips:0,burstThSkips:0,foreignHits:0,foreignDamage:0,foreignById:{},foreignByIdCount:0,zeroById:{},zeroByIdCount:0,zeroOwner:null,unconfirmedById:{},thHitAt:[],thSeen:0,thLanded:0,

    finishTarget:null,finishCursor:0,finishLastMove:-Infinity,finishMoveAttempts:0,lastBackgroundTick:-Infinity,skillCursor:0,lastOwnerPhase:null,resumes:0,lastReason:'off',lastError:'',tqSelectedBasic:null,scaledTowerSkillAnimations:0,scaledTowerBasicAnimations:0,
    ringRecoveryAt:null,ringRecoveryDistance:null,ringRecoveryRetries:0,ringRecoveryFrom:null,
    lastBossKey:null,lastBossPos:null,centerTap:{active:false,phase:'idle',key:null,pos:null,goal:null,at:0,doneKey:null,taps:0,probe:false,probeKey:'',probeAttempts:0,probeAt:0,runAt:0,runX:null,runY:null,moveAt:0},
    castBlock:null,blockedBy:{},history:[],lastBasicId:0,lastBasicCastAt:0,lastThId:0,lastThCastAt:0,lastCloakId:0,lastCloakAt:0};
  const thCalibration={autoLocked:false,skillId:null,completedAt:null,reason:'not_started',minHitsPerSkill:2,maxUnconfirmedPerSkill:3};
  // A Tuyet Hoc cast is cooldown-legal long before the server answers it: on a
  // gated target only ~1 in 24 produces any event at all (measured 3 hits /
  // 70 casts, and the 4.2s and 26.7s gaps between hits rule out a shared 30s
  // gate). Giving up after a fixed 3 unconfirmed therefore abandons the strong
  // skills unmeasured - 1008 (coefficient 3.0) was dropped at 3 attempts while
  // 1004 (2.05) locked the calibration on 2 lucky hits. Scale the give-up budget
  // by the landing rate actually observed, so a healthy target still settles in
  // 3 and a gated one keeps trying instead of starving the roster.
  // The landing rate is a property of the account and target, not of one stage.
  // Resetting these in start() kept the rate at "no sample" forever because the
  // bot re-enters a stage every few minutes (measured: entries 6 in four
  // minutes), so the budget never left its floor. They now live for the module
  // session and only reset when the module reloads.
  function thAttemptBudget(){const landed=ST.thLanded,seen=ST.thSeen;
    return landed>0?Math.min(40,Math.max(thCalibration.maxUnconfirmedPerSkill,Math.ceil((seen+landed)/landed))):thCalibration.maxUnconfirmedPerSkill;}
  // UCB-style ranking for Tuyet Hoc slots. damage/attempts is a very noisy
  // estimator at a ~1/24 landing rate, so blend each row with a prior built
  // from the catalog multiplier and the roster's measured damage per hit, then
  // add a sqrt(log N / n) exploration bonus. A row that burned thAttemptBudget()
  // without any hit goes to the tail: exploration stays bounded and no extra
  // cast is sent. Native readiness/cooldown/variety/target remain the authority.
  const TH_UCB={explore:0.7,pseudoAttempts:6};
  // Client TH cooldowns + animation locks: ranking by damage/attempt alone
  // put 1008 (2s lock, worst dmg/lock-second) first and delayed 1001's 7s
  // cycle. Score is damage per lock-second; short-CD TH also finisher-exempt
  // in hpGate below.
  const TH_CD_MS=Object.freeze({1001:7000,1002:10000,1003:13000,1004:15000,1005:17000,1006:24000,1007:30000,1008:20000,1009:20000,1010:20000});
  const TH_LOCK_MS=Object.freeze({1001:1000,1002:1000,1003:1000,1004:1100,1005:1200,1006:1200,1007:1267,1008:2000,1009:2000,1010:2000});
  // A skill that has been asked TH_COLD.attempts times on this target without a
  // single confirmed hit is dead weight for this fight, whatever the give-up
  // budget says. Measured on Phu Van: 1001 (4 attempts), 1004 (2), 1007 (1) and
  // 1008 (1) never landed, i.e. 7 of 17 Tuyet Hoc asks produced nothing. They
  // go to the tail instead of being removed: a tail row is still cast when every
  // ranked skill is cooling, so a late landing is still possible and the roster
  // can never starve.
  const TH_COLD={attempts:3};
  function thUcbRank(ids){
    const rows=[];
    let landedCount=0,unitSum=0,hits=0,attempts=0,total=0;
    for(const raw of (Array.isArray(ids)?ids:[])){
      const id=Number(raw);
      if(!isTuyetHocSkill(id))continue;
      const m=calibRow(id);
      rows.push({id,m});
      total+=Number(m?.attempts)||0;
      if(m&&Number(m.hits)>0&&Number(m.attempts)>0){
        landedCount++;unitSum+=Number(m.damage)/Number(m.hits);
        hits+=Number(m.hits);attempts+=Number(m.attempts);
      }
    }
    const unit=landedCount?unitSum/landedCount:0;
    const landing=attempts>0?Math.min(1,hits/attempts):0;
    const budget=thAttemptBudget();
    const n0=TH_UCB.pseudoAttempts;
    const out=[];
    for(const r of rows){
      const m=r.m,n=Number(m?.attempts)||0;
      const prior=unit*(Number(catalogDamage(r.id))||1)*Math.max(landing,0.02);
      const mean=unit>0?(Number(m?.damage||0)+n0*prior)/(n+n0):prior;
      const ucb=mean+TH_UCB.explore*Math.max(mean,prior)*Math.sqrt(Math.log(total+2)/(n+n0+1));
      const exhausted=!!m&&(Number(m.hits)===0&&Number(m.unconfirmed)>=budget);
      const dead=!!m&&Number(m.hits)===0&&n>=TH_COLD.attempts;
      out.push({id:r.id,ucb,mean,prior,attempts:n,exhausted,dead,score:exhausted||dead?-1:ucb*1000/(TH_LOCK_MS[r.id]||1000)});}
    out.sort((a,b)=>b.score-a.score||a.id-b.id);
    return out;
  }
  // Lane 14 TH shadow (round 8): same delta-observe + divergence pattern
  // as basic, throttled 5s. TH_UCB still owns the pick.
  function thLearningShadow(ranked){
    try{
      if(!W.KVPV_LEARNING||!ranked?.length)return;
      const nowMs=Date.now();
      if(nowMs-(learningShadow.thAt||0)<5000)return;
      learningShadow.thAt=nowMs;
      const seen=learningShadow.thSeen??(learningShadow.thSeen=new Map());
      for(const r of ranked){
        const m=calibRow(r.id),att=Number(m?.attempts)||0,dmg=Number(m?.damage)||0;
        const prev=seen.get(r.id)||{att:0,dmg:0};
        seen.set(r.id,{att,dmg});
        if(att-prev.att>0&&dmg-prev.dmg>=0){
          const reward=(dmg-prev.dmg)/(att-prev.att);
          W.KVPV_LEARNING.observe({domain:'skill',context:'th',arm:String(r.id),reward,confirmed:true});
          const mapId=W.KVPV_LEARNING.perception?.()?.mapId;
          if(Number.isFinite(Number(mapId)))W.KVPV_LEARNING.observe({domain:'skill',context:'th:map'+mapId,arm:String(r.id),reward,confirmed:true});}
      }
      let head=null;for(const r of ranked)if(r.score>0){head=r;break;}
      if(head)W.KVPV_LEARNING.shadowCompare('skill','th',String(head.id),ranked.map(r=>String(r.id)));
    }catch(_){}
  }

  const mixed={enabled:true,primary:false,primaryStreak:0,hitQuota:null,confirmedSinceTH:0,thCycles:0,rotation:[],rotationCursor:0,wantBasic:false,suspended:false,unconfirmed:0,basicPaceMs:null,ready:new Map(),attempts:0,hits:0,damage:0,examples:[]};
  // Hit-rotate: one Tuyet Hoc, then the whole basic block, then the next Tuyet
  // Hoc, then the block again. The cycle advances on the cast that is actually
  // issued, not on the hit, so the basic block is released as fast as the client
  // cooldown allows. A phase with nothing ready falls through to the other kind
  // without consuming the cycle, so the order can never idle the actor.
  // 2026-12-09 (max-damage order): default OFF. While it was on, the selector
  // hook pinned the basic block to rotation order "instead of being re-sorted by
  // damage" and ranked() skipped the damage-per-attempt comparator entirely, so
  // damageFirst:true and basicBiasEvery:1 were both neutralised and the actor
  // cast the 2nd/3rd best basic while the top one was ready. setHitRotate(true)
  // still restores the old coverage behaviour.
  const hitRotate={enabled:false,phase:'th',basicAt:0,lastTh:null,lastAdvance:null,hits:0,switches:0,thCasts:0,basicCasts:0,fallbacks:0};
  function noteHitRotate(id){if(hitRotate.enabled)hitRotate.hits++;}
  function advanceRotation(id){
    if(!hitRotate.enabled)return;
    // The client can re-enter the selector a few times before it commits to a
    // cast. Only the first decision for a given skill inside a short window is
    // counted, otherwise the block would skip steps. A legitimate repeat of the
    // same basic cannot happen sooner than a full block, so this never starves.
    const at0=Date.now(),prev=hitRotate.lastAdvance;
    if(prev&&prev.id===Number(id)&&at0-prev.at<100)return;
    hitRotate.lastAdvance={id:Number(id),at:at0};
    const basic=isBasic(id),len=Math.max(1,basicRotation().length);
    if(hitRotate.phase==='th'){
      if(basic)return;
      hitRotate.phase='basic';hitRotate.basicAt=0;hitRotate.thCasts++;hitRotate.switches++;
      // Park the cursor right after the Tuyet Hoc that was just cast so the next
      // cycle opens on a different one. A plain cursor++ is not enough: with the
      // basics sitting between the Tuyet Hoc rows in the roster it would keep
      // resolving to the same skill every cycle.
      hitRotate.lastTh=id;
      const roster=skillNames();let at=-1;
      for(let i=0;i<roster.length;i++)if(roster[i]&&Number(roster[i].id)===Number(id)){at=i;break;}
      if(at>=0)ST.skillCursor=at+1;
      return;
    }
    if(!basic)return;
    hitRotate.basicCasts++;hitRotate.switches++;
    hitRotate.basicAt=(hitRotate.basicAt+1)%len;
    if(hitRotate.basicAt===0)hitRotate.phase='th';
  }
  // Native skill cooldown is authoritative (user order 2026-12-07). The basic
  // trial used to rewrite row[1] to a local 10ms timer, so basics were offered
  // as ready while the client was still cooling: that spammed casts past the
  // real cooldown and left most of them unconfirmed. Off means the selector
  // only ever sees the client's own due timestamp.
  const cooldownForce={enabled:false};
  // Basic cast cadence and failure backoff (user order 2026-12-07).
  // The sweep used to gate every ask on askGap() (30 ms on the far ring, 10 ms
  // elsewhere), so a basic could never be offered faster than that even when the
  // client was already ready. basicAskGap() only removes OUR delay: the native
  // cooldown, the animation gate and the server ACK still decide whether a cast
  // actually lands, so this is not an ask flood.
  // The refused-basic backoff is OFF by default (second user order, same day):
  // holding a rejected basic for a second cost real damage, and the native
  // cooldown already keeps a cooling skill out of the pool. basicRetryMs stays
  // configurable through setBasicRetry({holdMs}) for anyone who wants it back;
  // rejection counters are still collected either way.
  const basicRetry={hold:new Map(),fails:0,skips:0,last:null};
  function basicAskGap(){const n=Number(CFG.basicAskMs);return Number.isFinite(n)&&n>=1&&n<=5000?n:1;}
  // Re-ask dedupe (user order 2026-12-07: same skills as normal, but faster and
  // more casts). The sweep used to answer with the same pending id for 40 ms, so
  // it could never ask more than 25 times a second no matter how fast the client
  // was ready. The window is now a knob; 0 means every tick asks fresh and the
  // native cooldown/animation gate is the only limit left.
  function askDedupe(){const n=Number(CFG.askDedupeMs);return Number.isFinite(n)&&n>=0&&n<=500?n:10;}
  function holdBasic(id,reason){
    const n=Number(id);if(!(n>0))return;
    const now=Date.now(),holdMs=Math.max(0,Number(CFG.basicRetryMs)||0);
    if(holdMs>0)basicRetry.hold.set(n,now+holdMs);
    basicRetry.fails++;basicRetry.last={id:n,reason,at:now,holdMs};
  }
  function basicHeld(id){
    const n=Number(id),until=basicRetry.hold.get(n);
    if(until===undefined)return false;
    if(Date.now()>=until){basicRetry.hold.delete(n);return false;}
    return true;
  }
  let mixedTargetKey=null;
  let skillPriority='interleaved';
  // The 3.5s hit-correlation TTL is not a server cooldown. In verified
  // Tian Quan SCAN only, permit one bounded native-ready TH retry while a
  // previous cast still awaits damage. Ambiguous overlaps never create STRICT
  // range proofs. No cooldown rewrite, native selector hook override or RPC.
  const tqIdleFill={enabled:true,minRepeatMs:180,maxPendingPerTH:2,
    repeatCalls:0,deniedPending:0,ambiguousHits:0};
  // Cosmic learning uses only confirmed direct hits against the current Boss.
  const cosmic={enabled:true,thCasts:0,basicCasts:0,lastNativeAt:null,lastNativeSkill:null,
    thMeasured:new Map(),thRanked:0,basicRanked:0,exploration:0};
  // Luo Feng Apex: bounded recent-hit memory; never modifies native skill state.
  // enabled:true (2026-12-08, max-damage request). The estimators below gate on
  // luoFeng.enabled rather than luoFengActive(), because luoFengActive() also
  // requires cosmicActive() -> tqFive.active(), i.e. the tower scope. That meant
  // robust/recency statistics were dead on every normal map and the basic
  // rotation ranked on a lifetime mean that a single critical hit could hijack.
  const luoFeng={enabled:true,sampleWindow:12,idleThresholdMs:650,
    robustMinHits:5,trimPerTail:1,lastExploreTH:-1,lastExploreBasic:-1};
  const luoFengActive=__captureESMFunction((__esmLocal44=(()=>luoFeng.enabled&&cosmicActive())),"luoFengActive");
  function keepRecentHit(row,damage,crit){
    if(!Array.isArray(row.recent))row.recent=[];
    const v=Number(damage);if(!Number.isFinite(v)||v<=0)return;
    row.recent.push(v);
    if(row.recent.length>luoFeng.sampleWindow)row.recent.splice(0,row.recent.length-luoFeng.sampleWindow);
    // Crit is bit 2 of the native damage flags - the same bit 04-engine reads as
    // critical:!!(f&2). It was arriving on every hit and was never counted, so
    // the rotation could not tell a crit build from a flat one. The window is
    // the denominator on purpose: a crit rate from an hour ago must not decide
    // the current rotation.
    if(!Array.isArray(row.recentCrit))row.recentCrit=[];
    row.recentCrit.push(crit===true?1:0);
    if(row.recentCrit.length>luoFeng.sampleWindow)row.recentCrit.splice(0,row.recentCrit.length-luoFeng.sampleWindow);
    if(row.recentCrit.length){let c=0;for(const f of row.recentCrit)if(f)c++;row.critRate=Math.round(c*1000/row.recentCrit.length)/1000;}
  }
  // Damage per active millisecond. Long gaps are idle (waiting for cooldown or a
  // target), not slower casting, so they are excluded: the metric answers "how
  // fast does this skill land damage while it is landing". Mean-per-hit ignores
  // frequency, so a slow heavy skill always won even when a fast one out-damages
  // it over the same window. Evidence is collected for every basic cast on every
  // map (not only while the tower five-basics profile is active), so the shared
  // basic rotation learns from normal combat too; resetThGap() still scopes it
  // to one target encounter.
  const RATE_MAX_GAP_MS=2500;
  function keepRateHit(row,at){
    const now=Number(at);const stamp=Number.isFinite(now)&&now>0?now:Date.now();
    const prev=Number(row.lastHitAt);
    row.lastHitAt=stamp;
    if(!Number.isFinite(prev)||prev<=0)return;
    const gap=stamp-prev;
    if(!(gap>0)||gap>RATE_MAX_GAP_MS)return;
    // Same sliding window as `recent`: the ratio decays toward current behaviour
    // instead of being decided by a burst that happened an hour ago.
    if(!Array.isArray(row.recentGap))row.recentGap=[];
    row.recentGap.push(gap);
    if(row.recentGap.length>luoFeng.sampleWindow)
      row.recentGap.splice(0,row.recentGap.length-luoFeng.sampleWindow);
  }
__esmLocal45=keepRecentHit;

  // Basic-skill bandit, mirrors TH_UCB: shrink the observed mean toward a catalog
  // prior, then add an exploration bonus that decays as samples accumulate. The
  // basic path used a lifetime mean plus a fixed 1-in-6 forced exploration slot,
  // so it wasted roughly 9% of casts on the runner-up forever and could not
  // recover from a single fluke crit taking the head.
  const BASIC_UCB={explore:0.35,pseudoHits:4};
  // Lane 14 shadow: cumulative evidence deltas feed KVPV_LEARNING at most
  // every 5s; BASIC_UCB still owns the order until divergence is measured.
  const learningShadow={at:0,seen:new Map()};

  // Gated on luoFeng.enabled, not luoFengActive(): the recent-sample mean must
  // work on every map, not only inside the tower scope (see luoFeng comment).
  function apexDamage(sample){
    if(luoFeng.enabled&&Array.isArray(sample?.recent)&&sample.recent.length>=2){
      let sum=0;for(const v of sample.recent)sum+=v;
      return sum/sample.recent.length;}
    return sample?.hits>=2&&sample.damage>0?sample.damage/sample.hits:null;}
  // Apex V2: a single extreme critical hit must not dominate skill choice.
  // The displayed rolling mean remains untrimmed for transparent diagnostics.
  // 2026-12-09 (crit order): deleting the top sample deleted the crit, which is
  // the largest hit a skill actually deals, so every crit-heavy skill was ranked
  // as if it never crit and the flat skill won. Keep the bottom trim (partial
  // and auxiliary numbers) and winsorise one fluke instead of removing it: a
  // crit counts at full value up to 2x the median, so real crit damage raises
  // the ranking while a single absurd number still cannot hijack it.
  function apexRobustDamage(sample){
    const recent=sample?.recent;
    if(!luoFeng.enabled||!Array.isArray(recent)||recent.length<luoFeng.robustMinHits)
      return apexDamage(sample);
    const valid=[];
    for(const v of recent)if(Number.isFinite(v)&&v>0)valid.push(v);
    sortNum(valid);
    const trim=luoFeng.trimPerTail;
    if(valid.length<luoFeng.robustMinHits||valid.length<=trim*2)return apexDamage(sample);
    const cap=valid[valid.length>>1]*2;
    const clamp=__captureESMFunction((__esmLocal51=((v=>v>cap?cap:v))),"");
    let sum=0,count=0;
    for(let i=trim;i<valid.length;i++){sum+=clamp(valid[i]);count++;}
    return count?sum/count:apexDamage(sample);
  }
__esmLocal48=apexRobustDamage;

  // Apex V3 observer, read only. HP loss may be from a non-Boss source.
  const apexRhythm={key:null,hp:null,lossAt:null,sampleAt:-Infinity,losses:0,
    intervals:[],minMs:1200,maxMs:12000,debounceMs:700};
  function resetApexRhythm(){apexRhythm.key=null;apexRhythm.hp=null;
    apexRhythm.lossAt=null;apexRhythm.sampleAt=-Infinity;
    apexRhythm.losses=0;apexRhythm.intervals=[];}
__esmLocal52=resetApexRhythm;

  function observeApexRhythm(key,hp,now=Date.now()){
    if(!luoFengActive()||!key){resetApexRhythm();return;}
    if(apexRhythm.key!==key){resetApexRhythm();apexRhythm.key=key;}
    const v=Number(hp);
    if(!Number.isFinite(v)||v<0||!Number.isFinite(now)||now-apexRhythm.sampleAt<80)return;
    apexRhythm.sampleAt=now;
    if(apexRhythm.hp!==null&&v<apexRhythm.hp){
      const last=apexRhythm.lossAt,dt=last===null?null:now-last;
      if(dt===null||dt>=apexRhythm.debounceMs){
        apexRhythm.losses++;
        if(dt!==null){
          if(dt>=apexRhythm.minMs&&dt<=apexRhythm.maxMs){
            apexRhythm.intervals.push(dt);
            if(apexRhythm.intervals.length>8)apexRhythm.intervals.shift();
          }else apexRhythm.intervals=[];
        }
        apexRhythm.lossAt=now;
      }
    }
    apexRhythm.hp=v;
  }
__esmLocal53=observeApexRhythm;

  function apexRhythmReport(now=Date.now()){
    const a=sortNum(copyList(apexRhythm.intervals));
    const median=__captureESMFunction((__esmLocal56=(arr=>arr.length?arr.length%2?arr[arr.length>>1]:
      (arr[arr.length/2-1]+arr[arr.length/2])/2:null)),"median");
    const cycle=median(a);
    let jitter=cycle===null?null:0;
    if(cycle!==null)for(const x of a){const d=Math.abs(x-cycle);if(d>jitter)jitter=d;}
    const regular=luoFengActive()&&a.length>=3&&jitter<=Math.max(250,cycle*.15);
    const age=apexRhythm.lossAt===null?null:now-apexRhythm.lossAt;
    const predicted=regular&&age>=0&&age<=cycle?apexRhythm.lossAt+cycle:null;
    return {active:luoFengActive(),observedHpLosses:apexRhythm.losses,
      intervalSamples:a.length,estimatedCycleMs:cycle,jitterMs:jitter,
      confidence:regular?'tentative-rhythmic':'insufficient',
      predictedNextHpLossAt:predicted,msUntilPrediction:predicted===null?null:predicted-now,
      source:'player_hp_loss_unattributed',advisoryOnly:true};
  }
__esmLocal54=apexRhythmReport;

  // Apex V4: opt-in Boss-HP DPS A/B at stage 4100; does not modify native cooldown.
  const pilot4100={enabled:false,key:null,phase:'off',phaseMs:18000,
    elapsed:0,drop:0,lastHP:null,lastAt:null,combo:null,thOnly:null,
    choice:'combo',skipped:0,missing:0};
  const pilot4100Active=__captureESMFunction((__esmLocal58=(()=>false)),"pilot4100Active");
  function resetPilot4100(){
    pilot4100.key=null;pilot4100.phase=pilot4100.enabled?'waiting':'off';
    pilot4100.elapsed=0;pilot4100.drop=0;pilot4100.lastHP=null;pilot4100.lastAt=null;
    pilot4100.combo=null;pilot4100.thOnly=null;pilot4100.choice='combo';
    pilot4100.skipped=0;pilot4100.missing=0;
  }
__esmLocal59=resetPilot4100;

  const pilot4100THOnly=__captureESMFunction((__esmLocal60=(()=>pilot4100Active()&&
    (pilot4100.phase==='thOnly'||pilot4100.phase==='chosen'&&pilot4100.choice==='thOnly'))),"pilot4100THOnly");
  function observePilot4100(){
    if(!pilot4100Active()||!ST.targetKey){if(pilot4100.key!==null)resetPilot4100();return;}
    if(pilot4100.key!==ST.targetKey){resetPilot4100();pilot4100.key=ST.targetKey;pilot4100.phase='combo';}
    const hp=prop(ST.target,'hp'),now=Date.now(),
      cur=Array.isArray(hp)?Number(hp[0]):NaN,max=Array.isArray(hp)?Number(hp[1]):NaN;
    if(!Number.isFinite(cur)||!Number.isFinite(max)||max<=0||cur<0||cur>max){
      pilot4100.missing++;pilot4100.lastHP=null;pilot4100.lastAt=null;return;
    }
    const previous=pilot4100.lastHP,at=pilot4100.lastAt;
    pilot4100.lastHP=cur;pilot4100.lastAt=now;
    if(previous===null||at===null||pilot4100.phase==='chosen')return;
    const dt=now-at;
    if(dt<=0||dt>2500||!canFight()||!atPosition(role())){pilot4100.skipped++;return;}
    pilot4100.elapsed+=dt;pilot4100.drop+=Math.max(0,previous-cur);
    if(pilot4100.elapsed<pilot4100.phaseMs)return;
    const result={durationMs:pilot4100.elapsed,hpDrop:pilot4100.drop,
      observedHpDps:pilot4100.drop*1000/pilot4100.elapsed};
    if(pilot4100.phase==='combo'){
      pilot4100.combo=result;pilot4100.phase='thOnly';
      pilot4100.elapsed=0;pilot4100.drop=0;return;
    }
    if(pilot4100.phase==='thOnly'){
      pilot4100.thOnly=result;
      const a=pilot4100.combo?.observedHpDps??0,b=result.observedHpDps;
      pilot4100.choice=b>0&&b>a*1.12?'thOnly':'combo';
      pilot4100.phase='chosen';pilot4100.elapsed=0;pilot4100.drop=0;
    }
  }
__esmLocal61=observePilot4100;

  function pilot4100Status(){return {enabled:pilot4100.enabled,active:pilot4100Active(),
    phase:pilot4100.phase,bossKey:pilot4100.key,
    activeMode:pilot4100THOnly()?'thOnly':'combo',selectedMode:pilot4100.phase==='chosen'?pilot4100.choice:null,
    phaseElapsedMs:pilot4100.elapsed,phaseDurationMs:pilot4100.phaseMs,
    phaseHpDrop:pilot4100.drop,combo:pilot4100.combo,thOnly:pilot4100.thOnly,
    skippedSamples:pilot4100.skipped,missingHpSamples:pilot4100.missing,
    requirement:'TH-only must exceed combo observed HP DPS by 12% to be chosen',
    note:'Stage 4100 only; Boss HP can include other damage sources. No new casts, cooldown bypass, or range edits.'};}
__esmLocal62=pilot4100Status;

  // Solo 4100: native basics first, without changing other Tian Quan stages.
  // No extra combat dispatch and no cooldown/skill timestamp mutation.
  const basicSolo4100={enabled:false,blockedTH:0};
  // Observed Boss 4100 single-target preference; real matched-hit ranking takes over.
  const basicSolo4100Prior=Object.freeze(SKILL_CATALOG_DEFAULT_BASIC_ORDER);
  const basicSolo4100Active=__captureESMFunction((__esmLocal63=(()=>basicSolo4100.enabled&&
    Number(W._Ba?._Co?._Mo?.ins?.curLv)===4100&&tqDistanceOnly()&&
    tqFive?.active()&&luoFengActive()&&!transforming())),"basicSolo4100Active");
  function setTianQuan4100BasicSolo(enabled=true){
    basicSolo4100.enabled=enabled===true;
    if(basicSolo4100.enabled){pilot4100.enabled=false;resetPilot4100();}
    return basicSolo4100Status();
  }
__esmLocal64=setTianQuan4100BasicSolo;

  function basicSolo4100Status(){
    return {enabled:basicSolo4100.enabled,active:basicSolo4100Active(),
      stage:Number(W._Ba?._Co?._Mo?.ins?.curLv)||null,
      skillIds:copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER),startupPreference:copyList(basicSolo4100Prior),blockedTH:basicSolo4100.blockedTH,
      configuredDistance:CFG.goal,nativeCooldownPreserved:true,
      note:'Basic attacks only while stage 4100 Tian Quan is active. Native cooldown is preserved; range/hits still require confirmation.'};
  }
__esmLocal65=basicSolo4100Status;

  // Script-owned diagnostic buffers only. This cannot clear DevTools WS frames.
  const localLogCleanup={enabled:false,intervalMs:10000,nextAt:Infinity,clears:0};
  function localLogCleanupStatus(){return {enabled:localLogCleanup.enabled,
    intervalMs:localLogCleanup.intervalMs,clears:localLogCleanup.clears,
    nextInMs:localLogCleanup.enabled?Math.max(0,localLogCleanup.nextAt-Date.now()):null,
    onlyLocalDiagnostics:true,chromeDevToolsWebSocketFramesCleared:false,
    countersAndMatchedDpsPreserved:true};}
__esmLocal67=localLogCleanupStatus;

  function setLocalLogAutoClear(enabled=true,intervalMs=10000){
    if(!Number.isInteger(intervalMs)||intervalMs<1000||intervalMs>120000)
      throw Error('Local-log interval must be 1000..120000ms');
    localLogCleanup.enabled=enabled===true;localLogCleanup.intervalMs=intervalMs;
    localLogCleanup.nextAt=localLogCleanup.enabled?Date.now()+intervalMs:Infinity;
    return localLogCleanupStatus();
  }
__esmLocal68=setLocalLogAutoClear;

  function localLogCleanupSync(){
    if(!localLogCleanup.enabled||Date.now()<localLogCleanup.nextAt)return;
    localLogCleanup.nextAt=Date.now()+localLogCleanup.intervalMs;
    ST.history.length=0;dispatch.recent.length=0;hitDiagnostics.recent.length=0;hitDiagnostics.thRecent.length=0;
    localLogCleanup.clears++;
  }
__esmLocal70=localLogCleanupSync;

  const cosmicActive=__captureESMFunction((__esmLocal71=(()=>cosmic.enabled&&tqFive?.active()&&!transforming()&&ST.running)),"cosmicActive");
  function cosmicReset(){cosmic.thCasts=0;cosmic.basicCasts=0;cosmic.lastNativeAt=null;cosmic.lastNativeSkill=null;
    cosmic.thMeasured.clear();cosmic.thRanked=0;cosmic.basicRanked=0;cosmic.exploration=0;
    luoFeng.lastExploreTH=-1;luoFeng.lastExploreBasic=-1;resetApexRhythm();resetPilot4100();}
__esmLocal72=cosmicReset;

  const cosmicScore=__captureESMFunction((__esmLocal73=((map,id)=>apexRobustDamage(map.get(Number(id))))),"cosmicScore");
  function cosmicRank(rows,kind,fallback){
    if(!cosmicActive()||thGap.picking)return rows.sort(fallback);
    const samples=kind==='th'?cosmic.thMeasured:thGap.measured,
      casts=kind==='th'?cosmic.thCasts:cosmic.basicCasts,explore=casts>0&&casts%7===6;
    if(explore){
      const key=kind==='th'?'lastExploreTH':'lastExploreBasic';
      if(!luoFengActive()||luoFeng[key]!==casts){
        cosmic.exploration++;if(luoFengActive())luoFeng[key]=casts;
      }
    }else if(kind==='th')cosmic.thRanked++;else cosmic.basicRanked++;
    // cosmicScore() -> apexRobustDamage() filters, sorts, slices and reduces the
    // recent samples, so one comparator call allocated three arrays and ran a
    // nested sort. That cost was paid twice per comparison. `samples` cannot
    // change inside one synchronous sort, so resolve each row's score once.
    const scores=explore?null:new Map();
    if(scores)for(const r of rows){const id=Number(r[0]);if(!scores.has(id))scores.set(id,cosmicScore(samples,id));}
    return rows.sort(__captureESMFunction((__esmLocal75=((a,b)=>{
      const aid=Number(a[0]),bid=Number(b[0]),ah=samples.get(aid)?.hits||0,bh=samples.get(bid)?.hits||0;
      if(explore&&ah!==bh)return ah-bh;
      if(!explore){const as=scores.get(aid),bs=scores.get(bid);
        if(as!==null||bs!==null){if(as===null)return 1;if(bs===null)return -1;if(as!==bs)return bs-as;}}
      return fallback(a,b);
    })),""));
  }
__esmLocal74=cosmicRank;

  // One native-ready basic may fill the TH visual tail without touching server cooldown.
  // Slot-saturation probe. Decides which constraint actually gates damage:
  //   ready  - the basic pool was non-empty, i.e. a basic cast was possible
  //   cast   - that opportunity turned into a dispatched cast
  //   reject - the pool was non-empty but the native selector refused every
  //            candidate, so the slot was lost to rejection, not to a cooldown
  //   empty  - nothing was ready at all, i.e. cooldowns were the limit
  //   poolSum/choice - how many basics were ready at once. This is the signal
  //            that actually separates the two regimes: a pool of one means
  //            cooldowns gate the rotation and ordering is irrelevant (whatever
  //            is ready gets cast anyway); a pool of two or more means cast slots
  //            are the scarce resource and damage-per-cast ranking matters.
  // Note ready === cast + reject by construction, so a "wasted slot" ratio built
  // from those three would always read zero. Read-only; nothing depends on it.
  const basicSlotSat={ready:0,cast:0,reject:0,empty:0,poolSum:0,choice:0};
  // Latency probe. Damage is throughput times damage per cast, so time spent with
  // a ready skill and no cast is pure loss. These counters attribute the wait
  // between asks to the guard that caused it, and record the gap between
  // consecutive dispatched casts. Read-only; nothing depends on them.
  const basicLatency={lastAskAt:0,lastCastAt:0,gapHoldMs:0,chainHoldMs:0,castGapMs:0,castGapN:0,castGapMin:0};
  const thGap={enabled:false,windowMs:1200,lastAt:-Infinity,lastTarget:'',lastSerial:0,picking:false,attempts:0,accepted:0,blockedCooldown:0,lastBasic:null,ambiguousHits:0,measuredOwner:null,measured:new Map()};
  // Gap state is per-target and must reset on every target change. The damage
  // evidence is not: damage per cast belongs to the skill and the actor, not to
  // the target, and targets here die in seconds, so clearing it on every switch
  // pinned the sample at 1-8 hits forever and left the ranking permanently
  // noisy. Evidence now lives for the whole run and start() clears it.
  function resetThGap(){thGap.lastAt=-Infinity;thGap.lastTarget='';thGap.lastSerial=0;thGap.picking=false;thGap.lastBasic=null;thGap.ambiguousHits=0;}
__esmLocal76=resetThGap;

  function thGapActive(c=role().c){return thGap.enabled&&tqDistanceOnly()&&ST.running&&tqFive?.active()&&tqFive.allowsTuyetHoc()&&!transforming()&&
    ST.targetKey===thGap.lastTarget&&thGap.lastSerial===ST.castAttempts&&Date.now()-thGap.lastAt>=0&&Date.now()-thGap.lastAt<=thGap.windowMs&&
    animationPlaying(c)&&canFight()&&castReady();}
__esmLocal77=thGapActive;

  const thGapNativeReady=__captureESMFunction((__esmLocal78=(c=>typeof c?.isCooldown==='function'&&c.isCooldown()===false)),"thGapNativeReady");
  function strongestThGapBasic(){
    // Single pass max (score desc, id asc) instead of map+filter+Map+sort.
    let bestId=null,bestScore=-Infinity;
    for(const id of basicRotation()){
      const m=thGap.measured.get(id);
      if(!m||m.hits<2)continue;
      const score=apexRobustDamage({id,...m})??0;
      if(score>bestScore||(score===bestScore&&(bestId===null||id<bestId))){bestScore=score;bestId=id;}
    }
    return bestId;
  }
__esmLocal79=strongestThGapBasic;

  function learnedIds(){const out=[],s=role().s;
    for(const r of (s?._rtt??[]))out.push(Number(r?.[0]));
    for(const r of (s?._wet??[]))out.push(Number(r?.[0]));
    return out;}
  const tqFive=__getKVPV15()?.create?.({scope:__captureESMFunction((__esmLocal83=(()=>scopeStatus()?.kind??(__getKVPV17()?.inside?.()===true?STAGE_KIND:'OUTSIDE'))),"scope"),context:__captureESMFunction((__esmLocal84=(()=>scene()+'/'+identity(role().c?.target))),"context"),phase:__captureESMFunction((__esmLocal85=(()=>combatOwner()?.phase)),"phase"),hp:__captureESMFunction((__esmLocal86=(()=>{const h=prop(role().a,'hp');return Array.isArray(h)&&Number(h[1])>0?Number(h[0])/Number(h[1])*100:null;})),"hp"),learned:__captureESMFunction((__esmLocal87=(()=>learnedIds())),"learned")})??null;
  // Tuyet Hoc is allowed by default on every map; the five-basics profile itself
  // stays inactive until a tower scope calls configure(true).
  tqFive?.setTuyetHoc?.(true);

    for(const key of ['goal','min','max','scanMs']){const descriptor=Object.getOwnPropertyDescriptor(CFG,key);let base=CFG[key];Object.defineProperty(CFG,key,{enumerable:true,configurable:true,get(){
__esmLocal89=__captureESMMethod(this,"get","init");
if(tqDistanceOnly()&&key!=='scanMs'){if(farRingBoss()&&farStandoffOff())return key==='goal'?FAR_MELEE_GOAL:key==='min'?FAR_MELEE_MIN:FAR_MELEE_MAX;
  // These three were literals (310/300/320), so this wrapper silently ignored
  // both FAR_RING_* and the W.KVPV_FAR_STANDOFF override in tower distance-only
  // mode - the band could not be changed at all there. One source of truth now.
  return key==='goal'?farGoalForCurrent():key==='min'?farRingMin():farRingMax();}
if(key==='scanMs'&&tqFive?.active()){
  // The five-basics profile used to pin the scan timer to 100ms even though
  // the package asks for 1ms. effectiveScanMs() already floors the timer to
  // the active ask gap, so in the three far-ring maps let the configured 1ms
  // through: casts now follow KVPV_FAR_ASK_GAP_MS instead of a hidden 100ms
  // cap. Other maps keep the old 100ms profile cap.
  return isFarRingKind(scopeStatus()?.kind)?1:100;}
return descriptor.get?descriptor.get():base;},set(value){
__esmLocal90=__captureESMMethod(this,"set","init");
if(descriptor.set)descriptor.set(value);else base=value;}});}

  const isBasic=__captureESMFunction((__esmLocal91=(id=>Number.isSafeInteger(Number(id))&&Number(id)>=8001&&Number(id)<=8013)),"isBasic");

  const excludedBasics=new Set([8002]);

  const selectedBasic=__captureESMFunction((__esmLocal92=(id=>tqFive?.active()?tqFive.ids().includes(Number(id)):!excludedBasics.has(Number(id))&&(!mixed.primary||!mixed.rotation.length||mixed.rotation.includes(Number(id))))),"selectedBasic");

  function strongestThId(){let best=null,bestMean=-Infinity;
    for(const [id,x] of cosmic.thMeasured)if(x.hits>=2){const m=x.damage/x.hits;
      if(m>bestMean){bestMean=m;best=id;}}
    return best;}
  function skillObservations(){const out=[];
    for(const [id,x] of cosmic.thMeasured)out.push({id,hits:x.hits,meanDamage:x.hits?x.damage/x.hits:null});
    return out;}
  function dedupeConcat(a,b){const seen=new Set(),out=[];
    for(const v of a)if(!seen.has(v)){seen.add(v);out.push(v);}
    for(const v of b)if(!seen.has(v)){seen.add(v);out.push(v);}
    return out;}
  function sortedSet(set){const out=[];for(const v of set)out.push(v);return sortNum(out);}
  function heldIds(){const out=[];for(const id of basicRetry.hold.keys())out.push(id);return out;}
  function numberIds(list){const out=[];for(const v of list)out.push(Number(v));return out;}
  function gapIdsOf(sel,excludeJump=true){const set=new Set();
    for(const row of [sel?._Let,sel?._ket]){const id=Number(row?.[0]);
      if(id>0&&(!excludeJump||!JUMP_SKILL_SET.has(id)))set.add(id);}
    return set;}
  function rowIdsSig(rows){let sig='';for(const r of (Array.isArray(rows)?rows:[]))sig+=(sig?',':'')+(Number(r?.[0])||0);return sig;}
  let learnedBasicsCache=null,learnedBasicsSig='';
  function learnedBasics(){
    const s=role().s,active=s?._rtt??[],common=s?._wet??[];
    // basicRotation()/primaryBasicId() rebuild this every ask from the same
    // native rows; the result only depends on the row id sequence and
    // whether tqFive is active.
    const sig=(tqFive?.active()?1:0)+'/'+rowIdsSig(active)+'|'+rowIdsSig(common);
    if(learnedBasicsCache&&sig===learnedBasicsSig)return copyList(learnedBasicsCache);
    const outSet=new Set();
    for(const r of concatRows(active,common)){const id=Number(r?.[0]);
      if(isBasic(id)&&(tqFive?.active()||!excludedBasics.has(id)))outSet.add(id);}
    const out=sortedSet(outSet);
    learnedBasicsCache=out;learnedBasicsSig=sig;
    return copyList(out);
  }
__esmLocal93=learnedBasics;


  function sameIds(a,b){if(a.length!==b.length)return false;
    for(const id of a)if(!hasId(b,id))return false;return true;}
  function ensureTianQuanRotation(){
    // Both tower scopes used to pass [8005] here. Use the shared player order
    // so Tuyet Hoc stays enabled while every ready basic can take a turn.
    const ids=copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER),p=tqFive.report();
    const wantTh=true;
    // A configured Tuyet Hoc burst owns its selection policy. Do not replace
    // its chosen basic roster or re-enable mixed basic-first rotation per tick.
    if(burst.enabled&&p.enabled&&p.tuyetHocEnabled&&p.waitClientMs===0){
      mixed.enabled=false;mixed.wantBasic=false;return;
    }
    if(p.enabled&&p.waitClientMs===0&&p.tuyetHocEnabled===wantTh&&sameIds(ids,p.ids)&&
       mixed.enabled&&mixed.primary&&mixed.basicPaceMs===0&&sameIds(ids,mixed.rotation))return;
    tqFive.configure(true,0,ids);tqFive.setTuyetHoc(wantTh);
    mixed.enabled=true;mixed.primary=true;mixed.primaryStreak=0;mixed.rotation=copyList(ids);
    mixed.rotationCursor=0;mixed.wantBasic=true;mixed.suspended=false;mixed.basicPaceMs=0;mixed.ready.clear();
    CFG.clientPaceMs=0;CFG.afterTHWaitMs=0;
  }
__esmLocal97=ensureTianQuanRotation;

  var basicRotationMemoAt=-1,basicRotationMemo=null;
  function basicRotation(){
    const nowMs=Date.now();
    if(basicRotationMemo&&nowMs===basicRotationMemoAt)return copyList(basicRotationMemo);
    const learned=new Set(learnedBasics());
    basicRotationMemo=[];
    for(const id of (tqFive?.active()?tqFive.ids():mixed.rotation))
      if(learned.has(id))basicRotationMemo.push(id);
    basicRotationMemoAt=nowMs;
    return copyList(basicRotationMemo);
  }
__esmLocal100=basicRotation;


  function basicQuota(){return basicRotation().length||3;}
__esmLocal102=basicQuota;


  function primaryBasicId(){const order=basicRotation();return order.length?order[mixed.rotationCursor%order.length]:learnedBasics()[0]??null;}
__esmLocal103=primaryBasicId;

  const burst={enabled:false,dispatch:false,desired:null,nextAt:0,serial:0,active:null,lastPass:null,history:[]};

  const hitDiagnostics={received:0,accepted:0,rejected:{},recent:[],thRecent:[],thReceived:0,thAccepted:0};

  // Tail cut: once the current basic's damage has actually landed, stop the
  // still-playing pose so the next cast is not gated by the animation tail. This
  // is the only lever that removes waiting_native_animation instead of merely
  // re-labelling it, and it is safe by construction: basicTailReady() requires
  // ST.basicImpactSerial === ST.castAttempts, i.e. the hit for the CURRENT cast
  // is already in. Off used to mean the tail always played out. Any tween error
  // switches it back off on its own.
  let confirmedTailCut=true,confirmedTailCuts=0;

  function setConfirmedTailCut(enabled=true){confirmedTailCut=!!enabled;return {enabled:confirmedTailCut,onlyAfterMatchedHit:true};}
__esmLocal111=setConfirmedTailCut;


  

  const dispatch={actor:null,pending:null,calls:0,signals:0,silent:0,silentStreak:0,unverifiable:0,lastSignaledAt:0,recent:[]};

  const speedClips=new Map();
  let thVisualCalls=0,thVisualScaled=0,thVisualUnavailable=0,thVisualLastSkill=null;
  let tqBasicVisualCalls=0,tqBasicVisualScaled=0,tqBasicVisualUnavailable=0,tqBasicVisualLastSkill=null;

  function restoreSpeedClips(){for(const [clip,s]of speedClips)try{if(clip?._nt===s.applied||clip?.timeScale===s.applied)clip.timeScale=s.before;}catch(e){ST.lastError=String(e);}speedClips.clear();}
__esmLocal117=restoreSpeedClips;


  function animationCall(native,self,args){
    // Single global owner for combat visuals; local factors apply only when
    // the global visual controller is disabled (legacy/A-B fallback).
    if(W.KVPV_COMBAT_VISUAL?.enabled?.())return native.apply(self,args);
    const id=Number(args[0]),avatar=self?._Qrt,
      // Keep the legacy local visual fallback alive when the global controller
      // is disabled. These scope flags were lost in an earlier refactor, which
      // made every combat animation throw on all three far-ring maps.
      scope=String(scopeStatus()?.kind??''),
      inTQ=scope===STAGE_KIND&&tqFive?.active()===true&&ST.running===true,
      thVisual=id>=1001&&id<=1008&&inTQ&&tqFive.allowsTuyetHoc()===true&&CFG.tqTuyetHocVisualSpeed>1,
      tqBasicVisual=inTQ&&id>=8001&&id<=8013&&CFG.tqBasicVisualSpeed>1,
      // Skill package applies on every map (Abigail 2026-12-19): the local
      // visual fallback speeds skill/basic poses everywhere, not only on
      // the three far-ring tower maps.
      towerSkillVisual=!isBasic(id)&&candidate(id)&&CFG.basicAnimationSpeed>1,
      towerBasicVisual=id>=8001&&id<=8013&&CFG.basicAnimationSpeed>1,
      basicVisual=id===8001&&CFG.basicOnly,
      factor=thVisual?CFG.tqTuyetHocVisualSpeed:tqBasicVisual?CFG.tqBasicVisualSpeed:CFG.basicAnimationSpeed;
    if(factor<=1||(!thVisual&&!tqBasicVisual&&!towerSkillVisual&&!towerBasicVisual&&!basicVisual)||self.owner!==dispatch.actor||
       !canFight()||typeof avatar?.getActionTween!=='function')return native.apply(self,args);
    let action;try{action=self._mvt?.(id)?.[5];}catch(_){action=null;}
    if(thVisual){thVisualCalls++;thVisualLastSkill=id;}
    if(tqBasicVisual){tqBasicVisualCalls++;tqBasicVisualLastSkill=id;}
    // For the Tian Quan 13-skill roster, never guess which action belongs to the skill.
    if((thVisual||tqBasicVisual||towerSkillVisual||towerBasicVisual)&&(typeof action!=='string'||!action.trim())){
      if(thVisual)thVisualUnavailable++;
      if(tqBasicVisual)tqBasicVisualUnavailable++;
      return native.apply(self,args);
    }
    const original=avatar.getActionTween,expectedAction=String(action||'attack');
    const wrapped=__captureESMFunction((__esmLocal123=(function(...a){
      if(a[0]!==expectedAction)return original.apply(this,a);
      const before=Number(a[2]??1);if(!Number.isFinite(before)||before<=0)return original.apply(this,a);
      a[2]=Math.min(factor,before*factor);
      const tween=original.apply(this,a),clip=this.getCurAction;
      if(clip&&typeof clip==='object'&&speedClips.size<32)speedClips.set(clip,{before,applied:a[2]});
      if(thVisual)thVisualScaled++;
      else if(tqBasicVisual)tqBasicVisualScaled++;
      else if(towerSkillVisual)ST.scaledTowerSkillAnimations++;
      else if(towerBasicVisual)ST.scaledTowerBasicAnimations++;
      else ST.scaledBasicAnimations=(ST.scaledBasicAnimations??0)+1;
      return tween;
    })),"wrapped");
    // Avoid overwriting unexpected non-writable instance hooks.
    const own=Object.getOwnPropertyDescriptor(avatar,'getActionTween');
    if(own&&own.writable===false&&own.configurable===false){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return native.apply(self,args);
    }
    try{avatar.getActionTween=wrapped;}catch(_){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return native.apply(self,args);
    }
    if(avatar.getActionTween!==wrapped){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return native.apply(self,args);
    }
    try{return native.apply(self,args);}
    finally{if(avatar.getActionTween===wrapped){
      if(own&&'value' in own&&own.writable===true){
        avatar.getActionTween=original;
        Object.defineProperty(avatar,'getActionTween',own);
      }else if(own)Object.defineProperty(avatar,'getActionTween',own);
      else delete avatar.getActionTween;
    }}
  }
__esmLocal122=animationCall;

  function onNativeCast(targetId,skillId){
    // Dispatched cloak stamp only on matching 1039, never on commit.
    if(Number(skillId)>=3901&&Number(skillId)<=3925){ST.lastCloakId=Number(skillId);ST.lastCloakAt=Date.now();}
    const p=dispatch.pending;if(p){if(p.events.length<4)p.events.push({targetId:String(targetId),id:Number(skillId)});if(String(targetId)===p.targetId&&Number(skillId)===p.id)p.signaled=true;}}
__esmLocal124=onNativeCast;


  function detachDispatch(){if(dispatch.actor){dispatch.actor.off?.(1039,ST.owner,onNativeCast);dispatch.actor=null;}}
__esmLocal125=detachDispatch;


  function attachDispatch(a){if(dispatch.actor===a)return;detachDispatch();if(typeof a?.on==='function'&&typeof a?.off==='function'){a.on(1039,ST.owner,onNativeCast);dispatch.actor=a;}}
__esmLocal126=attachDispatch;


  function invokeNative(native,self,args){

    if(!ST.running||!dispatch.actor){
      // No 1039 listener: the cast cannot be proven either way. Count it as
      // unverifiable (watchdogs must not loop on it) but never as a signal.
      const out=native.apply(self,args);
      if(ST.running){dispatch.unverifiable++;ST.lastDispatchAt=Date.now();}
      return out;
    }

    

    

    dispatch.actor.off(1039,ST.owner,onNativeCast);dispatch.actor.on(1039,ST.owner,onNativeCast);

    const pending={id:Number(args[0]),targetId:identity(self.target),signaled:false,events:[]};dispatch.pending=pending;dispatch.calls++;

    try{
      return W.KVPV_SKILL_CAST_VERIFY?.track
        ? W.KVPV_SKILL_CAST_VERIFY.track(pending.id,self.target,()=>animationCall(native,self,args),'08-range-evidence')
        : animationCall(native,self,args);
    }finally{

      if(pending.signaled){dispatch.signals++;dispatch.silentStreak=0;
        // Real dispatch proof (native 1039): only now may the cast clocks
        // advance. Stamping lastDispatchAt before the native call let a
        // silently swallowed combat() (HitRun guard phase RETREAT/DODGE/
        // KITE returns undefined) look like continuous casting forever.
        ST.lastDispatchAt=Date.now();ST.lastInvocation=ST.lastDispatchAt;
        ST.ownerFailStreak=0;dispatch.lastSignaledAt=ST.lastDispatchAt;
        thAnimConfirm(pending.id);
        if(ST.targetKey===identity(self.target)+'/'+String(prop(self.target,'occ'))+'/'+scene()){
          cosmic.lastNativeAt=Date.now();cosmic.lastNativeSkill=pending.id;
          if(isBasic(pending.id))cosmic.basicCasts++;
          else if(pending.id>=1001&&pending.id<=1008)cosmic.thCasts++;
        }
        if(thGap.picking&&isBasic(pending.id)){thGap.accepted++;thGap.lastBasic=pending.id;}
        if(pending.id>=1001&&pending.id<=1008){ST.lastTHAt=Date.now();thGap.lastAt=ST.lastTHAt;
          thGap.lastTarget=ST.targetKey;thGap.lastSerial=ST.castAttempts;}if(mixed.hitQuota!==null&&pending.id>=1001&&pending.id<=1008){mixed.confirmedSinceTH=0;mixed.thCycles++;mixed.wantBasic=true;}}else{dispatch.silent++;dispatch.silentStreak++;ST.silentDispatches=(Number(ST.silentDispatches)||0)+1;}

      let silentDetail=null;

      if(!pending.signaled){

        let effect=null,effectError='';try{if(typeof self._mvt==='function')effect=!!self._mvt(pending.id);}catch(e){effectError=String(e?.message||e);}

        silentDetail={ownerId:identity(self.owner),ownerType:prop(self.owner,'type'),ownerMatchesActor:self.owner===dispatch.actor,

          validTarget:self.isValidTarget?.()??null,effectAvailable:effect,effectError,

          nativeFunction:Function.prototype.toString.call(native).slice(0,240)};

      }

      dispatch.recent.push({at:Date.now(),id:pending.id,targetId:pending.targetId,signaled:pending.signaled,events:pending.events,silentDetail});if(dispatch.recent.length>16)dispatch.recent.shift();

      dispatch.pending=null;

    }

  }
__esmLocal127=invokeNative;


  const prop=__captureESMFunction((__esmLocal128=((o,k)=>{try{return o?.property?.get?.(k)??null;}catch(_){return null;}})),"prop");

  const identity=__captureESMFunction((__esmLocal129=(o=>String(prop(o,'id')??o?.id??''))),"identity");

  const loc=__captureESMFunction((__esmLocal130=(o=>{const p=prop(o,'position');const x=Number(p?.x),y=Number(p?.y);return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;})),"loc");

  const radius=__captureESMFunction((__esmLocal131=((a,b)=>{const p=loc(a),q=loc(b);return p&&q?Math.hypot(p.x-q.x,p.y-q.y):null;})),"radius");

  

  // role() is probed dozens of times per tick/ask; memoize within the same
  // millisecond so one tick resolves actor+components once. A new ms always
  // re-reads native, so map/actor changes are never masked.
  // var, not let: role() is probed during init (tqFive create callbacks)
  // before this line runs, and a let here threw TDZ
  // "Cannot access 'roleMemo' before initialization" on every boot.
  var roleMemoAt=-1,roleMemo=null;
  function role(){
    const nowMs=Date.now();
    if(roleMemo&&nowMs===roleMemoAt)return roleMemo;
    const world=W._C?._Ba?.instance;const a=world?.getRole?.(Number(actorId))??world?.getRole?.(actorId);
    roleMemo={a,s:a?.getComponent?.(Skill),c:a?.getComponent?.(Combat),m:a?.getComponent?.(Move)};
    roleMemoAt=nowMs;
    return roleMemo;
  }
__esmLocal132=role;


  

__esmLocal133=stageOcc;


  function eligible(t){
    if(!t||t.isValid===false)return false;
    // One authority for every far-ring owner. The old local stageOcc() read the
    // current target's own occ for Linh Lung / Phù Văn, so a leftover monster
    // was compared with itself and stayed "eligible" after a wave change.
    // KVPV_FAR_SCOPE.eligible() also owns TRU_TIEN / Thiên Quan exceptions.
    try{return __callKVPV1(t)===true;}catch(_){__getKVPV20()?.diagnostics?.record?.(_);return false;}
  }
__esmLocal134=eligible;


  function key(occ,id){return String(occ)+'/'+String(id);}
__esmLocal135=key;
  function boundMap(map,limit){while(map.size>limit)map.delete(map.keys().next().value);}


  // scene() probed ~35x across tick/ask paths; same-ms memo like role().
  var sceneMemoAt=-1,sceneMemo='';
  const scene=__captureESMFunction((__esmLocal136=(()=>{
    const nowMs=Date.now();
    if(nowMs===sceneMemoAt)return sceneMemo;
    sceneMemo=String((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]??'');sceneMemoAt=nowMs;
    return sceneMemo;
  })),"scene");

  

  function skill1008Info(show=true){
    const read=__captureESMFunction((__esmLocal138=(fn=>{try{return fn()??null;}catch{return null;}})),"read");
    const pack=(v,depth=0)=>{if(v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')return v;
      if(depth>=3)return null;
      if(Array.isArray(v)){const out=[];const n=Math.min(v.length,96);
        for(let i=0;i<n;i++)out.push(pack(v[i],depth+1));return out;}
      return null;};
    const r=read(__captureESMFunction((__esmLocal141=(()=>role())),"")),learned=read(__captureESMFunction((__esmLocal142=(()=>(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills)),"")),row=learnedEntry(learned,1008),level=Number(row?.[1]);
    const native=read(__captureESMFunction((__esmLocal144=(()=>r?.c?._mvt?.(1008))),"")),table=Number.isFinite(level)&&level>0?read(__captureESMFunction((__esmLocal145=(()=>W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(1008,level))),"")):null;
    const selectorRows=[];
    for(const rows of [r?.s?._rtt,r?.s?._wet])if(Array.isArray(rows))
      for(const x of rows)if(Number(x?.[0])===1008)selectorRows.push(pack(x));
    let observed=null;
    for(const x of (metrics?.report()?.current?.skills??[]))if(x.id===1008){observed=x;break;}
    const result={skillId:1008,at:Date.now(),level:Number.isFinite(level)?level:null,name:typeof (native??table)?.[2]==='string'?(native??table)[2]:null,nativeConfigRaw:pack(native),learnedLevelConfigRaw:pack(table),selectorRows,observed,effectInterpretation:'Raw native/learned-level config only. Unmapped columns are not interpreted as buffs, duration, range or damage. No confirmed buff-effect mapping available.'};
    if(show)console.log('[Skill 1008]',result);return result;
  }
__esmLocal137=skill1008Info;

  function candidate(id){

    if(__getKVPV19()?.transformed?.())return __callKVPV2(id);

    if(!Number.isSafeInteger(id)||id<=0||(id>=8001&&id<=8013))return false;

    const r=role();return hasRowId(r.s?._rtt,id)||hasRowId(r.s?._wet,id);

  }
__esmLocal157=candidate;

  const isTuyetHocSkill=__captureESMFunction((__esmLocal160=(id=>Number.isSafeInteger(Number(id))&&Number(id)>=1001&&Number(id)<=1008)),"isTuyetHocSkill");
  // Tuyet Hoc runs on its REAL cooldown by default (2026-12-14, logic đợt 2):
  // zeroing the client rows hid the 7-30 s timer from thReadyGate, so the
  // weave kept inviting ults the server refused (1007: 27 attempts/3 hits).
  // The zero write survives only as an explicit A/B opt-in
  // (window.KVPV_TH_COOLDOWN_ZERO === true); the skill package no longer
  // forces it. Only the client's due/base timestamps are changed in that
  // mode; the server keeps its own cooldown either way.
  // User-approved option B: a type-35 TQ instance whose configured boss no
  // longer matches has no valid ring target. Treat a live monster there like
  // an ordinary map - native isValidRange instead of the 310 band, and let
  // the sweep fire even though the scope gate rejects the mob as "the boss".
  const bosslessTq=()=>{
    const s=W.KVPV_TQ_SCOPE?.status?.();
    return s?.inside===true&&Number(s?.type)===35&&s?.stageBossMatches===false;
  };
  function forceThCooldownZero(selector){
    const rows=selector&&selector._rtt;if(!Array.isArray(rows))return;
    // The snapshot below is a MEASUREMENT and therefore runs even when the
    // zeroing is off: row[2] is the only place the client's real cooldown length
    // is ever visible, and it is the honest ceiling for the per-id reject
    // backoff (thRejectCapMs). Without it the backoff ramps blindly and can hold
    // a 7 s ult longer than its real cooldown, wasting slots the other way.
    for(const row of rows){
      const id=Number(row&&row[0]);
      if(Number.isInteger(id)&&id>=1001&&id<=1008){
        const dur=Number(row[2]);
        if(dur>0&&dur<=120000){if(!ST.thRealDur)ST.thRealDur={};ST.thRealDur[id]=dur;}
      }
    }
    // OFF by default since 2026-12-14; only an explicit `true` (console A/B)
    // zeroes the rows. The real rows stay readable for thCooldownLeft().
    if(W.KVPV_TH_COOLDOWN_ZERO!==true)return;
    // Do NOT write Date.now() into row[1]. thCooldownLeft() treats a past due
    // stamp as "we cast this at <stamp>" and applies TH_MIN_DUR_MS (7 s) when
    // row[2] carries no duration, so a per-tick now stamp made every Tuyet Hoc
    // look permanently cooling: thReadyCount 0 and skillPriority
    // 'tuyet_hoc_first' had nothing to select. Zero the stamp, the duration and
    // our own committed cast stamp together -> thCooldownLeft() returns 0.
    for(const row of rows){
      const id=Number(row&&row[0]);
      if(Number.isInteger(id)&&id>=1001&&id<=1008){row[1]=0;row[2]=0;if(ST.thCastAt)ST.thCastAt[id]=0;}
    }
  }
  const tianQuanThMode=__captureESMFunction((__esmLocal161=(()=>{
    if(ST.mode!=='SCAN'&&ST.mode!=='STRICT')return false;
    if(__getKVPV18()!==true)return false;
    const m=(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false))?.mode;
    return (m==='BOSS_SKILL_SCAN'||m==='BOSS_SKILL')&&scopeStatus()?.kind===STAGE_KIND;
  })),"tianQuanThMode");
  function tuyetHocCalibration(occ=ST.targetOcc){
    const roster=[];for(const x of skillNames()){const id=Number(x.id);if(isTuyetHocSkill(id))roster.push(id);}
    const rows=[],eligible=[];let complete=roster.length>0;
    for(const id of roster){const c=calibRow(id)||{hits:0,attempts:0,unconfirmed:0,damage:0,proofs:0,distance:0};
      const row={id,hits:c.hits,attempts:c.attempts,unconfirmed:c.unconfirmed,
        averageDamage:c.hits?c.damage/c.hits:0,damagePerAttempt:c.attempts?c.damage/c.attempts:0,
        verified:c.proofs>=CFG.minCastConfirmations,verifiedDistance:c.distance};
      rows.push(row);
      if(!(row.hits>=thCalibration.minHitsPerSkill||row.unconfirmed>=thAttemptBudget()))complete=false;
      if(row.hits>=thCalibration.minHitsPerSkill&&row.verified&&row.verifiedDistance>=300)eligible.push(row);}
    eligible.sort((a,b)=>b.damagePerAttempt-a.damagePerAttempt||b.averageDamage-a.averageDamage||a.id-b.id);
    // Keep the old per-attempt winner for A/B, but lock on the UCB winner
    // among the SAME verified rows. Two lucky hits used to beat a better-sampled
    // skill; the UCB prior/bonus prevents that without relaxing the evidence gate.
    const ucbRows=thUcbRank(roster),ucbById=new Map();
    for(const r of ucbRows)ucbById.set(r.id,r);
    let ucbBest=null;
    for(const x of eligible){const ucb=ucbById.get(x.id);if(!ucb||ucb.score<=0)continue;
      if(!ucbBest||ucb.score>ucbBest.ucb.score||ucb.score===ucbBest.ucb.score&&
        (x.damagePerAttempt>ucbBest.damagePerAttempt||
         x.damagePerAttempt===ucbBest.damagePerAttempt&&x.id<ucbBest.id))
        ucbBest=mergeObj(x,{ucb});}
    const ucbOut=[];for(const r of ucbRows)ucbOut.push({id:r.id,score:r.score,mean:r.mean,prior:r.prior,attempts:r.attempts,exhausted:r.exhausted});
    return {complete,locked:thCalibration.autoLocked,selectedSkillId:thCalibration.skillId,
      minHitsPerSkill:thCalibration.minHitsPerSkill,rows,best:eligible[0]??null,
      ucbBest:ucbBest?{id:ucbBest.id,score:ucbBest.ucb.score,mean:ucbBest.ucb.mean,attempts:ucbBest.attempts}:null,
      ucb:ucbOut,
      reason:thCalibration.reason};
  }
__esmLocal162=tuyetHocCalibration;

  function measuredSummary(rows){const out=[];for(const x of rows)
      out.push({id:x.id,hits:x.hits,unconfirmed:x.unconfirmed,averageDamage:x.averageDamage,verifiedDistance:x.verifiedDistance});
    return out;}
  function updateTuyetHocCalibration(){
    if(!tianQuanThMode()||ST.mode!=='SCAN'||thCalibration.autoLocked)return;
    const result=tuyetHocCalibration();if(!result.complete)return;
    const winner=result.ucbBest??result.best;
    thCalibration.autoLocked=true;thCalibration.skillId=winner?.id??null;
    thCalibration.completedAt=Date.now();thCalibration.reason=result.ucbBest?
      'locked_ucb_best_confirmed_skill':(result.best?'locked_highest_confirmed_damage_per_attempt':'no_skill_confirmed_at_scan_range');
    ST.mode='STRICT';ST.skillCursor=0;
    note('TUYET_HOC_LOCKED',{skillId:thCalibration.skillId,ucbBest:result.ucbBest?.id??null,
      ucbScore:result.ucbBest?.score??null,previousBest:result.best?.id??null,
      averageDamage:winner?.averageDamage??null,damagePerAttempt:winner?.damagePerAttempt??null,
      measured:measuredSummary(result.rows)});
  }
__esmLocal168=updateTuyetHocCalibration;


  

  // MPACK is a game-wide database, NOT a list of equippable player skills.
  // Only select learned player active skills already offered by native selector.
  // Passive 3021/3031/3061 and their proc children 3022/3032 are not manual casts:
  // mpack type 4 parents point to type 1, variety 2, 0ms child configs.
  const tqMpack={enabled:true};
  function learnedEntry(list,id){if(Array.isArray(list))
      for(const row of list)if(Number(row?.[0])===Number(id))return row;
    return null;}
  const hangMaSkillName=__captureESMFunction((__esmLocal170=(id=>{
    const learned=((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills??[]),level=Number(learnedEntry(learned,id)?.[1]);
    if(!Number.isSafeInteger(level)||level<1)return false;
    let name='';try{name=String(W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(Number(id),level)?.[2]??'');}catch(_){}
    const normalized=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    return normalized.includes('hang ma chan quyet');
  })),"hangMaSkillName");
  function tqMpackExtraAllowed(value){
    const id=Number(value);
    if(!tqMpack.enabled||!tqFive?.active()||!tqFive.allowsTuyetHoc()||
       basicSolo4100Active()||transforming()||
       !Number.isSafeInteger(id)||id<1||isBasic(id)||id>=1001&&id<=1008)return false;
    if(!candidate(id)||!hangMaSkillName(id))return false;
    // Real native _c7t() builds selector rows from _vX.ins.skills, not
    // the parallel player model which can be incomplete or stale.
    const nativeList=(typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills;
    const playerList=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills;
    const learned=Array.isArray(nativeList)?nativeList:playerList;
    const entry=learnedEntry(learned,id);
    const lv=Number(entry?.[1]);
    if(!entry||!Number.isSafeInteger(lv)||lv<1)return false;
    let cfg;
    try{cfg=W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(id,lv);}catch(_){return false;}
    if(!Array.isArray(cfg)||Number(cfg[1])!==id||Number(cfg[4])!==1||
       /chủ động\s*$/i.test(String(cfg[2]??'')))return false;
    const maps=cfg[17];
    if(Array.isArray(maps)&&maps.length&&!hasMap(maps))return false;
    return true;
  }
__esmLocal172=tqMpackExtraAllowed;

  function tqActiveExtraIds(){
    if(!tqMpack.enabled||!tqFive?.active()||!tqFive.allowsTuyetHoc())return [];
    const r=role();
    const seen=new Set(),ids=[];
    for(const rows of [r.s?._rtt,r.s?._wet]){
      if(!Array.isArray(rows))continue;
      for(const row of rows){
        const id=Number(row?.[0]);
        if(seen.has(id))continue;
        seen.add(id);
        if(tqMpackExtraAllowed(id))ids.push(id);
      }
    }
    return sortNum(ids);
  }
__esmLocal175=tqActiveExtraIds;

  // The native Tuyet Hoc roster is the complete 1001..1008 group. Do not
  // filter that roster by the name of one specific skill (1007); native row
  // presence is the eligibility check. Extra MPACK rows remain name/config gated.
  // Cloak illusion skills live in the Phi Phong model's skillLst, not in the
  // exported mpack catalog. Pick up only variety-safe native rows so they join
  // the same active rotation without forcing a panel/open skill.
  const cloakIllusion={enabled:true,ids:[],listRef:null,listLen:-1};
  function refreshCloakIllusion(){
    if(!cloakIllusion.enabled){cloakIllusion.ids=[];cloakIllusion.listRef=null;return cloakIllusion.ids;}
    const list=W._Ba?._JJ?._QJ?.inst?.skillLst;
    // ids were only refreshed from status(), so cloak skills never joined
    // the rotation until someone opened diagnostics. Refresh when the
    // native list identity/length changes; same list is a cheap no-op.
    let len=0;
    if(Array.isArray(list))len=list.length;
    else if(list)for(const k in list)len++;
    if(list&&list===cloakIllusion.listRef&&len===cloakIllusion.listLen)return cloakIllusion.ids;
    cloakIllusion.listRef=list??null;cloakIllusion.listLen=len;
    const rows=[];
    if(Array.isArray(list))for(const row of list)rows.push(row);
    else if(list)for(const k in list)rows.push(list[k]);
    // Cloak skills are 3901..3925 (owner6, cloakContext type13): the
    // catalog filter used to remove them and the player selector never
    // contains owner6 rows, so keep the id range explicitly.
    const cloakSet=new Set();
    for(const row of rows){const id=Number(row?.[0]??row?.id??row);
      if(Number.isSafeInteger(id)&&id>=3901&&id<=3925&&varietySafe(id))cloakSet.add(id);}
    cloakIllusion.ids=sortedSet(cloakSet);
    return cloakIllusion.ids;
  }
  const cloakIllusionId=__captureESMFunction((id=>cloakIllusion.enabled&&(refreshCloakIllusion(),cloakIllusion.ids.includes(Number(id)))),"cloakIllusionId");
  const tqSelectableNative=__captureESMFunction((__esmLocal179=(id=>{
    const skillId=Number(id);
    return (catalogActiveId(skillId)||cloakIllusionId(skillId))?candidate(skillId):tqMpackExtraAllowed(skillId)&&hangMaSkillName(skillId);
  })),"tqSelectableNative");
  // One player kit. Skill thường 8001-8005, jump 8006 and Tuyệt Học 1001-1008 are
  // asked at the shared ask gap (10 ms by default). Neither waits for animation or its cooldown row.
  // The selector receives a copy, so the real cooldown timestamp stays put.
  // Variety 2 and 3 open a native panel.
  function tqTowerSkillScope(){return tqFive?.active()&&ST.running&&!transforming()&&!basicSolo4100Active()&&!pilot4100THOnly();}
  // One sweep used to call getSkillVariety ~108 times for a 21-row kit: every
  // filter pass (basic capture, active capture, gap filter, ready rows) asked the
  // client again for the same id. At the 16 ms scheduler floor that is ~6,700
  // native calls per second per tab, and every extra game tab doubles it. Variety
  // cannot change inside one tick, so memoise it and clear at the start of each
  // sweep. Behaviour is unchanged; only the number of native calls drops.
  let varietyMemo=new Map();
  // The sweep resets this cache on every ask, and the ask path runs at the scan
  // cadence. Allocating a fresh Map each time was pure garbage in the game
  // frame; clearing the same instance is semantically identical and free.
  function resetVarietyMemo(){if(varietyMemo.size)varietyMemo.clear();return 0;}
  function tqSkillVariety(id){
    const n=Number(id);
    const hit=varietyMemo.get(n);
    if(hit!==undefined)return hit;
    let value=0;try{value=Number(W._ft?._nY?.ins?.getSkillVariety?.(n)||0);}catch(_){value=0;}
    varietyMemo.set(n,value);
    return value;
  }
  function varietySafe(id){const v=tqSkillVariety(id);return v!==2&&v!==3;}
  function tqSkillThuong(id){
    const n=Number(id);
    if(!Number.isSafeInteger(n)||!PLAYER_BASIC_SET.has(n))return false;
    const variety=tqSkillVariety(n);return variety!==2&&variety!==3;
  }
  function tqThuongRowReady(row,now=Date.now()){
    const id=Number(row?.[0]);
    return tqSkillThuong(id)&&Number.isFinite(Number(row?.[1]))&&Number(row[1])<now;
  }
  // Tuyet Hoc cooldown. The selector row for an active skill is
  // [id, lastCastAt, durationMs] - measured live: 1001..1008 carry 7000, 10000,
  // 13000, 15000, 17000, 24000, 30000, 20000. Those are cooldowns, not
  // animations. `lastCastAt` is NOT usable as a gate here: it is frozen (1007
  // stayed at now-525195 across a 20s window in which 20 casts of 1007 were
  // dispatched) because the sweep bypasses the native dispatch that would
  // advance it, and it reads 0 for skills the client never cast natively. So the
  // row supplies the LENGTH and we keep the timestamp ourselves at commit time.
  // Without this the sweep offered 1007 on every weave slot and the server threw
  // almost all of them away: 154 attempts, 5 hits - one per 30 casts, which is
  // exactly its 30s cooldown against a ~1s weave cycle.
  // Shortest Tuyet Hoc row length this client publishes (observed range is
  // 7000..30000). Used as the cooldown floor when the row stops reporting one.
  const TH_MIN_DUR_MS=7000;
  function thCooldownLeft(id,rows,now){
    let dur=0,last=0;
    for(const row of Array.isArray(rows)?rows:[]){
      if(Number(row?.[0])!==Number(id))continue;
      const due=Number(row?.[1]),len=Number(row?.[2]);
      // row[2] is a duration in ms (measured 7000..30000). A timestamp or any
      // other shape would make castAt+dur unreachable and park that Tuyet Hoc
      // for the rest of the session, so anything outside a sane cooldown window
      // is ignored instead of trusted.
      if(Number.isFinite(len)&&len>0&&len<=120000){dur=len;if(!ST.thRealDur)ST.thRealDur={};ST.thRealDur[Number(id)]=len;}
      // Client row[1] is a dueAt timestamp (castAt+dur), never lastCastAt:
      // selector advances it on native cast. A past due therefore means the
      // cast happened at due-dur; treating due itself as castAt held a TH
      // cast natively (92/07/manual) for a second full cooldown.
      if(Number.isFinite(due)&&due>0&&dur>0)last=Math.max(last,due-dur);
      break;
    }
    const castAt=Math.max(last,Number(ST.thCastAt?.[Number(id)])||0);
    // Fail CLOSED once we know we cast it. A row whose duration the selector no
    // longer publishes (a learned Tuyet Hoc that is not in the current _rtt, or a
    // row carrying len=0) used to return 0 = "always castable", so the same skill
    // was offered again on the very next weave slot and the server dropped it.
    // Live 2026-12-09 (Thien Quan, 304 units): 56 TH asks produced 22 hits, i.e.
    // 34 unconfirmed = 61% refused, with 1008 at 0/3. TH_MIN_DUR_MS can only
    // under-wait a real 7..30s cooldown, never over-wait it, and a skill we have
    // never cast still fails open, so a first cast is never blocked.
    const knownDur=Number(ST.thRealDur?.[Number(id)]||0);
    const durEff=dur>0?dur:(knownDur>0?knownDur:(castAt>0?TH_MIN_DUR_MS:0));
    if(!durEff||!castAt)return 0;
    // Zero-cooldown mode has to own BOTH halves of this gate, not just the rows
    // it writes. `forceThCooldownZero` clears row[2], so `dur` is always 0 while
    // that switch is on and the TH_MIN_DUR_MS floor below becomes the ONLY
    // length this helper knows - i.e. we zero the client timer and then invent a
    // 7 s one of our own. Measured on acc ...946 with the switch on:
    // KVPV_SKILL_PACKAGE_PLAYER.thGate {readyCount:0, minDurMs:7000, thRealDur:null} while
    // every row read [id,~1000,0]; thReadyCount 0 means the sweep had no ult to
    // offer at all. One switch, both halves.
    if(W.KVPV_TH_COOLDOWN_ZERO===true)return 0;
    return Math.max(0,castAt+durEff-now);
  }
  function thReadyGate(rows,now){
    return {castable:id=>thCooldownLeft(id,rows,now)<=0};
  }
  // A Tuyet Hoc the client refuses still burns a whole slot (~1 s of actor time)
  // and deals nothing. Measured on 7272304be5cb in Thien Quan:
  //   1007  27 attempts /  3 hits (23 unconfirmed)
  //   1005  30 attempts /  6 hits (23 unconfirmed)
  //   8005  36 attempts / 24 hits ( 7 unconfirmed)
  // Per attempt that is 5.01B for 1007 and 5.77B for 1005 against 16.94B for
  // 8005: the ults were losing two thirds of their slots to casts that could not
  // land. Range is not the cause - 1003..1007 are all verified at 306 against a
  // 310 goal. The forced zero-cooldown patch (KVPV_TH_COOLDOWN_ZERO) makes our
  // own gate report the ult as ready while the client still holds its real
  // cooldown, so the weave kept spending slots on it.
  // Hold only the id that just failed, for a bounded window, so the slot goes to
  // something that can actually hit. The forced cooldown itself is untouched -
  // this only stops re-offering a skill that just proved it cannot cast.
  // 0 disables it (KVPV_TH_REJECT_BACKOFF_MS); the package sets 4000.
  // Per-id exponential backoff, capped by the cooldown length the CLIENT
  // publishes in row[2] (captured into ST.thRealDur): ramping 4 -> 8 -> 16 ->
  // cap finds the real boundary after a few failures and then asks about once
  // per cooldown. The ramp level resets on a successful cast (commit here,
  // confirmed hit in thSelfHold), so one refusal after a landed ult starts
  // back at the base instead of inheriting the old ceiling.
  function thRejectOff(){return Number(W.KVPV_TH_REJECT_BACKOFF_MS)===0;}
  // Default ON (2026-12-14): do not stamp 0 here. thRejectBaseMs() falls back
  // to 4000 when the knob is unset; an explicit runtime 0 still opts out.
  function thRejectBaseMs(){const n=Number(W.KVPV_TH_REJECT_BACKOFF_MS??2000);return Number.isFinite(n)?Math.max(1000,Math.min(60000,n)):2000;}
  function thRejectCapMs(id){
    const base=thRejectBaseMs(),real=Number(ST.thRealDur?.[Number(id)]||0);
    // Ceiling = the client's own cooldown when it published one, otherwise a
    // generous 30 s. Falling back to `base` here would silently collapse the
    // ramp to a flat floor: Math.min(cap, prev*2) with cap===base stops at the
    // first step, which is exactly the flat 6 s this pass replaced - and worse,
    // because the floor moved 6 s -> 4 s. An unknown duration must widen the
    // ceiling, not narrow it.
    const ceil=real>0?real:30000;
    return Math.max(base,Math.min(60000,ceil));
  }
  function thReject(id,t=Date.now()){
    if(thRejectOff())return;
    const n=Number(id);if(!(n>=1001&&n<=1008))return;
    if(!ST.thRejectAt)ST.thRejectAt={};
    if(!ST.thRejectMs)ST.thRejectMs={};
    if(!ST.thRejectLevel)ST.thRejectLevel={};
    const level=(Number(ST.thRejectLevel[n])||0)+1;
    ST.thRejectLevel[n]=level;
    ST.thRejectMs[n]=Math.min(thRejectCapMs(n),thRejectBaseMs()*2**(level-1));
    ST.thRejectAt[n]=t;
    ST.thRejectHeld=(Number(ST.thRejectHeld)||0)+1;
  }
  function thRejectReset(id){
    const n=Number(id);if(!(n>=1001&&n<=1008))return;
    if(ST.thRejectLevel)ST.thRejectLevel[n]=0;
  }
  function thRejected(id,now=Date.now()){
    if(thRejectOff())return false;
    if(!ST.thRejectAt)return false;
    const n=Number(id),at=Number(ST.thRejectAt[n]||0);
    if(!(at>0))return false;
    return now-at<Number(ST.thRejectMs?.[n]||thRejectBaseMs());
  }
  // Hold a Tuyet Hoc that just LANDED for the cooldown the client itself
  // published, instead of waiting for rejections to teach us the same number.
  // A confirmed hit is proof the skill is castable and that its real cooldown
  // restarted at cast time, so the exact length is already known
  // (ST.thRealDur, captured from row[2] before forceThCooldownZero wiped it).
  // Without this the weave re-offers the ult immediately - our gate says ready
  // because we zeroed the row - and burns 1-3 slots rediscovering the boundary
  // through refused casts. Those are the slots that made 1007 look 3x worse per
  // attempt than 8005.
  // Strictly a no-op when row[2] was never published: guessing a length here
  // would park an ult for a cooldown it may not have.
  function thSelfHold(id,t=Date.now()){
    const n=Number(id);
    if(!(n>=1001&&n<=1008))return false;
    // A confirmed hit resets the reject ramp even when no real duration was
    // published; the hold below is the real cooldown, not a rejection.
    thRejectReset(n);
    if(thRejectOff())return false;
    const real=Number(ST.thRealDur?.[n]||0);
    if(!(real>0))return false;
    if(!ST.thRejectAt)ST.thRejectAt={};
    if(!ST.thRejectMs)ST.thRejectMs={};
    // Anchor at cast time, not hit time: CD runs from the cast, so holding
    // a full CD from the 1012 arrival over-waits by hit latency (0.2-1.3s).
    const castAt=Number(ST.thCastAt?.[n])||0;
    ST.thRejectAt[n]=castAt>0&&castAt<=t?castAt:t;
    ST.thRejectMs[n]=Math.max(thRejectBaseMs(),Math.min(60000,real));
    ST.thSelfHeld=(Number(ST.thSelfHeld)||0)+1;
    return true;
  }
  function tqTuyetHocOwned(row){
    const id=Number(row?.[0]);
    if(!catalogActiveId(id))return false;
    if(id>=3901&&id<=3925||id>=7700&&id<=7799)return false;
    const variety=tqSkillVariety(id);if(variety===2||variety===3)return false;
    // TH pool cfg gate: type1 + scene whitelist when cfg publishes them.
    try{const learned=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills??[];
      const lv=Number(learnedEntry(learned,id)?.[1])||1;
      const cfg=W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(id,lv);
      if(cfg){if(Number(cfg[4])!==1)return false;
        const maps=cfg[17];
        if(Array.isArray(maps)&&maps.length&&!hasMap(maps))return false;}
    }catch(_){}
    return hasRowRef(role().s?._rtt,row,id);
  }
  // Sweep-hot: tqTuyetHocOwned does a learned.find + cfg lookup per row.
  // Owned set only changes with roster/learned ids or scene whitelist.
  let tqLearnedCache=null,tqLearnedSig='';
  function tqLearnedTuyetHocIds(){
    const rows=role().s?._rtt??[];
    const learned=(typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills??(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills??[];
    const sig=scene()+'|'+rowIdsSig(rows)+'|'+(Array.isArray(learned)?rowIdsSig(learned):'');
    if(tqLearnedCache&&sig===tqLearnedSig)return copyList(tqLearnedCache);
    const fromRows=[];for(const row of (Array.isArray(rows)?rows:[]))if(tqTuyetHocOwned(row))fromRows.push(Number(row[0]));
    const fromLearned=[];for(const row of (Array.isArray(learned)?learned:[])){const id=Number(row?.[0]);if(catalogActiveId(id)&&varietySafe(id))fromLearned.push(id);}
    const out=sortedSet(new Set(concatRows(fromRows,fromLearned)));
    tqLearnedCache=out;tqLearnedSig=sig;return copyList(out);
  }
  function tqActiveRowReady(row,now=Date.now()){
    const id=Number(row?.[0]);
    if(!Number.isSafeInteger(id)||tqSkillThuong(id)||isBasic(id))return false;
    const variety=tqSkillVariety(id);if(variety===2||variety===3)return false;
    if(!Number.isFinite(Number(row?.[1]))||Number(row[1])>=now||!candidate(id))return false;
    return hasRowRef(role().s?._rtt,row,id);
  }
  function tqLiveSelection(id){
    const token=ST.tqSelectedNative,now=Date.now();
    return token?.id===Number(id)&&token.targetId===identity(role().c?.target)&&token.scene===scene()&&now-token.at>=0&&now-token.at<=40;
  }
  // Shared by every PvE owner. Skill thường and Tuyệt Học share one ask window.
  function sweepPick(pick,selector,rows,common,mode){
    W.KVPV_SKILL_SWEEP_CALL=true;
    try{return Number(guardedNative(pick,selector,[rows,common,mode]));}
    finally{W.KVPV_SKILL_SWEEP_CALL=false;}
  }
  const gapRetreat={until:0,armed:0,role:null,target:null,sawClose:false,lastMove:0};
  // 8006 is a leap toward the target, so it is incompatible with the fixed
  // 305 standoff. It stays opt-in on the two tower maps; the radial retreat
  // is kept for the manual trial via configureTowerJump({enabled:true}).
  const TOWER_JUMP_SCOPES=Object.freeze(['LINH'+'_LUNG','PHU'+'_VAN']);
  const towerJump={enabled:false,retreatMs:1200};
  const towerJumpScope=__captureESMFunction((()=>towerJump.enabled&&isTowerKind(scopeStatus()?.kind)),"towerJumpScope");
  function gapPoint(entity){const p=entity?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;}
  function gapSelector(role){const key=W._d?._Yct?._Eet;return key?role?.getComponent?.(key):null;}
  function gapMover(role){const key=W._d?._Yct?._zet;return key?role?.getComponent?.(key):null;}
  function gapDistance(){const a=gapPoint(gapRetreat.role),b=gapPoint(gapRetreat.target);return a&&b?Math.hypot(a.x-b.x,a.y-b.y):NaN;}
  function gapSkill(role,skillId){const selector=gapSelector(role),n=Number(skillId);return n>0&&(JUMP_SKILL_SET.has(n)||n===Number(selector?._Let?.[0])||n===Number(selector?._ket?.[0]));}
  function farRetreatGoal(){return farRingBoss()?farRingGoal():310;} // ordinary-map retreat stays 310
  function moveToRing(){
    const a=gapPoint(gapRetreat.role),b=gapPoint(gapRetreat.target),d=gapDistance();
    if(!a||!b||d<1)return false;
    const now=Date.now();if(now-gapRetreat.lastMove<200)return true;
    const mover=gapMover(gapRetreat.role);if(typeof mover?.moveTo!=='function')return false;
    const goal=farRetreatGoal(),x=b.x+(a.x-b.x)*goal/d,y=b.y+(a.y-b.y)*goal/d;
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    mover.moveTo(x,y);gapRetreat.lastMove=now;return true;
  }
  function gapHolding(){
    // A gap retreat can survive a map handoff into a fixed standoff scope.
    // standStill has its own radial controller and its exact-waypoint gate, so
    // keeping the 2.5s gap hold here only suppresses the first casts on the
    // new boss and looks like a freeze.
    if(tqStandStill()){gapRetreat.until=0;return false;}
    if(!gapRetreat.until||Date.now()>gapRetreat.until){gapRetreat.until=0;return false;}
    const d=gapDistance(),goal=farRetreatGoal(),close=farRingBoss()?farRingMin():300;
    if(W.KVPV_MOVE_ATTACK?.allow?.(d,goal)===true){gapRetreat.until=0;W.KVPV_MOVE_ATTACK?.hold?.();return false;}
    if(Number.isFinite(d)&&d<close)gapRetreat.sawClose=true;
    if(Date.now()-gapRetreat.armed<400)return true;
    const settle=farRingBoss()&&!farStandoffOff()?FAR_SETTLE_EPSILON:8;
    if(Number.isFinite(d)&&Math.abs(d-goal)<=settle&&(gapRetreat.sawClose||Date.now()-gapRetreat.armed>700)){gapRetreat.until=0;return false;}
    moveToRing();return true;
  }
  function gapSkillRetreat(role,target,skillId){
    if(tqStandStill())return false;
    if(!gapSkill(role,skillId)||!target)return false;
    const now=Date.now(),tower=towerJumpScope();
    gapRetreat.until=now+(tower?towerJump.retreatMs:2500);
    gapRetreat.armed=now-(tower?1000:0);
    gapRetreat.role=role;gapRetreat.target=target;gapRetreat.sawClose=false;
    // On tower maps start the radial recovery in the same tick as the cast;
    // no 400ms grace period and no 2.5s freeze after the leap.
    if(tower){gapRetreat.lastMove=0;moveToRing();}
    return true;
  }
  W.KVPV_GAP_SKILL_RETREAT=gapSkillRetreat;
  // Compress only the remaining client cooldown shown to the native selector.
  // Original rows are never rewritten and the server still rejects a real CD.
  const nativeCooldown={scale:1};
  function compressedRows(rows,now){
    if(!Array.isArray(rows))return rows;
    const scale=Number(nativeCooldown.scale);
    if(!Number.isFinite(scale)||scale<=0||scale>=1)return rows;
    const out=[];
    for(const row of rows){
      if(!Array.isArray(row)){out.push(row);continue;}
      const due=Number(row[1]);
      if(!Number.isFinite(due)||due<=now){out.push(row);continue;}
      const copy=copyList(row);copy[1]=now+(due-now)*scale;out.push(copy);}
    return out;
  }
  function nativeCooldownStatus(){return {scale:nativeCooldown.scale,divisor:Math.round(1/nativeCooldown.scale)};}
  function configureNativeCooldown(config={}){
    if(config.scale!==undefined&&(!Number.isFinite(Number(config.scale))||Number(config.scale)<0||Number(config.scale)>1))
      throw Error('Native cooldown scale must be 0..1');
    if(config.scale!==undefined)nativeCooldown.scale=Number(config.scale);
    return nativeCooldownStatus();
  }
  W.KVPV_NATIVE_COOLDOWN=Object.freeze({configure:configureNativeCooldown,status:nativeCooldownStatus});
  // Pick the highest verified-damage ready skill on every map. Keep a periodic
  // round-robin turn so procs and variety still get exercised.
  const damageFirst={enabled:true,fairEvery:8};
  function damageFirstStatus(){return {enabled:damageFirst.enabled,fairEvery:damageFirst.fairEvery};}
  function configureDamageFirst(config={}){
    if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('Damage-first.enabled must be a boolean');
    if(config.fairEvery!==undefined&&(!Number.isSafeInteger(config.fairEvery)||config.fairEvery<2||config.fairEvery>64))
      throw Error('Damage-first.fairEvery must be an integer 2..64');
    if(config.enabled!==undefined)damageFirst.enabled=config.enabled;
    if(config.fairEvery!==undefined)damageFirst.fairEvery=config.fairEvery;
    return damageFirstStatus();
  }
  W.KVPV_DAMAGE_FIRST=Object.freeze({configure:configureDamageFirst,status:damageFirstStatus});
  let playerAskDepth=0;
  function guardedNative(native,ctx,args){
    const now=Date.now();
    const reserved=W.KVPV_PLAYER_ASK_OPEN===true;
    if(!reserved&&playerAskDepth===0&&now-Number(W.KVPV_PLAYER_ASK_AT??-Infinity)<askGap())return -1;
    if(!reserved&&playerAskDepth===0)W.KVPV_PLAYER_ASK_AT=now;
    playerAskDepth++;
    try{
      const pass=Array.isArray(args)&&args[2]===1?[compressedRows(args[0],now),compressedRows(args[1],now),args[2]]:args;
      return native.apply(ctx,pass);
    }finally{playerAskDepth--;}
  }
  function formTransformed(){const api=W.KVPV_TRANSFORM10;return api?.isEnabled?.()===true&&api?.transformed?.()===true;}
  function formSkillId(id){return formTransformed()&&W.KVPV_TRANSFORM10?.has?.(Number(id))===true;}
  W.KVPV_FORM_SKILL=formSkillId;
  // Strongest PvE combo: order basic skills by confirmed damage when available,
  // otherwise by the observed single-target preference 8005>8004>8002>8003>8001, then jump 8006.
  // Only READY native basic rows are offered, so a cooling skill never consumes the
  // shared ask window. Tuyet Hoc still receives a forged [id,0,0] copy and
  // never touches its real cooldown row (AGENTS.md combat policy). No cooldown,
  // range, animation or RPC is overridden; selection stays with the native selector.
  // Tunable combo policy. Defaults reflect the strongest observed PvE evidence.
  // configure({cadence,basicOrder,strictChain,...}) is a local, in-memory knob for the current session.
  // strictChain forwards to KVPV_SKILL_CAST_VERIFY: the next sweep stays blocked
  // until the previous cast has a unique server 1012 direct-hit marker.
  // Client config `skill` (713dd4d0b2e842c08da62ddeec872331) column 6 gives the
  // direct damage multiplier: 1008=3.0, 1007=2.5, 1006=2.35, 1005=2.2,
  // 1004=2.05, 1003=1.9, 1002=1.75, 1001=1.6. Single-target bosses therefore
  // favour descending multiplier, not ascending skill id. For multi-target AoE
  // the total (multiplier x targets) differs; configure({thOrder}) can switch.
  const defaultThOrder=SKILL_CATALOG_ACTIVE_ORDER;
  // cadence = basics per Tuyet Hoc slot. This is the single weave frequency: the
  // tower sweep (tqFive path, :4082) reads this number instead of its own
  // literal, so one knob moves both paths.
  // 2026-12-09 user order "ưu tiên tuyệt học hơn": 8 -> 2, i.e. one TH slot per
  // two basics instead of one per eight. When every TH is inside its native
  // cooldown the slot falls back to a basic and the weave stays armed
  // (:2839-2848), so the first TH off cooldown is taken within a tick instead of
  // after another full cadence - the extra slots cost nothing while TH cools.
  const comboPolicy={source:'native',cadence:11,basicOrder:copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER),thOrder:copyList(defaultThOrder),
    // burstThGapMs is the whole reason burst no longer stutters. Burst used to
    // bypass KVPV_TH_POLICY outright, so a fight cast one heavy Tuyet Hoc every
    // ~120 ms (12 zero-cooldown basics at a 10 ms ask floor). That is roughly
    // 8 active animations per second and it stalls the client. Burst keeps the
    // damage-ordered sweep but replaces "no gap" with a wall-clock gap.
    // User chose burst as the package default on every map. It only reorders
    // native-ready Tuyet Hoc rows; thGapMs keeps the old 7-8 TH/s lag away.
    // User order 2026-12-13: cast every 10 ms, so the burst wall-clock floor
    // drops from 1000 ms to 10 ms. The 1000 ms value existed because a burst
    // with no gap at all fired ~8 Tuyet Hoc/s and the client stuttered; that
    // trade-off is now the user's call, and the knob is still live
    // (configure({burst:{thGapMs:200}}), floor 10).
    burstEnabled:true,burstManual:true,burstWindowMs:30000,burstActiveOrder:copyList(defaultThOrder),burstThGapMs:10,
    strictChain:false,chainTimeoutMs:500,chainMaxMisses:2,chainBackoffMs:1500,
    // Jump 8006 leaps toward the target by design and arms the 2.5s ring-return
    // hold, which reads as a freeze after one full basic cycle. Off in the
    // automatic pool everywhere; opt in with configure({jumpInBasic:true}).
    jumpInBasic:towerJumpScope(),
    // Far-ring Bosses additionally require an explicit opt-in because the leap
    // breaks the 310 standoff and can be fatal on high floors.
    farRingJump:towerJumpScope()};

  const burstState={key:'',startedAt:0,endsAt:0,casts:0,thCasts:0,lastThAt:0,thSkips:0,bySkill:Object.create(null)};
  // The burst order helper rebuilds a Map + Set and sorts with a catalog lookup
  // per comparison. It only depends on the ready id set and the burst window, so
  // cache it for the life of one window instead of recomputing on every ask.
  const burstOrderCache={key:'',ids:null};
  // Read-only A/B lab: a run only switches the existing opt-in burst flag and
  // reads combat metrics. It never casts, moves, changes cooldown/range/target
  // or touches proc rows. Runs are kept in memory and capped at 20.
  const burstLab={runs:[],current:null};
  const BURST_LAB_MODES=Object.freeze(['native','burst']);
  const BURST_LAB_LIMIT=20;
  function burstLabEncounter(report,key){
    if(!report)return null;
    if(report.current&&(!key||report.current.key===key))return report.current;
    const completed=Array.isArray(report.completed)?report.completed:[];
    for(let i=completed.length-1;i>=0;i--){if(!key||completed[i]?.key===key)return completed[i];}
    return null;
  }
  function burstLabStatus(){
    return {current:burstLab.current?copyObj(burstLab.current):null,runs:burstLab.runs.length,limit:BURST_LAB_LIMIT};
  }
  function measureStart(label='run',options={}){
    const cfg=options&&typeof options==='object'&&!Array.isArray(options)?options:{};
    const mode=cfg.mode??'burst';
    if(!BURST_LAB_MODES.includes(mode))throw Error('Burst measurement mode must be native or burst');
    const text=String(label??'run').trim().slice(0,40)||'run';
    const windowMs=Number(cfg.windowMs??comboPolicy.burstWindowMs);
    if(!Number.isSafeInteger(windowMs)||windowMs<5000||windowMs>300000)throw Error('Burst measurement windowMs must be an integer 5000..300000');
    configureCombo({burst:{enabled:mode==='burst',windowMs}});
    let encounter=null;
    try{encounter=metrics?.report?.()?.current??null;}catch(_){}
    burstLab.current={label:text,mode,windowMs,startedAt:Date.now(),encounterKey:encounter?.key??null,encounterStartedAt:encounter?.startedAt??null};
    return burstLabStatus();
  }
  function measureStop(){
    const current=burstLab.current;
    if(!current)return null;
    let report=null;
    try{report=metrics?.report?.()??null;}catch(_){}
    const encounter=burstLabEncounter(report,current.encounterKey);
    const window=encounter?combatBurstWindow(encounter,current.windowMs):null;
    const status=comboStatus();
    const lateStartMs=Number.isFinite(Number(encounter?.startedAt))?Math.max(0,current.startedAt-Number(encounter.startedAt)):null;
    const bySkill=[];for(const row of headList(window?.bySkill,16)){
      const id=Number(row?.id);if(Number.isSafeInteger(id))
        bySkill.push({id,casts:Number(row?.casts)||0,hits:Number(row?.hits)||0,matchedDamage:Number(row?.matchedDamage)||0});}
    const run={label:current.label,mode:current.mode,windowMs:current.windowMs,
      encounterKey:current.encounterKey??null,startedAt:current.startedAt,endedAt:Date.now(),
      lateStartMs,complete:window?.complete??false,
      comparable:!!encounter&&(lateStartMs===null||lateStartMs<=1000)&&(window?.complete??false),
      casts:window?.casts??0,matchedDamage:window?.matchedDamage??0,matchedDps:window?.matchedDps??null,
      bySkill,
      burstEnabledAtStop:status.burst30s?.enabled??null,
      note:encounter?null:'Không thấy encounter metrics; phiên đo không so sánh được.'};
    burstLab.runs.push(run);
    if(burstLab.runs.length>BURST_LAB_LIMIT)burstLab.runs.shift();
    burstLab.current=null;
    return run;
  }
  function measurements(){
    return {current:burstLab.current?copyObj(burstLab.current):null,runs:copyList(burstLab.runs),limit:BURST_LAB_LIMIT};
  }
  function recentRuns(runs){const out=[];
    for(const r of tailList(runs,3))out.push({label:r.label,matchedDamage:r.matchedDamage,matchedDps:r.matchedDps,comparable:r.comparable});
    return out;}
  function measureCompare(){
    const groups={native:[],burst:[]};
    for(const run of burstLab.runs)if(groups[run.mode])groups[run.mode].push(run);
    function summarize(mode){
      const runs=groups[mode],usable=[];
      for(const r of runs)if(r.comparable)usable.push(r);
      const best=(arr,key)=>{let top=null;
        for(const r of arr)if(!top||(Number(r[key])||0)>(Number(top[key])||0))top=r;
        return top;};
      const avg=(arr,key)=>{if(!arr.length)return null;let n=0;
        for(const r of arr)n+=Number(r[key])||0;return n/arr.length;};
      const bestDamage=best(usable,'matchedDamage'),bestDps=best(usable,'matchedDps');
      return {mode,runs:runs.length,comparable:usable.length,
        bestMatchedDamage:bestDamage?bestDamage.matchedDamage:0,
        avgMatchedDamage:avg(usable,'matchedDamage'),
        bestMatchedDps:bestDps?bestDps.matchedDps:null,
        avgMatchedDps:avg(usable,'matchedDps'),
        recent:recentRuns(runs)};
    }
    const native=summarize('native'),burst=summarize('burst');
    let comparison=null;
    if(native.comparable&&burst.comparable){
      const damageDelta=burst.bestMatchedDamage-native.bestMatchedDamage;
      const dpsDelta=(burst.bestMatchedDps??0)-(native.bestMatchedDps??0);
      comparison={basis:'best comparable 30s run per mode',
        damageDelta,damageRatio:native.bestMatchedDamage>0?burst.bestMatchedDamage/native.bestMatchedDamage:null,
        dpsDelta,dpsRatio:native.bestMatchedDps>0?(burst.bestMatchedDps??0)/native.bestMatchedDps:null,
        winner:damageDelta>0?'burst':damageDelta<0?'native':'tie'};
    }
    return {native,burst,comparison,note:'Direct matched damage only; both modes must cover a full first-30s window started at encounter start.'};
  }
  function configureCombo(config={}){
    if(config.source!==undefined){
      if(!COMBO_SOURCES.includes(config.source))throw Error('Combo source must be native or custom');
      comboPolicy.source=config.source;
    }
    if(config.cadence!==undefined){
      const value=Number(config.cadence);
      if(!Number.isInteger(value)||value<1||value>60)throw Error('Combo cadence must be an integer 1..60');
      comboPolicy.cadence=value;
    }
    if(config.basicOrder!==undefined){
      if(!Array.isArray(config.basicOrder)||config.basicOrder.length<1||config.basicOrder.length>SKILL_CATALOG_BASIC_IDS.length)
        throw Error('Combo basicOrder must be a non-empty catalog basic id list');
      const normalized=numberIds(config.basicOrder);
      if(!validOrder(normalized,catalogBasicId))
        throw Error('Combo basicOrder must contain unique catalog basic ids');
      comboPolicy.basicOrder=Object.freeze(normalized);
    }
    if(config.thOrder!==undefined){
      if(!Array.isArray(config.thOrder)||config.thOrder.length<1||config.thOrder.length>SKILL_CATALOG_ACTIVE_IDS.length)
        throw Error('Combo thOrder must be a non-empty catalog active id list');
      const normalized=numberIds(config.thOrder);
      if(!validOrder(normalized,catalogActiveId))
        throw Error('Combo thOrder must contain unique catalog active ids');
      comboPolicy.thOrder=Object.freeze(normalized);
    }
    if(config.jumpInBasic!==undefined){
      if(typeof config.jumpInBasic!=='boolean')throw Error('Combo jumpInBasic must be a boolean');
      comboPolicy.jumpInBasic=config.jumpInBasic;
    }
    if(config.farRingJump!==undefined){
      if(typeof config.farRingJump!=='boolean')throw Error('Combo farRingJump must be a boolean');
      comboPolicy.farRingJump=config.farRingJump;
    }
    if(config.burst!==undefined){
      if(!config.burst||typeof config.burst!=='object'||Array.isArray(config.burst))throw Error('Combo burst must be an object');
      if(config.burst.enabled!==undefined){
        if(typeof config.burst.enabled!=='boolean')throw Error('Combo burst.enabled must be a boolean');
        // Installers always pass false; only an explicit console call arms the
        // read-only 30s reorder window. Keep that opt-in through map handoffs.
        comboPolicy.burstEnabled=config.burst.enabled===true;
        comboPolicy.burstManual=comboPolicy.burstEnabled;
      }
      if(config.burst.windowMs!==undefined){
        const value=Number(config.burst.windowMs);
        if(!Number.isSafeInteger(value)||value<5000||value>300000)throw Error('Combo burst.windowMs must be an integer 5000..300000');
        comboPolicy.burstWindowMs=value;
      }
      if(config.burst.activeOrder!==undefined){
        if(!Array.isArray(config.burst.activeOrder)||config.burst.activeOrder.length<1||config.burst.activeOrder.length>SKILL_CATALOG_ACTIVE_IDS.length)
          throw Error('Combo burst.activeOrder must be a non-empty catalog active id list');
        const normalized=numberIds(config.burst.activeOrder);
        if(!validOrder(normalized,catalogActiveId))
          throw Error('Combo burst.activeOrder must contain unique catalog active ids');
        comboPolicy.burstActiveOrder=Object.freeze(normalized);
      }
      if(config.burst.thGapMs!==undefined){
        const value=Number(config.burst.thGapMs);
        if(!Number.isSafeInteger(value)||value<10||value>30000)throw Error('Combo burst.thGapMs must be an integer 10..30000');
        comboPolicy.burstThGapMs=value;
      }
      burstState.key='';burstState.startedAt=0;burstState.endsAt=0;burstState.casts=0;
      burstState.thCasts=0;burstState.lastThAt=0;burstState.thSkips=0;burstState.bySkill=Object.create(null);
      burstOrderCache.key='';burstOrderCache.ids=null;
    }
    const strict={};let strictCount=0;
    if(config.strictChain!==undefined){
      if(typeof config.strictChain!=='boolean')throw Error('Combo strictChain must be a boolean');
      strict.strictChain=config.strictChain;strictCount++;comboPolicy.strictChain=config.strictChain;
    }
    for(const [key,min,max] of [['chainTimeoutMs',100,3000],['chainMaxMisses',1,5],['chainBackoffMs',100,10000]]){
      if(config[key]===undefined)continue;
      const value=Number(config[key]);
      if(!Number.isSafeInteger(value)||value<min||value>max)throw Error('Combo '+key+' must be an integer '+min+'..'+max);
      strict[key]=value;strictCount++;comboPolicy[key]=value;
    }
    if(strictCount>0)W.KVPV_SKILL_CAST_VERIFY?.configureChain?.(strict);
    return comboStatus();
  }
  function towerJumpStatus(){
    return {enabled:towerJump.enabled,retreatMs:towerJump.retreatMs,
      scopes:copyList(TOWER_JUMP_SCOPES),activeScope:towerJumpScope(),
      jumpInBasic:comboPolicy.jumpInBasic,farRingJump:comboPolicy.farRingJump};
  }
  function configureTowerJump(config={}){
    if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('Tower jump.enabled must be a boolean');
    if(config.retreatMs!==undefined&&(!Number.isSafeInteger(config.retreatMs)||config.retreatMs<200||config.retreatMs>2500))
      throw Error('Tower jump.retreatMs must be an integer 200..2500');
    if(config.enabled!==undefined)towerJump.enabled=config.enabled;
    if(config.retreatMs!==undefined)towerJump.retreatMs=config.retreatMs;
    comboPolicy.jumpInBasic=towerJump.enabled;
    comboPolicy.farRingJump=towerJump.enabled;
    return towerJumpStatus();
  }
  function cloakIllusionStatus(){return {enabled:cloakIllusion.enabled,ids:copyList(refreshCloakIllusion())};}
  function configureCloakIllusion(config={}){
    if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('Cloak illusion.enabled must be a boolean');
    if(config.enabled!==undefined)cloakIllusion.enabled=config.enabled;
    return cloakIllusionStatus();
  }
  function bossBurstStatus(){
    const now=Date.now(),metric=combatBurstWindow(metrics?.report?.()?.current,comboPolicy.burstWindowMs);
    return {enabled:comboPolicy.burstEnabled,manual:comboPolicy.burstManual,windowMs:comboPolicy.burstWindowMs,
      active:comboPolicy.burstEnabled===true&&!!burstState.key&&now<burstState.endsAt,startedAt:burstState.startedAt||null,endsAt:burstState.endsAt||null,
      casts:burstState.casts,thCasts:burstState.thCasts,thGapMs:comboPolicy.burstThGapMs,
      thGapLeftMs:burstState.lastThAt?Math.max(0,comboPolicy.burstThGapMs-(now-burstState.lastThAt)):0,
      lastThAt:burstState.lastThAt||null,thSkips:burstState.thSkips,
      matchedDamage:metric?.matchedDamage??0,matchedDps:metric?.matchedDps??null,
      complete:metric?.complete??false,bySkill:metric?.bySkill??[],
      activeOrderTop:headList(comboPolicy.burstActiveOrder,16),
      source:'catalog direct damage multiplier, ready variety-safe active rows only',
      note:'Burst reorders only native-validated ready Tuyet Hoc rows during the first 30s of an encounter. It preserves cooldown, range, target and proc safety; it cannot force a server hit or kill. It is ON by default on every map and survives map handoffs; configure({burst:{enabled:false}}) is the explicit opt-out and automatic installers never re-arm it. thGapMs is the wall-clock floor between two burst actives: the house rule (8 basics + 3s) is replaced by this gap, not removed. Raise it if the client stutters.'};
  }
  function copyBatches(list){const out=[];for(const g of list)
      out.push({...g,readyIds:g.readyIds?.slice(),attempted:g.attempted?.slice(),
        selectorRejected:g.selectorRejected?.slice(),confirmed:g.confirmed?.slice()});
    return out;}
  function skillsRows(ready,occ){const out=[];for(const x of ready)
      out.push({...x,...stats(occ,x.id),verifiedDistance:supportedDistance(occ,x.id),verified:verified(occ,x.id)});
    return out;}
  function measuredRows(map){const out=[];for(const [id,x] of map){
      const gaps=Array.isArray(x.recentGap)?x.recentGap:[];
      const recent=Array.isArray(x.recent)?x.recent:[];
      let sumGap=0,sumDmg=0;
      for(const v of gaps)sumGap+=Number(v)||0;
      for(const v of recent)sumDmg+=Number(v)||0;
      const att=(Number(x.hits)||0)+(Number(x.dodges)||0);
      out.push({id,hits:x.hits,dodges:Number(x.dodges)||0,attempts:att,
        meanDamage:x.hits?x.damage/x.hits:null,
        damagePerAttempt:att?x.damage/att:null,
        meanGapMs:gaps.length?sumGap/gaps.length:null,
        damagePerMs:gaps.length>=3&&sumGap>0?sumDmg/sumGap:null});}
    return out;}
  function recentRows(map){const out=[];for(const [id,x] of map)
      out.push({id,hits:x.hits,recentHits:x.recent?.length??0,recentMeanDamage:apexDamage(x),robustScore:apexRobustDamage(x),critRate:x.critRate??null});
    return out;}
  function idsOf(list){const out=[];for(const x of list)out.push(x.id);return out;}
  function selectorRow(s,id){for(const rows of [s?._rtt,s?._wet])
      if(Array.isArray(rows))for(const x of rows)if(Number(x?.[0])===id)return x;
    return undefined;}
  function gapsMs(){const out=[];for(let i=1;i<ST.thHitAt.length;i++)out.push(ST.thHitAt[i]-ST.thHitAt[i-1]);return out;}
  function copyById(src){const out={};for(const k in src)out[k]=copyObj(src[k]);return out;}
  function copyRows(list){const out=[];for(const x of list)out.push(copyObj(x));return out;}
  function holySeen(){const out={};
    for(const id in nativeOrderState.holy.seen){const rec=nativeOrderState.holy.seen[id];
      out[id]={count:rec.count,firstAt:rec.firstAt,lastAt:rec.lastAt,scene:rec.scene,rowAt:rec.rowAt};}
    return out;}
  function comboStatus(){return {source:comboPolicy.source,cadence:comboPolicy.cadence,askGapMs:askGap(),selection:'damage_first',
    askChain:{tries:ST.askTries,firstHit:ST.askFirstHit,fallbacks:ST.askFallbacks,misses:ST.askMisses,
      hitRatePct:ST.askTries>0?Math.round(ST.askFirstHit*1000/ST.askTries)/10:null,
      thCooldownSkips:ST.thCooldownSkips,thCooldownBasicFills:ST.thCooldownBasicFills??0,thAnimationSkips:ST.thAnimationSkips??0,thBasicFirstSkips:ST.thBasicFirstSkips??0,towerBasicFirst:CFG.towerBasicFirst!==false,thCastAt:copyObj(ST.thCastAt),extraHits:ST.extraHits,
      sweepFellBack:ST.sweepFellBack??0,thValuePromotions:ST.thValuePromotions??0,
      note:'Fallback chain tries up to 5 ready candidates per ask so a native rejection no longer wastes the slot. thCooldownSkips counts episodes where the armed weave found every Tuyet Hoc inside its native cooldown (one per episode, not per ask, because the weave is now held armed while the pool is empty); thCastAt is the per-skill stamp the sweep keeps for them. extraHits counts second damage numbers (shens component, 2-hit Tuyet Hoc) credited to the cast that already matched.'},
    basicOrder:copyList(comboPolicy.basicOrder),jumpSkillIds:copyList(JUMP_SKILL_IDS),thOrder:copyList(comboPolicy.thOrder),burst30s:bossBurstStatus(),burstLab:burstLabStatus(),
    jump:{inBasic:comboPolicy.jumpInBasic===true,jumpSkips:ST.jumpInBasicSkips,
      note:towerJumpScope()?'8006 is enabled for Linh Lung / Phu Van; radial retreat starts immediately':'8006 is off in the automatic basic pool, including both tower maps, so a leap cannot break the fixed 305 standoff. configureTowerJump({enabled:true}) opts back in.'},
    farRing:{active:farRingBoss(),standoffEnabled:!farStandoffOff(),goal:farRingGoal(),min:farRingMin(),max:farRingMax(),settleEpsilon:FAR_SETTLE_EPSILON,tqGoalExact:true,tqGoalEpsilon:TQ_GOAL_EPSILON,tqCastBand:TQ_CAST_BAND,jumpAllowed:comboPolicy.farRingJump===true,jumpSkips:ST.farRingJumpSkips},
    catalog:{meta:SKILL_CATALOG_META,basicCount:SKILL_CATALOG_BASIC_IDS.length,activeCount:SKILL_CATALOG_ACTIVE_IDS.length,
      excludedCount:SKILL_CATALOG_EXCLUDED_IDS.length,basicIds:copyList(SKILL_CATALOG_BASIC_IDS),activeIds:copyList(SKILL_CATALOG_ACTIVE_IDS),
      playerZeroMsBasicIds:copyList(SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS),bossZeroMsBasicIds:copyList(BOSS_ZERO_MS_BASIC_IDS),
      note:'8001-8005 and 8007-8009 are player 0ms basics; 8006 is a 10s jump. 8016-8020 are boss-only 0ms rows and are never cast by the player controller.'},
    nativeBase:{basic:copyList(nativeOrderState.basic),th:copyList(nativeOrderState.th),at:nativeOrderState.at,scene:nativeOrderState.scene,fallback:nativeOrderState.fallback},
    nativeHoly:{parents:copyList(nativeOrderState.holy.parents),children:copyList(nativeOrderState.holy.children),at:nativeOrderState.holy.at,count:nativeOrderState.holy.count,
      transform:nativeOrderState.holy.transform,
      seen:holySeen()},
    holyProcTag:holyTagStatus(),
    strictChain:comboPolicy.strictChain,chainTimeoutMs:comboPolicy.chainTimeoutMs,
    chainMaxMisses:comboPolicy.chainMaxMisses,chainBackoffMs:comboPolicy.chainBackoffMs,
    chain:W.KVPV_SKILL_CAST_VERIFY?.chainStatus?.()??{enabled:false,available:false},
    holyRelicProcs:{parentIds:copyList(HOLY_RELIC_PROC.parentIds),childIds:copyList(HOLY_RELIC_PROC.childIds),
      childVariety:HOLY_RELIC_PROC.childVariety,excludedFromCombo:HOLY_RELIC_PROC.excludedFromCombo,
      nativeMayDisplay:HOLY_RELIC_PROC.nativeMayDisplay,reason:HOLY_RELIC_PROC.reason},
    useReadyRowsOnly:true,nativeCooldownPreserved:true,nativeRangePreserved:true,nativeSelectorOnly:true,
    note:'source native keeps the runtime _rtt/_wet order as fallback and tunes only within each group by verified damage; an empty capture marks fallback but keeps the last known native order. source custom restores the configured basicOrder/thOrder fallback. Jump 8006 stays last in native mode until ready and re-enters the 310 ring. Strict chain waits for unique server damage proof and lowers DPS; it cannot force a server hit. Burst30s reorders native-validated ready active rows by catalog damage and replaces the "8 basics + 3s" house rule with burstThGapMs (default 1500 ms) so the client keeps up; it never changes cooldown, range, target or proc safety. Thanh Trang proc children 3022/3032 stay outside the manual combo.'};}
  let comboCaptureSig='';
  function comboCaptureRows(selector){
    resetVarietyMemo();
    if(comboPolicy.source!=='native')return false;
    const active=Array.isArray(selector?._rtt)?selector._rtt:[];
    const common=Array.isArray(selector?._wet)?selector._wet:[];
    // Every ask rebuilt the roster/holy telemetry from the same native rows.
    // The capture only depends on the row id sequence, scene and transform
    // state; an identical signature means identical telemetry (holy proc
    // appearance changes the id sequence), so just refresh the timestamp.
    const sig=scene()+'/'+(formTransformed()?1:0)+'/'+
      rowIdsSig(active)+'|'+
      rowIdsSig(common)+'|'+
      Number(selector?._Let?.[0]||0)+','+Number(selector?._ket?.[0]||0);
    if(sig===comboCaptureSig){nativeOrderState.at=Date.now();return !nativeOrderState.fallback;}
    comboCaptureSig=sig;
    const varietyAllowed=varietySafe;
    const tuyet=id=>catalogActiveId(id)&&varietyAllowed(id);
    const thuong=id=>catalogBasicId(id)&&varietyAllowed(id);
    const gapIds=gapIdsOf(selector);
    // Keep the raw native order in telemetry; finishBasicOrder() only applies
    // when this order is consumed as a combo fallback.
    const basic=nativeIdsFromRows(concatRows(active,common),id=>thuong(id)&&!gapIds.has(id));
    const th=nativeIdsFromRows(active,tuyet);
    const empty=basic.length===0&&th.length===0;
    // A controller may capture during a selector transition with no usable
    // rows. Mark fallback but keep the last known native order so one empty
    // tick cannot wipe the dashboard/A-B telemetry for every map.
    if(!empty||(nativeOrderState.basic.length===0&&nativeOrderState.th.length===0)){
      nativeOrderState.basic=basic;nativeOrderState.th=th;
    }
    const nowCapture=Date.now(),sceneNow=scene(),rawRows=concatRows(active,common);
    const previousChildren=new Set(nativeOrderState.holy.children);
    const holyChildren=[],holyParents=[];
    for(const child of HOLY_RELIC_PROC.childIds){
      const row=rowById(rawRows,child);
      if(!row)continue;
      holyChildren.push(child);
      const seen=nativeOrderState.holy.seen[child]||{count:0,firstAt:nowCapture,lastAt:0,scene:sceneNow,rowAt:0};
      if(!previousChildren.has(child)){
        seen.count++;nativeOrderState.holy.count++;seen.lastAt=nowCapture;seen.scene=sceneNow;seen.rowAt=Number(row[1]);
      }
      nativeOrderState.holy.seen[child]=seen;
    }
    for(const parent of HOLY_RELIC_PROC.parentIds)
      if(hasRowId(rawRows,parent))holyParents.push(parent);
    nativeOrderState.holy.children=holyChildren;
    nativeOrderState.holy.parents=holyParents;
    nativeOrderState.holy.transform=formTransformed();
    if(holyChildren.length)nativeOrderState.holy.at=nowCapture;
    nativeOrderState.at=nowCapture;
    nativeOrderState.scene=sceneNow;
    nativeOrderState.fallback=empty;
    return !empty;
  }
  function comboFallbackOrder(group,nativeIds){
    const ids=[];for(const v of (Array.isArray(nativeIds)?nativeIds:[])){const id=Number(v);if(Number.isSafeInteger(id))ids.push(id);}
    if(comboPolicy.source==='native'&&ids.length)return group==='th'?copyList(ids):finishBasicOrder(ids);
    return copyList(group==='th'?comboPolicy.thOrder:comboPolicy.basicOrder);
  }
  function holyTagPosition(o){
    const p=o?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);
    return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
  }
  function holyProcTagObserve(){
    if(!holyTagState.active)return null;
    const now=Date.now();
    if(now>holyTagState.expiresAt){cancelHolyProcTag('expired');return null;}
    const waiting=reason=>{if(holyTagState.goal===null)holyTagState.reason=reason;};
    const r=role(),a=holyTagPosition(r.a),target=r.c?.target,b=holyTagPosition(target);
    if(!a){waiting('waiting_actor');return null;}
    if(!target){waiting('waiting_target');return null;}
    if(!b){waiting('waiting_positions');return null;}
    const distance=Math.hypot(a.x-b.x,a.y-b.y);
    return holyProcTagGoal(distance);
  }
  function holyTagStatus(){
    // The controller ring and 310 keeper are gated by scope/target/mover state.
    // Status polling is the neutral heartbeat that can still acquire the first
    // distance sample, so an active tag never sits at goal:null forever.
    if(holyTagState.active)holyProcTagObserve();
    return {enabled:holyTagState.enabled,active:holyTagState.active,
      goal:Number.isFinite(holyTagState.goal)?holyTagState.goal:null,attempts:holyTagState.attempts,
      casts:holyTagState.casts,lastAt:holyTagState.lastCastAt,cooldownMs:holyTagState.cooldownMs,
      timeoutMs:holyTagState.timeoutMs,minGoal:holyTagState.minGoal,step:holyTagState.step,
      samples:holyTagState.samples,lastDistance:Number.isFinite(holyTagState.lastDistance)?holyTagState.lastDistance:null,
      lastSampleAt:holyTagState.lastSampleAt,reason:holyTagState.reason};
  }
  function cancelHolyProcTag(reason='cancelled'){
    holyTagState.active=false;holyTagState.goal=null;holyTagState.reason=reason;
    return holyTagStatus();
  }
  function configureHolyProcTag(config={}){
    if(!config||typeof config!=='object')throw Error('Holy proc tag config must be an object');
    if(typeof config.enabled==='boolean')holyTagState.enabled=config.enabled;
    for(const [key,min,max] of [['cooldownMs',1000,300000],['timeoutMs',1000,60000],['minGoal',30,500],['step',10,200]]){
      if(config[key]===undefined)continue;
      const value=Number(config[key]);
      if(!Number.isSafeInteger(value)||value<min||value>max)throw Error('Holy proc tag '+key+' must be an integer '+min+'..'+max);
      holyTagState[key]=value;
    }
    if(holyTagState.enabled===false)cancelHolyProcTag('disabled');
    return holyTagStatus();
  }
  function requestHolyProcTag(){
    const now=Date.now();
    if(!holyTagState.enabled){holyTagState.reason='disabled';return holyTagStatus();}
    if(now-holyTagState.lastCastAt<holyTagState.cooldownMs){holyTagState.reason='cooldown';return holyTagStatus();}
    holyTagState.active=true;holyTagState.goal=null;holyTagState.requestedAt=now;
    holyTagState.expiresAt=now+holyTagState.timeoutMs;holyTagState.attempts++;
    holyTagState.samples=0;holyTagState.lastDistance=null;holyTagState.lastSampleAt=0;
    holyTagState.reason='waiting_distance_sample';
    return holyTagStatus();
  }
  function holyProcTagGoal(current){
    // Abigail 2026-12-16: 305 only on the three far rings. The opt-in Holy
    // proc approach remains available on ordinary maps, never as a far-ring
    // exception that walks the actor inside 305.
    if(farRingBoss()&&!farStandoffOff()){if(holyTagState.active)cancelHolyProcTag('far_ring_305_only');return null;}
    if(!holyTagState.active)return null;
    const now=Date.now();
    if(now>holyTagState.expiresAt){cancelHolyProcTag('expired');return null;}
    const distance=Number(current);
    if(!Number.isFinite(distance)||distance<=0)return null;
    holyTagState.lastDistance=distance;holyTagState.lastSampleAt=now;holyTagState.samples++;
    if(holyTagState.goal===null){
      const next=distance-holyTagState.step;
      holyTagState.goal=next>=holyTagState.minGoal?next:Math.min(distance,holyTagState.minGoal);
      holyTagState.reason='approach';
    }
    return holyTagState.goal;
  }
  function holyProcTagCast(){
    if(!holyTagState.active)return false;
    holyTagState.active=false;holyTagState.goal=null;holyTagState.casts++;
    holyTagState.lastCastAt=Date.now();holyTagState.reason='tagged';return true;
  }
  function resetNativeHoly(){
    nativeOrderState.holy={parents:[],children:[],seen:{},at:0,count:0,transform:formTransformed()};
    return comboStatus().nativeHoly;
  }
  W.KVPV_COMBO_POLICY=Object.freeze({configure:configureCombo,status:comboStatus,
    // Drift/burst gates only need cadence + burst30s; full status copies
    // catalog id arrays and ask-chain telemetry.
    statusLite:()=>({cadence:comboPolicy.cadence,burst30s:bossBurstStatus()}),configureTowerJump,towerJumpStatus,fallbackOrder:comboFallbackOrder,burstOrder:bossBurstActiveOrder,captureRows:comboCaptureRows,resetNativeHoly,
    configureHolyProcTag,requestHolyProcTag,cancelHolyProcTag,holyProcTagGoal,holyProcTagObserve,holyProcTagCast,
    measureStart,measureStop,measurements,measureCompare,
    catalog:SKILL_CATALOG_API,isBasicSkill:catalogBasicId,isActiveSkill:catalogActiveId,isComboSkill:catalogComboId});
  W.KVPV_CLOAK_ILLUSION_SKILLS=Object.freeze({configure:configureCloakIllusion,status:cloakIllusionStatus});

  function nativeIdsFromRows(rows,filter){
    const out=[],seen=new Set();
    for(const row of Array.isArray(rows)?rows:[]){
      const id=Number(row?.[0]);
      if(filter(id)&&!seen.has(id)){seen.add(id);out.push(id);}
    }
    return out;
  }
  function orderByBase(ids,base){
    const rank=rankMapOf(base);
    return copyList(ids).sort((a,b)=>(rank.get(Number(a))??1e6)-(rank.get(Number(b))??1e6)||Number(a)-Number(b));
  }
  function hasRowId(rows,id){if(Array.isArray(rows))
    for(const row of rows)if(Number(row?.[0])===id)return true;return false;}
  function hasRowRef(rows,row,id){if(Array.isArray(rows))
    for(const item of rows)if(item===row||Number(item?.[0])===id)return true;return false;}
  function validOrder(ids,pred){const seen=new Set();
    for(const id of ids){if(!pred(id)||seen.has(id))return false;seen.add(id);}return true;}
  function rowById(rows,id){if(Array.isArray(rows))
    for(const row of rows)if(Number(row?.[0])===id)return row;return undefined;}
  function hasSkillId(list,id){if(Array.isArray(list))
    for(const x of list)if(Number(x?.id)===id)return true;return false;}
  function hasMap(maps){if(Array.isArray(maps)){const sc=Number(scene());
    for(const m of maps)if(Number(m)===sc)return true;}return false;}
  function hasId(list,id){if(Array.isArray(list))
    for(const v of list)if(v===id)return true;return false;}
  function indexOfId(list,id){if(Array.isArray(list))
    for(let i=0;i<list.length;i++)if(list[i]===id)return i;return -1;}
  function concatRows(a,b){const out=[];
    if(Array.isArray(a))for(const v of a)out.push(v);
    if(Array.isArray(b))for(const v of b)out.push(v);return out;}
  function rotate(list,offset){const out=[],n=list.length;
    if(!n)return out;const at=((offset%n)+n)%n;
    for(let i=0;i<n;i++)out.push(list[(at+i)%n]);return out;}
  function copyList(list){const out=[];
    if(list&&typeof list[Symbol.iterator]==='function')
      for(const v of list)out.push(v);return out;}
  function headList(list,n){const out=[];if(Array.isArray(list))
    for(let i=0;i<list.length&&i<n;i++)out.push(list[i]);return out;}
  function tailList(list,n){const out=[];if(Array.isArray(list))
    for(let i=Math.max(0,list.length-n);i<list.length;i++)out.push(list[i]);return out;}
  function reverseList(list){const out=[];if(Array.isArray(list))
    for(let i=list.length-1;i>=0;i--)out.push(list[i]);return out;}
  function sortNum(list){return list.sort((a,b)=>a-b);}
  function copyObj(obj){const out={};
    if(obj&&typeof obj==='object')for(const k in obj)out[k]=obj[k];return out;}
  function mergeObj(a,b){const out=copyObj(a);
    if(b&&typeof b==='object')for(const k in b)out[k]=b[k];return out;}
  function filterRows(rows,pred){if(!Array.isArray(rows))return rows;
    const out=[];for(const row of rows)if(pred(row))out.push(row);return out;}
  function headFirst(head,list){const out=[head];for(const id of list)if(id!==head)out.push(id);return out;}
  function withoutJump(ids){const out=[];for(const id of ids)if(Number(id)!==8006)out.push(id);return out;}
  function finishBasicOrder(ids){
    if(comboPolicy.source!=='native'||!hasId(ids,8006))return ids;
    const out=withoutJump(ids);out.push(8006);return out;
  }
  function comboBasicOrder(ids,readyRows,nativeBase){
    const evidence=thGap?.measured instanceof Map?thGap.measured:null;
    const nativeFallback=Array.isArray(nativeBase)&&nativeBase.length?nativeBase:null;
    const order=nativeFallback&&comboPolicy.source==='native'?nativeFallback:(Array.isArray(comboPolicy.basicOrder)?comboPolicy.basicOrder:basicSolo4100Prior);
    const sumOf=list=>{let sum=0;for(const v of list)sum+=Number(v)||0;return sum;};
    const rateOf=row=>{
      const gaps=Array.isArray(row?.recentGap)?row.recentGap:null;
      const recent=Array.isArray(row?.recent)?row.recent:null;
      if(!gaps||!recent||gaps.length<3||recent.length<3)return null;
      const sumGap=sumOf(gaps),sumDmg=sumOf(recent);
      return sumGap>0&&sumDmg>0?sumDmg/sumGap:null;
    };
    // Pool-level scale: mean per-hit damage of the basics that actually landed.
    // It is the base of the catalog prior for skills with few or no samples, so a
    // cold skill is assumed average-for-this-pool instead of free or worthless.
    // The denominator is ATTEMPTS (hits + dodges), not landed hits. `hits` only
    // counts positive damage events, so damage/hits scored a skill the Boss
    // dodges often exactly like one that always lands - the ranking never paid
    // for evasion. Measured on 8005: 98 hits against 43 damage-0 dodge events,
    // i.e. 30% of its casts dealt nothing while the average said otherwise.
    // The comment on the objective below has always said "damage per cast"; this
    // makes the arithmetic match it.
    const attemptsOf=row=>(Number(row?.hits)||0)+(Number(row?.dodges)||0);
    let unitSum=0,unitN=0,totalHits=0;
    for(const id of ids){
      const row=evidence?.get?.(Number(id));
      const h=attemptsOf(row);
      totalHits+=h;
      if(h>0&&Number(row?.damage)>0){unitSum+=Number(row.damage)/h;unitN++;}
    }
    const unit=unitN>0?unitSum/unitN:0;
    const n0=BASIC_UCB.pseudoHits;
    const score=id=>{
      const row=evidence?.get?.(Number(id));
      const n=attemptsOf(row);
      // No pool evidence at all: behave exactly like the previous code, i.e. the
      // static/native catalog order. Nothing changes before the first hit lands.
      if(!(unit>0)){
        const fallback=indexOfId(order,Number(id));
        return {rank:0,score:0,tie:0,fallback:fallback<0?999:fallback};
      }
      // Objective is damage per cast (one cast occupies one ask slot), shrunk
      // toward the catalog prior by n0 pseudo-hits, plus a decaying exploration
      // bonus. Unmeasured skills stay reachable so there is no cold-start
      // deadlock, but they lose to any skill proven to hit harder.
      const prior=unit*(Number(catalogDamage(Number(id)))||1);
      const mean=(Number(row?.damage||0)+n0*prior)/(n+n0);
      const bonus=BASIC_UCB.explore*Math.max(mean,prior)*Math.sqrt(Math.log(totalHits+2)/(n+n0+1));
      return {rank:1,score:mean+bonus,tie:rateOf(row)??0,fallback:0};
    };
    const ranked=finishBasicOrder(copyList(ids).sort((a,b)=>{
      const sa=score(a),sb=score(b);
      if(sa.rank!==sb.rank)return sb.rank-sa.rank;
      if(sa.rank>0&&sa.score!==sb.score)return sb.score-sa.score;
      if(sa.rank>0&&sa.tie!==sb.tie)return sb.tie-sa.tie;
      return sa.fallback-sb.fallback||Number(a)-Number(b);
    }));
    try{
      const nowMs=Date.now();
      if(W.KVPV_LEARNING&&nowMs-learningShadow.at>=5000&&ranked.length){
        learningShadow.at=nowMs;
        for(const id of ids){
          const row=evidence?.get?.(Number(id)),att=attemptsOf(row),dmg=Number(row?.damage)||0;
          const prev=learningShadow.seen.get(Number(id))||{att:0,dmg:0};
          const dAtt=att-prev.att,dDmg=dmg-prev.dmg;
          learningShadow.seen.set(Number(id),{att,dmg});
          if(dAtt>0&&dDmg>=0){W.KVPV_LEARNING.observe({domain:'skill',context:'basic',arm:String(id),reward:dDmg/dAtt,confirmed:true});
            const mapId=W.KVPV_LEARNING.perception?.()?.mapId;
            if(Number.isFinite(Number(mapId)))W.KVPV_LEARNING.observe({domain:'skill',context:'basic:map'+mapId,arm:String(id),reward:dDmg/dAtt,confirmed:true});}
        }
        W.KVPV_LEARNING.shadowCompare('skill','basic',String(ranked[0]),ids.map(String));
      }
    }catch(_){}
    return ranked;
  }
  function comboReadyRows(ids,active,common,now){
    const seen=new Set(),unique=[];
    for(const rows of [active,common])if(Array.isArray(rows))for(const row of rows){
      const id=Number(row?.[0]);
      if(!ids.includes(id)||seen.has(id))continue;
      if(!((towerJumpScope()&&id===8006)||(Number.isFinite(Number(row?.[1]))&&Number(row[1])<now)))continue;
      seen.add(id);unique.push([id,Number(row[1])]);}
    return new Map(unique);
  }
  // Target-HP gate (logic đợt 3): do not spend a Tuyet Hoc (7-30s real
  // cooldown) on a target a basic can finish. Config lives in the skill
  // package (50-companion-combat SKILL_PACKAGE.hpGate, read here exactly like
  // rotation); window.KVPV_HP_GATE overrides it live, e.g.
  // KVPV_HP_GATE={enabled:false} or {hpPct:8,holdCapMs:5000}.
  // Two triggers, either one holds the TH slot and the basic branch casts
  // instead (weave stays armed, so the ult is delayed, never dropped):
  //  - basic_kills: remaining HP <= conservative basic estimate x factor.
  //    The estimate is the WEAKEST ready basic's measured landed damage
  //    (apexRobustDamage, hits>=2) scaled by its landing rate, and it is
  //    only trusted when EVERY ready basic is measured - the rotation may
  //    cast any of them, so one unmeasured row voids the estimate.
  //  - hp_pct: no trusted estimate (or it does not cover the kill) but the
  //    target is at/below hpPct of max HP.
  // The hold is capped per target (holdCapMs from the first low-HP ask on
  // that target identity+occ): past the cap the TH casts even if the target
  // is still alive, so a wrong estimate can never park an ult. A target
  // switch or HP rising back above the trigger re-arms a fresh cap. No
  // basic ready / no TH ready / no readable target HP = gate inert, the
  // sweep behaves exactly as before (TH-first weave untouched at high HP).
  const HP_GATE_DEFAULTS=Object.freeze({enabled:true,hpPct:5,holdCapMs:1200,basicKillFactor:0.9,companionStrongCdMs:10000});
  function hpGateConfig(){
    const pkg=W.KVPV_SKILL_PACKAGE?.hpGate,over=W.KVPV_HP_GATE;
    const src={...HP_GATE_DEFAULTS,...(pkg&&typeof pkg==='object'?pkg:null),...(over&&typeof over==='object'?over:null)};
    const num=(v,d,lo,hi)=>{const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;};
    return {enabled:src.enabled!==false,hpPct:num(src.hpPct,5,0,50),holdCapMs:num(src.holdCapMs,1200,0,30000),
      basicKillFactor:num(src.basicKillFactor,0.9,0.1,2),companionStrongCdMs:num(src.companionStrongCdMs,10000,0,120000)};
  }
  // Pure decision, exposed on KVPV_SKILL_PACKAGE_PLAYER for offline tests/diagnosis.
  function hpGateDecide(cfg,input){
    const cur=Number(input?.hpCur),max=Number(input?.hpMax),est=Number(input?.basicEst),
      heldMs=Math.max(0,Number(input?.heldMs)||0);
    if(!cfg||cfg.enabled!==true)return {hold:false,reason:'disabled'};
    if(!(cur>0)||!(max>0))return {hold:false,reason:'no_hp'};
    if(heldMs>=cfg.holdCapMs)return {hold:false,reason:'hold_cap'};
    if(est>0&&cur<=est*cfg.basicKillFactor)return {hold:true,reason:'basic_kills'};
    if(!(est>0)&&cur/max*100<=cfg.hpPct)return {hold:true,reason:'hp_pct'};
    return {hold:false,reason:'hp_high'};
  }
  function hpGateBasicEst(orderedBasic){
    if(!orderedBasic?.length)return 0;
    let est=Infinity;
    for(const id of orderedBasic){
      const row=thGap?.measured?.get?.(Number(id));
      if(!(Number(row?.hits)>=2))return 0;
      const mean=Number(apexRobustDamage(row))||0;
      if(!(mean>0))return 0;
      const att=Number(row.hits)+(Number(row.dodges)||0);
      est=Math.min(est,mean*(att>0?Number(row.hits)/att:1));
    }
    return Number.isFinite(est)?est:0;
  }
  const hpGateState={key:'',since:0,holding:false,wasHolding:false,capCounted:false,
    holds:0,capReleases:0,reason:'idle',hpPct:null,basicEst:0};
  function hpGateHold(now,orderedBasic,sweepPool){
    hpGateState.holding=false;
    if(!sweepPool.length||!orderedBasic.length){
      hpGateState.key='';hpGateState.wasHolding=false;hpGateState.reason='no_pool';return false;
    }
    const target=role().c?.target;
    const hp=prop(target,'hp'),cur=Array.isArray(hp)?Number(hp[0]):NaN,max=Array.isArray(hp)?Number(hp[1]):NaN;
    const key=target?identity(target)+'/'+String(prop(target,'occ')??''):'';
    if(!key||!(cur>0)||!(max>0)){
      hpGateState.key='';hpGateState.wasHolding=false;hpGateState.reason='no_target_hp';hpGateState.hpPct=null;return false;
    }
    if(hpGateState.key!==key){hpGateState.key=key;hpGateState.since=now;hpGateState.capCounted=false;hpGateState.wasHolding=false;}
    const est=hpGateBasicEst(orderedBasic);
    const d=hpGateDecide(hpGateConfig(),{hpCur:cur,hpMax:max,basicEst:est,heldMs:now-hpGateState.since});
    hpGateState.hpPct=Math.round(cur/max*1000)/10;hpGateState.basicEst=est;hpGateState.reason=d.reason;
    if(d.hold){
      if(!hpGateState.wasHolding)hpGateState.holds++;
      hpGateState.wasHolding=true;hpGateState.holding=true;return true;
    }
    hpGateState.wasHolding=false;
    if(d.reason==='hold_cap'&&!hpGateState.capCounted){hpGateState.capReleases++;hpGateState.capCounted=true;}
    // HP back above the trigger (heal/new phase): the next dip on this same
    // target gets a fresh cap instead of inheriting an expired one.
    if(d.reason==='hp_high'){hpGateState.since=now;hpGateState.capCounted=false;}
    return false;
  }
  function hpGateStatus(){
    return {...hpGateConfig(),holding:hpGateState.holding,reason:hpGateState.reason,
      targetHpPct:hpGateState.hpPct,basicEst:hpGateState.basicEst,
      holds:hpGateState.holds,capReleases:hpGateState.capReleases,
      heldMs:hpGateState.key?Math.max(0,Date.now()-hpGateState.since):0};
  }
  function mapSkillSweep(selector,pace,nativePick,options){
    const now=Date.now();
    // Latency probe: attribute the time since the previous ask to whichever guard
    // blocked this one, so a 2.5s retreat hold or a strict-chain wait shows up as
    // lost time instead of being invisible. Capped at 200ms per sample so one
    // long pause (page load, tab switch) cannot dominate the totals. Read-only:
    // no branch below behaves differently because of it.
    const dt=basicLatency.lastAskAt>0?Math.min(now-basicLatency.lastAskAt,200):0;
    basicLatency.lastAskAt=now;
    if(gapHolding()){basicLatency.gapHoldMs+=dt;return -1;}
    // strictChain is for heavy Tuyet Hoc confirmations. A pending basic token
    // (or the profile's strictChain:true) must not stall the zero-ms basic
    // cycle; basic casts reset the chain instead of arming it below.
    const chainPendingId=Number(W.KVPV_SKILL_CAST_VERIFY?.chainStatus?.().pending?.id||0);
    if(!catalogBasicId(chainPendingId)&&W.KVPV_SKILL_CAST_VERIFY?.chainGate?.()===true){basicLatency.chainHoldMs+=dt;return -1;}
    if(!selector||!pace)return -1;
    const pick=typeof nativePick==='function'?nativePick:(typeof selector._f7t==='function'?selector._f7t.bind(selector):null);
    if(!pick)return -1;
    resetVarietyMemo();
    // Capture raw native rows before every early return. Ma Than transform mode
    // uses a different selector model, but Holy Relic procs can still be observed
    // from the base _rtt/_wet rows and must appear in dashboard telemetry.
    comboCaptureRows(selector);
    if(formTransformed()){
      if(pace.pending&&formSkillId(pace.pending.id)&&now-pace.pending.at<=askDedupe())return pace.pending.id;
      if(now-Number(W.KVPV_PLAYER_ASK_AT??-Infinity)<askGap())return -1;
      const model=W._Ba?._s3?._ZJ?.ins?.getTransformingSkills?.();
      const variety=tqSkillVariety;
      const rows=[];
      for(const list of [model?.skills,model?.comSkills])if(Array.isArray(list))
        for(const row of list)if(formSkillId(row?.[0])&&variety(row?.[0])!==2&&variety(row?.[0])!==3)rows.push(row);
      if(!rows.length)return -1;
      const id=Number(sweepPick(pick,selector,rows,[],2));
      if(!formSkillId(id))return -1;
      pace.pending={id,at:now};
      return id;
    }
    // Tuyet Hoc animation wait (user order 2026-12-09): once an ult of ours was
    // committed, the next ask - ult OR basic - is held until the pose really
    // ends (`c._jh.isPlaying` false), not for a fixed window. Holding only the
    // ult was not enough: a basic cast in between also reports isPlaying, so the
    // pose never finished and the ult sat behind a stream of basics. Nothing is
    // cast during the wait, so isPlaying can only reflect our ult.
    // Bounded by thAnimMaxMs so a stuck flag can never freeze combat: past the
    // cap the ask is released and the native cooldown gate still governs the ult.
    if(thAnimHolding(now,role().c))return -1;
    // A pending id the caller never committed used to be replayed forever:/r/n    // askDedupeMs 0 keeps returning it, mapSkillSweepCommit() rejects it once
    // its 40ms window has passed, and no new pick is ever made - the sweep
    // looks alive (askTries rising) while nothing is dispatched. Drop it past
    // the cast TTL so the next ask picks again.
    if(pace.pending&&now-Number(pace.pending.at||0)>Math.min(500,Math.max(40,Number(CFG.castTtlMs)||3500)))pace.pending=null;
    if(pace.pending&&now-pace.pending.at<=askDedupe()){
      // A queued id must never hold a ready ult back (user order 2026-12-09:
      // "tuyet hoc phai dam bao day du trong slot, basic chi phu them"). A
      // queued Tuyet Hoc is always replayed; a queued basic is replayed only
      // while its own gap has not elapsed, otherwise it is dropped so this ask
      // can pick again.
      if(isTuyetHocSkill(Number(pace.pending.id))||now-Number(ST.lastBasicCastAt||0)>=basicAskGap())return pace.pending.id;
      pace.pending=null;
    }
    // The basic gap is NOT enforced here any more. It sat at the ask entry and
    // read ST.thReadyCount from the previous ask, so a Tuyet Hoc coming off
    // cooldown could be held back by up to the full gap and the ult competed
    // with the filler it is supposed to replace. It is now applied inside the
    // basic branch below, after this tick's Tuyet Hoc pool is resolved.
    const variety=tqSkillVariety;
    const varietyAllowed=id=>variety(id)!==2&&variety(id)!==3;
    // Tower package: player basic order rotates here too; Tuyet Hoc stays on
    // and the jump remains gated by towerJump below.
    const towerBasic=towerBasicScope();
    const tuyet=id=>catalogActiveId(id)&&varietyAllowed(id);
    const thuongId=id=>catalogBasicId(id)&&varietyAllowed(id)&&(!towerBasic||TOWER_BASIC_SET.has(Number(id)));
    const active=Array.isArray(selector._rtt)?selector._rtt:[];
    const common=Array.isArray(selector._wet)?selector._wet:[];
    const learned=W._vX?.ins?.skills??(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills??[];
    // 2026-12-14 final order: the package owns the roster. Without this the
    // native rows still offered nine basics (8007/8008/8009/8006 included) and
    // the entire catalog as ults, so "5 + 8" was only a comment. Filter BEFORE
    // ranking; every candidate still goes through the native selector, so this
    // narrows the offer list and never forces a cast.
    const rotation=W.KVPV_SKILL_PACKAGE?.rotation;
    const rotStrict=rotation?.strict===true;
    const rotBasic=rotStrict&&Array.isArray(rotation.basicIds)?numberIds(rotation.basicIds):null;
    const rotTh=rotStrict&&Array.isArray(rotation.thIds)?numberIds(rotation.thIds):null;
    const rotBasicSet=rotBasic?new Set(rotBasic):null,rotThSet=rotTh?new Set(rotTh):null;
    const thOrder=Array.isArray(comboPolicy.thOrder)?comboPolicy.thOrder:defaultThOrder;
    const tuyetRot=id=>tuyet(id)&&(!rotThSet||rotThSet.has(id));
    const nativeThIds=nativeIdsFromRows(active,tuyetRot);
    const learnedThIds=nativeIdsFromRows(learned,tuyetRot);
    const thBase=rotTh||(comboPolicy.source==='native'&&nativeThIds.length?nativeThIds:thOrder);
    const thIds=orderByBase(dedupeConcat(nativeThIds,learnedThIds),thBase);
    // STRICT used to gate only selectSkill(). fastCast() asks this sweep
    // directly, so the highest-damage skill still shared turns with every
    // other Tuyet Hoc. Prefer the locked skill; while calibration is still
    // scanning (boss waves reset its proof before 2 hits), prefer the skill
    // with the best observed mean damage on this target instead. Keep the
    // other native-ready ids as fallback so cooldown never wastes the slot.
    // Cooldown/range/target/RPC selection stays native.
    let preferredTh=0;
    const tqThMode=tianQuanThMode();
    // Ranked once per selector invocation. The preferred-slot pick below and the
    // fallback weave both need the same ranking, and nothing between them mutates
    // calibration, so a second rank+sort was pure duplicated work on every ask.
    const ucbRank=thUcbRank(thIds);
    thLearningShadow(ucbRank);
    if(tqThMode){
      if(ST.mode==='STRICT'&&thCalibration.autoLocked&&Number(thCalibration.skillId)>0)preferredTh=Number(thCalibration.skillId);
      else{
        // SCAN exists to measure the roster, and `complete` needs every row to
        // reach minHits or maxUnconfirmed. Starting every slot at thIds[0] meant
        // rows 2..8 never received a single attempt, so the scan could never
        // finish and the bot kept re-casting the one skill that never confirmed
        // (measured: 1008 attempts 195 / hits 0, 1007..1001 all 0/0). Lead with
        // the first row that still lacks evidence — but only while NOTHING has
        // landed yet. Calibration rows reset with every boss wave, so exploring
        // unconditionally would re-explore forever and never concentrate fire on
        // the skill that actually hits. As soon as one row has a confirmed hit,
        // fall through to the damage ranking below and exploit it.
        let anyHit=false;for(const id of thIds)if(Number(calibRow(id)?.hits)>0){anyHit=true;break;}
        if(ST.mode==='SCAN'&&!anyHit){
          for(const id of thIds){
            const m=calibRow(id);
            if(!m||(m.hits<thCalibration.minHitsPerSkill&&m.unconfirmed<thAttemptBudget())){preferredTh=id;break;}
          }
        }
        if(!preferredTh){const occ=Number(ST.targetOcc);if(occ>0){
          const best=ucbRank[0];if(best&&best.score>0)preferredTh=best.id;
        }}
      }
    }
    // preferredTh only wins the FIRST slot. Once it is on cooldown the pool fell
    // back to native row order, so the rest of the weave slots went to the lowest
    // id no matter what had actually landed. Measured on one STRICT Tian Quan wave:
    // 1001 47 attempts, 1002 38, 1003 28, 1004 26, 1005 22, 1008 19, and the
    // locked 1006 only 17 - i.e. the exact reverse of what the evidence said.
    // Rank the fallback by UCB (damage per attempt + bounded exploration), so a
    // strong but under-sampled skill still gets a few slots and a row that spent
    // its attempt budget without a hit drops to the tail.
    ST.thColdTail=0;const thRanked=[];let hasPreferred=false;
    for(const r of ucbRank){if(r.dead)ST.thColdTail++;thRanked.push(r.id);if(r.id===preferredTh)hasPreferred=true;}
    let sweepIds=thRanked;
    if(preferredTh>0&&hasPreferred){sweepIds=[preferredTh];
      for(const id of thRanked)if(id!==preferredTh)sweepIds.push(id);}
    pace.burstKey=null;
    // The native jump/sprint selector rows mark 8006 too; keep it eligible as
    // the configured combo jump while still excluding any other native gap skill.
    const gapIds=gapIdsOf(selector);
    const nativeBasicIds=nativeIdsFromRows(concatRows(active,common),id=>thuongId(id)&&!gapIds.has(id)&&(!rotBasicSet||rotBasicSet.has(id)));
    const thuongIds=copyList(nativeBasicIds);
    const baseBasic=rotBasic||(comboPolicy.source==='native'&&nativeBasicIds.length?nativeBasicIds:comboPolicy.basicOrder);
    const readyBasic=comboReadyRows(thuongIds,active,common,now);
    const readyIds=[];for(const id of readyBasic.keys())readyIds.push(id);
    // A controller that owns per-target evidence may supply its own ranking.
    // It only reorders already-ready native rows; the shared policy/native order
    // remains the fallback and every candidate is still validated by the native selector.
    let orderedBasic=CFG.basicNativeOrder===true
      // Native order (user order 2026-12-07): rotate exactly like the client does
      // when the tool is off. baseBasic is the native row order, so the walk goes
      // 8005 -> 8007 -> 8008 -> ... instead of being re-sorted by measured damage.
      // One exception, added 2026-12-08 for the max-damage request: a skill that
      // measured harder than the native head takes the first slot, and only that
      // slot. The rest of the walk stays native, so the rotation still reads like
      // the client's own order. With no evidence (every skill below hits>=2) the
      // promoted head is native[0] and the list is byte-identical to before, so
      // this can never make the rotation worse than plain native order.
      ? (()=>{const rank=new Map();for(const id of baseBasic){const n=Number(id);if(!rank.has(n))rank.set(n,rank.size);}
          const native=copyList(readyIds).sort((a,b)=>{const ia=rank.has(a)?rank.get(a):999,ib=rank.has(b)?rank.get(b):999;return ia-ib||a-b;});
          const ranked=comboBasicOrder(readyIds,readyBasic,baseBasic);
          // Only a skill with real hits may displace the native head. The bandit's
          // optimism toward unmeasured skills is for ordering the full-damage
          // path, not for reordering the native walk on a prior alone.
          // Taking only ranked[0] deadlocked the whole damage bias: the prior is
          // highest for the biggest multiplier, so an unmeasured 8005 outranked
          // every measured skill, the hits>=2 guard rejected it, list[0] stayed
          // unmeasured, topMean read 0 and `dominant` below stayed false - plain
          // round-robin forever, and the skill never got a slot that would have
          // produced the missing evidence (measured: account 53b37981, 11481
          // casts, dominantBasicPicks 0 while the same build biased 13:1 on the
          // other account). Take the first ranked skill that actually has hits,
          // so an unmeasured head cannot block a measured one. With no measured
          // skill at all the result is null and the walk is byte-identical.
          let head=null;for(const id of ranked)
            if(Number(thGap?.measured?.get?.(Number(id))?.hits)>=2){head=id;break;}
          return finishBasicOrder(head!=null&&Number(head)!==Number(native[0])&&hasId(native,head)
            ?headFirst(head,native):native);})()
      : typeof options?.rankBasic==='function'
      ? (()=>{const custom=options.rankBasic(copyList(readyIds),readyBasic,(a,b)=>{
          const pair=comboBasicOrder([Number(a),Number(b)],readyBasic,baseBasic);
          return indexOfId(pair,Number(a))-indexOfId(pair,Number(b));
        });
        const seen=new Set(),unique=[];
        for(const value of Array.isArray(custom)?custom:[]) {
          const id=Number(value);
          if(readyBasic.has(id)&&!seen.has(id)){seen.add(id);unique.push(id);}
        }
        for(const id of readyIds)if(!seen.has(id)){seen.add(id);unique.push(id);}
        return finishBasicOrder(unique);})()
      : comboBasicOrder(readyIds,readyBasic,baseBasic);
    // One full basic cycle used to end on 8006. The leap arms the 2.5s
    // KVPV_GAP_SKILL_RETREAT hold, which stalls every ask while walking back to
    // 310. Keep the combo continuous by leaving the jump out of the automatic
    // pool; configure({jumpInBasic:true}) opts back in for manual play.
    if(comboPolicy.jumpInBasic!==true&&!farRingBoss()&&hasId(orderedBasic,8006)){
      orderedBasic=withoutJump(orderedBasic);
      ST.jumpInBasicSkips++;
    }
    // Far-ring Bosses: 8006 is a leap toward the target, so offering it would
    // trade the 310 standoff for a jump into one-shot range. Drop it from the
    // basic pool there. Re-enable with configure({farRingJump:true}).
    if(farRingBoss()&&(comboPolicy.farRingJump!==true||tqStandStill())&&hasId(orderedBasic,8006)){
      orderedBasic=withoutJump(orderedBasic);
      ST.farRingJumpSkips++;
    }
    // Diagnostics for "it only casts 8005": if the ready pool collapses to one
    // row the rotation has nothing to rotate. Exposed as status().basicPool.
    ST.basicPool=copyList(orderedBasic);
    // A basic the native selector refused sits out its 1 s backoff so the 1 ms
    // ask cadence cannot re-offer the same rejected skill a thousand times a
    // second. If every candidate is held the holds are dropped instead: a
    // backoff must never be the reason the actor stops casting.
    if(basicRetry.hold.size&&orderedBasic.length){
      const kept=[];for(const id of orderedBasic)if(!basicHeld(id))kept.push(id);
      if(kept.length){basicRetry.skips+=orderedBasic.length-kept.length;orderedBasic=kept;}
      else{basicRetry.hold.clear();}
    }
    const basicStreak=Number(pace.basicStreak)||0;
    const cadence=Math.max(1,Number(pace.cadence)||comboPolicy.cadence||12);
    const thPolicy=W.KVPV_TH_POLICY;
    const thAllowed=!thPolicy||thPolicy.allow?.(now)===true;
    // Exposed in status(): with the package policy at basicStreak 0 this must
    // stay true, i.e. the policy itself never withholds a Tuyet Hoc.
    ST.thPolicyAllowed=thAllowed;
    if(thAllowed)pace.burstHold=false;
    if(!thAllowed&&sweepIds.length&&pace.weave===true){
      pace.weave=false;pace.cdBlocked=false;thPolicy?.skip?.();
    }
    // Tuyet Hoc has to honour the native cooldown. The sweep asks with a forged
    // [id,0,0] row, so the native selector accepted any id and the cast went
    // straight into a cooldown the client never records (see thCooldownLeft:
    // the row carries the length, we keep the stamp). Measured on one Tian Quan
    // wave before this gate: 1007 landed 5 hits out of 154 attempts, i.e. one
    // per 30 casts - exactly its 30s cooldown against a ~1s weave cycle. Offer
    // only skills that are off cooldown; when every TH is cooling the sweep
    // stands down for this slot and the basic branch below casts instead.
    // pace.weave is held armed by that branch (it used to be cleared), so the
    // first TH to come back is taken within a tick instead of after another
    // full cadence of basics.
    const thRows=concatRows(active,common);
    const thGate=thReadyGate(thRows,now);
    const sweepPool=[];for(const id of sweepIds)if(thGate.castable(id)&&!thRejected(id,now))sweepPool.push(id);
    // Read by the ask gate above so a ready ult is never held by the basic gap.
    ST.thReadyCount=sweepPool.length;
    // When every ult is cooling, remember exactly when the first one comes back.
    // The 500ms basic gap then ends at that instant instead of running its full
    // window, so "uu tien xa truoc" still holds while basics are being paced.
    if(!sweepPool.length&&sweepIds.length){
      let soon=Infinity;
      for(const id of sweepIds){const left=thCooldownLeft(id,thRows,now);if(left>0&&left<soon)soon=left;}
      ST.thNextReadyAt=Number.isFinite(soon)?now+soon:0;
    }else ST.thNextReadyAt=0;
    // Count one blocked episode, not one tick. The weave is now held armed while
    // the pool is empty (see the basic branch), so the gate is re-checked on
    // every ask and a per-tick counter would inflate by three orders of
    // magnitude and stop meaning anything.
    if(!sweepPool.length&&sweepIds.length&&pace.weave===true&&!pace.cdBlocked){ST.thCooldownSkips++;pace.cdBlocked=true;}
    // Tuyet Hoc must not be asked again while its own pose is still playing
    // (user order 2026-12-07). Gating every TH ask on animationPlaying() starved
    // the whole branch instead: a basic cast also reports isPlaying, and basics
    // are continuous, so the actor looked busy almost every tick. Measured with
    // that gate: 191 basic casts and exactly 1 Tuyet Hoc cast. Only the TH we
    // just cast may hold the next TH ask back, and only for a bounded window.
    const actorBusy=animationPlaying(role().c);
    const thHold=actorBusy&&Number(ST.lastThCastAt)>0&&now-Number(ST.lastThCastAt)<Math.max(0,Number(CFG.thAnimGuardMs)||400);
    if(thHold&&pace.weave===true&&sweepPool.length)ST.thAnimationSkips=(Number(ST.thAnimationSkips)||0)+1;
    // Slot arbitration by measured damage per cast. The weave hands Tuyet Hoc one
    // slot every `cadence` basics (comboPolicy.cadence, 6 since 2026-12-10,
    // i.e. the `basicStreak+1>=cadence` gate fires after five normal casts)
    // regardless of what either side is worth, so
    // a ready 1008 (catalog 3.0) can sit while a 0.45 basic takes the slot. Both
    // sides report absolute damage from the same 1012 events, so the numbers are
    // directly comparable. When the best ready TH has measured at least 1.5x the
    // head basic per cast, take the TH slot now; otherwise the cadence still
    // governs. With no evidence on either side this is exactly the old behaviour.
    // 2026-12-09: both sides are now "damage per landed hit x landing rate".
    // calibRow counts only landed hits, so a Tuyet Hoc the Boss dodges half the
    // time used to look exactly as good as one that always lands; the basic side
    // already scaled by hits/(hits+dodges) inside meanFor but not here, so the
    // comparison was biased in favour of the long-cooldown skill. The 1.5x
    // threshold itself is untouched: with no dodges recorded both values are
    // identical to before.
    const thSlotValue=(()=>{
      if(!sweepPool.length)return 0;
      const id=Number(sweepPool[0]),m=calibRow(id);
      if(!(Number(m?.hits)>0))return 0;
      const att=Number(m.hits)+(Number(cosmic.thMeasured.get(id)?.dodges)||0);
      return (Number(m.damage)/Number(m.hits))*(att>0?Number(m.hits)/att:1);
    })();
    const basicSlotValue=(()=>{
      const id=orderedBasic.length?Number(orderedBasic[0]):0;
      const row=id>0?thGap?.measured?.get?.(id):null;
      if(!(Number(row?.hits)>=2))return 0;
      const att=Number(row.hits)+(Number(row.dodges)||0);
      return (Number(apexRobustDamage(row))||0)*(att>0?Number(row.hits)/att:1);
    })();
    // 2026-12-14 final order: strict 1-basic/1-ult alternation. The measured
    // worth promotion used to let a strong ult take extra consecutive slots and
    // break the pattern, so the package can pin it off.
    const strictAlt=W.KVPV_SKILL_PACKAGE?.rotation?.strict===true;
    const thWorthSlot=!strictAlt&&thSlotValue>0&&basicSlotValue>0&&thSlotValue>=basicSlotValue*3;
    if(thWorthSlot&&pace.weave!==true)ST.thValuePromotions=(Number(ST.thValuePromotions)||0)+1;
    // User order 2026-12-09: "Tuyet Hoc phai uu tien xa truoc". With
    // skillPriority==='tuyet_hoc_first' (set by KVPV_SKILL_PACKAGE) a castable TH
    // used to take the slot on every single ask, ahead of the weave cadence.
    // 2026-12-10 user order "phai xen lan skill thuong": that short-circuit is the
    // same defect the tower path had - with TH cooldown forced to zero sweepPool
    // is never empty, so this controller cast nothing but ults and the basic
    // branch only ran on a native rejection. Priority now means "the ult opens
    // the cycle and is never charged the basic gap" (the gap lives in the basic
    // branch below, which this branch precedes), while the cadence decides how
    // many basics run between two ults. `!orderedBasic.length` keeps the ult as
    // the filler when no basic is castable, so this cannot idle the actor.
    const thFirst=skillPriority==='tuyet_hoc_first';
    // HP gate: a held ult yields this slot to a basic (branch below) and the
    // weave stays armed, so the TH fires on the first ask after the target
    // dies, switches, heals, or the hold cap expires.
    const hpHold=hpGateHold(now,orderedBasic,sweepPool);
    const sweep=sweepPool.length>0&&thAllowed&&!thHold&&!hpHold&&
      ((thFirst?basicStreak+1>=cadence:pace.weave===true)||!orderedBasic.length||thWorthSlot);
    // One ask used to try exactly one candidate: if the native selector rejected
    // it, the whole 10ms slot was wasted. Walk a short fallback chain instead so
    // a rejected top pick still lands a real cast in the same slot.
    const ASK_TRIES=5;
    let id=-1,tries=0;
    // One ask window must cover the whole fallback chain: the shared ask gate
    // lives inside guardedNative and would otherwise reject attempt #2.
    const askOpenBefore=W.KVPV_PLAYER_ASK_OPEN;
    W.KVPV_PLAYER_ASK_OPEN=true;W.KVPV_PLAYER_ASK_AT=now;
    try{
      if(sweep){
        // The basic branch below walks from the head so the damage ordering is
        // actually used; this branch did not. A rotating cursor over thIds threw
        // the native order away the same way, and the fallback chain never
        // rescued it because the native selector accepts the first candidate
        // (measured askChain: firstHit 100%, fallbacks 0). In Tian Quan that
        // meant casting the native-order 2nd/3rd active most of the time while
        // the top one sat ready. Start at the head whenever Tian Quan owns the
        // ordering; the scan path keeps rotating so measurement still covers
        // every skill.
        const list=sweepPool,start=preferredTh>0||tqThMode?0:Number(pace.cursor||0)%list.length;
        for(let i=0;i<list.length&&tries<ASK_TRIES;i++){
          const chosen=list[(start+i)%list.length];tries++;
          const got=Number(sweepPick(pick,selector,[[chosen,0,0]],[],1));
          if(got===chosen){id=chosen;pace.cursor=preferredTh>0||tqThMode?0:(start+i+1)%list.length;break;}
          // Native selector refused a due Tuyet Hoc: bounded per-id backoff so
          // the next weave slot goes to a basic/other ult instead of re-asking
          // the same refused id every tick.
          thReject(chosen,now);
        }
        if(id<0){
          // A ready TH the native selector refuses used to cost the whole slot.
          // Retry the head basic inline instead: a rejected TH must never be the
          // reason the actor stops casting. The basic branch cannot run from here
          // because the two are if/else, so the fallback is done locally.
          const fb=orderedBasic.length?Number(orderedBasic[0]):0;
          if(fb>0&&Number(sweepPick(pick,selector,[[fb,readyBasic.get(fb),0]],[],1))===fb){
            id=fb;tries++;ST.sweepFellBack=(Number(ST.sweepFellBack)||0)+1;
          }
        }
        if(id<0){ST.askMisses++;pace.pending=null;return -1;}
        pace.basicStreak=0;
        pace.weave=!orderedBasic.length;
        pace.cdBlocked=false;
      }else if(orderedBasic.length){
        // Filler pace, applied only when this tick really is a basic tick: the
        // ult branch above already had its chance, so a ready Tuyet Hoc is
        // never charged this gap. A refused basic does not restart it either -
        // lastBasicCastAt is stamped on commit only (mapSkillSweepCommit).
        // Count the suppression. This is the one gate that can silently cap the
        // best damage source in the bundle (8005 measured 16.94B per attempt,
        // 67% confirm) and until now nothing said whether the 500 ms floor was
        // ever the binding constraint or just a number nobody dared lower. A
        // silent skip is unprovable - same mistake as the far-ring health gate.
        if(now-Number(ST.lastBasicCastAt||0)<basicAskGap()){ST.basicGapSkips=(Number(ST.basicGapSkips)||0)+1;pace.pending=null;return -1;}
        basicSlotSat.ready++;
        basicSlotSat.poolSum+=orderedBasic.length;
        if(orderedBasic.length>1)basicSlotSat.choice++;
        // orderedBasic is filtered to ready rows and ranked by measured damage,
        // but it used to be walked from index 0 every ask. pace.basicCursor was
        // written and never read, so 8005 (highest multiplier) won forever once
        // it had two hits and the rest of the normal kit starved. Start from the
        // stored cursor: ranking still resolves the first slot, while every
        // following cast advances to the next ready basic. The fallback chain
        // still covers a native rejection.
        const list=orderedBasic;
        // Damage bias. Measured on Phu Van: 8005 lands 28.1B/hit against 8001
        // 10.4B, 8004 12.8B, 8003 10.0B and 8002 9.0B, so an even round-robin
        // spends most of its slots on skills worth a third as much. It now takes
        // the head on every ask, with a periodic fair slot so the rotation never
        // collapses onto one skill.
        // The old gate required the head to be 1.8x the runner-up before biasing
        // at all; below that it silently fell back to equal round-robin and gave
        // a 12.8B skill exactly as many slots as a 28.1B one. Any measured
        // advantage now takes the head, which is what "head on every ask" above
        // always meant. Equal or unmeasured stays round-robin, so noise cannot
        // lock the rotation onto a skill that only looks better for two hits.
        // Evasion-aware: apexRobustDamage is the magnitude of a LANDED hit, so
        // it has to be scaled by the landing rate before skills are compared.
        // Without this the bias could lock onto a skill whose hits are big but
        // which the Boss dodges a third of the time, while a slightly smaller
        // skill that always connects dealt more per cast.
        const meanFor=id=>{const row=thGap?.measured?.get?.(Number(id));if(!(Number(row?.hits)>=2))return 0;
          const att=(Number(row.hits)||0)+(Number(row.dodges)||0);
          return (Number(apexRobustDamage(row))||0)*(att>0?Number(row.hits)/att:1);},
          topMean=meanFor(list[0]),
          secondMean=list.length>1?meanFor(list[1]):0,
          dominant=topMean>0&&topMean>secondMean;
        // basicBiasEvery is the switch: 0 means plain round-robin and must stay
        // 0. `Number(x)||1` turned a configured 0 into 1, so the bias silently
        // re-armed itself as soon as one basic was measured 1.8x the next and the
        // rotation collapsed onto 8005 a few seconds into the fight.
        const biasCfg=Math.max(0,Math.floor(Number(CFG.basicBiasEvery)||0));
        const biasEvery=dominant&&biasCfg>0?biasCfg:0;
        ST.basicBiasSlot=(Number(ST.basicBiasSlot)||0)+1;
        const fairEvery=biasEvery>0?Math.max(0,Math.floor(Number(CFG.basicFairEvery)||0)):0;
        // Discovery costs a cast, and under the cast-rate cap a cast is the scarce
        // resource: damage/s = casts/s x damage per cast, so a slot spent on the
        // runner-up is 20e9 of measured damage thrown away. Measured 2026-12-09
        // (regime "slots", choicePct 100, reject 0): 38 fair casts bought nothing -
        // 8003 still had zero hits. Pay for discovery only while some ready skill
        // still has no evidence (hits<2), then drop to a slow 1-in-60 re-check so a
        // changed target can still re-rank without paying 1-in-12 forever.
        const fairSlot=fairEvery>0&&ST.basicBiasSlot%fairEvery===0;
        let unmeasuredRows=0;
        if(fairSlot)for(let i=0;i<list.length;i++){
          if(!(Number(thGap?.measured?.get?.(Number(list[i]))?.hits)>=2))unmeasuredRows++;
        }
        const fairTurn=fairSlot&&(unmeasuredRows>0||ST.basicBiasSlot%60===0);
        const biased=biasEvery>0&&!fairTurn;
        // ST.dominantBasicPicks is not in the ST literal, so `++` on it produced
        // NaN on the first biased pick and every counter afterwards read null.
        // The rotation was correct; only the diagnostic lied.
        if(biased)ST.dominantBasicPicks=(Number(ST.dominantBasicPicks)||0)+1;
        else if(fairTurn)ST.fairBasicPicks=(Number(ST.fairBasicPicks)||0)+1;
        // The fair slot is the only slot spent on discovery, and it used to always
        // take index 1 - the known runner-up - so the rest of the kit could never
        // be re-ranked. Measured 2026-12-09 with 8005 dominant at 73 hits: 8003 and
        // 8004 sat frozen at one hit each and stayed at score null forever. Walk the
        // unmeasured rows first (hits<2), but move the cursor past whatever this turn
        // picked: pinning the first unmeasured row re-tried the same rejected skill on
        // every fair turn (measured: 8003 stayed at 0 hits while the turn fell through
        // to 8001). Once every row has evidence the cursor keeps rotating, so all
        // rows stay freshly sampled instead of only the runner-up.
        let fairIndex=-1;
        if(fairTurn){
          const from=(Number(ST.basicFairCursor)||0)%list.length;
          for(let i=0;i<list.length;i++){
            const idx=(from+i)%list.length;
            if(!(Number(thGap?.measured?.get?.(Number(list[idx]))?.hits)>=2)){fairIndex=idx;break;}
          }
          if(fairIndex<0)fairIndex=from;
          ST.basicFairCursor=(fairIndex+1)%list.length;
        }
        const start=biased?0:fairTurn?fairIndex:((Number(pace.basicCursor)||0)%list.length+list.length)%list.length;
        for(let i=0;i<list.length&&tries<ASK_TRIES;i++){
          const chosen=list[(start+i)%list.length];tries++;
          const got=Number(sweepPick(pick,selector,[[chosen,readyBasic.get(chosen),0]],[],1));
          if(got===chosen){id=chosen;pace.basicCursor=(start+i+1)%list.length;break;}
          // The selector refused this basic: hold it for the retry window
          // instead of offering it again on the next 1 ms tick.
          holdBasic(chosen,'native_rejected');
        }
        if(id<0){basicSlotSat.reject++;ST.askMisses++;pace.pending=null;return -1;}
        basicSlotSat.cast++;
        const next=basicStreak+1;
        if(pace.weave===true&&sweepIds.length&&(!sweepPool.length||hpHold)){
          // No Tuyet Hoc is castable, so this slot is a basic - and the cursor
          // above already advanced it. Count the fills so "basic keeps rotating
          // during TH cooldown" is a measured fact, not a comment.
          ST.thCooldownBasicFills=(Number(ST.thCooldownBasicFills)||0)+1;
          // The weave is armed but every Tuyet Hoc is inside its native cooldown.
          // Resetting the streak here cleared the armed flag and pushed the retry
          // a full cadence away, so a skill coming back mid-block sat ready for
          // up to 8 basics (~0.9s measured on Phu Van). Hold the flag instead:
          // the next ask re-checks the cooldown gate, the first one back takes it
          // within a tick, and this branch still casts a basic in the same slot,
          // so nothing is lost while waiting. This replaces lowering cadence.
          pace.basicStreak=basicStreak;
          pace.weave=true;
        }else{
          pace.basicStreak=next>=cadence?0:next;
          pace.weave=sweepIds.length>0&&next>=cadence;
          pace.cdBlocked=false;
        }
      }else{basicSlotSat.empty++;pace.pending=null;return -1;}
    }finally{W.KVPV_PLAYER_ASK_OPEN=askOpenBefore;}
    ST.askTries+=tries;
    if(tries>1)ST.askFallbacks++;else ST.askFirstHit++;
    // Inter-cast gap: the floor is the cast animation, so a mean well above the
    // minimum is time the actor could have cast and did not. Bounded to 5s so a
    // pause between fights cannot skew the mean.
    if(basicLatency.lastCastAt>0){
      const g=now-basicLatency.lastCastAt;
      if(g>0&&g<=5000){
        basicLatency.castGapMs+=g;basicLatency.castGapN++;
        if(!basicLatency.castGapMin||g<basicLatency.castGapMin)basicLatency.castGapMin=g;
      }
    }
    basicLatency.lastCastAt=now;
    pace.pending={id,at:now};
    return id;
  }
  // Tuyet Hoc animation hold, provisional until the cast is real.
  // Commit stamps the hold BEFORE the caller dispatches combat(), so a
  // caller that bails after commit (target changed, cast threw, wrapper
  // blocked) used to freeze every later ask for up to thAnimMaxMs (2.5 s)
  // behind a pose that never started. The stamp is now provisional: it is
  // confirmed by an actual dispatch (combat wrapper record, caller
  // KVPV_MAP_SKILL_SWEEP_CASTED) or a matched TH hit, released at once by
  // KVPV_MAP_SKILL_SWEEP_ABORT when the caller knows nothing was sent, and
  // auto-released after thAnimGuardMs when neither happens. A confirmed
  // hold keeps the old behaviour exactly: wait for the pose to end, capped
  // by thAnimMaxMs. The cooldown stamp at commit is NOT provisional (it is
  // the anti-spam gate); only an explicit abort rolls it back, because
  // abort means provably no dispatch. Reject-before-commit never stamps
  // anything and still goes through thReject() backoff.
  // Client skill_effect[13] cast lock (wall-clock ms): 1001-1003 1000,
  // 1004 1100, 1005/1006 1200, 1007 1267, 1008 2000. A confirmed pose hold
  // never needs to outlive its own lock, even if isPlaying sticks.
  const TH_ANIM_LOCK_MS=Object.freeze({1001:1000,1002:1000,1003:1000,1004:1100,1005:1200,1006:1200,1007:1267,1008:2000});
  function thAnimCapMs(id){const cap=Math.max(0,Number(CFG.thAnimMaxMs)||2000);const lock=Number(TH_ANIM_LOCK_MS[Number(id??ST.thAnimId)]||0);return lock>0?Math.min(cap,lock):cap;}
  function thAnimConfirmBoundMs(){return Math.min(thAnimCapMs(),Math.max(0,Number(CFG.thAnimGuardMs)||400));}
  function thAnimConfirm(id){
    if(ST.thAnimAt>0&&Number(ST.thAnimId)===Number(id))ST.thAnimConfirmed=true;
  }
  function thAnimClear(){
    ST.thAnimAt=0;ST.thAnimId=0;ST.thAnimConfirmed=false;ST.thAnimPrev=null;
  }
  function thAnimHolding(now,combat){
    if(!(ST.thAnimAt>0))return false;
    const waited=now-Number(ST.thAnimAt),cap=thAnimCapMs(ST.thAnimId);
    if(cap<=0||waited>=cap){
      if(cap>0)ST.thAnimTimeouts=(Number(ST.thAnimTimeouts)||0)+1;
      ST.thIdleMs=(Number(ST.thIdleMs)||0)+Math.max(0,waited);
      thAnimClear();return false;
    }
    if(!animationPlaying(combat)){
      ST.thIdleMs=(Number(ST.thIdleMs)||0)+Math.max(0,waited);
      thAnimClear();return false;
    }
    if(ST.thAnimConfirmed!==true&&waited>=thAnimConfirmBoundMs()){
      // Committed but never dispatched/confirmed: a hụt/reject must not
      // hold the slot behind a pose that is not ours.
      ST.thAnimUnconfirmedReleases=(Number(ST.thAnimUnconfirmedReleases)||0)+1;
      ST.thIdleMs=(Number(ST.thIdleMs)||0)+Math.max(0,waited);
      thAnimClear();return false;
    }
    ST.thAnimWaits=(Number(ST.thAnimWaits)||0)+1;
    return true;
  }
  function mapSkillSweepCasted(id){thAnimConfirm(id);return ST.thAnimConfirmed===true;}
  function mapSkillSweepAbort(id){
    const n=Number(id);
    if(!(ST.thAnimAt>0)||Number(ST.thAnimId)!==n||ST.thAnimConfirmed===true)return false;
    // Nothing was dispatched, so the commit-time cooldown stamp is rolled
    // back too; otherwise a never-cast ult stays parked for its full
    // 7-30 s cooldown. Only roll back stamps this commit still owns.
    const prev=ST.thAnimPrev;
    if(prev&&Number(ST.thCastAt?.[n])===Number(prev.stamp))ST.thCastAt[n]=Number(prev.thCastAt)||0;
    if(prev&&Number(ST.lastThCastAt)===Number(prev.stamp)){ST.lastThCastAt=Number(prev.lastThCastAt)||0;ST.lastThId=Number(prev.lastThId)||0;}
    ST.thAnimAborts=(Number(ST.thAnimAborts)||0)+1;
    thAnimClear();
    return true;
  }
  function mapSkillSweepCommit(pace,id){
    const pending=pace?.pending;
    if(!pending||Number(pending.id)!==Number(id)||Date.now()-pending.at>Math.max(40,Number(CFG.commitWindowMs)||120))return false;
    W.KVPV_TH_POLICY?.record?.(Number(id));
    // Start the Tuyet Hoc cooldown here: the client will not stamp the row
    // for us, and this stamp is the anti-spam gate. The animation hold
    // stamped alongside it is provisional until dispatch/hit confirms it
    // (see thAnimHolding); abort rolls both back.
    if(isTuyetHocSkill(Number(id))){
      const stamp=Date.now();
      ST.thAnimPrev={stamp,thCastAt:Number(ST.thCastAt?.[Number(id)])||0,lastThCastAt:Number(ST.lastThCastAt)||0,lastThId:Number(ST.lastThId)||0};
      ST.thCastAt[Number(id)]=stamp;ST.lastThCastAt=stamp;ST.lastThId=Number(id);
      ST.thAnimAt=stamp;ST.thAnimId=Number(id);ST.thAnimConfirmed=false;
      thRejectReset(Number(id));
    }
    // The 500ms basic gap is measured from the last BASIC commit, never from an
    // ask: a refused ask must not restart the window, and a TH commit must not
    // be charged to the basic gap. thReadyCount is left alone here so the next
    // ask still passes the gate and can take the next ready ult immediately.
    else {const stamp=Date.now();ST.lastBasicCastAt=stamp;ST.lastBasicId=Number(id);ST.basicCommits=(Number(ST.basicCommits)||0)+1;
      // Phi Phong (cloak illusion) commits ride the same sweep: stamp the
      // maintained id list only, no extra native read on the cast path.
      if(cloakIllusionId(Number(id))){ST.lastCloakAttemptId=Number(id);ST.lastCloakAttemptAt=stamp;}}
    // The shared PvE sweep never arms strict chain. Waiting for unique server
    // damage before the next ask costs 500ms (or a 1500ms backoff after two
    // misses) and reads as a stall after a Tuyet Hoc burst. Direct PvP callers
    // still use chainArm(); the escort/tower owners keep their own gates.
    W.KVPV_SKILL_CAST_VERIFY?.resetChain?.();
    pace.lastAt=Date.now();pace.pending=null;return true;
  }
  W.KVPV_MAP_SKILL_SWEEP=mapSkillSweep;
  W.KVPV_MAP_SKILL_SWEEP_COMMIT=mapSkillSweepCommit;
  W.KVPV_MAP_SKILL_SWEEP_CASTED=mapSkillSweepCasted;
  W.KVPV_MAP_SKILL_SWEEP_ABORT=mapSkillSweepAbort;

  // Manual skill casting lives in the module that already owns the sweep.
  // The keyboard is NOT the trigger any more (user order 2026-12-13): the
  // physical keydown listener stays registered but idle until configure({keys:true}),
  // and the supported trigger is the API — KVPV_SKILL_HOTKEY.press('Digit1')
  // or .cast(8003). Both run the exact same chain as the old key: gates ->
  // manual lane claim -> mapSkillSweepCommit -> native selector/cooldown/range
  // -> shared cast verifier. No forged packet, no KNB, no second sender.
  const HOTKEY_MAP=Object.freeze({Digit1:8001,Digit2:8002,Digit3:8003,Digit4:8004,Digit5:8005,KeyQ:0});
  const hotkeyState={enabled:true,keyEnabled:false,gapMs:1,presses:0,sent:0,blocked:0,lastSkill:0,lastAt:0,reason:'idle',keyEvents:0,lastKey:'',apiPresses:0,apiSent:0,apiBlocked:0,lastVia:''};
  const skillDown=new Set();
  const hotkeySweep={pending:null,lastAt:0};
  function resolveSkillByCode(code){
    const formSkills=W.KVPV_TRANSFORM10?.transformed?.()===true?(W.KVPV_TRANSFORM10.skills?.()||[]):[];
    if(formSkills.length){
      const index=code==='KeyQ'?formSkills.length-1:Number(String(code).slice(-1))-1;
      const id=Number(formSkills[index]?.id);
      return Number.isSafeInteger(id)&&id>0?{id,form:true}:null;
    }
    const s=role().s,rows=concatRows(s?._rtt,s?._wet);
    if(code==='KeyQ'){
      const ready=nativeIdsFromRows(rows,id=>catalogActiveId(id)&&isTuyetHocSkill(id));
      return ready.length?{id:ready[0],form:false,rows}:null;
    }
    const id=Number(HOTKEY_MAP[code]);
    if(!Number.isSafeInteger(id)||id<=0)return null;
    return hasRowId(rows,id)?{id,form:false,rows}:null;
  }
  // Explicit id path for the API. The id must be one the client itself is
  // currently offering (form skills while transformed, otherwise a live row),
  // so a stale or invented id cannot be forced through the native selector.
  function resolveSkillById(skillId){
    const formSkills=W.KVPV_TRANSFORM10?.transformed?.()===true?(W.KVPV_TRANSFORM10.skills?.()||[]):[];
    if(formSkills.length)return hasSkillId(formSkills,skillId)?{id:skillId,form:true}:null;
    const s=role().s,rows=concatRows(s?._rtt,s?._wet);
    if(!hasRowId(rows,skillId))return null;
    return {id:skillId,form:false,rows};
  }
  // Shared safety gates, identical for the key listener and the API. Returns ''
  // when clear, otherwise the reason the cast must not happen.
  function skillGate(now){
    // Gói skill đang xả = một sender duy nhất. Không được có một lần press()/cast()
    // nào từ API hotkey chen vào cùng slot (user order 2026-12-14: ưu tiên đầu).
    if(hotkeyState.enabled!==true)return 'disabled';
    if(String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')!==actorId||W.__KVPV_UNIVERSAL_HALTED===true)return 'wrong_actor';
    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true||now<Number(W.__KVPV_USER_UI_UNTIL||0))return 'safe_context';
    if(W.KVPV_ENTRY_POLICY?.manual===true||W.KVPV_EVENT_PRIORITY?.hold?.())return 'manual_or_event';
    return '';
  }
  // One cast, whichever trigger asked for it. The claim/commit/cast order and
  // the lane name are unchanged from the keyboard version: the manual lane is
  // held for 100 ms so the auto package cannot double-send into the same slot.
  function runSkillCast(picked,now,via){
    if(now-hotkeyState.lastAt<hotkeyState.gapMs)return {ok:false,reason:'hotkey_gap'};
    if(!picked.form&&isTuyetHocSkill(picked.id)&&thCooldownLeft(picked.id,picked.rows,now)>0)return {ok:false,reason:'tuyet_hoc_cooldown'};
    const r=role(),target=r.c?.target;
    if(!target)return {ok:false,reason:'no_target'};
    // Do NOT pre-gate on the component's isValidTarget()/isValidRange()/
    // isCooldown(). Those answer for whatever skill the client selected LAST,
    // not for the id we are about to cast, and they blocked this whole path on
    // both accounts: measured acc ...946 standing at d=272 with
    // isValidRange() false in 24/24 samples while the map sweep was casting on
    // the very same component. Ask the native selector for THIS id instead -
    // the exact call the sweep makes ([[id,0,0]] forged row, mode 1) - and let
    // it decide. The four old labels survive as a diagnosis of a refusal, read
    // only AFTER the native answer, so a label can never block a cast again.
    if(!picked.form){
      const selector=r.s,pickFn=selector?._f7t;
      if(typeof pickFn!=='function')return {ok:false,reason:'no_selector'};
      const askOpenBefore=W.KVPV_PLAYER_ASK_OPEN;
      W.KVPV_PLAYER_ASK_OPEN=true;W.KVPV_PLAYER_ASK_AT=now;
      let accepted=false;
      try{accepted=Number(sweepPick(pickFn,selector,[[Number(picked.id),0,0]],[],1))===Number(picked.id);}
      catch(e){return {ok:false,reason:'native_pick_error',error:String(e?.message||e)};}
      finally{W.KVPV_PLAYER_ASK_OPEN=askOpenBefore;}
      if(!accepted){
        if(r.c?.isValidTarget?.()===false)return {ok:false,reason:'target_invalid'};
        if(r.c?.isValidRange?.()===false)return {ok:false,reason:'out_of_range'};
        if(r.c?.isCooldown?.()===true)return {ok:false,reason:'native_cooldown'};
        return {ok:false,reason:'native_reject'};
      }
    }
    const dispatcher=W.KVPV?.core?.scene?.combat;
    if(dispatcher?.forceClaim?.('08-manual-hotkey',100,'manual')!==true)return {ok:false,reason:'manual_lane_busy'};
    hotkeySweep.pending={id:picked.id,at:now};
    if(mapSkillSweepCommit(hotkeySweep,picked.id)!==true){dispatcher.withdraw?.('08-manual-hotkey','manual');return {ok:false,reason:'sweep_commit'};}
    // Manual lane owns its own cast; auto package still runs on 'player' and
    // yields one ask window via this stamp instead of blocking the cast.
    W.__KVPV_MANUAL_ASK_AT=now;W.__KVPV_PLAYER_ASK_AT=now;
    hotkeyState.lastAt=now;hotkeyState.lastSkill=picked.id;hotkeyState.sent++;hotkeyState.reason='cast_'+picked.id;hotkeyState.lastVia=via;
    try{
      if(picked.form&&W.KVPV_TRANSFORM10?.cast)W.KVPV_TRANSFORM10.cast(r.c,picked.id);
      else if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(picked.id,target,r.c,'08-skill-hotkey');
      else r.c.combat(picked.id);
      thAnimConfirm(picked.id);
      W.KVPV_COMBO_POLICY?.holyProcTagCast?.();
    }catch(e){mapSkillSweepAbort(picked.id);hotkeyState.reason='cast_error:'+String(e);return {ok:false,reason:'cast_error',error:String(e)};}
    finally{dispatcher.withdraw?.('08-manual-hotkey','manual');}
    return {ok:true,id:picked.id,via};
  }
  function hotkeyHandler(ev){
    if(hotkeyState.keyEnabled!==true||ev.repeat||ev.ctrlKey||ev.altKey||ev.metaKey)return;
    const code=String(ev.code||'');
    hotkeyState.keyEvents++;hotkeyState.lastKey=code;
    if(!Object.prototype.hasOwnProperty.call(HOTKEY_MAP,code))return;
    if(skillDown.has(code))return;
    skillDown.add(code);
    hotkeyState.presses++;
    const fail=reason=>{hotkeyState.blocked++;hotkeyState.reason=reason;};
    if(ev.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(String(ev.target?.tagName||'')))return fail('typing');
    const now=Date.now(),gate=skillGate(now);
    if(gate)return fail(gate);
    const picked=resolveSkillByCode(code);
    if(!picked)return fail('skill_not_native_ready');
    const out=runSkillCast(picked,now,'key');
    if(!out.ok)fail(out.reason);
  }
  // API trigger (the replacement for the hotkey). Returns a plain result object
  // and never throws, so a caller in another tool can log the real reason.
  function pressSkill(code,via='api'){
    const key=String(code??'');
    hotkeyState.apiPresses++;
    const bail=reason=>{hotkeyState.apiBlocked++;hotkeyState.reason=reason;return {ok:false,reason};};
    if(!Object.prototype.hasOwnProperty.call(HOTKEY_MAP,key))return bail('unknown_key');
    const now=Date.now(),gate=skillGate(now);
    if(gate)return bail(gate);
    const picked=resolveSkillByCode(key);
    if(!picked)return bail('skill_not_native_ready');
    const out=runSkillCast(picked,now,via);
    if(!out.ok)return bail(out.reason);
    hotkeyState.apiSent++;return out;
  }
  function castSkill(id,via='api'){
    const skillId=Number(id);
    hotkeyState.apiPresses++;
    const bail=reason=>{hotkeyState.apiBlocked++;hotkeyState.reason=reason;return {ok:false,reason};};
    if(!Number.isSafeInteger(skillId)||skillId<=0)return bail('bad_skill_id');
    const now=Date.now(),gate=skillGate(now);
    if(gate)return bail(gate);
    const picked=resolveSkillById(skillId);
    if(!picked)return bail('skill_not_native_ready');
    const out=runSkillCast(picked,now,via);
    if(!out.ok)return bail(out.reason);
    hotkeyState.apiSent++;return out;
  }
  // Auto trigger: the SAME chain as press(), driven by a timer instead of a
  // click (user order 2026-12-13). It is a caller, not a second caster — gates,
  // manual lane, sweep commit and cast verifier are shared, so it cannot bypass
  // a guard or send anything the manual path could not. Off by default and not
  // persisted: a reload stops it. Turned on/off from the dashboard switch.
  // A refusal is cheap: the native gate rejects before any dispatch, so an
  // extra attempt only buys a better chance of landing on the exact frame the
  // client's cooldown clears.
  // User order 2026-12-13 "cast 10ms": the self-firing trigger now ticks on the
  // same 10 ms floor the sweep uses instead of 200 ms. One tick cannot try the
  // old 10 candidates any more - that would be 1000 asks/s - so it asks KeyQ
  // first and then ONE rotating digit: ~100 asks/s worst case, and the shared
  // ask gate (KVPV_ASK_GAP_MS) still drops everything past one per 10 ms.
  const AUTO_TICK_ATTEMPTS=2,AUTO_DIGITS=['Digit1','Digit2','Digit3','Digit4','Digit5'];
  const autoState={on:false,timer:null,intervalMs:10,attempts:AUTO_TICK_ATTEMPTS,casts:0,misses:0,reason:'off',cursor:0};
  function autoAttempt(code){
    const now=Date.now(),gate=skillGate(now);
    if(gate){autoState.reason=gate;return false;}
    const picked=resolveSkillByCode(code);
    if(!picked){autoState.reason='skill_not_native_ready';return false;}
    const out=runSkillCast(picked,now,'auto');
    if(out.ok){autoState.casts++;autoState.reason='cast_'+out.id;return true;}
    autoState.reason=out.reason;return false;
  }
  function autoTick(){
    if(autoState.on!==true)return;
    // Bounded error backoff: autoTick runs every 10ms; a persistently
    // throwing attempt must not rethrow at that cadence forever.
    if(autoState.errorRetryAt&&Date.now()<autoState.errorRetryAt)return;
    try{ autoTickInner(); }
    catch(e){ autoState.reason='error'; autoState.lastError=String(e?.message||e);
      autoState.errorStreak=(Number(autoState.errorStreak)||0)+1;
      autoState.errorRetryAt=Date.now()+Math.min(30000,1000*2**Math.min(autoState.errorStreak-1,5)); }
  }
  function autoTickInner(){
    if(autoState.errorRetryAt&&Date.now()-autoState.errorRetryAt>60000){autoState.errorStreak=0;autoState.errorRetryAt=0;}
    // Q first (Tuyet Hoc is the strongest per attempt), then rotate the basic
    // kit so one skill on cooldown cannot starve the rest. AUTO_TICK_ATTEMPTS
    // counts Q, so the loop runs attempts-1 times.
    if(autoAttempt('KeyQ'))return;
    for(let i=0;i<autoState.attempts-1;i++){
      const code=AUTO_DIGITS[autoState.cursor];
      autoState.cursor=(autoState.cursor+1)%AUTO_DIGITS.length;
      if(autoAttempt(code))return;
    }
    autoState.misses++;
  }
  function setAuto(on){
    const next=on===true;
    if(next===autoState.on)return autoState;
    autoState.on=next;
    if(next){
      if(autoState.timer===null){
        autoState.timer=(W.KVPV_V1?.timers?.setInterval||setInterval)(autoTick,autoState.intervalMs);
        W.__KVPV_SKILL_AUTO_TIMER=autoState.timer;
      }
      autoState.reason='starting';
    }else{
      if(autoState.timer!==null){(W.KVPV_V1?.timers?.clearInterval||clearInterval)(autoState.timer);autoState.timer=null;}
      W.__KVPV_SKILL_AUTO_TIMER=null;
      autoState.reason='off';
    }
    return autoState;
  }
  function blurHandler(){skillDown.clear();}
  function skillKeyUpHandler(ev){skillDown.delete(String(ev?.code||''));}
  function keyMessageHandler(ev){
    const data=ev?.data;
    if(!data||data.__kvpvKey!==1||ev.source!==W.parent||ev.origin!=='https://play.choingay.vn')return;
    const code=String(data.code||''),type=String(data.type||'');
    if(!Object.prototype.hasOwnProperty.call(HOTKEY_MAP,code))return;
    const synthetic={code,type,repeat:false,ctrlKey:false,altKey:false,metaKey:false,target:null,preventDefault(){}};
    if(type==='keydown')hotkeyHandler(synthetic);
    else if(type==='keyup')skillDown.delete(code);
  }
  // A hot reload re-runs this block with fresh closures, so an auto timer left
  // by the previous instance would keep casting from the old state (and the new
  // one could add a second). Kill it through the global handle, never by name.
  if(W.__KVPV_SKILL_AUTO_TIMER!=null){try{clearInterval(W.__KVPV_SKILL_AUTO_TIMER);}catch(_){}W.__KVPV_SKILL_AUTO_TIMER=null;}
  if(W.__KVPV_SKILL_HOTKEY_LISTENER)W.removeEventListener('keydown',W.__KVPV_SKILL_HOTKEY_LISTENER,true);
  if(W.__KVPV_SKILL_HOTKEY_KEY)W.removeEventListener('keydown',W.__KVPV_SKILL_HOTKEY_KEY,true);
  if(W.__KVPV_SKILL_HOTKEY_KEYUP)W.removeEventListener('keyup',W.__KVPV_SKILL_HOTKEY_KEYUP,true);
  if(W.__KVPV_SKILL_HOTKEY_BLUR)W.removeEventListener('blur',W.__KVPV_SKILL_HOTKEY_BLUR,true);
  if(W.__KVPV_SKILL_HOTKEY_MESSAGE)W.removeEventListener('message',W.__KVPV_SKILL_HOTKEY_MESSAGE,true);
  if(W.__KVPV_SKILL_HOTKEY_SKILL_KEYUP)W.removeEventListener('keyup',W.__KVPV_SKILL_HOTKEY_SKILL_KEYUP,true);
  W.__KVPV_SKILL_HOTKEY_LISTENER=hotkeyHandler;
  // WSAD movement binding removed (Abigail, 2026-12-16): drop any listener a
  // previous instance registered and release its movement-lane claim, so a
  // hot reload cannot keep steering the actor from the keyboard.
  W.__KVPV_SKILL_HOTKEY_KEY=null;
  W.__KVPV_SKILL_HOTKEY_KEYUP=null;
  W.__KVPV_MANUAL_MOVE_ACTIVE=false;
  try{W.KVPV?.core?.scene?.combat?.withdraw?.('08-manual-wasd','movement');}catch(_){__getKVPV20()?.diagnostics?.record?.(_);}
  W.__KVPV_SKILL_HOTKEY_BLUR=blurHandler;
  W.__KVPV_SKILL_HOTKEY_MESSAGE=keyMessageHandler;
  W.__KVPV_SKILL_HOTKEY_SKILL_KEYUP=skillKeyUpHandler;
  W.addEventListener('keydown',hotkeyHandler,true);
  W.addEventListener('keyup',skillKeyUpHandler,true);
  W.addEventListener('blur',blurHandler,true);
  W.addEventListener('message',keyMessageHandler,true);
  W.KVPV_SKILL_HOTKEY=Object.freeze({
    press:pressSkill,
    cast:castSkill,
    configure(next={}){
      if(typeof next?.enabled==='boolean')hotkeyState.enabled=next.enabled;
      if(typeof next?.keys==='boolean')hotkeyState.keyEnabled=next.keys;
      if(typeof next?.auto==='boolean')setAuto(next.auto);
      if(next?.autoIntervalMs!==undefined){
        const value=Number(next.autoIntervalMs);
        if(!Number.isSafeInteger(value)||value<10||value>2000)throw Error('autoIntervalMs must be an integer 10..2000');
        autoState.intervalMs=value;
        if(autoState.on===true){setAuto(false);setAuto(true);}
      }
      if(next?.autoAttempts!==undefined){
        const value=Number(next.autoAttempts);
        if(!Number.isSafeInteger(value)||value<1||value>30)throw Error('autoAttempts must be an integer 1..30');
        autoState.attempts=value;
      }
      if(next?.gapMs!==undefined){
        const value=Number(next.gapMs);
        // Floor is 1 ms on purpose (user order 2026-12-13): Date.now() has 1 ms
        // resolution, so 1 means "at most one manual cast per millisecond" — the
        // real pacing then comes from the native cooldown/range gate below,
        // not from this timer.
        if(!Number.isSafeInteger(value)||value<1||value>1000)throw Error('Hotkey gapMs must be an integer 1..1000');
        hotkeyState.gapMs=value;
      }
      return {enabled:hotkeyState.enabled,keys:hotkeyState.keyEnabled,auto:autoState.on,autoIntervalMs:autoState.intervalMs,autoAttempts:autoState.attempts,gapMs:hotkeyState.gapMs};
    },
    status(){return {...hotkeyState,auto:{...autoState,timer:autoState.timer!==null},heldSkills:copyList(skillDown),map:copyObj(HOTKEY_MAP),manualLane:W.KVPV?.core?.scene?.combat?.status?.()?.lanes?.manual??null,transformed:W.KVPV_TRANSFORM10?.transformed?.()===true,note:'API trigger: press("Digit1".."Digit5"|"KeyQ") or cast(id); configure({auto:true}) lets the same chain fire itself every autoIntervalMs; keyboard off by default (configure({keys:true})); no WSAD movement binding'};}
  });
  function setTianQuanMpackExtras(enabled=true){
    tqMpack.enabled=enabled===true;
    return {enabled:tqMpack.enabled,extraIds:tqActiveExtraIds(),nativeOnly:true};
  }
__esmLocal180=setTianQuanMpackExtras;

  // occ cfg[3] attack radius is static per occ; cache bounded so tick
  // paths stop re-probing getCfgById for the same boss/mob.
  const occRangeCache=new Map();
  function occRange(occ){
    const id=Number(occ);
    if(occRangeCache.has(id))return occRangeCache.get(id);
    const v=Number(W._ft?._tY?.ins?.getCfgById?.(id)?.[3]);
    if(Number.isFinite(v)&&v>0){occRangeCache.set(id,v);boundMap(occRangeCache,64);}
    return v;
  }
  function bossRange(){const cfg=occRange(prop(role().c?.target,'occ'))||0;

    const observed=Number((__getKVPV5()?.statusLite?.()??__getKVPV5()?.status?.(false))?.observedDangerRadius)||0;return Math.max(cfg,observed);}
__esmLocal181=bossRange;


  

  // Exact 305 must itself count as on the ring: the old d>CFG.min rejected
  // the goal when min=max=305. Float noise gets the same epsilon both sides.
  function outside(d){return Number.isFinite(d)&&d>=CFG.min-TQ_GOAL_EPSILON&&d<=CFG.max+TQ_GOAL_EPSILON;}
  // The 305 standoff only exists on the three far rings. Every other map has
  // no ring: native range is the only authority. Enabling anyMap without this
  // walked the actor to 302 on normal maps, native range refused every cast, and
  // the package looked frozen while it was actually out of its own range.
  function ringScope(kind){
    const s=scopeStatus();
    // The physical map wins over the resolved kind. resolveStatus() drops kind to
    // OUTSIDE whenever a far-ring sub-condition fails for one tick, and treating
    // that flicker as a normal map walked the actor off the ring.
    if(s?.physical)return true;
    const k=String(kind??s?.effectiveKind??s?.kind??'');
    // An unresolved kind must never be treated as a normal map either.
    return k===''||isFarRingKind(k);
  }
__esmLocal182=outside;


  

  

  function combatOwner(){

    return tqDistanceOnly()?{running:true,phase:'FIGHT',owner:'TQ_DISTANCE_ONLY'}:
      (__getKVPV5()?.statusLite?.()??__getKVPV5()?.status?.(false));

  }
__esmLocal183=combatOwner;


  

  function towerFinish(){

    const threshold=null;

    if(threshold===null)return false;

    const t=role().c?.target,h=prop(t,'hp'),current=Number(h?.[0]),max=Number(h?.[1]);

    return eligible(t)&&Array.isArray(h)&&Number.isFinite(current)&&Number.isFinite(max)&&max>0&&current>0&&current/max<=threshold;

  }
__esmLocal184=towerFinish;


  var canFightMemoAt=-1,canFightMemo=false;
  function canFight(){
    const nowMs=Date.now();
    if(nowMs===canFightMemoAt)return canFightMemo;
    canFightMemo=canFightInner();canFightMemoAt=nowMs;
    return canFightMemo;
  }
  function canFightInner(){
    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true)return false;
    const r=role();
    // anyMap: the three far rings are not the only place a fight happens. This
    // used to return false whenever inside() was false, which is ALWAYS true on a
    // normal map, so the package could never cast there even with anyMap on and
    // every gate below (native target/range/cooldown) still refusing properly.
    if((__getKVPV4()??__getKVPV17())?.inside?.()===false){
      const sc=scopeStatus()??__getKVPV17()?.status?.();
      // A far-ring map whose sub-conditions failed is a flicker, not a map change.
      // The structural TQ instance flag outlives the mission flag, so a live
      // wave keeps the cast path alive even when anyMap is disabled.
      if(sc?.anyMap!==true&&!sc?.physical&&sc?.observedStageMap!==true)return false;
      const t=r?.c?.target;
      if(!t||Number(prop(t,'type'))!==1)return false;
      const hp=prop(t,'hp');
      if(Array.isArray(hp)&&hp[0]!==null&&hp[0]!==''&&Number(hp[0])<=0)return false;
    }
    const hr=combatOwner();

    return hr?.running===true&&hr.phase==='FIGHT'&&r.m?._fut!==3&&r.m?._fut!==4;}
__esmLocal185=canFight;


  function stats(occ,id){const k=key(occ,id);if(!ST.stats.has(k)){ST.stats.set(k,{attempts:0,hits:0,damage:0,unconfirmed:0});boundMap(ST.stats,64);}return ST.stats.get(k);}
__esmLocal186=stats;

  // Per-boss stats reset on every wave (occ changes), but damage ranking is a
  // property of the skill in this map. Keep a bounded per-scene aggregate only
  // for calibration: verified/range proof used elsewhere stays per-occ.
  const thCalibrationWave={key:'',at:0,rows:new Map()};
  function calibRow(id,create=false){
    const k=String(scene()),now=Date.now();
    if(thCalibrationWave.key!==k||now-thCalibrationWave.at>600000){
      thCalibrationWave.key=k;thCalibrationWave.at=now;thCalibrationWave.rows.clear();
    }
    const n=Number(id);if(!isTuyetHocSkill(n))return null;
    let row=thCalibrationWave.rows.get(n);
    if(!row&&create){row={attempts:0,hits:0,damage:0,unconfirmed:0,proofs:0,distance:0};thCalibrationWave.rows.set(n,row);boundMap(thCalibrationWave.rows,16);}
    return row??null;
  }


  

  function settle(c,hit){let _r;pacer?.observe(hit,c.tuningEligible===true&&canFight()&&atPosition(_r=role())&&c.targetId===identity(_r.c?.target)&&c.scene===scene());}
__esmLocal187=settle;


  

  function expire(){const t=Date.now();for(const c of ST.casts)if(!c.used&&t-c.time>CFG.castTtlMs){c.used=true;stats(c.occ,c.id).unconfirmed++;ST.unconfirmedById[c.id]=(ST.unconfirmedById[c.id]||0)+1;if(c.id>=1001&&c.id<=1008){ST.thSeen++;thReject(c.id,Number(c.time)||t);if(Number(ST.thAnimId)===c.id&&ST.thAnimConfirmed!==true)thAnimClear();}const cr=calibRow(c.id,true);if(cr)cr.unconfirmed++;metrics?.result(c.serial,false,0,c.metricsInterrupted===true);

      if(c.mixedBasic&&!c.metricsInterrupted&&c.targetId===identity(ST.target)&&!tqFive?.active()){mixed.unconfirmed++;if(mixed.hits===0&&mixed.unconfirmed>=3&&!mixed.suspended){mixed.suspended=true;mixed.wantBasic=false;note('BASIC-SUSPENDED',{reason:'three_unconfirmed_basic_results',bossId:c.targetId});}}

      settle(c,false);}}
__esmLocal188=expire;


  

  function supportedDistance(occ,id){
    const ev=ST.evidence.get(key(occ,id))||[],need=CFG.minCastConfirmations;
    const top=[];for(const x of ev){const v=Math.min(x.castDistance,x.hitDistance);
      let i=top.length;while(i>0&&top[i-1]<v)i--;if(i<need){top.splice(i,0,v);if(top.length>need)top.length=need;}}
    return top[need-1]??0;}
__esmLocal189=supportedDistance;


  

  function verified(occ,id){return (ST.proofs.get(key(occ,id))?.size||0)>=CFG.minCastConfirmations;}
__esmLocal192=verified;


  

  // Keep unresolved hit records; after a completed native cycle they need not stall the next basic.

  function basicPendingBlocks(c){const _r=role(),combat=_r.c;if(tqFive?.active())return animationPlaying(combat);if(CFG.basicOnly)return animationPlaying(combat)||combat?.isCooldown?.()!==false;if(mixed.hitQuota===null)return true;const row=selectorRow(_r.s,c.id);const wait=Math.max(500,Number(row?.[2])||0);return Date.now()-c.time<wait||animationPlaying(combat)||combat?.isCooldown?.()!==false;}
__esmLocal194=basicPendingBlocks;


  
  const basicQuotaSatisfied=__captureESMFunction((__esmLocal196=(id=>mixed.suspended||mixed.hitQuota===null||catalogActiveId(id)||mixed.confirmedSinceTH>=mixed.hitQuota)),"basicQuotaSatisfied");
  // `thMode` lets a caller that already snapshotted tianQuanThMode() (the
  // per-row selector filters) pass it in instead of rebuilding two status()
  // objects for every candidate row. Omitted callers keep the live read.
  function allowed(id,occ,d,thMode){const transformSkill=isTransformSkill(id);if(tqLiveSelection(id)&&tqTowerSkillScope())return true;
    // Tian Quan TH-only used to refuse every basic too. That starved the whole
    // cast cycle: mapSkillSweep kept asking for basics the hook then dropped
    // (measured blockedBy policy_or_range 56 in 50 s on the main actor), and
    // because pace.weave only advances after eight landed basics, the active
    // cast it was waiting for never came either. Casts fell to ~1.1/s on the
    // account inside the instance while the one outside ran at 3.5/s.
    // Basics are 0 ms filler and cannot pollute the active measurements: the
    // damage marker carries the skill id and onHit only matches casts with the
    // same id, so a basic hit can never be credited to a Tuyet Hoc cast. Keep
    // the active-side restriction (TH only, and the locked skill in STRICT).
    // catalogBasicId is a pure range check and is also the cheapest operand, so
    // it goes first: a basic row then short-circuits before the status read. The
    // boolean result is identical to the old order, only the cost changes.
    if(!transformSkill&&!catalogBasicId(Number(id))&&(thMode??tianQuanThMode())&&(!isTuyetHocSkill(Number(id))||ST.mode==='STRICT'&&thCalibration.autoLocked&&Number(id)!==thCalibration.skillId))return false;if(!transformSkill&&tqFive?.active()&&(catalogBasicId(id)?!tqFive.ids().includes(Number(id)):!tqFive.allowsTuyetHoc()||!tqSelectableNative(id)))return false;if(catalogBasicId(id))return selectedBasic(id)&&(tqFive?.active()||mixed.enabled&&!mixed.suspended)&&(hasRowId(role().s?._rtt,Number(id))||hasRowId(role().s?._wet,Number(id)))&&

    !(()=>{for(const c of ST.casts)
      if(!c.used&&c.basicCast&&basicPendingBlocks(c)&&c.id===Number(id)&&c.targetId===identity(role().c?.target)&&c.scene===scene()&&Date.now()-c.time<=CFG.castTtlMs)return true;
      return false;})();

    return (isTransformSkill(id)||basicQuotaSatisfied(id))&&candidate(Number(id))&&

    !((burst.enabled||pacer)&&!transforming()&&(__captureESMFunction((__esmLocal201=(()=>{
      const pending=[];for(const c of ST.casts)
        if(!c.used&&c.id===Number(id)&&c.targetId===identity(role().c?.target)&&c.scene===scene()&&Date.now()-c.time<=CFG.castTtlMs)pending.push(c);
      if(!pending.length)return false;
      const allowedRetry=tqNativeReadyRepeat(Number(id),pending);
      if(!allowedRetry&&tqIdleFill.enabled&&tqFive?.active()&&tqDistanceOnly()&&
        catalogActiveId(Number(id)))tqIdleFill.deniedPending++;
      return !allowedRetry;
    })),""))())&&

    (ST.mode==='SCAN'||!ringScope()||(verified(occ,id)&&Number.isFinite(d)&&d<=supportedDistance(occ,id)+0.01));}
__esmLocal197=allowed;


  // Native skill readiness wins over delayed damage observation only in TQ SCAN.
  // Limit overlapping pending records to avoid a 1ms flood when the browser
  // exposes a ready row but the server has not confirmed any of the attempts.
  function tqNativeReadyRepeat(id,pending){
    if(!tqIdleFill.enabled||ST.mode!=='SCAN'||!tqFive?.active()||
      !tqDistanceOnly()||!Number.isSafeInteger(id)||id<1001||id>1008)return false;
    if(pending.length>=tqIdleFill.maxPendingPerTH)return false;
    const r=role(),now=Date.now(),c=r.c;
    if(typeof c?.isCooldown!=='function'||c.isCooldown()!==false||
       animationPlaying(c)||!castReady())return false;
    const row=selectorRow(r.s,id);
    // Native selector may advance row[1] before combat(id) executes. A one-shot
    // selection token carries proof it chose this exact ID from a ready row.
    const token=ST.tqSelectedNative;
    const selectedNow=token?.id===id&&token.targetId===identity(c?.target)&&
      token.scene===scene()&&now-token.at>=0&&now-token.at<=40;
    if(!row||!Number.isFinite(Number(row[1]))||
      (Number(row[1])>=now&&!selectedNow))return false;
    const duration=Number(row[2]);
    const minGap=Math.max(tqIdleFill.minRepeatMs,
      Number.isFinite(duration)&&duration>0?Math.min(1000,duration):0);
    let latest=-Infinity;for(const x of pending)if(x.time>latest)latest=x.time;
    return now-latest>=minGap;
  }
__esmLocal203=tqNativeReadyRepeat;

  

  var targetDistanceMemoAt=-1,targetDistanceMemo=null;
  function targetDistance(){
    const nowMs=Date.now();
    if(nowMs===targetDistanceMemoAt)return targetDistanceMemo;
    targetDistanceMemo=targetDistanceInner();targetDistanceMemoAt=nowMs;
    return targetDistanceMemo;
  }
  function targetDistanceInner(){
    if(farRingBoss())return farRingGoal();
    if(tqDistanceOnly())return farStandoffOff()?FAR_MELEE_GOAL:farGoalForCurrent();
    // floor goes on the cast distance itself so atPosition() and the orbit agree.
    if(tqFive?.active())return CFG.goal;

    if(ST.mode!=='STRICT')return CFG.goal;

    const occ=stageOcc();
    let best=null;
    for(const x of skillNames()){
      if(!verified(occ,x.id))continue;
      const d=supportedDistance(occ,x.id);
      if(best===null||d>best)best=d;
    }
    if(best===null)return null;
    return Math.min(CFG.goal,best-0.2);

  }
__esmLocal206=targetDistance;


  

  function note(type,data){ST.history.push({time:Date.now(),type,data});if(ST.history.length>60)ST.history.shift();}
__esmLocal209=note;


  

  function restore(h){if(!h)return;const {obj,k,fn,own}=h;
    // Chain removal splices this guard out from under any later wrapper;
    // identity-only restore used to abandon it installed (resurrection).
    if(W.KVPV_HOOK_CHAIN?.remove?.(obj,k,'KVPV_SKILL_PACKAGE_PLAYER'))return;
    if(obj[k]!==fn){const owner=String(obj[k]?.__KVPV_HOOK_OWNER||'unknown');ST.lastError='Hook replaced by '+owner+': '+k;return;}try{if(own)Object.defineProperty(obj,k,own);else delete obj[k];}catch(e){ST.lastError=String(e);}}
__esmLocal210=restore;


  

  function hook(obj,k,mk){

    if(typeof obj?.[k]!=='function')return null;

    let own=Object.getOwnPropertyDescriptor(obj,k);if(own&&!own.configurable)return null;

    let base=obj[k];const seen=new Set();

    

    while(typeof base?.__KVPV_SKILL_PACKAGE_PLAYER_PARENT==='function'&&!seen.has(base)){seen.add(base);base=base.__KVPV_SKILL_PACKAGE_PLAYER_PARENT;}

    const legacy=__captureESMFunction((__esmLocal212=(fn=>{const text=Function.prototype.toString.call(fn);

      return k==='combat'?text.startsWith('function(skillId){')&&text.includes('ST.running&&this===r.c')&&text.includes('ST.lastInvocation=Date.now()'):

        k==='_f7t'&&text.startsWith('function(active,common,mode){')&&text.includes('ST.running&&this===r.s')&&text.includes('ST.skillWaits');})),"legacy");

    

    

    if(legacy(base)){

      let proto=Object.getPrototypeOf(obj),candidate;

      while(proto){const d=Object.getOwnPropertyDescriptor(proto,k);if(typeof d?.value==='function'){candidate=d.value;break;}proto=Object.getPrototypeOf(proto);}

      if(!candidate||legacy(candidate)){ST.lastError='Cannot safely unwrap legacy Skill Package '+k;return null;}

      base=candidate;

    }

    if(base!==obj[k]){

      const inherited=Object.getPrototypeOf(obj)?.[k];

      own=base===inherited?undefined:{value:base,writable:true,configurable:true,enumerable:!!own?.enumerable};

      note('HOOK-DEDUP',{method:k});

    }

    // Preferred: shared hook chain. Same-owner reinstall (hot reload) swaps
    // the handler in place; removal splices correctly under later wrappers.
    // mk(next) preserves the exact native call: selector runs at most once
    // and its result goes straight to combat with no async boundary.
    const token=W.KVPV_HOOK_CHAIN?.install?.(obj,k,'KVPV_SKILL_PACKAGE_PLAYER',
      (next,self,args)=>mk((...a)=>next(...a)).apply(self,args));
    if(token)return {obj,k,fn:obj[k],own};

    const wrapped=mk(base);Object.defineProperty(wrapped,'__KVPV_SKILL_PACKAGE_PLAYER_PARENT',{value:base});Object.defineProperty(wrapped,'__KVPV_HOOK_OWNER',{value:'KVPV_SKILL_PACKAGE_PLAYER'});

    Object.defineProperty(obj,k,{value:wrapped,writable:true,configurable:true,enumerable:!!own?.enumerable});return {obj,k,fn:wrapped,own};

  }
__esmLocal211=hook;


  

  function unbind(){ST.basicImpactSerial=null;detachDispatch();for(const h of reverseList(ST.movement))restore(h);ST.movement=[];restore(ST.s);restore(ST.c);ST.s=null;ST.c=null;ST.positioning=false;}
__esmLocal213=unbind;


  

  function atPosition(r,kind=scopeStatus()?.kind){
    // Verified bossless type-35 instance: no ring to hold, cast from wherever
    // the native client accepts the selected monster.
    if(bosslessTq())return typeof r.c?.isValidRange==='function'?r.c.isValidRange()===true:false;
    // Main player casts while holding the exact 305 point. The native
    // isValidRange() check uses the player's own class band and can reject the
    // ring even though combat() still publishes the cast for the server to
    // confirm. Keep the ring distance as the authority; being dragged close
    // still triggers radial recovery instead of a cast.
    if(tqStandStill(kind)){
      const d=radius(r.a,r.c?.target),goal=targetDistance();
      return goal!==null&&tqCastBand(d,goal);
    }
    // Non ring maps have no standoff: cast where the client accepts, exactly
    // like playing without the tool. Tru Tien already worked this way.
    // The range authority is the ACTOR's combat component. Asking the target
    // role returns undefined on this client (it exposes no isValidRange), so
    // the old call evaluated to false and the actor parked forever with a live
    // target already in range: measured on scene 1005, d 50-66 against goal 70,
    // target valid and alive, r.c.isValidRange() true, castAttempts frozen at
    // 119 for minutes, lastReason trutien_native_approach. Prefer the component
    // and keep the target call as the fallback for builds that expose it there.
    if(kind==='TRU_TIEN'||!ringScope(kind)){
      if(typeof r.c?.isValidRange==='function')return r.c.isValidRange()===true;
      return r.c?.target?.isValidRange?.()===true;
    }
    const d=radius(r.a,r.c?.target),goal=targetDistance();
    // Far ring (incl. OUTSIDE flicker with a physical far map): the ring
    // distance is the cast authority, same 304.5..312 band as standstill.
    // outside() caps at CFG.max=305 here, which refused every cast at
    // 306..312 whenever standStill was off.
    if(isFarRingKind(currentFarKind())||ringScope(kind))
      return goal!==null&&tqCastBand(d,goal);
    return goal!==null&&outside(d)&&Math.abs(d-goal)<=CFG.tolerance+(ST.mode==='SCAN'&&ST.arrivalSnap?1:0)&&(ST.mode!=='STRICT'||d<=goal+0.2);}
__esmLocal214=atPosition;


  

  function castReady(){
    const r=role();
    if(!canFight()){ST.castBlock='cannot_fight';return false;}
    const scope=scopeStatus();
    // During a Tian Quan wave the selected target can be a mob rather than the
    // promoted boss. Keep the actor on the ring, but let native isValidRange()
    // decide those close mob casts instead of requiring 310 from every mob.
    const stageWaveTarget=scope?.kind===STAGE_KIND&&scope?.inside===true&&!eligible(r.c?.target);
    const atPos=stageWaveTarget||atPosition(r,farKindOf(scope));
    if(ST.positioning){
      if(atPos){
        // The flag is a cached intent; the geometry is the truth. A stale true
        // here refused 4563 casts in one fight (blockedBy.positioning) because the
        // mover never reached the band, and nothing cleared it: tick() only clears
        // it on its own atPosition() branch, which those calls never reach. When the
        // actor is already on the ring, stop the path and let the cast go.
        if(ST.moveGoal&&typeof r.m?.stop==='function'){ST.ownMove=true;try{r.m.stop();}finally{ST.ownMove=false;}}
        ST.positioning=false;ST.moveGoal=null;ST.positioningSince=0;
        ST.positionStaleClears=(Number(ST.positionStaleClears)||0)+1;
      }else{
        // Positioning must not become a cast freeze either. When the mover gives
        // up (position_stalled_bounded / position_oscillation_bounded) it parks the
        // actor for up to 8s while ST.positioning stays true. After
        // positionCastBypassMs of continuous positioning a natively in-range target
        // may cast; the movement controller keeps its own pause untouched.
        if(!ST.positioningSince)ST.positioningSince=Date.now();
        const bypass=Math.max(0,Number(CFG.positionCastBypassMs)||0);
        // User order 2026-12-08 (option 2): a target already inside the far-ring
        // CAST band is castable even while the mover is still correcting. The
        // band is goal+-TQ_CAST_BAND (302..318) because the client accepts casts
        // out to clientRangeLimit 320 and the Boss only reaches 280, so 311..318
        // is safe and refusing it just idles the actor.
        // Measured before this: blockedBy.positioning 979 against 383 cast
        // attempts, 29 stall recoveries, and lastDistance 310.66 - parked 0.66
        // outside a band that `outside()` capped at 310.001. atPosition() keeps
        // the tight 302..310 band, so movement and radial recovery are untouched;
        // only the cast gate is widened, and it never cancels the mover.
        const bandGoal=targetDistance(),bandDist=radius(r.a,r.c?.target);
        const inCastBand=inRingCastBand(bandDist,bandGoal);
        if(inCastBand||(bypass>0&&Date.now()-ST.positioningSince>=bypass&&r.c&&
          (typeof r.c.isValidRange!=='function'||r.c.isValidRange()===true))){
          ST.positionCastBypass=(Number(ST.positionCastBypass)||0)+1;
          ST.castBlock='positioning_bypassed';return true;
        }
        ST.castBlock='positioning';return false;
      }
    }else ST.positioningSince=0;
    if(!atPos){
      const d=radius(r.a,r.c?.target),goal=targetDistance();
      ST.castBlock=goal===null?'no_ring_goal':'distance_'+(Number.isFinite(d)?Math.round(d*100)/100:'?')+'_goal_'+goal;
      return false;
    }
    ST.castBlock=null;return true;
  }
__esmLocal215=castReady;


  

  function guardMovement(r){

    

    

    const entryGuard=__captureESMFunction((__esmLocal217=(()=>{const hr=combatOwner(),hp=prop(r.a,'hp');return ST.running&&


      (W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead!==true&&Array.isArray(hp)&&Number(hp[1])>0&&Number(hp[0])/Number(hp[1])*100>35;})),"entryGuard");

    for(const method of ['moveTo','moveToCoordinate','moveByPath']){

    if(typeof r.m[method]!=='function')continue;

    const move=hook(r.m,method,__captureESMFunction((__esmLocal218=(native=>__captureESMFunction((__esmLocal219=(function(...args){

      // Chỉ giữ vị trí bắn ở 3 map far-ring. Các map khác cho native áp sát
      // mục tiêu, không chặn steering (chặn là nguyên nhân kẹt nhân vật).
      const scope=scopeStatus();
      const stageHold=isFarRingKind(String(scope?.kind??''))&&scope?.inside===true;
      // ...but the guard below used to fire on EVERY map, not only the far ring
      // its own comment describes: it only excluded TRU_TIEN. On a normal map
      // with an eligible target it therefore suppressed the game's own steering
      // while nothing of ours was moving, because ST.positioning was false and
      // ST.moveGoal was null - nobody owned the movement lane. Measured on
      // 8c8d9130fa20, acc ...946: blockedNativeSteering 104, currentDistance
      // 22.6 while the non-ring goal is 70 and the ring goal 310, 1 cast in 10 s,
      // and no block flag set (castBlock null, blockedBy {}). Suppressing native
      // movement is only correct while WE are moving; otherwise it is a freeze.
      // "We own the movement lane" must be proof of MOVEMENT, not a mode flag.
      // ST.positioning is armed for as long as the positioning module is in
      // charge, and it stays true while that module fails to close the last few
      // units - so using it alone re-created the freeze one layer down: measured
      // on 8433121f1a57, acc ...941, blockedNativeSteering +428 in 15 s with
      // steeringReleased 0, currentDistance 314 against goal 309, farRecoveries
      // +8 and 0 casts. Native was blocked, our waypoint never arrived, and the
      // actor sat 5 units off target forever. Own it only while a waypoint is
      // live, or while positioning actually issued a move in the last 2.5 s.
      const ownMovement=ST.moveGoal!=null||(ST.positioning===true&&Date.now()-Number(ST.lastMove||0)<2500);
      const suppress=ST.running&&scope?.kind!=='TRU_TIEN'&&(canFight()||entryGuard())&&
        (eligible(r.c?.target)||stageHold)&&!towerFinish()&&!ST.ownMove&&W.KVPV_MOVE_ATTACK?.owning?.()!==true;
      if(suppress){
        if(ownMovement){ST.blockedSteering++;return undefined;}
        // Nothing of ours is moving, so let the game move instead of freezing.
        // Counted: an uncounted release looks identical to a dead guard.
        ST.steeringReleased=(Number(ST.steeringReleased)||0)+1;
      }

      return native.apply(this,args);

    })),""))),""));

    if(!move){for(const h of reverseList(ST.movement))restore(h);ST.movement=[];return false;}ST.movement.push(move);

    }

    if(!ST.movement.length)return false;

    if(typeof r.m.stop==='function'){

      const stopHook=hook(r.m,'stop',__captureESMFunction((__esmLocal220=(native=>__captureESMFunction((__esmLocal221=(function(...args){

        let kind;
        if(ST.running&&(kind=scopeStatus()?.kind)!=='TRU_TIEN'&&ST.positioning&&canFight()&&!towerFinish()&&!ST.ownMove&&W.KVPV_MOVE_ATTACK?.owning?.()!==true&&!atPosition(r,kind)){ST.blockedSteering++;return undefined;}

        return native.apply(this,args);

      })),""))),""));

      if(!stopHook){for(const h of reverseList(ST.movement))restore(h);ST.movement=[];return false;}ST.movement.push(stopHook);

    }

    return true;

  }
__esmLocal216=guardMovement;


  

  

  const animationPlaying=__captureESMFunction((__esmLocal222=(c=>c?._jh?.isPlaying===true)),"animationPlaying");

  

  

  // basicTailReady() used to require ST.basicImpactSerial===ST.castAttempts, i.e.
  // the landed hit had to belong to the newest ask. With an 80 ms ask cadence and
  // ~1.8 confirmed hits/s several asks always land between a cast and its hit, so
  // the equality was false almost every time: measured confirmedBasicTailCuts: 0
  // on a 191-basic fight. The serial only has to be a cast that actually landed,
  // and the window has to be short enough that the pose is still playing.
  const basicTailReady=__captureESMFunction((__esmLocal223=(()=>mixed.enabled&&ST.basicImpactSerial!==null&&
    Date.now()-Number(ST.basicImpactAt||0)<=Math.max(0,Number(CFG.tailCutWindowMs)||250))),"basicTailReady");
  // TQ: only matched damage may release the tails of 8001..8005; other maps keep 8001/8005.
  const confirmedTailSkill=__captureESMFunction((__esmLocal224=(id=>tqFive?.active()?tqFive.ids().includes(Number(id)):[8001,8005].includes(Number(id)))),"confirmedTailSkill");

  function nativeReady(c){

    if(confirmedTailCut&&basicTailReady()&&canFight()){

      const cast=ST.casts.findLast?.(__captureESMFunction((__esmLocal226=(x=>x.serial===ST.basicImpactSerial)),"")),tween=c?._jh;

      if(cast?.used&&!cast.tailCut&&confirmedTailSkill(cast.id)&&cast.targetId===identity(c.target)&&cast.scene===scene()&&tween?.isPlaying===true&&typeof tween.stop==='function'){

        cast.tailCut=true;try{tween.stop();if(c._jh===tween)c._jh=null;confirmedTailCuts++;}

        catch(e){confirmedTailCut=false;ST.lastError=String(e?.message||e);}

      }

    }

    return (!animationPlaying(c)||basicTailReady())&&(typeof c?.isCooldown!=='function'||c.isCooldown()===false);

  }
__esmLocal225=nativeReady;


  // In Tian Quan, let a basic skill with a native-ready selector row through
  // the extension's component-wide cooldown gate. Tuyet Hoc keeps native gating.
  function tqBasicDispatchReady(id,c){
    const token=ST.tqSelectedBasic,now=Date.now();
    return tqFive?.active()&&isBasic(id)&&token?.id===Number(id)&&
      token.targetId===identity(c?.target)&&token.scene===scene()&&
      now-token.at>=0&&now-token.at<=80&&(!animationPlaying(c)||basicTailReady());
  }
__esmLocal227=tqBasicDispatchReady;

  

  

  function burstCast(r){

    const now=Date.now(),batchGap=Math.max(100,CFG.scanMs);if(now<burst.nextAt){ST.lastReason='waiting_burst_gap';return;}

    if(!nativeReady(r.c)){ST.lastReason='waiting_native_cooldown';return;}

    

    if(r.c.isValidTarget?.()!==true){ST.lastReason='native_target_invalid';return;}

    const selectorRows=[];
    for(const rows of [r.s?._rtt,r.s?._wet])if(Array.isArray(rows))for(const row of rows)selectorRows.push(row);
    const readySet=new Set();
    for(const row of selectorRows){
      const id=Number(row?.[0]);
      if(isTuyetHocSkill(id)&&Number.isFinite(Number(row?.[1]))&&Number(row[1])<now&&
        tqSelectableNative(id)&&thCooldownLeft(id,selectorRows,now)<=0&&!thRejected(id,now))
        readySet.add(id);
    }
    const roster=[];
    for(const x of skillNames())if(readySet.has(x.id))roster.push(x.id);
      offset=roster.length?ST.skillCursor%roster.length:0,
      ids=rotate(roster,offset);
    if(!ids.length){ST.lastReason='waiting_ready_tuyet_hoc';burst.lastPass={at:now,readyIds:[],attempted:[],selectorRejected:[],blockedBy:'no_native_ready_rows'};burst.nextAt=now+batchGap;return;}

    const group={serial:burst.serial+1,at:now,bossId:identity(r.c.target),scene:scene(),readyIds:copyList(ids),attempted:[],selectorRejected:[],confirmed:[],matchedDamage:0};

    burst.history.push(group);burst.active=group;

    burst.dispatch=true;burst.nextAt=now+batchGap;burst.lastPass=group;

    try{

      for(const id of ids){

        if(!castReady()||!eligible(r.c.target)||identity(r.c.target)!==group.bossId||scene()!==group.scene)break;

        if(!castBudgetOk(false)){ST.lastReason='cast_rate_cap';break;}

        if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){ST.lastReason='combat_dispatch_wait';break;}
        burst.desired=id;const selected=Number(r.s.selectSkill?.());

        if(selected!==id){group.selectorRejected.push({id,selected:Number.isFinite(selected)?selected:null});continue;}
        if(!castBudgetOk()){ST.lastReason='cast_rate_cap';break;}
        const before=dispatch.signals+dispatch.unverifiable;r.c.combat(id);

        if(dispatch.signals+dispatch.unverifiable>before){group.attempted.push(id);ST.fastCasts++;}

      }

    }finally{burst.dispatch=false;burst.desired=null;burst.active=null;

      if(!group.attempted.length)burst.history.pop();
      else{burst.serial++;if(burst.history.length>30)burst.history.shift();}}

    let burstWaiting=false;for(const c of ST.casts)
      if(!c.used&&c.targetId===identity(r.c.target)&&c.scene===scene()){burstWaiting=true;break;}
    ST.lastReason=group.attempted.length?'burst_dispatched':burstWaiting?'burst_waiting_results':'waiting_ready_tuyet_hoc';

  }
__esmLocal228=burstCast;


  

  function thGapCast(r){
    if(basicSolo4100Active()||pilot4100THOnly()||!thGapActive(r.c))return false;
    if(!thGapNativeReady(r.c)){thGap.blockedCooldown++;ST.lastReason='th_gap_native_cooldown';return true;}
    if(r.c.isValidTarget?.()!==true){ST.lastReason='native_target_invalid';return true;}
    if(!castBudgetOk(false)){ST.lastReason='cast_rate_cap';return true;}
    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){ST.lastReason='combat_dispatch_wait';return true;}
    thGap.picking=true;
    try{
      const id=Number(r.s.selectSkill?.()),occ=Number(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);
      if(!isBasic(id)||id>8013||!allowed(id,occ,d)){ST.lastReason='th_gap_no_ready_basic';return true;}
      if(!castBudgetOk()){ST.lastReason='cast_rate_cap';return true;}
      const before=dispatch.signals+dispatch.unverifiable;r.c.combat(id);
      if(dispatch.signals+dispatch.unverifiable>before){thGap.attempts++;ST.fastCasts++;ST.lastReason='th_gap_basic_native_attempt';}
      else ST.lastReason='th_gap_basic_blocked';
      return true;
    }finally{thGap.picking=false;}
  }
__esmLocal236=thGapCast;

  function fastCast(r,options={}){

    if(!castBudgetOk(false)){ST.lastReason='cast_rate_cap';return;}

    // Ring recovery used to return before this call, so Linh Lung / Phù Văn
    // stood outside the 5-unit band with the skill package never asked.
    // A recovery cast still requires a live fight, a native target and native
    // range; it does not treat melee as the standing spot.
    if(options.recovering===true){
      if(!canFight())return;
      if(typeof r.c?.isValidTarget==='function'&&r.c.isValidTarget()!==true)return;
      // Far-ring recovery: distance is the authority like the normal cast
      // path. Native isValidRange() is false at the whole 305..312 ring, so
      // demanding it made every stall-recovery cast die silently.
      const rd=radius(r.a,r.c?.target),rgoal=targetDistance();
      const ringAuthority=(isFarRingKind(currentFarKind())||ringScope())&&
        rgoal!==null&&Number.isFinite(rd)&&rd>=rgoal-FAR_SETTLE_EPSILON&&rd<=rgoal+TQ_CAST_BAND;
      if(!ringAuthority&&typeof r.c?.isValidRange==='function'&&r.c.isValidRange()!==true)return;
    }else if(!castReady())return;

    if(burst.enabled&&!transforming())return burstCast(r);

    if(thGapCast(r))return;

    if(typeof r.c.isValidTarget!=='function'||r.c.isValidTarget()!==true){ST.lastReason='native_target_invalid';return;}

    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){ST.lastReason='combat_dispatch_wait';return;}
    if(!ST.playerSweep)ST.playerSweep={cursor:0,basicCursor:0,weave:false,basicStreak:0,cdBlocked:false,lastAt:-Infinity,pending:null};
    const skill=Number(W.KVPV_MAP_SKILL_SWEEP?.(r.s,ST.playerSweep)??-1);
    if(skill<=0||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(ST.playerSweep,skill)!==true){
      if(options.recovering!==true)ST.lastReason='waiting_ready_skill_thuong_or_tuyet_hoc';
      return;
    }
    if(!castBudgetOk()){ST.lastReason='cast_rate_cap';return;}
    W.KVPV_SKILL_SWEEP_CAST=true;
    const signalsBefore=dispatch.signals+dispatch.unverifiable;
    try{r.c.combat(skill);
      // fastCasts counts REAL dispatches (1039 signal), not attempts: a
      // combat() swallowed by the HitRun phase guard must read as no cast.
      if(dispatch.signals+dispatch.unverifiable>signalsBefore){
        ST.fastCasts++;ST.lastReason='casting_native_skill';
      }else ST.lastReason='cast_silent_dispatch';
      if(W.KVPV_MOVE_ATTACK?.enabled?.()===true&&r.m?.running?.()===true)W.KVPV_MOVE_ATTACK?.cast?.();
    }catch(e){mapSkillSweepAbort(skill);throw e;}
    finally{W.KVPV_SKILL_SWEEP_CAST=false;}

  }
__esmLocal237=fastCast;


  // At the last 2% HP of a native dungeon Boss, the far-ring selector
  // cannot run. Cast learned native basics in melee through the owned combat
  // method, without changing native cooldown rows or sending custom RPCs.
  function dungeonFinishBasic(r){
    if(!towerFinish()||!canFight()||!eligible(r.c?.target))return false;
    if(typeof r.c?.isValidTarget==='function'&&r.c.isValidTarget()!==true){
      ST.lastReason='dungeon_finish_invalid_target';return false;
    }
    if(typeof r.c?.isValidRange==='function'&&r.c.isValidRange()!==true){
      ST.lastReason='dungeon_finish_out_of_native_range';return false;
    }
    const now=Date.now();
    if(now-ST.lastInvocation<Math.max(1,currentPace())){
      ST.lastReason='dungeon_finish_waiting_pace';return false;
    }
    if(!nativeReady(r.c)){
      ST.lastReason='dungeon_finish_waiting_native_ready';return false;
    }
    const learned=[];
    for(const rows of [r.s?._rtt,r.s?._wet])if(Array.isArray(rows))for(const row of rows)
      if(Array.isArray(row)&&Number.isSafeInteger(Number(row[0]))&&Number(row[0])>=8001&&Number(row[0])<=8013&&selectedBasic(Number(row[0]))&&Number.isFinite(Number(row[1]))&&Number(row[1])<now)learned.push(row);
    if(!learned.length){
      ST.lastReason='dungeon_finish_waiting_basic_ready';return false;
    }
    const id=Number(learned[ST.finishCursor%learned.length][0]);
    if(Date.now()-Number(W.KVPV_PLAYER_ASK_AT??-Infinity)<askGap()){ST.lastReason='dungeon_finish_waiting_pace';return false;}
    // Claim first: losing the lane must not burn the shared ask window.
    if(!castBudgetOk(false)){ST.lastReason='cast_rate_cap';return false;}
    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){ST.lastReason='combat_dispatch_wait';return true;}
    const selected=Number(r.s?.selectSkill?.());
    if(selected!==id){ST.lastReason='dungeon_finish_native_selector_mismatch';return true;}
    if(!castBudgetOk()){ST.lastReason='cast_rate_cap';return false;}
    W.KVPV_PLAYER_ASK_AT=Date.now();
    ST.finishCursor=(ST.finishCursor+1)%5;
    const signalsBefore=dispatch.signals+dispatch.unverifiable;
    r.c.combat(id); // through the existing native finish combat wrapper
    if(dispatch.signals+dispatch.unverifiable>signalsBefore)ST.fastCasts++;
    ST.lastReason='dungeon_finish_basic_cast';
    return true;
  }
__esmLocal238=dungeonFinishBasic;

  

  function onHit(source,marker,damage,flags,receiver){

    if(!ST.running)return;hitDiagnostics.received++;

    // Tuyet Hoc dispatches at exactly its native cooldown rate but almost never
    // confirms, so the open question is where its damage goes - not whether it
    // is cast. `recent` cannot answer that: it holds 16 entries and the pet's
    // 8012 events (about three per second, flagged auxiliary) fill it within
    // seconds, so Tuyet Hoc never survives long enough to be read. This second
    // ring keeps only Tuyet Hoc markers and stamps each one with the verdict
    // onHit reached, so a read either shows TH events being rejected for a
    // named reason or shows that no TH event arrives at all.
    const thMarkerId=Number(marker)/10000;
    const thEntry=Number.isSafeInteger(thMarkerId)&&thMarkerId>=1001&&thMarkerId<=1008
      ?{at:Date.now(),marker:Number(marker),damage:Number(damage),flags:Number(flags),
        source:String(source)===actorId?'self':'other',verdict:'pending'}:null;
    if(thEntry){
      hitDiagnostics.thReceived++;
      hitDiagnostics.thRecent.push(thEntry);
      if(hitDiagnostics.thRecent.length>24)hitDiagnostics.thRecent.shift();
    }

    const reject=__captureESMFunction((__esmLocal241=(reason=>{hitDiagnostics.rejected[reason]=(hitDiagnostics.rejected[reason]||0)+1;
      if(thEntry&&thEntry.verdict==='pending')thEntry.verdict=reason;

      if(String(source)===actorId){hitDiagnostics.recent.push({at:Date.now(),reason,source:String(source),receiver:String(receiver),marker:Number(marker),damage:Number(damage),flags:Number(flags)});if(hitDiagnostics.recent.length>16)hitDiagnostics.recent.shift();}})),"reject");

    if(String(source)!==actorId){reject('foreign_source');return;}

    if(String(receiver)!==identity(ST.target)){reject('wrong_receiver');return;}

    // A miss still produces an event: the client flags it 8 (dodge) with damage
    // 0, and the marker still carries the skill id. Counting those by id is what
    // separates "the server never processed the cast" from "the cast landed and
    // missed" - the two need opposite fixes. Tuyet Hoc lands about 2 of every 34
    // dispatches while its cooldown gate is provably correct (attempts match each
    // skill's own cooldown), so the split decides which side is at fault. Without
    // this the id was thrown away and the question was unanswerable.
    if(!(Number(damage)>0)){
      const zeroId=Number(marker)/10000;
      if(Number.isSafeInteger(zeroId)&&zeroId>0){
        if(ST.zeroById[zeroId]!==undefined)ST.zeroById[zeroId]++;
        else if(ST.zeroByIdCount<64){ST.zeroById[zeroId]=1;ST.zeroByIdCount++;}
        // Evasion accounting. A damage-0 event is the client reporting that the
        // cast produced nothing (a dodge carries flag 8 with damage 0, and the
        // marker still names the skill). It still consumed a cast, so it has to
        // sit in the denominator of damage-per-attempt; otherwise a skill the
        // Boss dodges often keeps its inflated per-hit average and wins slots it
        // does not deserve.
        // Only real rotation members are recorded. isBasic() alone also matches
        // the pet's own skill, and its dodges (39 in one window) would otherwise
        // occupy evidence rows that no cast can ever fill.
        if(isBasic(zeroId)&&(thGap.measured.has(zeroId)||
          (Array.isArray(ST.basicPool)&&ST.basicPool.includes(zeroId)))){
          const row=thGap.measured.get(zeroId)||{hits:0,damage:0};
          row.dodges=(Number(row.dodges)||0)+1;thGap.measured.set(zeroId,row);
        }else if(zeroId>=1001&&zeroId<=1008&&tqFive?.active()){
          const row=cosmic.thMeasured.get(zeroId)||{hits:0,damage:0};
          row.dodges=(Number(row.dodges)||0)+1;cosmic.thMeasured.set(zeroId,row);
        }
      }
      reject('nonpositive_damage');return;
    }

    const raw=Number(marker),id=raw/10000,fl=Number(flags)||0;

    

    if(!Number.isSafeInteger(raw)||raw%10000){reject('unsupported_marker');return;}

    // Damage we dealt that the selector cannot offer: a learned skill outside
    // _rtt/_wet (2016 Tỏa Yêu Phù Chú cd 8s, the 5611..5614 mount line, 4006), a
    // marker-0 proc, or the pet's own skill. None of them can rank a castable
    // skill, so they must never reach calibRow/thMeasured/mixed - but they are
    // still our damage, and dropping them silently made every damage report
    // understate the encounter. Measured on one Tian Quan session: 90 of the 249
    // events we received (36%) died here, including a 113e9 hit from 2016 and a
    // 38e9 crit-mount hit - more than the whole basic total of that window.
    if(!candidate(id)&&!isBasic(id)){
      const amount=Number(damage),row=ST.foreignById[id];
      ST.foreignHits++;ST.foreignDamage+=amount;
      if(row){row.hits++;row.damage+=amount;}
      else if(ST.foreignByIdCount<64){ST.foreignById[id]={hits:1,damage:amount};ST.foreignByIdCount++;}
      // Totals above still count; only the per-id table is capped so a
      // long session with many foreign skill ids cannot grow it forever.
      reject('unsupported_skill');return;
    }

    // 64 (`huixin`) and 256 (`shens`) are damage-TYPE components of a real hit,
    // not auxiliary sources. Measured on one 8005 hit, same millisecond: 46.31e9
    // with flag 257 and 126.14e9 with flag 65 - two numbers, one hit. Rejecting
    // them dropped that damage from every average (24% of 8005 damage on the
    // main actor in a 20s window). 4/16/32/128 stay out: pet, mount, heal and
    // monster-crit-on-player are not our skill's damage.
    if(fl&(4|16|32|128)){reject('auxiliary_flags');return;}

    const d=radius(role().a,ST.target);ST.lastHitDistance=d==null?null:+d.toFixed(2);

    const closeBasic=id===8001&&mixed.hitQuota!==null&&towerFinish()&&canFight();
    // The band only exists on the far rings. Rejecting every hit outside it meant
    // a normal map recorded no damage at all once the package ran there, so
    // nothing was ever verified and the rotation had no evidence to rank on.
    // The ring band is goal+-TQ_CAST_BAND (302..318), not outside()'s
    // 300..310.001. outside() stops one thousandth above the goal, but the mover
    // parks at ~310.6 and castReady now allows up to goal+8, so BOTH the hit and
    // the cast it belongs to were refused by a window narrower than the one the
    // controller actually works in: every cast made in that stretch could never
    // match its own damage and expired as unconfirmed. Measured in the three far
    // towers: 7181 Tuyet Hoc casts against ~117 unconfirmed and ~10 confirmed
    // hits - the damage was dealt, the accounting threw it away.
    const ringGoal=ringScope()?targetDistance():null;
    const inCastBand=dist=>Number.isFinite(dist)&&
      (ringGoal!==null?inRingCastBand(dist,ringGoal):outside(dist));
    if(ringScope()&&!inCastBand(d)&&!closeBasic){reject('hit_outside_trial_band');return;}

    const t=Date.now(),matches=[];
    for(let i=ST.casts.length-1;i>=0;i--){
      const c=ST.casts[i];
      if(!c.used&&c.targetId===identity(ST.target)&&c.scene===scene()&&c.occ===ST.targetOcc&&
        c.id===id&&t-c.time>=0&&t-c.time<=CFG.castTtlMs&&(!ringScope()||inCastBand(c.distance)||closeBasic&&c.finishBasic))matches.push(c);
    }
    const cast=matches[0];

    if(!cast){
      // One server hit can arrive as more than one damage number: the `shens`
      // and `huixin` type components land with the normal one, and a 2-hit
      // Tuyet Hoc cast - skill_effect[14] begins with 2 for 1001/1004/1008, so
      // the second number comes 200..400 ms later - has no cast of its own.
      // Both used to die as `auxiliary_flags` or `no_matching_pending_cast`, so
      // the cast was ranked on part of the damage it actually dealt. Credit the
      // most recent used cast of the same skill and target; a pending cast is
      // always matched first, so this can never steal another cast's hit.
      const extraMs=isBasic(id)?150:600;
      let extra=null;for(const c of ST.casts)
        if(c.used&&c.id===id&&c.targetId===identity(ST.target)&&t-c.time<=extraMs){extra=c;break;}
      if(extra){
        const amount=Number(damage);
        const metric=stats(extra.occ,id);metric.hits++;metric.damage+=amount;
        const cr=calibRow(id,true);if(cr){cr.hits++;cr.damage+=amount;}
        if(tqFive?.active()&&id>=1001&&id<=1008){const row=cosmic.thMeasured.get(id)||{hits:0,damage:0};row.hits++;row.damage+=amount;keepRecentHit(row,amount,!!(fl&2));cosmic.thMeasured.set(id,row);if(ST.thHitAt.length>31)ST.thHitAt.shift();ST.thHitAt.push(t);}
        if(extra.basicCast){mixed.hits++;mixed.damage+=amount;
          if(isBasic(id)){const sample=thGap.measured.get(id)||{hits:0,damage:0};sample.hits++;sample.damage+=amount;keepRecentHit(sample,amount,!!(fl&2));keepRateHit(sample,Date.now());thGap.measured.set(id,sample);}}
        ST.extraHits++;hitDiagnostics.accepted++;if(thEntry)thEntry.verdict='accepted';noteHitRotate(id);
        note('EXTRA-HIT-CREDIT',{id,damage:amount,sinceCastMs:t-extra.time,flags:fl});return;
      }
      reject('no_matching_pending_cast');return;
    }
    hitDiagnostics.accepted++;if(thEntry){thEntry.verdict='accepted';hitDiagnostics.thAccepted++;}noteHitRotate(id);

    // Several same-id basics still pending cannot be attributed to one hit.
    // Count DPS but withhold damage ranking instead of crediting the newest cast.
    if(matches.length>1&&cast.basicCast){
      for(const pending of matches)pending.used=true;
      thGap.ambiguousHits++;
      metrics?.result(cast.serial,true,damage);
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=Number(damage);
      mixed.hits++;mixed.damage+=Number(damage);
      note('BASIC-OVERLAP-HIT-AMBIGUOUS',{id,damage:Number(damage),casts:matches.length});
      return;
    }

    if(cast.basicCast){
      if(isBasic(id)){const sample=thGap.measured.get(id)||{hits:0,damage:0};sample.hits++;sample.damage+=Number(damage);keepRecentHit(sample,damage,!!(fl&2));keepRateHit(sample,Date.now());thGap.measured.set(id,sample);}
      if(cast.mixedBasic&&id===8001&&mixed.hitQuota!==null){mixed.confirmedSinceTH++;mixed.wantBasic=mixed.confirmedSinceTH<mixed.hitQuota;}
      cast.used=true;
      if(cast.mixedBasic&&cast.serial<=ST.castAttempts){ST.basicImpactSerial=cast.serial;ST.basicImpactAt=Date.now();}
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=Number(damage);
      metrics?.result(cast.serial,true,damage);mixed.hits++;mixed.damage+=Number(damage);
      mixed.examples.push({id,bossId:cast.targetId,scene:cast.scene,castDistance:cast.distance,hitDistance:d,damage:Number(damage)});
      if(mixed.examples.length>30)mixed.examples.shift();
      mixed.suspended=false;note('BASIC-CONFIRMED',mixed.examples.at(-1));return;
    }

    cast.used=true;
    if(cast.ambiguousTH){
      // Correlate damage for DPS only, not to any single unique TH cast.
      // It used to add the same damage to the calibration row, so a skill whose
      // hits were never uniquely attributable still climbed the damage average
      // that picks preferredTh — the bot could then prefer a skill on numbers
      // it could not prove. Keep stats()/metrics (DPS) and leave calibRow to
      // uniquely attributed pairs.
      tqIdleFill.ambiguousHits++;
      metrics?.result(cast.serial,true,damage);
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=Number(damage);
      note('TH-OVERLAP-HIT-AMBIGUOUS',{id,damage:Number(damage)});
      return;
    }
    ST.confirmedPairs++;

    if(cast.burstSerial!=null){let g=null;for(const x of burst.history)
      if(x.serial===cast.burstSerial){g=x;break;}
      if(g){g.confirmed.push(id);g.matchedDamage+=Number(damage);}}

    metrics?.result(cast.serial,true,damage);settle(cast,true);

    const k=key(cast.occ,id),set=ST.proofs.get(k)||new Set();set.add(cast.serial);
    // verified() only needs size>=minCastConfirmations; cap the serial
    // set so a long session cannot grow it without bound.
    while(set.size>Math.max(16,CFG.minCastConfirmations*4))set.delete(set.values().next().value);
    ST.proofs.set(k,set);boundMap(ST.proofs,64);

    const observations=ST.evidence.get(k)||[];observations.push({castDistance:cast.distance,hitDistance:d});if(observations.length>100)observations.shift();ST.evidence.set(k,observations);boundMap(ST.evidence,64);

    const metric=stats(cast.occ,id);metric.hits++;metric.damage+=Number(damage);
    const cr=calibRow(id,true);if(cr){cr.hits++;cr.damage+=Number(damage);cr.proofs++;
      const v=Math.min(Number(cast.distance)||0,Number(d)||0);if(v>cr.distance)cr.distance=v;}
    // thSeen counts every expired TH cast, so thLanded must count every matched
    // TH cast too. tqFive only gates the separate cosmic learning table; tying
    // the landing-rate sample to it makes attemptBudget collapse to 3 whenever
    // the flag is off at hit time (stage change, profile reload), starving the
    // strong skills again. EXTRA-HIT-CREDIT above still never lands a cast.
    if(id>=1001&&id<=1008){ST.thLanded++;if(ST.thHitAt.length>31)ST.thHitAt.shift();ST.thHitAt.push(t);
      // Confirmed ult: the client restarted its real cooldown at cast time, so
      // hold this id for exactly that long now instead of paying for rejections.
      thSelfHold(id,t);thAnimConfirm(id);
      if(tqFive?.active()){const row=cosmic.thMeasured.get(id)||{hits:0,damage:0};
        row.hits++;row.damage+=Number(damage);keepRecentHit(row,damage,!!(fl&2));cosmic.thMeasured.set(id,row);}}

    note('CONFIRMED',{id,castDistance:cast.distance,hitDistance:+d.toFixed(2),pairs:set.size});

  }
__esmLocal240=onHit;


  

  function unlisten(){ST.tqSelectedNative=null;resetThGap();cosmicReset();metrics?.close(ST.running?'target_changed':'stopped');if(ST.target){try{ST.target.off?.(1012,ST.owner,onHit);}catch(_){__getKVPV20()?.diagnostics?.record(_);}}ST.target=null;ST.targetOcc=null;ST.targetKey=null;ST.casts=[];ST.targetLostAt=0;}
__esmLocal246=unlisten;


  

  function listen(t){
    const targetKey=identity(t)+'/'+String(prop(t,'occ'))+'/'+scene();
    if(t===ST.target&&targetKey===ST.targetKey)return;
    const previousTargetKey=ST.targetKey;
    const sameScene=previousTargetKey?previousTargetKey.endsWith('/'+String(scene())):false;
    unlisten();
    if(!eligible(t))return;
    // A wave change inside the same map keeps the skill lock; only a real map
    // change starts a new calibration. Per-boss stats still reset as before.
    if(previousTargetKey&&!sameScene&&thCalibration.autoLocked){
      thCalibration.autoLocked=false;thCalibration.skillId=null;thCalibration.completedAt=null;
      thCalibration.reason='new_boss_recalibration';ST.mode='SCAN';
    }
    ST.target=t;ST.targetKey=targetKey;ST.lastGoodTarget=t;ST.lastGoodTargetKey=targetKey;ST.graceUntil=0;ST.graceStreak=0;
    ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;
    ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;ST.arrivalSample=null;ST.arrivalSnap=false;
    ST.basicImpactSerial=null;ST.lastInvocation=-Infinity;ST.lastDispatchAt=Date.now();ST.skillCursor=0;ST.moveGoal=null;ST.lastMove=-Infinity;
    ST.positioning=true;ST.lastOwnerPhase=null;burst.nextAt=0;
    if(mixedTargetKey!==targetKey){
      mixedTargetKey=targetKey;mixed.primaryStreak=0;mixed.rotationCursor=0;
      mixed.wantBasic=mixed.primary&&(mixed.hitQuota===null||mixed.confirmedSinceTH<mixed.hitQuota);
      mixed.suspended=false;mixed.unconfirmed=0;mixed.ready.clear();hitDiagnostics.received=0;
      hitDiagnostics.accepted=0;hitDiagnostics.rejected={};hitDiagnostics.recent=[];
      hitDiagnostics.thRecent=[];hitDiagnostics.thReceived=0;hitDiagnostics.thAccepted=0;
      ST.foreignHits=0;ST.foreignDamage=0;ST.foreignById={};ST.foreignByIdCount=0;ST.thHitAt=[];
      mixed.attempts=0;mixed.hits=0;mixed.damage=0;mixed.examples=[];
    }
    ST.targetOcc=Number(prop(t,'occ'));
    metrics?.open({key:targetKey,bossId:identity(t),bossName:String(prop(t,'name')??''),actor:actorId,occ:ST.targetOcc,scene:scene()});
    try{t.on?.(1012,ST.owner,onHit);}catch(e){ST.lastError='listen: '+String(e);}
  }
__esmLocal247=listen;


  

  

  function orderIndexOf(order){const m=new Map();for(let i=0;i<order.length;i++)m.set(Number(order[i]),i);return m;}
  function selectBasic(native,selector,all,mode,occ,d){

    const basicWait=tqFive?.active()?tqFive.wait():mixed.basicPaceMs,now=Date.now(),trial=cooldownForce.enabled&&(tqFive?.active()||mixed.enabled)&&basicWait!==null;

    const rotation=basicRotation(),order=rotate(rotation,mixed.rotationCursor);
    const orderIndex=orderIndexOf(order);
    const basicFallback=__captureESMFunction((__esmLocal258=((a,b)=>{
      if(basicSolo4100Active()){
        const ai=indexOfId(basicSolo4100Prior,Number(a[0])),bi=indexOfId(basicSolo4100Prior,Number(b[0]));
        if(ai!==bi&&ai>=0&&bi>=0)return ai-bi;
      }
      return rotation.length?(orderIndex.get(Number(a[0]))??order.length)-(orderIndex.get(Number(b[0]))??order.length):Number(a[0])-Number(b[0]);
    })),"basicFallback");

    const basicRowEligible=__captureESMFunction((__esmLocal259=(row=>catalogBasicId(row?.[0])&&(!mixed.primary||(rotation.length?rotation.includes(Number(row[0])):Number(row[0])===primaryBasicId()))&&allowed(Number(row[0]),occ,d)&&Number.isFinite(Number(row[1]))&&(!basicSolo4100Active()||Number(row[1])<now))),"");
    // strongestThGapBasic() rebuilds basicRotation() -> learnedBasics() (two
    // array spreads, a map, a filter, a Set and a sort) and then maps, filters
    // and sorts a fresh copy of the gap samples. It sat inside the comparator, so
    // one basic pick ran that whole chain once per comparison. thGap.measured
    // cannot change inside one synchronous sort, so resolve the winner once.
    const thGapBest=thGap.picking?strongestThGapBasic():null;
    const rows=[];
    for(const row0 of all){if(!basicRowEligible(row0))continue;
      let row=row0;
      if(trial){const id=Number(row[0]),copy=copyList(row);
        if(!mixed.ready.has(id))mixed.ready.set(id,Number(row[1])<now?0:now+Math.min(basicWait,Math.max(0,Number(row[1])-now)));
        copy[1]=mixed.ready.get(id);copy[2]=basicWait;row=copy;}
      if(Number(row[1])<now)rows.push(row);}
    rows.sort((a,b)=>{
        if(thGapBest!==null){const ap=Number(a[0])===thGapBest,bp=Number(b[0])===thGapBest;if(ap!==bp)return ap?-1:1;}
        return basicSolo4100Active()?basicFallback(a,b):rotation.length?(orderIndex.get(Number(a[0]))??order.length)-(orderIndex.get(Number(b[0]))??order.length):Number(stats(occ,Number(b[0])).hits>0)-Number(stats(occ,Number(a[0])).hits>0);
      });
    if(cosmicActive()&&!thGap.picking)cosmicRank(rows,'basic',basicFallback);

    const nativeBasicReady=new Set();
    for(const row of all)if(catalogBasicId(row?.[0])&&Number.isFinite(Number(row?.[1]))&&Number(row[1])<now)
      nativeBasicReady.add(Number(row[0]));
    const id=Number(guardedNative(native,selector,[rows,[],mode]));
    // The rotation advances in the selector hook, on the cast that is actually
    // issued. Advancing here too would double-count every basic of the block.
    ST.tqSelectedBasic=catalogBasicId(id)&&nativeBasicReady.has(id)?{id,at:Date.now(),targetId:identity(role().c?.target),scene:scene()}:null;

    if(trial&&catalogBasicId(id)){const picked=rowById(rows,id);if(picked)mixed.ready.set(id,Math.max(now+basicWait,Number(picked[1])||0));}

    return id;

  }
__esmLocal257=selectBasic;


  function bind(r){__getKVPV1()?.release?.();if(ST.s?.obj===r.s&&ST.c?.obj===r.c&&r.s?._f7t===ST.s.fn&&r.c?.combat===ST.c.fn){ST.hookForeignSince=0;return true;}

    if(ST.s?.obj===r.s&&ST.c?.obj===r.c){

      // HitRun temporarily wraps our function while dodging/healing. Keep that

      // exact chain intact; rewrapping it would multiply attempts each scan.

      if(r.s?._f7t===ST.s.fn&&r.c?.combat?.__KVPV_GUARD_PARENT===ST.c.fn){ST.hookForeignSince=0;return true;}

      // A foreign wrapper that persists is not a refresh-the-tab state:
      // after a grace window (escalating if it keeps rewrapping), rebind
      // through the hook chain with the foreign wrapper as base, so the
      // cast owner self-recovers instead of hook_failed forever.
      const now=Date.now();
      if(!ST.hookForeignSince)ST.hookForeignSince=now;
      const grace=Math.min(30000,2000*2**Math.min(Number(ST.hookRebinds)||0,4));
      if(now-ST.hookForeignSince<grace){ST.lastError='External skill/combat hook; waiting before rebind';return false;}
      ST.hookForeignSince=0;ST.hookRebinds=(Number(ST.hookRebinds)||0)+1;
      note('HOOK-REBIND',{rebinds:ST.hookRebinds});

    }

    unbind();

    attachDispatch(r.a);

    const s=hook(r.s,'_f7t',__captureESMFunction((__esmLocal267=(native=>__captureESMFunction((__esmLocal268=(function(active,common,mode){
      if(W.KVPV_SKILL_SWEEP_CALL===true)return native.apply(this,arguments);
      if(ST.running&&this===r.s&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&!basicSolo4100Active()&&!thGap.picking&&!(towerFinish()&&canFight())){
        if(!ST.playerSweep)ST.playerSweep={cursor:0,basicCursor:0,weave:false,basicStreak:0,cdBlocked:false,lastAt:-Infinity,pending:null};
        return Number(W.KVPV_MAP_SKILL_SWEEP?.(this,ST.playerSweep,native)??-1);
      }
      if(tqFive?.active()&&ST.running&&this===r.s&&!transforming()){
        if(gapHolding())return -1;
        // Same ult animation wait as the basic-slot path: no second ult (and no
        // basic) until the previous pose finished, bounded by thAnimMaxMs.
        if(thAnimHolding(Date.now(),r.c))return -1;
        if(Date.now()-ST.lastInvocation<currentPace())return -1;
        const all=concatRows(active,common),occ=Number(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);
        const pickBasic=__captureESMFunction((__esmLocal269=(()=>selectBasic(native,this,all,mode,occ,d))),"pickBasic");
        if(basicSolo4100Active()||thGap.picking){
          const cooldownReady=thGap.picking?thGapNativeReady(r.c):nativeReady(r.c);
          let readyBasic=false;for(const row of all)
            if(catalogBasicId(row?.[0])&&Number.isFinite(Number(row?.[1]))&&Number(row[1])<Date.now()){readyBasic=true;break;}
          if(mode!==1||!eligible(r.c?.target)||!castReady()||(!cooldownReady&&(!readyBasic||animationPlaying(r.c)))||Date.now()-ST.lastInvocation<currentPace())return -1;
          return pickBasic();
        }
        if(mode!==1||!eligible(r.c?.target)||!castReady()||!(tqCastBand(d,targetDistance()??CFG.goal)||outside(d)))return -1;
        const now=Date.now();
        const ready=[];for(const row of (Array.isArray(active)?active:[]))if(tqActiveRowReady(row,now))ready.push(row);
        const thGate2=thReadyGate(all,now),thIds=[];
        for(const id of ((tqFive.allowsTuyetHoc()||pilot4100THOnly())?tqLearnedTuyetHocIds():[]))
          if(thGate2.castable(id)&&!thRejected(id,now))thIds.push(id);
        // Honour the cold-skill rule that already exists for the ranking path
        // (TH_COLD at :976, dead = 0 hits after 3 attempts -> tail). The tower
        // ignored it: it walked thIds with a plain cursor, so a skill that has
        // never landed still took 1/N of the ult slots. Measured live on
        // 1bef0165b197, 357 s window: 1008 was asked 17 times, hit 0 times, for
        // 0 damage while the other ults were doing 11.8..32.4B per attempt.
        // Tail, never removal: if every ult is cold the full list is kept, so
        // the roster cannot starve and a late landing is still possible.
        const thLive=[];for(const id of thIds){const m=calibRow(id);
          if(!(m&&Number(m.hits)===0&&Number(m.attempts)>=TH_COLD.attempts))thLive.push(id);}
        if(thLive.length&&thLive.length<thIds.length)ST.thColdSkips=(Number(ST.thColdSkips)||0)+1;
        const thPool=thLive.length?thLive:thIds;
        // Shared with the basic-slot path: the ask gate reads this so a ready
        // ult is never delayed by the 500ms basic gap.
        ST.thReadyCount=thIds.length;
        const rest=[];if(!pilot4100THOnly())for(const row of ready)if(tqSkillThuong(row?.[0]))rest.push(row);
        const thuongSeen=new Set();
        const gapIds=gapIdsOf(this,false);
        const thuong=[];
        if(!pilot4100THOnly())for(const rows of [active,common])
          if(Array.isArray(rows))for(const row of rows){const id=Number(row?.[0]);
            if(tqThuongRowReady(row,now)&&!gapIds.has(id)&&!thuongSeen.has(id)){thuongSeen.add(id);thuong.push(row);}}
        if(!thIds.length&&!rest.length&&!thuong.length)return -1;
        const basicStreak=Number(ST.tqBasicStreak)||0;
        // Weave frequency comes from comboPolicy.cadence, the same number the
        // basic-slot path uses (:2824). It used to be a literal 3 here, so
        // "more Tuyet Hoc" had to be tuned twice and could silently disagree.
        // 2026-12-09 user order "ưu tiên tuyệt học hơn" lowered it to 2, and
        // 2026-12-10 it went to 1 (one ult per normal cast), then to 6 on the
        // 2026-12-10 "5 đòn thường + 1 skill tuyệt học" order. Because this gate
        // is `basicStreak+1>=thWeave` and the basic branch resets on
        // `next>=thWeave`, 6 produces five normal casts followed by one ult.
        // The `||2` is only the pre-configure fallback, i.e. before
        // applySkillPackage has pushed the package value in: it stays
        // conservative on purpose, because a fallback equal to the aggressive
        // value would turn any failure to configure the policy into "ult on
        // every slot" silently.
        const thWeave=Math.max(1,Number(comboPolicy.cadence)||2);
        // User order 2026-12-08: the three far towers are basic-first. Measured
        // in Thien Quan on build a6ef828d804f, one Tuyet Hoc attempt was worth
        // ~0.84e9 against ~5.12e9 for a basic 8005 attempt on the same window
        // (4.67e9 per landed hit x the 18% landing rate), so every slot the
        // weave handed to an ult cost roughly six times what the basic would
        // have dealt. Tuyet Hoc now only fills a slot when nothing else is
        // ready, which keeps the ults available for the all-cooldown windows
        // without letting them compete with basics. pilot4100THOnly() is a
        // separate user mode and still wins.
        // 2026-12-09 the user overrode that trade-off: TH now takes one slot in
        // `thWeave` basics. When every TH is cooling the branch below keeps the
        // weave armed and casts a basic in the same slot, so the cost of the
        // extra slots is only the asks, not lost casts.
        // 2026-12-10 user order "phai xen lan skill thuong vao nua": 'tuyet_hoc_first'
        // used to short-circuit this weave, so any tick with one ready ult swept
        // and the ult took 100% of the slots. Measured on build d3281a3eccc8 in
        // Thien Quan: thGate.readyCount 8 for the whole window and the normal
        // skill pool never fired once. Priority now means "the ult opens the
        // cycle and is never delayed by the basic gap", not "the ult owns every
        // slot": one ult per thWeave normal casts. The same-tick fallback below
        // still fires the ult when nothing else is ready, so this cannot idle.
        const sweep=thIds.length>0&&(pilot4100THOnly()||
          (skillPriority==='tuyet_hoc_first'?basicStreak+1>=thWeave:CFG.towerBasicFirst===false&&ST.tqWeaveTuyet===true)||
          (!thuong.length&&!rest.length));
        if(!sweep&&thIds.length)ST.thBasicFirstSkips=(Number(ST.thBasicFirstSkips)||0)+1;
        // Split the TH slots by WHAT they displaced. Measured live on
        // 812c091d6b42: thRejectHeld 170 vs thSelfHeld 178, i.e. only ~51% of
        // ult asks ever land. Whether that half is expensive depends entirely on
        // this split, and nothing measured it:
        //   overBasic - a ready basic existed, so the ult took its slot. A
        //               refused ult here costs ~7.5B (basic 8001 measured).
        //   overRest  - only normal actives were ready; a smaller loss.
        //   overIdle  - nothing else was ready, so the ask was close to free and
        //               a refusal costs almost nothing.
        // cadence has to be set from this ratio: if most TH slots are overIdle,
        // raising the ult share is free damage (ult 11.8..32.4B per attempt vs
        // basic 7.51B); if most are overBasic, the 49% refusal rate is being paid
        // in lost basics and the weave must stay conservative.
        if(sweep){
          if(thuong.length)ST.tqThOverBasic=(Number(ST.tqThOverBasic)||0)+1;
          else if(rest.length)ST.tqThOverRest=(Number(ST.tqThOverRest)||0)+1;
          else ST.tqThOverIdle=(Number(ST.tqThOverIdle)||0)+1;
        }
        // Same filler pace as the basic-slot path, and only after the TH pool
        // above has been resolved for this tick: a ready ult is never held by
        // the 500ms gap. Tower scenes only (this whole block is tqFive-gated).
        // The 500ms cadence is a BASIC rule (user order 2026-12-09). This pool is
        // the normal actives, not the basic block, so charging them the basic gap
        // put a hard 500ms stutter between two different skills - the exact
        // "khong muot" symptom. Basics keep 500ms; anything else uses the
        // ordinary ask gap. A TH commit never stamps lastBasicCastAt, so an ult
        // slot is never gated here either.
        if(!sweep){const gapMs=isBasic(Number(ST.tqSelectedNative?.id))?basicAskGap():askGap();
          if(now-Number(ST.lastBasicCastAt||0)<gapMs){
            // Only the basic branch counts: the 30 ms ask gap on normal actives is
            // not a damage ceiling, and mixing them would make the counter look
            // like the 500 ms floor is binding when it is not.
            if(gapMs===basicAskGap())ST.basicGapSkips=(Number(ST.basicGapSkips)||0)+1;
            return -1;
          }}
        // Offer a WINDOW of ult candidates in ONE native call instead of exactly
        // one. mapSkillSweep already walks a 5-deep fallback chain (:2937); the
        // tower offered a single id, so when the native selector refused it the
        // whole slot was lost. That was survivable at cadence 2, because the
        // next tick was a basic tick, but cadence 1 (2026-12-10) makes every
        // tick an ult tick - one refusal per tick is then one lost cast per
        // tick. Several rows in a single call lets the native selector do the
        // choosing, so there is no second ask-gate to open and no extra call.
        const thTry=5;
        const thStart=sweep?(ST.tqTuyetCursor%thPool.length):0;
        const pool=sweep?null:(thuong.length?thuong:rest);
        const offset=sweep?0:(pool.length?ST.skillCursor%pool.length:0);
        let ordered;
        if(sweep){ordered=[];for(let i=0;i<thPool.length&&ordered.length<thTry;i++)ordered.push([thPool[(thStart+i)%thPool.length],0,0]);}
        else ordered=rotate(pool,offset);
        // Publish the tower's basic pool. This is NOT cosmetic: the zero-damage
        // path (:3992) only records a dodge when the id is already measured or
        // present in ST.basicPool, so with basicPool left over from the last map
        // sweep every dodge of a tower basic was dropped. The boss-evaded skill
        // then kept an inflated per-hit average and went on winning slots - the
        // exact failure the dodge accounting was added to prevent, and it bites
        // hardest in the towers because that is where the bosses are. Assign only
        // on change so the 1 ms selector hook does not allocate every tick.
        if(!sweep){
          const ids=[];
          for(const row of pool){const n=Number(row?.[0]);if(isBasic(n)&&!ids.includes(n))ids.push(n);}
          const prev=Array.isArray(ST.basicPool)?ST.basicPool:[];
          let poolChanged=ids.length!==prev.length;
          if(!poolChanged)for(let i=0;i<ids.length;i++)if(ids[i]!==prev[i]){poolChanged=true;break;}
          if(poolChanged)ST.basicPool=ids;
        }
        const pickTH=__captureESMFunction((__esmLocal272=(()=>Number(guardedNative(native,this,[ordered,[],mode])))),"pickTH");
        const id=pickTH();
        if(!hasRowId(ordered,id)){
          // Every ult in the window was refused. Record it against the head so
          // thRejected() drops that id from thIds next tick: the cursor does not
          // advance on failure, so without this the same head would be offered
          // forever and, at cadence 1, no basic would ever take the slot. Once
          // all of them are held thIds is empty, sweep goes false and basics
          // flow again - bounded by the roster size, not by a 30 s cooldown.
          if(sweep)thReject(Number(thPool[thStart]));
          return -1;
        }
        if(sweep){ST.tqTuyetCursor=(ST.tqTuyetCursor%thPool.length)+1;ST.tqBasicStreak=0;ST.tqWeaveTuyet=!thuong.length;}
        else if(!thIds.length&&isBasic(id)){
          // Every Tuyet Hoc is in its real cooldown/reject backoff: this basic
          // fills the slot and the weave stays armed, so the first ult due
          // takes the very next slot instead of waiting a fresh cadence.
          ST.thCooldownBasicFills=(Number(ST.thCooldownBasicFills)||0)+1;
          ST.tqBasicStreak=Math.max(basicStreak,thWeave-1);
          ST.tqWeaveTuyet=CFG.towerBasicFirst===false;
          ST.skillCursor=(offset+1)%pool.length;
        }
        else{const next=basicStreak+1;ST.tqBasicStreak=next>=thWeave?0:next;ST.tqWeaveTuyet=CFG.towerBasicFirst===false&&thIds.length>0&&next>=thWeave;ST.skillCursor=(offset+1)%pool.length;}
        ST.tqSelectedNative={id,at:Date.now(),targetId:identity(r.c?.target),scene:scene()};
        return id;
      }

      if(CFG.basicOnly&&ST.running&&this===r.s&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false){

        if(scopeStatus()?.kind==='TRU_TIEN'&&!eligible(r.c?.target))return guardedNative(native,this,[active,common,mode]); // Let native acquire a target; no forced casting.
        if(!eligible(r.c?.target)||!(towerFinish()?canFight():castReady())||!nativeReady(r.c))return -1;

        // basicRotation() -> learnedBasics() rebuilds a Set, two array spreads,
        // a map, a filter and a sort on every call. It sat inside the filter
        // callback, so one basic pick ran that whole chain once per native row.
        // basicRotation() only reads tqFive/mixed.rotation and the learned rows,
        // and the callback below only reads row[0], so the primary basic cannot
        // change inside one synchronous filter: resolve it once and compare ids.
        const primaryBasic=basicRotation()[0]??mixed.rotation[0]??8001;
        const rows=[];for(const table of [active,common])if(Array.isArray(table))for(const row of table)if(Number(row?.[0])===primaryBasic)rows.push(row);

        return selectBasic(native,this,rows,mode,Number(prop(r.c.target,'occ')),radius(r.a,r.c.target));

      }

      if(ST.running&&this===r.s&&!transforming()&&!burst.dispatch&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&Date.now()-ST.lastTHAt<CFG.afterTHWaitMs)return -1;

      if(ST.running&&this===r.s&&towerFinish()&&canFight()&&!transforming()){

        const filter=rows=>filterRows(rows,row=>catalogBasicId(row?.[0])?selectedBasic(row[0]):mixed.hitQuota===null||catalogActiveId(Number(row[0]))||mixed.confirmedSinceTH>=mixed.hitQuota);

        return guardedNative(native,this,[filter(active),filter(common),mode]);

      }

      if(ST.running&&this===r.s&&mode===2&&transforming()&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false){

        if(!eligible(r.c?.target)||!castReady()||!nativeReady(r.c)||((pacer||scopedCombat()||tqFive?.active())&&Date.now()-ST.lastInvocation<currentPace()))return -1;

        const occ=Number(prop(r.c.target,'occ')),dist=radius(r.a,r.c.target);

        const filter=rows=>filterRows(Array.isArray(rows)?rows:[],row=>allowed(Number(row?.[0]),occ,dist));

        return guardedNative(native,this,[filter(active),filter(common),mode]);

      }

      if(!ST.running||this!==r.s||mode!==1||(__getKVPV4()??__getKVPV17())?.inside?.()===false)return native.apply(this,arguments);

      if(!eligible(r.c?.target)||!Array.isArray(active))return -1;

      // Hit-rotate: one Tuyet Hoc, then the whole five-basic block, then the
      // next Tuyet Hoc. The block start is pinned so the five basics go out in
      // rotation order instead of being re-sorted by damage.
      if(hitRotate.enabled&&!transforming()){
        const wantTh=hitRotate.phase==='th';
        mixed.wantBasic=!wantTh;
        if(!wantTh){const rot=basicRotation();if(rot.length)mixed.rotationCursor=hitRotate.basicAt%rot.length;}
      }

      if(mixed.enabled&&!mixed.suspended&&mixed.wantBasic){

        if(castReady()&&nativeReady(r.c)){

          const occ=Number(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);

          const picked=selectBasic(native,this,concatRows(active,common),mode,occ,d);

          if(isBasic(picked)){advanceRotation(picked);return picked;}

        }

        // Nothing in the block is castable right now. Drop the preference and
        // fall through to the Tuyet Hoc path in this same tick instead of
        // returning -1, so a cooling block never idles the actor.
        if(hitRotate.enabled){hitRotate.fallbacks++;mixed.wantBasic=false;}

      }

      const dist=radius(r.a,r.c.target),occ=Number(prop(r.c.target,'occ'));

      if(!castReady()||(!burst.dispatch&&!nativeReady(r.c))||!(tqCastBand(dist,targetDistance()??CFG.goal)||outside(dist))||((pacer||scopedCombat()||tqFive?.active())&&!burst.dispatch&&Date.now()-ST.lastInvocation<currentPace())){
        if(hitRotate.enabled&&!mixed.wantBasic){hitRotate.fallbacks++;mixed.wantBasic=true;}
        ST.skillWaits++;return -1;
      }

    // tianQuanThMode() builds two full status() objects (06 boss mode + far
    // scope). It sat inside the per-row and per-id filters below, so one ask
    // built 2*(rows+roster) of them. ST.mode and both statuses are fixed for the
    // whole synchronous dispatch, so snapshot it once and reuse.
    const thModeNow=tianQuanThMode();
    const filter=rows=>Array.isArray(rows)?filterRows(rows,x=>!isBasic(x?.[0])&&(!thModeNow||isTuyetHocSkill(Number(x?.[0]))&&!(ST.mode==='STRICT'&&thCalibration.autoLocked&&(thCalibration.skillId===null||Number(x?.[0])!==thCalibration.skillId)))&&allowed(Number(x?.[0]),occ,dist,thModeNow)&&(!burst.dispatch||(Number(x[0])===burst.desired&&Number.isFinite(Number(x[1]))&&Number(x[1])<Date.now()))):[];

      // Rotate the original native rows so SCAN exercises the whole ready kit.

      // Rows and their cooldown timestamps are never copied or rewritten.

      const roster=[];for(const x of skillNames())if(!thModeNow||isTuyetHocSkill(Number(x.id)))roster.push(x.id);
      const offset=roster.length?ST.skillCursor%roster.length:0;

      const order=rotate(roster,offset);
      const orderIndex=orderIndexOf(order);


      // Damage per ATTEMPT, not per landed hit. A skill that is dodged or
      // never confirms still consumed a cast; ranking by damage/hit overrates
      // it and lowers real DPS. Same basis as the basic ranking (#62), with
      // two attempts of evidence before it can outrank a proven row.
      // stats() builds an "occ/id" key on every call, so the comparator used to
      // rebuild it twice per comparison. occ and the counters are fixed for the
      // whole dispatch, so memoise per dispatch instead.
      const scoreCache=new Map();
      const score=__captureESMFunction((__esmLocal285=(id=>{const n=Number(id);
        let v=scoreCache.get(n);
        if(v===undefined){const m=stats(occ,n),attempts=Number(m.attempts)||0;
          v=attempts>=2?Number(m.damage)/attempts:0;scoreCache.set(n,v);}
        return v;})),"score");

      const ranked=__captureESMFunction((__esmLocal286=(rows=>filter(rows).sort(__captureESMFunction((__esmLocal287=((a,b)=>{

      const tower=isTowerKind(scopeStatus().kind)||scopeStatus().kind==='TRU_TIEN',fairTurn=ST.castAttempts%damageFirst.fairEvery===0;
        if((damageFirst.enabled||skillPriority==='tuyet_hoc_first'||tower&&!mixed.enabled)&&!fairTurn&&!hitRotate.enabled){const delta=score(b[0])-score(a[0]);if(delta)return delta;}

        return (orderIndex.get(Number(a[0]))??order.length)-(orderIndex.get(Number(b[0]))??order.length);

      })),"")))),"ranked");

      const picked=Number(guardedNative(native,this,[ranked(active),ranked(common),mode]));

      if(allowed(picked,occ,dist)){advanceRotation(picked);ST.seen.add(picked);return picked;}

      if(mixed.enabled&&!mixed.suspended&&nativeReady(r.c)){

        const basic=selectBasic(native,this,concatRows(active,common),mode,occ,dist);if(isBasic(basic)){advanceRotation(basic);return basic;}

      }

      // A forced kind with nothing ready must not idle the actor: drop the
      // preference so the other kind can cast on the next tick.
      if(hitRotate.enabled){hitRotate.fallbacks++;mixed.wantBasic=!mixed.wantBasic;}

      ST.skillWaits++;return -1;

    })),""))),""));

    if(!s){ST.lastError='Selector hook unavailable';return false;}

    const c=hook(r.c,'combat',__captureESMFunction((__esmLocal288=(native=>__captureESMFunction((__esmLocal289=(function(skillId){
      if(W.KVPV_SKILL_SWEEP_CAST===true&&this===r.c){
        // No clock stamp here: invokeNative stamps only on a real 1039
        // signal, so a guard-swallowed sweep cast stays visible as a stall.
        // Sweep casts skip the normal gate block, but without a pending record
        // onHit() cannot match the damage: Skill Package stayed in SCAN forever with
        // zero confirmed hits despite thousands of casts. Record the same
        // minimal cast proof here; cooldown/range/target stay native.
        const id=Number(skillId),occ=Number(prop(this.target,'occ'));
        if(id>0&&Number.isSafeInteger(occ)&&occ>0){
          expire();stats(occ,id).attempts++;const cr=calibRow(id,true);if(cr)cr.attempts++;
          const targetId=identity(this.target),sceneAt=scene(),time=Date.now();
          for(const pending of ST.casts)if(!pending.used&&pending.id===id&&pending.targetId===targetId&&
            pending.scene===sceneAt&&time-pending.time<=CFG.castTtlMs)pending.ambiguousTH=true;
          ST.castAttempts++;
          ST.casts.push({serial:ST.castAttempts,id,occ,targetId,scene:sceneAt,time,
            distance:radius(r.a,this.target),used:false,ambiguousTH:false,
            basicCast:mixed.enabled&&catalogBasicId(id),mixedBasic:mixed.enabled&&catalogBasicId(id),
            burstSerial:burst.active?.serial??null,
            tuningEligible:!catalogBasicId(id)&&!burst.dispatch&&!transforming()&&verified(occ,id)});
          if(ST.casts.length>250)ST.casts.splice(0,ST.casts.length-250);
          metrics?.cast(ST.castAttempts,id,currentPace());
        }
        return invokeNative(native,this,arguments);
      }
      if(ST.running&&this===r.c&&basicSolo4100Active()&&catalogActiveId(Number(skillId))){basicSolo4100.blockedTH++;ST.blocked++;return undefined;}
      if(CFG.basicOnly&&!tqFive?.active()&&ST.running&&this===r.c&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&Number(skillId)!==(basicRotation()[0]??8001)){ST.blocked++;return undefined;}

      if(ST.running&&this===r.c&&!transforming()&&!burst.dispatch&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&Date.now()-ST.lastTHAt<CFG.afterTHWaitMs){ST.blocked++;return;}

      if(ST.running&&this===r.c&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&catalogBasicId(skillId)&&!selectedBasic(skillId)&&!(tqTowerSkillScope()&&tqLiveSelection(skillId))){ST.blocked++;return undefined;}

      if(ST.running&&this===r.c&&towerFinish()&&canFight()&&!transforming()){

        const id=Number(skillId);

        if(mixed.hitQuota!==null){

          if(catalogActiveId(id)&&!isTransformSkill(id)&&mixed.confirmedSinceTH<mixed.hitQuota){ST.blocked++;return;}

          if(id===8001){expire();let pending8001=false;for(const c of ST.casts)
            if(!c.used&&basicPendingBlocks(c)&&c.id===id&&c.targetId===identity(this.target)&&Date.now()-c.time<=CFG.castTtlMs){pending8001=true;break;}
            if(pending8001){ST.blocked++;return;}

            ST.castAttempts++;mixed.attempts++;ST.casts.push({serial:ST.castAttempts,id,occ:Number(prop(this.target,'occ')),targetId:identity(this.target),scene:scene(),time:Date.now(),distance:radius(r.a,this.target),used:false,basicCast:true,mixedBasic:true,finishBasic:true});if(ST.casts.length>250)ST.casts.splice(0,ST.casts.length-250);}

        }

        return invokeNative(native,this,arguments);

      }

      if(ST.running&&this===r.c&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false){

        const id=Number(skillId),occ=Number(prop(this.target,'occ')),d=radius(r.a,this.target);
        const gapBasic=thGap.picking&&isBasic(id)&&id<=8013&&thGapActive(this)&&thGapNativeReady(this);

        const basicCooldownReady=tqBasicDispatchReady(id,this);
        const liveTowerCast=tqLiveSelection(id);
        // One opaque counter used to hide which gate refused the cast, so every
        // "why is it not casting" question needed a rebuild to answer. Name the
        // first failing clause instead; order and short-circuiting are the same.
        // castReady() keeps its own more specific reason (positioning / distance).
        const blockedBy=
          !eligible(this.target)?'target_not_eligible':
          !castReady()?(ST.castBlock||'not_cast_ready'):
          (!burst.dispatch&&!gapBasic&&!basicCooldownReady&&!liveTowerCast&&!nativeReady(this))?'no_ready_skill':
          !allowed(id,occ,d)?'policy_or_range':
          !(tqCastBand(d,targetDistance()??CFG.goal)||outside(d))?'inside_threshold':
          ((pacer||scopedCombat()||tqFive?.active())&&!burst.dispatch&&Date.now()-ST.lastInvocation<currentPace())?'client_pace':
          '';
        if(blockedBy){ST.blocked++;ST.blockedBy[blockedBy]=(ST.blockedBy[blockedBy]||0)+1;if(blockedBy!=='not_cast_ready')ST.castBlock=blockedBy;return undefined;}

        if(animationPlaying(this)&&basicTailReady())ST.basicTailReleases++;

        // Pace clock only: lastDispatchAt/ownerFailStreak advance on a
        // real 1039 signal (or unverifiable dispatch), never on an
        // attempt the native may silently swallow.
        ST.lastInvocation=Date.now();

        let rosterIndex=-1;{let i=0;for(const x of skillNames()){if(x.id===id){rosterIndex=i;break;}i++;}}
        if(!isBasic(id)&&!(tqTowerSkillScope()&&tqLiveSelection(id)))ST.skillCursor=Math.max(0,rosterIndex+1);

        if(mixed.enabled){const order=basicRotation();{const oi=indexOfId(order,id);if(oi>=0)mixed.rotationCursor=(oi+1)%order.length;}mixed.primaryStreak=catalogBasicId(id)?mixed.primaryStreak+1:0;mixed.wantBasic=(mixed.primary?(mixed.hitQuota!==null?mixed.confirmedSinceTH<mixed.hitQuota:mixed.primaryStreak<basicQuota()):!catalogBasicId(id))&&!mixed.suspended;if(catalogBasicId(id))mixed.attempts++;}

        expire();stats(occ,id).attempts++;const cr=calibRow(id,true);if(cr)cr.attempts++;

        // Overlapping same-ID pending casts have ambiguous cast-to-hit identity.
        // They can count toward observed damage but never independent TH range proof.
        const overlap=[];
        if(tqIdleFill.enabled&&ST.tqSelectedNative?.id===id&&ST.tqSelectedNative.targetId===identity(this.target)&&!catalogBasicId(id)&&tqFive?.active()&&tqDistanceOnly())
          for(const c of ST.casts)if(!c.used&&c.id===id&&c.targetId===identity(this.target)&&c.scene===scene()&&Date.now()-c.time<=CFG.castTtlMs)overlap.push(c);
        if(overlap.length){for(const previous of overlap)previous.ambiguousTH=true;tqIdleFill.repeatCalls++;}
        ST.castAttempts++;ST.casts.push({serial:ST.castAttempts,id,occ,targetId:identity(this.target),scene:scene(),time:Date.now(),distance:d,used:false,ambiguousTH:overlap.length>0,basicCast:mixed.enabled&&catalogBasicId(id),mixedBasic:mixed.enabled&&catalogBasicId(id),burstSerial:burst.active?.serial??null,tuningEligible:!catalogBasicId(id)&&!burst.dispatch&&!transforming()&&verified(occ,id)});

        ST.tqSelectedNative=null;ST.tqSelectedBasic=null;
        if(tqFive?.active()&&catalogBasicId(id)){ST.casts.at(-1).basicCast=true;ST.casts.at(-1).mixedBasic=true;const tqIds=tqFive.ids(),index=indexOfId(tqIds,id);if(index>=0)mixed.rotationCursor=(index+1)%tqIds.length;}

        metrics?.cast(ST.castAttempts,id,currentPace());

        if(ST.casts.length>250)ST.casts.splice(0,ST.casts.length-250);

      }

      gapSkillRetreat(r.a,this.target,skillId);
      return invokeNative(native,this,arguments);

    })),""))),""));

    if(!c){restore(s);ST.lastError='Combat hook unavailable';return false;}

    ST.s=s;ST.c=c;

    if(!guardMovement(r)){unbind();ST.lastError='Movement ownership unavailable';return false;}

    return true;

  }
__esmLocal266=bind;


  

  // Linh Thú, Phúc Oa, Phi Phong and Ngự Thú stay on their default combat.
  const scanMates=Object.freeze([]);
  const scanMate={timer:null,last:{},casts:{},reason:'default',skill:null};
  const scanMateKindCache=new Map();
  function scanMateFightTarget(actor,combat){
    const target=combat?.target;
    if(!scanMateLive(actor)||!scanMateLive(target))return null;
    const type=Number(prop(target,'type'));
    if(type===1)return target;
    if(type===3&&scopeStatus()?.kind==='TRU_TIEN')return target;
    return null;
  }
  function scanMatePart(entity,name){const key=W._d?._Yct?.[name];return key?entity?.getComponent?.(key):null;}
  function scanMateLive(entity){const hp=prop(entity,'hp');return !!entity&&entity.isValid!==false&&Number(prop(entity,'status'))!==1024&&(!Array.isArray(hp)||Number(hp[0])>0);}
  function scanMateVariety(id){return tqSkillVariety(id);}
  function scanMatePick(selector){
    const now=Date.now();let owned=null;
    for(const table of [selector?._rtt,selector?._wet])for(const row of table??[]){
      if(!(Number(row?.[0])>0))continue;
      const variety=scanMateVariety(row[0]);
      if(variety===2||variety===3)continue;
      if(Number(row?.[1])<now)return {id:Number(row[0]),ready:true};
      if(!owned)owned=row;
    }
    return {id:Number(owned?.[0]??-1),ready:false};
  }
  function askScanMate(actor,target,mate){
    const now=Date.now();
    if(now-(scanMate.last[mate.key]??-Infinity)<mate.gap)return;
    const context=prop(actor,mate.prop);
    if(!scanMateLive(context)||Number(prop(context,'type'))!==mate.type)return;
    const combat=scanMatePart(context,'_Het'),selector=scanMatePart(context,'_Eet');
    if(typeof combat?.combat!=='function'||typeof combat?.setTarget!=='function'||typeof selector?._f7t!=='function')return;
    const preview=scanMatePick(selector);
    if(!Number.isSafeInteger(preview.id)||preview.id<=0)return;
    // cfg[15] target kind is static per skill id; cache bounded.
    let targetKind=scanMateKindCache.get(preview.id);
    if(targetKind===undefined){
      const cfg=W._Ba?._Jtt?._ant?.ins?.getCfgById?.(10000*preview.id+1);
      targetKind=Number(cfg?.[15]);
      if(!cfg||!Number.isFinite(targetKind))return;
      scanMateKindCache.set(preview.id,targetKind);boundMap(scanMateKindCache,64);
    }
    const destination=targetKind===1?actor:target;
    combat.setTarget(destination,targetKind);
    if(combat.target!==destination||combat.isValidTarget?.(targetKind)!==true)return;
    if(typeof combat.isValidRange==='function'&&combat.isValidRange()!==true)return;
    const selected=preview.ready?Number(selector.selectSkill?.()):Number(selector._f7t.call(selector,[[preview.id,0,0]],[],1));
    if(selected!==preview.id)return;
    scanMate.last[mate.key]=Date.now();
    combat.combat(selected,0,targetKind);
    scanMate.casts[mate.key]++;scanMate.skill=selected;scanMate.reason=mate.key+'_asked';
  }
  function askScanMates(){W.KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES=false;scanMate.reason='default';}
  function ensureScanMates(){
    if(scanMate.timer!=null){W.clearInterval(scanMate.timer);scanMate.timer=null;}
    W.KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES=false;
  }
  // Stall watchdog. Every early return in tick() is a legitimate gate on its own,
  // but together they can park the controller indefinitely: a centre tap waiting
  // on the movement lane, a positioning pause, ring recovery, a burst gap, a stale
  // weave/pending pair, a strict-chain token nobody confirms. From the player
  // side all of them look identical - the actor stands still and casts nothing.
  // This measures the OUTCOME instead of the cause: no native dispatch for
  // stallMs while a native-ready skill and a live non-player target exist. It then
  // clears the soft local gates and forces exactly one cast. Bounded by
  // stallRetryMs so it can never fight the controller every tick, and it keeps
  // every hard gate: manual entry, event hold, hidden tab, dead actor, halted,
  // non-FIGHT phase, native target validity.
  function stallWatchdog(r,scope){
    const now=Date.now();
    const ms=Math.max(300,Number(CFG.stallMs)||1500);
    // Run on both foreground and background tabs so a second account tab
    // never stays frozen without automatic cast-stall-bot recovery.
    if(W.KVPV_ENTRY_POLICY?.manual===true)return false;
    if(W.KVPV_EVENT_PRIORITY?.hold?.())return false;
    if(W.__KVPV_UNIVERSAL_HALTED===true)return false;
    // A centre tap is a deliberate bounded walk in then out. The stall watchdog
    // would wipe positioning/moveGoal and force a cast halfway through it,
    // cancelling the only path that re-syncs the boss core (user order
    // 2026-12-13). The tap is bounded by CENTRE_TAP_IN_MS + CENTRE_TAP_OUT_MS
    // and has its own geometry stall detector, so nothing can park here.
    if(ST.centerTap.active===true)return false;
    // An ult animation wait is an intentional pause, not a stall: the ask path
    // returns -1 on purpose until the pose ends, so lastDispatchAt stops
    // advancing for longer than stallMs and the recovery below would fire in the
    // middle of every Tuyet Hoc.
    // 2026-12-10: this used to suppress the watchdog for the full thAnimMaxMs
    // (2500 ms) after every ult commit, regardless of whether the pose was still
    // playing. ST.thAnimAt is stamped on every TH commit, and with the package
    // weaving one ult every ~2.4 s the flag was always inside that window:
    // measured animWait true in 80/80 samples over 20 s while 17 casts landed,
    // i.e. the last-resort recovery for "the actor stands still and casts
    // nothing" was permanently off. Suppress only while the pose is really
    // playing (or the cap has not expired), and release the flag here when it is
    // not, so the watchdog comes back as soon as the animation ends.
    if(thAnimHolding(now,r?.c))return false;
    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true)return false;
    const target=r?.c?.target;
    if(!target||Number(prop(target,'type'))===4)return false;
    if(typeof r.c.isValidTarget==='function'&&r.c.isValidTarget()!==true)return false;
    // A) STRICT cannot act at all when nothing is verified at any distance:
    // targetDistance() returns null and tick() returns before every cast, so the
    // actor stands still forever. start() defaults to STRICT and 09-modes starts
    // BOSS_SKILL in STRICT, so this is the normal first run on any new map.
    // Fall back to SCAN after a bounded wait; STRICT is untouched otherwise.
    // goal_inside_boss_range is the same dead end: the only verified skill
    // proves a distance under CFG.min, tick returns before positioning/cast
    // forever, while SCAN could cast immediately.
    if(ST.mode==='STRICT'&&(ST.lastReason==='waiting_verified_skill'||ST.lastReason==='goal_inside_boss_range')){
      if(!ST.strictStallSince)ST.strictStallSince=now;
      if(now-ST.strictStallSince>=ms*2){
        ST.mode='SCAN';ST.strictStallSince=0;
        ST.strictFallbacks=(Number(ST.strictFallbacks)||0)+1;
        ST.stallLast={at:now,reason:'strict_fallback_scan',castBlock:String(ST.castBlock||'')};
        ST.lastReason='strict_fallback_scan';
        note('STRICT-FALLBACK',{reason:'no verified skill at any distance'});
      }
      return false;
    }
    ST.strictStallSince=0;
    // B) The combat owner is off. Skill Package needs HitRun for canFight(), but nothing
    // in this module ever restarted it, so one owner stop froze every cast while
    // the watchdog stayed blocked by the same gate it was meant to recover from.
    // 09-modes already restarts it in its own watchdog; do the same here, bounded.
    if(!canFight()){
      // HitRun phase stuck (RETREAT/DODGE/KITE_*): canFight() is false, the
      // phase guard silently swallows combat(), and the old watchdog returned
      // here forever because the owner was "running". A legit dodge/kite
      // cycle ends within ~6s; past 8s with no REAL dispatch (1039) it is a
      // wedge: ask the owner to recover to FIGHT, then cast. RETREAT keeps a
      // longer heal window off the far ring (boss cannot reach 305+).
      const ownerNow=combatOwner(),phase=String(ownerNow?.phase??'');
      if(ownerNow?.running===true&&['RETREAT','DODGE','KITE_OUT','KITE_IN'].includes(phase)){
        const sincePhase=Number(ST.lastDispatchAt)||0;
        if(!sincePhase){ST.lastDispatchAt=now;return false;}
        const farPhase=isFarRingKind(farKindOf(scope))||ringScope(scope?.kind);
        const stuckMs=phase==='RETREAT'&&!farPhase?30000:8000;
        if(now-sincePhase>=stuckMs&&now>=Number(ST.ownerNextAt||0)){
          ST.ownerNextAt=now+5000;
          let recovered=null;
          try{recovered=__getKVPV5()?.recoverPhase?.('cast_stall_'+phase.toLowerCase());}catch(_){}
          ST.stallRecoveries=(Number(ST.stallRecoveries)||0)+1;
          ST.stallLast={at:now,reason:'hitrun_phase_stuck_'+phase,idleMs:now-sincePhase,
            silentStreak:dispatch.silentStreak,recovered:recovered?.ok===true};
          ST.lastReason='hitrun_phase_recovered_'+phase;
          note('HITRUN-PHASE-RECOVERY',ST.stallLast);
          if(canFight())fastCast(r,{recovering:true});
        }
        return false;
      }
      // Only when the owner is the reason: a low-HP or off-phase stop is a real
      // policy stop and must not be restarted from here.
      const lr=String(ST.lastReason||'');
      const off=lr.startsWith('hitrun_')||lr==='trutien_hitrun_wait';
      const owner=__getKVPV5();
      if(off&&owner&&(owner.statusLite?.()??owner.status?.(false))?.running!==true&&typeof owner.start==='function'&&now>=Number(ST.ownerNextAt||0)){
        try{
          owner.start();
          ST.ownerRestarts=(Number(ST.ownerRestarts)||0)+1;
          ST.ownerLast={at:now,reason:String(ST.lastReason||'')};
          // A fixed max(1000,ms*2)=3 s backoff meant three seconds of zero casts
          // every time the owner stopped, which is most of a wave on a weak target.
          // Start at 300 ms and escalate only while restarts keep failing to produce
          // a dispatch; the streak resets on the next successful cast.
          ST.ownerFailStreak=(Number(ST.ownerFailStreak)||0)+1;
          const backoff=Math.min(3000,300*Math.pow(2,Math.min(6,ST.ownerFailStreak-1)));
          ST.ownerNextAt=now+backoff;
          note('OWNER-RESTART',ST.ownerLast);
        }catch(e){ST.lastError=String(e?.message||e);}
      }
      return false;
    }
    if(now<Number(ST.stallNextAt||0))return false;
    const since=Number(ST.lastDispatchAt)||0;
    if(!since){ST.lastDispatchAt=now;return false;}
    if(now-since<ms)return false;
    // Only fire when something is actually castable: an all-cooldown window is
    // not a stall and must not be 'recovered' every stallMs.
    const rows=concatRows(r.s?._rtt,r.s?._wet);
    let ready=false;
    for(const row of rows){
      const id=Number(row?.[0]),due=Number(row?.[1]);
      if(Number.isFinite(due)&&due<=now&&(catalogActiveId(id)||catalogBasicId(id))){ready=true;break;}
    }
    if(!ready)return false;
    // On the 305..310 far-ring maps native isValidRange() is false even when
    // the actor is on the ring and castable, so accept atPosition() as in-range.
    // If stuck out of both for >= 3*ms (4.5s), still fire recovery to unwedge
    // a stuck mover or ring-recovery state.
    const inRange=atPosition(r,scope?.kind)||(typeof r.c.isValidRange==='function'&&r.c.isValidRange()===true);
    if(!inRange&&now-since<ms*3)return false;
    const reason=String(ST.lastReason||''),blocked=String(ST.castBlock||'');
    // Soft local gates only. The 300..310 band, native cooldown, target validity
    // and every policy gate above stay untouched.
    const hadPause=!!ST.positionPause,hadRing=ST.ringRecoveryAt!==null;
    ST.positioning=false;ST.positioningSince=0;ST.positionPause=null;
    ST.positionRetries=0;ST.positionOffset=0;ST.positionSample=null;
    ST.moveGoal=null;ST.lastMove=-Infinity;
    resetRingRecovery();
    burst.nextAt=0;
    gapRetreat.until=0;
    const sweep=ST.playerSweep;
    if(sweep){sweep.cdBlocked=false;sweep.pending=null;sweep.weave=false;sweep.basicStreak=0;}
    W.KVPV_SKILL_CAST_VERIFY?.resetChain?.();
    ST.stallRecoveries=(Number(ST.stallRecoveries)||0)+1;
    ST.stallLast={at:now,reason,castBlock:blocked,idleMs:now-since,pause:hadPause,ring:hadRing};
    ST.stallNextAt=now+Math.max(200,Number(CFG.stallRetryMs)||1000);
    ST.lastReason='stall_recovery';
    W.KVPV_BOT_MANAGER?.delegate?.('cast-stall',{kind:'cast-stall.recover',reason,castBlock:blocked,idleMs:now-since,scope:scope?.kind??null});
    note('STALL-RECOVERY',ST.stallLast);
    fastCast(r,{recovering:true});
    return true;
  }

  // Specialist bot registered with KVPV_BOT_MANAGER: automatically triggered
  // when stallWatchdog detects a cast freeze, and callable on demand via
  // KVPV_CAST_STALL_BOT.trigger() or KVPV_BOT_MANAGER.delegate('cast-stall', ...).
  const castStallBot={triggers:0,recoveries:0,lastAt:0,last:null,history:[]};
  function handleCastStallBot(task){
    const now=Date.now();
    if(task?.kind==='status')return {ok:true,status:castStallBotStatus()};
    castStallBot.triggers++;castStallBot.lastAt=now;
    if(W.KVPV_ENTRY_POLICY?.manual===true||W.__KVPV_UNIVERSAL_HALTED===true||(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true){
      return {ok:false,reason:'safety_gate'};
    }
    const actions=[];
    if(ST.thAnimAt){ST.thAnimAt=0;actions.push('clear_th_anim');}
    if(basicRetry?.hold?.size){basicRetry.hold.clear();actions.push('clear_basic_hold');}
    if(ST.playerSweep?.pending){ST.playerSweep.pending=null;actions.push('clear_pending');}
    const rNow=role();
    if(rNow?.m?.running?.()===true&&now-ST.lastMove>=2000){
      ST.ownMove=true;try{rNow.m.stop?.();actions.push('stop_wedged_mover');}finally{ST.ownMove=false;}
    }
    W.KVPV_SKILL_CAST_VERIFY?.resetChain?.();actions.push('reset_chain');
    castStallBot.recoveries++;
    const entry={at:now,reason:String(task?.reason??ST.lastReason??''),castBlock:String(task?.castBlock??ST.castBlock??''),idleMs:Number(task?.idleMs)||0,scope:task?.scope??scopeStatus()?.kind??null,actions};
    castStallBot.last=entry;
    castStallBot.history.push(entry);
    if(castStallBot.history.length>10)castStallBot.history.shift();
    return {ok:true,recovered:true,entry};
  }
  function castStallBotStatus(){
    return {id:'cast-stall-bot',role:'cast-stall',triggers:castStallBot.triggers,recoveries:castStallBot.recoveries,lastAt:castStallBot.lastAt,last:castStallBot.last,history:copyList(castStallBot.history)};
  }
  // The manager owns `cast-stall.recover`; a bare `recover` kind is rejected as
  // out-of-role, and `??` never fires on that rejection object, so the dashboard
  // trigger was a no-op. Fall back to the local handler unless the manager
  // actually accepted the task.
  W.KVPV_CAST_STALL_BOT={status:castStallBotStatus,trigger:(reason='manual')=>{const delegated=W.KVPV_BOT_MANAGER?.delegate?.('cast-stall',{kind:'cast-stall.recover',reason});return delegated?.ok===true?delegated:handleCastStallBot({kind:'recover',reason});}};
  try{W.KVPV_BOT_MANAGER?.register?.({id:'cast-stall-bot',role:'cast-stall',owns:['cast-stall.detect','cast-stall.recover','cast-stall.status'],capacity:1,minIntervalMs:1500,handle:handleCastStallBot});}catch(_){}

  function tick(){if(!ST.running)return;
    // Bounded error backoff: a persistently throwing tick must not
    // rethrow at scan cadence (~10ms) forever; escalate 1s->30s cap.
    if(ST.errorRetryAt&&Date.now()<ST.errorRetryAt)return;
    // Transient empty/mismatched live actor (relogin, scene switch) pauses
    // in place keeping the timer, like keeper310/combat-engine: stop() here
    // deleted the timer and unbound hooks, so the cast owner never resumed
    // when the same actor read back. No cast/move happens while paused.
    if(String(W._Ba?._rJ?._O$?.ins?.actorId??'')!==actorId||W.__KVPV_UNIVERSAL_HALTED){ST.lastReason='waiting_actor';ST.lastTickAt=Date.now();return;}
    if(ST.errorRetryAt&&Date.now()-ST.errorRetryAt>60000){ST.errorStreak=0;ST.errorRetryAt=0;}
    ensureScanMates();localLogCleanupSync();
    ensureTianQuanRotation();

    ST.lastTickAt=Date.now();
    // Scope probes every map source. Reuse one snapshot for this synchronous
    // tick instead of re-resolving the same physical map at every gate.
    const scope=scopeStatus();
    if(isFarRingKind(farKindOf(scope)))ensureTrialRange();
    // Same snapshot drives the far-ring ask gap, so the timer check below no
    // longer runs its own six-probe status() on every tick.
    if(ST.timer!=null&&ST.scheduledScanMs!==effectiveScanMs(scope?.kind))restartScanTimer(scope?.kind);

    // User-requested: no extension-side polling gap. Native cooldown gates remain intact.
    ST.lastBackgroundTick=Date.now();

    try{

      if(!canFight()||!atPosition(role(),scope?.kind))for(const c of ST.casts)if(!c.used){c.tuningEligible=false;c.metricsInterrupted=true;}

        expire();updateTuyetHocCalibration();


      if((__getKVPV4()??__getKVPV17())?.inside?.()===false){
        // Leaving the map must still release the hooks, but outside the three far
        // rings a live type-1 target means the package is supposed to run (anyMap).
        // Releasing here ran on EVERY normal-map tick: it stopped HitRun, unbound the
        // hooks and closed the metrics session before the cast path was reached, so
        // anyMap looked like a permanent freeze instead of an enabled feature.
        const sc=scopeStatus()??__getKVPV17()?.status?.();
        // A Tian Quan instance keeps the structural flag even when the mission
        // flag (and therefore inside()) drops for a tick. That is a live wave,
        // not a map change, and it must stay protected even when anyMap is off:
        // anyMap governs normal maps, not a far-ring stage the actor is in.
        const stageInstance=sc?.observedStageMap===true;
        const mayRun=sc?.anyMap===true||stageInstance;
        if(!sc?.physical){
          const t0=role()?.c?.target,hp0=prop(t0,'hp');
          const targetLive=!!t0&&Number(prop(t0,'type'))===1&&t0.isValid!==false&&
            !(Array.isArray(hp0)&&hp0[0]!==null&&hp0[0]!==''&&Number(hp0[0])<=0);
          // A target that dies mid-wave is not a scope exit. The client drops the
          // selected target for a tick while the rest of the wave is still standing,
          // and releasing here stopped HitRun; the watchdog's restart backoff then
          // held every cast for 3 s with five monsters alive (measured: castAttempts
          // +0 for three consecutive seconds inside a live wave). Only leave when
          // there is nothing left to fight.
          let standing=0;
          if(!targetLive&&mayRun){
            // Full getRoles() sweep at tick rate (10-25ms) on a crowded
            // map; the count only gates scope exit, 250ms cache is plenty.
            const cacheKey=String(scope?.kind||'')+'|'+String(scope?.sceneId??scope?.mapId??'');
            const cached=ST.standingCache;
            if(cached&&cached.key===cacheKey&&Date.now()-cached.at<250)standing=cached.standing;
            else{
              try{
                const raw=W._C?._Ba?.instance?.getRoles?.();
                const check=m=>{if(!m||typeof m!=='object'||Number(prop(m,'type'))!==1)return false;
                  const mh=prop(m,'hp');return !Array.isArray(mh)||Number(mh[0])>0;};
                if(raw instanceof Map){for(const m of raw.values())if(check(m)){standing=1;break;}}
                else if(Array.isArray(raw)){for(const m of raw)if(check(m)){standing=1;break;}}
                else if(raw){for(const k in raw)if(check(raw[k])){standing=1;break;}}
              }catch(_){}
              ST.standingCache={key:cacheKey,at:Date.now(),standing};
            }
          }
          const live=mayRun&&(targetLive||standing>0);
          // releaseOutsideScope() re-reads inside(): if the scope recovered
          // between the two probes it declines, and this tick must continue
          // instead of reporting an exit that did not happen.
          if(!live&&releaseOutsideScope()){ST.lastReason='outside_tianquan_native_combat';return;}
        }
      }

      const r=role();if(!r.a||!r.s||!r.c||!r.m){ST.lastReason='missing_components';return;}
      forceThCooldownZero(r.s);

      if(stallWatchdog(r,scope))return;

      const bossTarget=r.c.target,bossHp=prop(bossTarget,'hp'),bossKey=centreBossKey(bossTarget);
      if(Array.isArray(bossHp)&&Number.isFinite(Number(bossHp[0]))&&Number(bossHp[0])<=0&&
         isFarRingKind(String(scope?.kind??''))&&centreTapAllowed(scope)){
        centreTapTick(r,scope,bossTarget,bossKey);return;
      }
      rememberCentreBoss(bossTarget,scope);

      // A probe that found its boss must still finish the bounded exit before
      // normal combat resumes; otherwise the actor would be left at the core.
      const probeState=ST.centerTap;
      if(probeState.active&&probeState.probe&&eligible(r.c.target,scope)){
        // The boss can move while the probe is inbound. Exit radially from the
        // live target, not from the remembered core: on Linh Lung / Phù Văn
        // the loose target gate made the stale anchor the main reason the
        // actor stayed close after touching the centre.
        const live=loc(r.c.target);
        centreTapTick(r,scope,r.c.target,probeState.key,
          {pos:live||probeState.pos||ST.lastBossPos,probe:true,forceExit:true});return;
      }

      const owner=combatOwner(),previousPhase=ST.lastOwnerPhase;

      ST.lastOwnerPhase=owner?.phase??'OFF';

      if(!bind(r)){ST.lastReason='hook_failed';return;}

      const targetEligible=eligible(r.c.target,scope);
      // During a Tian Quan wave the native target is a mob, not the promoted
      // boss. Keep it out of the boss standoff path but let the normal skill
      // sweep fire at it from where the actor already stands.
      const stageWave=(scope?.kind===STAGE_KIND&&scope?.inside===true&&!!r.c?.target&&
        Number(prop(r.c.target,'type'))===1&&!targetEligible)||
        (bosslessTq()&&!!r.c?.target&&Number(prop(r.c.target,'type'))===1);
      if(!targetEligible&&!stageWave){
        // Why the target stopped being eligible matters: a scope sub-condition
        // flickering and a genuinely different target need opposite fixes. Keep
        // a bounded histogram so one fight is enough to tell them apart.
        const lossKey=String(scope?.reason??(scope?.inside===false?'outside':'target_ineligible')),
          hist=ST.scopeLoss??(ST.scopeLoss={});
        if(lossKey in hist)hist[lossKey]++;
        else if((ST.scopeLossCount??0)<8){hist[lossKey]=1;ST.scopeLossCount=(ST.scopeLossCount??0)+1;}
        // A momentary target drop used to tear the whole session down on the
        // first tick: unlisten() closes the metrics encounter, drops every
        // pending cast, resets the TH gap and the cosmic stats, and the next
        // listen() resets the rotation cursor and flags positioning again. One
        // frame without a target therefore cost a full re-approach plus a fresh
        // encounter, which is exactly the attack window the user loses. Hold the
        // session for targetGraceMs while the same boss is still alive in the
        // same scene. Casting is unaffected: every hook reads the live target,
        // so nothing is ever cast at a stale object during the grace.
        // The anchor must survive unlisten(): that call nulls ST.target, so the
        // first tick after a drop always failed this check, unlisten() ran on
        // every later tick too, and the grace window never covered a real loss.
        const anchorTarget=ST.target||ST.lastGoodTarget,
          anchorKey=ST.targetKey||ST.lastGoodTargetKey,
          graceMs=Math.max(0,Number(CFG.targetGraceMs)||0),
          sameBoss=!!anchorTarget&&!!anchorKey&&anchorTarget.isValid!==false&&String(anchorKey).endsWith('/'+String(scene()));
        if(graceMs>0&&sameBoss){
          const nowMs=Date.now();
          // A one-shot deadline, not a per-tick countdown: unlisten() below
          // clears ST.targetLostAt, so the old test restarted the window every
          // tick once the anchor survived the teardown.
          if(!ST.graceUntil)ST.graceUntil=nowMs+graceMs;
          if(nowMs<=ST.graceUntil){
            ST.targetLostAt=ST.graceUntil-graceMs;
            if(isFarRingKind(String(scope?.kind??''))){
              const ct=ST.centerTap;
              if(ct.active&&ct.probe)centreTapTick(r,scope,null,ct.key,{pos:ct.pos||ST.lastBossPos,probe:true});
              else if(ST.lastBossPos&&centreProbeDue(scope)){
                centreTapTick(r,scope,null,centreProbeKey(scope)+'#'+(ct.probeAttempts+1),{pos:ST.lastBossPos,probe:true});
              }
            }
            ST.targetGraceHits++;ST.lastReason='target_lost_grace';
            // A grace that re-arms forever is not recovery: on the main account
            // it looped 4848 times with r.c.target=null while HitRun sat in FIGHT,
            // and casting only resumed after a manual click reselected a monster.
            // Far rings already have 09-modes.reacquireFarTarget; on ordinary maps
            // ask the client once for a monster target, bounded and gated by the
            // same user/UI/dead/session rules as every other recovery here.
            if(!isFarRingKind(String(scope?.kind??''))){
              ST.graceStreak=(Number(ST.graceStreak)||0)+1;
              if(ST.graceStreak>=6&&nowMs>=Number(ST.graceReacquireAt||0)&&
                 (W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead!==true&&nowMs>=Number(W.__KVPV_USER_UI_UNTIL||0)&&
                 !W.__KVPV_UNIVERSAL_HALTED){
                ST.graceReacquireAt=nowMs+10000;ST.graceStreak=0;
                const user=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins);
                try{
                  if(typeof user?.selectTar==='function'){
                    user.selectTar(1,-1);ST.graceReacquires=(Number(ST.graceReacquires)||0)+1;
                    ST.lastReason='grace_target_reacquire';
                  }
                }catch(error){ST.lastError=String(error?.message||error);}
              }
            }
            return;
          }
        }
        unlisten();ST.targetLostAt=0;
        if(isFarRingKind(String(scope?.kind??''))){
          const ct=ST.centerTap;
          if(ct.active&&ct.probe){
            centreTapTick(r,scope,null,ct.key,{pos:ct.pos||ST.lastBossPos,probe:true});return;
          }
          if(ST.lastBossPos&&centreProbeDue(scope)){
            const probeKey=centreProbeKey(scope)+'#'+(ct.probeAttempts+1);
            if(centreTapTick(r,scope,null,probeKey,{pos:ST.lastBossPos,probe:true}))return;
          }
        }
        // Grace only covers a target that briefly disappeared. With no target
        // at all the actor sat idle until the player clicked the screen, which
        // is exactly what native selectTar(1,-1) does. Reuse the same 10 s
        // cooldown/counter as the grace reacquire so the two paths can never
        // double-send; far rings keep 09-modes.reacquireFarTarget as owner.
        if(!isFarRingKind(String(scope?.kind??''))&&!r.c.target&&
           Date.now()>=Number(ST.graceReacquireAt||0)&&
           (W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead!==true&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&
           !W.__KVPV_UNIVERSAL_HALTED){
          ST.graceReacquireAt=Date.now()+10000;
          const user=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins);
          try{
            if(typeof user?.selectTar==='function'){
              user.selectTar(1,-1);
              ST.graceReacquires=(Number(ST.graceReacquires)||0)+1;
              ST.lastReason='no_target_reselect';
            }
          }catch(error){ST.lastError=String(error?.message||error);}
        }
        if(ST.lastReason!=='no_target_reselect')
          ST.lastReason=scope?.kind==='TRU_TIEN'?'trutien_waiting_native_monster_target':'not_tianquan_boss';
        return;
      }
      ST.targetLostAt=0;

      

      pacer?.context(identity(r.c.target)+'/'+String(prop(r.c.target,'occ'))+'/'+scene()+'/'+(transforming()?'transform':'native'));

      const newPositionTarget=ST.target!==r.c.target||ST.targetKey!==identity(r.c.target)+'/'+String(prop(r.c.target,'occ'))+'/'+scene();

      listen(r.c.target);
      observeApexRhythm(ST.targetKey,prop(r.a,'hp')?.[0]);
      observePilot4100();

      // Far-ring pre-cast positioning (Abigail, 2026-12-15): Linh Lung /
      // Phù Văn / Thiên Quan must touch the boss centre, run straight back
      // out to the far ring and stand there, only then cast. Reuse the
      // bounded centre-tap sequence (native moveTo in, radial moveTo out to
      // the goal band) once per boss/wave before the first cast; the cast
      // paths below stay gated while it runs. Transforming / gated scopes
      // make centreTapTick return false and casting proceeds from the ring
      // as before, so this can never park the actor.
      if(targetEligible&&!stageWave&&
         isFarRingKind(String(scope?.kind??''))){
        const preKey='precast/'+String(scope.kind)+'/'+scene()+'/'+
          centreWaveKey(scope)+'/'+String(bossKey??'');
        if(ST.centerTap.doneKey!==preKey&&
           centreTapTick(r,scope,r.c.target,preKey)){
          ST.lastReason='precast_centre_'+String(ST.centerTap.phase||'in');
          return;
        }
      }

      

      


      if(towerFinish()&&canFight()){
        W.KVPV_MOVE_ATTACK?.owner?.(false);
        ST.positioning=false;ST.moveGoal=null;
        const kind=scope?.kind,
          targetKey=kind+'/'+scene()+'/'+identity(r.c.target),
          a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);
        const nativeRange=occRange(prop(r.c.target,'occ'));
        if(ST.finishTarget!==targetKey){
          ST.finishTarget=targetKey;ST.finishCursor=0;
          ST.finishLastMove=-Infinity;ST.finishMoveAttempts=0;
        }
        if(!a||!b||!Number.isFinite(d)||!(Number.isFinite(nativeRange)&&nativeRange>0)){
          ST.lastReason='dungeon_finish_waiting_position_or_native_range';return;
        }
        ST.lastDistance=+d.toFixed(2);
        const validRange=typeof r.c.isValidRange==='function'?r.c.isValidRange()===true:true;
        const goal=nativeRange*.8;
        // Re-approach if the Boss moves, but never fight over HitRun recovery.
        if(d>goal+CFG.tolerance||!validRange){
          const now=Date.now(),moving=r.m.running?.()===true;
          if(moving||now-ST.finishLastMove<600||ST.finishMoveAttempts>=6){
            ST.lastReason=moving?'dungeon_finish_approaching':ST.finishMoveAttempts>=6?
              'dungeon_finish_approach_paused':'dungeon_finish_move_wait';
            return;
          }
          const nextGoal=!validRange&&d<=goal+CFG.tolerance?Math.max(1,d-20):goal;
          if(typeof r.m.moveTo!=='function'){ST.lastReason='dungeon_finish_no_mover';return;}
          ST.ownMove=true;
          try{
            r.m.stop?.();
            r.m.moveTo(b.x+(a.x-b.x)/Math.max(d,1)*nextGoal,
                       b.y+(a.y-b.y)/Math.max(d,1)*nextGoal);
            ST.moves++;ST.finishMoveAttempts++;ST.finishLastMove=now;
          }finally{ST.ownMove=false;}
          ST.lastReason='dungeon_finish_approaching';return;
        }
        dungeonFinishBasic(r);return;
      }
// Finish phase ends only when native Boss HP rises above 2% or Boss changes.
      ST.finishTarget=null;ST.finishCursor=0;ST.finishMoveAttempts=0;ST.finishLastMove=-Infinity;

      // Tru Tien uses native chase/range, not the Tian Quan 310-position controller.
      // Any map outside the three far rings uses the same native chase: release
      // the orbit, cast when isValidRange() accepts, otherwise issue one bounded
      // waypoint. Reusing the Tru Tien branch keeps a single movement owner.
      // A bossless Tian Quan wave mob (stageWave) that native isValidRange()
      // rejects is routed here too: the in-place stageWave cast below can never
      // pass castReady() for it, and nothing else moved the actor (measured:
      // 15 min frozen at d 307.35 with lastBasicCastAt stale).
      if(scope?.kind==='TRU_TIEN'||!ringScope(scope?.kind)||(stageWave&&r.c?.isValidRange?.()!==true)){
        W.KVPV_MOVE_ATTACK?.owner?.(false);
        ST.positioning=false;ST.moveGoal=null;ST.lastDistance=radius(r.a,r.c.target);
        if(!canFight()){ST.lastReason='trutien_hitrun_wait';return;}
        if(atPosition(r)){ST.lastReason='trutien_native_range';fastCast(r);}
        else {
          // HitRun may enter FIGHT without requesting a native chase.
          // Issue a bounded waypoint only when idle; never override user UI or recovery.
          const a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);
          const nativeRange=occRange(prop(r.c.target,'occ'));
          const goal=Number.isFinite(nativeRange)&&nativeRange>0?Math.min(80,nativeRange*.7):40;
          const now=Date.now();
          // Why a non-ring target stays out of range cannot be read from the
          // outside: the actor role exposes no combat component, so isValidRange
          // and the target's hp have to be sampled here. Measured freeze: parked
          // at d=80 (= goal) for 127 s with a live monster on the field.
          const thp=prop(r.c.target,'hp');
          ST.nonRingTarget={d:Number.isFinite(d)?+d.toFixed(2):null,goal,
            hp:Array.isArray(thp)?Number(thp[0]):null,
            valid:r.c.target?.isValid!==false,
            range:typeof r.c.isValidRange==='function'?r.c.isValidRange()===true:null,
            occ:Number(prop(r.c.target,'occ'))||null,at:now};
          // Gate terms are kept in status (nonRingTarget.gate) so a stall can be
          // attributed to one condition from the live runtime.
          const lastMoveAge=now-ST.lastMove;
          let moverBusy=r.m.running?.()===true;
          // A native path wedged on an obstacle leaves mover.running()===true
          // forever while distance never changes. If d has not moved >2px for
          // >=2000ms while busy, stop the wedged path so chase can re-issue.
          if(moverBusy&&Number.isFinite(d)){
            if(ST.nonRingLastD===undefined||Math.abs(d-ST.nonRingLastD)>2){ST.nonRingLastD=d;ST.nonRingStuckSince=now;}
            else if(now-(ST.nonRingStuckSince||now)>=2000){
              ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
              moverBusy=r.m.running?.()===true;ST.nonRingStuckSince=now;
            }
          }else{ST.nonRingLastD=d;ST.nonRingStuckSince=now;}
          const uiBlock=now<Number(W.__KVPV_USER_UI_UNTIL||0),gathering=!!W._Ba?._K_t?._Z7t?.ins?.gathering;
          const moveFn=typeof r.m.moveTo==='function';
          const canMove=!!(a&&b&&Number.isFinite(d)&&lastMoveAge>=1000&&!moverBusy&&!uiBlock&&!gathering&&moveFn);
          ST.nonRingTarget.gate={a:!!a,b:!!b,dOk:Number.isFinite(d),lastMoveAgeMs:Number.isFinite(lastMoveAge)?Math.round(lastMoveAge):null,
            moverBusy,uiBlock,gathering,moveFn,canMove};
          // A boss that walks onto the actor puts both at the same coordinate:
          // d is 0, native isValidRange() is false, so the cast gate refuses -
          // and the chase branch below never moves because d is not > goal+5.
          // Measured on scene 3001: actor and mob both at [1416,-792],
          // castAttempts frozen at 21426 for minutes while only the native auto
          // attack dealt damage. Back off to the same standoff the chase aims
          // for instead of standing inside the boss.
          // canMove already means the mover is idle, so every distance gets
          // a goal waypoint: the old split (backoff d<goal/2, chase
          // d>goal+5) left [goal/2, goal+5] waiting for a native chase
          // nobody requested -- measured parked at d=80=goal for 127s, and
          // the stall watchdog's recovering cast dies on isValidRange.
          if(canMove){
            let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
            if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){
              const fb=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];
              ux=fb[0];uy=fb[1];ST.approachFallbacks=(Number(ST.approachFallbacks)||0)+1;
            }
            ST.ownMove=true;
            try{r.m.moveTo(b.x+ux*goal,b.y+uy*goal);
                ST.lastMove=now;ST.moves++;
                ST.lastReason=d<goal*0.5?'trutien_backoff_too_close':d>goal+5?'trutien_chase_commanded':'trutien_deadzone_to_goal';}
            finally{ST.ownMove=false;}
          }else ST.lastReason='trutien_native_approach';
        }
        return;
      }
      const goal=targetDistance();

      if(goal===null){ST.lastReason='waiting_verified_skill';return;}

      if(goal<CFG.min){ST.lastReason='goal_inside_boss_range';return;}

      const hr=owner;

      

      if(!hr?.running||hr.phase!=='FIGHT'){ST.basicImpactSerial=null;ST.positioning=false;ST.lastReason='hitrun_'+(hr?.phase||'off');return;}

      if(!canFight()){ST.positioning=false;ST.lastReason='low_hp_or_disabled';return;}

      if(stageWave){
        // No radial recovery against a wave mob: that would walk the actor
        // back toward the very mobs we just stopped chasing. Cast in place;
        // native isValidRange() remains the final range authority.
        if(ST.positioning&&ST.moveGoal){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}
        resetRingRecovery();ST.positioning=false;ST.moveGoal=null;
        ST.lastReason='stage_wave_target';fastCast(r);return;
      }

      

      if(previousPhase&&previousPhase!=='FIGHT'){

        // HitRun releases guards at full HP but its last orbit path may still

        // be running. Cancel it and discard pre-recovery positioning state.

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;ST.arrivalSample=null;ST.arrivalSnap=false;ST.moveGoal=null;ST.lastMove=-Infinity;ST.positioning=true;if(previousPhase==='RETREAT')ST.resumes++;

        if(previousPhase==='RETREAT')metrics?.resume();

        note('RESUME',{from:previousPhase,bossId:identity(r.c.target),goal});

      }

      if(W.document?.hidden&&__getKVPV0()?.config?.pauseWhenHidden===true){ST.lastReason='hidden_tab';return;}

      // Lease movement with the resolved goal itself. The old CFG.min+4 /
      // CFG.max-3 clamp manufactured a 307 orbit goal on the far rings.
      W.KVPV_MOVE_ATTACK?.owner?.(true,goal);

      const a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);

      ST.lastDistance=d==null?null:+d.toFixed(2);

      if(!a||!b||d==null){ST.lastReason='unknown_position';return;}

      

      

      

      const snapCandidate=ST.mode==='SCAN'&&(ST.moveGoal||ST.arrivalSnap)&&outside(d)&&Math.abs(d-goal)<=CFG.tolerance+1;

      if(!snapCandidate){ST.arrivalSample=null;ST.arrivalSnap=false;}

      else{

        const sample=ST.arrivalSample;

        if(!sample||Math.hypot(a.x-sample.ax,a.y-sample.ay)>.25||Math.hypot(b.x-sample.bx,b.y-sample.by)>.25){

          ST.arrivalSample={ax:a.x,ay:a.y,bx:b.x,by:b.y,at:Date.now()};ST.arrivalSnap=false;

        }else if(!ST.arrivalSnap&&Date.now()-sample.at>=1000){

          ST.arrivalSnap=true;note('NATIVE-ARRIVAL-SNAP',{distance:d,goal,extraTolerance:1});

        }

      }

      // Cast-band arrival is not standing arrival: if the actor is castable
      // but off 305 by more than the settle epsilon, fall through to the
      // standstill correction below while continuing to cast.
      if(atPosition(r)&&!(tqStandStill()&&!atFarGoal(d,goal))){

        // Arrival is measured from the moving Boss, not from path completion.

        // Stop our remaining path before casting so it cannot carry us past it.

        if(ST.positioning&&ST.moveGoal&&W.KVPV_MOVE_ATTACK?.allow?.(d,goal)!==true){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}

        resetRingRecovery();
        ST.positioning=false;ST.moveGoal=null;ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;ST.lastReason='holding_far';fastCast(r);return;

      }

      if(tqStandStill()){
        const goal=targetDistance();
        const castBand=goal!==null&&tqCastBand(d,goal);
        if(castBand){
          // Inside cast acceptance but off the 305 point on either side:
          // nudge radially back to exactly 305 without blocking the cast.
          // Continuous keeping: do not require mover idle - a running mover
          // here is usually the native inward chase, and the radial moveTo
          // replaces that path. Arm ring recovery so guards whitelist it.
          const nudge=!atFarGoal(d,goal)&&Date.now()-ST.lastMove>=700;
          // On the ring: stop all paths and cast from the fixed standoff spot.
          if(ST.positioning&&ST.moveGoal&&!nudge){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}
          resetRingRecovery();
          ST.positioning=false;ST.moveGoal=null;ST.positionSample=null;ST.positionRetries=0;
          ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.lastReason='standing_still';
          if(nudge){
            const a=loc(r.a),b=loc(r.c?.target);
            if(a&&b&&typeof r.m.moveTo==='function'){
              const owned=W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80,'movement')===true;
              if(owned){try{
                let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
                if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){const fb=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];ux=fb[0];uy=fb[1];ST.radialFallbacks=(Number(ST.radialFallbacks)||0)+1;}
                const x=b.x+ux*goal,y=b.y+uy*goal;
                W.KVPV_MOVE_ATTACK?.beginRingRecovery?.();
                ST.ownMove=true;
                try{r.m.stop?.();r.m.moveTo(x,y);}finally{ST.ownMove=false;}
                ST.moveGoal={x,y};ST.moves++;ST.lastMove=Date.now();
                ST.lastReason=d<goal?'radial_outward_nudge':'radial_inward_nudge';
              }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-range-evidence','movement');}}
            }
          }
          // Holding the ring is not a reason to stop casting. If the exact
          // waypoint tolerance just missed but the shared cast band still
          // accepts the distance, fire from here instead of standing frozen.
          fastCast(r);return;
        }
        // Off the exact goal: one bounded radial waypoint back to 305.
        // No orbit, no back arc, no angular recovery, no second sender.
        // Linh Lung / Phù Văn keep asking the skill package on the way back.
        // Waiting for the exact band is what left those two maps silent.
        const farRecover=isFarRingKind(farKindOf(scope));
        const recoverCast=()=>{if(farRecover)fastCast(r,{recovering:true});};
        W.KVPV_MOVE_ATTACK?.beginRingRecovery?.();
        ST.positionPause=null;ST.positionRetries=0;ST.positionOffset=0;
        if(!a||!b){ST.lastReason='unknown_position';recoverCast();return;}
        let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
        if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){const fb=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];ux=fb[0];uy=fb[1];ST.radialFallbacks=(Number(ST.radialFallbacks)||0)+1;}
        // A radial waypoint can land on an unwalkable THIEN_QUAN boundary and
        // leave the actor frozen at 320 with a live timer. Retry with a small
        // alternating arc on the same ring; towers keep their wider sequence.
        const recoverRetries=ST.ringRecoveryAt==null?0:ST.ringRecoveryRetries;
        const recoverAngle=farRecover
          ?(recoverRetries%2?1:-1)*Math.min(45,15+recoverRetries*15)*Math.PI/180
          :(recoverRetries>0?(recoverRetries%2?1:-1)*Math.min(15,5*recoverRetries)*Math.PI/180:0);
        const x=b.x+(ux*Math.cos(recoverAngle)-uy*Math.sin(recoverAngle))*goal,
          y=b.y+(ux*Math.sin(recoverAngle)+uy*Math.cos(recoverAngle))*goal;
        // A blocked native path can report running=false between retries, so
        // do not require it here. Track the real distance against the last
        // issued waypoint; otherwise ringRecoveryAt is cleared every tick and
        // the small-arc retry never fires.
        {
          // Progress is the ACTOR moving, not the waypoint matching. The radial
          // waypoint is recomputed from the Boss position on every tick, so its
          // coordinates almost never equal the previous one; the old code then
          // dropped the sample ("external mover change"), which kept `stalled`
          // permanently false. The arc retry therefore never left retries 0, the
          // same blocked radial line was re-issued forever, and Thiên Quan sat
          // at distance 320 with positionCastBypass 0 and no dispatch for 62 s
          // (blockedBy.positioning 1403, 80 of 80 samples ring_recovery_*).
          // Sampling the actor's own position is immune to Boss movement and to
          // waypoint churn, which is what a stall detector has to be.
          const recoveryNow=Date.now();
          const from=ST.ringRecoveryFrom;
          const moved=!from||Math.hypot(a.x-from.ax,a.y-from.ay)>=0.5;
          // First off-band tick must issue the radial waypoint immediately.
          // The old flow armed the stall sample and returned
          // ring_recovery_in_progress for 1.2 s before any waypoint existed,
          // while the native inward chase/boss movement kept closing the
          // distance (Abigail live 2026-12-15, Thien Quan hugging boss).
          const firstRecovery=ST.ringRecoveryAt==null;
          if(firstRecovery||moved){
            if(firstRecovery)ST.ringRecoveryRetries=0;
            ST.ringRecoveryAt=recoveryNow;ST.ringRecoveryFrom={ax:a.x,ay:a.y};ST.ringRecoveryDistance=d;
          }
          const stalled=!firstRecovery&&recoveryNow-ST.ringRecoveryAt>=1200;
          if(!stalled&&!firstRecovery){ST.lastReason='ring_recovery_in_progress';recoverCast();return;}
          if(firstRecovery){
            // Stop any inward native path before issuing outward below.
            ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
            ST.lastMove=-Infinity;
          }else{
          ST.ringRecoveryRetries++;
          ST.ringRecoveryAt=recoveryNow;ST.ringRecoveryFrom={ax:a.x,ay:a.y};ST.ringRecoveryDistance=d;ST.moveGoal=null;ST.lastMove=-Infinity;
          ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
          note('RING-RECOVERY-RETRY',{distance:d,goal,retry:ST.ringRecoveryRetries});
          if(ST.ringRecoveryRetries>3){
            // Resetting to idle here used to leave the actor off-band with no
            // waypoint and no cast until the next watchdog pass. Retry once
            // more from a clean sample instead of ending the recovery.
            // A far ring keeps cycling small offsets: resetting to radial 0
            // would put it back on the blocked boundary waypoint.
            if(farRecover)resetRingRecovery();else ST.ringRecoveryRetries=1;
            ST.moveGoal=null;ST.lastMove=-Infinity;
            ST.lastReason='ring_recovery_reissue';
          }
          }
        }
        if(Date.now()-ST.lastMove<CFG.moveWaitMs){ST.lastReason='move_wait';recoverCast();return;}
        if(typeof r.m.moveTo!=='function'){ST.lastReason='no_mover';recoverCast();return;}
        ST.positioning=true;ST.ownMove=true;try{r.m.moveTo(x,y);}finally{ST.ownMove=false;}
        ST.moveGoal={x,y};ST.moves++;ST.positionCommands=1;ST.lastMove=Date.now();
        ST.lastReason='ring_recovery_to_goal';
        recoverCast();
        return;
      }
      ST.positioning=true;
      // Active orbit owns movement; a second native moveTo here would fight it.
      // Keep casting alive while the orbit drives: native combat() never checks
      // the mover, so only the range band matters. Clear positioning inside the
      // band so castReady() can pass instead of staying sticky-true forever.
      if(W.KVPV_MOVE_ATTACK?.orbitActive?.()===true){
        ST.positioning=!outside(d);ST.moveGoal=null;
        ST.lastReason=ST.positioning?'move_attack_orbit_reposition':'move_attack_orbit_owner';
        if(!ST.positioning)fastCast(r);
        return;
      }

      if(ST.positionPause){

        if(Math.hypot(b.x-ST.positionPause.x,b.y-ST.positionPause.y)<20&&Date.now()-ST.positionPause.at<8000){
          // The pause exists so the mover stops fighting the waypoint; it must
          // not stop the cast. Leaving ST.positioning true here froze every ask
          // for the whole 8s window (blockedBy.positioning 42 on a live fight).
          // Clear the cast gate, keep the movement pause, and cast from the
          // paused spot when the target is natively in range and in target.
          ST.positioning=false;ST.moveGoal=null;
          ST.lastReason=ST.positionPause.reason+'_casting';
          if(canFight()&&typeof r.c?.isValidTarget==='function'&&r.c.isValidTarget()===true)
            fastCast(r,{recovering:true}); // recovering gate owns range authority
          return;
        }

        ST.positionPause=null;ST.positionCommands=0;ST.positionRetries=0;ST.positionOffset=0;

        ST.positionSample=null;ST.moveGoal=null;ST.lastMove=-Infinity;ST.positionRecovery++;

        note('POSITION-RECOVERY',{cycle:ST.positionRecovery,distance:d});

      }

      if(ST.positionCommands>=24){

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.positionPause={x:b.x,y:b.y,at:Date.now(),reason:'position_oscillation_bounded'};ST.lastReason='position_oscillation_bounded';

        note('POSITION-OSCILLATION-PAUSED',{distance:d,goal,commands:ST.positionCommands});return;

      }

      

      

      

      const progress=ST.positionSample;

      if(!progress||Math.hypot(a.x-progress.ax,a.y-progress.ay)>.75||Math.hypot(b.x-progress.bx,b.y-progress.by)>.75)

        ST.positionSample={ax:a.x,ay:a.y,bx:b.x,by:b.y,at:Date.now()};

      else if(ST.moveGoal&&Date.now()-progress.at>=1800&&ST.positionRetries<6){

        ST.positionRetries++;
        // Native path may stop short on either side of the 310-radius ring.
        // For a too-distant actor, request a slightly *closer* waypoint; do not widen attack range.
        // Far-ring waypoint radius is always exactly 305; stall recovery may
        // change angle, never radius. Ordinary maps keep bounded offsets.
        ST.positionOffset=farRingBoss()&&!farStandoffOff()?0:(d<goal?Math.min(32,ST.positionRetries*8):d>goal+CFG.tolerance?-Math.min(24,ST.positionRetries*8):0);

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.lastMove=-Infinity;ST.moveGoal=null;ST.positionSample.at=Date.now();

        note('POSITION-RETRY',{distance:d,goal,attempt:ST.positionRetries,waypointExtra:ST.positionOffset});

      }

      if(ST.positionRetries>=6&&ST.positionSample&&Date.now()-ST.positionSample.at>=1800){

        if(ST.lastReason!=='position_stalled_bounded'){

          ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

          note('POSITION-PAUSED',{distance:d,goal,attempts:ST.positionRetries});

        }

        ST.positionPause={x:b.x,y:b.y,at:Date.now(),reason:'position_stalled_bounded'};ST.lastReason='position_stalled_bounded';return;

      }

      

      const ux=d>=1?(a.x-b.x)/d:1,uy=d>=1?(a.y-b.y)/d:0;

      const recoveryAngle=ST.positionRecovery?(ST.positionRecovery%2?1:-1)*Math.min(90,Math.ceil(ST.positionRecovery/2)*30)*Math.PI/180:0;

      const angle=recoveryAngle+(ST.positionRetries>=3?(ST.positionRetries%2?1:-1)*Math.min(30,(ST.positionRetries-2)*15)*Math.PI/180:0);

      const waypointRadius=farRingBoss()&&!farStandoffOff()?goal:goal+ST.positionOffset;

      const x=b.x+(ux*Math.cos(angle)-uy*Math.sin(angle))*waypointRadius,

        y=b.y+(ux*Math.sin(angle)+uy*Math.cos(angle))*waypointRadius;

      

      if(typeof r.m.running==='function'&&r.m.running()&&ST.moveGoal&&Date.now()-ST.lastMove<4500&&

         Math.abs(d-goal)<=CFG.tolerance&&Math.hypot(ST.moveGoal.x-x,ST.moveGoal.y-y)<15){ST.lastReason='positioning_in_progress';return;}

      if(Date.now()-ST.lastMove<CFG.moveWaitMs){ST.lastReason='move_wait';return;}

      if(typeof r.m.moveTo!=='function'){ST.lastReason='no_mover';return;}

      ST.ownMove=true;try{r.m.moveTo(x,y);}finally{ST.ownMove=false;}

      ST.moveGoal={x,y};ST.positionCommands++;ST.moves++;ST.lastMove=Date.now();ST.lastReason='positioning_far';

    }catch(e){ST.lastError=String(e?.message||e);ST.lastReason='error';
      ST.errorStreak=(Number(ST.errorStreak)||0)+1;
      ST.errorRetryAt=Date.now()+Math.min(30000,1000*2**Math.min(ST.errorStreak-1,5));}

    finally{metrics?.state(ST.lastReason,ST.lastOwnerPhase,currentPace(),pacer?.lastAction?.()??'learning');}

  }
__esmLocal293=tick;


  

  // `withName` is false by default on purpose: six of the seven callers are
  // dispatch-side and immediately throw the name away with `.map(x=>x.id)`, yet
  // building it costs a linear scan of the learned roster plus a
  // getCfgBySkillIdAndLv lookup and a string alloc per id, on every ask. Only
  // status() publishes the names (nativeTuyetHoc / confirmedSkills), so only it
  // asks for them.
  function copySkillNames(list){const out=[];for(const x of list)out.push({id:x.id,name:x.name});return out;}
  function candidateIds(active,common){const set=new Set();
    for(const x of concatRows(active,common)){const id=Number(x?.[0]);if(candidate(id))set.add(id);}
    const out=[];for(const v of set)out.push(v);return out;}
  let skillNamesCache=null,skillNamesSig='';
  function skillNames(withName=false){
    if(__getKVPV19()?.transformed?.())return __callKVPV4();
    const r=role(),active=Array.isArray(r.s?._rtt)?r.s._rtt:[],common=Array.isArray(r.s?._wet)?r.s._wet:[];
    // Roster rebuild per ask/status from the same native rows; cache the
    // id-only form by row-id signature (named form stays uncached).
    if(!withName){
      const sig=rowIdsSig(active)+'|'+rowIdsSig(common);
      if(skillNamesCache&&sig===skillNamesSig)return copySkillNames(skillNamesCache);
      const ids=candidateIds(active,common);
      skillNamesCache=[];for(const id of ids)skillNamesCache.push({id,name:''});skillNamesSig=sig;
      return copySkillNames(skillNamesCache);
    }
    const ids=candidateIds(active,common),out=[];
    const arr=(W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.skills||[];
    for(const id of ids){let name='';
      try{const level=Number(learnedEntry(arr,id)?.[1])||1;
        name=String(W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(id,level)?.[2]||'');}
      catch(_){__getKVPV20()?.diagnostics?.record(_);}
      out.push({id,name});}
    return out;
  }
__esmLocal294=skillNames;


  

  // Light context diagnostic for KVPV_CONTEXT_BRAIN.context(): copies fields
  // this module already maintains on the cast path. Never calls status(),
  // skillNames() or targetDistance() (STRICT branch rebuilds the roster), and
  // never guesses a ring goal outside a far-ring scope.
  function contextDiag(){
    const now=Date.now();let distance=null,farRing=false,goal=null;
    try{const r=role();distance=radius(r.a,r.c?.target);}catch(_){distance=null;}
    try{farRing=farRingBoss()===true;if(farRing)goal=farRingGoal();}catch(_){farRing=false;goal=null;}
    return {running:ST.running===true,mode:ST.mode,lastReason:ST.lastReason||null,
      castBlock:ST.castBlock||null,blockedBy:copyObj(ST.blockedBy),
      positioning:ST.positioning===true,lastTickAt:ST.lastTickAt??null,
      ring:{farRing,goal,distance:Number.isFinite(distance)?distance:null,
        goalReason:farRing?null:'not_far_ring_scope'},
      basic:{lastId:Number(ST.lastBasicId)||null,lastCastAt:Number(ST.lastBasicCastAt)||null,
        commits:Number(ST.basicCommits)||0,gapSkips:Number(ST.basicGapSkips)||0},
      tuyetHoc:{lastId:Number(ST.lastThId)||null,lastCastAt:Number(ST.lastThCastAt)||null,
        readyCount:Number.isFinite(Number(ST.thReadyCount))?Number(ST.thReadyCount):null,
        nextReadyInMs:ST.thNextReadyAt?Math.max(0,Number(ST.thNextReadyAt)-now):0,
        animWait:Number(ST.thAnimAt)>0,animSkillId:Number(ST.thAnimId)||null,
        cooldownSkips:Number(ST.thCooldownSkips)||0,animationSkips:Number(ST.thAnimationSkips)||0},
      phiPhong:{enabled:cloakIllusion.enabled===true,ids:copyList(cloakIllusion.ids),
        idsSource:'phi_phong_skillLst_3901_3925',lastId:Number(ST.lastCloakId)||null,
        lastCastAt:Number(ST.lastCloakAt)||null,
        lastAttemptId:Number(ST.lastCloakAttemptId)||null,
        lastAttemptAt:Number(ST.lastCloakAttemptAt)||null,
        reason:cloakIllusion.ids.length?'cloak_ids_present_player_selector_owner6_absent':'no_cloak_skill_ids_maintained'}};
  }
  let statusCache={at:0,show:null,value:null};
  function status(show=false){
    if(statusReentrant)return {version:'1.0.0',running:ST.running,operation:ST.mode,statusReentrant:true,modeStatus:null};
    if(statusCache.value&&statusCache.show===show&&Number(W.__KVPV_PERF_GOVERNOR?.level)>=1&&Date.now()-statusCache.at<250)return statusCache.value;
    statusReentrant=true;try{const value=statusImpl(show);statusCache={at:Date.now(),show,value};return value;}finally{statusReentrant=false;}
  }
__esmLocal299=status;

  function statusImpl(show=false){const occ=stageOcc(),ready=skillNames(true),proved=[],confirmedOver300=[];
    for(const x of ready)if(verified(occ,x.id)){const row={...x,confirmations:ST.proofs.get(key(occ,x.id))?.size||0};
      proved.push(row);if(supportedDistance(occ,x.id)>300)confirmedOver300.push(row);}
    // strongestThGapBasic() rebuilds basicRotation() -> learnedBasics() (spreads,
    // a Set, a filter) plus a sort on EVERY status() call, i.e. on every
    // dashboard poll, while the answer can only change when new damage lands.
    // 500ms memo here only; the hot picking path keeps calling the raw function
    // so a live ordering decision is never made on a stale value.
    const statusNow=Date.now();
    if(!(statusNow-Number(ST.thGapBestAt||0)<500)){ST.thGapBestId=strongestThGapBasic();ST.thGapBestAt=statusNow;}

    let tqIds=null;
    if(tqFive?.active()){tqIds=basicRotation();
      if(!basicSolo4100Active()&&tqFive.allowsTuyetHoc())
        for(const x of ready)if(tqSelectableNative(x.id))tqIds.push(x.id);}
    const ret={basicAnimationSpeed:CFG.basicAnimationSpeed,
       tqTuyetHocVisualSpeed:CFG.tqTuyetHocVisualSpeed,
        tqBasicVisualSpeed:CFG.tqBasicVisualSpeed,tqBasicVisualCalls,tqBasicVisualScaled,tqBasicVisualUnavailable,tqBasicVisualLastSkill,
       tqTuyetHocVisualCalls:thVisualCalls,tqTuyetHocVisualScaled:thVisualScaled,
       tqTuyetHocVisualUnavailable:thVisualUnavailable,tqTuyetHocVisualLastSkill:thVisualLastSkill,
       modeStatus:null, // Avoid calling KVPV_MODE.status(): its inspect path reads this status again.
       scaledBasicAnimations:ST.scaledBasicAnimations??0,scaledTowerSkillAnimations:ST.scaledTowerSkillAnimations,scaledTowerBasicAnimations:ST.scaledTowerBasicAnimations,basicOnly:tqFive?.active()?(basicSolo4100Active()||!tqFive.allowsTuyetHoc()):CFG.basicOnly,playerSkillIds:tqFive?.active()?tqIds:CFG.basicOnly?[basicRotation()[0]??8001]:null,interleavedBasic:tqFive?.active()||mixed.enabled,version:'1.0.0',running:ST.running,operation:ST.mode,goalDistance:targetDistance()??CFG.goal,requestedDistance:CFG.goal,

      requireDistanceGreaterThan:farRingBoss()&&!farStandoffOff()?farRingGoal()-FAR_SETTLE_EPSILON:CFG.min,clientRangeLimit:farRingBoss()&&!farStandoffOff()?farRingGoal()+TQ_CAST_BAND:CFG.max,farSettleEpsilon:FAR_SETTLE_EPSILON,

      nativeTuyetHoc:ready,tuyetHocCalibration:tuyetHocCalibration(occ),tianQuanMpackExtras:{enabled:tqMpack.enabled,ids:tqActiveExtraIds(),source:'native _vX.ins.skills (fallback player model) + native selector + MPACK active category; no passive/proc/scene bypass',learnedSource:Array.isArray((typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills)?'native_vX':'player_model_fallback'},confirmedSkills:proved,confirmedOver300,

      bossClientRange:bossRange(),ringScope:ringScope(),minimumDistance:CFG.min,

      skills:skillsRows(ready,occ),

      afterTHWaitMs:CFG.afterTHWaitMs,tqThPaceMs:CFG.tqThPaceMs,skillPriority,towerBasicFirst:CFG.towerBasicFirst!==false,thBasicFirstSkips:ST.thBasicFirstSkips??0,
      // Why TH slots were withheld. thCooldownSkips counts episodes where the
      // armed weave found every Tuyet Hoc inside its native cooldown, so it is
      // the number that says "TH is cooldown-bound" instead of "the weave is
      // wrong". It was only reachable through KVPV_COMBO_POLICY.status() before.
      thGate:{cooldownSkips:ST.thCooldownSkips??0,animationSkips:ST.thAnimationSkips??0,basicFirstSkips:ST.thBasicFirstSkips??0,valuePromotions:ST.thValuePromotions??0,minDurMs:TH_MIN_DUR_MS,readyCount:ST.thReadyCount??0,
      // Reject backoff is per-id and exponential now, so a single scalar would
      // lie. thRejectBaseMs is the floor, thRejectMsById the current per-id
      // window, thRealDur the client's own cooldown length captured before we
      // zeroed it -- that last one is the proof for "is the backoff capped
      // correctly", and the only field that can contradict our readyCount.
      cooldownZero:W.KVPV_TH_COOLDOWN_ZERO===true,
      thRejectBaseMs:thRejectBaseMs(),thRejectHeld:Number(ST.thRejectHeld)||0,thSelfHeld:Number(ST.thSelfHeld)||0,
      thRejectLevelById:copyObj(ST.thRejectLevel),
      thColdSkips:Number(ST.thColdSkips)||0,
      thSlotMix:{overBasic:Number(ST.tqThOverBasic)||0,overRest:Number(ST.tqThOverRest)||0,overIdle:Number(ST.tqThOverIdle)||0},
      // readyCount is the sweep pool after the real-cooldown gate, so it
      // reads 0 while every ult cools. effectiveReady additionally subtracts
      // ids held only by reject backoff.
      ...(()=>{const ids=[],msById={};for(const id in (ST.thRejectAt||{})){const n=Number(id);if(thRejected(n)){ids.push(n);msById[n]=Number(ST.thRejectMs?.[n]||thRejectBaseMs());}}
        return {effectiveReady:Math.max(0,(ST.thReadyCount??0)-ids.length),thRejectMsById:msById,thRejectedIds:ids};})(),
      thRealDur:copyObj(ST.thRealDur),nextReadyInMs:ST.thNextReadyAt?Math.max(0,ST.thNextReadyAt-Date.now()):0,thFirst:skillPriority==='tuyet_hoc_first',policyAllowed:ST.thPolicyAllowed!==false,animWait:ST.thAnimAt>0,
      // animWait alone is NOT "blocked by the pose": ST.thAnimAt is stamped on
      // every ult commit, so during sustained casting it is non-zero almost
      // always - measured true in 150/150 samples over 15 s while 13 casts
      // landed. Reading it as a stall is how a wrong conclusion gets made, so
      // publish the two facts separately: is the pose actually playing, and how
      // old is the gate.
      posePlaying:animationPlaying(role().c)===true,animGateAgeMs:ST.thAnimAt>0?Date.now()-Number(ST.thAnimAt):0,
      animWaits:ST.thAnimWaits??0,animTimeouts:ST.thAnimTimeouts??0,animSkillId:Number(ST.thAnimId)||0,animConfirmed:ST.thAnimConfirmed===true,animConfirmBoundMs:thAnimConfirmBoundMs(),animUnconfirmedReleases:Number(ST.thAnimUnconfirmedReleases)||0,animAborts:Number(ST.thAnimAborts)||0,animCapMs:thAnimCapMs(),animLockMs:Number(TH_ANIM_LOCK_MS[Number(ST.thAnimId)]||0),castGapMeanMs:basicLatency.castGapN?Math.round(basicLatency.castGapMs/basicLatency.castGapN):null,castGapMinMs:basicLatency.castGapMin||null,castRatePerSec:basicLatency.castGapN?Math.round(10000/(basicLatency.castGapMs/basicLatency.castGapN))/10:null,animIdleMs:ST.thIdleMs??0,lastBasicCastAt:ST.lastBasicCastAt??0},
      hpGate:hpGateStatus(),
      hitRotate:{enabled:hitRotate.enabled,phase:hitRotate.phase,basicAt:hitRotate.basicAt,blockSize:basicRotation().length,lastTh:hitRotate.lastTh,hits:hitRotate.hits,switches:hitRotate.switches,thCasts:hitRotate.thCasts,basicCasts:hitRotate.basicCasts,fallbacks:hitRotate.fallbacks},cooldownForce:{enabled:cooldownForce.enabled,nativeCooldown:true},basicHitQuota:mixed.hitQuota,basicAskMs:CFG.basicAskMs,basicGapSkips:Number(ST.basicGapSkips)||0,basicCommits:Number(ST.basicCommits)||0,
      // basicGapMsPerCast answers "is the 500 ms floor actually costing damage?"
      // in one number, without an A/B run. basicGapSkips counts scan ticks that
      // were suppressed, so ticks * scanMs is the suppressed wall time; dividing
      // by basic commits turns it into "ms lost per basic cast". Near 0 = the
      // native cooldown/animation is the real limiter and lowering basicAskMs
      // buys nothing. Close to basicAskMs = the floor IS the ceiling on the best
      // damage source in the bundle and must come down.
      basicGapMsPerCast:(()=>{const c=Number(ST.basicCommits)||0;if(!c)return 0;
        const ms=(Number(ST.basicGapSkips)||0)*Math.max(1,Number(CFG.scanMs)||1);
        return +(ms/c).toFixed(1);})(),targetGraceMs:CFG.targetGraceMs,targetGraceHits:ST.targetGraceHits,graceStreak:ST.graceStreak,graceReacquires:ST.graceReacquires,targetLostMs:ST.targetLostAt?Date.now()-ST.targetLostAt:null,basicSlotSat:(()=>{const r=basicSlotSat.ready,e=basicSlotSat.empty,
        avg=r>0?basicSlotSat.poolSum/r:0,choicePct=r>0?basicSlotSat.choice/r*100:0,
        idle=(r+e)>0?e/(r+e)*100:0,
        regime=r<20?'unknown':avg<1.25?'cooldowns':choicePct>=50?'slots':'mixed';
        return {ready:r,cast:basicSlotSat.cast,reject:basicSlotSat.reject,empty:e,
          avgPoolSize:Math.round(avg*100)/100,choicePct:Math.round(choicePct*10)/10,
          idlePct:Math.round(idle*10)/10,
          nativeRejectPct:r>0?Math.round(basicSlotSat.reject/r*1000)/10:0,regime};})(),basicLatency:{gapHoldMs:Math.round(basicLatency.gapHoldMs),chainHoldMs:Math.round(basicLatency.chainHoldMs),
        meanCastGapMs:basicLatency.castGapN>0?Math.round(basicLatency.castGapMs/basicLatency.castGapN):null,
        minCastGapMs:basicLatency.castGapMin||null,castGaps:basicLatency.castGapN},dominantBasicPicks:Number(ST.dominantBasicPicks)||0,basicBiasEvery:CFG.basicBiasEvery,basicFairEvery:CFG.basicFairEvery,fairBasicPicks:ST.fairBasicPicks??0,basicFairCursor:Number(ST.basicFairCursor)||0,askDedupeMs:CFG.askDedupeMs,basicNativeOrder:CFG.basicNativeOrder!==false,basicPool:ST.basicPool??[],scopeLoss:copyObj(ST.scopeLoss),basicRetry:{holdMs:CFG.basicRetryMs,fails:basicRetry.fails,skips:basicRetry.skips,held:heldIds(),last:basicRetry.last},confirmedSinceTH:mixed.confirmedSinceTH,thCycles:mixed.thCycles,primaryBasicEnabled:tqFive?.active()||mixed.primary,primaryBasicSkillId:primaryBasicId(),primaryBasicClientWaitMs:tqFive?.active()?tqFive.wait():mixed.basicPaceMs,primaryBasicNativeCooldown:!tqFive?.active()&&mixed.basicPaceMs===null,primaryBasicBurstBeforeSkill:basicQuota(),basicRotation:basicRotation(),

      excludedBasicSkillIds:tqFive?.active()?[]:copyList(excludedBasics),tianQuanFiveBasics:tqFive?.report()??null,

      cosmic:{enabled:cosmic.enabled,active:cosmicActive(),thCasts:cosmic.thCasts,basicCasts:cosmic.basicCasts,
        lastNativeSkill:cosmic.lastNativeSkill,
        sinceNativeCastMs:cosmic.lastNativeAt===null?null:Math.max(0,Date.now()-cosmic.lastNativeAt),
        waitingReason:ST.lastReason,animationPlaying:animationPlaying(role().c),
        rankedTH:cosmic.thRanked,rankedBasic:cosmic.basicRanked,explorationChecks:cosmic.exploration,
        thColdTail:ST.thColdTail??0,thColdAttempts:TH_COLD.attempts,
        strongestTH:strongestThId(),
        skillObservations:skillObservations(),
        note:'Confirmed direct hits on current Boss; explores less-observed native-ready skills periodically. No cooldown modification.'},
      luoFeng:{enabled:luoFeng.enabled,active:luoFengActive(),profile:'LA_PHONG_DINH_PHONG',
        sampleWindow:luoFeng.sampleWindow,idleThresholdMs:luoFeng.idleThresholdMs,
        robustMinHits:luoFeng.robustMinHits,trimPerTail:luoFeng.trimPerTail,
        lastNativeSkill:cosmic.lastNativeSkill,
        idleMs:cosmic.lastNativeAt==null?null:Math.max(0,Date.now()-cosmic.lastNativeAt),
        possibleIdle:luoFengActive()&&cosmic.lastNativeAt!==null&&Date.now()-cosmic.lastNativeAt>=luoFeng.idleThresholdMs,
        lastReason:ST.lastReason,rhythm:apexRhythmReport(),dpsPilot4100:pilot4100Status(),basicSolo4100:basicSolo4100Status(),
        recentTH:recentRows(cosmic.thMeasured),
        recentBasics:recentRows(thGap.measured),
        note:'Apex V3: robust damage ranking and HP-loss rhythm observation only; not confirmed Boss attacks. No auto-dodge, native cooldown or movement changes.'},
      thGapBasics:{enabled:thGap.enabled,windowMs:thGap.windowMs,active:thGapActive(),strongestVerifiedBasic:ST.thGapBestId??null,
        attempts:thGap.attempts,nativeAccepted:thGap.accepted,blockedCooldown:thGap.blockedCooldown,ambiguousHits:thGap.ambiguousHits,lastBasic:thGap.lastBasic,
        measured:measuredRows(thGap.measured)},
      confirmedBasicTailCut:confirmedTailCut,confirmedBasicTailCuts:confirmedTailCuts,confirmedTailSkillIds:tqFive?.active()?tqFive.ids():[8001,8005],


      eligibleSkillIds:tqFive?.active()?tqIds:idsOf(ST.mode==='SCAN'?ready:proved),

      lastDistance:ST.lastDistance,currentDistance:radius(role().a,role().c?.target),lastHitDistance:ST.lastHitDistance,

      combatRunning:ST.running&&combatOwner()?.running===true,combatPhase:ST.running?combatOwner()?.phase:'OFF',


      positionTolerance:CFG.tolerance,positionRetries:ST.positionRetries,positionCastBypass:ST.positionCastBypass??0,positionStaleClears:ST.positionStaleClears??0,positionCastBypassMs:CFG.positionCastBypassMs,stallWatchdog:{ms:CFG.stallMs,retryMs:CFG.stallRetryMs,recoveries:ST.stallRecoveries??0,strictFallbacks:ST.strictFallbacks??0,ownerRestarts:ST.ownerRestarts??0,ownerFailStreak:ST.ownerFailStreak??0,ownerLast:ST.ownerLast??null,last:ST.stallLast??null,nextInMs:Math.max(0,(Number(ST.stallNextAt)||0)-Date.now()),ownerNextInMs:Math.max(0,(Number(ST.ownerNextAt)||0)-Date.now()),dispatchAgeMs:ST.lastDispatchAt?Date.now()-Number(ST.lastDispatchAt):null,silentDispatches:Number(ST.silentDispatches)||0,silentStreak:dispatch.silentStreak,realSignals:dispatch.signals},positionWaypointExtra:ST.positionOffset,nativeArrivalSnap:ST.arrivalSnap,nativeArrivalExtraTolerance:ST.arrivalSnap?1:0,movementCommands:ST.moves,recoveryResumes:ST.resumes,hitrunPhase:ST.lastOwnerPhase,

      positioning:ST.positioning,castBlock:ST.castBlock,blockedBy:ST.blockedBy,ringRecovery:{at:ST.ringRecoveryAt,distance:ST.ringRecoveryDistance,retries:ST.ringRecoveryRetries},centreTap:copyObj(ST.centerTap),centreTapMs:{inMs:CENTRE_TAP_IN_MS,outMs:CENTRE_TAP_OUT_MS,stallMs:CENTRE_TAP_STALL_MS,radius:CENTRE_TAP_RADIUS,reissueMs:CENTRE_TAP_REISSUE_MS,probeMax:CENTRE_PROBE_MAX,probeCooldownMs:CENTRE_PROBE_COOLDOWN_MS,scopes:copyList(FAR_RING_SCOPES)},centreTapReissues:Number(ST.centreTapReissues)||0,hookRebinds:Number(ST.hookRebinds)||0,lastBossKey:ST.lastBossKey,lastBossPos:ST.lastBossPos?copyObj(ST.lastBossPos):null,lastGoodTargetKey:ST.lastGoodTargetKey??null,graceLeftMs:ST.graceUntil?Math.max(0,ST.graceUntil-Date.now()):0,farRecoveries:ST.farRecoveries||0,farRecoveryHealthy:Number(ST.farRecoveryHealthy)||0,farRecoveryIdle:Number(ST.farRecoveryIdle)||0,radialFallbacks:Number(ST.radialFallbacks)||0,approachFallbacks:Number(ST.approachFallbacks)||0,nonRingTarget:ST.nonRingTarget??null,farRecoveryLast:ST.farRecoveryLast??null,paceMs:currentPace(),scanMs:CFG.scanMs,scheduledScanMs:ST.scheduledScanMs,effectiveScanMs:effectiveScanMs(),castRateCap:{cap:castRateCap(),tower:CAST_RATE_TOWER,other:CAST_RATE_OTHER,skips:castBudget.skips,inWindow:castBudget.secCount,override:Number.isFinite(Number(W.KVPV_MAX_CASTS_PER_SEC))?Number(W.KVPV_MAX_CASTS_PER_SEC):null},farAskGapMs:Number(W.KVPV_FAR_ASK_GAP_MS??10),adaptivePacing:pacer?.status()??null,fastCasts:ST.fastCasts,blockedNativeSteering:ST.blockedSteering,steeringReleased:Number(ST.steeringReleased)||0,

      castAttempts:ST.castAttempts,confirmedCastHitPairs:ST.confirmedPairs,blockedOtherSkills:ST.blocked,

      lastReason:ST.lastReason,lastError:ST.lastError,localLogCleanup:localLogCleanupStatus(),
      scanMates:{active:false,maps:'default',askMs:{},casts:copyObj(scanMate.casts),skill:scanMate.skill,reason:scanMate.reason},

      timerActive:ST.timer!=null,lastTickAt:ST.lastTickAt,tickAgeMs:ST.lastTickAt===null?null:Math.max(0,Date.now()-ST.lastTickAt),timerRepairs:ST.timerRepairs,

      warning:proved.length===0?'No independently verified skill at this distance yet. STRICT will wait; use SCAN to observe combat.':'Observed matching skill damage at tested distance; this does not guarantee safety from Boss attacks.'};

    if(show){const tableRows=[];for(const x of ready)
        tableRows.push({...x,verified:verified(occ,x.id),pairs:ST.proofs.get(key(occ,x.id))?.size||0});
      console.table(tableRows);console.log(TAG,ret);}return ret;

  }
__esmLocal300=statusImpl;


  

  function start(mode='STRICT'){if(mode!=='STRICT'&&mode!=='SCAN')throw Error('Use STRICT or SCAN');

    const liveActor=String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'');
    if(liveActor!==''&&liveActor!==actorId)throw Error('wrong actor');

    if(CFG.goal>600)throw Error('Boss danger range exceeds the bounded far-skill trial');

    W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING=true;

    // Trial range is cast acceptance only: far-ring goal 305 + cast band 5.
    __getKVPV7()?.setTrialRange?.(farRingBoss()&&!farStandoffOff()?farRingGoal()+TQ_CAST_BAND:CFG.max);

    // Damage evidence survives across runs of the same actor: damage per cast is
    // a property of the skill and the character, and the controller calls start()
    // per stage/target, so clearing here kept the sample at a couple of hits
    // forever. It is discarded only when a different actor takes over, because
    // then the numbers no longer describe this character. Recency is already
    // handled by the bounded `recent` window, so stale lifetime totals cannot
    // dominate the estimate.
    if(thGap.measuredOwner!==actorId){thGap.measured.clear();thGap.measuredOwner=actorId;}
    // Same argument for the whiff split. zeroById counts the damage-0 events the
    // client sends for a dodge (the marker still carries the skill id) and
    // unconfirmedById counts casts that expired with no event at all, so the two
    // together answer "did the server process this cast" - the question the
    // comment in onHit says they exist for. Resetting them with the target made
    // that unanswerable: targets die in seconds, so both maps were wiped long
    // before any skill reached a usable sample, and a per-skill fact was being
    // scoped like a per-fight one.
    if(ST.zeroOwner!==actorId){ST.zeroById={};ST.zeroByIdCount=0;ST.unconfirmedById={};ST.zeroOwner=actorId;}

    resetRingRecovery();ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;if(mode==='SCAN'){thCalibration.autoLocked=false;thCalibration.skillId=null;thCalibration.completedAt=null;thCalibration.reason='measuring_confirmed_damage';}ST.mode=mode;ST.running=true;ST.positioning=true;ST.moveGoal=null;ST.lastMove=-Infinity;ST.lastOwnerPhase=null;ST.lastReason='starting';ST.lastError='';

    if(ST.timer==null)restartScanTimer();ensureScanMates();tick();return status(false);

  }
__esmLocal316=start;


  

  

  function repairPolling(){

    if(!ST.running||W.document?.hidden===true||W.__KVPV_UNIVERSAL_HALTED||

      String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')!==actorId)return false;

    if(ST.timer!=null&&ST.lastTickAt!==null&&Date.now()-ST.lastTickAt<2500)return false;

    restartScanTimer();

    ST.timerRepairs++;tick();return true;

  }
__esmLocal317=repairPolling;

  // Deterministic far-ring recovery. The watchdog calls this after a real
  // no-cast window. It clears sticky positioning state that can freeze the
  // caster, wins the movement lane, issues exactly one radial waypoint when
  // off-band, and fires a cast when already on the band. This is a recovery
  // of the normal paths, not a bypass: actor/death/UI/event/manual/target
  // gates still apply and native cooldown/range remain authoritative.
  function recoverFarRing(reason=''){
    const scope=scopeStatus();
    if(!scope||scope.inside!==true||!isFarRingKind(String(scope.kind??'')))
      return {active:false,reason:'not_far_ring',actions:[]};
    // A centre tap already owns the movement lane and is walking in then out on
    // its own bounded budget. Firing a radial waypoint here would reverse it
    // halfway to the core - exactly the "never reaches the centre" failure the
    // user reported on Thiên Quan / Linh Lung / Phù Văn (order 2026-12-13).
    if(ST.centerTap.active===true)
      return {active:false,reason:'centre_tap_owner',actions:[]};
    if((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead===true||W.document?.hidden===true||
       W.KVPV_ENTRY_POLICY?.manual===true||W.KVPV_EVENT_PRIORITY?.hold?.()||
       W.__KVPV_UNIVERSAL_HALTED===true)
      return {active:false,reason:'gated',actions:[]};
    // A shared mode can be stopped by another force-enabled sender while the
    // physical far ring is still live. Re-arm the caster here so recovery never
    // depends on KVPV_MODE's current value.
    if(!ST.running){try{start('SCAN');}catch(error){ST.lastError=String(error?.message||error);}}
    const r=role();
    if(!r.a||!r.s||!r.c||!r.m)
      return {active:false,reason:'no_actor_components',actions:[]};
    // After a stage clear the next wave's boss can still be a fresh native
    // type-1 entity whose occ has not caught up with the far-scope model yet.
    // eligibility is required to CAST, but radial retreat only needs a live
    // native boss position: waiting for eligibility is what makes the actor
    // hug the boss for several watchdog cycles.
    let target=r.c.target;
    if(!eligible(target,scope)){
      const type=Number(target?.property?.get?.('type'));
      const hp=target?.property?.get?.('hp');
      const alive=!Array.isArray(hp)||Number(hp[0])>0;
      if(target?.isValid===false||type!==1||!alive||!loc(target))target=null;
    }
    if(!target)
      return {active:false,reason:'no_eligible_target',actions:[]};
    const goal=targetDistance(),d=radius(r.a,target);
    if(goal===null||!Number.isFinite(d))
      return {active:false,reason:'no_ring_goal',actions:[]};

    const actions=[];
    // A watchdog that wipes positioning state and steals the movement lane on
    // every cycle is itself a source of jitter. Measured on build 4f429626bf3b
    // in Thien Quan: farRecoveries 47 -> 50 in 12 s (~one call per 4 s) while the
    // actor was casting 0.9/s and standing on the band - every one of those calls
    // cleared ST.positioning / ST.moveGoal / resetRingRecovery() / ST.castBlock
    // and forceClaimed the movement lane for nothing.
    // Skip only when there is provably nothing to recover: on the band, no cast
    // block, and a cast inside the last 3 s. A stuck actor fails at least one of
    // those, so the real recovery paths are untouched. An explicit call with no
    // reason (the exported API) always runs, so a manual recovery still works.
    // Recovery is about standing position, not cast acceptance: 308 can cast
    // but is not recovered until it is back at 305 within settle epsilon.
    const inBand=atFarGoal(d,goal);
    const watchdogCall=String(reason||'')!=='';
    // A recent cast is not the only proof that nothing is wrong. When the target
    // exists but is NOT castable (reason outside_tianquan_native_combat), the
    // fastCast() below cannot do anything either - so every cycle wiped
    // positioning/moveGoal, reset ring recovery and forceClaimed the movement
    // lane to attempt a cast that was never possible. Measured on a3d7f44ccb2a,
    // acc ...941: farRecoveries 36 -> 39 in 9 s with farRecoveryHealthy 0,
    // dist 310 = goal, 0 casts, reason flipping between
    // outside_tianquan_native_combat and ring_recovery_to_goal. That is the
    // watchdog fighting the target-acquisition path instead of helping it.
    const castable=eligible(target,scope);
    if(watchdogCall&&inBand&&ST.castBlock==null&&(!castable||Date.now()-Number(ST.lastInvocation||0)<3000)){
      // Counted so the skip is observable: without a counter an early return
      // leaves no trace at all and "did the gate ever fire" would be a guess.
      ST.farRecoveryHealthy=(Number(ST.farRecoveryHealthy)||0)+1;
      if(!castable)ST.farRecoveryIdle=(Number(ST.farRecoveryIdle)||0)+1;
      return {active:false,reason:castable?'healthy':'healthy_not_castable',distance:+d.toFixed(2),goal,actions};
    }
    // Every map and every recovery path uses the one canonical package.
    const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.(String(scope.kind),goal);
    if(applied?.applied===false)
      return {active:false,reason:'skill_package_'+applied.reason,actions};
    actions.push('skill_package');
    // Only clear the movement state when this call is actually going to move.
    // On the band the recovery does not reposition, so wiping ST.moveGoal and
    // ST.positioning could only destroy a waypoint another owner had just set -
    // the exact "watchdog destroys state while healthy" failure this gate was
    // added for, one layer down. castBlock is still cleared unconditionally: a
    // block is what this path exists to break.
    if(!inBand){
      ST.positioning=false;ST.moveGoal=null;ST.positionSample=null;ST.positionRetries=0;
      ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;
      ST.arrivalSample=null;ST.arrivalSnap=false;resetRingRecovery();
    }
    ST.castBlock=null;

    const movementOwned=W.KVPV?.core?.scene?.combat?.forceClaim?.('08-far-ring-recovery',90,'movement')===true;
    try{
      if(!movementOwned){ST.lastReason='movement_dispatch_wait';return {active:false,reason:'movement_dispatch_wait',actions};}
      if(!inBand){
        const a=loc(r.a),b=loc(target);
        if(!a||!b||typeof r.m.moveTo!=='function'){
          ST.lastReason='no_mover';return {active:false,reason:'no_mover',actions};
        }
        W.KVPV_MOVE_ATTACK?.beginRingRecovery?.();
        let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
        // d === 0 means the Boss is standing on the actor, so (a-b) is the zero
        // vector: ux/uy came out 0 and the waypoint collapsed to x=b.x, y=b.y -
        // the exact spot the actor already occupies. moveTo(same position) can
        // never change d, so recovery re-armed every tick and the actor froze on
        // the Boss while the ring wanted 310. Measured on one Tian Quan map:
        // blockedBy.distance_0_goal_310 116, stallWatchdog.recoveries 24,
        // castBlock 'positioning' 698. With no direction to work from, step one
        // unit along a cycling axis; the next tick has real geometry and the
        // normal formula takes over.
        if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){
          const fallback=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];
          ux=fallback[0];uy=fallback[1];
          ST.radialFallbacks=(Number(ST.radialFallbacks)||0)+1;
        }
        const x=b.x+ux*goal,y=b.y+uy*goal;
        ST.ownMove=true;
        try{r.m.stop?.();r.m.moveTo(x,y);}finally{ST.ownMove=false;}
        ST.moveGoal={x,y};ST.moves++;ST.lastMove=Date.now();
        ST.lastReason='watchdog_radial_recovery';actions.push('radial_waypoint');
      }else{
        actions.push('cast_attempt');
        try{fastCast(r,{recovering:true});}catch(error){ST.lastError=String(error?.message||error);actions.push('cast_error');}
      }
      if(!inBand&&tqCastBand(d,goal)&&eligible(target,scope)){
        actions.push('recovery_cast_attempt');
        try{fastCast(r,{recovering:true});}catch(error){ST.lastError=String(error?.message||error);actions.push('cast_error');}
      }
      if(repairPolling())actions.push('poll_repair');
      else try{tick();}catch(error){ST.lastError=String(error?.message||error);actions.push('tick_error');}
      ST.farRecoveries=(ST.farRecoveries||0)+1;
      ST.farRecoveryLast={at:Date.now(),reason:String(reason||''),distance:+d.toFixed(2),goal,actions:copyList(actions)};
      return {active:true,reason:String(reason||''),distance:+d.toFixed(2),goal,
        actions,castBlock:ST.castBlock,lastReason:ST.lastReason,fastCasts:ST.fastCasts};
    }finally{
      if(movementOwned)W.KVPV?.core?.scene?.combat?.withdraw?.('08-far-ring-recovery','movement');
    }
  }
__esmLocal398=recoverFarRing;

  // Runtime sync marker: 2026-11-30 Linh Lung verification.
  // Bounded centre probe. Two triggers share one state machine:
  //  1. post-boss: touch the dead boss's exact last position once so the next
  //     wave/spawn advances;
  //  2. undetected boss: when the native client has no eligible target at the
  //     far ring, touch the last known boss core so the client detects the new
  //     spawn, then return to the 310 band.
  // Every probe is a native moveTo under the movement lane; it never claims a
  // target, casts, sends RPC, or changes cooldowns.
  // User order (2026-12-04): TQ/LL/PV center→ring recoil must not be a 1.8s/2.2s
  // melee DWELL. That order is about the hold, not about the walk: the actor
  // still has to physically reach the core, and the exit must still start the
  // instant it arrives (no dwell added below).
  // User order 2026-12-13 ("vào tâm boss rồi mới chạy ra xa"): the recoil is a
  // REAL walk-in that ends on ARRIVAL, followed by a REAL walk-out that ends on
  // the 310 band. The old 8 ms / 12 ms release floors ended both phases before
  // the actor had moved a single unit, so the core was never actually touched
  // and the next wave/spawn never advanced - the actor shuttled in/out forever
  // on Linh Lung / Phù Văn and stood at the ring on Thiên Quan with no target.
  // Both phases stay bounded native moveTo under the same movement lane; no
  // cast, RPC, cooldown, range or target value is changed here.
  const CENTRE_TAP_RADIUS=12,CENTRE_TAP_IN_MS=12000,CENTRE_TAP_OUT_MS=12000,CENTRE_TAP_STALL_MS=300;
  // A stopped walk-in/out path must be re-issued instead of parking the actor
  // halfway to the core (or halfway back to the ring).
  const CENTRE_TAP_REISSUE_MS=800;
  // A boss that the native client has not detected cannot be selected at the
  // 310 ring. Touch the last known boss core once, then return.
  // Phù Văn previously shuttled in/out forever because a loose eligible gate
  // kept changing the remembered boss identity and reset the retry budget.
  // The key is the wave, never the boss identity, so identity flicker cannot
  // re-arm a spent probe. A post-boss tap keeps the budget in reserve (below):
  // the next boss of the same wave often spawns before the client selects it.
  // User order 2026-12-13: a real walk-in costs time, so a single attempt per
  // wave dead-ended the actor at the ring forever (measured 2026-12-09:
  // probeAttempts 1/1, reacquireMisses 58->208, actor frozen). Three bounded
  // attempts per wave with a longer gap still cannot loop: the key is the wave.
  const CENTRE_PROBE_COOLDOWN_MS=8000,CENTRE_PROBE_MAX=3;

  function centreBossKey(target){return String(identity(target)||'')+'/'+String(prop(target,'occ')??'');}

  function rememberCentreBoss(target,scope){
    if(!target||!isFarRingKind(String(scope?.effectiveKind??scope?.kind??'')))return;
    try{if(__callKVPV1(target)!==true)return;}catch(_){__getKVPV20()?.diagnostics?.record?.(_);return;}
    // Both towers accept any live monster as eligible. Never use a stray add
    // as the centre anchor, and never let an identity change re-arm the probe.
    const kind=String(scope?.effectiveKind??scope?.kind??'');
    if(kind==='PHU'+'_VAN'||kind==='LINH'+'_LUNG'){
      const occ=Number(prop(target,'occ'));
      if(Number.isFinite(occ)&&occ>0&&typeof W._ft?._tY?.ins?.isBoss==='function'){
        let nativeBoss=false;
        try{nativeBoss=W._ft._tY.ins.isBoss(occ)===true;}catch(_){__getKVPV20()?.diagnostics?.record?.(_);}
        if(!nativeBoss)return;
      }
    }
    const pos=loc(target);if(!pos)return;
    ST.lastBossKey=centreBossKey(target);ST.lastBossPos={x:pos.x,y:pos.y};
  }

  function centreTapAllowed(scope){
    // TQ/LL/PV are now allowed: the recoil is bounded to 8ms in + 12ms out,
    // and the wave-scoped probe budget stays at one. The old blanket block
    // kept these maps stuck outside the client's detectable core range.
    const kind=String(scope?.effectiveKind??scope?.kind??'');
    // Ma Than transform skills are cast from the 310 ring. Touching the boss
    // core while transformed made the actor walk into melee and stall the
    // skill sweep, so neither the post-boss tap nor the next-boss probe may
    // start while the form is active. The wave-scoped probe budget is kept
    // intact for when the form ends.
    return !transforming()&&(scope?.inside===true||!!scope?.physical)&&isFarRingKind(kind)&&
      String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')===actorId&&
      (W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.isDead!==true&&W.document?.hidden!==true&&
      W.KVPV_ENTRY_POLICY?.manual!==true&&!W.KVPV_EVENT_PRIORITY?.hold?.()&&
      W.__KVPV_UNIVERSAL_HALTED!==true;
  }

  function centreWaveKey(scope){
    // Use the native floor counter that actually advances a wave, not the
    // derived scope.floor (which can flip between pendingFloor / progress+1 /
    // progress inside one Linh Lung wave and re-arm the probe mid-fight).
    const kind=String(scope?.effectiveKind??scope?.kind??'');
    // Include the wave counter: the same TQ level can hold several waves, and
    // a stale core waypoint inherited across them used to walk the actor into
    // melee before the radial exit could run.
    if(kind==='THIEN'+'_QUAN')return String(W._Ba?._Co?._Mo?.ins?.curLv??'')+'/'+String(W._Ba?._Co?._Mo?.ins?.curWare??'');
    if(kind==='LINH'+'_LUNG')return String(W._Ba?._tQ?._$Y?.ins?.finishLevel??'');
    if(kind==='PHU'+'_VAN')return String(W._Ba?._IH?._ZY?.inst?.currLv??'');
    return String(scope?.floor??scope?.current??'');
  }
  function centreProbeKey(scope){
    // Stable for the whole wave/floor. Boss identity is deliberately excluded:
    // Phù Văn can flip target generations while no boss is detected, which used
    // to reset the budget and start an endless in/out shuttle.
    const kind=String(scope?.effectiveKind??scope?.kind??'');
    return 'probe/'+kind+'/'+scene()+'/'+centreWaveKey(scope);
  }

  function centreProbeDue(scope){
    const ct=ST.centerTap,key=centreProbeKey(scope),now=Date.now();
    if(ct.probeKey!==key){ct.probeKey=key;ct.probeAttempts=0;ct.probeAt=0;}
    // Fast budget spent is not a dead end: if the client still has not
    // detected the boss, this probe is the only in-file mechanism that can
    // make it detectable, so keep retrying on an escalating slow cadence
    // (30s -> 60s cap, wave-scoped) instead of parking at the ring forever.
    // The slow cadence cannot shuttle: each attempt is a full in/out tap.
    const cooldown=ct.probeAttempts<CENTRE_PROBE_MAX?CENTRE_PROBE_COOLDOWN_MS
      :Math.min(60000,30000*2**(ct.probeAttempts-CENTRE_PROBE_MAX));
    return now-ct.probeAt>=cooldown;
  }

  function centreTapTick(r,scope,target,key,options={}){
    const ct=ST.centerTap,probe=options.probe===true;
    // A scope change or a newly gated map must retire an inherited core
    // waypoint immediately; otherwise the radial exit starts from melee.
    if(!centreTapAllowed(scope)){
      if(ct.active){
        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
        W.KVPV_MOVE_ATTACK?.endCenterTap?.();resetRingRecovery();
        Object.assign(ct,{active:false,phase:'idle',key:null,pos:null,goal:null,probe:false});
      }
      ST.lastReason='centre_tap_gated';return false;
    }
    // If the form activates while a tap is already inbound, retire the core
    // waypoint on this tick instead of walking the transformed actor closer.
    const forceExit=options.forceExit===true||(transforming()&&ct.active&&ct.phase==='in');
    if(ct.active&&ct.key!==key){ct.active=false;ct.phase='idle';ct.key=null;ct.pos=null;ct.probe=false;}
    const livePos=loc(target);
    const pos=livePos||options.pos||ST.lastBossPos,a=loc(r.a),goal=targetDistance();
    if(ct.active&&livePos)ct.pos={x:livePos.x,y:livePos.y}; // moving boss: refresh anchor
    if(!pos||!a||goal===null){ST.lastReason='centre_tap_no_position';return true;}
    const d=Math.hypot(a.x-pos.x,a.y-pos.y);
    const tapTimedOut=ct.active&&((ct.phase==='in'&&Date.now()-ct.at>=CENTRE_TAP_IN_MS)||(ct.phase==='out'&&Date.now()-ct.at>=CENTRE_TAP_OUT_MS));
    if(r.m?.running?.()===true&&!forceExit&&!tapTimedOut){
      // A native path can stay "running" on a blocked waypoint forever. With
      // the few-ms recoil, one far-ring tick of no progress is already enough
      // to stop it so the radial exit can be issued on the next tick.
      const now=Date.now();
      if(!ct.runAt){ct.runAt=now;ct.runX=a.x;ct.runY=a.y;}
      const moved=Number.isFinite(ct.runX)&&Number.isFinite(ct.runY)?Math.hypot(a.x-ct.runX,a.y-ct.runY):0;
      if(now-ct.runAt>=CENTRE_TAP_STALL_MS&&moved<0.5){
        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
        ct.runAt=0;ct.runX=null;ct.runY=null;
        ST.lastReason='centre_tap_stalled_native_move_stopped';return true;
      }
      ST.lastReason='centre_tap_native_move_in_flight';return true;
    }
    ct.runAt=0;ct.runX=null;ct.runY=null;
    if(!ct.active){
      if(!probe&&ct.doneKey===key){ST.lastReason='centre_tap_done';return true;}
      if(!centreTapAllowed(scope)){ST.lastReason='centre_tap_gated';return false;}
      if(W.KVPV?.core?.scene?.combat?.forceClaim?.('08-centre-tap',90,'movement')!==true){
        ST.lastReason='centre_tap_dispatch_wait';return true;
      }
      try{
        W.KVPV_MOVE_ATTACK?.beginCenterTap?.(pos,CENTRE_TAP_IN_MS);
        ST.ownMove=true;try{r.m.stop?.();r.m.moveTo(pos.x,pos.y);}finally{ST.ownMove=false;}
      }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-centre-tap','movement');}
      Object.assign(ct,{active:true,phase:'in',key,pos:{x:pos.x,y:pos.y},goal,
        at:Date.now(),taps:(ct.taps||0)+1,probe,
        probeAt:probe?Date.now():ct.probeAt});
      ST.moves++;ST.lastMove=Date.now();ST.lastReason=probe?'centre_probe_enter':'centre_tap_enter';
      note(probe?'CENTRE-PROBE-ENTER':'CENTRE-TAP-ENTER',{key,distance:+d.toFixed(2),goal});
      return true;
    }
    if(ct.phase==='in'){
      if(forceExit||d<=CENTRE_TAP_RADIUS||Date.now()-ct.at>=CENTRE_TAP_IN_MS){
        if(W.KVPV?.core?.scene?.combat?.forceClaim?.('08-centre-tap-exit',90,'movement')!==true){
          ST.lastReason='centre_tap_exit_dispatch_wait';return true;
        }
        try{
          W.KVPV_MOVE_ATTACK?.beginRingRecovery?.();
          // d === 0 means the actor is standing exactly on the core, so the
          // radial direction is the zero vector and the exit waypoint would
          // collapse onto the spot the actor already occupies. Step out along a
          // cycling axis; the next tick has real geometry again. Same bounded
          // fallback the watchdog radial recovery uses.
          let ux=(a.x-pos.x)/(d>1e-6?d:1),uy=(a.y-pos.y)/(d>1e-6?d:1);
          if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){
            const fallback=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];
            ux=fallback[0];uy=fallback[1];
            ST.radialFallbacks=(Number(ST.radialFallbacks)||0)+1;
          }
          const x=pos.x+ux*goal,y=pos.y+uy*goal;
          ST.ownMove=true;try{r.m.stop?.();r.m.moveTo(x,y);}finally{ST.ownMove=false;}
          ST.moveGoal={x,y};ST.moves++;ST.lastMove=Date.now();
          Object.assign(ct,{phase:'out',at:Date.now(),moveAt:Date.now()});
        }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-centre-tap-exit','movement');}
        ST.lastReason=ct.probe?'centre_probe_exit':'centre_tap_exit';
        note(ct.probe?'CENTRE-PROBE-EXIT':'CENTRE-TAP-EXIT',{key,distance:+d.toFixed(2),goal});
      }else{
        // Keep walking IN until the core is actually reached. The old 8 ms
        // release turned this into a one-unit nudge, which is why the boss was
        // never re-synced and the client never advanced the wave.
        if(r.m?.running?.()!==true&&Date.now()-Number(ct.moveAt||0)>=CENTRE_TAP_REISSUE_MS){
          ct.moveAt=Date.now();
          ST.ownMove=true;try{r.m.stop?.();r.m.moveTo(pos.x,pos.y);}finally{ST.ownMove=false;}
          ST.moves++;ST.lastMove=Date.now();
          ST.centreTapReissues=(Number(ST.centreTapReissues)||0)+1;
        }
        ST.lastReason='centre_tap_in_progress';
      }
      return true;
    }
    if(ct.phase==='out'){
      if(atFarGoal(d,goal)||Date.now()-ct.at>=CENTRE_TAP_OUT_MS){
        W.KVPV_MOVE_ATTACK?.endCenterTap?.();
        resetRingRecovery();
        const wasProbe=ct.probe===true;
        Object.assign(ct,{active:false,phase:'idle',key:null,pos:null,goal:null,doneKey:key,probe:false});
        if(wasProbe){ct.probeAttempts=(ct.probeAttempts||0)+1;ct.probeAt=Date.now();}
        else{
          // The post-boss core tap already touched this wave's centre, so do
          // not start a second shuttle immediately. Keep exactly one bounded
          // probe in reserve: when the next boss of this wave spawns but the
          // native client has not selected it, the cooldown has elapsed and
          // the probe can touch the remembered core once, then return to the
          // ring. The key stays wave-scoped so identity flicker cannot re-arm.
          ct.probeKey=centreProbeKey(scope);
          ct.probeAttempts=0;
          ct.probeAt=Date.now();
        }
        ST.positioning=false;ST.moveGoal=null;ST.lastReason=wasProbe?'centre_probe_done':'centre_tap_done';
        note(wasProbe?'CENTRE-PROBE-DONE':'CENTRE-TAP-DONE',{key,distance:+d.toFixed(2)});
      }else{
        // The outbound leg is the "chạy ra xa" half: keep the radial waypoint
        // alive until the actor is back on the band. 09-modes blocks every
        // native waypoint in the three far rings unless ring recovery is armed,
        // so re-arm it for each re-issue - the same whitelist 08's watchdog
        // radial recovery uses.
        if(r.m?.running?.()!==true&&Date.now()-Number(ct.moveAt||0)>=CENTRE_TAP_REISSUE_MS){
          ct.moveAt=Date.now();
          W.KVPV_MOVE_ATTACK?.beginRingRecovery?.();
          let ux=(a.x-pos.x)/(d>1e-6?d:1),uy=(a.y-pos.y)/(d>1e-6?d:1);
          if(!(Math.abs(ux)+Math.abs(uy)>1e-6)){
            const fallback=[[1,0],[0,1],[-1,0],[0,-1]][(Number(ST.moves)||0)%4];
            ux=fallback[0];uy=fallback[1];
            ST.radialFallbacks=(Number(ST.radialFallbacks)||0)+1;
          }
          const x=pos.x+ux*goal,y=pos.y+uy*goal;
          ST.ownMove=true;try{r.m.stop?.();r.m.moveTo(x,y);}finally{ST.ownMove=false;}
          ST.moveGoal={x,y};ST.moves++;ST.lastMove=Date.now();
          ST.centreTapReissues=(Number(ST.centreTapReissues)||0)+1;
        }
        ST.lastReason='centre_tap_out_progress';
      }
      return true;
    }
    return false;
  }


  function stop(reason='user'){
    if(thStopping)return {running:false,reason:String(reason||ST.lastReason),nestedStop:true};
    thStopping=true;
    try{
      localLogCleanup.enabled=false;const ownPositioning=ST.positioning&&ST.moveGoal,r=role();W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING=false;ST.running=false;ST.mode='OFF';if(ST.timer!=null){(__getKVPV20()?.timers?.clearInterval ?? W.clearInterval)(ST.timer);ST.timer=null;}
      // The auto trigger is part of this package: stopping must not leave a timer
      // casting from a dead closure.
      if(autoState.timer!==null){clearInterval(autoState.timer);autoState.timer=null;}
      autoState.on=false;autoState.reason='off';W.__KVPV_SKILL_AUTO_TIMER=null;

      restoreSpeedClips();
      W.KVPV_MOVE_ATTACK?.endCenterTap?.();

      if(ST.c && ST.c.obj?.combat?.__KVPV_GUARD_PARENT===ST.c.fn)__getKVPV5()?.stop?.('Release guarded far-skill hook');

      unbind();unlisten();if(ownPositioning)r.m?.stop?.();ST.moveGoal=null;
      ST.centerTap.active=false;ST.centerTap.phase='idle';ST.centerTap.key=null;ST.centerTap.pos=null;ST.centerTap.probe=false;
      ST.lastReason=reason;return status(false);
    }finally{thStopping=false;}
  }
__esmLocal318=stop;


  

  function report(){
    expire();
    const combat=role().c,cooldown=typeof combat?.isCooldown==='function'?combat.isCooldown():null;
    const animating=animationPlaying(combat);
    const tuyetHocRows=[];
    for(const rows of [role().s?._rtt,role().s?._wet]){
      if(!Array.isArray(rows))continue;
      for(const row of rows){
        if(tuyetHocRows.length>=16)break;
        if(!isTuyetHocSkill(Number(row?.[0])))continue;
        tuyetHocRows.push({id:Number(row[0]),readyAt:Number(row[1]),ready:Number.isFinite(Number(row[1]))&&Number(row[1])<Date.now()});
      }
    }
    return {
      hitDiagnostics:{...hitDiagnostics,rejected:copyObj(hitDiagnostics.rejected),
        recent:copyRows(hitDiagnostics.recent),thRecent:copyRows(hitDiagnostics.thRecent)},
      foreignDamage:{hits:ST.foreignHits,damage:ST.foreignDamage,byId:copyById(ST.foreignById),
        note:'Our own damage from sources the selector cannot offer (learned off-row skills, marker-0 procs, mount line). Counted for reporting only: never calibRow, thMeasured or mixed. Off-row skills cannot be scheduled: the native combat component only dispatches what selectSkill() chose, and it never offers an id outside _rtt/_wet (measured: native_selector_cannot_offer_2016).'},
      zeroDamage:{byId:copyObj(ST.zeroById),unconfirmedById:copyObj(ST.unconfirmedById),
        note:'Both counters share one reset boundary (target change), so they are read as a pair. byId[id]>0 means the cast reached the server and missed; unconfirmedById[id]>byId[id] means that many casts were never processed at all.'},
      thHitGap:{gapsMs:gapsMs(),count:ST.thHitAt.length,attemptBudget:thAttemptBudget(),seen:ST.thSeen,landed:ST.thLanded,
        note:'gapsMs is between damage numbers, not casts: one Tuyet Hoc cast can land the normal number plus the huixin/shens components 0..400 ms apart, so a 0-1 ms gap is one cast. seen/landed count casts only (expired vs uniquely matched); landed is independent of tqFive, so attemptBudget survives flag flips and stage changes.'},
      nativeCombat:{
        dispatch:{observed:!!dispatch.actor,calls:dispatch.calls,signals:dispatch.signals,silent:dispatch.silent,silentStreak:dispatch.silentStreak,recent:copyList(dispatch.recent)},
        targetId:identity(combat?.target),trackedTargetId:identity(ST.target),internalTargetId:identity(combat?._wft),
        selectorOwned:role().s?._f7t===ST.s?.fn,
        combatOwned:combat?.combat===ST.c?.fn||combat?.combat?.__KVPV_GUARD_PARENT===ST.c?.fn,
        cooldown,animationPlaying:animating
      },
      nativeGate:{blockedBy:[...(cooldown===true?['cooldown']:[]),...(animating?['animation']:[])],cooldown,animationPlaying:animating,lastReason:ST.lastReason},
      interleaved:{
        enabled:tqFive?.active()||mixed.enabled,basicClientWaitMs:tqFive?.active()?tqFive.wait():mixed.basicPaceMs,
        basicSuspended:mixed.suspended,basicUnconfirmed:mixed.unconfirmed,nativeAnimationGate:true,scanMs:CFG.scanMs,askGapMs:askGap(),
        nextPreferred:mixed.wantBasic?'basic':'tuyet_hoc',basicAttempts:mixed.attempts,basicConfirmedHits:mixed.hits,
        confirmedHitTailRelease:true,basicTailReleases:ST.basicTailReleases,basicMatchedDamage:mixed.damage,
        examples:copyRows(mixed.examples)
      },
      burst:{
        enabled:burst.enabled,experimental:true,minBatchGapMs:Math.max(100,CFG.scanMs),maxSkillsPerBatch:8,
        resultWaitScope:'per_skill',nativeRows:tuyetHocRows,lastPass:burst.lastPass?{...burst.lastPass,readyIds:burst.lastPass.readyIds?.slice(),attempted:burst.lastPass.attempted?.slice(),selectorRejected:burst.lastPass.selectorRejected?.slice(),confirmed:burst.lastPass.confirmed?.slice()}:null,
        // Shallow copies with sliced arrays instead of a JSON round-trip
        // of up to 30 batch groups on every report() call.
        batches:copyBatches(burst.history),
        note:'Client calls in one JS turn; matched damage is required for each skill. Not guaranteed simultaneous server execution. Native per-skill readiness is preserved.'
      },
      performance:metrics?.report()??null,build:__getKVPV20()?.build??null,
      controllerBuild:typeof __KVPV_V1_BUILD==='undefined'?null:__KVPV_V1_BUILD,
      ...status(false),history:copyList(ST.history),scope:scopeStatus()??null,
      interpretation:'attempts are client combat calls; only matched damage confirms a hit. Unconfirmed does not prove a server range limit.'
    };
  }
__esmLocal319=report;


  

  function setDistance(value){const far=farRingBoss(),melee=far&&farStandoffOff(),d=far?(melee?FAR_MELEE_GOAL:farGoalForCurrent()):Number(value);if(!Number.isFinite(d)||d<=(melee?0:280)||d>600)throw Error('Distance must be in (280,600]');

    __getKVPV7()?.setTrialRange?.(far&&!melee?d+TQ_CAST_BAND:far?farRingMax():d+10);CFG.goal=d;CFG.min=far?farRingMin():d===300?295:d>300?300:280;CFG.max=far?farRingMax():d+10;

    ST.lastMove=-Infinity;ST.moveGoal=null;ST.positioning=true;if(ST.running)tick();return status(false);}
__esmLocal325=setDistance;


  

  function performance(){const p=metrics?.report()??null;console.table(p?.current?.skills??[]);console.log(TAG,p);return p;}
__esmLocal326=performance;

  function bossInfo(show=true){
    const read=__captureESMFunction((__esmLocal328=(fn=>{try{return fn()??null;}catch{return null;}})),"read");
    const snapshot=__captureESMFunction((__esmLocal329=(value=>read(__captureESMFunction((__esmLocal330=(()=>JSON.parse(JSON.stringify(value)))),"")))),"snapshot");
    const raw=row=>{if(!Array.isArray(row))return null;
      const out=[],n=Math.min(row.length,24);
      for(let j=0;j<n;j++){const v=row[j];
        out.push(v===null||typeof v==='string'||typeof v==='number'||typeof v==='boolean'?v:null);}
      return out;};
    const r=read(__captureESMFunction((__esmLocal333=(()=>role())),"")),boss=r?.c?.target,bossId=identity(boss),occ=Number(prop(boss,'occ'));
    const nativeBoss=read(__captureESMFunction((__esmLocal334=(()=>W._ft?._tY?.ins?.isBoss?.(occ))),""));
    if(!boss||boss.isValid===false||!bossId||Number(prop(boss,'type'))!==1||![true,1].includes(nativeBoss)){
      const result={at:Date.now(),available:false,reason:'no_selected_native_boss'};
      if(show)console.log('[Boss]',result);return result;
    }
    const cfg=read(__captureESMFunction((__esmLocal335=(()=>W._ft?._tY?.ins?.getCfgById?.(occ))),""));
    const bc=read(__captureESMFunction((__esmLocal336=(()=>boss.getComponent?.(Combat))),"")),selector=read(__captureESMFunction((__esmLocal337=(()=>boss.getComponent?.(Skill))),""));
    const cast=read(__captureESMFunction((__esmLocal338=(()=>__getKVPV12()?.status?.(false))),"")),impact=read(__captureESMFunction((__esmLocal339=(()=>__getKVPV11()?.status?.(false))),""));
    const castModel=String(cast?.bossId??'')===bossId?cast:null;
    const impactModel=String(impact?.selectedBoss??'')===bossId?impact:null;
    const rows=headList(concatRows(selector?._rtt,selector?._wet),64);
    const trained=Array.isArray(castModel?.trained)?castModel.trained:[];
    const ids=[];{const seen=new Set();
      const add=id=>{if(Number.isSafeInteger(id)&&id>0&&!seen.has(id)&&ids.length<32){seen.add(id);ids.push(id);}};
      for(const row of rows)add(Number(row?.[0]));
      for(const row of trained)add(Number(row.skillId));
      add(Number(castModel?.pending?.skillId));}
    const skills=[];
    for(const skillId of ids){
      const live=read(()=>bc?._mvt?.(skillId)),fallback=live?null:read(()=>W._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(skillId,1)),config=live??fallback;
      const nativeRows=[];for(const row of rows)if(Number(row?.[0])===skillId)nativeRows.push(raw(row));
      let trainedRow=null;for(const row of trained)if(Number(row.skillId)===skillId){trainedRow=row;break;}
      skills.push({skillId,name:typeof config?.[2]==='string'?config[2]:null,configSource:live?'boss_native_config':fallback?'level_1_fallback_not_confirmed_boss_level':'unavailable',nativeRows,configRaw:raw(config),observedCastToDamageMs:snapshot(trainedRow?.castToImpactMs??[])});}
    const hp=snapshot(prop(boss,'hp')),hpNow=Array.isArray(hp)?Number(hp[0]):NaN,hpMax=Array.isArray(hp)?Number(hp[1]):NaN;
    const result=snapshot({version:1,at:Date.now(),available:true,actor:actorId,bossId,occ,name:prop(boss,'name'),scene:scene(),hp,hpPct:Number.isFinite(hpNow)&&Number.isFinite(hpMax)&&hpMax>0?100*hpNow/hpMax:null,distance:radius(r.a,boss),nativeBossRange:Number.isFinite(Number(cfg?.[3]))&&Number(cfg?.[3])>0?Number(cfg[3]):null,bossConfigRaw:raw(cfg),bossAnimationPlaying:read(__captureESMFunction((__esmLocal348=(()=>bc?._jh?.isPlaying)),"")),skills,existingCastModel:castModel,existingImpactModel:impactModel,limits:'Read-only snapshot using existing observations. No new timers or combat hooks. Configured range is not a guaranteed dodge boundary; static config is not cast windup. Missing skills/signals remain unknown.'});
    if(show){console.table([{name:result.name,bossId,occ,hpPct:result.hpPct,distance:result.distance,nativeBossRange:result.nativeBossRange}]);console.table(result.skills);console.log('[Boss]',result);}return result;
  }
__esmLocal327=bossInfo;

  function dps(show=true){const p=metrics?.report()??null;
    if(p){const boss=bossInfo(false);p.bossInfo=boss;p.skill1008=skill1008Info(false);
      p.bossMatchesEncounter=!!boss.available&&String(p.current?.bossId??'')===boss.bossId;}
    if(show){if(p?.current){
      const groupRows=[];for(const group in p.current.groups)groupRows.push({group,...p.current.groups[group]});
      console.table(groupRows);
      const skillRows=[];for(const r of p.current.skills)skillRows.push({id:r.id,group:r.group,hits:r.hits,matchedDamage:r.matchedDamage,matchedDps:r.matchedDps,rolling10sMatchedDps:r.rolling10sMatchedDps,averageMatchedDamage:r.averageMatchedDamage,animationWaitMs:r.animationWaitMs,animationWaitAverageMs:r.animationWaitAverageMs,animationWaitMaxMs:r.animationWaitMaxMs,unconfirmed:r.unconfirmed});
      console.table(skillRows);}
      console.log('[DPS matched]',p);}
    return p;}
__esmLocal349=dps;


  function setBurst(enabled=true){burst.enabled=!!enabled;return {enabled:burst.enabled};}
__esmLocal352=setBurst;


  function setInterleaved(enabled=true,distance=302){const was=mixed.enabled,on=!!enabled;
    mixed.enabled=on;
    // KVPV_SKILL_PACKAGE.applyToScope() re-asserts this on every map handoff and
    // on every far-ring recovery. Resetting the pending basic preference
    // unconditionally threw away the basic that was about to fire, so the first
    // cast after each recovery could never be a basic - the same non-idempotent
    // setter bug that pinned hitRotate. Only a real state change may reset the
    // cycle.
    if(on!==was){mixed.wantBasic=false;mixed.suspended=false;mixed.unconfirmed=0;}

    if(mixed.enabled){burst.enabled=false;setDistance(distance);}

    return {enabled:mixed.enabled,distance:CFG.goal,burst:burst.enabled};}
__esmLocal354=setInterleaved;


  function setBasicPace(value=1){if(value===null){mixed.basicPaceMs=null;mixed.ready.clear();return {enabled:false};}

    const n=Number(value);if(!Number.isFinite(n)||n<0||n>1000)throw Error('Basic client wait must be 0..1000 ms');

    mixed.basicPaceMs=n;mixed.ready.clear();return {enabled:true,clientWaitMs:n,nativeAnimationGate:true};}
__esmLocal355=setBasicPace;

  // Basic ask cadence and the refused-cast backoff. askMs only removes our own
  // delay before the next ask; native cooldown/animation/server still gate the
  // cast. holdMs is how long a refused basic sits out before it is offered
  // again, and it is 0 (off) by default; setBasicRetry({holdMs:1000}) opts in.
  function setBasicRetry(config={}){
    if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Basic retry config must be an object');
    if(config.askMs!==undefined){
      const n=Number(config.askMs);
      if(!Number.isFinite(n)||n<1||n>5000)throw Error('Basic ask gap must be 1..5000 ms');
      CFG.basicAskMs=n;
    }
    if(config.holdMs!==undefined){
      const n=Number(config.holdMs);
      if(!Number.isFinite(n)||n<0||n>60000)throw Error('Basic retry hold must be 0..60000 ms');
      CFG.basicRetryMs=n;if(n===0)basicRetry.hold.clear();
    }
    // Cap on the Tuyet Hoc pose wait. 0 disables the wait entirely (the old
    // 400ms thHold still applies); the native cooldown gate is never touched.
    if(config.animMaxMs!==undefined){
      const n=Number(config.animMaxMs);
      if(!Number.isFinite(n)||n<0||n>10000)throw Error('TH animation wait cap must be 0..10000 ms');
      CFG.thAnimMaxMs=n;if(n===0)thAnimClear();
    }
    return {askMs:CFG.basicAskMs,holdMs:CFG.basicRetryMs,animMaxMs:CFG.thAnimMaxMs,fails:basicRetry.fails,skips:basicRetry.skips,held:heldIds(),nativeCooldownPreserved:true};
  }

  // How long a momentarily missing target may hold the session open before the
  // controller tears it down. 0 restores the old first-tick teardown.
  function setTargetGrace(ms=1500){
    const n=Number(ms);
    if(!Number.isFinite(n)||n<0||n>10000)throw Error('Target grace must be 0..10000 ms');
    CFG.targetGraceMs=n;if(n===0){ST.targetLostAt=0;ST.graceUntil=0;}
    return {graceMs:CFG.targetGraceMs,hits:ST.targetGraceHits};
  }

  // How often the strongest measured basic takes the head of the basic walk.
  // 1 = every ask (damage-max), N = one slot in N, 0 = plain round-robin.
  // basicFairEvery reserves one ask in N for the second-ranked basic, so the
  // rotation never collapses onto a single skill.
  function setBasicBias(every=1){
    const n=Number(every);
    if(!Number.isFinite(n)||n<0||n>20||!Number.isInteger(n))throw Error('Basic bias must be an integer 0..20');
    CFG.basicBiasEvery=n;ST.basicBiasSlot=0;
    return {biasEvery:CFG.basicBiasEvery,fairEvery:CFG.basicFairEvery,biasedPicks:Number(ST.dominantBasicPicks)||0,roundRobin:n===0};
  }
  function setBasicFair(every=6){
    const n=Number(every);
    if(!Number.isFinite(n)||n<0||n>64||!Number.isInteger(n))throw Error('Basic fair slot must be an integer 0..64');
    CFG.basicFairEvery=n;ST.basicBiasSlot=0;
    return {biasEvery:CFG.basicBiasEvery,fairEvery:CFG.basicFairEvery,fairPicks:ST.fairBasicPicks??0};
  }
  // Rotate in native row order (like the tool is off) instead of re-sorting the
  // ready basics by measured damage.
  function setBasicNativeOrder(enabled=true){
    CFG.basicNativeOrder=enabled!==false;
    return {basicNativeOrder:CFG.basicNativeOrder};
  }
  // How long the sweep answers with the same pending id before it asks again.
  // Lower = more asks per second, floor 0.
  function setAskDedupe(ms=10){
    const n=Number(ms);
    if(!Number.isFinite(n)||n<0||n>500||!Number.isInteger(n))throw Error('Ask dedupe must be an integer 0..500');
    CFG.askDedupeMs=n;
    return {askDedupeMs:CFG.askDedupeMs};
  }



  function setAfterTHWait(value=1){if(!Number.isFinite(value)||value<0||value>1000)throw Error('TH wait must be 0..1000 ms');CFG.afterTHWaitMs=value;return value;}
__esmLocal357=setAfterTHWait;

  function setTianQuanTHPace(value=10){const n=Number(value);if(!Number.isFinite(n)||n<1||n>1000)throw Error('TH pace must be 1..1000 ms');CFG.tqThPaceMs=n;return {paceMs:n,nativeCooldownPreserved:true};}

  // Which lane owns a far-tower slot. Deliberately independent of
  // setTuyetHocPriority(): the startup path calls that one with true, so
  // coupling the two silently turned the weave off (measured towerBasicFirst
  // false while skillPriority was tuyet_hoc_first). Default is the Tuyet Hoc
  // weave (user order 2026-12-08): three basics, then one Tuyet Hoc, so the
  // ults keep taking slots instead of waiting for an all-cooldown window.
  // setTowerBasicFirst(true) switches back to basic-first; that profile
  // measured one Tuyet Hoc attempt at ~0.84e9 against ~5.12e9 for a basic 8005
  // attempt, so it is the cheaper-DPS fallback, not the default.
  function setTowerBasicFirst(enabled=true){
    CFG.towerBasicFirst=enabled!==false;
    ST.tqWeaveTuyet=false;
    return {towerBasicFirst:CFG.towerBasicFirst,thBasicFirstSkips:ST.thBasicFirstSkips??0};
  }

  // Console-tunable far-ring ask floor. Native cooldown, lane claims and the
  // shared non-far 50ms default are untouched; tick() reschedules the scan
  // timer on the next tick when this changes.
  function setFarAskGap(value=30){const n=Number(value);
    if(!Number.isFinite(n)||n<8||n>5000)throw Error('Far-ring ask gap must be 8..5000 ms');
    W.KVPV_FAR_ASK_GAP_MS=n;
    return {farAskGapMs:n,effectiveMs:effectiveScanMs(),nativeCooldownPreserved:true};}

  // Priority mode is only a scheduling preference. Native cooldown, animation,
  // target and server confirmation still decide whether a Tuyệt Học lands.
  function setTuyetHocPriority(enabled=true,paceMs=CFG.tqThPaceMs){
    const on=enabled===true;
    if(on)setTianQuanTHPace(paceMs);
    skillPriority=on?'tuyet_hoc_first':'interleaved';
    CFG.afterTHWaitMs=0;CFG.clientPaceMs=0;
    mixed.hitQuota=null;mixed.wantBasic=true;
    return {enabled:on,paceMs:CFG.tqThPaceMs,skillPriority,afterTHWaitMs:CFG.afterTHWaitMs,nativeCooldownPreserved:true};
  }

  // One Tuyet Hoc, then the whole basic block, then the next Tuyet Hoc, and so
  // on. Scheduling preference only: native cooldown, range, animation gate and
  // server ACK still decide whether a cast lands, and a phase with nothing
  // ready falls through to the other kind so the rotation never idles the actor.
  function setHitRotate(enabled=true){
    // Idempotent on purpose: KVPV_SKILL_PACKAGE.applyToScope() re-applies the
    // package on every recovery tick, and resetting the phase there would pin
    // the actor in the Tuyet Hoc half of the rotation forever.
    const was=hitRotate.enabled;
    hitRotate.enabled=enabled===true;
    if(hitRotate.enabled!==was||!hitRotate.enabled){
      hitRotate.phase='th';hitRotate.basicAt=0;hitRotate.lastAdvance=null;
    }
    return {enabled:hitRotate.enabled,phase:hitRotate.phase,basicAt:hitRotate.basicAt,blockSize:basicRotation().length,hits:hitRotate.hits,switches:hitRotate.switches,thCasts:hitRotate.thCasts,basicCasts:hitRotate.basicCasts,fallbacks:hitRotate.fallbacks};
  }

  // Re-enable only for a deliberate cooldown-compression experiment. Off keeps
  // the client's own due timestamp for every basic row.
  function setCooldownForce(enabled=false){
    cooldownForce.enabled=enabled===true;
    mixed.ready.clear();
    return {enabled:cooldownForce.enabled,basicTrial:cooldownForce.enabled&&(tqFive?.active()||mixed.enabled)&&(tqFive?.active()?tqFive.wait():mixed.basicPaceMs)!==null,nativeCooldown:true};
  }




  function releaseOutsideScope(){if((__getKVPV4()??__getKVPV17())?.inside?.()!==false)return false;

    if(!ST.s&&!ST.c&&!ST.target&&!ST.movement.length)return true;

    if(ST.c&&ST.c.obj?.combat?.__KVPV_GUARD_PARENT===ST.c.fn)__getKVPV5()?.stop?.('Leave far-map hook ownership');

    unbind();unlisten();ST.moveGoal=null;
    ST.centerTap.active=false;ST.centerTap.phase='idle';ST.centerTap.key=null;ST.centerTap.pos=null;ST.centerTap.probe=false;return true;

  }
__esmLocal361=releaseOutsideScope;



  // 1 restores native visuals. 9/30/99 reduce only Tuyet Hoc visual duration.
  // On-demand intelligence report only; never called on the 1ms combat loop.
  function tianQuan4100Diagnosis(show=true){
    const current=metrics?.report()?.current??null,pilot=pilot4100Status(),
      states=current?.timeMs??{},elapsedMs=current?.elapsedMs??null;
    const rows=[];
    for(const reason in states){const ms=states[reason];
      rows.push({reason,ms,pct:elapsedMs>0?+(ms/elapsedMs*100).toFixed(1):null});}
    rows.sort((a,b)=>b.ms-a.ms);
    const relevant=current?.skills??[],basic=[],th=[];
    for(const r of relevant){if(r.group==='basic')basic.push(r);
      else if(r.group==='tuyetHoc')th.push(r);}
    const groupInfo=rows=>{
      let casts=0,directHits=0,unconfirmed=0,directDamage=0;
      for(const r of rows){casts+=r.attempts;directHits+=r.hits;unconfirmed+=r.unconfirmed;directDamage+=r.matchedDamage;}
      return {casts,directHits,unconfirmed,directDamage};
    };
    const recommendations=[];
    const spent=__captureESMFunction((__esmLocal373=(key=>Number(states[key]||0))),"spent");
    if(spent('positioning')>0.2*Number(elapsedMs||0))
      recommendations.push('Positioning is costly: inspect moving Boss/orbit/retries before changing damage rotation.');
    if(spent('waiting_native_animation')>0.2*Number(elapsedMs||0))
      recommendations.push('Native animation gate dominates: inspect animationWaitMs, never assume client visual speed reduces server cooldown.');
    if(spent('native_cooldown')+spent('waiting_native_cooldown')>0.2*Number(elapsedMs||0))
      recommendations.push('Native cooldown dominates: prioritize higher confirmed damage on ready skills; 1ms polling cannot shorten server cooldown.');
    if(spent('skill_readiness')+spent('waiting_ready_tuyet_hoc')>0.2*Number(elapsedMs||0))
      recommendations.push('Skill readiness dominates: inspect verified TH range and client/native pending casts.');
    if(pilot.phase==='chosen')
      recommendations.push('Boss HP A/B selected '+pilot.selectedMode+'; improvement is observed, not guaranteed on the next Boss.');
    if(!recommendations.length)
      recommendations.push('Need more confirmed Boss-HP and cast-hit observations before choosing a safe acceleration.');
    const out={stage:Number(W._Ba?._Co?._Mo?.ins?.curLv)||null,scope:scopeStatus()?.kind??null,
      distance:radius(role().a,role().c?.target),configuredBossRange:bossRange(),
      elapsedMs,topTimeCosts:headList(rows,8),directMatchedDps:current?.summary?.matchedDps??null,
      rolling10sMatchedDps:current?.summary?.rolling10sMatchedDps??null,
      skillGroups:{basic:groupInfo(basic),tuyetHoc:groupInfo(th)},
      dpsPilot:pilot,recommendations,
      warning:'Client matched-hit DPS omits some damage sources; Boss HP drops can include companions/other players. No server speed guarantee.'};
    if(show){console.table(out.topTimeCosts);console.table(out.skillGroups);console.log('[La Phong 4100]',out);}return out;
  }
__esmLocal363=tianQuan4100Diagnosis;

  function setTianQuan4100Pilot(enabled=true){pilot4100.enabled=enabled===true;
    if(pilot4100.enabled)basicSolo4100.enabled=false;
    resetPilot4100();return pilot4100Status();}
__esmLocal374=setTianQuan4100Pilot;

  function setTianQuanLuoFeng(enabled=true){
    luoFeng.enabled=!!enabled;
    if(enabled)cosmic.enabled=true;else resetApexRhythm();
    return {enabled:luoFeng.enabled,inheritedCosmic:cosmic.enabled,nativeCooldownUnchanged:true};
  }
__esmLocal375=setTianQuanLuoFeng;

  function setTianQuanCosmic(enabled=true){cosmic.enabled=!!enabled;}
__esmLocal376=setTianQuanCosmic;

  function setTianQuanIdleFill(enabled=true){
    tqIdleFill.enabled=enabled===true;
    return {enabled:tqIdleFill.enabled,minRepeatMs:tqIdleFill.minRepeatMs,
      maxPendingPerTH:tqIdleFill.maxPendingPerTH,scope:STAGE_KIND,nativeOnly:true};
  }
__esmLocal377=setTianQuanIdleFill;

  function setTianQuanTHGapBasics(enabled=true,windowMs=1200){
    if(!Number.isInteger(windowMs)||windowMs<100||windowMs>2000)throw Error('TH gap window must be 100..2000ms');
    thGap.enabled=!!enabled;thGap.windowMs=windowMs;if(!thGap.enabled)resetThGap();
    return {enabled:thGap.enabled,windowMs:thGap.windowMs,nativeReadyOnly:true,perTHLimit:1};
  }
__esmLocal378=setTianQuanTHGapBasics;

  function setTianQuanTuyetHocVisualSpeed(factor=99){
    if(![1,9,30,99,99999].includes(factor))throw Error('TH visual speed must be 1, 9, 30, 99 or 99999');
    CFG.tqTuyetHocVisualSpeed=factor;
    if(factor===1)restoreSpeedClips();
  }
__esmLocal379=setTianQuanTuyetHocVisualSpeed;

  function setTianQuanBasicVisualSpeed(factor=1){
    if(![1,9,30,99,9999,99999].includes(factor))throw Error('TQ basic visual speed must be 1, 9, 30, 99, 9999 or 99999');
    CFG.tqBasicVisualSpeed=factor;
    if(factor===1)restoreSpeedClips();
  }
__esmLocal380=setTianQuanBasicVisualSpeed;

  function setTianQuanVisualSpeed(factor=9999){
    if(![1,9,30,99,9999,99999].includes(factor))throw Error('Unsupported visual speed');
    if(factor===9999||factor===99999){
      CFG.tqTuyetHocVisualSpeed=factor;
    }else setTianQuanTuyetHocVisualSpeed(factor);
    setTianQuanBasicVisualSpeed(factor);
  }
__esmLocal381=setTianQuanVisualSpeed;

  function setBasicAnimationSpeed(factor=1){CFG.basicAnimationSpeed=factor;return {factor};}
__esmLocal382=setBasicAnimationSpeed;


  function setTianQuanFiveBasics(enabled=true,wait=10){if(!tqFive)return {enabled:false,available:false,reason:'five_basics_profile_not_loaded'};const out=tqFive.configure(enabled,wait);mixed.ready.clear();mixed.rotationCursor=0;if(ST.timer!==null)restartScanTimer();return out;}
__esmLocal383=setTianQuanFiveBasics;

  function setTianQuanTuyetHoc(enabled=true){if(!tqFive)return {enabled:false,available:false,reason:'five_basics_profile_not_loaded'};return tqFive.setTuyetHoc(enabled);}
__esmLocal386=setTianQuanTuyetHoc;

  function confirmedSkillCount(){let n=0;const occ=stageOcc();
    for(const x of skillNames())if(verified(occ,x.id))n++;return n;}
  const api={configureCombo,comboStatus,configureTowerJump,towerJumpStatus,configureCloakIllusion,cloakIllusionStatus,configureNativeCooldown,nativeCooldownStatus,configureDamageFirst,damageFirstStatus,setLocalLogAutoClear,tianQuan4100Diagnosis,setTianQuanTuyetHocVisualSpeed,setTianQuanBasicVisualSpeed,setTianQuanVisualSpeed,setTianQuanTuyetHoc,setTianQuanTHPace,setFarAskGap,setTuyetHocPriority,setTowerBasicFirst,setHitRotate,setCooldownForce,setBasicRetry,setTargetGrace,setBasicBias,setBasicFair,setAskDedupe,setBasicNativeOrder,hpGateDecide,hpGateConfig,setTianQuanMpackExtras,setTianQuanFiveBasics,setBasicAnimationSpeed,atTqGoal:tqAtGoal,atTqCast:tqCastBand,isBasicOnly:__captureESMFunction((__esmLocal393=(()=>tqFive?.active()?(basicSolo4100Active()||!tqFive.allowsTuyetHoc()):CFG.basicOnly)),"isBasicOnly"),releaseOutsideScope,setClientPace,setScanInterval,setConfirmedTailCut,setAfterTHWait,setBasicPace,setInterleaved,setBurst,performance,dps,bossInfo,skill1008Info,version:'1.0.0',start,stop,status,contextDiag,report,statusLite:()=>({running:ST.running,enabled:ST.running,reason:ST.lastReason||null,lastReason:ST.lastReason||null,castBlock:ST.castBlock||null,blockedBy:ST.blockedBy||null,
      // Package-drift fields (50-companion-combat checks every 2s): reading
      // them must not build the full status telemetry tree.
      confirmedBasicTailCut:confirmedTailCut,basicBiasEvery:CFG.basicBiasEvery,basicFairEvery:CFG.basicFairEvery,
      askDedupeMs:CFG.askDedupeMs,basicAskMs:CFG.basicAskMs,basicNativeOrder:CFG.basicNativeOrder!==false,
      skillPriority,tqThPaceMs:CFG.tqThPaceMs,tqTuyetHocVisualSpeed:CFG.tqTuyetHocVisualSpeed,
      tqBasicVisualSpeed:CFG.tqBasicVisualSpeed,hitRotate:{enabled:hitRotate.enabled},
      tianQuanFiveBasics:tqFive?.report()??null,
      basicAnimationSpeed:CFG.basicAnimationSpeed,fastCasts:ST.fastCasts,
      castAttempts:ST.castAttempts,
      confirmedSkillCount:confirmedSkillCount(),
      centreTap:{active:ST.centerTap?.active===true},
      lastBossPos:ST.lastBossPos?copyObj(ST.lastBossPos):null}),setDistance,repairPolling,recoverFarRing,sync:tick,export:__captureESMFunction((__esmLocal394=(()=>JSON.stringify(report(),null,2))),"export"),history:__captureESMFunction((__esmLocal395=(()=>copyList(ST.history))),"history")};

  ensureScanMates();
  W.KVPV_SKILL_PACKAGE_PLAYER=api;

  console?.info?.(TAG,'READY/OFF. START: KVPV_MODE.start("BOSS_SKILL_SCAN") then KVPV_MODE.start("BOSS_SKILL")');

})),""))();


}
export {getKVPV_SKILL_PACKAGE_PLAYER} from '../api.mjs';
export {getKVPV_TQ_BASIC_PROFILE} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SKILL_PACKAGE_PLAYER(){return globalThis.KVPV_SKILL_PACKAGE_PLAYER;},
  get KVPV_TQ_BASIC_PROFILE(){return globalThis.KVPV_TQ_BASIC_PROFILE;},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalThis.KVPV_TQ_SINGLE_STRONGEST_TH;},
});