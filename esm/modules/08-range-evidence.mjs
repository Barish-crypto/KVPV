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
 * Owns: bộ Skill Package — sweep/cast skill, giữ vòng 310, centre-tap sau khi boss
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
 * Mục lục theo tên hàm (không phụ thuộc số dòng):
 *   [1] helper runtime nhỏ   [2] hàm thuần xuất khẩu   [3] CFG & hằng số vòng 310
 *   [4] ST (trạng thái)      [5] hook native bind/unbind [6] stallWatchdog
 *   [7] tick                 [8] status/statusImpl     [9] recoverFarRing/centreTapTick/stop
 *   [10] API KVPV_SKILL_PACKAGE_PLAYER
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
const PLAYER_BASIC_IDS=freezeObj([...SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,8006]);
const PLAYER_BASIC_SET=newSet(PLAYER_BASIC_IDS);
const BOSS_ZERO_MS_BASIC_IDS=SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS;
globalThis.KVPV_SKILL_CATALOG=SKILL_CATALOG_API;
// 30s boss burst: reorder only already-ready, variety-safe active rows by the
// client's direct damage multiplier. The native selector still validates range,
// target and cooldown; this never calls a proc row or rewrites a cooldown.
/* ---- [1] Helper runtime nhỏ (tránh cấp phát trong hot path) ---- */
function rankMapOf(order){const rank=newMap();
  if(isArr(order))for(let index=0;index<lenOf(order);index++){
    const n=numOf(order[index]);if(!hasIn(rank,n))setIn(rank,n,index);}
  return rank;}
function isArr(v){return Array.isArray(v);}
function isIterable(v){return !!v&&typeof v[Symbol.iterator]==='function';}
function isPrimitive(v){return v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean';}
function typeOf(v){return typeof v;}
function boolOf(v){return !!v;}
function strRaw(v){return String(v);}
function numOf(v){return Number(v);}
function nextVal(it){return it.next().value;}
function setTimer(fn,ms){return setInterval(fn,ms);}
function setOnce(fn,ms){return setTimeout(fn,ms);}
function globalGet(k){return globalThis[k];}
function isMap(v){return v instanceof Map;}
function valuesOf(m){return m.values();}
function keysOf(m){return m.keys();}
function sortBy(list,cmp){return list.sort(cmp);}
function startsStr(v,pre){return v.startsWith(pre);}
function includesStr(v,sub){return v.includes(sub);}
function normName(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function trimStr(v){return v.trim();}
function fnText(fn){return Function.prototype.toString.call(fn);}
function applyFn(fn,self,args){return fn.apply(self,args);}
function nullObj(){return Object.create(null);}
function protoOf(o){return Object.getPrototypeOf(o);}
function descOf(o,k){return Object.getOwnPropertyDescriptor(o,k);}
function defineProp(o,k,d){Object.defineProperty(o,k,d);}
function hasOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
function lenOf(v){return v.length;}
function sizeOf(m){return m.size;}
function clearMap(m){m.clear();}
function deleteFrom(m,k){m.delete(k);}
function setIn(m,k,v){m.set(k,v);}
function getFrom(m,k){return m.get(k);}
function hasIn(set,v){return set.has(v);}
function isFiniteNum(v){return Number.isFinite(v);}
function isInt(v){return Number.isInteger(v);}
function isSafeInt(v){return Number.isSafeInteger(v);}
function newMap(v){return new Map(v);}
function newSet(v){return new Set(v);}
function freezeObj(v){return Object.freeze(v);}
/* ---- [2] Hàm thuần xuất khẩu (boss burst order) ---- */
export function bossBurstActiveOrder(ids,order,damageOf){
  const rank=rankMapOf(order);
  const unique=[],seen=newSet();
  for(const value of isArr(ids)?ids:[]){
    const id=numOf(value);
    if(isSafeInt(id)&&id>0&&!hasIn(seen,id)){addToSet(seen,id);pushTo(unique,id);}
  }
  return unique.sort((a,b)=>{
    const da=num0(damageOf?.(a)),db=num0(damageOf?.(b));
    if(da!==db)return db-da;
    return (getFrom(rank,a)??1e6)-(getFrom(rank,b)??1e6)||a-b;
  });
}

// Client skill config names 8006 "Nhân vật nhảy tấn công". It is the only
// basic-range jump/sprint skill in this kit, so every combo may offer it but
// must route it through the existing 310-ring gap-retreat gate.
const JUMP_SKILL_IDS=freezeObj([8006]);
const JUMP_SKILL_SET=newSet(JUMP_SKILL_IDS);
// Verified in configs_yuenan.mpacks: 3021/3031/3061 are passive type-4 Thanh Trang
// effects. 3022/3032 are their type-1, 0ms, variety-2 child rows ("-Chu Dong"),
// created only when the passive procs on an attack. Native mode may display them,
// but combat() opens panel 724 for variety 2, so they are never manual combo casts.
const HOLY_RELIC_PROC=freezeObj({
  parentIds:freezeObj([3021,3031,3061]),
  childIds:freezeObj([3022,3032]),
  childVariety:2,
  excludedFromCombo:true,
  nativeMayDisplay:true,
  reason:'Thánh Trang là nội tại theo đòn đánh; 3022/3032 là skill con variety 2 do client mở panel, không phải chiêu đánh tay.'
});
// Native mode is the fallback order when no verified damage evidence exists.
// The client sorts _rtt by descending skill id and cycles _wet only after that.
const COMBO_SOURCES=freezeObj(['native','custom']);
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
  if(fn.name!==name)defineProp(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!hasOwn(owner,key))owner=protoOf(owner);
  if(owner===null)return undefined;
  const descriptor=descOf(owner,key);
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

  const W=window,TAG='[Skill Package V12.9.6]',actorId=strRaw(W.__KVPV_OWN_ACTOR_ID||'');

  __getKVPV1()?.release?.();

  try{__getKVPV10()?.stop?.('reload');}catch(_){__getKVPV20()?.diagnostics?.record(_);}

  const Skill=W._d?._Yct?._Eet,Combat=W._d?._Yct?._Het,Move=W._d?._Yct?._zet;

  if(!actorId||!Skill||!Combat||!Move){
    // Init race (own actor id / component keys not published yet) used to
    // return with no API installed and no retry: the always-on cast owner
    // stayed dead until a reload. Retry initialize on a bounded 1s timer;
    // a single pending retry is kept on window so loader calls cannot stack.
    console?.warn?.(TAG,'Chưa vào game-frame');
    if(W.__KVPV_08_INIT_RETRY==null&&isFn(W.setTimeout)){
      W.__KVPV_08_INIT_RETRY=setOnce(()=>{W.__KVPV_08_INIT_RETRY=null;initialize();},1000);
    }
    return;
  }

  

  // Shared Phu Van-style Skill Package config is the default on every in-game map:
  // basic-only off, mpack extras on, Tuyet Hoc allowed, client animation 99,
  // 1ms scan and interleaved basics/TH. The tower modules call the same setters
  // again (idempotent); tqFive.active() still gates the five-basics profile to
  // the three tower scopes, so other maps keep their native range/owner gates.
  /* ---- [3] Cấu hình & hằng số vòng 310 ---- */
  const CFG={min:310,max:310,goal:302,tolerance:5,scanMs:1,basicOnly:false,basicAnimationSpeed:99,tqBasicVisualSpeed:1,tqTuyetHocVisualSpeed:99,clientPaceMs:null,afterTHWaitMs:0,moveWaitMs:150,castTtlMs:3500,minCastConfirmations:2,paceMs:1,tqThPaceMs:1,basicAskMs:10,basicRetryMs:0,targetGraceMs:1500,basicBiasEvery:1,basicFairEvery:12,askDedupeMs:0,basicNativeOrder:true,thAnimGuardMs:400,thAnimMaxMs:2500,tailCutWindowMs:250,positionCastBypassMs:2500,commitWindowMs:120,stallMs:1500,stallRetryMs:1000,towerBasicFirst:false};
  // Abigail order 2026-12-16: all three far-ring scopes stand at exactly
  // 310. goal=min=max=310; this triple is only the standalone fallback for
  // the single source in 00-far-scope. Cast acceptance is separate below.
  const FAR_RING_GOAL=310,FAR_RING_MIN=310,FAR_RING_MAX=310;
  const FAR_SETTLE_EPSILON=0.5;
  const FAR_MELEE_GOAL=240,FAR_MELEE_MIN=220,FAR_MELEE_MAX=260;
  // The waypoint epsilon absorbs Math.hypot float noise. FAR_SETTLE_EPSILON
  // is the arrival deadband around the exact 310 waypoint.
  const TQ_GOAL_EPSILON=0.001;
  function tqAtGoal(d,goal=310){
    return isFiniteNum(d)&&isFiniteNum(goal)&&near(d,goal,TQ_GOAL_EPSILON);
  }
  // Standing and casting are separate: the waypoint/settle point is 310,
  // while cast acceptance allows the actor to keep firing during the short
  // correction back to 310. Cast band is 309.5..317 (goal+7): parked at
  // 310.5..317 a narrow goal+2 cap made castReady false and the recovering
  // cast died on native isValidRange (false at 310+), a hard freeze with a
  // live boss. Client accepts casts to ~320; keeper still pulls back to
  // exactly 310. The band must never be used as the movement settle condition.
  const TQ_CAST_BAND=7;
  function inRingCastBand(d,goal){return tqCastBand(d,goal);} // unified cast band 309.5..317
  function tqCastBand(d,goal=310){
    return isFiniteNum(d)&&isFiniteNum(goal)&&d>=goal-FAR_SETTLE_EPSILON&&d<=goal+TQ_CAST_BAND;
  }
  function atFarGoal(d,goal){return isFiniteNum(d)&&isFiniteNum(goal)&&near(d,goal,FAR_SETTLE_EPSILON);}
  // Move-once latch (Abigail 2026-12-26): arrive within 10 -> stand cast;
  // drift inside [goal-25,goal+15] on same target+map never nudges again.
  function ringLatched(d,goal){
   if(!isFiniteNum(d)||!isFiniteNum(goal)||!ST.target)return false;
   const map=numOf(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
   if(Math.abs(d-goal)<=10){ST.ringLatchTarget=ST.target;ST.ringLatchMap=map;ST.ringLatchGoal=goal;}
   if(ST.ringLatchTarget!==ST.target||ST.ringLatchMap!==map||ST.ringLatchGoal!==goal)return false;
   if(d<goal-25||d>goal+15)return false;
   ST.ringLatchHolds=(numOf(ST.ringLatchHolds)||0)+1;return true;
  }
  function resetRingRecovery(){
    ST.ringRecoveryAt=null;ST.ringRecoveryDistance=null;ST.ringRecoveryRetries=0;ST.ringRecoveryFrom=null;
  }
  // Temporary melee/dodge trial. Every far-ring gate reads the shared toggle
  // (or the raw flag in standalone mode) so no controller is left behind.
  function farStandoff(){return W.KVPV_FAR_STANDOFF;}
  function moveAttack(){return W.KVPV_MOVE_ATTACK;}
  function castVerify(){return W.KVPV_SKILL_CAST_VERIFY;}
  function thCooldownZero(){return W.KVPV_TH_COOLDOWN_ZERO===true;}
  function transformApi(){return W.KVPV_TRANSFORM10;}
  function playerAskAt(){return numOf(W.KVPV_PLAYER_ASK_AT??-Infinity);}
  function entryManual(){return W.KVPV_ENTRY_POLICY?.manual===true;}
  function eventHold(){return !!W.KVPV_EVENT_PRIORITY?.hold?.();}
  function moveOwning(){return W.KVPV_MOVE_ATTACK?.owning?.()===true;}
  function thPolicyApi(){return W.KVPV_TH_POLICY;}
  function comboPolicyApi(){return W.KVPV_COMBO_POLICY;}
  function skillPackage(){return W.KVPV_SKILL_PACKAGE;}
  function hookChain(){return W.KVPV_HOOK_CHAIN;}
  function botManager(){return W.KVPV_BOT_MANAGER;}
  function mapSweep(a,b,c){return numOf(W.KVPV_MAP_SKILL_SWEEP?.(a,b,c)??-1);}
  function sweepCommit(a,b){return W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(a,b)===true;}
  function farAskGapMs(){return numOf(W.KVPV_FAR_ASK_GAP_MS??10);}
  function maxCastsPerSec(){return W.KVPV_MAX_CASTS_PER_SEC;}
  function combatVisual(){return W.KVPV_COMBAT_VISUAL;}
  function tqScopeApi(){return W.KVPV_TQ_SCOPE;}
  function askOpen(){return W.KVPV_PLAYER_ASK_OPEN;}
  function setAskOpen(v){W.KVPV_PLAYER_ASK_OPEN=v;}
  function setPlayerAskAt(v){W.KVPV_PLAYER_ASK_AT=v;}
  function askGapCfg(){return numOf(W.KVPV_ASK_GAP_MS??25);}
  function hpGateOver(){return W.KVPV_HP_GATE;}
  function combatIns(){return W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins;}
  function actorDead(){return combatIns()?.isDead===true;}
  function liveActorId(){return strRaw(combatIns()?.actorId??'');}
  function tqModel(){return W._Ba?._Co?._Mo?.ins;}
  function skillCfgIns(){return W._ft?._nY?.ins;}
  function occCfgIns(){return W._ft?._tY?.ins;}
  function farStandoffOff(fs=farStandoff()){return (fs?.off??(W.__KVPV_FAR_STANDOFF_OFF===true))===true;}
  function farRingMin(){const fs=farStandoff();return numOf(fs?.min??(farStandoffOff(fs)?FAR_MELEE_MIN:FAR_RING_MIN));}
  function farRingMax(){const fs=farStandoff();return numOf(fs?.max??(farStandoffOff(fs)?FAR_MELEE_MAX:FAR_RING_MAX));}
  const FAR_RING_SCOPES=freezeObj(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
  function isFarRingKind(kind){const k=strOf(kind);
    return k==='THIEN'+'_QUAN'||k==='LINH'+'_LUNG'||k==='PHU'+'_VAN';}
  // FAR_SCOPE.status() was re-probed ~30x per tick through helpers;
  // 25ms memo keeps scope flips responsive while collapsing the probes.
  let scopeCacheAt=0,scopeCache=null;
  function scopeStatus(){const now=nowMs();
    if(scopeCache&&now-scopeCacheAt<25)return scopeCache;
    scopeCache=__getKVPV4()?.status?.()??null;scopeCacheAt=now;return scopeCache;}
  const askGap=(kind)=>{const n=askGapCfg();
    // Far-ring ask gap is authoritative so it can also be raised above the
    // shared value; the shared value still applies on every other map and in
    // KVPV_SKILL_PACING.status(), so existing profiles/dashboards keep meaning.
    const far=farAskGapMs();
    if(isFarRingKind(kind??scopeStatus()?.kind)&&
       isFiniteNum(far)&&far>=1&&far<=5000)return far;
    return isFiniteNum(n)&&n>=1&&n<=5000?n:50;};
  // Scanning faster than the shared ask gate only burns wakeups: the sweep
  // cannot ask again before askGap() anyway. Keep the configured scanMs as a
  // floor for compatibility but never schedule below the current ask gap, so
  // the visual governor's throttling also reduces timer pressure.
  // tick() reschedules when this value changes on far-ring entry/exit.
  // During a centre tap the in->out leg change must land immediately, not
  // one ask-gap later: poll at 1 ms only while the bounded tap is active.
  const effectiveScanMs=(kind)=>{
    const floor=num0(W.__KVPV_PERF_GOVERNOR?.scanFloorMs);
    // Centre tap: 1ms bypassed the governor entirely (1000 full combat
    // ticks/s). 4ms is still immediate for the leg change; under governor
    // pressure it stretches, capped at 25ms so the tap stays responsive.
    if(ST?.centerTap?.active===true)return maxNum(4,minNum(floor||4,25));
    // No live target outside far-ring: 100ms is plenty to notice a spawn;
    // the 10ms ask loop only burned main-thread while idle/farming gaps.
    const idle=!ST?.target&&!isFarRingKind(strOf(kind));
    return maxNum(maxNum(numOr(CFG.scanMs,1),askGap(kind)),maxNum(floor,idle?100:0));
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
    const n=numOf(maxCastsPerSec());
    if(isFiniteNum(n)&&n>=1&&n<=CAST_RATE_CEIL)return n;
    const now=nowMs();
    if(now-capAt<250)return capValue;
    capAt=now;
    capValue=isFarRingKind(scopeStatus()?.kind)?CAST_RATE_TOWER:CAST_RATE_OTHER;
    return capValue;
  };
  const castBudget={tokens:0,at:0,secAt:0,secCount:0,skips:0};
  function castBudgetOk(consume=true){
    const now=nowMs(),cap=castRateCap();
    if(!castBudget.at){castBudget.at=now;castBudget.tokens=cap;castBudget.secAt=now;castBudget.secCount=0;}
    const dt=nonNeg(now-castBudget.at);
    castBudget.at=now;
    castBudget.tokens=minNum(cap,castBudget.tokens+dt*cap/1000);
    // Sliding one-second guard: a token refill must never allow more than `cap`
    // dispatches in a wall-clock second, because that is the number the server
    // actually sees. The bucket alone would let a long idle refill burst.
    if(now-castBudget.secAt>=1000){castBudget.secAt=now;castBudget.secCount=0;}
    if(castBudget.secCount>=cap||castBudget.tokens<1){if(consume)castBudget.skips++;return false;}
    if(!consume)return true; // peek: budget is spent only on an actual ask
    castBudget.tokens-=1;castBudget.secCount++;
    return true;
  }
  const clearScanTimer=t=>(__getKVPV20()?.timers?.clearInterval??W.clearInterval)(t);
  const setScanTimer=(fn,ms)=>{const schedule=__getKVPV20()?.timers?.setInterval??W.setInterval;return isFn(schedule)?schedule(fn,ms):null;};
  const setAutoTimer=(fn,ms)=>(W.KVPV_V1?.timers?.setInterval||setTimer)(fn,ms);
  const clearAutoTimer=t=>(W.KVPV_V1?.timers?.clearInterval||clearInterval)(t);
  function restartScanTimer(kind){const ms=effectiveScanMs(kind);if(ST.timer!==null)clearScanTimer(ST.timer);ST.scheduledScanMs=ms;ST.timer=setScanTimer(tick,ms);return ms;}
  const STAGE_KIND='THIEN'+'_QUAN',TOWER_KIND='LINH'+'_LUNG',RUNE_KIND='PHU'+'_VAN';
  // Linh Lung / Phu Van used to pin the basic roster to 8005 (highest measured
  // multiplier) while keeping Tuyet Hoc. That starved the rest of the native
  // basic kit. They now use the same player basic order as every other scope;
  // #73 rotates the ready rows instead of retrying 8005 forever. 8006 stays
  // gated by towerJump/gapRetreat below.
  const TOWER_BASIC_IDS=freezeObj(copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER));
  const TOWER_BASIC_SET=newSet(TOWER_BASIC_IDS);
  const farKindOf=(sc)=>strOf(sc?.effectiveKind??sc?.kind);
  const currentFarKind=()=>farKindOf(scopeStatus());
  function isTowerKind(kind){const k=strOf(kind);
    return k==='LINH'+'_LUNG'||k==='PHU'+'_VAN';}
  const towerBasicScope=__captureESMFunction((()=>isTowerKind(currentFarKind())),"towerBasicScope");
  // All three far-ring scopes now use the fixed-waypoint/cast-band split that
  // Thiên Quan introduced, so standing still also applies to Linh Lung / Phù Văn.
  const tqStandStill=__captureESMFunction(((__k)=>isFarRingKind(__k??currentFarKind())&&moveAttack()?.standStill?.()===true),"tqStandStill");
  const tqDistanceOnly=__captureESMFunction((__esmLocal35=(()=>__getKVPV16()?.enabled===true&&scopeStatus()?.kind===STAGE_KIND)),"tqDistanceOnly");
  const tqConfiguredGoal=__captureESMFunction((__esmLocal36=(()=>{const p=__getKVPV16(),d=numOf(p?.distance);return p?.enabled===false&&scopeStatus()?.kind===STAGE_KIND&&isFiniteNum(d)&&d>280&&d<=600?d:null;})),"tqConfiguredGoal");
  const stageOcc=__captureESMFunction((__esmLocal37=((kind=strOf(scopeStatus()?.kind))=>{if(kind===TOWER_KIND||kind===RUNE_KIND||kind==='TRU_TIEN'){const t=role().c?.target;return __callKVPV1(t)?numOf(prop(t,'occ')):null;}try{const lv=numOf(tqModel()?.curLv),c=W._ft?._h$?.ins?.getCfgByLv?.(lv);const n=c?numOf(W._ft._h$.ins.occ(c,lv)):NaN;return isSafeInt(n)&&n>0?n:null;}catch(_){return null;}})),"stageOcc");
  let statusReentrant=false;

  const scopedCombat=__captureESMFunction((__esmLocal34=(()=>__getKVPV3()?.scopeProfile?.(scopeStatus()?.kind)??null)),"scopedCombat");
  // Honor the explicitly configured Tian Quan goal even when an older desktop
  // combat profile still supplies distance 302; leave its mode/pace settings alone.
  // These three Bosses must always be fought from the far ring. The floor is
  // applied to the cast distance itself (not just to the walk target) so
  // atPosition()/castReady() keep agreeing with where the orbit stands.
  const farRingBoss=__captureESMFunction((()=>isFarRingKind(currentFarKind())),"farRingBoss");
  // Goal from the shared helper, with the current kind passed explicitly:
  // exactly 310 on Thien Quan, Linh Lung and Phu Van. No second per-map
  // offset and no clamp may move it (the old CFG.min+4 clamp forced 309).
  function farGoalForCurrent(){
    const kind=currentFarKind();
    const fs=farStandoff();
    return numOf(fs?.goalFor?.(kind)??(farStandoffOff(fs)?FAR_MELEE_GOAL:FAR_RING_GOAL));
  }
  const farRingGoal=__captureESMFunction((()=>farStandoffOff()?FAR_MELEE_GOAL:farGoalForCurrent()),"farRingGoal");

  // Trial range (06-range) defaults to 281/disabled and was only enabled by
  // 09-modes handoff; entering a far ring through any other path left native
  // isValidRange false at the 310 ring. Ensure 310 enabled on far-ring entry
  // (throttled, only writes when the owner reports it off/short).
  let trialRangeAt=0;
  function ensureTrialRange(){
    const now=nowMs();
    if(now-trialRangeAt<5000)return;
    trialRangeAt=now;
    try{
      const trial=__getKVPV7();
      if(!trial?.enable||!trial?.setTrialRange)return;
      const st=trial.status?.(false);
      if(farStandoffOff())return;
      const needed=farRingGoal()+TQ_CAST_BAND;
      if(st?.enabled===true&&Number(st?.trialRange)>=needed)return;
      trial.setTrialRange(needed);trial.enable(true);
    }catch(_){}
  }
  for(const key of ['goal','min','max','basicOnly']){let base=CFG[key];defineProp(CFG,key,{enumerable:true,configurable:true,get(){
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
    const nowMsV=nowMs();
    if(nowMsV===transformingMemoAt)return transformingMemo;
    const t=__getKVPV19();
    transformingMemo=boolOf(t?.transformed?.()&&t?.isEnabled?.()===true);
    transformingMemoAt=nowMsV;
    return transformingMemo;
  })),"transforming");
  const isTransformSkill=__captureESMFunction((__esmLocal40=(id=>transforming()&&__getKVPV19()?.has?.(numOf(id))===true)),"isTransformSkill");

  const currentPace=__captureESMFunction((__esmLocal41=(()=>tqFive?.active()?CFG.tqThPaceMs:(mixed.enabled&&skillPriority==='interleaved'&&
    (scopedCombat()?.intervalMs??CFG.clientPaceMs??(transforming()?10:(mixed.enabled&&mixed.wantBasic&&mixed.basicPaceMs!==null?mixed.basicPaceMs:(pacer?.pace()??CFG.paceMs))))))),"currentPace");

  function setClientPace(value=1){if(value===null){CFG.clientPaceMs=null;return {clientPaceMs:null};}const n=numOf(value);if(!isFiniteNum(n)||n<0||n>1000)throwErr('Client pace must be 0..1000 ms');CFG.clientPaceMs=n;return {clientPaceMs:n};}
__esmLocal42=setClientPace;

  function setScanInterval(value=10){const n=numOf(value);if(!isInt(n)||n<1||n>100)throwErr('Scan interval must be 1..100 ms');CFG.scanMs=n;const after=effectiveScanMs();if(ST.timer!==null&&ST.scheduledScanMs!==after)restartScanTimer();return {scanMs:CFG.scanMs,scheduledMs:ST.scheduledScanMs||effectiveScanMs(),running:ST.running,nativeCooldownPreserved:true};}
__esmLocal43=setScanInterval;


  // KVPV_MODE.stop() -> Skill Package.stop() -> KVPV_MODE.stop() is a legitimate
  // hook-release chain; latch it so it cannot recurse.
  let thStopping=false;
  /* ---- [4] Trạng thái controller (ST) ---- */
  const ST={running:false,mode:'OFF',s:null,c:null,target:null,targetOcc:null,targetLostAt:0,targetGraceHits:0,graceStreak:0,graceReacquireAt:0,graceReacquires:0,owner:{},lastMove:0,

    timer:null,lastTickAt:null,timerRepairs:0,casts:[],proofs:newMap(),evidence:newMap(),stats:newMap(),seen:newSet(),blocked:0,skillWaits:0,

    moves:0,castAttempts:0,confirmedPairs:0,positioningSince:0,positionCastBypass:0,positionStaleClears:0,lastDispatchAt:0,stallRecoveries:0,stallLast:null,stallNextAt:0,strictStallSince:0,strictFallbacks:0,ownerRestarts:0,ownerFailStreak:0,ownerLast:null,ownerNextAt:0,basicImpactSerial:null,basicImpactAt:null,basicTailReleases:0,lastDistance:null,lastHitDistance:null,

    arrivalSample:null,arrivalSnap:false,positionSample:null,positionRetries:0,positionOffset:0,positionCommands:0,positionPause:null,positionRecovery:0,movement:[],positioning:true,ownMove:false,moveGoal:null,lastInvocation:-Infinity,lastTHAt:-Infinity,fastCasts:0,blockedSteering:0,tqWeaveTuyet:false,tqTuyetCursor:0,askTries:0,askFallbacks:0,askMisses:0,askFirstHit:0,thCooldownSkips:0,thCooldownBasicFills:0,thBasicFirstSkips:0,thCastAt:{},extraHits:0,jumpInBasicSkips:0,farRingJumpSkips:0,burstThSkips:0,foreignHits:0,foreignDamage:0,foreignById:{},foreignByIdCount:0,zeroById:{},zeroByIdCount:0,zeroOwner:null,unconfirmedById:{},thHitAt:[],thSeen:0,thLanded:0,

    finishTarget:null,finishCursor:0,finishLastMove:-Infinity,finishMoveAttempts:0,lastBackgroundTick:-Infinity,skillCursor:0,lastOwnerPhase:null,resumes:0,lastReason:'off',lastError:'',tqSelectedBasic:null,scaledTowerSkillAnimations:0,scaledTowerBasicAnimations:0,
    ringRecoveryAt:null,ringRecoveryDistance:null,ringRecoveryRetries:0,ringRecoveryFrom:null,ringLatchTarget:null,ringLatchMap:null,ringLatchGoal:null,ringLatchHolds:0,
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
    return landed>0?clampNum(ceilNum((seen+landed)/landed),thCalibration.maxUnconfirmedPerSkill,40):thCalibration.maxUnconfirmedPerSkill;}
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
  const TH_LOCK_MS=freezeObj({1001:1000,1002:1000,1003:1000,1004:1100,1005:1200,1006:1200,1007:1267,1008:2000,1009:2000,1010:2000});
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
    for(const raw of (isArr(ids)?ids:[])){
      const id=numOf(raw);
      if(!isTuyetHocSkill(id))continue;
      const m=calibRow(id);
      pushTo(rows,{id,m});
      total+=num0(m?.attempts);
      if(m&&numOf(m.hits)>0&&numOf(m.attempts)>0){
        landedCount++;unitSum+=numOf(m.damage)/numOf(m.hits);
        hits+=numOf(m.hits);attempts+=numOf(m.attempts);
      }
    }
    const unit=landedCount?unitSum/landedCount:0;
    const landing=attempts>0?minNum(1,hits/attempts):0;
    const budget=thAttemptBudget();
    const n0=TH_UCB.pseudoAttempts;
    const out=[];
    for(const r of rows){
      const m=r.m,n=num0(m?.attempts);
      const prior=unit*(numOr(catalogDamage(r.id),1))*maxNum(landing,0.02);
      const mean=unit>0?(numOf(m?.damage||0)+n0*prior)/(n+n0):prior;
      const ucb=mean+ucbBonus(TH_UCB.explore,mean,prior,total,n,n0);
      const exhausted=boolOf(m)&&(numOf(m.hits)===0&&numOf(m.unconfirmed)>=budget);
      const dead=boolOf(m)&&numOf(m.hits)===0&&n>=TH_COLD.attempts;
      pushTo(out,{id:r.id,ucb,mean,prior,attempts:n,exhausted,dead,score:exhausted||dead?-1:ucb*1000/(TH_LOCK_MS[r.id]||1000)});}
    sortBy(out,(a,b)=>b.score-a.score||a.id-b.id);
    return out;
  }
  // Lane 14 TH shadow (round 8): same delta-observe + divergence pattern
  // as basic, throttled 5s. TH_UCB still owns the pick.
  function thLearningShadow(ranked){
    try{
      if(!W.KVPV_LEARNING||!ranked?.length)return;
      const nowMsV=nowMs();
      if(nowMsV-(learningShadow.thAt||0)<5000)return;
      learningShadow.thAt=nowMsV;
      const seen=learningShadow.thSeen??(learningShadow.thSeen=new Map());
      for(const r of ranked){
        const m=calibRow(r.id),att=num0(m?.attempts),dmg=num0(m?.damage);
        const prev=seen.get(r.id)||{att:0,dmg:0};
        seen.set(r.id,{att,dmg});
        if(att-prev.att>0&&dmg-prev.dmg>=0){
          const reward=(dmg-prev.dmg)/(att-prev.att);
          W.KVPV_LEARNING.observe({domain:'skill',context:'th',arm:String(r.id),reward,confirmed:true});
          const mapId=W.KVPV_LEARNING.perception?.()?.mapId;
          if(finiteNum(mapId))W.KVPV_LEARNING.observe({domain:'skill',context:'th:map'+mapId,arm:String(r.id),reward,confirmed:true});}
      }
      let head=null;for(const r of ranked)if(r.score>0){head=r;break;}
      if(head)W.KVPV_LEARNING.shadowCompare('skill','th',String(head.id),ranked.map(r=>String(r.id)));
    }catch(_){}
  }

  const mixed={enabled:true,primary:false,primaryStreak:0,hitQuota:null,confirmedSinceTH:0,thCycles:0,rotation:[],rotationCursor:0,wantBasic:false,suspended:false,unconfirmed:0,basicPaceMs:null,ready:newMap(),attempts:0,hits:0,damage:0,examples:[]};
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
    const at0=nowMs(),prev=hitRotate.lastAdvance;
    if(prev&&prev.id===numOf(id)&&at0-prev.at<100)return;
    hitRotate.lastAdvance={id:numOf(id),at:at0};
    const basic=isBasic(id),len=maxNum(1,lenOf(basicRotation()));
    if(hitRotate.phase==='th'){
      if(basic)return;
      hitRotate.phase='basic';hitRotate.basicAt=0;hitRotate.thCasts++;hitRotate.switches++;
      // Park the cursor right after the Tuyet Hoc that was just cast so the next
      // cycle opens on a different one. A plain cursor++ is not enough: with the
      // basics sitting between the Tuyet Hoc rows in the roster it would keep
      // resolving to the same skill every cycle.
      hitRotate.lastTh=id;
      const roster=skillNames();let at=-1;
      for(let i=0;i<lenOf(roster);i++)if(roster[i]&&numOf(roster[i].id)===numOf(id)){at=i;break;}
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
  const basicRetry={hold:newMap(),fails:0,skips:0,last:null};
  function basicAskGap(){const n=numOf(CFG.basicAskMs);return isFiniteNum(n)&&n>=1&&n<=5000?n:1;}
  // Re-ask dedupe (user order 2026-12-07: same skills as normal, but faster and
  // more casts). The sweep used to answer with the same pending id for 40 ms, so
  // it could never ask more than 25 times a second no matter how fast the client
  // was ready. The window is now a knob; 0 means every tick asks fresh and the
  // native cooldown/animation gate is the only limit left.
  function askDedupe(){const n=numOf(CFG.askDedupeMs);return isFiniteNum(n)&&n>=0&&n<=500?n:10;}
  function holdBasic(id,reason){
    const n=numOf(id);if(!(n>0))return;
    const now=nowMs(),holdMs=nonNeg(num0(CFG.basicRetryMs));
    if(holdMs>0)setIn(basicRetry.hold,n,now+holdMs);
    basicRetry.fails++;basicRetry.last={id:n,reason,at:now,holdMs};
  }
  function basicHeld(id){
    const n=numOf(id),until=getFrom(basicRetry.hold,n);
    if(until===undefined)return false;
    if(nowMs()>=until){deleteFrom(basicRetry.hold,n);return false;}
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
    thMeasured:newMap(),thRanked:0,basicRanked:0,exploration:0};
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
    if(!isArr(row.recent))row.recent=[];
    const v=numOf(damage);if(!isFiniteNum(v)||v<=0)return;
    pushTo(row.recent,v);
    trimList(row.recent,luoFeng.sampleWindow);
    // Crit is bit 2 of the native damage flags - the same bit 04-engine reads as
    // critical:!!(f&2). It was arriving on every hit and was never counted, so
    // the rotation could not tell a crit build from a flat one. The window is
    // the denominator on purpose: a crit rate from an hour ago must not decide
    // the current rotation.
    if(!isArr(row.recentCrit))row.recentCrit=[];
    pushTo(row.recentCrit,crit===true?1:0);
    trimList(row.recentCrit,luoFeng.sampleWindow);
    if(lenOf(row.recentCrit)){let c=0;for(const f of row.recentCrit)if(f)c++;row.critRate=round3(c/lenOf(row.recentCrit));}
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
    const now=numOf(at);const stamp=isFiniteNum(now)&&now>0?now:nowMs();
    const prev=numOf(row.lastHitAt);
    row.lastHitAt=stamp;
    if(!isFiniteNum(prev)||prev<=0)return;
    const gap=stamp-prev;
    if(!(gap>0)||gap>RATE_MAX_GAP_MS)return;
    // Same sliding window as `recent`: the ratio decays toward current behaviour
    // instead of being decided by a burst that happened an hour ago.
    if(!isArr(row.recentGap))row.recentGap=[];
    pushTo(row.recentGap,gap);
    if(lenOf(row.recentGap)>luoFeng.sampleWindow)
      trimList(row.recentGap,luoFeng.sampleWindow);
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
    if(luoFeng.enabled&&isArr(sample?.recent)&&lenOf(sample.recent)>=2){
      let sum=0;for(const v of sample.recent)sum+=v;
      return sum/lenOf(sample.recent);}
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
    if(!luoFeng.enabled||!isArr(recent)||lenOf(recent)<luoFeng.robustMinHits)
      return apexDamage(sample);
    const valid=[];
    for(const v of recent)if(isFiniteNum(v)&&v>0)pushTo(valid,v);
    sortNum(valid);
    const trim=luoFeng.trimPerTail;
    if(lenOf(valid)<luoFeng.robustMinHits||lenOf(valid)<=trim*2)return apexDamage(sample);
    const cap=valid[lenOf(valid)>>1]*2;
    const clamp=__captureESMFunction((__esmLocal51=((v=>v>cap?cap:v))),"");
    let sum=0,count=0;
    for(let i=trim;i<lenOf(valid);i++){sum+=clamp(valid[i]);count++;}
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

  function observeApexRhythm(key,hp,now=nowMs()){
    if(!luoFengActive()||!key){resetApexRhythm();return;}
    if(apexRhythm.key!==key){resetApexRhythm();apexRhythm.key=key;}
    const v=numOf(hp);
    if(!isFiniteNum(v)||v<0||!isFiniteNum(now)||now-apexRhythm.sampleAt<80)return;
    apexRhythm.sampleAt=now;
    if(apexRhythm.hp!==null&&v<apexRhythm.hp){
      const last=apexRhythm.lossAt,dt=last===null?null:now-last;
      if(dt===null||dt>=apexRhythm.debounceMs){
        apexRhythm.losses++;
        if(dt!==null){
          if(dt>=apexRhythm.minMs&&dt<=apexRhythm.maxMs){
            pushTo(apexRhythm.intervals,dt);
            trimList(apexRhythm.intervals,8);
          }else apexRhythm.intervals=[];
        }
        apexRhythm.lossAt=now;
      }
    }
    apexRhythm.hp=v;
  }
__esmLocal53=observeApexRhythm;

  function apexRhythmReport(now=nowMs()){
    const a=sortNum(copyList(apexRhythm.intervals));
    const median=__captureESMFunction((__esmLocal56=(arr=>lenOf(arr)?lenOf(arr)%2?arr[lenOf(arr)>>1]:
      (arr[lenOf(arr)/2-1]+arr[lenOf(arr)/2])/2:null)),"median");
    const cycle=median(a);
    let jitter=cycle===null?null:0;
    if(cycle!==null)for(const x of a){const d=absNum(x-cycle);if(d>jitter)jitter=d;}
    const regular=luoFengActive()&&lenOf(a)>=3&&jitter<=maxNum(250,cycle*.15);
    const age=apexRhythm.lossAt===null?null:now-apexRhythm.lossAt;
    const predicted=regular&&age>=0&&age<=cycle?apexRhythm.lossAt+cycle:null;
    return {active:luoFengActive(),observedHpLosses:apexRhythm.losses,
      intervalSamples:lenOf(a),estimatedCycleMs:cycle,jitterMs:jitter,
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
    const hp=prop(ST.target,'hp'),now=nowMs(),
      cur=isArr(hp)?numOf(hp[0]):NaN,max=isArr(hp)?numOf(hp[1]):NaN;
    if(!isFiniteNum(cur)||!isFiniteNum(max)||max<=0||cur<0||cur>max){
      pilot4100.missing++;pilot4100.lastHP=null;pilot4100.lastAt=null;return;
    }
    const previous=pilot4100.lastHP,at=pilot4100.lastAt;
    pilot4100.lastHP=cur;pilot4100.lastAt=now;
    if(previous===null||at===null||pilot4100.phase==='chosen')return;
    const dt=now-at;
    if(dt<=0||dt>2500||!canFight()||!atPosition(role())){pilot4100.skipped++;return;}
    pilot4100.elapsed+=dt;pilot4100.drop+=nonNeg(previous-cur);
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
  const basicSolo4100Prior=freezeObj(SKILL_CATALOG_DEFAULT_BASIC_ORDER);
  const basicSolo4100Active=__captureESMFunction((__esmLocal63=(()=>basicSolo4100.enabled&&
    numOf(tqModel()?.curLv)===4100&&tqDistanceOnly()&&
    tqFive?.active()&&luoFengActive()&&!transforming())),"basicSolo4100Active");
  function setTianQuan4100BasicSolo(enabled=true){
    basicSolo4100.enabled=enabled===true;
    if(basicSolo4100.enabled){pilot4100.enabled=false;resetPilot4100();}
    return basicSolo4100Status();
  }
__esmLocal64=setTianQuan4100BasicSolo;

  function basicSolo4100Status(){
    return {enabled:basicSolo4100.enabled,active:basicSolo4100Active(),
      stage:numOr(tqModel()?.curLv,null),
      skillIds:copyList(SKILL_CATALOG_DEFAULT_BASIC_ORDER),startupPreference:copyList(basicSolo4100Prior),blockedTH:basicSolo4100.blockedTH,
      configuredDistance:CFG.goal,nativeCooldownPreserved:true,
      note:'Basic attacks only while stage 4100 Tian Quan is active. Native cooldown is preserved; range/hits still require confirmation.'};
  }
__esmLocal65=basicSolo4100Status;

  // Script-owned diagnostic buffers only. This cannot clear DevTools WS frames.
  const localLogCleanup={enabled:false,intervalMs:10000,nextAt:Infinity,clears:0};
  function localLogCleanupStatus(){return {enabled:localLogCleanup.enabled,
    intervalMs:localLogCleanup.intervalMs,clears:localLogCleanup.clears,
    nextInMs:localLogCleanup.enabled?nonNeg(localLogCleanup.nextAt-nowMs()):null,
    onlyLocalDiagnostics:true,chromeDevToolsWebSocketFramesCleared:false,
    countersAndMatchedDpsPreserved:true};}
__esmLocal67=localLogCleanupStatus;

  function setLocalLogAutoClear(enabled=true,intervalMs=10000){
    if(!isInt(intervalMs)||intervalMs<1000||intervalMs>120000)
      throwErr('Local-log interval must be 1000..120000ms');
    localLogCleanup.enabled=enabled===true;localLogCleanup.intervalMs=intervalMs;
    localLogCleanup.nextAt=localLogCleanup.enabled?nowMs()+intervalMs:Infinity;
    return localLogCleanupStatus();
  }
__esmLocal68=setLocalLogAutoClear;

  function localLogCleanupSync(){
    if(!localLogCleanup.enabled||nowMs()<localLogCleanup.nextAt)return;
    localLogCleanup.nextAt=nowMs()+localLogCleanup.intervalMs;
    ST.history.length=0;dispatch.recent.length=0;hitDiagnostics.recent.length=0;hitDiagnostics.thRecent.length=0;
    localLogCleanup.clears++;
  }
__esmLocal70=localLogCleanupSync;

  const cosmicActive=__captureESMFunction((__esmLocal71=(()=>cosmic.enabled&&tqFive?.active()&&!transforming()&&ST.running)),"cosmicActive");
  function cosmicReset(){cosmic.thCasts=0;cosmic.basicCasts=0;cosmic.lastNativeAt=null;cosmic.lastNativeSkill=null;
    clearMap(cosmic.thMeasured);cosmic.thRanked=0;cosmic.basicRanked=0;cosmic.exploration=0;
    luoFeng.lastExploreTH=-1;luoFeng.lastExploreBasic=-1;resetApexRhythm();resetPilot4100();}
__esmLocal72=cosmicReset;

  const cosmicScore=__captureESMFunction((__esmLocal73=((map,id)=>apexRobustDamage(getFrom(map,numOf(id))))),"cosmicScore");
  function cosmicRank(rows,kind,fallback){
    if(!cosmicActive()||thGap.picking)return sortBy(rows,fallback);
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
    const scores=explore?null:newMap();
    if(scores)for(const r of rows){const id=numOf(r[0]);if(!hasIn(scores,id))setIn(scores,id,cosmicScore(samples,id));}
    return rows.sort(__captureESMFunction((__esmLocal75=((a,b)=>{
      const aid=numOf(a[0]),bid=numOf(b[0]),ah=getFrom(samples,aid)?.hits||0,bh=getFrom(samples,bid)?.hits||0;
      if(explore&&ah!==bh)return ah-bh;
      if(!explore){const as=getFrom(scores,aid),bs=getFrom(scores,bid);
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
  const thGap={enabled:false,windowMs:1200,lastAt:-Infinity,lastTarget:'',lastSerial:0,picking:false,attempts:0,accepted:0,blockedCooldown:0,lastBasic:null,ambiguousHits:0,measuredOwner:null,measured:newMap()};
  // Gap state is per-target and must reset on every target change. The damage
  // evidence is not: damage per cast belongs to the skill and the actor, not to
  // the target, and targets here die in seconds, so clearing it on every switch
  // pinned the sample at 1-8 hits forever and left the ranking permanently
  // noisy. Evidence now lives for the whole run and start() clears it.
  function resetThGap(){thGap.lastAt=-Infinity;thGap.lastTarget='';thGap.lastSerial=0;thGap.picking=false;thGap.lastBasic=null;thGap.ambiguousHits=0;}
__esmLocal76=resetThGap;

  function thGapActive(c=role().c){return thGap.enabled&&tqDistanceOnly()&&ST.running&&tqFive?.active()&&tqFive.allowsTuyetHoc()&&!transforming()&&
    ST.targetKey===thGap.lastTarget&&thGap.lastSerial===ST.castAttempts&&nowMs()-thGap.lastAt>=0&&nowMs()-thGap.lastAt<=thGap.windowMs&&
    animationPlaying(c)&&canFight()&&castReady();}
__esmLocal77=thGapActive;

  const thGapNativeReady=__captureESMFunction((__esmLocal78=(c=>isFn(c?.isCooldown)&&c.isCooldown()===false)),"thGapNativeReady");
  function strongestThGapBasic(){
    // Single pass max (score desc, id asc) instead of map+filter+Map+sort.
    let bestId=null,bestScore=-Infinity;
    for(const id of basicRotation()){
      const m=getFrom(thGap.measured,id);
      if(!m||m.hits<2)continue;
      const score=apexRobustDamage({id,...m})??0;
      if(score>bestScore||(score===bestScore&&(bestId===null||id<bestId))){bestScore=score;bestId=id;}
    }
    return bestId;
  }
__esmLocal79=strongestThGapBasic;

  function learnedIds(){const out=[],s=role().s;
    for(const r of (s?._rtt??[]))pushTo(out,numOf(r?.[0]));
    for(const r of (s?._wet??[]))pushTo(out,numOf(r?.[0]));
    return out;}
  const tqFive=__getKVPV15()?.create?.({scope:__captureESMFunction((__esmLocal83=(()=>scopeStatus()?.kind??(__getKVPV17()?.inside?.()===true?STAGE_KIND:'OUTSIDE'))),"scope"),context:__captureESMFunction((__esmLocal84=(()=>scene()+'/'+identity(role().c?.target))),"context"),phase:__captureESMFunction((__esmLocal85=(()=>combatOwner()?.phase)),"phase"),hp:__captureESMFunction((__esmLocal86=(()=>{const h=prop(role().a,'hp');return isArr(h)&&numOf(h[1])>0?numOf(h[0])/numOf(h[1])*100:null;})),"hp"),learned:__captureESMFunction((__esmLocal87=(()=>learnedIds())),"learned")})??null;
  // Tuyet Hoc is allowed by default on every map; the five-basics profile itself
  // stays inactive until a tower scope calls configure(true).
  tqFive?.setTuyetHoc?.(true);

    // CFG.goal/min/max/scanMs are read many times per tick and each read ran
    // both stacked getters' scope/standoff/profile probes. Same-ms memo per
    // key (like role/scene/canFight); a set invalidates immediately.
    for(const key of ['goal','min','max','scanMs']){const descriptor=descOf(CFG,key);let base=CFG[key],memoAt=-1,memoVal;defineProp(CFG,key,{enumerable:true,configurable:true,get(){
__esmLocal89=__captureESMMethod(this,"get","init");
const nowMsV=nowMs();if(nowMsV===memoAt)return memoVal;
memoVal=(()=>{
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
return descriptor.get?descriptor.get():base;})();memoAt=nowMsV;return memoVal;},set(value){
__esmLocal90=__captureESMMethod(this,"set","init");
memoAt=-1;if(descriptor.set)descriptor.set(value);else base=value;}});}

  const isBasic=__captureESMFunction((__esmLocal91=(id=>safeInt(id)&&numOf(id)>=8001&&numOf(id)<=8013)),"isBasic");

  const excludedBasics=newSet([8002]);

  const selectedBasic=__captureESMFunction((__esmLocal92=(id=>tqFive?.active()?hasId(tqFive.ids(),numOf(id)):!hasIn(excludedBasics,numOf(id))&&(!mixed.primary||!lenOf(mixed.rotation)||hasId(mixed.rotation,numOf(id))))),"selectedBasic");

  function strongestThId(){let best=null,bestMean=-Infinity;
    for(const [id,x] of cosmic.thMeasured)if(x.hits>=2){const m=x.damage/x.hits;
      if(m>bestMean){bestMean=m;best=id;}}
    return best;}
  function skillObservations(){const out=[];
    for(const [id,x] of cosmic.thMeasured)pushTo(out,{id,hits:x.hits,meanDamage:x.hits?x.damage/x.hits:null});
    return out;}
  function dedupeConcat(a,b){const seen=newSet(),out=[];
    for(const v of a)if(!hasIn(seen,v)){addToSet(seen,v);pushTo(out,v);}
    for(const v of b)if(!hasIn(seen,v)){addToSet(seen,v);pushTo(out,v);}
    return out;}
  function sortedSet(set){const out=[];for(const v of set)pushTo(out,v);return sortNum(out);}
  function heldIds(){const out=[];for(const id of keysOf(basicRetry.hold))pushTo(out,id);return out;}
  function numberIds(list){const out=[];for(const v of list)pushTo(out,numOf(v));return out;}
  function gapIdsOf(sel,excludeJump=true){const set=newSet();
    for(const row of [sel?._Let,sel?._ket]){const id=numOf(row?.[0]);
      if(id>0&&(!excludeJump||!hasIn(JUMP_SKILL_SET,id)))addToSet(set,id);}
    return set;}
  function rowIdsSig(rows){let sig='';for(const r of (isArr(rows)?rows:[]))sig+=(sig?',':'')+(num0(r?.[0]));return sig;}
  let learnedBasicsCache=null,learnedBasicsSig='';
  function learnedBasics(){
    const s=role().s,active=s?._rtt??[],common=s?._wet??[];
    // basicRotation()/primaryBasicId() rebuild this every ask from the same
    // native rows; the result only depends on the row id sequence and
    // whether tqFive is active.
    const sig=(tqFive?.active()?1:0)+'/'+rowIdsSig(active)+'|'+rowIdsSig(common);
    if(learnedBasicsCache&&sig===learnedBasicsSig)return copyList(learnedBasicsCache);
    const outSet=newSet();
    for(const r of concatRows(active,common)){const id=numOf(r?.[0]);
      if(isBasic(id)&&(tqFive?.active()||!hasIn(excludedBasics,id)))addToSet(outSet,id);}
    const out=sortedSet(outSet);
    learnedBasicsCache=out;learnedBasicsSig=sig;
    return copyList(out);
  }
__esmLocal93=learnedBasics;


  function sameIds(a,b){if(lenOf(a)!==lenOf(b))return false;
    for(const id of a)if(!hasId(b,id))return false;return true;}
  let tqRotationCheckedAt=-Infinity,tqRotationBurst=null;
  function ensureTianQuanRotation(){
    // Both tower scopes used to pass [8005] here. Use the shared player order
    // so Tuyet Hoc stays enabled while every ready basic can take a turn.
    // tick() calls this every scan (10ms) but the full check paid
    // tqFive.report() each time: active() scope probe, ids slice and
    // learned() scanning both selector row lists, plus a fresh ids copy.
    // The enforced state only drifts via the burst toggle, mixed fields or
    // the profile API, so between full checks (250ms) verify the cheap local
    // state and tqFive.wait(); any drift falls through to the full check
    // immediately, and profile-API drift is corrected within 250ms.
    const now=nowMs();
    if(now-tqRotationCheckedAt<250&&burst.enabled===tqRotationBurst&&
       tqFive.wait()===0&&
       (burst.enabled?!mixed.enabled:
         mixed.enabled&&mixed.primary&&mixed.basicPaceMs===0&&
         sameIds(TOWER_BASIC_IDS,mixed.rotation)))return;
    tqRotationCheckedAt=now;tqRotationBurst=burst.enabled;
    const ids=TOWER_BASIC_IDS,p=tqFive.report();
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
    mixed.rotationCursor=0;mixed.wantBasic=true;mixed.suspended=false;mixed.basicPaceMs=0;clearMap(mixed.ready);
    CFG.clientPaceMs=0;CFG.afterTHWaitMs=0;
  }
__esmLocal97=ensureTianQuanRotation;

  var basicRotationMemoAt=-1,basicRotationMemo=null;
  function basicRotation(){
    const nowMsV=nowMs();
    if(basicRotationMemo&&nowMsV===basicRotationMemoAt)return copyList(basicRotationMemo);
    const learned=newSet(learnedBasics());
    basicRotationMemo=[];
    for(const id of (tqFive?.active()?tqFive.ids():mixed.rotation))
      if(hasIn(learned,id))pushTo(basicRotationMemo,id);
    basicRotationMemoAt=nowMsV;
    return copyList(basicRotationMemo);
  }
__esmLocal100=basicRotation;


  function basicQuota(){return lenOf(basicRotation())||3;}
__esmLocal102=basicQuota;


  function primaryBasicId(){const order=basicRotation();return lenOf(order)?order[mixed.rotationCursor%lenOf(order)]:learnedBasics()[0]??null;}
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

  function setConfirmedTailCut(enabled=true){confirmedTailCut=boolOf(enabled);return {enabled:confirmedTailCut,onlyAfterMatchedHit:true};}
__esmLocal111=setConfirmedTailCut;


  

  const dispatch={actor:null,pending:null,calls:0,signals:0,silent:0,silentStreak:0,silentStreakMax:0,unverifiable:0,lastSignaledAt:0,recent:[]};

  const speedClips=newMap();
  let thVisualCalls=0,thVisualScaled=0,thVisualUnavailable=0,thVisualLastSkill=null;
  let tqBasicVisualCalls=0,tqBasicVisualScaled=0,tqBasicVisualUnavailable=0,tqBasicVisualLastSkill=null;

  function restoreSpeedClips(){for(const [clip,s]of speedClips)try{if(clip?._nt===s.applied||clip?.timeScale===s.applied)clip.timeScale=s.before;}catch(e){lastErr(strRaw(e));}clearMap(speedClips);}
__esmLocal117=restoreSpeedClips;


  function animationCall(native,self,args){
    // Single global owner for combat visuals; local factors apply only when
    // the global visual controller is disabled (legacy/A-B fallback).
    if(combatVisual()?.enabled?.())return applyFn(native,self,args);
    const id=numOf(args[0]),avatar=self?._Qrt,
      // Keep the legacy local visual fallback alive when the global controller
      // is disabled. These scope flags were lost in an earlier refactor, which
      // made every combat animation throw on all three far-ring maps.
      scope=strOf(scopeStatus()?.kind),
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
       !canFight()||!isFn(avatar?.getActionTween))return applyFn(native,self,args);
    let action;try{action=self._mvt?.(id)?.[5];}catch(_){action=null;}
    if(thVisual){thVisualCalls++;thVisualLastSkill=id;}
    if(tqBasicVisual){tqBasicVisualCalls++;tqBasicVisualLastSkill=id;}
    // For the Tian Quan 13-skill roster, never guess which action belongs to the skill.
    if((thVisual||tqBasicVisual||towerSkillVisual||towerBasicVisual)&&(!isStr(action)||!trimStr(action))){
      if(thVisual)thVisualUnavailable++;
      if(tqBasicVisual)tqBasicVisualUnavailable++;
      return applyFn(native,self,args);
    }
    const original=avatar.getActionTween,expectedAction=strRaw(action||'attack');
    const wrapped=__captureESMFunction((__esmLocal123=(function(...a){
      if(a[0]!==expectedAction)return applyFn(original,this,a);
      const before=numOf(a[2]??1);if(!isFiniteNum(before)||before<=0)return applyFn(original,this,a);
      a[2]=minNum(factor,before*factor);
      const tween=applyFn(original,this,a),clip=this.getCurAction;
      if(isObj(clip)&&sizeOf(speedClips)<32)setIn(speedClips,clip,{before,applied:a[2]});
      if(thVisual)thVisualScaled++;
      else if(tqBasicVisual)tqBasicVisualScaled++;
      else if(towerSkillVisual)bump('scaledTowerSkillAnimations');
      else if(towerBasicVisual)bump('scaledTowerBasicAnimations');
      else ST.scaledBasicAnimations=(ST.scaledBasicAnimations??0)+1;
      return tween;
    })),"wrapped");
    // Avoid overwriting unexpected non-writable instance hooks.
    const own=descOf(avatar,'getActionTween');
    if(own&&own.writable===false&&own.configurable===false){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return applyFn(native,self,args);
    }
    try{avatar.getActionTween=wrapped;}catch(_){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return applyFn(native,self,args);
    }
    if(avatar.getActionTween!==wrapped){
      if(thVisual)thVisualUnavailable++;if(tqBasicVisual)tqBasicVisualUnavailable++;
      return applyFn(native,self,args);
    }
    try{return applyFn(native,self,args);}
    finally{if(avatar.getActionTween===wrapped){
      if(own&&'value' in own&&own.writable===true){
        avatar.getActionTween=original;
        defineProp(avatar,'getActionTween',own);
      }else if(own)defineProp(avatar,'getActionTween',own);
      else delete avatar.getActionTween;
    }}
  }
__esmLocal122=animationCall;

  function onNativeCast(targetId,skillId){
    // Dispatched cloak stamp only on matching 1039, never on commit.
    if(numOf(skillId)>=3901&&numOf(skillId)<=3925){ST.lastCloakId=numOf(skillId);ST.lastCloakAt=nowMs();}
    const p=dispatch.pending;if(p){if(lenOf(p.events)<4)pushTo(p.events,{targetId:strRaw(targetId),id:numOf(skillId)});if(strRaw(targetId)===p.targetId&&numOf(skillId)===p.id)p.signaled=true;}}
__esmLocal124=onNativeCast;


  function detachDispatch(){if(dispatch.actor){dispatch.actor.off?.(1039,ST.owner,onNativeCast);dispatch.actor=null;}}
__esmLocal125=detachDispatch;


  function attachDispatch(a){if(dispatch.actor===a)return;detachDispatch();if(isFn(a?.on)&&isFn(a?.off)){a.on(1039,ST.owner,onNativeCast);dispatch.actor=a;}}
__esmLocal126=attachDispatch;


  function invokeNative(native,self,args){

    if(!ST.running||!dispatch.actor){
      // No 1039 listener: the cast cannot be proven either way. Count it as
      // unverifiable (watchdogs must not loop on it) but never as a signal.
      const out=applyFn(native,self,args);
      if(ST.running){dispatch.unverifiable++;ST.lastDispatchAt=nowMs();}
      return out;
    }

    

    

    dispatch.actor.off(1039,ST.owner,onNativeCast);dispatch.actor.on(1039,ST.owner,onNativeCast);

    const pending={id:numOf(args[0]),targetId:identity(self.target),signaled:false,events:[]};dispatch.pending=pending;dispatch.calls++;

    try{
      return castVerify()?.track
        ? castVerify().track(pending.id,self.target,()=>animationCall(native,self,args),'08-range-evidence')
        : animationCall(native,self,args);
    }finally{

      if(pending.signaled){dispatch.signals++;dispatch.silentStreak=0;
        // Real dispatch proof (native 1039): only now may the cast clocks
        // advance. Stamping lastDispatchAt before the native call let a
        // silently swallowed combat() (HitRun guard phase RETREAT/DODGE/
        // KITE returns undefined) look like continuous casting forever.
        ST.lastDispatchAt=nowMs();ST.lastInvocation=ST.lastDispatchAt;
        ST.ownerFailStreak=0;dispatch.lastSignaledAt=ST.lastDispatchAt;
        thAnimConfirm(pending.id);
        if(ST.targetKey===identity(self.target)+'/'+strRaw(prop(self.target,'occ'))+'/'+scene()){
          cosmic.lastNativeAt=nowMs();cosmic.lastNativeSkill=pending.id;
          if(isBasic(pending.id))cosmic.basicCasts++;
          else if(pending.id>=1001&&pending.id<=1008)cosmic.thCasts++;
        }
        if(thGap.picking&&isBasic(pending.id)){thGap.accepted++;thGap.lastBasic=pending.id;}
        if(pending.id>=1001&&pending.id<=1008){ST.lastTHAt=nowMs();thGap.lastAt=ST.lastTHAt;
          thGap.lastTarget=ST.targetKey;thGap.lastSerial=ST.castAttempts;}if(mixed.hitQuota!==null&&pending.id>=1001&&pending.id<=1008){mixed.confirmedSinceTH=0;mixed.thCycles++;mixed.wantBasic=true;}}else{dispatch.silent++;dispatch.silentStreak++;bump('silentDispatches');if(dispatch.silentStreak>dispatch.silentStreakMax)dispatch.silentStreakMax=dispatch.silentStreak;}

      let silentDetail=null;

      if(!pending.signaled){

        let effect=null,effectError='';try{if(isFn(self._mvt))effect=boolOf(self._mvt(pending.id));}catch(e){effectError=errStr(e);}

        silentDetail={ownerId:identity(self.owner),ownerType:prop(self.owner,'type'),ownerMatchesActor:self.owner===dispatch.actor,

          validTarget:self.isValidTarget?.()??null,effectAvailable:effect,effectError,

          nativeFunction:fnText(native).slice(0,240)};

      }

      pushTo(dispatch.recent,{at:nowMs(),id:pending.id,targetId:pending.targetId,signaled:pending.signaled,events:pending.events,silentDetail});trimList(dispatch.recent,16);

      dispatch.pending=null;

    }

  }
__esmLocal127=invokeNative;


  const prop=__captureESMFunction((__esmLocal128=((o,k)=>{try{return o?.property?.get?.(k)??null;}catch(_){return null;}})),"prop");

  const identity=__captureESMFunction((__esmLocal129=(o=>strRaw(prop(o,'id')??o?.id??''))),"identity");

  const loc=__captureESMFunction((__esmLocal130=(o=>{const p=prop(o,'position');const x=numOf(p?.x),y=numOf(p?.y);return isFiniteNum(x)&&isFiniteNum(y)?{x,y}:null;})),"loc");

  const radius=__captureESMFunction((__esmLocal131=((a,b)=>{const p=loc(a),q=loc(b);return p&&q?distXY(p.x,p.y,q.x,q.y):null;})),"radius");

  

  // role() is probed dozens of times per tick/ask; memoize within the same
  // millisecond so one tick resolves actor+components once. A new ms always
  // re-reads native, so map/actor changes are never masked.
  // var, not let: role() is probed during init (tqFive create callbacks)
  // before this line runs, and a let here threw TDZ
  // "Cannot access 'roleMemo' before initialization" on every boot.
  var roleMemoAt=-1,roleMemo=null;
  function role(){
    const nowMsV=nowMs();
    if(roleMemo&&nowMsV===roleMemoAt)return roleMemo;
    const world=W._C?._Ba?.instance;const a=world?.getRole?.(numOf(actorId))??world?.getRole?.(actorId);
    roleMemo={a,s:a?.getComponent?.(Skill),c:a?.getComponent?.(Combat),m:a?.getComponent?.(Move)};
    roleMemoAt=nowMsV;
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


  function key(occ,id){return strRaw(occ)+'/'+strRaw(id);}
__esmLocal135=key;
  function boundMap(map,limit){while(sizeOf(map)>limit)deleteFrom(map,nextVal(keysOf(map)));}


  // scene() probed ~35x across tick/ask paths; same-ms memo like role().
  var sceneMemoAt=-1,sceneMemo='';
  const scene=__captureESMFunction((__esmLocal136=(()=>{
    const nowMsV=nowMs();
    if(nowMsV===sceneMemoAt)return sceneMemo;
    sceneMemo=strRaw((W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.intoSce?.[0]??'');sceneMemoAt=nowMsV;
    return sceneMemo;
  })),"scene");

  

  function skill1008Info(show=true){
    const read=__captureESMFunction((__esmLocal138=(fn=>{try{return fn()??null;}catch{return null;}})),"read");
    const pack=(v,depth=0)=>{if(isPrimitive(v))return v;
      if(depth>=3)return null;
      if(isArr(v)){const out=[];const n=minNum(lenOf(v),96);
        for(let i=0;i<n;i++)pushTo(out,pack(v[i],depth+1));return out;}
      return null;};
    const r=read(__captureESMFunction((__esmLocal141=(()=>role())),"")),learned=read(__captureESMFunction((__esmLocal142=(()=>combatIns()?.skills)),"")),row=learnedEntry(learned,1008),level=numOf(row?.[1]);
    const native=read(__captureESMFunction((__esmLocal144=(()=>r?.c?._mvt?.(1008))),"")),table=isFiniteNum(level)&&level>0?read(__captureESMFunction((__esmLocal145=(()=>skillCfgIns()?.getCfgBySkillIdAndLv?.(1008,level))),"")):null;
    const selectorRows=[];
    for(const rows of [r?.s?._rtt,r?.s?._wet])if(isArr(rows))
      for(const x of rows)if(numOf(x?.[0])===1008)pushTo(selectorRows,pack(x));
    let observed=null;
    for(const x of (metrics?.report()?.current?.skills??[]))if(x.id===1008){observed=x;break;}
    const result={skillId:1008,at:nowMs(),level:isFiniteNum(level)?level:null,name:isStr((native??table)?.[2])?(native??table)[2]:null,nativeConfigRaw:pack(native),learnedLevelConfigRaw:pack(table),selectorRows,observed,effectInterpretation:'Raw native/learned-level config only. Unmapped columns are not interpreted as buffs, duration, range or damage. No confirmed buff-effect mapping available.'};
    if(show)logConsole('[Skill 1008]',result);return result;
  }
__esmLocal137=skill1008Info;

  function candidate(id){

    if(__getKVPV19()?.transformed?.())return __callKVPV2(id);

    if(!isSafeInt(id)||id<=0||(id>=8001&&id<=8013))return false;

    const r=role();return hasRowId(r.s?._rtt,id)||hasRowId(r.s?._wet,id);

  }
__esmLocal157=candidate;

  const isTuyetHocSkill=__captureESMFunction((__esmLocal160=(id=>safeInt(id)&&numOf(id)>=1001&&numOf(id)<=1008)),"isTuyetHocSkill");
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
  var bosslessTqMemoAt=-1,bosslessTqMemo=false;
  const bosslessTq=()=>{
    const nowMsV=nowMs();
    if(nowMsV===bosslessTqMemoAt)return bosslessTqMemo;
    const s=tqScopeApi()?.status?.();
    bosslessTqMemo=s?.inside===true&&numOf(s?.type)===35&&s?.stageBossMatches===false;
    bosslessTqMemoAt=nowMsV;
    return bosslessTqMemo;
  };
  function forceThCooldownZero(selector){
    const rows=selector&&selector._rtt;if(!isArr(rows))return;
    // The snapshot below is a MEASUREMENT and therefore runs even when the
    // zeroing is off: row[2] is the only place the client's real cooldown length
    // is ever visible, and it is the honest ceiling for the per-id reject
    // backoff (thRejectCapMs). Without it the backoff ramps blindly and can hold
    // a 7 s ult longer than its real cooldown, wasting slots the other way.
    const zero=thCooldownZero();
    for(const row of rows){
      const id=numOf(row&&row[0]);
      if(isInt(id)&&id>=1001&&id<=1008){
        const dur=numOf(row[2]);
        if(dur>0&&dur<=120000){if(!ST.thRealDur)ST.thRealDur={};ST.thRealDur[id]=dur;}
        if(zero){row[1]=0;row[2]=0;if(ST.thCastAt)ST.thCastAt[id]=0;}
      }
    }
    // OFF by default since 2026-12-14; only an explicit `true` (console A/B)
    // zeroes the rows. The real rows stay readable for thCooldownLeft().
    // Do NOT write Date.now() into row[1]. thCooldownLeft() treats a past due
    // stamp as "we cast this at <stamp>" and applies TH_MIN_DUR_MS (7 s) when
    // row[2] carries no duration, so a per-tick now stamp made every Tuyet Hoc
    // look permanently cooling: thReadyCount 0 and skillPriority
    // 'tuyet_hoc_first' had nothing to select. Zero the stamp, the duration and
    // our own committed cast stamp together -> thCooldownLeft() returns 0.
    // (The zeroing itself happens in the measurement pass above, after the
    // duration is read, so one loop over the rows does both.)
  }
  const tianQuanThMode=__captureESMFunction((__esmLocal161=(()=>{
    if(ST.mode!=='SCAN'&&ST.mode!=='STRICT')return false;
    if(__getKVPV18()!==true)return false;
    const m=(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false))?.mode;
    return (m==='BOSS_SKILL_SCAN'||m==='BOSS_SKILL')&&scopeStatus()?.kind===STAGE_KIND;
  })),"tianQuanThMode");
  function tuyetHocCalibration(occ=ST.targetOcc){
    const roster=[];for(const x of skillNames()){const id=numOf(x.id);if(isTuyetHocSkill(id))pushTo(roster,id);}
    const rows=[],eligible=[];let complete=lenOf(roster)>0;
    for(const id of roster){const c=calibRow(id)||{hits:0,attempts:0,unconfirmed:0,damage:0,proofs:0,distance:0};
      const row={id,hits:c.hits,attempts:c.attempts,unconfirmed:c.unconfirmed,
        averageDamage:c.hits?c.damage/c.hits:0,damagePerAttempt:c.attempts?c.damage/c.attempts:0,
        verified:c.proofs>=CFG.minCastConfirmations,verifiedDistance:c.distance};
      pushTo(rows,row);
      if(!(row.hits>=thCalibration.minHitsPerSkill||row.unconfirmed>=thAttemptBudget()))complete=false;
      if(row.hits>=thCalibration.minHitsPerSkill&&row.verified&&row.verifiedDistance>=300)pushTo(eligible,row);}
    sortBy(eligible,(a,b)=>b.damagePerAttempt-a.damagePerAttempt||b.averageDamage-a.averageDamage||a.id-b.id);
    // Keep the old per-attempt winner for A/B, but lock on the UCB winner
    // among the SAME verified rows. Two lucky hits used to beat a better-sampled
    // skill; the UCB prior/bonus prevents that without relaxing the evidence gate.
    const ucbRows=thUcbRank(roster),ucbById=newMap();
    for(const r of ucbRows)setIn(ucbById,r.id,r);
    let ucbBest=null;
    for(const x of eligible){const ucb=getFrom(ucbById,x.id);if(!ucb||ucb.score<=0)continue;
      if(!ucbBest||ucb.score>ucbBest.ucb.score||ucb.score===ucbBest.ucb.score&&
        (x.damagePerAttempt>ucbBest.damagePerAttempt||
         x.damagePerAttempt===ucbBest.damagePerAttempt&&x.id<ucbBest.id))
        ucbBest=mergeObj(x,{ucb});}
    const ucbOut=[];for(const r of ucbRows)pushTo(ucbOut,{id:r.id,score:r.score,mean:r.mean,prior:r.prior,attempts:r.attempts,exhausted:r.exhausted});
    return {complete,locked:thCalibration.autoLocked,selectedSkillId:thCalibration.skillId,
      minHitsPerSkill:thCalibration.minHitsPerSkill,rows,best:eligible[0]??null,
      ucbBest:ucbBest?{id:ucbBest.id,score:ucbBest.ucb.score,mean:ucbBest.ucb.mean,attempts:ucbBest.attempts}:null,
      ucb:ucbOut,
      reason:thCalibration.reason};
  }
__esmLocal162=tuyetHocCalibration;

  function measuredSummary(rows){const out=[];for(const x of rows)
      pushTo(out,{id:x.id,hits:x.hits,unconfirmed:x.unconfirmed,averageDamage:x.averageDamage,verifiedDistance:x.verifiedDistance});
    return out;}
  function updateTuyetHocCalibration(){
    if(ST.mode!=='SCAN'||thCalibration.autoLocked||!tianQuanThMode())return;
    const result=tuyetHocCalibration();if(!result.complete)return;
    const winner=result.ucbBest??result.best;
    thCalibration.autoLocked=true;thCalibration.skillId=winner?.id??null;
    thCalibration.completedAt=nowMs();thCalibration.reason=result.ucbBest?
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
  function learnedEntry(list,id){if(isArr(list))
      for(const row of list)if(numOf(row?.[0])===numOf(id))return row;
    return null;}
  const hangMaSkillName=__captureESMFunction((__esmLocal170=(id=>{
    const learned=(combatIns()?.skills??[]),level=numOf(learnedEntry(learned,id)?.[1]);
    if(!isSafeInt(level)||level<1)return false;
    let name='';try{name=strRaw(skillCfgIns()?.getCfgBySkillIdAndLv?.(numOf(id),level)?.[2]??'');}catch(_){}
    const normalized=normName(name);
    return includesStr(normalized,'hang ma chan quyet');
  })),"hangMaSkillName");
  function tqMpackExtraAllowed(value){
    const id=numOf(value);
    if(!tqMpack.enabled||!tqFive?.active()||!tqFive.allowsTuyetHoc()||
       basicSolo4100Active()||transforming()||
       !isSafeInt(id)||id<1||isBasic(id)||id>=1001&&id<=1008)return false;
    if(!candidate(id)||!hangMaSkillName(id))return false;
    // Real native _c7t() builds selector rows from _vX.ins.skills, not
    // the parallel player model which can be incomplete or stale.
    const nativeList=(typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills;
    const playerList=combatIns()?.skills;
    const learned=isArr(nativeList)?nativeList:playerList;
    const entry=learnedEntry(learned,id);
    const lv=numOf(entry?.[1]);
    if(!entry||!isSafeInt(lv)||lv<1)return false;
    let cfg;
    try{cfg=skillCfgIns()?.getCfgBySkillIdAndLv?.(id,lv);}catch(_){return false;}
    if(!isArr(cfg)||numOf(cfg[1])!==id||numOf(cfg[4])!==1||
       /chủ động\s*$/i.test(strRaw(cfg[2]??'')))return false;
    const maps=cfg[17];
    if(isArr(maps)&&lenOf(maps)&&!hasMap(maps))return false;
    return true;
  }
__esmLocal172=tqMpackExtraAllowed;

  function tqActiveExtraIds(){
    if(!tqMpack.enabled||!tqFive?.active()||!tqFive.allowsTuyetHoc())return [];
    const r=role();
    const seen=newSet(),ids=[];
    for(const rows of [r.s?._rtt,r.s?._wet]){
      if(!isArr(rows))continue;
      for(const row of rows){
        const id=numOf(row?.[0]);
        if(hasIn(seen,id))continue;
        addToSet(seen,id);
        if(tqMpackExtraAllowed(id))pushTo(ids,id);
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
    if(isArr(list))len=lenOf(list);
    else if(list)for(const k in list)len++;
    if(list&&list===cloakIllusion.listRef&&len===cloakIllusion.listLen)return cloakIllusion.ids;
    cloakIllusion.listRef=list??null;cloakIllusion.listLen=len;
    const rows=[];
    if(isArr(list))for(const row of list)pushTo(rows,row);
    else if(list)for(const k in list)pushTo(rows,list[k]);
    // Cloak skills are 3901..3925 (owner6, cloakContext type13): the
    // catalog filter used to remove them and the player selector never
    // contains owner6 rows, so keep the id range explicitly.
    const cloakSet=newSet();
    for(const row of rows){const id=numOf(row?.[0]??row?.id??row);
      if(isSafeInt(id)&&id>=3901&&id<=3925&&varietySafe(id))addToSet(cloakSet,id);}
    cloakIllusion.ids=sortedSet(cloakSet);
    return cloakIllusion.ids;
  }
  const cloakIllusionId=__captureESMFunction((id=>cloakIllusion.enabled&&(refreshCloakIllusion(),hasId(cloakIllusion.ids,numOf(id)))),"cloakIllusionId");
  const tqSelectableNative=__captureESMFunction((__esmLocal179=(id=>{
    const skillId=numOf(id);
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
  let varietyMemo=newMap();
  // The sweep resets this cache on every ask, and the ask path runs at the scan
  // cadence. Allocating a fresh Map each time was pure garbage in the game
  // frame; clearing the same instance is semantically identical and free.
  function resetVarietyMemo(){if(sizeOf(varietyMemo))clearMap(varietyMemo);return 0;}
  function tqSkillVariety(id){
    const n=numOf(id);
    const hit=getFrom(varietyMemo,n);
    if(hit!==undefined)return hit;
    let value=0;try{value=num0(skillCfgIns()?.getSkillVariety?.(n));}catch(_){value=0;}
    setIn(varietyMemo,n,value);
    return value;
  }
  function varietySafe(id){const v=tqSkillVariety(id);return v!==2&&v!==3;}
  function tqSkillThuong(id){
    const n=numOf(id);
    if(!isSafeInt(n)||!hasIn(PLAYER_BASIC_SET,n))return false;
    const variety=tqSkillVariety(n);return variety!==2&&variety!==3;
  }
  function tqThuongRowReady(row,now=nowMs()){
    const id=numOf(row?.[0]);
    return tqSkillThuong(id)&&finiteNum(row?.[1])&&numOf(row[1])<now;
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
    for(const row of isArr(rows)?rows:[]){
      if(numOf(row?.[0])!==numOf(id))continue;
      const due=numOf(row?.[1]),len=numOf(row?.[2]);
      // row[2] is a duration in ms (measured 7000..30000). A timestamp or any
      // other shape would make castAt+dur unreachable and park that Tuyet Hoc
      // for the rest of the session, so anything outside a sane cooldown window
      // is ignored instead of trusted.
      if(isFiniteNum(len)&&len>0&&len<=120000){dur=len;if(!ST.thRealDur)ST.thRealDur={};ST.thRealDur[numOf(id)]=len;}
      // Client row[1] is a dueAt timestamp (castAt+dur), never lastCastAt:
      // selector advances it on native cast. A past due therefore means the
      // cast happened at due-dur; treating due itself as castAt held a TH
      // cast natively (92/07/manual) for a second full cooldown.
      if(isFiniteNum(due)&&due>0&&dur>0)last=maxNum(last,due-dur);
      break;
    }
    const castAt=maxNum(last,num0(ST.thCastAt?.[numOf(id)]));
    // Fail CLOSED once we know we cast it. A row whose duration the selector no
    // longer publishes (a learned Tuyet Hoc that is not in the current _rtt, or a
    // row carrying len=0) used to return 0 = "always castable", so the same skill
    // was offered again on the very next weave slot and the server dropped it.
    // Live 2026-12-09 (Thien Quan, 304 units): 56 TH asks produced 22 hits, i.e.
    // 34 unconfirmed = 61% refused, with 1008 at 0/3. TH_MIN_DUR_MS can only
    // under-wait a real 7..30s cooldown, never over-wait it, and a skill we have
    // never cast still fails open, so a first cast is never blocked.
    const knownDur=numOf(ST.thRealDur?.[numOf(id)]||0);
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
    if(thCooldownZero())return 0;
    return nonNeg(castAt+durEff-now);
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
  function thRejectOff(){return numOf(W.KVPV_TH_REJECT_BACKOFF_MS)===0;}
  // Default ON (2026-12-14): do not stamp 0 here. thRejectBaseMs() falls back
  // to 4000 when the knob is unset; an explicit runtime 0 still opts out.
  function thRejectBaseMs(){const n=numOf(W.KVPV_TH_REJECT_BACKOFF_MS??2000);return isFiniteNum(n)?maxNum(1000,minNum(60000,n)):2000;}
  function thRejectCapMs(id){
    const base=thRejectBaseMs(),real=numOf(ST.thRealDur?.[numOf(id)]||0);
    // Ceiling = the client's own cooldown when it published one, otherwise a
    // generous 30 s. Falling back to `base` here would silently collapse the
    // ramp to a flat floor: Math.min(cap, prev*2) with cap===base stops at the
    // first step, which is exactly the flat 6 s this pass replaced - and worse,
    // because the floor moved 6 s -> 4 s. An unknown duration must widen the
    // ceiling, not narrow it.
    const ceil=real>0?real:30000;
    return maxNum(base,minNum(60000,ceil));
  }
  function thReject(id,t=nowMs()){
    if(thRejectOff())return;
    const n=numOf(id);if(!(n>=1001&&n<=1008))return;
    if(!ST.thRejectAt)ST.thRejectAt={};
    if(!ST.thRejectMs)ST.thRejectMs={};
    if(!ST.thRejectLevel)ST.thRejectLevel={};
    const level=(num0(ST.thRejectLevel[n]))+1;
    ST.thRejectLevel[n]=level;
    ST.thRejectMs[n]=minNum(thRejectCapMs(n),thRejectBaseMs()*2**(level-1));
    ST.thRejectAt[n]=t;
    bump('thRejectHeld');
  }
  function thRejectReset(id){
    const n=numOf(id);if(!(n>=1001&&n<=1008))return;
    if(ST.thRejectLevel)ST.thRejectLevel[n]=0;
  }
  function thRejected(id,now=nowMs()){
    if(thRejectOff())return false;
    if(!ST.thRejectAt)return false;
    const n=numOf(id),at=numOf(ST.thRejectAt[n]||0);
    if(!(at>0))return false;
    return now-at<numOf(ST.thRejectMs?.[n]||thRejectBaseMs());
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
  function thSelfHold(id,t=nowMs()){
    const n=numOf(id);
    if(!(n>=1001&&n<=1008))return false;
    // A confirmed hit resets the reject ramp even when no real duration was
    // published; the hold below is the real cooldown, not a rejection.
    thRejectReset(n);
    if(thRejectOff())return false;
    const real=numOf(ST.thRealDur?.[n]||0);
    if(!(real>0))return false;
    if(!ST.thRejectAt)ST.thRejectAt={};
    if(!ST.thRejectMs)ST.thRejectMs={};
    // Anchor at cast time, not hit time: CD runs from the cast, so holding
    // a full CD from the 1012 arrival over-waits by hit latency (0.2-1.3s).
    const castAt=num0(ST.thCastAt?.[n]);
    ST.thRejectAt[n]=castAt>0&&castAt<=t?castAt:t;
    ST.thRejectMs[n]=maxNum(thRejectBaseMs(),minNum(60000,real));
    bump('thSelfHeld');
    return true;
  }
  function tqTuyetHocOwned(row){
    const id=numOf(row?.[0]);
    if(!catalogActiveId(id))return false;
    if(id>=3901&&id<=3925||id>=7700&&id<=7799)return false;
    const variety=tqSkillVariety(id);if(variety===2||variety===3)return false;
    // TH pool cfg gate: type1 + scene whitelist when cfg publishes them.
    try{const learned=combatIns()?.skills??[];
      const lv=numOr(learnedEntry(learned,id)?.[1],1);
      const cfg=skillCfgIns()?.getCfgBySkillIdAndLv?.(id,lv);
      if(cfg){if(numOf(cfg[4])!==1)return false;
        const maps=cfg[17];
        if(isArr(maps)&&lenOf(maps)&&!hasMap(maps))return false;}
    }catch(_){}
    return hasRowRef(role().s?._rtt,row,id);
  }
  // Sweep-hot: tqTuyetHocOwned does a learned.find + cfg lookup per row.
  // Owned set only changes with roster/learned ids or scene whitelist.
  let tqLearnedCache=null,tqLearnedSig='';
  function tqLearnedTuyetHocIds(){
    const rows=role().s?._rtt??[];
    const learned=(typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills??combatIns()?.skills??[];
    const sig=scene()+'|'+rowIdsSig(rows)+'|'+(isArr(learned)?rowIdsSig(learned):'');
    if(tqLearnedCache&&sig===tqLearnedSig)return copyList(tqLearnedCache);
    const fromRows=[];for(const row of (isArr(rows)?rows:[]))if(tqTuyetHocOwned(row))pushTo(fromRows,numOf(row[0]));
    const fromLearned=[];for(const row of (isArr(learned)?learned:[])){const id=numOf(row?.[0]);if(catalogActiveId(id)&&varietySafe(id))pushTo(fromLearned,id);}
    const out=sortedSet(newSet(concatRows(fromRows,fromLearned)));
    tqLearnedCache=out;tqLearnedSig=sig;return copyList(out);
  }
  function tqActiveRowReady(row,now=nowMs()){
    const id=numOf(row?.[0]);
    if(!isSafeInt(id)||tqSkillThuong(id)||isBasic(id))return false;
    const variety=tqSkillVariety(id);if(variety===2||variety===3)return false;
    if(!finiteNum(row?.[1])||numOf(row[1])>=now||!candidate(id))return false;
    return hasRowRef(role().s?._rtt,row,id);
  }
  function tqLiveSelection(id){
    const token=ST.tqSelectedNative,now=nowMs();
    return token?.id===numOf(id)&&token.targetId===identity(role().c?.target)&&token.scene===scene()&&now-token.at>=0&&now-token.at<=40;
  }
  // Shared by every PvE owner. Skill thường and Tuyệt Học share one ask window.
  function sweepPick(pick,selector,rows,common,mode){
    W.KVPV_SKILL_SWEEP_CALL=true;
    try{return numOf(guardedNative(pick,selector,[rows,common,mode]));}
    finally{W.KVPV_SKILL_SWEEP_CALL=false;}
  }
  const gapRetreat={until:0,armed:0,role:null,target:null,sawClose:false,lastMove:0};
  // 8006 is a leap toward the target, so it is incompatible with the fixed
  // 310 standoff. It stays opt-in on the two tower maps; the radial retreat
  // is kept for the manual trial via configureTowerJump({enabled:true}).
  const TOWER_JUMP_SCOPES=freezeObj(['LINH'+'_LUNG','PHU'+'_VAN']);
  const towerJump={enabled:false,retreatMs:1200};
  const towerJumpScope=__captureESMFunction((()=>towerJump.enabled&&isTowerKind(scopeStatus()?.kind)),"towerJumpScope");
  function gapPoint(entity){const p=entity?.property?.get?.('position'),x=numOf(p?.x),y=numOf(p?.y);return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&isFiniteNum(x)&&isFiniteNum(y)?{x,y}:null;}
  function gapSelector(role){const key=W._d?._Yct?._Eet;return key?role?.getComponent?.(key):null;}
  function gapMover(role){const key=W._d?._Yct?._zet;return key?role?.getComponent?.(key):null;}
  function gapDistance(){const a=gapPoint(gapRetreat.role),b=gapPoint(gapRetreat.target);return a&&b?distXY(a.x,a.y,b.x,b.y):NaN;}
  function gapSkill(role,skillId){const selector=gapSelector(role),n=numOf(skillId);return n>0&&(hasIn(JUMP_SKILL_SET,n)||n===numOf(selector?._Let?.[0])||n===numOf(selector?._ket?.[0]));}
  function farRetreatGoal(){return farRingBoss()?farRingGoal():310;} // ordinary-map retreat stays 310
  function moveToRing(){
    const a=gapPoint(gapRetreat.role),b=gapPoint(gapRetreat.target),d=gapDistance();
    if(!a||!b||d<1)return false;
    const now=nowMs();if(now-gapRetreat.lastMove<200)return true;
    const mover=gapMover(gapRetreat.role);if(!isFn(mover?.moveTo))return false;
    const goal=farRetreatGoal(),x=b.x+(a.x-b.x)*goal/d,y=b.y+(a.y-b.y)*goal/d;
    if(!isFiniteNum(x)||!isFiniteNum(y))return false;
    mover.moveTo(x,y);gapRetreat.lastMove=now;return true;
  }
  function gapHolding(){
    // A gap retreat can survive a map handoff into a fixed standoff scope.
    // standStill has its own radial controller and its exact-waypoint gate, so
    // keeping the 2.5s gap hold here only suppresses the first casts on the
    // new boss and looks like a freeze.
    if(tqStandStill()){gapRetreat.until=0;return false;}
    if(!gapRetreat.until||nowMs()>gapRetreat.until){gapRetreat.until=0;return false;}
    const d=gapDistance(),goal=farRetreatGoal(),close=farRingBoss()?farRingMin():300;
    if(moveAttack()?.allow?.(d,goal)===true){gapRetreat.until=0;moveAttack()?.hold?.();return false;}
    if(isFiniteNum(d)&&d<close)gapRetreat.sawClose=true;
    if(nowMs()-gapRetreat.armed<400)return true;
    const settle=farRingBoss()&&!farStandoffOff()?10:8;
    if(isFiniteNum(d)&&near(d,goal,settle)&&(gapRetreat.sawClose||nowMs()-gapRetreat.armed>700)){gapRetreat.until=0;return false;}
    moveToRing();return true;
  }
  function gapSkillRetreat(role,target,skillId){
    if(tqStandStill())return false;
    if(!gapSkill(role,skillId)||!target)return false;
    const now=nowMs(),tower=towerJumpScope();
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
    if(!isArr(rows))return rows;
    const scale=numOf(nativeCooldown.scale);
    if(!isFiniteNum(scale)||scale<=0||scale>=1)return rows;
    const out=[];
    for(const row of rows){
      if(!isArr(row)){pushTo(out,row);continue;}
      const due=numOf(row[1]);
      if(!isFiniteNum(due)||due<=now){pushTo(out,row);continue;}
      const copy=copyList(row);copy[1]=now+(due-now)*scale;pushTo(out,copy);}
    return out;
  }
  function nativeCooldownStatus(){return {scale:nativeCooldown.scale,divisor:roundNum(1/nativeCooldown.scale)};}
  function configureNativeCooldown(config={}){
    if(config.scale!==undefined&&(!finiteNum(config.scale)||numOf(config.scale)<0||numOf(config.scale)>1))
      throwErr('Native cooldown scale must be 0..1');
    if(config.scale!==undefined)nativeCooldown.scale=numOf(config.scale);
    return nativeCooldownStatus();
  }
  W.KVPV_NATIVE_COOLDOWN=freezeObj({configure:configureNativeCooldown,status:nativeCooldownStatus});
  // Pick the highest verified-damage ready skill on every map. Keep a periodic
  // round-robin turn so procs and variety still get exercised.
  const damageFirst={enabled:true,fairEvery:8};
  function damageFirstStatus(){return {enabled:damageFirst.enabled,fairEvery:damageFirst.fairEvery};}
  function configureDamageFirst(config={}){
    if(config.enabled!==undefined&&!isBool(config.enabled))throwErr('Damage-first.enabled must be a boolean');
    if(config.fairEvery!==undefined&&(!isSafeInt(config.fairEvery)||config.fairEvery<2||config.fairEvery>64))
      throwErr('Damage-first.fairEvery must be an integer 2..64');
    if(config.enabled!==undefined)damageFirst.enabled=config.enabled;
    if(config.fairEvery!==undefined)damageFirst.fairEvery=config.fairEvery;
    return damageFirstStatus();
  }
  W.KVPV_DAMAGE_FIRST=freezeObj({configure:configureDamageFirst,status:damageFirstStatus});
  let playerAskDepth=0;
  function guardedNative(native,ctx,args){
    const now=nowMs();
    const reserved=askOpen()===true;
    if(!reserved&&playerAskDepth===0&&now-playerAskAt()<askGap())return -1;
    if(!reserved&&playerAskDepth===0)setPlayerAskAt(now);
    playerAskDepth++;
    try{
      const pass=isArr(args)&&args[2]===1?[compressedRows(args[0],now),compressedRows(args[1],now),args[2]]:args;
      return applyFn(native,ctx,pass);
    }finally{playerAskDepth--;}
  }
  function formTransformed(){const api=transformApi();return api?.isEnabled?.()===true&&api?.transformed?.()===true;}
  function formSkillId(id){return formTransformed()&&transformApi()?.has?.(numOf(id))===true;}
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

  const burstState={key:'',startedAt:0,endsAt:0,casts:0,thCasts:0,lastThAt:0,thSkips:0,bySkill:nullObj()};
  // The burst order helper rebuilds a Map + Set and sorts with a catalog lookup
  // per comparison. It only depends on the ready id set and the burst window, so
  // cache it for the life of one window instead of recomputing on every ask.
  const burstOrderCache={key:'',ids:null};
  // Read-only A/B lab: a run only switches the existing opt-in burst flag and
  // reads combat metrics. It never casts, moves, changes cooldown/range/target
  // or touches proc rows. Runs are kept in memory and capped at 20.
  const burstLab={runs:[],current:null};
  const BURST_LAB_MODES=freezeObj(['native','burst']);
  const BURST_LAB_LIMIT=20;
  function burstLabEncounter(report,key){
    if(!report)return null;
    if(report.current&&(!key||report.current.key===key))return report.current;
    const completed=isArr(report.completed)?report.completed:[];
    for(let i=lenOf(completed)-1;i>=0;i--){if(!key||completed[i]?.key===key)return completed[i];}
    return null;
  }
  function burstLabStatus(){
    return {current:burstLab.current?copyObj(burstLab.current):null,runs:lenOf(burstLab.runs),limit:BURST_LAB_LIMIT};
  }
  function measureStart(label='run',options={}){
    const cfg=isObj(options)&&!isArr(options)?options:{};
    const mode=cfg.mode??'burst';
    if(!hasId(BURST_LAB_MODES,mode))throwErr('Burst measurement mode must be native or burst');
    const text=trimStr(strRaw(label??'run')).slice(0,40)||'run';
    const windowMs=numOf(cfg.windowMs??comboPolicy.burstWindowMs);
    if(!isSafeInt(windowMs)||windowMs<5000||windowMs>300000)throwErr('Burst measurement windowMs must be an integer 5000..300000');
    configureCombo({burst:{enabled:mode==='burst',windowMs}});
    let encounter=null;
    try{encounter=metrics?.report?.()?.current??null;}catch(_){}
    burstLab.current={label:text,mode,windowMs,startedAt:nowMs(),encounterKey:encounter?.key??null,encounterStartedAt:encounter?.startedAt??null};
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
    const lateStartMs=finiteNum(encounter?.startedAt)?nonNeg(current.startedAt-numOf(encounter.startedAt)):null;
    const bySkill=[];for(const row of headList(window?.bySkill,16)){
      const id=numOf(row?.id);if(isSafeInt(id))
        pushTo(bySkill,{id,casts:num0(row?.casts),hits:num0(row?.hits),matchedDamage:num0(row?.matchedDamage)});}
    const run={label:current.label,mode:current.mode,windowMs:current.windowMs,
      encounterKey:current.encounterKey??null,startedAt:current.startedAt,endedAt:nowMs(),
      lateStartMs,complete:window?.complete??false,
      comparable:boolOf(encounter)&&(lateStartMs===null||lateStartMs<=1000)&&(window?.complete??false),
      casts:window?.casts??0,matchedDamage:window?.matchedDamage??0,matchedDps:window?.matchedDps??null,
      bySkill,
      burstEnabledAtStop:status.burst30s?.enabled??null,
      note:encounter?null:'Không thấy encounter metrics; phiên đo không so sánh được.'};
    pushTo(burstLab.runs,run);
    trimList(burstLab.runs,BURST_LAB_LIMIT);
    burstLab.current=null;
    return run;
  }
  function measurements(){
    return {current:burstLab.current?copyObj(burstLab.current):null,runs:copyList(burstLab.runs),limit:BURST_LAB_LIMIT};
  }
  function recentRuns(runs){const out=[];
    for(const r of tailList(runs,3))pushTo(out,{label:r.label,matchedDamage:r.matchedDamage,matchedDps:r.matchedDps,comparable:r.comparable});
    return out;}
  function measureCompare(){
    const groups={native:[],burst:[]};
    for(const run of burstLab.runs)if(groups[run.mode])pushTo(groups[run.mode],run);
    function summarize(mode){
      const runs=groups[mode],usable=[];
      for(const r of runs)if(r.comparable)pushTo(usable,r);
      const best=(arr,key)=>{let top=null;
        for(const r of arr)if(!top||(num0(r[key]))>(num0(top[key])))top=r;
        return top;};
      const avg=(arr,key)=>{if(!lenOf(arr))return null;let n=0;
        for(const r of arr)n+=num0(r[key]);return n/lenOf(arr);};
      const bestDamage=best(usable,'matchedDamage'),bestDps=best(usable,'matchedDps');
      return {mode,runs:lenOf(runs),comparable:lenOf(usable),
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
      if(!hasId(COMBO_SOURCES,config.source))throwErr('Combo source must be native or custom');
      comboPolicy.source=config.source;
    }
    if(config.cadence!==undefined){
      const value=numOf(config.cadence);
      if(!isInt(value)||value<1||value>60)throwErr('Combo cadence must be an integer 1..60');
      comboPolicy.cadence=value;
    }
    if(config.basicOrder!==undefined){
      if(!isArr(config.basicOrder)||lenOf(config.basicOrder)<1||lenOf(config.basicOrder)>lenOf(SKILL_CATALOG_BASIC_IDS))
        throwErr('Combo basicOrder must be a non-empty catalog basic id list');
      const normalized=numberIds(config.basicOrder);
      if(!validOrder(normalized,catalogBasicId))
        throwErr('Combo basicOrder must contain unique catalog basic ids');
      comboPolicy.basicOrder=freezeObj(normalized);
    }
    if(config.thOrder!==undefined){
      if(!isArr(config.thOrder)||lenOf(config.thOrder)<1||lenOf(config.thOrder)>lenOf(SKILL_CATALOG_ACTIVE_IDS))
        throwErr('Combo thOrder must be a non-empty catalog active id list');
      const normalized=numberIds(config.thOrder);
      if(!validOrder(normalized,catalogActiveId))
        throwErr('Combo thOrder must contain unique catalog active ids');
      comboPolicy.thOrder=freezeObj(normalized);
    }
    if(config.jumpInBasic!==undefined){
      if(!isBool(config.jumpInBasic))throwErr('Combo jumpInBasic must be a boolean');
      comboPolicy.jumpInBasic=config.jumpInBasic;
    }
    if(config.farRingJump!==undefined){
      if(!isBool(config.farRingJump))throwErr('Combo farRingJump must be a boolean');
      comboPolicy.farRingJump=config.farRingJump;
    }
    if(config.burst!==undefined){
      if(!isObj(config.burst)||isArr(config.burst))throwErr('Combo burst must be an object');
      if(config.burst.enabled!==undefined){
        if(!isBool(config.burst.enabled))throwErr('Combo burst.enabled must be a boolean');
        // Installers always pass false; only an explicit console call arms the
        // read-only 30s reorder window. Keep that opt-in through map handoffs.
        comboPolicy.burstEnabled=config.burst.enabled===true;
        comboPolicy.burstManual=comboPolicy.burstEnabled;
      }
      if(config.burst.windowMs!==undefined){
        const value=numOf(config.burst.windowMs);
        if(!isSafeInt(value)||value<5000||value>300000)throwErr('Combo burst.windowMs must be an integer 5000..300000');
        comboPolicy.burstWindowMs=value;
      }
      if(config.burst.activeOrder!==undefined){
        if(!isArr(config.burst.activeOrder)||lenOf(config.burst.activeOrder)<1||lenOf(config.burst.activeOrder)>lenOf(SKILL_CATALOG_ACTIVE_IDS))
          throwErr('Combo burst.activeOrder must be a non-empty catalog active id list');
        const normalized=numberIds(config.burst.activeOrder);
        if(!validOrder(normalized,catalogActiveId))
          throwErr('Combo burst.activeOrder must contain unique catalog active ids');
        comboPolicy.burstActiveOrder=freezeObj(normalized);
      }
      if(config.burst.thGapMs!==undefined){
        const value=numOf(config.burst.thGapMs);
        if(!isSafeInt(value)||value<10||value>30000)throwErr('Combo burst.thGapMs must be an integer 10..30000');
        comboPolicy.burstThGapMs=value;
      }
      burstState.key='';burstState.startedAt=0;burstState.endsAt=0;burstState.casts=0;
      burstState.thCasts=0;burstState.lastThAt=0;burstState.thSkips=0;burstState.bySkill=nullObj();
      burstOrderCache.key='';burstOrderCache.ids=null;
    }
    const strict={};let strictCount=0;
    if(config.strictChain!==undefined){
      if(!isBool(config.strictChain))throwErr('Combo strictChain must be a boolean');
      strict.strictChain=config.strictChain;strictCount++;comboPolicy.strictChain=config.strictChain;
    }
    for(const [key,min,max] of [['chainTimeoutMs',100,3000],['chainMaxMisses',1,5],['chainBackoffMs',100,10000]]){
      if(config[key]===undefined)continue;
      const value=numOf(config[key]);
      if(!isSafeInt(value)||value<min||value>max)throwErr('Combo '+key+' must be an integer '+min+'..'+max);
      strict[key]=value;strictCount++;comboPolicy[key]=value;
    }
    if(strictCount>0)castVerify()?.configureChain?.(strict);
    return comboStatus();
  }
  function towerJumpStatus(){
    return {enabled:towerJump.enabled,retreatMs:towerJump.retreatMs,
      scopes:copyList(TOWER_JUMP_SCOPES),activeScope:towerJumpScope(),
      jumpInBasic:comboPolicy.jumpInBasic,farRingJump:comboPolicy.farRingJump};
  }
  function configureTowerJump(config={}){
    if(config.enabled!==undefined&&!isBool(config.enabled))throwErr('Tower jump.enabled must be a boolean');
    if(config.retreatMs!==undefined&&(!isSafeInt(config.retreatMs)||config.retreatMs<200||config.retreatMs>2500))
      throwErr('Tower jump.retreatMs must be an integer 200..2500');
    if(config.enabled!==undefined)towerJump.enabled=config.enabled;
    if(config.retreatMs!==undefined)towerJump.retreatMs=config.retreatMs;
    comboPolicy.jumpInBasic=towerJump.enabled;
    comboPolicy.farRingJump=towerJump.enabled;
    return towerJumpStatus();
  }
  function cloakIllusionStatus(){return {enabled:cloakIllusion.enabled,ids:copyList(refreshCloakIllusion())};}
  function configureCloakIllusion(config={}){
    if(config.enabled!==undefined&&!isBool(config.enabled))throwErr('Cloak illusion.enabled must be a boolean');
    if(config.enabled!==undefined)cloakIllusion.enabled=config.enabled;
    return cloakIllusionStatus();
  }
  function bossBurstStatus(){
    const now=nowMs(),metric=combatBurstWindow(metrics?.report?.()?.current,comboPolicy.burstWindowMs);
    return {enabled:comboPolicy.burstEnabled,manual:comboPolicy.burstManual,windowMs:comboPolicy.burstWindowMs,
      active:comboPolicy.burstEnabled===true&&boolOf(burstState.key)&&now<burstState.endsAt,startedAt:burstState.startedAt||null,endsAt:burstState.endsAt||null,
      casts:burstState.casts,thCasts:burstState.thCasts,thGapMs:comboPolicy.burstThGapMs,
      thGapLeftMs:burstState.lastThAt?nonNeg(comboPolicy.burstThGapMs-(now-burstState.lastThAt)):0,
      lastThAt:burstState.lastThAt||null,thSkips:burstState.thSkips,
      matchedDamage:metric?.matchedDamage??0,matchedDps:metric?.matchedDps??null,
      complete:metric?.complete??false,bySkill:metric?.bySkill??[],
      activeOrderTop:headList(comboPolicy.burstActiveOrder,16),
      source:'catalog direct damage multiplier, ready variety-safe active rows only',
      note:'Burst reorders only native-validated ready Tuyet Hoc rows during the first 30s of an encounter. It preserves cooldown, range, target and proc safety; it cannot force a server hit or kill. It is ON by default on every map and survives map handoffs; configure({burst:{enabled:false}}) is the explicit opt-out and automatic installers never re-arm it. thGapMs is the wall-clock floor between two burst actives: the house rule (8 basics + 3s) is replaced by this gap, not removed. Raise it if the client stutters.'};
  }
  function copyBatches(list){const out=[];for(const g of list)
      pushTo(out,mergeObj(g,{readyIds:g.readyIds?copyList(g.readyIds):undefined,
        attempted:g.attempted?copyList(g.attempted):undefined,
        selectorRejected:g.selectorRejected?copyList(g.selectorRejected):undefined,
        confirmed:g.confirmed?copyList(g.confirmed):undefined}));
    return out;}
  function skillsRows(ready,occ){const out=[];for(const x of ready)
      pushTo(out,mergeObj(mergeObj(x,stats(occ,x.id)),{verifiedDistance:supportedDistance(occ,x.id),verified:verified(occ,x.id)}));
    return out;}
  function measuredRows(map){const out=[];for(const [id,x] of map){
      const gaps=isArr(x.recentGap)?x.recentGap:[];
      const recent=isArr(x.recent)?x.recent:[];
      let sumGap=0,sumDmg=0;
      for(const v of gaps)sumGap+=num0(v);
      for(const v of recent)sumDmg+=num0(v);
      const att=(num0(x.hits))+(num0(x.dodges));
      pushTo(out,{id,hits:x.hits,dodges:num0(x.dodges),attempts:att,
        meanDamage:x.hits?x.damage/x.hits:null,
        damagePerAttempt:att?x.damage/att:null,
        meanGapMs:lenOf(gaps)?sumGap/lenOf(gaps):null,
        damagePerMs:lenOf(gaps)>=3&&sumGap>0?sumDmg/sumGap:null});}
    return out;}
  function recentRows(map){const out=[];for(const [id,x] of map)
      pushTo(out,{id,hits:x.hits,recentHits:x.recent?.length??0,recentMeanDamage:apexDamage(x),robustScore:apexRobustDamage(x),critRate:x.critRate??null});
    return out;}
  function idsOf(list){const out=[];for(const x of list)pushTo(out,x.id);return out;}
  function selectorRow(s,id){for(const rows of [s?._rtt,s?._wet])
      if(isArr(rows))for(const x of rows)if(numOf(x?.[0])===id)return x;
    return undefined;}
  function gapsMs(){const out=[];for(let i=1;i<lenOf(ST.thHitAt);i++)pushTo(out,ST.thHitAt[i]-ST.thHitAt[i-1]);return out;}
  function copyById(src){const out={};for(const k in src)out[k]=copyObj(src[k]);return out;}
  function copyRows(list){const out=[];for(const x of list)pushTo(out,copyObj(x));return out;}
  function holySeen(){const out={};
    for(const id in nativeOrderState.holy.seen){const rec=nativeOrderState.holy.seen[id];
      out[id]={count:rec.count,firstAt:rec.firstAt,lastAt:rec.lastAt,scene:rec.scene,rowAt:rec.rowAt};}
    return out;}
  function comboStatus(){return {source:comboPolicy.source,cadence:comboPolicy.cadence,askGapMs:askGap(),selection:'damage_first',
    askChain:{tries:ST.askTries,firstHit:ST.askFirstHit,fallbacks:ST.askFallbacks,misses:ST.askMisses,
      hitRatePct:ST.askTries>0?round1(ST.askFirstHit*100/ST.askTries):null,
      thCooldownSkips:ST.thCooldownSkips,thCooldownBasicFills:ST.thCooldownBasicFills??0,thAnimationSkips:ST.thAnimationSkips??0,thBasicFirstSkips:ST.thBasicFirstSkips??0,towerBasicFirst:CFG.towerBasicFirst!==false,thCastAt:copyObj(ST.thCastAt),extraHits:ST.extraHits,
      sweepFellBack:ST.sweepFellBack??0,thValuePromotions:ST.thValuePromotions??0,
      note:'Fallback chain tries up to 5 ready candidates per ask so a native rejection no longer wastes the slot. thCooldownSkips counts episodes where the armed weave found every Tuyet Hoc inside its native cooldown (one per episode, not per ask, because the weave is now held armed while the pool is empty); thCastAt is the per-skill stamp the sweep keeps for them. extraHits counts second damage numbers (shens component, 2-hit Tuyet Hoc) credited to the cast that already matched.'},
    basicOrder:copyList(comboPolicy.basicOrder),jumpSkillIds:copyList(JUMP_SKILL_IDS),thOrder:copyList(comboPolicy.thOrder),burst30s:bossBurstStatus(),burstLab:burstLabStatus(),
    jump:{inBasic:comboPolicy.jumpInBasic===true,jumpSkips:ST.jumpInBasicSkips,
      note:towerJumpScope()?'8006 is enabled for Linh Lung / Phu Van; radial retreat starts immediately':'8006 is off in the automatic basic pool, including both tower maps, so a leap cannot break the fixed 310 standoff. configureTowerJump({enabled:true}) opts back in.'},
    farRing:{active:farRingBoss(),standoffEnabled:!farStandoffOff(),goal:farRingGoal(),min:farRingMin(),max:farRingMax(),settleEpsilon:FAR_SETTLE_EPSILON,tqGoalExact:true,tqGoalEpsilon:TQ_GOAL_EPSILON,tqCastBand:TQ_CAST_BAND,jumpAllowed:comboPolicy.farRingJump===true,jumpSkips:ST.farRingJumpSkips},
    catalog:{meta:SKILL_CATALOG_META,basicCount:lenOf(SKILL_CATALOG_BASIC_IDS),activeCount:lenOf(SKILL_CATALOG_ACTIVE_IDS),
      excludedCount:lenOf(SKILL_CATALOG_EXCLUDED_IDS),basicIds:copyList(SKILL_CATALOG_BASIC_IDS),activeIds:copyList(SKILL_CATALOG_ACTIVE_IDS),
      playerZeroMsBasicIds:copyList(SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS),bossZeroMsBasicIds:copyList(BOSS_ZERO_MS_BASIC_IDS),
      note:'8001-8005 and 8007-8009 are player 0ms basics; 8006 is a 10s jump. 8016-8020 are boss-only 0ms rows and are never cast by the player controller.'},
    nativeBase:{basic:copyList(nativeOrderState.basic),th:copyList(nativeOrderState.th),at:nativeOrderState.at,scene:nativeOrderState.scene,fallback:nativeOrderState.fallback},
    nativeHoly:{parents:copyList(nativeOrderState.holy.parents),children:copyList(nativeOrderState.holy.children),at:nativeOrderState.holy.at,count:nativeOrderState.holy.count,
      transform:nativeOrderState.holy.transform,
      seen:holySeen()},
    holyProcTag:holyTagStatus(),
    strictChain:comboPolicy.strictChain,chainTimeoutMs:comboPolicy.chainTimeoutMs,
    chainMaxMisses:comboPolicy.chainMaxMisses,chainBackoffMs:comboPolicy.chainBackoffMs,
    chain:castVerify()?.chainStatus?.()??{enabled:false,available:false},
    holyRelicProcs:{parentIds:copyList(HOLY_RELIC_PROC.parentIds),childIds:copyList(HOLY_RELIC_PROC.childIds),
      childVariety:HOLY_RELIC_PROC.childVariety,excludedFromCombo:HOLY_RELIC_PROC.excludedFromCombo,
      nativeMayDisplay:HOLY_RELIC_PROC.nativeMayDisplay,reason:HOLY_RELIC_PROC.reason},
    useReadyRowsOnly:true,nativeCooldownPreserved:true,nativeRangePreserved:true,nativeSelectorOnly:true,
    note:'source native keeps the runtime _rtt/_wet order as fallback and tunes only within each group by verified damage; an empty capture marks fallback but keeps the last known native order. source custom restores the configured basicOrder/thOrder fallback. Jump 8006 stays last in native mode until ready and re-enters the 310 ring. Strict chain waits for unique server damage proof and lowers DPS; it cannot force a server hit. Burst30s reorders native-validated ready active rows by catalog damage and replaces the "8 basics + 3s" house rule with burstThGapMs (default 1500 ms) so the client keeps up; it never changes cooldown, range, target or proc safety. Thanh Trang proc children 3022/3032 stay outside the manual combo.'};}
  let comboCaptureSig='';
  function comboCaptureRows(selector){
    resetVarietyMemo();
    if(comboPolicy.source!=='native')return false;
    const active=isArr(selector?._rtt)?selector._rtt:[];
    const common=isArr(selector?._wet)?selector._wet:[];
    // Every ask rebuilt the roster/holy telemetry from the same native rows.
    // The capture only depends on the row id sequence, scene and transform
    // state; an identical signature means identical telemetry (holy proc
    // appearance changes the id sequence), so just refresh the timestamp.
    const sig=scene()+'/'+(formTransformed()?1:0)+'/'+
      rowIdsSig(active)+'|'+
      rowIdsSig(common)+'|'+
      numOf(selector?._Let?.[0]||0)+','+numOf(selector?._ket?.[0]||0);
    if(sig===comboCaptureSig){nativeOrderState.at=nowMs();return !nativeOrderState.fallback;}
    comboCaptureSig=sig;
    const varietyAllowed=varietySafe;
    const tuyet=id=>catalogActiveId(id)&&varietyAllowed(id);
    const thuong=id=>catalogBasicId(id)&&varietyAllowed(id);
    const gapIds=gapIdsOf(selector);
    // Keep the raw native order in telemetry; finishBasicOrder() only applies
    // when this order is consumed as a combo fallback.
    const basic=nativeIdsFromRows(concatRows(active,common),id=>thuong(id)&&!hasIn(gapIds,id));
    const th=nativeIdsFromRows(active,tuyet);
    const empty=lenOf(basic)===0&&lenOf(th)===0;
    // A controller may capture during a selector transition with no usable
    // rows. Mark fallback but keep the last known native order so one empty
    // tick cannot wipe the dashboard/A-B telemetry for every map.
    if(!empty||(lenOf(nativeOrderState.basic)===0&&lenOf(nativeOrderState.th)===0)){
      nativeOrderState.basic=basic;nativeOrderState.th=th;
    }
    const nowCapture=nowMs(),sceneNow=scene(),rawRows=concatRows(active,common);
    const previousChildren=newSet(nativeOrderState.holy.children);
    const holyChildren=[],holyParents=[];
    for(const child of HOLY_RELIC_PROC.childIds){
      const row=rowById(rawRows,child);
      if(!row)continue;
      pushTo(holyChildren,child);
      const seen=nativeOrderState.holy.seen[child]||{count:0,firstAt:nowCapture,lastAt:0,scene:sceneNow,rowAt:0};
      if(!hasIn(previousChildren,child)){
        seen.count++;nativeOrderState.holy.count++;seen.lastAt=nowCapture;seen.scene=sceneNow;seen.rowAt=numOf(row[1]);
      }
      nativeOrderState.holy.seen[child]=seen;
    }
    for(const parent of HOLY_RELIC_PROC.parentIds)
      if(hasRowId(rawRows,parent))pushTo(holyParents,parent);
    nativeOrderState.holy.children=holyChildren;
    nativeOrderState.holy.parents=holyParents;
    nativeOrderState.holy.transform=formTransformed();
    if(lenOf(holyChildren))nativeOrderState.holy.at=nowCapture;
    nativeOrderState.at=nowCapture;
    nativeOrderState.scene=sceneNow;
    nativeOrderState.fallback=empty;
    return !empty;
  }
  function comboFallbackOrder(group,nativeIds){
    const ids=[];for(const v of (isArr(nativeIds)?nativeIds:[])){const id=numOf(v);if(isSafeInt(id))pushTo(ids,id);}
    if(comboPolicy.source==='native'&&lenOf(ids))return group==='th'?copyList(ids):finishBasicOrder(ids);
    return copyList(group==='th'?comboPolicy.thOrder:comboPolicy.basicOrder);
  }
  function holyTagPosition(o){
    const p=o?.property?.get?.('position'),x=numOf(p?.x),y=numOf(p?.y);
    return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&isFiniteNum(x)&&isFiniteNum(y)?{x,y}:null;
  }
  function holyProcTagObserve(){
    if(!holyTagState.active)return null;
    const now=nowMs();
    if(now>holyTagState.expiresAt){cancelHolyProcTag('expired');return null;}
    const waiting=reason=>{if(holyTagState.goal===null)holyTagState.reason=reason;};
    const r=role(),a=holyTagPosition(r.a),target=r.c?.target,b=holyTagPosition(target);
    if(!a){waiting('waiting_actor');return null;}
    if(!target){waiting('waiting_target');return null;}
    if(!b){waiting('waiting_positions');return null;}
    const distance=distXY(a.x,a.y,b.x,b.y);
    return holyProcTagGoal(distance);
  }
  function holyTagStatus(){
    // The controller ring and 310 keeper are gated by scope/target/mover state.
    // Status polling is the neutral heartbeat that can still acquire the first
    // distance sample, so an active tag never sits at goal:null forever.
    if(holyTagState.active)holyProcTagObserve();
    return {enabled:holyTagState.enabled,active:holyTagState.active,
      goal:isFiniteNum(holyTagState.goal)?holyTagState.goal:null,attempts:holyTagState.attempts,
      casts:holyTagState.casts,lastAt:holyTagState.lastCastAt,cooldownMs:holyTagState.cooldownMs,
      timeoutMs:holyTagState.timeoutMs,minGoal:holyTagState.minGoal,step:holyTagState.step,
      samples:holyTagState.samples,lastDistance:isFiniteNum(holyTagState.lastDistance)?holyTagState.lastDistance:null,
      lastSampleAt:holyTagState.lastSampleAt,reason:holyTagState.reason};
  }
  function cancelHolyProcTag(reason='cancelled'){
    holyTagState.active=false;holyTagState.goal=null;holyTagState.reason=reason;
    return holyTagStatus();
  }
  function configureHolyProcTag(config={}){
    if(!isObj(config))throwErr('Holy proc tag config must be an object');
    if(isBool(config.enabled))holyTagState.enabled=config.enabled;
    for(const [key,min,max] of [['cooldownMs',1000,300000],['timeoutMs',1000,60000],['minGoal',30,500],['step',10,200]]){
      if(config[key]===undefined)continue;
      const value=numOf(config[key]);
      if(!isSafeInt(value)||value<min||value>max)throwErr('Holy proc tag '+key+' must be an integer '+min+'..'+max);
      holyTagState[key]=value;
    }
    if(holyTagState.enabled===false)cancelHolyProcTag('disabled');
    return holyTagStatus();
  }
  function requestHolyProcTag(){
    const now=nowMs();
    if(!holyTagState.enabled){holyTagState.reason='disabled';return holyTagStatus();}
    if(now-holyTagState.lastCastAt<holyTagState.cooldownMs){holyTagState.reason='cooldown';return holyTagStatus();}
    holyTagState.active=true;holyTagState.goal=null;holyTagState.requestedAt=now;
    holyTagState.expiresAt=now+holyTagState.timeoutMs;holyTagState.attempts++;
    holyTagState.samples=0;holyTagState.lastDistance=null;holyTagState.lastSampleAt=0;
    holyTagState.reason='waiting_distance_sample';
    return holyTagStatus();
  }
  function holyProcTagGoal(current){
    // Abigail 2026-12-16: 310 only on the three far rings. The opt-in Holy
    // proc approach remains available on ordinary maps, never as a far-ring
    // exception that walks the actor inside 310.
    if(farRingBoss()&&!farStandoffOff()){if(holyTagState.active)cancelHolyProcTag('far_ring_305_only');return null;}
    if(!holyTagState.active)return null;
    const now=nowMs();
    if(now>holyTagState.expiresAt){cancelHolyProcTag('expired');return null;}
    const distance=numOf(current);
    if(!isFiniteNum(distance)||distance<=0)return null;
    holyTagState.lastDistance=distance;holyTagState.lastSampleAt=now;holyTagState.samples++;
    if(holyTagState.goal===null){
      const next=distance-holyTagState.step;
      holyTagState.goal=next>=holyTagState.minGoal?next:minNum(distance,holyTagState.minGoal);
      holyTagState.reason='approach';
    }
    return holyTagState.goal;
  }
  function holyProcTagCast(){
    if(!holyTagState.active)return false;
    holyTagState.active=false;holyTagState.goal=null;holyTagState.casts++;
    holyTagState.lastCastAt=nowMs();holyTagState.reason='tagged';return true;
  }
  function resetNativeHoly(){
    nativeOrderState.holy={parents:[],children:[],seen:{},at:0,count:0,transform:formTransformed()};
    return comboStatus().nativeHoly;
  }
  W.KVPV_COMBO_POLICY=freezeObj({configure:configureCombo,status:comboStatus,
    // Drift/burst gates only need cadence + burst30s; full status copies
    // catalog id arrays and ask-chain telemetry.
    statusLite:()=>({cadence:comboPolicy.cadence,burst30s:bossBurstStatus()}),configureTowerJump,towerJumpStatus,fallbackOrder:comboFallbackOrder,burstOrder:bossBurstActiveOrder,captureRows:comboCaptureRows,resetNativeHoly,
    configureHolyProcTag,requestHolyProcTag,cancelHolyProcTag,holyProcTagGoal,holyProcTagObserve,holyProcTagCast,
    measureStart,measureStop,measurements,measureCompare,
    catalog:SKILL_CATALOG_API,isBasicSkill:catalogBasicId,isActiveSkill:catalogActiveId,isComboSkill:catalogComboId});
  W.KVPV_CLOAK_ILLUSION_SKILLS=freezeObj({configure:configureCloakIllusion,status:cloakIllusionStatus});

  function nativeIdsFromRows(rows,filter){
    const out=[],seen=newSet();
    for(const row of isArr(rows)?rows:[]){
      const id=numOf(row?.[0]);
      if(filter(id)&&!hasIn(seen,id)){addToSet(seen,id);pushTo(out,id);}
    }
    return out;
  }
  function orderByBase(ids,base){
    const rank=rankMapOf(base);
    return copyList(ids).sort((a,b)=>(getFrom(rank,numOf(a))??1e6)-(getFrom(rank,numOf(b))??1e6)||numOf(a)-numOf(b));
  }
  function hasRowId(rows,id){if(isArr(rows))
    for(const row of rows)if(numOf(row?.[0])===id)return true;return false;}
  function hasRowRef(rows,row,id){if(isArr(rows))
    for(const item of rows)if(item===row||numOf(item?.[0])===id)return true;return false;}
  function validOrder(ids,pred){const seen=newSet();
    for(const id of ids){if(!pred(id)||hasIn(seen,id))return false;addToSet(seen,id);}return true;}
  function rowById(rows,id){if(isArr(rows))
    for(const row of rows)if(numOf(row?.[0])===id)return row;return undefined;}
  function hasSkillId(list,id){if(isArr(list))
    for(const x of list)if(numOf(x?.id)===id)return true;return false;}
  function hasMap(maps){if(isArr(maps)){const sc=numOf(scene());
    for(const m of maps)if(numOf(m)===sc)return true;}return false;}
  function hasId(list,id){if(isArr(list))
    for(const v of list)if(v===id)return true;return false;}
  function indexOfId(list,id){if(isArr(list))
    for(let i=0;i<lenOf(list);i++)if(list[i]===id)return i;return -1;}
  function concatRows(a,b){const out=[];
    if(isArr(a))for(const v of a)pushTo(out,v);
    if(isArr(b))for(const v of b)pushTo(out,v);return out;}
  function rotate(list,offset){const out=[],n=lenOf(list);
    if(!n)return out;const at=((offset%n)+n)%n;
    for(let i=0;i<n;i++)pushTo(out,list[(at+i)%n]);return out;}
  function copyList(list){const out=[];
    if(isIterable(list))
      for(const v of list)pushTo(out,v);return out;}
  function headList(list,n){const out=[];if(isArr(list))
    for(let i=0;i<lenOf(list)&&i<n;i++)pushTo(out,list[i]);return out;}
  function tailList(list,n){const out=[];if(isArr(list))
    for(let i=nonNeg(lenOf(list)-n);i<lenOf(list);i++)pushTo(out,list[i]);return out;}
  function reverseList(list){const out=[];if(isArr(list))
    for(let i=lenOf(list)-1;i>=0;i--)pushTo(out,list[i]);return out;}
  function sortNum(list){return list.sort((a,b)=>a-b);}
  function copyObj(obj){const out={};
    if(isObj(obj))for(const k in obj)out[k]=obj[k];return out;}
  function mergeObj(a,b){const out=copyObj(a);
    if(isObj(b))for(const k in b)out[k]=b[k];return out;}
  function trimList(list,cap){while(lenOf(list)>cap)list.shift();}
  function clampNum(v,lo,hi){return Math.min(hi,Math.max(lo,v));}
  function nonNeg(v){return v>0?v:0;}
  function finiteNum(v){return Number.isFinite(numOf(v));}
  function safeInt(v){return Number.isSafeInteger(numOf(v));}
  function isFn(v){return typeof v==='function';}
  function isObj(v){return !!v&&typeof v==='object';}
  function isBool(v){return typeOf(v)==='boolean';}
  function isStr(v){return typeOf(v)==='string';}
  function strOf(v){return String(v??'');}
  function errStr(e){return String(e?.message??e??'');} // was self-recursive: live stack overflow 2026-12-22
  function num0(v){return numOr(v,0);}
  function numOr(v,d){return numOf(v)||d;}
  function roundNum(v){return Math.round(v);}
  function round1(v){return roundNum(v*10)/10;}
  function round2(v){return roundNum(v*100)/100;}
  function round3(v){return roundNum(v*1000)/1000;}
  function near(a,b,eps){return absNum(a-b)<=eps;}
  function zeroVec(x,y){return !(absNum(x)+absNum(y)>1e-6);}
  const AXIS_FB=[[1,0],[0,1],[-1,0],[0,-1]];
  function axisFb(){return AXIS_FB[num0(ST.moves)%4];}
  function bump(k){ST[k]=num0(ST[k])+1;}
  function addTo(k,v){ST[k]=num0(ST[k])+v;}
  function setReason(r){ST.lastReason=r;}
  function lastErr(v){ST.lastError=v;}
  function tickAt(){ST.lastTickAt=nowMs();}
  const singularity=()=>W.KVPV_SINGULARITY!==0&&W.KVPV_SINGULARITY!==false;
  function nowMs(){return Date.now();}
  function distXY(x1,y1,x2,y2){return Math.hypot(x1-x2,y1-y2);}
  function ucbBonus(explore,mean,prior,total,n,n0){return explore*maxNum(mean,prior)*Math.sqrt(Math.log(total+2)/(n+n0+1));}
  function minNum(a,b){return Math.min(a,b);}
  function maxNum(a,b){return Math.max(a,b);}
  function floorNum(v){return Math.floor(v);}
  function ceilNum(v){return Math.ceil(v);}
  function absNum(v){return Math.abs(v);}
  function degRad(d){return d*Math.PI/180;}
  function rotXY(ux,uy,ang){const c=Math.cos(ang),sn=Math.sin(ang);return [ux*c-uy*sn,ux*sn+uy*c];}
  function assignObj(a,b){return Object.assign(a,b);}
  function jsonStr(v,a,b){return JSON.stringify(v,a,b);}
  function jsonParse(v){return JSON.parse(v);}
  function fixed2(v){return +v.toFixed(2);}
  function fixed1(v){return +v.toFixed(1);}
  function throwErr(m){throw Error(m);}
  function logConsole(a,b){console.log(a,b);}
  function tableConsole(v){console.table(v);}
  function clearTimer(t){clearInterval(t);}
  function pushTo(list,v){list.push(v);}
  function addToSet(set,v){set.add(v);}
  function filterRows(rows,pred){if(!isArr(rows))return rows;
    const out=[];for(const row of rows)if(pred(row))pushTo(out,row);return out;}
  function headFirst(head,list){const out=[head];for(const id of list)if(id!==head)pushTo(out,id);return out;}
  function withoutJump(ids){const out=[];for(const id of ids)if(numOf(id)!==8006)pushTo(out,id);return out;}
  function finishBasicOrder(ids){
    if(comboPolicy.source!=='native'||!hasId(ids,8006))return ids;
    const out=withoutJump(ids);pushTo(out,8006);return out;
  }
  function comboBasicOrder(ids,readyRows,nativeBase){
    const evidence=isMap(thGap?.measured)?thGap.measured:null;
    const nativeFallback=isArr(nativeBase)&&lenOf(nativeBase)?nativeBase:null;
    const order=nativeFallback&&comboPolicy.source==='native'?nativeFallback:(isArr(comboPolicy.basicOrder)?comboPolicy.basicOrder:basicSolo4100Prior);
    const sumOf=list=>{let sum=0;for(const v of list)sum+=num0(v);return sum;};
    const rateOf=row=>{
      const gaps=isArr(row?.recentGap)?row.recentGap:null;
      const recent=isArr(row?.recent)?row.recent:null;
      if(!gaps||!recent||lenOf(gaps)<3||lenOf(recent)<3)return null;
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
    const attemptsOf=row=>(num0(row?.hits))+(num0(row?.dodges));
    let unitSum=0,unitN=0,totalHits=0;
    for(const id of ids){
      const row=evidence?.get?.(numOf(id));
      const h=attemptsOf(row);
      totalHits+=h;
      if(h>0&&numOf(row?.damage)>0){unitSum+=numOf(row.damage)/h;unitN++;}
    }
    const unit=unitN>0?unitSum/unitN:0;
    const n0=BASIC_UCB.pseudoHits;
    const score=id=>{
      const row=evidence?.get?.(numOf(id));
      const n=attemptsOf(row);
      // No pool evidence at all: behave exactly like the previous code, i.e. the
      // static/native catalog order. Nothing changes before the first hit lands.
      if(!(unit>0)){
        const fallback=indexOfId(order,numOf(id));
        return {rank:0,score:0,tie:0,fallback:fallback<0?999:fallback};
      }
      // Objective is damage per cast (one cast occupies one ask slot), shrunk
      // toward the catalog prior by n0 pseudo-hits, plus a decaying exploration
      // bonus. Unmeasured skills stay reachable so there is no cold-start
      // deadlock, but they lose to any skill proven to hit harder.
      const prior=unit*(numOr(catalogDamage(numOf(id)),1));
      const mean=(numOf(row?.damage||0)+n0*prior)/(n+n0);
      const bonus=ucbBonus(BASIC_UCB.explore,mean,prior,totalHits,n,n0);
      return {rank:1,score:mean+bonus,tie:rateOf(row)??0,fallback:0};
    };
    const ranked=finishBasicOrder(copyList(ids).sort((a,b)=>{
      const sa=score(a),sb=score(b);
      if(sa.rank!==sb.rank)return sb.rank-sa.rank;
      if(sa.rank>0&&sa.score!==sb.score)return sb.score-sa.score;
      if(sa.rank>0&&sa.tie!==sb.tie)return sb.tie-sa.tie;
      return sa.fallback-sb.fallback||numOf(a)-numOf(b);
    }));
    try{
      const nowMsV=nowMs();
      if(W.KVPV_LEARNING&&nowMsV-learningShadow.at>=5000&&ranked.length){
        learningShadow.at=nowMsV;
        for(const id of ids){
          const row=evidence?.get?.(Number(id)),att=attemptsOf(row),dmg=num0(row?.damage);
          const prev=learningShadow.seen.get(Number(id))||{att:0,dmg:0};
          const dAtt=att-prev.att,dDmg=dmg-prev.dmg;
          learningShadow.seen.set(Number(id),{att,dmg});
          if(dAtt>0&&dDmg>=0){W.KVPV_LEARNING.observe({domain:'skill',context:'basic',arm:String(id),reward:dDmg/dAtt,confirmed:true});
            const mapId=W.KVPV_LEARNING.perception?.()?.mapId;
            if(finiteNum(mapId))W.KVPV_LEARNING.observe({domain:'skill',context:'basic:map'+mapId,arm:String(id),reward:dDmg/dAtt,confirmed:true});}
        }
        W.KVPV_LEARNING.shadowCompare('skill','basic',String(ranked[0]),ids.map(String));
      }
    }catch(_){}
    return ranked;
  }
  function comboReadyRows(ids,active,common,now){
    const seen=newSet(),unique=[];
    for(const rows of [active,common])if(isArr(rows))for(const row of rows){
      const id=numOf(row?.[0]);
      if(!hasId(ids,id)||hasIn(seen,id))continue;
      if(!((towerJumpScope()&&id===8006)||(finiteNum(row?.[1])&&numOf(row[1])<now)))continue;
      addToSet(seen,id);pushTo(unique,[id,numOf(row[1])]);}
    return newMap(unique);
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
  const HP_GATE_DEFAULTS=freezeObj({enabled:true,hpPct:5,holdCapMs:1200,basicKillFactor:0.9,companionStrongCdMs:10000});
  function hpGateConfig(){
    const pkg=skillPackage()?.hpGate,over=hpGateOver();
    const src=mergeObj(mergeObj(HP_GATE_DEFAULTS,isObj(pkg)?pkg:null),isObj(over)?over:null);
    const num=(v,d,lo,hi)=>{const n=numOf(v);return isFiniteNum(n)?maxNum(lo,minNum(hi,n)):d;};
    return {enabled:src.enabled!==false,hpPct:num(src.hpPct,5,0,50),holdCapMs:num(src.holdCapMs,1200,0,30000),
      basicKillFactor:num(src.basicKillFactor,0.9,0.1,2),companionStrongCdMs:num(src.companionStrongCdMs,10000,0,120000)};
  }
  // Pure decision, exposed on KVPV_SKILL_PACKAGE_PLAYER for offline tests/diagnosis.
  function hpGateDecide(cfg,input){
    const cur=numOf(input?.hpCur),max=numOf(input?.hpMax),est=numOf(input?.basicEst),
      heldMs=nonNeg(num0(input?.heldMs));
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
      const row=thGap?.measured?.get?.(numOf(id));
      if(!(numOf(row?.hits)>=2))return 0;
      const mean=num0(apexRobustDamage(row));
      if(!(mean>0))return 0;
      const att=numOf(row.hits)+(num0(row.dodges));
      est=minNum(est,mean*(att>0?numOf(row.hits)/att:1));
    }
    return isFiniteNum(est)?est:0;
  }
  const hpGateState={key:'',since:0,holding:false,wasHolding:false,capCounted:false,
    holds:0,capReleases:0,reason:'idle',hpPct:null,basicEst:0};
  function hpGateHold(now,orderedBasic,sweepPool){
    hpGateState.holding=false;
    if(!lenOf(sweepPool)||!lenOf(orderedBasic)){
      hpGateState.key='';hpGateState.wasHolding=false;hpGateState.reason='no_pool';return false;
    }
    const target=role().c?.target;
    const hp=prop(target,'hp'),cur=isArr(hp)?numOf(hp[0]):NaN,max=isArr(hp)?numOf(hp[1]):NaN;
    const key=target?identity(target)+'/'+strRaw(prop(target,'occ')??''):'';
    if(!key||!(cur>0)||!(max>0)){
      hpGateState.key='';hpGateState.wasHolding=false;hpGateState.reason='no_target_hp';hpGateState.hpPct=null;return false;
    }
    if(hpGateState.key!==key){hpGateState.key=key;hpGateState.since=now;hpGateState.capCounted=false;hpGateState.wasHolding=false;}
    const est=hpGateBasicEst(orderedBasic);
    const d=hpGateDecide(hpGateConfig(),{hpCur:cur,hpMax:max,basicEst:est,heldMs:now-hpGateState.since});
    hpGateState.hpPct=round1(cur/max*100);hpGateState.basicEst=est;hpGateState.reason=d.reason;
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
    return mergeObj(hpGateConfig(),{holding:hpGateState.holding,reason:hpGateState.reason,
      targetHpPct:hpGateState.hpPct,basicEst:hpGateState.basicEst,
      holds:hpGateState.holds,capReleases:hpGateState.capReleases,
      heldMs:hpGateState.key?nonNeg(nowMs()-hpGateState.since):0});
  }
  function mapSkillSweep(selector,pace,nativePick,options){
    const now=nowMs();
    // Latency probe: attribute the time since the previous ask to whichever guard
    // blocked this one, so a 2.5s retreat hold or a strict-chain wait shows up as
    // lost time instead of being invisible. Capped at 200ms per sample so one
    // long pause (page load, tab switch) cannot dominate the totals. Read-only:
    // no branch below behaves differently because of it.
    const dt=basicLatency.lastAskAt>0?minNum(now-basicLatency.lastAskAt,200):0;
    basicLatency.lastAskAt=now;
    if(gapHolding()){basicLatency.gapHoldMs+=dt;return -1;}
    // strictChain is for heavy Tuyet Hoc confirmations. A pending basic token
    // (or the profile's strictChain:true) must not stall the zero-ms basic
    // cycle; basic casts reset the chain instead of arming it below.
    const chainPendingId=numOf(castVerify()?.chainStatus?.().pending?.id||0);
    if(!catalogBasicId(chainPendingId)&&castVerify()?.chainGate?.()===true){basicLatency.chainHoldMs+=dt;return -1;}
    if(!selector||!pace)return -1;
    const pick=isFn(nativePick)?nativePick:(isFn(selector._f7t)?selector._f7t.bind(selector):null);
    if(!pick)return -1;
    resetVarietyMemo();
    // Capture raw native rows before every early return. Ma Than transform mode
    // uses a different selector model, but Holy Relic procs can still be observed
    // from the base _rtt/_wet rows and must appear in dashboard telemetry.
    comboCaptureRows(selector);
    if(formTransformed()){
      if(pace.pending&&formSkillId(pace.pending.id)&&now-pace.pending.at<=askDedupe())return pace.pending.id;
      if(now-playerAskAt()<askGap())return -1;
      const model=W._Ba?._s3?._ZJ?.ins?.getTransformingSkills?.();
      const variety=tqSkillVariety;
      const rows=[];
      for(const list of [model?.skills,model?.comSkills])if(isArr(list))
        for(const row of list)if(formSkillId(row?.[0])&&variety(row?.[0])!==2&&variety(row?.[0])!==3)pushTo(rows,row);
      if(!lenOf(rows))return -1;
      const id=numOf(sweepPick(pick,selector,rows,[],2));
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
    if(pace.pending&&now-numOf(pace.pending.at||0)>clampNum(numOr(CFG.castTtlMs,3500),40,500))pace.pending=null;
    if(pace.pending&&now-pace.pending.at<=askDedupe()){
      // A queued id must never hold a ready ult back (user order 2026-12-09:
      // "tuyet hoc phai dam bao day du trong slot, basic chi phu them"). A
      // queued Tuyet Hoc is always replayed; a queued basic is replayed only
      // while its own gap has not elapsed, otherwise it is dropped so this ask
      // can pick again.
      if(isTuyetHocSkill(numOf(pace.pending.id))||now-numOf(ST.lastBasicCastAt||0)>=basicAskGap())return pace.pending.id;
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
    const thuongId=id=>catalogBasicId(id)&&varietyAllowed(id)&&(!towerBasic||hasIn(TOWER_BASIC_SET,numOf(id)));
    const active=isArr(selector._rtt)?selector._rtt:[];
    const common=isArr(selector._wet)?selector._wet:[];
    const learned=W._vX?.ins?.skills??combatIns()?.skills??[];
    // 2026-12-14 final order: the package owns the roster. Without this the
    // native rows still offered nine basics (8007/8008/8009/8006 included) and
    // the entire catalog as ults, so "5 + 8" was only a comment. Filter BEFORE
    // ranking; every candidate still goes through the native selector, so this
    // narrows the offer list and never forces a cast.
    const rotation=skillPackage()?.rotation;
    const rotStrict=rotation?.strict===true;
    const rotBasic=rotStrict&&isArr(rotation.basicIds)?numberIds(rotation.basicIds):null;
    const rotTh=rotStrict&&isArr(rotation.thIds)?numberIds(rotation.thIds):null;
    const rotBasicSet=rotBasic?newSet(rotBasic):null,rotThSet=rotTh?newSet(rotTh):null;
    const thOrder=isArr(comboPolicy.thOrder)?comboPolicy.thOrder:defaultThOrder;
    const tuyetRot=id=>tuyet(id)&&(!rotThSet||hasIn(rotThSet,id));
    const nativeThIds=nativeIdsFromRows(active,tuyetRot);
    const learnedThIds=nativeIdsFromRows(learned,tuyetRot);
    const thBase=rotTh||(comboPolicy.source==='native'&&lenOf(nativeThIds)?nativeThIds:thOrder);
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
      if(ST.mode==='STRICT'&&thCalibration.autoLocked&&numOf(thCalibration.skillId)>0)preferredTh=numOf(thCalibration.skillId);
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
        let anyHit=false;for(const id of thIds)if(numOf(calibRow(id)?.hits)>0){anyHit=true;break;}
        if(ST.mode==='SCAN'&&!anyHit){
          for(const id of thIds){
            const m=calibRow(id);
            if(!m||(m.hits<thCalibration.minHitsPerSkill&&m.unconfirmed<thAttemptBudget())){preferredTh=id;break;}
          }
        }
        if(!preferredTh){const occ=numOf(ST.targetOcc);if(occ>0){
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
    for(const r of ucbRank){if(r.dead)bump('thColdTail');pushTo(thRanked,r.id);if(r.id===preferredTh)hasPreferred=true;}
    let sweepIds=thRanked;
    if(preferredTh>0&&hasPreferred){sweepIds=[preferredTh];
      for(const id of thRanked)if(id!==preferredTh)pushTo(sweepIds,id);}
    pace.burstKey=null;
    // The native jump/sprint selector rows mark 8006 too; keep it eligible as
    // the configured combo jump while still excluding any other native gap skill.
    const gapIds=gapIdsOf(selector);
    const nativeBasicIds=nativeIdsFromRows(concatRows(active,common),id=>thuongId(id)&&!hasIn(gapIds,id)&&(!rotBasicSet||hasIn(rotBasicSet,id)));
    const thuongIds=copyList(nativeBasicIds);
    const baseBasic=rotBasic||(comboPolicy.source==='native'&&lenOf(nativeBasicIds)?nativeBasicIds:comboPolicy.basicOrder);
    const readyBasic=comboReadyRows(thuongIds,active,common,now);
    const readyIds=[];for(const id of keysOf(readyBasic))pushTo(readyIds,id);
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
      ? (()=>{const rank=newMap();for(const id of baseBasic){const n=numOf(id);if(!hasIn(rank,n))setIn(rank,n,sizeOf(rank));}
          const native=copyList(readyIds).sort((a,b)=>{const ia=hasIn(rank,a)?getFrom(rank,a):999,ib=hasIn(rank,b)?getFrom(rank,b):999;return ia-ib||a-b;});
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
            if(numOf(thGap?.measured?.get?.(numOf(id))?.hits)>=2){head=id;break;}
          return finishBasicOrder(head!=null&&numOf(head)!==numOf(native[0])&&hasId(native,head)
            ?headFirst(head,native):native);})()
      : isFn(options?.rankBasic)
      ? (()=>{const custom=options.rankBasic(copyList(readyIds),readyBasic,(a,b)=>{
          const pair=comboBasicOrder([numOf(a),numOf(b)],readyBasic,baseBasic);
          return indexOfId(pair,numOf(a))-indexOfId(pair,numOf(b));
        });
        const seen=newSet(),unique=[];
        for(const value of isArr(custom)?custom:[]) {
          const id=numOf(value);
          if(hasIn(readyBasic,id)&&!hasIn(seen,id)){addToSet(seen,id);pushTo(unique,id);}
        }
        for(const id of readyIds)if(!hasIn(seen,id)){addToSet(seen,id);pushTo(unique,id);}
        return finishBasicOrder(unique);})()
      : comboBasicOrder(readyIds,readyBasic,baseBasic);
    // One full basic cycle used to end on 8006. The leap arms the 2.5s
    // KVPV_GAP_SKILL_RETREAT hold, which stalls every ask while walking back to
    // 310. Keep the combo continuous by leaving the jump out of the automatic
    // pool; configure({jumpInBasic:true}) opts back in for manual play.
    if(comboPolicy.jumpInBasic!==true&&!farRingBoss()&&hasId(orderedBasic,8006)){
      orderedBasic=withoutJump(orderedBasic);
      bump('jumpInBasicSkips');
    }
    // Far-ring Bosses: 8006 is a leap toward the target, so offering it would
    // trade the 310 standoff for a jump into one-shot range. Drop it from the
    // basic pool there. Re-enable with configure({farRingJump:true}).
    if(farRingBoss()&&(comboPolicy.farRingJump!==true||tqStandStill())&&hasId(orderedBasic,8006)){
      orderedBasic=withoutJump(orderedBasic);
      bump('farRingJumpSkips');
    }
    // Diagnostics for "it only casts 8005": if the ready pool collapses to one
    // row the rotation has nothing to rotate. Exposed as status().basicPool.
    ST.basicPool=copyList(orderedBasic);
    // A basic the native selector refused sits out its 1 s backoff so the 1 ms
    // ask cadence cannot re-offer the same rejected skill a thousand times a
    // second. If every candidate is held the holds are dropped instead: a
    // backoff must never be the reason the actor stops casting.
    if(sizeOf(basicRetry.hold)&&lenOf(orderedBasic)){
      const kept=[];for(const id of orderedBasic)if(!basicHeld(id))pushTo(kept,id);
      if(lenOf(kept)){basicRetry.skips+=lenOf(orderedBasic)-lenOf(kept);orderedBasic=kept;}
      else{clearMap(basicRetry.hold);}
    }
    const basicStreak=num0(pace.basicStreak);
    const cadence=maxNum(1,numOr(pace.cadence,comboPolicy.cadence||12));
    const thPolicy=thPolicyApi();
    const thAllowed=!thPolicy||thPolicy.allow?.(now)===true;
    // Exposed in status(): with the package policy at basicStreak 0 this must
    // stay true, i.e. the policy itself never withholds a Tuyet Hoc.
    ST.thPolicyAllowed=thAllowed;
    if(thAllowed)pace.burstHold=false;
    if(!thAllowed&&lenOf(sweepIds)&&pace.weave===true){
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
    const sweepPool=[];for(const id of sweepIds)if(thGate.castable(id)&&!thRejected(id,now))pushTo(sweepPool,id);
    // Read by the ask gate above so a ready ult is never held by the basic gap.
    ST.thReadyCount=lenOf(sweepPool);
    // When every ult is cooling, remember exactly when the first one comes back.
    // The 500ms basic gap then ends at that instant instead of running its full
    // window, so "uu tien xa truoc" still holds while basics are being paced.
    if(!lenOf(sweepPool)&&lenOf(sweepIds)){
      let soon=Infinity;
      for(const id of sweepIds){const left=thCooldownLeft(id,thRows,now);if(left>0&&left<soon)soon=left;}
      ST.thNextReadyAt=isFiniteNum(soon)?now+soon:0;
    }else ST.thNextReadyAt=0;
    // Count one blocked episode, not one tick. The weave is now held armed while
    // the pool is empty (see the basic branch), so the gate is re-checked on
    // every ask and a per-tick counter would inflate by three orders of
    // magnitude and stop meaning anything.
    if(!lenOf(sweepPool)&&lenOf(sweepIds)&&pace.weave===true&&!pace.cdBlocked){bump('thCooldownSkips');pace.cdBlocked=true;}
    // Tuyet Hoc must not be asked again while its own pose is still playing
    // (user order 2026-12-07). Gating every TH ask on animationPlaying() starved
    // the whole branch instead: a basic cast also reports isPlaying, and basics
    // are continuous, so the actor looked busy almost every tick. Measured with
    // that gate: 191 basic casts and exactly 1 Tuyet Hoc cast. Only the TH we
    // just cast may hold the next TH ask back, and only for a bounded window.
    const actorBusy=animationPlaying(role().c);
    const thHold=actorBusy&&numOf(ST.lastThCastAt)>0&&now-numOf(ST.lastThCastAt)<nonNeg(numOr(CFG.thAnimGuardMs,400));
    if(thHold&&pace.weave===true&&lenOf(sweepPool))bump('thAnimationSkips');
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
      if(!lenOf(sweepPool))return 0;
      const id=numOf(sweepPool[0]),m=calibRow(id);
      if(!(numOf(m?.hits)>0))return 0;
      const att=numOf(m.hits)+(num0(getFrom(cosmic.thMeasured,id)?.dodges));
      return (numOf(m.damage)/numOf(m.hits))*(att>0?numOf(m.hits)/att:1);
    })();
    const basicSlotValue=(()=>{
      const id=lenOf(orderedBasic)?numOf(orderedBasic[0]):0;
      const row=id>0?thGap?.measured?.get?.(id):null;
      if(!(numOf(row?.hits)>=2))return 0;
      const att=numOf(row.hits)+(num0(row.dodges));
      return (num0(apexRobustDamage(row)))*(att>0?numOf(row.hits)/att:1);
    })();
    // 2026-12-14 final order: strict 1-basic/1-ult alternation. The measured
    // worth promotion used to let a strong ult take extra consecutive slots and
    // break the pattern, so the package can pin it off.
    const strictAlt=skillPackage()?.rotation?.strict===true;
    const thWorthSlot=!strictAlt&&thSlotValue>0&&basicSlotValue>0&&thSlotValue>=basicSlotValue*3;
    if(thWorthSlot&&pace.weave!==true)bump('thValuePromotions');
    // User order 2026-12-09: "Tuyet Hoc phai uu tien xa truoc". With
    // skillPriority==='tuyet_hoc_first' (set by KVPV_SKILL_PACKAGE) a castable TH
    // used to take the slot on every single ask, ahead of the weave cadence.
    // 2026-12-10 user order "phai xen lan skill thuong": that short-circuit is the
    // same defect the tower path had - with TH cooldown forced to zero sweepPool
    // is never empty, so this controller cast nothing but ults and the basic
    // branch only ran on a native rejection. Priority now means "the ult opens
    // the cycle and is never charged the basic gap" (the gap lives in the basic
    // branch below, which this branch precedes), while the cadence decides how
    // many basics run between two ults. `!lenOf(orderedBasic)` keeps the ult as
    // the filler when no basic is castable, so this cannot idle the actor.
    const thFirst=skillPriority==='tuyet_hoc_first';
    // HP gate: a held ult yields this slot to a basic (branch below) and the
    // weave stays armed, so the TH fires on the first ask after the target
    // dies, switches, heals, or the hold cap expires.
    const hpHold=hpGateHold(now,orderedBasic,sweepPool);
    const sweep=lenOf(sweepPool)>0&&thAllowed&&!thHold&&!hpHold&&
      ((thFirst?basicStreak+1>=cadence:pace.weave===true)||!lenOf(orderedBasic)||thWorthSlot);
    // One ask used to try exactly one candidate: if the native selector rejected
    // it, the whole 10ms slot was wasted. Walk a short fallback chain instead so
    // a rejected top pick still lands a real cast in the same slot.
    const ASK_TRIES=5;
    let id=-1,tries=0;
    // One ask window must cover the whole fallback chain: the shared ask gate
    // lives inside guardedNative and would otherwise reject attempt #2.
    const askOpenBefore=askOpen();
    setAskOpen(true);setPlayerAskAt(now);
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
        const list=sweepPool,start=preferredTh>0||tqThMode?0:numOf(pace.cursor||0)%lenOf(list);
        for(let i=0;i<lenOf(list)&&tries<ASK_TRIES;i++){
          const chosen=list[(start+i)%lenOf(list)];tries++;
          const got=numOf(sweepPick(pick,selector,[[chosen,0,0]],[],1));
          if(got===chosen){id=chosen;pace.cursor=preferredTh>0||tqThMode?0:(start+i+1)%lenOf(list);break;}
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
          const fb=lenOf(orderedBasic)?numOf(orderedBasic[0]):0;
          if(fb>0&&numOf(sweepPick(pick,selector,[[fb,getFrom(readyBasic,fb),0]],[],1))===fb){
            id=fb;tries++;bump('sweepFellBack');
          }
        }
        if(id<0){bump('askMisses');pace.pending=null;return -1;}
        pace.basicStreak=0;
        pace.weave=!lenOf(orderedBasic);
        pace.cdBlocked=false;
      }else if(lenOf(orderedBasic)){
        // Filler pace, applied only when this tick really is a basic tick: the
        // ult branch above already had its chance, so a ready Tuyet Hoc is
        // never charged this gap. A refused basic does not restart it either -
        // lastBasicCastAt is stamped on commit only (mapSkillSweepCommit).
        // Count the suppression. This is the one gate that can silently cap the
        // best damage source in the bundle (8005 measured 16.94B per attempt,
        // 67% confirm) and until now nothing said whether the 500 ms floor was
        // ever the binding constraint or just a number nobody dared lower. A
        // silent skip is unprovable - same mistake as the far-ring health gate.
        if(now-numOf(ST.lastBasicCastAt||0)<basicAskGap()){bump('basicGapSkips');pace.pending=null;return -1;}
        basicSlotSat.ready++;
        basicSlotSat.poolSum+=lenOf(orderedBasic);
        if(lenOf(orderedBasic)>1)basicSlotSat.choice++;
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
        const meanFor=id=>{const row=thGap?.measured?.get?.(numOf(id));if(!(numOf(row?.hits)>=2))return 0;
          const att=(num0(row.hits))+(num0(row.dodges));
          return (num0(apexRobustDamage(row)))*(att>0?numOf(row.hits)/att:1);},
          topMean=meanFor(list[0]),
          secondMean=lenOf(list)>1?meanFor(list[1]):0,
          dominant=topMean>0&&topMean>secondMean;
        // basicBiasEvery is the switch: 0 means plain round-robin and must stay
        // 0. `numOr(x,1)` turned a configured 0 into 1, so the bias silently
        // re-armed itself as soon as one basic was measured 1.8x the next and the
        // rotation collapsed onto 8005 a few seconds into the fight.
        const biasCfg=nonNeg(floorNum(num0(CFG.basicBiasEvery)));
        const biasEvery=dominant&&biasCfg>0?biasCfg:0;
        bump('basicBiasSlot');
        const fairEvery=biasEvery>0?nonNeg(floorNum(num0(CFG.basicFairEvery))):0;
        // Discovery costs a cast, and under the cast-rate cap a cast is the scarce
        // resource: damage/s = casts/s x damage per cast, so a slot spent on the
        // runner-up is 20e9 of measured damage thrown away. Measured 2026-12-09
        // (regime "slots", choicePct 100, reject 0): 38 fair casts bought nothing -
        // 8003 still had zero hits. Pay for discovery only while some ready skill
        // still has no evidence (hits<2), then drop to a slow 1-in-60 re-check so a
        // changed target can still re-rank without paying 1-in-12 forever.
        const fairSlot=fairEvery>0&&ST.basicBiasSlot%fairEvery===0;
        let unmeasuredRows=0;
        if(fairSlot)for(let i=0;i<lenOf(list);i++){
          if(!(numOf(thGap?.measured?.get?.(numOf(list[i]))?.hits)>=2))unmeasuredRows++;
        }
        const fairTurn=fairSlot&&(unmeasuredRows>0||ST.basicBiasSlot%60===0);
        const biased=biasEvery>0&&!fairTurn;
        // ST.dominantBasicPicks is not in the ST literal, so `++` on it produced
        // NaN on the first biased pick and every counter afterwards read null.
        // The rotation was correct; only the diagnostic lied.
        if(biased)bump('dominantBasicPicks');
        else if(fairTurn)bump('fairBasicPicks');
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
          const from=(num0(ST.basicFairCursor))%lenOf(list);
          for(let i=0;i<lenOf(list);i++){
            const idx=(from+i)%lenOf(list);
            if(!(numOf(thGap?.measured?.get?.(numOf(list[idx]))?.hits)>=2)){fairIndex=idx;break;}
          }
          if(fairIndex<0)fairIndex=from;
          ST.basicFairCursor=(fairIndex+1)%lenOf(list);
        }
        const start=biased?0:fairTurn?fairIndex:((num0(pace.basicCursor))%lenOf(list)+lenOf(list))%lenOf(list);
        for(let i=0;i<lenOf(list)&&tries<ASK_TRIES;i++){
          const chosen=list[(start+i)%lenOf(list)];tries++;
          const got=numOf(sweepPick(pick,selector,[[chosen,getFrom(readyBasic,chosen),0]],[],1));
          if(got===chosen){id=chosen;pace.basicCursor=(start+i+1)%lenOf(list);break;}
          // The selector refused this basic: hold it for the retry window
          // instead of offering it again on the next 1 ms tick.
          holdBasic(chosen,'native_rejected');
        }
        if(id<0){basicSlotSat.reject++;bump('askMisses');pace.pending=null;return -1;}
        basicSlotSat.cast++;
        const next=basicStreak+1;
        if(pace.weave===true&&lenOf(sweepIds)&&(!lenOf(sweepPool)||hpHold)){
          // No Tuyet Hoc is castable, so this slot is a basic - and the cursor
          // above already advanced it. Count the fills so "basic keeps rotating
          // during TH cooldown" is a measured fact, not a comment.
          bump('thCooldownBasicFills');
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
          pace.weave=lenOf(sweepIds)>0&&next>=cadence;
          pace.cdBlocked=false;
        }
      }else{basicSlotSat.empty++;pace.pending=null;return -1;}
    }finally{setAskOpen(askOpenBefore);}
    addTo('askTries',tries);
    if(tries>1)bump('askFallbacks');else bump('askFirstHit');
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
  const TH_ANIM_LOCK_MS=freezeObj({1001:1000,1002:1000,1003:1000,1004:1100,1005:1200,1006:1200,1007:1267,1008:2000});
  function thAnimCapMs(id){const cap=nonNeg(numOr(CFG.thAnimMaxMs,2000));const lock=numOf(TH_ANIM_LOCK_MS[numOf(id??ST.thAnimId)]||0);return lock>0?minNum(cap,lock):cap;}
  function thAnimConfirmBoundMs(){return clampNum(numOr(CFG.thAnimGuardMs,400),0,thAnimCapMs());}
  function thAnimConfirm(id){
    if(ST.thAnimAt>0&&numOf(ST.thAnimId)===numOf(id))ST.thAnimConfirmed=true;
  }
  function thAnimClear(){
    ST.thAnimAt=0;ST.thAnimId=0;ST.thAnimConfirmed=false;ST.thAnimPrev=null;
  }
  function thAnimHolding(now,combat){
    if(!(ST.thAnimAt>0))return false;
    const waited=now-numOf(ST.thAnimAt),cap=thAnimCapMs(ST.thAnimId);
    if(cap<=0||waited>=cap){
      if(cap>0)bump('thAnimTimeouts');
      addTo('thIdleMs',nonNeg(waited));
      thAnimClear();return false;
    }
    if(!animationPlaying(combat)){
      addTo('thIdleMs',nonNeg(waited));
      thAnimClear();return false;
    }
    if(ST.thAnimConfirmed!==true&&waited>=thAnimConfirmBoundMs()){
      // Committed but never dispatched/confirmed: a hụt/reject must not
      // hold the slot behind a pose that is not ours.
      bump('thAnimUnconfirmedReleases');
      addTo('thIdleMs',nonNeg(waited));
      thAnimClear();return false;
    }
    bump('thAnimWaits');
    return true;
  }
  function mapSkillSweepCasted(id){thAnimConfirm(id);return ST.thAnimConfirmed===true;}
  function mapSkillSweepAbort(id){
    const n=numOf(id);
    if(!(ST.thAnimAt>0)||numOf(ST.thAnimId)!==n||ST.thAnimConfirmed===true)return false;
    // Nothing was dispatched, so the commit-time cooldown stamp is rolled
    // back too; otherwise a never-cast ult stays parked for its full
    // 7-30 s cooldown. Only roll back stamps this commit still owns.
    const prev=ST.thAnimPrev;
    if(prev&&numOf(ST.thCastAt?.[n])===numOf(prev.stamp))ST.thCastAt[n]=num0(prev.thCastAt);
    if(prev&&numOf(ST.lastThCastAt)===numOf(prev.stamp)){ST.lastThCastAt=num0(prev.lastThCastAt);ST.lastThId=num0(prev.lastThId);}
    bump('thAnimAborts');
    thAnimClear();
    return true;
  }
  function mapSkillSweepCommit(pace,id){
    const pending=pace?.pending;
    if(!pending||numOf(pending.id)!==numOf(id)||nowMs()-pending.at>maxNum(40,numOr(CFG.commitWindowMs,120)))return false;
    thPolicyApi()?.record?.(numOf(id));
    // Start the Tuyet Hoc cooldown here: the client will not stamp the row
    // for us, and this stamp is the anti-spam gate. The animation hold
    // stamped alongside it is provisional until dispatch/hit confirms it
    // (see thAnimHolding); abort rolls both back.
    if(isTuyetHocSkill(numOf(id))){
      const stamp=nowMs();
      ST.thAnimPrev={stamp,thCastAt:num0(ST.thCastAt?.[numOf(id)]),lastThCastAt:num0(ST.lastThCastAt),lastThId:num0(ST.lastThId)};
      ST.thCastAt[numOf(id)]=stamp;ST.lastThCastAt=stamp;ST.lastThId=numOf(id);
      ST.thAnimAt=stamp;ST.thAnimId=numOf(id);ST.thAnimConfirmed=false;
      thRejectReset(numOf(id));
    }
    // The 500ms basic gap is measured from the last BASIC commit, never from an
    // ask: a refused ask must not restart the window, and a TH commit must not
    // be charged to the basic gap. thReadyCount is left alone here so the next
    // ask still passes the gate and can take the next ready ult immediately.
    else {const stamp=nowMs();ST.lastBasicCastAt=stamp;ST.lastBasicId=numOf(id);bump('basicCommits');
      // Phi Phong (cloak illusion) commits ride the same sweep: stamp the
      // maintained id list only, no extra native read on the cast path.
      if(cloakIllusionId(numOf(id))){ST.lastCloakAttemptId=numOf(id);ST.lastCloakAttemptAt=stamp;}}
    // The shared PvE sweep never arms strict chain. Waiting for unique server
    // damage before the next ask costs 500ms (or a 1500ms backoff after two
    // misses) and reads as a stall after a Tuyet Hoc burst. Direct PvP callers
    // still use chainArm(); the escort/tower owners keep their own gates.
    castVerify()?.resetChain?.();
    pace.lastAt=nowMs();pace.pending=null;return true;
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
  const HOTKEY_MAP=freezeObj({Digit1:8001,Digit2:8002,Digit3:8003,Digit4:8004,Digit5:8005,KeyQ:0});
  const hotkeyState={enabled:true,keyEnabled:false,gapMs:1,presses:0,sent:0,blocked:0,lastSkill:0,lastAt:0,reason:'idle',keyEvents:0,lastKey:'',apiPresses:0,apiSent:0,apiBlocked:0,lastVia:''};
  const skillDown=newSet();
  const hotkeySweep={pending:null,lastAt:0};
  function resolveSkillByCode(code){
    const formSkills=transformApi()?.transformed?.()===true?(transformApi().skills?.()||[]):[];
    if(lenOf(formSkills)){
      const index=code==='KeyQ'?lenOf(formSkills)-1:numOf(strRaw(code).slice(-1))-1;
      const id=numOf(formSkills[index]?.id);
      return isSafeInt(id)&&id>0?{id,form:true}:null;
    }
    const s=role().s,rows=concatRows(s?._rtt,s?._wet);
    if(code==='KeyQ'){
      const ready=nativeIdsFromRows(rows,id=>catalogActiveId(id)&&isTuyetHocSkill(id));
      return lenOf(ready)?{id:ready[0],form:false,rows}:null;
    }
    const id=numOf(HOTKEY_MAP[code]);
    if(!isSafeInt(id)||id<=0)return null;
    return hasRowId(rows,id)?{id,form:false,rows}:null;
  }
  // Explicit id path for the API. The id must be one the client itself is
  // currently offering (form skills while transformed, otherwise a live row),
  // so a stale or invented id cannot be forced through the native selector.
  function resolveSkillById(skillId){
    const formSkills=transformApi()?.transformed?.()===true?(transformApi().skills?.()||[]):[];
    if(lenOf(formSkills))return hasSkillId(formSkills,skillId)?{id:skillId,form:true}:null;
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
    if(liveActorId()!==actorId||W.__KVPV_UNIVERSAL_HALTED===true)return 'wrong_actor';
    if(actorDead()||now<numOf(W.__KVPV_USER_UI_UNTIL||0))return 'safe_context';
    if(entryManual()||eventHold())return 'manual_or_event';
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
      if(!isFn(pickFn))return {ok:false,reason:'no_selector'};
      const askOpenBefore=askOpen();
      setAskOpen(true);setPlayerAskAt(now);
      let accepted=false;
      try{accepted=numOf(sweepPick(pickFn,selector,[[numOf(picked.id),0,0]],[],1))===numOf(picked.id);}
      catch(e){return {ok:false,reason:'native_pick_error',error:errStr(e)};}
      finally{setAskOpen(askOpenBefore);}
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
      if(picked.form&&transformApi()?.cast)transformApi().cast(r.c,picked.id);
      else if(castVerify()?.cast)castVerify().cast(picked.id,target,r.c,'08-skill-hotkey');
      else r.c.combat(picked.id);
      thAnimConfirm(picked.id);
      comboPolicyApi()?.holyProcTagCast?.();
    }catch(e){mapSkillSweepAbort(picked.id);hotkeyState.reason='cast_error:'+strRaw(e);return {ok:false,reason:'cast_error',error:strRaw(e)};}
    finally{dispatcher.withdraw?.('08-manual-hotkey','manual');}
    return {ok:true,id:picked.id,via};
  }
  function hotkeyHandler(ev){
    if(hotkeyState.keyEnabled!==true||ev.repeat||ev.ctrlKey||ev.altKey||ev.metaKey)return;
    const code=strRaw(ev.code||'');
    hotkeyState.keyEvents++;hotkeyState.lastKey=code;
    if(!hasOwn(HOTKEY_MAP,code))return;
    if(hasIn(skillDown,code))return;
    addToSet(skillDown,code);
    hotkeyState.presses++;
    const fail=reason=>{hotkeyState.blocked++;hotkeyState.reason=reason;};
    if(ev.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(strRaw(ev.target?.tagName||'')))return fail('typing');
    const now=nowMs(),gate=skillGate(now);
    if(gate)return fail(gate);
    const picked=resolveSkillByCode(code);
    if(!picked)return fail('skill_not_native_ready');
    const out=runSkillCast(picked,now,'key');
    if(!out.ok)fail(out.reason);
  }
  // API trigger (the replacement for the hotkey). Returns a plain result object
  // and never throws, so a caller in another tool can log the real reason.
  function pressSkill(code,via='api'){
    const key=strRaw(code??'');
    hotkeyState.apiPresses++;
    const bail=reason=>{hotkeyState.apiBlocked++;hotkeyState.reason=reason;return {ok:false,reason};};
    if(!hasOwn(HOTKEY_MAP,key))return bail('unknown_key');
    const now=nowMs(),gate=skillGate(now);
    if(gate)return bail(gate);
    const picked=resolveSkillByCode(key);
    if(!picked)return bail('skill_not_native_ready');
    const out=runSkillCast(picked,now,via);
    if(!out.ok)return bail(out.reason);
    hotkeyState.apiSent++;return out;
  }
  function castSkill(id,via='api'){
    const skillId=numOf(id);
    hotkeyState.apiPresses++;
    const bail=reason=>{hotkeyState.apiBlocked++;hotkeyState.reason=reason;return {ok:false,reason};};
    if(!isSafeInt(skillId)||skillId<=0)return bail('bad_skill_id');
    const now=nowMs(),gate=skillGate(now);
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
    const now=nowMs(),gate=skillGate(now);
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
    if(autoState.errorRetryAt&&nowMs()<autoState.errorRetryAt)return;
    try{ autoTickInner(); }
    catch(e){ autoState.reason='error'; autoState.lastError=errStr(e);
      autoState.errorStreak=(num0(autoState.errorStreak))+1;
      autoState.errorRetryAt=nowMs()+minNum(30000,1000*2**minNum(autoState.errorStreak-1,5)); }
  }
  function autoTickInner(){
    if(autoState.errorRetryAt&&nowMs()-autoState.errorRetryAt>60000){autoState.errorStreak=0;autoState.errorRetryAt=0;}
    // Q first (Tuyet Hoc is the strongest per attempt), then rotate the basic
    // kit so one skill on cooldown cannot starve the rest. AUTO_TICK_ATTEMPTS
    // counts Q, so the loop runs attempts-1 times.
    if(autoAttempt('KeyQ'))return;
    for(let i=0;i<autoState.attempts-1;i++){
      const code=AUTO_DIGITS[autoState.cursor];
      autoState.cursor=(autoState.cursor+1)%lenOf(AUTO_DIGITS);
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
        autoState.timer=setAutoTimer(autoTick,autoState.intervalMs);
        W.__KVPV_SKILL_AUTO_TIMER=autoState.timer;
      }
      autoState.reason='starting';
    }else{
      if(autoState.timer!==null){clearAutoTimer(autoState.timer);autoState.timer=null;}
      W.__KVPV_SKILL_AUTO_TIMER=null;
      autoState.reason='off';
    }
    return autoState;
  }
  function blurHandler(){clearMap(skillDown);}
  function skillKeyUpHandler(ev){deleteFrom(skillDown,strRaw(ev?.code||''));}
  function keyMessageHandler(ev){
    const data=ev?.data;
    if(!data||data.__kvpvKey!==1||ev.source!==W.parent||ev.origin!=='https://play.choingay.vn')return;
    const code=strRaw(data.code||''),type=strRaw(data.type||'');
    if(!hasOwn(HOTKEY_MAP,code))return;
    const synthetic={code,type,repeat:false,ctrlKey:false,altKey:false,metaKey:false,target:null,preventDefault(){}};
    if(type==='keydown')hotkeyHandler(synthetic);
    else if(type==='keyup')deleteFrom(skillDown,code);
  }
  // A hot reload re-runs this block with fresh closures, so an auto timer left
  // by the previous instance would keep casting from the old state (and the new
  // one could add a second). Kill it through the global handle, never by name.
  if(W.__KVPV_SKILL_AUTO_TIMER!=null){try{clearTimer(W.__KVPV_SKILL_AUTO_TIMER);}catch(_){}W.__KVPV_SKILL_AUTO_TIMER=null;}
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
  W.KVPV_SKILL_HOTKEY=freezeObj({
    press:pressSkill,
    cast:castSkill,
    configure(next={}){
      if(isBool(next?.enabled))hotkeyState.enabled=next.enabled;
      if(isBool(next?.keys))hotkeyState.keyEnabled=next.keys;
      if(isBool(next?.auto))setAuto(next.auto);
      if(next?.autoIntervalMs!==undefined){
        const value=numOf(next.autoIntervalMs);
        if(!isSafeInt(value)||value<10||value>2000)throwErr('autoIntervalMs must be an integer 10..2000');
        autoState.intervalMs=value;
        if(autoState.on===true){setAuto(false);setAuto(true);}
      }
      if(next?.autoAttempts!==undefined){
        const value=numOf(next.autoAttempts);
        if(!isSafeInt(value)||value<1||value>30)throwErr('autoAttempts must be an integer 1..30');
        autoState.attempts=value;
      }
      if(next?.gapMs!==undefined){
        const value=numOf(next.gapMs);
        // Floor is 1 ms on purpose (user order 2026-12-13): nowMs() has 1 ms
        // resolution, so 1 means "at most one manual cast per millisecond" — the
        // real pacing then comes from the native cooldown/range gate below,
        // not from this timer.
        if(!isSafeInt(value)||value<1||value>1000)throwErr('Hotkey gapMs must be an integer 1..1000');
        hotkeyState.gapMs=value;
      }
      return {enabled:hotkeyState.enabled,keys:hotkeyState.keyEnabled,auto:autoState.on,autoIntervalMs:autoState.intervalMs,autoAttempts:autoState.attempts,gapMs:hotkeyState.gapMs};
    },
    status(){return mergeObj(hotkeyState,{auto:mergeObj(autoState,{timer:autoState.timer!==null}),heldSkills:copyList(skillDown),map:copyObj(HOTKEY_MAP),manualLane:W.KVPV?.core?.scene?.combat?.status?.()?.lanes?.manual??null,transformed:transformApi()?.transformed?.()===true,note:'API trigger: press("Digit1".."Digit5"|"KeyQ") or cast(id); configure({auto:true}) lets the same chain fire itself every autoIntervalMs; keyboard off by default (configure({keys:true})); no WSAD movement binding'});}
  });
  function setTianQuanMpackExtras(enabled=true){
    tqMpack.enabled=enabled===true;
    return {enabled:tqMpack.enabled,extraIds:tqActiveExtraIds(),nativeOnly:true};
  }
__esmLocal180=setTianQuanMpackExtras;

  // occ cfg[3] attack radius is static per occ; cache bounded so tick
  // paths stop re-probing getCfgById for the same boss/mob.
  const occRangeCache=newMap();
  function occRange(occ){
    const id=numOf(occ);
    if(hasIn(occRangeCache,id))return getFrom(occRangeCache,id);
    const v=numOf(occCfgIns()?.getCfgById?.(id)?.[3]);
    if(isFiniteNum(v)&&v>0){setIn(occRangeCache,id,v);boundMap(occRangeCache,64);}
    return v;
  }
  function bossRange(){const cfg=occRange(prop(role().c?.target,'occ'))||0;

    const observed=num0((__getKVPV5()?.statusLite?.()??__getKVPV5()?.status?.(false))?.observedDangerRadius);return maxNum(cfg,observed);}
__esmLocal181=bossRange;


  

  // Exact 310 must itself count as on the ring: the old d>CFG.min rejected
  // the goal when min=max=310. Float noise gets the same epsilon both sides.
  // Far rings stand at exactly 310, but native path noise parks 0.5..1 unit off
  // the waypoint. CFG.min=max=310 collapsed outside() to 310+-0.001, so a
  // castable 310.6 was never "arrived" and kept re-arming radial recovery.
  // Use the shared settle epsilon on far rings; ordinary maps keep the band.
  function outside(d){return isFiniteNum(d)&&(farRingBoss()&&!farStandoffOff()
    ?atFarGoal(d,farRingGoal())
    :d>=CFG.min-TQ_GOAL_EPSILON&&d<=CFG.max+TQ_GOAL_EPSILON);}
  // The 310 standoff only exists on the three far rings. Every other map has
  // no ring: native range is the only authority. Enabling anyMap without this
  // walked the actor to 302 on normal maps, native range refused every cast, and
  // the package looked frozen while it was actually out of its own range.
  function ringScope(kind){
    const s=scopeStatus();
    // The physical map wins over the resolved kind. resolveStatus() drops kind to
    // OUTSIDE whenever a far-ring sub-condition fails for one tick, and treating
    // that flicker as a normal map walked the actor off the ring.
    if(s?.physical)return true;
    const k=strRaw(kind??s?.effectiveKind??s?.kind??'');
    // An unresolved kind must never be treated as a normal map either.
    return k===''||isFarRingKind(k);
  }
__esmLocal182=outside;


  

  

  var combatOwnerMemoAt=-1,combatOwnerMemo=null;
  function combatOwner(){
    // tick() + canFightInner() + tqFive phase probe each built a fresh
    // HitRun statusLite object in the same ms; same-ms memo like canFight.
    const nowMsV=nowMs();
    if(nowMsV===combatOwnerMemoAt)return combatOwnerMemo;
    combatOwnerMemo=tqDistanceOnly()?{running:true,phase:'FIGHT',owner:'TQ_DISTANCE_ONLY'}:
      (__getKVPV5()?.statusLite?.()??__getKVPV5()?.status?.(false));
    combatOwnerMemoAt=nowMsV;
    return combatOwnerMemo;
  }
__esmLocal183=combatOwner;


  

  function towerFinish(){

    const threshold=null;

    if(threshold===null)return false;

    const t=role().c?.target,h=prop(t,'hp'),current=numOf(h?.[0]),max=numOf(h?.[1]);

    return eligible(t)&&isArr(h)&&isFiniteNum(current)&&isFiniteNum(max)&&max>0&&current>0&&current/max<=threshold;

  }
__esmLocal184=towerFinish;


  var canFightMemoAt=-1,canFightMemo=false;
  function canFight(){
    const nowMsV=nowMs();
    if(nowMsV===canFightMemoAt)return canFightMemo;
    canFightMemo=canFightInner();canFightMemoAt=nowMsV;
    return canFightMemo;
  }
  function canFightInner(){
    if(actorDead())return false;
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
      if(!t||numOf(prop(t,'type'))!==1)return false;
      const hp=prop(t,'hp');
      if(isArr(hp)&&hp[0]!==null&&hp[0]!==''&&numOf(hp[0])<=0)return false;
    }
    const hr=combatOwner();

    return hr?.running===true&&hr.phase==='FIGHT'&&r.m?._fut!==3&&r.m?._fut!==4;}
__esmLocal185=canFight;


  function stats(occ,id){const k=key(occ,id);if(!hasIn(ST.stats,k)){setIn(ST.stats,k,{attempts:0,hits:0,damage:0,unconfirmed:0});boundMap(ST.stats,64);}return getFrom(ST.stats,k);}
__esmLocal186=stats;

  // Per-boss stats reset on every wave (occ changes), but damage ranking is a
  // property of the skill in this map. Keep a bounded per-scene aggregate only
  // for calibration: verified/range proof used elsewhere stays per-occ.
  const thCalibrationWave={key:'',at:0,rows:newMap()};
  function calibRow(id,create=false){
    const k=strRaw(scene()),now=nowMs();
    if(thCalibrationWave.key!==k||now-thCalibrationWave.at>600000){
      thCalibrationWave.key=k;thCalibrationWave.at=now;clearMap(thCalibrationWave.rows);
    }
    const n=numOf(id);if(!isTuyetHocSkill(n))return null;
    let row=getFrom(thCalibrationWave.rows,n);
    if(!row&&create){row={attempts:0,hits:0,damage:0,unconfirmed:0,proofs:0,distance:0};setIn(thCalibrationWave.rows,n,row);boundMap(thCalibrationWave.rows,16);}
    return row??null;
  }


  

  function settle(c,hit){let _r;pacer?.observe(hit,c.tuningEligible===true&&canFight()&&atPosition(_r=role())&&c.targetId===identity(_r.c?.target)&&c.scene===scene());}
__esmLocal187=settle;


  

  function expire(){const t=nowMs();for(const c of ST.casts)if(!c.used&&t-c.time>CFG.castTtlMs){c.used=true;stats(c.occ,c.id).unconfirmed++;ST.unconfirmedById[c.id]=(ST.unconfirmedById[c.id]||0)+1;if(c.id>=1001&&c.id<=1008){bump('thSeen');thReject(c.id,numOr(c.time,t));if(numOf(ST.thAnimId)===c.id&&ST.thAnimConfirmed!==true)thAnimClear();}const cr=calibRow(c.id,true);if(cr)cr.unconfirmed++;metrics?.result(c.serial,false,0,c.metricsInterrupted===true);

      if(c.mixedBasic&&!c.metricsInterrupted&&c.targetId===identity(ST.target)&&!tqFive?.active()){mixed.unconfirmed++;if(mixed.hits===0&&mixed.unconfirmed>=3&&!mixed.suspended){mixed.suspended=true;mixed.suspendedAt=nowMs();mixed.wantBasic=false;note('BASIC-SUSPENDED',{reason:'three_unconfirmed_basic_results',bossId:c.targetId});}}

      settle(c,false);}}
__esmLocal188=expire;


  

  function supportedDistance(occ,id){
    const ev=getFrom(ST.evidence,key(occ,id))||[],need=CFG.minCastConfirmations;
    const top=[];for(const x of ev){const v=minNum(x.castDistance,x.hitDistance);
      let i=lenOf(top);while(i>0&&top[i-1]<v)i--;if(i<need){top.splice(i,0,v);if(lenOf(top)>need)top.length=need;}}
    return top[need-1]??0;}
__esmLocal189=supportedDistance;


  

  function proofsSize(occ,id){return getFrom(ST.proofs,key(occ,id))?.size||0;}
  function verified(occ,id){return proofsSize(occ,id)>=CFG.minCastConfirmations;}
__esmLocal192=verified;


  

  // Keep unresolved hit records; after a completed native cycle they need not stall the next basic.

  function basicPendingBlocks(c){const _r=role(),combat=_r.c;if(tqFive?.active())return animationPlaying(combat);if(CFG.basicOnly)return animationPlaying(combat)||combat?.isCooldown?.()!==false;if(mixed.hitQuota===null)return true;const row=selectorRow(_r.s,c.id);const wait=maxNum(500,num0(row?.[2]));return nowMs()-c.time<wait||animationPlaying(combat)||combat?.isCooldown?.()!==false;}
__esmLocal194=basicPendingBlocks;


  
  const basicQuotaSatisfied=__captureESMFunction((__esmLocal196=(id=>mixed.suspended||mixed.hitQuota===null||catalogActiveId(id)||mixed.confirmedSinceTH>=mixed.hitQuota)),"basicQuotaSatisfied");
  // `thMode` lets a caller that already snapshotted tianQuanThMode() (the
  // per-row selector filters) pass it in instead of rebuilding two status()
  // objects for every candidate row. Omitted callers keep the live read.
  function allowed(id,occ,d,thMode){const transformSkill=isTransformSkill(id);if(tqLiveSelection(id)&&tqTowerSkillScope())return true;
    // Live 2026-12-23: policy_or_range froze TQ casting 4661s at ring 309.
    // Policy is a rotation preference, never a cast prerequisite: after
    // 15s with no basic/TH cast in a far ring, allow ready basic/TH.
    if(isFarRingKind(currentFarKind())&&(catalogBasicId(id)||isTuyetHocSkill(numOf(id)))&&
       nowMs()-num0(ST.lastBasicCastAt)>15000&&nowMs()-num0(ST.lastThCastAt)>15000)return true;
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
    if(!transformSkill&&!catalogBasicId(numOf(id))&&(thMode??tianQuanThMode())&&(!isTuyetHocSkill(numOf(id))||ST.mode==='STRICT'&&thCalibration.autoLocked&&numOf(id)!==thCalibration.skillId))return false;if(!transformSkill&&tqFive?.active()&&(catalogBasicId(id)?!hasId(tqFive.ids(),numOf(id)):!tqFive.allowsTuyetHoc()||!tqSelectableNative(id)))return false;if(mixed.suspended&&nowMs()-Number(mixed.suspendedAt||0)>=30000){mixed.suspended=false;mixed.unconfirmed=0;mixed.wantBasic=true;note('BASIC-SUSPEND-EXPIRED',{reason:'suspend_ttl_30s'});}if(catalogBasicId(id))return selectedBasic(id)&&(tqFive?.active()||mixed.enabled&&!mixed.suspended)&&(hasRowId(role().s?._rtt,numOf(id))||hasRowId(role().s?._wet,numOf(id)))&&

    !(()=>{for(const c of ST.casts)
      if(!c.used&&c.basicCast&&basicPendingBlocks(c)&&c.id===numOf(id)&&c.targetId===identity(role().c?.target)&&c.scene===scene()&&nowMs()-c.time<=CFG.castTtlMs)return true;
      return false;})();

    return (isTransformSkill(id)||basicQuotaSatisfied(id))&&candidate(numOf(id))&&

    !((burst.enabled||pacer)&&!transforming()&&(__captureESMFunction((__esmLocal201=(()=>{
      const pending=[];for(const c of ST.casts)
        if(!c.used&&c.id===numOf(id)&&c.targetId===identity(role().c?.target)&&c.scene===scene()&&nowMs()-c.time<=CFG.castTtlMs)pushTo(pending,c);
      if(!lenOf(pending))return false;
      const allowedRetry=tqNativeReadyRepeat(numOf(id),pending);
      if(!allowedRetry&&tqIdleFill.enabled&&tqFive?.active()&&tqDistanceOnly()&&
        catalogActiveId(numOf(id)))tqIdleFill.deniedPending++;
      return !allowedRetry;
    })),""))())&&

    (ST.mode==='SCAN'||!ringScope()||(verified(occ,id)&&isFiniteNum(d)&&d<=supportedDistance(occ,id)+0.01));}
__esmLocal197=allowed;


  // Native skill readiness wins over delayed damage observation only in TQ SCAN.
  // Limit overlapping pending records to avoid a 1ms flood when the browser
  // exposes a ready row but the server has not confirmed any of the attempts.
  function tqNativeReadyRepeat(id,pending){
    if(!tqIdleFill.enabled||ST.mode!=='SCAN'||!tqFive?.active()||
      !tqDistanceOnly()||!isSafeInt(id)||id<1001||id>1008)return false;
    if(lenOf(pending)>=tqIdleFill.maxPendingPerTH)return false;
    const r=role(),now=nowMs(),c=r.c;
    if(!isFn(c?.isCooldown)||c.isCooldown()!==false||
       animationPlaying(c)||!castReady())return false;
    const row=selectorRow(r.s,id);
    // Native selector may advance row[1] before combat(id) executes. A one-shot
    // selection token carries proof it chose this exact ID from a ready row.
    const token=ST.tqSelectedNative;
    const selectedNow=token?.id===id&&token.targetId===identity(c?.target)&&
      token.scene===scene()&&now-token.at>=0&&now-token.at<=40;
    if(!row||!finiteNum(row[1])||
      (numOf(row[1])>=now&&!selectedNow))return false;
    const duration=numOf(row[2]);
    const minGap=maxNum(tqIdleFill.minRepeatMs,isFiniteNum(duration)&&duration>0?minNum(1000,duration):0);
    let latest=-Infinity;for(const x of pending)if(x.time>latest)latest=x.time;
    return now-latest>=minGap;
  }
__esmLocal203=tqNativeReadyRepeat;

  

  var targetDistanceMemoAt=-1,targetDistanceMemo=null;
  function targetDistance(){
    const nowMsV=nowMs();
    if(nowMsV===targetDistanceMemoAt)return targetDistanceMemo;
    targetDistanceMemo=targetDistanceInner();targetDistanceMemoAt=nowMsV;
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
    return minNum(CFG.goal,best-0.2);

  }
__esmLocal206=targetDistance;


  

  function note(type,data){pushTo(ST.history,{time:nowMs(),type,data});trimList(ST.history,60);}
__esmLocal209=note;


  

  function restore(h){if(!h)return;const {obj,k,fn,own}=h;
    // Chain removal splices this guard out from under any later wrapper;
    // identity-only restore used to abandon it installed (resurrection).
    if(hookChain()?.remove?.(obj,k,'KVPV_SKILL_PACKAGE_PLAYER'))return;
    if(obj[k]!==fn){const owner=strRaw(obj[k]?.__KVPV_HOOK_OWNER||'unknown');lastErr('Hook replaced by '+owner+': '+k);return;}try{if(own)defineProp(obj,k,own);else delete obj[k];}catch(e){lastErr(strRaw(e));}}
__esmLocal210=restore;


  

  function hook(obj,k,mk){

    if(!isFn(obj?.[k]))return null;

    let own=descOf(obj,k);if(own&&!own.configurable)return null;

    let base=obj[k];const seen=newSet();

    

    while(isFn(base?.__KVPV_SKILL_PACKAGE_PLAYER_PARENT)&&!hasIn(seen,base)){addToSet(seen,base);base=base.__KVPV_SKILL_PACKAGE_PLAYER_PARENT;}

    const legacy=__captureESMFunction((__esmLocal212=(fn=>{const text=fnText(fn);

      return k==='combat'?startsStr(text,'function(skillId){')&&includesStr(text,'ST.running&&this===r.c')&&includesStr(text,'ST.lastInvocation=nowMs()'):

        k==='_f7t'&&startsStr(text,'function(active,common,mode){')&&includesStr(text,'ST.running&&this===r.s')&&includesStr(text,'ST.skillWaits');})),"legacy");

    

    

    if(legacy(base)){

      let proto=protoOf(obj),candidate;

      while(proto){const d=descOf(proto,k);if(isFn(d?.value)){candidate=d.value;break;}proto=protoOf(proto);}

      if(!candidate||legacy(candidate)){lastErr('Cannot safely unwrap legacy Skill Package '+k);return null;}

      base=candidate;

    }

    if(base!==obj[k]){

      const inherited=protoOf(obj)?.[k];

      own=base===inherited?undefined:{value:base,writable:true,configurable:true,enumerable:boolOf(own?.enumerable)};

      note('HOOK-DEDUP',{method:k});

    }

    // Preferred: shared hook chain. Same-owner reinstall (hot reload) swaps
    // the handler in place; removal splices correctly under later wrappers.
    // mk(next) preserves the exact native call: selector runs at most once
    // and its result goes straight to combat with no async boundary.
    const token=hookChain()?.wrap?.(obj,k,'KVPV_SKILL_PACKAGE_PLAYER',
      (next,self,args)=>mk((...a)=>next(...a)).apply(self,args));
    if(token)return {obj,k,fn:obj[k],own};

    const wrapped=mk(base);defineProp(wrapped,'__KVPV_SKILL_PACKAGE_PLAYER_PARENT',{value:base});defineProp(wrapped,'__KVPV_HOOK_OWNER',{value:'KVPV_SKILL_PACKAGE_PLAYER'});

    defineProp(obj,k,{value:wrapped,writable:true,configurable:true,enumerable:boolOf(own?.enumerable)});return {obj,k,fn:wrapped,own};

  }
__esmLocal211=hook;


  

  function unbind(){ST.basicImpactSerial=null;detachDispatch();for(const h of reverseList(ST.movement))restore(h);ST.movement=[];restore(ST.s);restore(ST.c);ST.s=null;ST.c=null;ST.positioning=false;}
__esmLocal213=unbind;


  

  function atPosition(r,kind=scopeStatus()?.kind){
    // Verified bossless type-35 instance: no ring to hold, cast from wherever
    // the native client accepts the selected monster.
    if(bosslessTq())return isFn(r.c?.isValidRange)?r.c.isValidRange()===true:false;
    // Main player casts while holding the exact 310 point. The native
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
      if(isFn(r.c?.isValidRange))return r.c.isValidRange()===true;
      return r.c?.target?.isValidRange?.()===true;
    }
    const d=radius(r.a,r.c?.target),goal=targetDistance();
    // Far ring (incl. OUTSIDE flicker with a physical far map): the ring
    // distance is the cast authority, same 304.5..312 band as standstill.
    // outside() caps at CFG.max=310 here, which refused every cast at
    // 306..312 whenever standStill was off.
    if(isFarRingKind(currentFarKind())||ringScope(kind))
      return goal!==null&&tqCastBand(d,goal);
    return goal!==null&&outside(d)&&near(d,goal,CFG.tolerance+(ST.mode==='SCAN'&&ST.arrivalSnap?1:0))&&(ST.mode!=='STRICT'||d<=goal+0.2);}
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
        if(ST.moveGoal&&isFn(r.m?.stop)){ST.ownMove=true;try{r.m.stop();}finally{ST.ownMove=false;}}
        ST.positioning=false;ST.moveGoal=null;ST.positioningSince=0;
        bump('positionStaleClears');
      }else{
        // Positioning must not become a cast freeze either. When the mover gives
        // up (position_stalled_bounded / position_oscillation_bounded) it parks the
        // actor for up to 8s while ST.positioning stays true. After
        // positionCastBypassMs of continuous positioning a natively in-range target
        // may cast; the movement controller keeps its own pause untouched.
        if(!ST.positioningSince)ST.positioningSince=nowMs();
        const bypass=nonNeg(num0(CFG.positionCastBypassMs));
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
        if(inCastBand||(bypass>0&&nowMs()-ST.positioningSince>=bypass&&r.c?.target)){
          // Live 2026-12-23 TQ boss distance 0: positioning never reached
          // ring 310 and isValidRange stayed false, freezing cast forever.
          // After bypass window cast at current distance; keeper keeps moving.
          bump('positionCastBypass');
          ST.castBlock='positioning_bypassed';return true;
        }
        ST.castBlock='positioning';return false;
      }
    }else ST.positioningSince=0;
    if(!atPos){
      const d=radius(r.a,r.c?.target),goal=targetDistance();
      ST.castBlock=goal===null?'no_ring_goal':'distance_'+(isFiniteNum(d)?round2(d):'?')+'_goal_'+goal;
      return false;
    }
    ST.castBlock=null;return true;
  }
__esmLocal215=castReady;


  

  function guardMovement(r){

    

    

    const entryGuard=__captureESMFunction((__esmLocal217=(()=>{const hr=combatOwner(),hp=prop(r.a,'hp');return ST.running&&


      !actorDead()&&isArr(hp)&&numOf(hp[1])>0&&numOf(hp[0])/numOf(hp[1])*100>35;})),"entryGuard");

    for(const method of ['moveTo','moveToCoordinate','moveByPath']){

    if(!isFn(r.m[method]))continue;

    const move=hook(r.m,method,__captureESMFunction((__esmLocal218=(native=>__captureESMFunction((__esmLocal219=(function(...args){

      // Chỉ giữ vị trí bắn ở 3 map far-ring. Các map khác cho native áp sát
      // mục tiêu, không chặn steering (chặn là nguyên nhân kẹt nhân vật).
      const scope=scopeStatus();
      const stageHold=isFarRingKind(strRaw(scope?.kind??''))&&scope?.inside===true;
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
      const ownMovement=ST.moveGoal!=null||(ST.positioning===true&&nowMs()-numOf(ST.lastMove||0)<2500);
      const suppress=ST.running&&scope?.kind!=='TRU_TIEN'&&(canFight()||entryGuard())&&
        (eligible(r.c?.target)||stageHold)&&!towerFinish()&&!ST.ownMove&&!moveOwning();
      if(suppress){
        if(ownMovement){bump('blockedSteering');return undefined;}
        // Nothing of ours is moving, so let the game move instead of freezing.
        // Counted: an uncounted release looks identical to a dead guard.
        bump('steeringReleased');
      }

      return applyFn(native,this,args);

    })),""))),""));

    if(!move){for(const h of reverseList(ST.movement))restore(h);ST.movement=[];return false;}pushTo(ST.movement,move);

    }

    if(!lenOf(ST.movement))return false;

    if(isFn(r.m.stop)){

      const stopHook=hook(r.m,'stop',__captureESMFunction((__esmLocal220=(native=>__captureESMFunction((__esmLocal221=(function(...args){

        let kind;
        if(ST.running&&(kind=scopeStatus()?.kind)!=='TRU_TIEN'&&ST.positioning&&canFight()&&!towerFinish()&&!ST.ownMove&&!moveOwning()&&!atPosition(r,kind)){bump('blockedSteering');return undefined;}

        return applyFn(native,this,args);

      })),""))),""));

      if(!stopHook){for(const h of reverseList(ST.movement))restore(h);ST.movement=[];return false;}pushTo(ST.movement,stopHook);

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
    nowMs()-numOf(ST.basicImpactAt||0)<=nonNeg(numOr(CFG.tailCutWindowMs,250)))),"basicTailReady");
  // TQ: only matched damage may release the tails of 8001..8005; other maps keep 8001/8005.
  const confirmedTailSkill=__captureESMFunction((__esmLocal224=(id=>tqFive?.active()?hasId(tqFive.ids(),numOf(id)):hasId([8001,8005],numOf(id)))),"confirmedTailSkill");

  function nativeReady(c){

    if(confirmedTailCut&&basicTailReady()&&canFight()){

      const cast=ST.casts.findLast?.(__captureESMFunction((__esmLocal226=(x=>x.serial===ST.basicImpactSerial)),"")),tween=c?._jh;

      if(cast?.used&&!cast.tailCut&&confirmedTailSkill(cast.id)&&cast.targetId===identity(c.target)&&cast.scene===scene()&&tween?.isPlaying===true&&isFn(tween.stop)){

        cast.tailCut=true;try{tween.stop();if(c._jh===tween)c._jh=null;confirmedTailCuts++;}

        catch(e){confirmedTailCut=false;lastErr(errStr(e));}

      }

    }

    return (!animationPlaying(c)||basicTailReady())&&(!isFn(c?.isCooldown)||c.isCooldown()===false);

  }
__esmLocal225=nativeReady;


  // In Tian Quan, let a basic skill with a native-ready selector row through
  // the extension's component-wide cooldown gate. Tuyet Hoc keeps native gating.
  function tqBasicDispatchReady(id,c){
    const token=ST.tqSelectedBasic,now=nowMs();
    return tqFive?.active()&&isBasic(id)&&token?.id===numOf(id)&&
      token.targetId===identity(c?.target)&&token.scene===scene()&&
      now-token.at>=0&&now-token.at<=80&&(!animationPlaying(c)||basicTailReady());
  }
__esmLocal227=tqBasicDispatchReady;

  

  

  function burstCast(r){

    const now=nowMs(),batchGap=maxNum(100,CFG.scanMs);if(now<burst.nextAt){setReason('waiting_burst_gap');return;}

    if(!nativeReady(r.c)){setReason('waiting_native_cooldown');return;}

    

    if(r.c.isValidTarget?.()!==true){setReason('native_target_invalid');return;}

    const selectorRows=[];
    for(const rows of [r.s?._rtt,r.s?._wet])if(isArr(rows))for(const row of rows)pushTo(selectorRows,row);
    const readySet=newSet();
    for(const row of selectorRows){
      const id=numOf(row?.[0]);
      if(isTuyetHocSkill(id)&&finiteNum(row?.[1])&&numOf(row[1])<now&&
        tqSelectableNative(id)&&thCooldownLeft(id,selectorRows,now)<=0&&!thRejected(id,now))
        addToSet(readySet,id);
    }
    const roster=[];
    for(const x of skillNames())if(hasIn(readySet,x.id))pushTo(roster,x.id);
      offset=lenOf(roster)?ST.skillCursor%lenOf(roster):0,
      ids=rotate(roster,offset);
    if(!lenOf(ids)){setReason('waiting_ready_tuyet_hoc');burst.lastPass={at:now,readyIds:[],attempted:[],selectorRejected:[],blockedBy:'no_native_ready_rows'};burst.nextAt=now+batchGap;return;}

    const group={serial:burst.serial+1,at:now,bossId:identity(r.c.target),scene:scene(),readyIds:copyList(ids),attempted:[],selectorRejected:[],confirmed:[],matchedDamage:0};

    pushTo(burst.history,group);burst.active=group;

    burst.dispatch=true;burst.nextAt=now+batchGap;burst.lastPass=group;

    try{

      for(const id of ids){

        if(!castReady()||!eligible(r.c.target)||identity(r.c.target)!==group.bossId||scene()!==group.scene)break;

        if(!castBudgetOk(false)){setReason('cast_rate_cap');break;}

        if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){setReason('combat_dispatch_wait');break;}
        burst.desired=id;const selected=numOf(r.s.selectSkill?.());

        if(selected!==id){pushTo(group.selectorRejected,{id,selected:isFiniteNum(selected)?selected:null});continue;}
        if(!castBudgetOk()){setReason('cast_rate_cap');break;}
        const before=dispatch.signals+dispatch.unverifiable;r.c.combat(id);

        if(dispatch.signals+dispatch.unverifiable>before){pushTo(group.attempted,id);bump('fastCasts');}

      }

    }finally{burst.dispatch=false;burst.desired=null;burst.active=null;

      if(!group.attempted.length)burst.history.pop();
      else{burst.serial++;trimList(burst.history,30);}}

    let burstWaiting=false;for(const c of ST.casts)
      if(!c.used&&c.targetId===identity(r.c.target)&&c.scene===scene()){burstWaiting=true;break;}
    setReason(group.attempted.length?'burst_dispatched':burstWaiting?'burst_waiting_results':'waiting_ready_tuyet_hoc');

  }
__esmLocal228=burstCast;


  

  function thGapCast(r){
    if(basicSolo4100Active()||pilot4100THOnly()||!thGapActive(r.c))return false;
    if(!thGapNativeReady(r.c)){thGap.blockedCooldown++;setReason('th_gap_native_cooldown');return true;}
    if(r.c.isValidTarget?.()!==true){setReason('native_target_invalid');return true;}
    if(!castBudgetOk(false)){setReason('cast_rate_cap');return true;}
    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){setReason('combat_dispatch_wait');return true;}
    thGap.picking=true;
    try{
      const id=numOf(r.s.selectSkill?.()),occ=numOf(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);
      if(!isBasic(id)||id>8013||!allowed(id,occ,d)){setReason('th_gap_no_ready_basic');return true;}
      if(!castBudgetOk()){setReason('cast_rate_cap');return true;}
      const before=dispatch.signals+dispatch.unverifiable;r.c.combat(id);
      if(dispatch.signals+dispatch.unverifiable>before){thGap.attempts++;bump('fastCasts');setReason('th_gap_basic_native_attempt');}
      else setReason('th_gap_basic_blocked');
      return true;
    }finally{thGap.picking=false;}
  }
__esmLocal236=thGapCast;

  function fastCast(r,options={}){
    if(!castBudgetOk(false)){setReason('cast_rate_cap');return;}

    // Ring recovery used to return before this call, so Linh Lung / Phù Văn
    // stood outside the 5-unit band with the skill package never asked.
    // A recovery cast still requires a live fight, a native target and native
    // range; it does not treat melee as the standing spot.
    if(options.recovering===true){
      if(!canFight())return;
      if(isFn(r.c?.isValidTarget)&&r.c.isValidTarget()!==true)return;
      // Far-ring recovery: distance is the authority like the normal cast
      // path. Native isValidRange() is false at the whole 310..312 ring, so
      // demanding it made every stall-recovery cast die silently.
      const rd=radius(r.a,r.c?.target),rgoal=targetDistance();
      const ringAuthority=(isFarRingKind(currentFarKind())||ringScope())&&
        rgoal!==null&&Number.isFinite(rd)&&rd>=rgoal-FAR_SETTLE_EPSILON&&rd<=rgoal+TQ_CAST_BAND;
      if(!ringAuthority&&isFn(r.c?.isValidRange)&&r.c.isValidRange()!==true)return;
    }else if(!castReady())return;

    if(burst.enabled&&!transforming())return burstCast(r);

    if(thGapCast(r))return;

    if(!isFn(r.c.isValidTarget)||r.c.isValidTarget()!==true){setReason('native_target_invalid');return;}

    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){setReason('combat_dispatch_wait');return;}
    if(!ST.playerSweep)ST.playerSweep={cursor:0,basicCursor:0,weave:false,basicStreak:0,cdBlocked:false,lastAt:-Infinity,pending:null};
    const skill=mapSweep(r.s,ST.playerSweep);
    if(skill<=0||!sweepCommit(ST.playerSweep,skill)){
      if(options.recovering!==true)setReason('waiting_ready_skill_thuong_or_tuyet_hoc');
      return;
    }
    if(!castBudgetOk()){setReason('cast_rate_cap');return;}
    W.KVPV_SKILL_SWEEP_CAST=true;
    const signalsBefore=dispatch.signals+dispatch.unverifiable;
    try{r.c.combat(skill);
      // fastCasts counts REAL dispatches (1039 signal), not attempts: a
      // combat() swallowed by the HitRun phase guard must read as no cast.
      if(dispatch.signals+dispatch.unverifiable>signalsBefore){
        bump('fastCasts');setReason('casting_native_skill');
      }else setReason('cast_silent_dispatch');
      if(moveAttack()?.enabled?.()===true&&r.m?.running?.()===true)moveAttack()?.cast?.();
      thAnimConfirm(skill);
    }catch(e){mapSkillSweepAbort(skill);throw e;}
    finally{W.KVPV_SKILL_SWEEP_CAST=false;}

  }
__esmLocal237=fastCast;


  // At the last 2% HP of a native dungeon Boss, the far-ring selector
  // cannot run. Cast learned native basics in melee through the owned combat
  // method, without changing native cooldown rows or sending custom RPCs.
  function dungeonFinishBasic(r){
    if(!towerFinish()||!canFight()||!eligible(r.c?.target))return false;
    if(isFn(r.c?.isValidTarget)&&r.c.isValidTarget()!==true){
      setReason('dungeon_finish_invalid_target');return false;
    }
    if(isFn(r.c?.isValidRange)&&r.c.isValidRange()!==true){
      setReason('dungeon_finish_out_of_native_range');return false;
    }
    const now=nowMs();
    if(now-ST.lastInvocation<maxNum(1,currentPace())){
      setReason('dungeon_finish_waiting_pace');return false;
    }
    if(!nativeReady(r.c)){
      setReason('dungeon_finish_waiting_native_ready');return false;
    }
    const learned=[];
    for(const rows of [r.s?._rtt,r.s?._wet])if(isArr(rows))for(const row of rows)
      if(isArr(row)&&safeInt(row[0])&&numOf(row[0])>=8001&&numOf(row[0])<=8013&&selectedBasic(numOf(row[0]))&&finiteNum(row[1])&&numOf(row[1])<now)pushTo(learned,row);
    if(!lenOf(learned)){
      setReason('dungeon_finish_waiting_basic_ready');return false;
    }
    const id=numOf(learned[ST.finishCursor%lenOf(learned)][0]);
    if(nowMs()-playerAskAt()<askGap()){setReason('dungeon_finish_waiting_pace');return false;}
    // Claim first: losing the lane must not burn the shared ask window.
    if(!castBudgetOk(false)){setReason('cast_rate_cap');return false;}
    if(W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80)!==true){setReason('combat_dispatch_wait');return true;}
    const selected=numOf(r.s?.selectSkill?.());
    if(selected!==id){setReason('dungeon_finish_native_selector_mismatch');return true;}
    if(!castBudgetOk()){setReason('cast_rate_cap');return false;}
    setPlayerAskAt(nowMs());
    ST.finishCursor=(ST.finishCursor+1)%5;
    const signalsBefore=dispatch.signals+dispatch.unverifiable;
    r.c.combat(id); // through the existing native finish combat wrapper
    if(dispatch.signals+dispatch.unverifiable>signalsBefore)bump('fastCasts');
    setReason('dungeon_finish_basic_cast');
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
    const thMarkerId=numOf(marker)/10000;
    const thEntry=isSafeInt(thMarkerId)&&thMarkerId>=1001&&thMarkerId<=1008
      ?{at:nowMs(),marker:numOf(marker),damage:numOf(damage),flags:numOf(flags),
        source:strRaw(source)===actorId?'self':'other',verdict:'pending'}:null;
    if(thEntry){
      hitDiagnostics.thReceived++;
      pushTo(hitDiagnostics.thRecent,thEntry);
      trimList(hitDiagnostics.thRecent,24);
    }

    const reject=__captureESMFunction((__esmLocal241=(reason=>{hitDiagnostics.rejected[reason]=(hitDiagnostics.rejected[reason]||0)+1;
      if(thEntry&&thEntry.verdict==='pending')thEntry.verdict=reason;

      if(strRaw(source)===actorId){pushTo(hitDiagnostics.recent,{at:nowMs(),reason,source:strRaw(source),receiver:strRaw(receiver),marker:numOf(marker),damage:numOf(damage),flags:numOf(flags)});trimList(hitDiagnostics.recent,16);}})),"reject");

    if(strRaw(source)!==actorId){reject('foreign_source');return;}

    if(strRaw(receiver)!==identity(ST.target)){reject('wrong_receiver');return;}

    // A miss still produces an event: the client flags it 8 (dodge) with damage
    // 0, and the marker still carries the skill id. Counting those by id is what
    // separates "the server never processed the cast" from "the cast landed and
    // missed" - the two need opposite fixes. Tuyet Hoc lands about 2 of every 34
    // dispatches while its cooldown gate is provably correct (attempts match each
    // skill's own cooldown), so the split decides which side is at fault. Without
    // this the id was thrown away and the question was unanswerable.
    if(!(numOf(damage)>0)){
      const zeroId=numOf(marker)/10000;
      if(isSafeInt(zeroId)&&zeroId>0){
        if(ST.zeroById[zeroId]!==undefined)ST.zeroById[zeroId]++;
        else if(ST.zeroByIdCount<64){ST.zeroById[zeroId]=1;bump('zeroByIdCount');}
        // Evasion accounting. A damage-0 event is the client reporting that the
        // cast produced nothing (a dodge carries flag 8 with damage 0, and the
        // marker still names the skill). It still consumed a cast, so it has to
        // sit in the denominator of damage-per-attempt; otherwise a skill the
        // Boss dodges often keeps its inflated per-hit average and wins slots it
        // does not deserve.
        // Only real rotation members are recorded. isBasic() alone also matches
        // the pet's own skill, and its dodges (39 in one window) would otherwise
        // occupy evidence rows that no cast can ever fill.
        if(isBasic(zeroId)&&(hasIn(thGap.measured,zeroId)||
          (isArr(ST.basicPool)&&hasId(ST.basicPool,zeroId)))){
          const row=getFrom(thGap.measured,zeroId)||{hits:0,damage:0};
          row.dodges=(num0(row.dodges))+1;setIn(thGap.measured,zeroId,row);
        }else if(zeroId>=1001&&zeroId<=1008&&tqFive?.active()){
          const row=getFrom(cosmic.thMeasured,zeroId)||{hits:0,damage:0};
          row.dodges=(num0(row.dodges))+1;setIn(cosmic.thMeasured,zeroId,row);
        }
      }
      reject('nonpositive_damage');return;
    }

    const raw=numOf(marker),id=raw/10000,fl=num0(flags);

    

    if(!isSafeInt(raw)||raw%10000){reject('unsupported_marker');return;}

    // Damage we dealt that the selector cannot offer: a learned skill outside
    // _rtt/_wet (2016 Tỏa Yêu Phù Chú cd 8s, the 5611..5614 mount line, 4006), a
    // marker-0 proc, or the pet's own skill. None of them can rank a castable
    // skill, so they must never reach calibRow/thMeasured/mixed - but they are
    // still our damage, and dropping them silently made every damage report
    // understate the encounter. Measured on one Tian Quan session: 90 of the 249
    // events we received (36%) died here, including a 113e9 hit from 2016 and a
    // 38e9 crit-mount hit - more than the whole basic total of that window.
    if(!candidate(id)&&!isBasic(id)){
      const amount=numOf(damage),row=ST.foreignById[id];
      bump('foreignHits');addTo('foreignDamage',amount);
      if(row){row.hits++;row.damage+=amount;}
      else if(ST.foreignByIdCount<64){ST.foreignById[id]={hits:1,damage:amount};bump('foreignByIdCount');}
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

    const d=radius(role().a,ST.target);ST.lastHitDistance=d==null?null:fixed2(d);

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
    const inCastBand=dist=>isFiniteNum(dist)&&
      (ringGoal!==null?inRingCastBand(dist,ringGoal):outside(dist));
    if(ringScope()&&!inCastBand(d)&&!closeBasic){reject('hit_outside_trial_band');return;}

    const t=nowMs(),matches=[];
    for(let i=ST.casts.length-1;i>=0;i--){
      const c=ST.casts[i];
      if(!c.used&&c.targetId===identity(ST.target)&&c.scene===scene()&&c.occ===ST.targetOcc&&
        c.id===id&&t-c.time>=0&&t-c.time<=CFG.castTtlMs&&(!ringScope()||inCastBand(c.distance)||closeBasic&&c.finishBasic))pushTo(matches,c);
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
        const amount=numOf(damage);
        const metric=stats(extra.occ,id);metric.hits++;metric.damage+=amount;
        const cr=calibRow(id,true);if(cr){cr.hits++;cr.damage+=amount;}
        if(tqFive?.active()&&id>=1001&&id<=1008){const row=getFrom(cosmic.thMeasured,id)||{hits:0,damage:0};row.hits++;row.damage+=amount;keepRecentHit(row,amount,boolOf(fl&2));setIn(cosmic.thMeasured,id,row);trimList(ST.thHitAt,31);pushTo(ST.thHitAt,t);}
        if(extra.basicCast){mixed.hits++;mixed.damage+=amount;
          if(isBasic(id)){const sample=getFrom(thGap.measured,id)||{hits:0,damage:0};sample.hits++;sample.damage+=amount;keepRecentHit(sample,amount,boolOf(fl&2));keepRateHit(sample,nowMs());setIn(thGap.measured,id,sample);}}
        bump('extraHits');hitDiagnostics.accepted++;if(thEntry)thEntry.verdict='accepted';noteHitRotate(id);
        note('EXTRA-HIT-CREDIT',{id,damage:amount,sinceCastMs:t-extra.time,flags:fl});return;
      }
      reject('no_matching_pending_cast');return;
    }
    hitDiagnostics.accepted++;if(thEntry){thEntry.verdict='accepted';hitDiagnostics.thAccepted++;}noteHitRotate(id);

    // Several same-id basics still pending cannot be attributed to one hit.
    // Count DPS but withhold damage ranking instead of crediting the newest cast.
    if(lenOf(matches)>1&&cast.basicCast){
      for(const pending of matches)pending.used=true;
      thGap.ambiguousHits++;
      metrics?.result(cast.serial,true,damage);
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=numOf(damage);
      mixed.hits++;mixed.damage+=numOf(damage);
      note('BASIC-OVERLAP-HIT-AMBIGUOUS',{id,damage:numOf(damage),casts:lenOf(matches)});
      return;
    }

    if(cast.basicCast){
      if(isBasic(id)){const sample=getFrom(thGap.measured,id)||{hits:0,damage:0};sample.hits++;sample.damage+=numOf(damage);keepRecentHit(sample,damage,boolOf(fl&2));keepRateHit(sample,nowMs());setIn(thGap.measured,id,sample);}
      if(cast.mixedBasic&&id===8001&&mixed.hitQuota!==null){mixed.confirmedSinceTH++;mixed.wantBasic=mixed.confirmedSinceTH<mixed.hitQuota;}
      cast.used=true;
      if(cast.mixedBasic&&cast.serial<=ST.castAttempts){ST.basicImpactSerial=cast.serial;ST.basicImpactAt=nowMs();}
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=numOf(damage);
      metrics?.result(cast.serial,true,damage);mixed.hits++;mixed.damage+=numOf(damage);
      pushTo(mixed.examples,{id,bossId:cast.targetId,scene:cast.scene,castDistance:cast.distance,hitDistance:d,damage:numOf(damage)});
      trimList(mixed.examples,30);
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
      const metric=stats(cast.occ,id);metric.hits++;metric.damage+=numOf(damage);
      note('TH-OVERLAP-HIT-AMBIGUOUS',{id,damage:numOf(damage)});
      return;
    }
    bump('confirmedPairs');

    if(cast.burstSerial!=null){let g=null;for(const x of burst.history)
      if(x.serial===cast.burstSerial){g=x;break;}
      if(g){pushTo(g.confirmed,id);g.matchedDamage+=numOf(damage);}}

    metrics?.result(cast.serial,true,damage);settle(cast,true);

    const k=key(cast.occ,id),set=getFrom(ST.proofs,k)||newSet();addToSet(set,cast.serial);
    // verified() only needs size>=minCastConfirmations; cap the serial
    // set so a long session cannot grow it without bound.
    while(sizeOf(set)>maxNum(16,CFG.minCastConfirmations*4))deleteFrom(set,nextVal(valuesOf(set)));
    setIn(ST.proofs,k,set);boundMap(ST.proofs,64);

    const observations=getFrom(ST.evidence,k)||[];pushTo(observations,{castDistance:cast.distance,hitDistance:d});trimList(observations,100);setIn(ST.evidence,k,observations);boundMap(ST.evidence,64);

    const metric=stats(cast.occ,id);metric.hits++;metric.damage+=numOf(damage);
    const cr=calibRow(id,true);if(cr){cr.hits++;cr.damage+=numOf(damage);cr.proofs++;
      const v=minNum(num0(cast.distance),num0(d));if(v>cr.distance)cr.distance=v;}
    // thSeen counts every expired TH cast, so thLanded must count every matched
    // TH cast too. tqFive only gates the separate cosmic learning table; tying
    // the landing-rate sample to it makes attemptBudget collapse to 3 whenever
    // the flag is off at hit time (stage change, profile reload), starving the
    // strong skills again. EXTRA-HIT-CREDIT above still never lands a cast.
    if(id>=1001&&id<=1008){bump('thLanded');trimList(ST.thHitAt,31);pushTo(ST.thHitAt,t);
      // Confirmed ult: the client restarted its real cooldown at cast time, so
      // hold this id for exactly that long now instead of paying for rejections.
      thSelfHold(id,t);thAnimConfirm(id);
      if(tqFive?.active()){const row=getFrom(cosmic.thMeasured,id)||{hits:0,damage:0};
        row.hits++;row.damage+=numOf(damage);keepRecentHit(row,damage,boolOf(fl&2));setIn(cosmic.thMeasured,id,row);}}

    note('CONFIRMED',{id,castDistance:cast.distance,hitDistance:fixed2(d),pairs:sizeOf(set)});

  }
__esmLocal240=onHit;


  

  function unlisten(){ST.tqSelectedNative=null;resetThGap();cosmicReset();metrics?.close(ST.running?'target_changed':'stopped');if(ST.target){try{ST.target.off?.(1012,ST.owner,onHit);}catch(_){__getKVPV20()?.diagnostics?.record(_);}}ST.target=null;ST.targetOcc=null;ST.targetKey=null;ST.casts=[];ST.targetLostAt=0;}
__esmLocal246=unlisten;


  

  function listen(t,targetKey=identity(t)+'/'+strRaw(prop(t,'occ'))+'/'+scene()){
    if(t===ST.target&&targetKey===ST.targetKey)return;
    const previousTargetKey=ST.targetKey;
    const sameScene=previousTargetKey?previousTargetKey.endsWith('/'+strRaw(scene())):false;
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
    ST.basicImpactSerial=null;ST.lastInvocation=-Infinity;ST.lastDispatchAt=nowMs();ST.skillCursor=0;ST.moveGoal=null;ST.lastMove=-Infinity;
    ST.positioning=true;ST.lastOwnerPhase=null;burst.nextAt=0;
    if(mixedTargetKey!==targetKey){
      mixedTargetKey=targetKey;mixed.primaryStreak=0;mixed.rotationCursor=0;
      mixed.wantBasic=mixed.primary&&(mixed.hitQuota===null||mixed.confirmedSinceTH<mixed.hitQuota);
      mixed.suspended=false;mixed.unconfirmed=0;clearMap(mixed.ready);hitDiagnostics.received=0;
      hitDiagnostics.accepted=0;hitDiagnostics.rejected={};hitDiagnostics.recent=[];
      hitDiagnostics.thRecent=[];hitDiagnostics.thReceived=0;hitDiagnostics.thAccepted=0;
      ST.foreignHits=0;ST.foreignDamage=0;ST.foreignById={};ST.foreignByIdCount=0;ST.thHitAt=[];
      mixed.attempts=0;mixed.hits=0;mixed.damage=0;mixed.examples=[];
    }
    ST.targetOcc=numOf(prop(t,'occ'));
    metrics?.open({key:targetKey,bossId:identity(t),bossName:strRaw(prop(t,'name')??''),actor:actorId,occ:ST.targetOcc,scene:scene()});
    try{t.on?.(1012,ST.owner,onHit);}catch(e){lastErr('listen: '+strRaw(e));}
  }
__esmLocal247=listen;


  

  

  function orderIndexOf(order){const m=newMap();for(let i=0;i<lenOf(order);i++)setIn(m,numOf(order[i]),i);return m;}
  function selectBasic(native,selector,all,mode,occ,d){

    const basicWait=tqFive?.active()?tqFive.wait():mixed.basicPaceMs,now=nowMs(),trial=cooldownForce.enabled&&(tqFive?.active()||mixed.enabled)&&basicWait!==null;

    const rotation=basicRotation(),order=rotate(rotation,mixed.rotationCursor);
    const orderIndex=orderIndexOf(order);
    const basicFallback=__captureESMFunction((__esmLocal258=((a,b)=>{
      if(basicSolo4100Active()){
        const ai=indexOfId(basicSolo4100Prior,numOf(a[0])),bi=indexOfId(basicSolo4100Prior,numOf(b[0]));
        if(ai!==bi&&ai>=0&&bi>=0)return ai-bi;
      }
      return lenOf(rotation)?(getFrom(orderIndex,numOf(a[0]))??lenOf(order))-(getFrom(orderIndex,numOf(b[0]))??lenOf(order)):numOf(a[0])-numOf(b[0]);
    })),"basicFallback");

    const basicRowEligible=__captureESMFunction((__esmLocal259=(row=>catalogBasicId(row?.[0])&&(!mixed.primary||(lenOf(rotation)?hasId(rotation,numOf(row[0])):numOf(row[0])===primaryBasicId()))&&allowed(numOf(row[0]),occ,d)&&finiteNum(row[1])&&(!basicSolo4100Active()||numOf(row[1])<now))),"");
    // strongestThGapBasic() rebuilds basicRotation() -> learnedBasics() (two
    // array spreads, a map, a filter, a Set and a sort) and then maps, filters
    // and sorts a fresh copy of the gap samples. It sat inside the comparator, so
    // one basic pick ran that whole chain once per comparison. thGap.measured
    // cannot change inside one synchronous sort, so resolve the winner once.
    const thGapBest=thGap.picking?strongestThGapBasic():null;
    const rows=[];
    for(const row0 of all){if(!basicRowEligible(row0))continue;
      let row=row0;
      if(trial){const id=numOf(row[0]),copy=copyList(row);
        if(!hasIn(mixed.ready,id))setIn(mixed.ready,id,numOf(row[1])<now?0:now+clampNum(numOf(row[1])-now,0,basicWait));
        copy[1]=mixed.ready.get(id);copy[2]=basicWait;row=copy;}
      if(numOf(row[1])<now)pushTo(rows,row);}
    rows.sort((a,b)=>{
        if(thGapBest!==null){const ap=numOf(a[0])===thGapBest,bp=numOf(b[0])===thGapBest;if(ap!==bp)return ap?-1:1;}
        return basicSolo4100Active()?basicFallback(a,b):lenOf(rotation)?(getFrom(orderIndex,numOf(a[0]))??lenOf(order))-(getFrom(orderIndex,numOf(b[0]))??lenOf(order)):numOf(stats(occ,numOf(b[0])).hits>0)-numOf(stats(occ,numOf(a[0])).hits>0);
      });
    if(cosmicActive()&&!thGap.picking)cosmicRank(rows,'basic',basicFallback);

    const nativeBasicReady=newSet();
    for(const row of all)if(catalogBasicId(row?.[0])&&finiteNum(row?.[1])&&numOf(row[1])<now)
      addToSet(nativeBasicReady,numOf(row[0]));
    const id=numOf(guardedNative(native,selector,[rows,[],mode]));
    // The rotation advances in the selector hook, on the cast that is actually
    // issued. Advancing here too would double-count every basic of the block.
    ST.tqSelectedBasic=catalogBasicId(id)&&hasIn(nativeBasicReady,id)?{id,at:nowMs(),targetId:identity(role().c?.target),scene:scene()}:null;

    if(trial&&catalogBasicId(id)){const picked=rowById(rows,id);if(picked)setIn(mixed.ready,id,maxNum(now+basicWait,num0(picked[1])));}

    return id;

  }
__esmLocal257=selectBasic;


  /* ---- [5] Hook native: bind / unbind ---- */
  function bind(r){__getKVPV1()?.release?.();if(ST.s?.obj===r.s&&ST.c?.obj===r.c&&r.s?._f7t===ST.s.fn&&r.c?.combat===ST.c.fn){ST.hookForeignSince=0;return true;}

    if(ST.s?.obj===r.s&&ST.c?.obj===r.c){

      // HitRun temporarily wraps our function while dodging/healing. Keep that

      // exact chain intact; rewrapping it would multiply attempts each scan.

      if(r.s?._f7t===ST.s.fn&&r.c?.combat?.__KVPV_GUARD_PARENT===ST.c.fn){ST.hookForeignSince=0;return true;}

      // A foreign wrapper that persists is not a refresh-the-tab state:
      // after a grace window (escalating if it keeps rewrapping), rebind
      // through the hook chain with the foreign wrapper as base, so the
      // cast owner self-recovers instead of hook_failed forever.
      const now=nowMs();
      if(!ST.hookForeignSince)ST.hookForeignSince=now;
      const grace=minNum(30000,2000*2**minNum(num0(ST.hookRebinds),4));
      if(now-ST.hookForeignSince<grace){lastErr('External skill/combat hook; waiting before rebind');return false;}
      ST.hookForeignSince=0;bump('hookRebinds');
      note('HOOK-REBIND',{rebinds:ST.hookRebinds});

    }

    unbind();

    attachDispatch(r.a);

    const s=hook(r.s,'_f7t',__captureESMFunction((__esmLocal267=(native=>__captureESMFunction((__esmLocal268=(function(active,common,mode){
      if(W.KVPV_SKILL_SWEEP_CALL===true)return applyFn(native,this,arguments);
      if(ST.running&&this===r.s&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&!basicSolo4100Active()&&!thGap.picking&&!(towerFinish()&&canFight())){
        if(!ST.playerSweep)ST.playerSweep={cursor:0,basicCursor:0,weave:false,basicStreak:0,cdBlocked:false,lastAt:-Infinity,pending:null};
        return mapSweep(this,ST.playerSweep,native);
      }
      if(tqFive?.active()&&ST.running&&this===r.s&&!transforming()){
        if(gapHolding())return -1;
        // Same ult animation wait as the basic-slot path: no second ult (and no
        // basic) until the previous pose finished, bounded by thAnimMaxMs.
        if(thAnimHolding(nowMs(),r.c))return -1;
        if(nowMs()-ST.lastInvocation<currentPace())return -1;
        const all=concatRows(active,common),occ=numOf(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);
        const pickBasic=__captureESMFunction((__esmLocal269=(()=>selectBasic(native,this,all,mode,occ,d))),"pickBasic");
        if(basicSolo4100Active()||thGap.picking){
          const cooldownReady=thGap.picking?thGapNativeReady(r.c):nativeReady(r.c);
          let readyBasic=false;for(const row of all)
            if(catalogBasicId(row?.[0])&&finiteNum(row?.[1])&&numOf(row[1])<nowMs()){readyBasic=true;break;}
          if(mode!==1||!eligible(r.c?.target)||!castReady()||(!cooldownReady&&(!readyBasic||animationPlaying(r.c)))||nowMs()-ST.lastInvocation<currentPace())return -1;
          return pickBasic();
        }
        if(mode!==1||!eligible(r.c?.target)||!castReady())return -1; // distance0 TQ live: band gate froze cast
        const now=nowMs();
        const ready=[];for(const row of (isArr(active)?active:[]))if(tqActiveRowReady(row,now))pushTo(ready,row);
        const thGate2=thReadyGate(all,now),thIds=[];
        for(const id of ((tqFive.allowsTuyetHoc()||pilot4100THOnly())?tqLearnedTuyetHocIds():[]))
          if(thGate2.castable(id)&&!thRejected(id,now))pushTo(thIds,id);
        // Honour the cold-skill rule that already exists for the ranking path
        // (TH_COLD at :976, dead = 0 hits after 3 attempts -> tail). The tower
        // ignored it: it walked thIds with a plain cursor, so a skill that has
        // never landed still took 1/N of the ult slots. Measured live on
        // 1bef0165b197, 357 s window: 1008 was asked 17 times, hit 0 times, for
        // 0 damage while the other ults were doing 11.8..32.4B per attempt.
        // Tail, never removal: if every ult is cold the full list is kept, so
        // the roster cannot starve and a late landing is still possible.
        const thLive=[];for(const id of thIds){const m=calibRow(id);
          if(!(m&&numOf(m.hits)===0&&numOf(m.attempts)>=TH_COLD.attempts))pushTo(thLive,id);}
        if(lenOf(thLive)&&lenOf(thLive)<lenOf(thIds))bump('thColdSkips');
        const thPool=lenOf(thLive)?thLive:thIds;
        // Shared with the basic-slot path: the ask gate reads this so a ready
        // ult is never delayed by the 500ms basic gap.
        ST.thReadyCount=lenOf(thIds);
        const rest=[];if(!pilot4100THOnly())for(const row of ready)if(tqSkillThuong(row?.[0]))pushTo(rest,row);
        const thuongSeen=newSet();
        const gapIds=gapIdsOf(this,false);
        const thuong=[];
        if(!pilot4100THOnly())for(const rows of [active,common])
          if(isArr(rows))for(const row of rows){const id=numOf(row?.[0]);
            if(tqThuongRowReady(row,now)&&!hasIn(gapIds,id)&&!hasIn(thuongSeen,id)){addToSet(thuongSeen,id);pushTo(thuong,row);}}
        if(!lenOf(thIds)&&!lenOf(rest)&&!lenOf(thuong))return -1;
        const basicStreak=num0(ST.tqBasicStreak);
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
        const thWeave=maxNum(1,numOr(comboPolicy.cadence,2));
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
        const sweep=lenOf(thIds)>0&&(pilot4100THOnly()||
          (skillPriority==='tuyet_hoc_first'?basicStreak+1>=thWeave:CFG.towerBasicFirst===false&&ST.tqWeaveTuyet===true)||
          (!lenOf(thuong)&&!lenOf(rest)));
        if(!sweep&&lenOf(thIds))bump('thBasicFirstSkips');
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
          if(lenOf(thuong))bump('tqThOverBasic');
          else if(lenOf(rest))bump('tqThOverRest');
          else bump('tqThOverIdle');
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
        if(!sweep){const gapMs=isBasic(numOf(ST.tqSelectedNative?.id))?basicAskGap():askGap();
          if(now-numOf(ST.lastBasicCastAt||0)<gapMs){
            // Only the basic branch counts: the 30 ms ask gap on normal actives is
            // not a damage ceiling, and mixing them would make the counter look
            // like the 500 ms floor is binding when it is not.
            if(gapMs===basicAskGap())bump('basicGapSkips');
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
        const thStart=sweep?(ST.tqTuyetCursor%lenOf(thPool)):0;
        const pool=sweep?null:(lenOf(thuong)?thuong:rest);
        const offset=sweep?0:(lenOf(pool)?ST.skillCursor%lenOf(pool):0);
        let ordered;
        if(sweep){ordered=[];for(let i=0;i<lenOf(thPool)&&lenOf(ordered)<thTry;i++)pushTo(ordered,[thPool[(thStart+i)%lenOf(thPool)],0,0]);}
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
          for(const row of pool){const n=numOf(row?.[0]);if(isBasic(n)&&!hasId(ids,n))pushTo(ids,n);}
          const prev=isArr(ST.basicPool)?ST.basicPool:[];
          let poolChanged=lenOf(ids)!==lenOf(prev);
          if(!poolChanged)for(let i=0;i<lenOf(ids);i++)if(ids[i]!==prev[i]){poolChanged=true;break;}
          if(poolChanged)ST.basicPool=ids;
        }
        const pickTH=__captureESMFunction((__esmLocal272=(()=>numOf(guardedNative(native,this,[ordered,[],mode])))),"pickTH");
        const id=pickTH();
        if(!hasRowId(ordered,id)){
          // Every ult in the window was refused. Record it against the head so
          // thRejected() drops that id from thIds next tick: the cursor does not
          // advance on failure, so without this the same head would be offered
          // forever and, at cadence 1, no basic would ever take the slot. Once
          // all of them are held thIds is empty, sweep goes false and basics
          // flow again - bounded by the roster size, not by a 30 s cooldown.
          if(sweep)thReject(numOf(thPool[thStart]));
          return -1;
        }
        if(sweep){ST.tqTuyetCursor=(ST.tqTuyetCursor%lenOf(thPool))+1;ST.tqBasicStreak=0;ST.tqWeaveTuyet=!lenOf(thuong);}
        else if(!lenOf(thIds)&&isBasic(id)){
          // Every Tuyet Hoc is in its real cooldown/reject backoff: this basic
          // fills the slot and the weave stays armed, so the first ult due
          // takes the very next slot instead of waiting a fresh cadence.
          bump('thCooldownBasicFills');
          ST.tqBasicStreak=maxNum(basicStreak,thWeave-1);
          ST.tqWeaveTuyet=CFG.towerBasicFirst===false;
          ST.skillCursor=(offset+1)%lenOf(pool);
        }
        else{const next=basicStreak+1;ST.tqBasicStreak=next>=thWeave?0:next;ST.tqWeaveTuyet=CFG.towerBasicFirst===false&&lenOf(thIds)>0&&next>=thWeave;ST.skillCursor=(offset+1)%lenOf(pool);}
        ST.tqSelectedNative={id,at:nowMs(),targetId:identity(r.c?.target),scene:scene()};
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
        const rows=[];for(const table of [active,common])if(isArr(table))for(const row of table)if(numOf(row?.[0])===primaryBasic)pushTo(rows,row);

        return selectBasic(native,this,rows,mode,numOf(prop(r.c.target,'occ')),radius(r.a,r.c.target));

      }

      if(ST.running&&this===r.s&&!transforming()&&!burst.dispatch&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&nowMs()-ST.lastTHAt<CFG.afterTHWaitMs)return -1;

      if(ST.running&&this===r.s&&towerFinish()&&canFight()&&!transforming()){

        const filter=rows=>filterRows(rows,row=>catalogBasicId(row?.[0])?selectedBasic(row[0]):mixed.hitQuota===null||catalogActiveId(numOf(row[0]))||mixed.confirmedSinceTH>=mixed.hitQuota);

        return guardedNative(native,this,[filter(active),filter(common),mode]);

      }

      if(ST.running&&this===r.s&&mode===2&&transforming()&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false){

        if(!eligible(r.c?.target)||!castReady()||!nativeReady(r.c)||((pacer||scopedCombat()||tqFive?.active())&&nowMs()-ST.lastInvocation<currentPace()))return -1;

        const occ=numOf(prop(r.c.target,'occ')),dist=radius(r.a,r.c.target);

        const filter=rows=>filterRows(isArr(rows)?rows:[],row=>allowed(numOf(row?.[0]),occ,dist));

        return guardedNative(native,this,[filter(active),filter(common),mode]);

      }

      if(!ST.running||this!==r.s||mode!==1||(__getKVPV4()??__getKVPV17())?.inside?.()===false)return applyFn(native,this,arguments);

      if(!eligible(r.c?.target)||!isArr(active))return -1;

      // Hit-rotate: one Tuyet Hoc, then the whole five-basic block, then the
      // next Tuyet Hoc. The block start is pinned so the five basics go out in
      // rotation order instead of being re-sorted by damage.
      if(hitRotate.enabled&&!transforming()){
        const wantTh=hitRotate.phase==='th';
        mixed.wantBasic=!wantTh;
        if(!wantTh){const rot=basicRotation();if(lenOf(rot))mixed.rotationCursor=hitRotate.basicAt%lenOf(rot);}
      }

      if(mixed.enabled&&!mixed.suspended&&mixed.wantBasic){

        if(castReady()&&nativeReady(r.c)){

          const occ=numOf(prop(r.c.target,'occ')),d=radius(r.a,r.c.target);

          const picked=selectBasic(native,this,concatRows(active,common),mode,occ,d);

          if(isBasic(picked)){advanceRotation(picked);return picked;}

        }

        // Nothing in the block is castable right now. Drop the preference and
        // fall through to the Tuyet Hoc path in this same tick instead of
        // returning -1, so a cooling block never idles the actor.
        if(hitRotate.enabled){hitRotate.fallbacks++;mixed.wantBasic=false;}

      }

      const dist=radius(r.a,r.c.target),occ=numOf(prop(r.c.target,'occ'));

      if(!castReady()||(!burst.dispatch&&!nativeReady(r.c))||!(tqCastBand(dist,targetDistance()??CFG.goal)||outside(dist))||((pacer||scopedCombat()||tqFive?.active())&&!burst.dispatch&&nowMs()-ST.lastInvocation<currentPace())){
        if(hitRotate.enabled&&!mixed.wantBasic){hitRotate.fallbacks++;mixed.wantBasic=true;}
        bump('skillWaits');return -1;
      }

    // tianQuanThMode() builds two full status() objects (06 boss mode + far
    // scope). It sat inside the per-row and per-id filters below, so one ask
    // built 2*(rows+roster) of them. ST.mode and both statuses are fixed for the
    // whole synchronous dispatch, so snapshot it once and reuse.
    const thModeNow=tianQuanThMode();
    const filter=rows=>isArr(rows)?filterRows(rows,x=>!isBasic(x?.[0])&&(!thModeNow||isTuyetHocSkill(numOf(x?.[0]))&&!(ST.mode==='STRICT'&&thCalibration.autoLocked&&(thCalibration.skillId===null||numOf(x?.[0])!==thCalibration.skillId)))&&allowed(numOf(x?.[0]),occ,dist,thModeNow)&&(!burst.dispatch||(numOf(x[0])===burst.desired&&finiteNum(x[1])&&numOf(x[1])<nowMs()))):[];

      // Rotate the original native rows so SCAN exercises the whole ready kit.

      // Rows and their cooldown timestamps are never copied or rewritten.

      const roster=[];for(const x of skillNames())if(!thModeNow||isTuyetHocSkill(numOf(x.id)))pushTo(roster,x.id);
      const offset=lenOf(roster)?ST.skillCursor%lenOf(roster):0;

      const order=rotate(roster,offset);
      const orderIndex=orderIndexOf(order);


      // Damage per ATTEMPT, not per landed hit. A skill that is dodged or
      // never confirms still consumed a cast; ranking by damage/hit overrates
      // it and lowers real DPS. Same basis as the basic ranking (#62), with
      // two attempts of evidence before it can outrank a proven row.
      // stats() builds an "occ/id" key on every call, so the comparator used to
      // rebuild it twice per comparison. occ and the counters are fixed for the
      // whole dispatch, so memoise per dispatch instead.
      const scoreCache=newMap();
      const score=__captureESMFunction((__esmLocal285=(id=>{const n=numOf(id);
        let v=getFrom(scoreCache,n);
        if(v===undefined){const m=stats(occ,n),attempts=num0(m.attempts);
          v=attempts>=2?numOf(m.damage)/attempts:0;setIn(scoreCache,n,v);}
        return v;})),"score");

      const ranked=__captureESMFunction((__esmLocal286=(rows=>filter(rows).sort(__captureESMFunction((__esmLocal287=((a,b)=>{

      const tower=isTowerKind(scopeStatus().kind)||scopeStatus().kind==='TRU_TIEN',fairTurn=ST.castAttempts%damageFirst.fairEvery===0;
        if((damageFirst.enabled||skillPriority==='tuyet_hoc_first'||tower&&!mixed.enabled)&&!fairTurn&&!hitRotate.enabled){const delta=score(b[0])-score(a[0]);if(delta)return delta;}

        return (getFrom(orderIndex,numOf(a[0]))??lenOf(order))-(getFrom(orderIndex,numOf(b[0]))??lenOf(order));

      })),"")))),"ranked");

      const picked=numOf(guardedNative(native,this,[ranked(active),ranked(common),mode]));

      if(allowed(picked,occ,dist)){advanceRotation(picked);addToSet(ST.seen,picked);return picked;}

      if(mixed.enabled&&!mixed.suspended&&nativeReady(r.c)){

        const basic=selectBasic(native,this,concatRows(active,common),mode,occ,dist);if(isBasic(basic)){advanceRotation(basic);return basic;}

      }

      // A forced kind with nothing ready must not idle the actor: drop the
      // preference so the other kind can cast on the next tick.
      if(hitRotate.enabled){hitRotate.fallbacks++;mixed.wantBasic=!mixed.wantBasic;}

      bump('skillWaits');return -1;

    })),""))),""));

    if(!s){lastErr('Selector hook unavailable');return false;}

    const c=hook(r.c,'combat',__captureESMFunction((__esmLocal288=(native=>__captureESMFunction((__esmLocal289=(function(skillId){
      if(W.KVPV_SKILL_SWEEP_CAST===true&&this===r.c){
        // No clock stamp here: invokeNative stamps only on a real 1039
        // signal, so a guard-swallowed sweep cast stays visible as a stall.
        // Sweep casts skip the normal gate block, but without a pending record
        // onHit() cannot match the damage: Skill Package stayed in SCAN forever with
        // zero confirmed hits despite thousands of casts. Record the same
        // minimal cast proof here; cooldown/range/target stay native.
        const id=numOf(skillId),occ=numOf(prop(this.target,'occ'));
        if(id>0&&isSafeInt(occ)&&occ>0){
          expire();stats(occ,id).attempts++;const cr=calibRow(id,true);if(cr)cr.attempts++;
          const targetId=identity(this.target),sceneAt=scene(),time=nowMs();
          for(const pending of ST.casts)if(!pending.used&&pending.id===id&&pending.targetId===targetId&&
            pending.scene===sceneAt&&time-pending.time<=CFG.castTtlMs)pending.ambiguousTH=true;
          bump('castAttempts');
          pushTo(ST.casts,{serial:ST.castAttempts,id,occ,targetId,scene:sceneAt,time,
            distance:radius(r.a,this.target),used:false,ambiguousTH:false,
            basicCast:mixed.enabled&&catalogBasicId(id),mixedBasic:mixed.enabled&&catalogBasicId(id),
            burstSerial:burst.active?.serial??null,
            tuningEligible:!catalogBasicId(id)&&!burst.dispatch&&!transforming()&&verified(occ,id)});
          trimList(ST.casts,250);
          metrics?.cast(ST.castAttempts,id,currentPace());
        }
        return invokeNative(native,this,arguments);
      }
      if(singularity()&&this===r.c)return invokeNative(native,this,arguments);

      if(ST.running&&this===r.c&&!transforming()&&!burst.dispatch&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false&&nowMs()-ST.lastTHAt<CFG.afterTHWaitMs){bump('blocked');return;}

      

      if(ST.running&&this===r.c&&towerFinish()&&canFight()&&!transforming()){

        const id=numOf(skillId);

        if(mixed.hitQuota!==null){

          if(catalogActiveId(id)&&!isTransformSkill(id)&&mixed.confirmedSinceTH<mixed.hitQuota){bump('blocked');return;}

          if(id===8001){expire();let pending8001=false;for(const c of ST.casts)
            if(!c.used&&basicPendingBlocks(c)&&c.id===id&&c.targetId===identity(this.target)&&nowMs()-c.time<=CFG.castTtlMs){pending8001=true;break;}
            if(pending8001){bump('blocked');return;}

            bump('castAttempts');mixed.attempts++;pushTo(ST.casts,{serial:ST.castAttempts,id,occ:numOf(prop(this.target,'occ')),targetId:identity(this.target),scene:scene(),time:nowMs(),distance:radius(r.a,this.target),used:false,basicCast:true,mixedBasic:true,finishBasic:true});trimList(ST.casts,250);}

        }

        return invokeNative(native,this,arguments);

      }

      if(ST.running&&this===r.c&&(__getKVPV4()??__getKVPV17())?.inside?.()!==false){

        const id=numOf(skillId),occ=numOf(prop(this.target,'occ')),d=radius(r.a,this.target);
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
          ((pacer||scopedCombat()||tqFive?.active())&&!burst.dispatch&&nowMs()-ST.lastInvocation<currentPace())?'client_pace':
          '';
        if(blockedBy){bump('blocked');ST.blockedBy[blockedBy]=(ST.blockedBy[blockedBy]||0)+1;if(blockedBy!=='not_cast_ready')ST.castBlock=blockedBy;return undefined;}

        if(animationPlaying(this)&&basicTailReady())bump('basicTailReleases');

        // Pace clock only: lastDispatchAt/ownerFailStreak advance on a
        // real 1039 signal (or unverifiable dispatch), never on an
        // attempt the native may silently swallow.
        ST.lastInvocation=nowMs();

        let rosterIndex=-1;{let i=0;for(const x of skillNames()){if(x.id===id){rosterIndex=i;break;}i++;}}
        if(!isBasic(id)&&!(tqTowerSkillScope()&&tqLiveSelection(id)))ST.skillCursor=nonNeg(rosterIndex+1);

        if(mixed.enabled){const order=basicRotation();{const oi=indexOfId(order,id);if(oi>=0)mixed.rotationCursor=(oi+1)%lenOf(order);}mixed.primaryStreak=catalogBasicId(id)?mixed.primaryStreak+1:0;mixed.wantBasic=(mixed.primary?(mixed.hitQuota!==null?mixed.confirmedSinceTH<mixed.hitQuota:mixed.primaryStreak<basicQuota()):!catalogBasicId(id))&&!mixed.suspended;if(catalogBasicId(id))mixed.attempts++;}

        expire();stats(occ,id).attempts++;const cr=calibRow(id,true);if(cr)cr.attempts++;

        // Overlapping same-ID pending casts have ambiguous cast-to-hit identity.
        // They can count toward observed damage but never independent TH range proof.
        const overlap=[];
        if(tqIdleFill.enabled&&ST.tqSelectedNative?.id===id&&ST.tqSelectedNative.targetId===identity(this.target)&&!catalogBasicId(id)&&tqFive?.active()&&tqDistanceOnly())
          for(const c of ST.casts)if(!c.used&&c.id===id&&c.targetId===identity(this.target)&&c.scene===scene()&&nowMs()-c.time<=CFG.castTtlMs)pushTo(overlap,c);
        if(lenOf(overlap)){for(const previous of overlap)previous.ambiguousTH=true;tqIdleFill.repeatCalls++;}
        bump('castAttempts');pushTo(ST.casts,{serial:ST.castAttempts,id,occ,targetId:identity(this.target),scene:scene(),time:nowMs(),distance:d,used:false,ambiguousTH:lenOf(overlap)>0,basicCast:mixed.enabled&&catalogBasicId(id),mixedBasic:mixed.enabled&&catalogBasicId(id),burstSerial:burst.active?.serial??null,tuningEligible:!catalogBasicId(id)&&!burst.dispatch&&!transforming()&&verified(occ,id)});

        ST.tqSelectedNative=null;ST.tqSelectedBasic=null;
        if(tqFive?.active()&&catalogBasicId(id)){ST.casts.at(-1).basicCast=true;ST.casts.at(-1).mixedBasic=true;const tqIds=tqFive.ids(),index=indexOfId(tqIds,id);if(index>=0)mixed.rotationCursor=(index+1)%lenOf(tqIds);}

        metrics?.cast(ST.castAttempts,id,currentPace());

        trimList(ST.casts,250);

      }

      gapSkillRetreat(r.a,this.target,skillId);
      return invokeNative(native,this,arguments);

    })),""))),""));

    if(!c){restore(s);lastErr('Combat hook unavailable');return false;}

    ST.s=s;ST.c=c;

    if(!guardMovement(r)){unbind();lastErr('Movement ownership unavailable');return false;}

    return true;

  }
__esmLocal266=bind;


  

  // Linh Thú, Phúc Oa, Phi Phong and Ngự Thú stay on their default combat.
  const scanMates=freezeObj([]);
  const scanMate={timer:null,last:{},casts:{},reason:'default',skill:null};
  const scanMateKindCache=newMap();
  function scanMateFightTarget(actor,combat){
    const target=combat?.target;
    if(!scanMateLive(actor)||!scanMateLive(target))return null;
    const type=numOf(prop(target,'type'));
    if(type===1)return target;
    if(type===3&&scopeStatus()?.kind==='TRU_TIEN')return target;
    return null;
  }
  function scanMatePart(entity,name){const key=W._d?._Yct?.[name];return key?entity?.getComponent?.(key):null;}
  function scanMateLive(entity){const hp=prop(entity,'hp');return boolOf(entity)&&entity.isValid!==false&&numOf(prop(entity,'status'))!==1024&&(!isArr(hp)||numOf(hp[0])>0);}
  function scanMateVariety(id){return tqSkillVariety(id);}
  function scanMatePick(selector){
    const now=nowMs();let owned=null;
    for(const table of [selector?._rtt,selector?._wet])for(const row of table??[]){
      if(!(numOf(row?.[0])>0))continue;
      const variety=scanMateVariety(row[0]);
      if(variety===2||variety===3)continue;
      if(numOf(row?.[1])<now)return {id:numOf(row[0]),ready:true};
      if(!owned)owned=row;
    }
    return {id:numOf(owned?.[0]??-1),ready:false};
  }
  function askScanMate(actor,target,mate){
    const now=nowMs();
    if(now-(scanMate.last[mate.key]??-Infinity)<mate.gap)return;
    const context=prop(actor,mate.prop);
    if(!scanMateLive(context)||numOf(prop(context,'type'))!==mate.type)return;
    const combat=scanMatePart(context,'_Het'),selector=scanMatePart(context,'_Eet');
    if(!isFn(combat?.combat)||!isFn(combat?.setTarget)||!isFn(selector?._f7t))return;
    const preview=scanMatePick(selector);
    if(!isSafeInt(preview.id)||preview.id<=0)return;
    // cfg[15] target kind is static per skill id; cache bounded.
    let targetKind=getFrom(scanMateKindCache,preview.id);
    if(targetKind===undefined){
      const cfg=W._Ba?._Jtt?._ant?.ins?.getCfgById?.(10000*preview.id+1);
      targetKind=numOf(cfg?.[15]);
      if(!cfg||!isFiniteNum(targetKind))return;
      setIn(scanMateKindCache,preview.id,targetKind);boundMap(scanMateKindCache,64);
    }
    const destination=targetKind===1?actor:target;
    combat.setTarget(destination,targetKind);
    if(combat.target!==destination||combat.isValidTarget?.(targetKind)!==true)return;
    if(isFn(combat.isValidRange)&&combat.isValidRange()!==true)return;
    const selected=preview.ready?numOf(selector.selectSkill?.()):numOf(selector._f7t.call(selector,[[preview.id,0,0]],[],1));
    if(selected!==preview.id)return;
    scanMate.last[mate.key]=nowMs();
    combat.combat(selected,0,targetKind);
    scanMate.casts[mate.key]++;scanMate.skill=selected;scanMate.reason=mate.key+'_asked';
  }
  function askScanMates(){W.KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES=false;scanMate.reason='default';}
  function ensureScanMates(){
    if(scanMate.timer!=null){clearTimer(scanMate.timer);scanMate.timer=null;}
    if(W.KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES!==false)W.KVPV_SKILL_PACKAGE_PLAYER_SCAN_MATES=false;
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
  /* ---- [6] Canh kẹt cast (stall watchdog) ---- */
  function stallWatchdog(r,scope){
    const now=nowMs();
    const ms=maxNum(300,numOr(CFG.stallMs,1500));
    // Run on both foreground and background tabs so a second account tab
    // never stays frozen without automatic cast-stall-bot recovery.
    if(entryManual())return false;
    if(eventHold())return false;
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
    if(actorDead())return false;
    const target=r?.c?.target;
    if(!target||numOf(prop(target,'type'))===4)return false;
    if(isFn(r.c.isValidTarget)&&r.c.isValidTarget()!==true)return false;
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
        bump('strictFallbacks');
        ST.stallLast={at:now,reason:'strict_fallback_scan',castBlock:strRaw(ST.castBlock||'')};
        setReason('strict_fallback_scan');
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
      // longer heal window off the far ring (boss cannot reach 310+).
      const ownerNow=combatOwner(),phase=String(ownerNow?.phase??'');
      if(ownerNow?.running===true&&['RETREAT','DODGE','KITE_OUT','KITE_IN'].includes(phase)){
        const sincePhase=num0(ST.lastDispatchAt);
        if(!sincePhase){ST.lastDispatchAt=now;return false;}
        const farPhase=isFarRingKind(farKindOf(scope))||ringScope(scope?.kind);
        const stuckMs=phase==='RETREAT'&&!farPhase?30000:8000;
        if(now-sincePhase>=stuckMs&&now>=Number(ST.ownerNextAt||0)){
          ST.ownerNextAt=now+5000;
          let recovered=null;
          try{recovered=__getKVPV5()?.recoverPhase?.('cast_stall_'+phase.toLowerCase());}catch(_){}
          bump('stallRecoveries');
          ST.stallLast={at:now,reason:'hitrun_phase_stuck_'+phase,idleMs:now-sincePhase,
            silentStreak:dispatch.silentStreak,recovered:recovered?.ok===true};
          setReason('hitrun_phase_recovered_'+phase);
          note('HITRUN-PHASE-RECOVERY',ST.stallLast);
          if(canFight())fastCast(r,{recovering:true});
        }
        return false;
      }
      // Only when the owner is the reason: a low-HP or off-phase stop is a real
      // policy stop and must not be restarted from here.
      const lr=strRaw(ST.lastReason||'');
      const off=startsStr(lr,'hitrun_')||lr==='trutien_hitrun_wait';
      const owner=__getKVPV5();
      if(off&&owner&&(owner.statusLite?.()??owner.status?.(false))?.running!==true&&isFn(owner.start)&&now>=numOf(ST.ownerNextAt||0)){
        try{
          owner.start();
          bump('ownerRestarts');
          ST.ownerLast={at:now,reason:strRaw(ST.lastReason||'')};
          // A fixed max(1000,ms*2)=3 s backoff meant three seconds of zero casts
          // every time the owner stopped, which is most of a wave on a weak target.
          // Start at 300 ms and escalate only while restarts keep failing to produce
          // a dispatch; the streak resets on the next successful cast.
          bump('ownerFailStreak');
          const backoff=minNum(3000,300*Math.pow(2,minNum(6,ST.ownerFailStreak-1)));
          ST.ownerNextAt=now+backoff;
          note('OWNER-RESTART',ST.ownerLast);
        }catch(e){lastErr(errStr(e));}
      }
      return false;
    }
    if(now<numOf(ST.stallNextAt||0))return false;
    const since=num0(ST.lastDispatchAt);
    if(!since){ST.lastDispatchAt=now;return false;}
    if(now-since<ms)return false;
    // Only fire when something is actually castable: an all-cooldown window is
    // not a stall and must not be 'recovered' every stallMs.
    const rows=concatRows(r.s?._rtt,r.s?._wet);
    let ready=false;
    for(const row of rows){
      const id=numOf(row?.[0]),due=numOf(row?.[1]);
      if(isFiniteNum(due)&&due<=now&&(catalogActiveId(id)||catalogBasicId(id))){ready=true;break;}
    }
    if(!ready)return false;
    // On the 310..310 far-ring maps native isValidRange() is false even when
    // the actor is on the ring and castable, so accept atPosition() as in-range.
    // If stuck out of both for >= 3*ms (4.5s), still fire recovery to unwedge
    // a stuck mover or ring-recovery state.
    const inRange=atPosition(r,scope?.kind)||(isFn(r.c.isValidRange)&&r.c.isValidRange()===true);
    if(!inRange&&now-since<ms*3)return false;
    const reason=strRaw(ST.lastReason||''),blocked=strRaw(ST.castBlock||'');
    // Soft local gates only. The 300..310 band, native cooldown, target validity
    // and every policy gate above stay untouched.
    const hadPause=boolOf(ST.positionPause),hadRing=ST.ringRecoveryAt!==null;
    ST.positioning=false;ST.positioningSince=0;ST.positionPause=null;
    ST.positionRetries=0;ST.positionOffset=0;ST.positionSample=null;
    ST.moveGoal=null;ST.lastMove=-Infinity;
    resetRingRecovery();
    burst.nextAt=0;
    gapRetreat.until=0;
    const sweep=ST.playerSweep;
    if(sweep){sweep.cdBlocked=false;sweep.pending=null;sweep.weave=false;sweep.basicStreak=0;}
    castVerify()?.resetChain?.();
    bump('stallRecoveries');
    ST.stallLast={at:now,reason,castBlock:blocked,idleMs:now-since,pause:hadPause,ring:hadRing};
    ST.stallNextAt=now+maxNum(200,numOr(CFG.stallRetryMs,1000));
    setReason('stall_recovery');
    botManager()?.delegate?.('cast-stall',{kind:'cast-stall.recover',reason,castBlock:blocked,idleMs:now-since,scope:scope?.kind??null});
    note('STALL-RECOVERY',ST.stallLast);
    fastCast(r,{recovering:true});
    return true;
  }

  // Specialist bot registered with KVPV_BOT_MANAGER: automatically triggered
  // when stallWatchdog detects a cast freeze, and callable on demand via
  // KVPV_CAST_STALL_BOT.trigger() or KVPV_BOT_MANAGER.delegate('cast-stall', ...).
  const castStallBot={triggers:0,recoveries:0,lastAt:0,last:null,history:[]};
  function handleCastStallBot(task){
    const now=nowMs();
    if(task?.kind==='status')return {ok:true,status:castStallBotStatus()};
    castStallBot.triggers++;castStallBot.lastAt=now;
    if(entryManual()||W.__KVPV_UNIVERSAL_HALTED===true||actorDead()){
      return {ok:false,reason:'safety_gate'};
    }
    const actions=[];
    if(ST.thAnimAt){ST.thAnimAt=0;pushTo(actions,'clear_th_anim');}
    if(basicRetry?.hold&&sizeOf(basicRetry.hold)){clearMap(basicRetry.hold);pushTo(actions,'clear_basic_hold');}
    if(ST.playerSweep?.pending){ST.playerSweep.pending=null;pushTo(actions,'clear_pending');}
    const rNow=role();
    if(rNow?.m?.running?.()===true&&now-ST.lastMove>=2000){
      ST.ownMove=true;try{rNow.m.stop?.();pushTo(actions,'stop_wedged_mover');}finally{ST.ownMove=false;}
    }
    castVerify()?.resetChain?.();pushTo(actions,'reset_chain');
    castStallBot.recoveries++;
    const entry={at:now,reason:strRaw(task?.reason??ST.lastReason??''),castBlock:strRaw(task?.castBlock??ST.castBlock??''),idleMs:num0(task?.idleMs),scope:task?.scope??scopeStatus()?.kind??null,actions};
    castStallBot.last=entry;
    pushTo(castStallBot.history,entry);
    trimList(castStallBot.history,10);
    return {ok:true,recovered:true,entry};
  }
  function castStallBotStatus(){
    return {id:'cast-stall-bot',role:'cast-stall',triggers:castStallBot.triggers,recoveries:castStallBot.recoveries,lastAt:castStallBot.lastAt,last:castStallBot.last,history:copyList(castStallBot.history)};
  }
  // The manager owns `cast-stall.recover`; a bare `recover` kind is rejected as
  // out-of-role, and `??` never fires on that rejection object, so the dashboard
  // trigger was a no-op. Fall back to the local handler unless the manager
  // actually accepted the task.
  W.KVPV_CAST_STALL_BOT={status:castStallBotStatus,trigger:(reason='manual')=>{const delegated=botManager()?.delegate?.('cast-stall',{kind:'cast-stall.recover',reason});return delegated?.ok===true?delegated:handleCastStallBot({kind:'recover',reason});}};
  try{botManager()?.register?.({id:'cast-stall-bot',role:'cast-stall',owns:['cast-stall.detect','cast-stall.recover','cast-stall.status'],capacity:1,minIntervalMs:1500,handle:handleCastStallBot});}catch(_){}

  /* ---- [7] Vòng chính: tick ---- */
  function tick(){if(!ST.running)return;
    // Bounded error backoff: a persistently throwing tick must not
    // rethrow at scan cadence (~10ms) forever; escalate 1s->30s cap.
    if(ST.errorRetryAt&&nowMs()<ST.errorRetryAt)return;
    // Transient empty/mismatched live actor (relogin, scene switch) pauses
    // in place keeping the timer, like keeper310/combat-engine: stop() here
    // deleted the timer and unbound hooks, so the cast owner never resumed
    // when the same actor read back. No cast/move happens while paused.
    if(liveActorId()!==actorId||W.__KVPV_UNIVERSAL_HALTED){setReason('waiting_actor');tickAt();return;}
    if(ST.errorRetryAt&&nowMs()-ST.errorRetryAt>60000){ST.errorStreak=0;ST.errorRetryAt=0;}
    ensureScanMates();localLogCleanupSync();
    ensureTianQuanRotation();

    tickAt();
    // Scope probes every map source. Reuse one snapshot for this synchronous
    // tick instead of re-resolving the same physical map at every gate.
    const scope=scopeStatus();
    if(isFarRingKind(farKindOf(scope)))ensureTrialRange();
    // Same snapshot drives the far-ring ask gap, so the timer check below no
    // longer runs its own six-probe status() on every tick.
    if(ST.timer!=null&&ST.scheduledScanMs!==effectiveScanMs(scope?.kind))restartScanTimer(scope?.kind);

    // User-requested: no extension-side polling gap. Native cooldown gates remain intact.
    ST.lastBackgroundTick=nowMs();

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
          const targetLive=boolOf(t0)&&numOf(prop(t0,'type'))===1&&t0.isValid!==false&&
            !(isArr(hp0)&&hp0[0]!==null&&hp0[0]!==''&&numOf(hp0[0])<=0);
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
            const cacheKey=strRaw(scope?.kind||'')+'|'+strRaw(scope?.sceneId??scope?.mapId??'');
            const cached=ST.standingCache;
            if(cached&&cached.key===cacheKey&&nowMs()-cached.at<250)standing=cached.standing;
            else{
              try{
                const raw=W._C?._Ba?.instance?.getRoles?.();
                const check=m=>{if(!isObj(m)||numOf(prop(m,'type'))!==1)return false;
                  const mh=prop(m,'hp');return !isArr(mh)||numOf(mh[0])>0;};
                if(isMap(raw)){for(const m of valuesOf(raw))if(check(m)){standing=1;break;}}
                else if(isArr(raw)){for(const m of raw)if(check(m)){standing=1;break;}}
                else if(raw){for(const k in raw)if(check(raw[k])){standing=1;break;}}
              }catch(_){}
              ST.standingCache={key:cacheKey,at:nowMs(),standing};
            }
          }
          const live=mayRun&&(targetLive||standing>0);
          // releaseOutsideScope() re-reads inside(): if the scope recovered
          // between the two probes it declines, and this tick must continue
          // instead of reporting an exit that did not happen.
          if(!live&&releaseOutsideScope()){setReason('outside_tianquan_native_combat');return;}
        }
      }

      const r=role();if(!r.a||!r.s||!r.c||!r.m){setReason('missing_components');return;}
      forceThCooldownZero(r.s);

      if(stallWatchdog(r,scope))return;

      const bossTarget=r.c.target,bossHp=prop(bossTarget,'hp'),bossKey=centreBossKey(bossTarget);
      if(isArr(bossHp)&&finiteNum(bossHp[0])&&numOf(bossHp[0])<=0&&
         isFarRingKind(strRaw(scope?.kind??''))&&centreTapAllowed(scope)){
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

      if(!bind(r)){setReason('hook_failed');return;}

      const targetEligible=eligible(r.c.target,scope);
      // During a Tian Quan wave the native target is a mob, not the promoted
      // boss. Keep it out of the boss standoff path but let the normal skill
      // sweep fire at it from where the actor already stands.
      const stageWave=(scope?.kind===STAGE_KIND&&scope?.inside===true&&boolOf(r.c?.target)&&
        numOf(prop(r.c.target,'type'))===1&&!targetEligible)||
        (bosslessTq()&&boolOf(r.c?.target)&&numOf(prop(r.c.target,'type'))===1);
      if(!targetEligible&&!stageWave){
        // Why the target stopped being eligible matters: a scope sub-condition
        // flickering and a genuinely different target need opposite fixes. Keep
        // a bounded histogram so one fight is enough to tell them apart.
        const lossKey=strRaw(scope?.reason??(scope?.inside===false?'outside':'target_ineligible')),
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
          graceMs=nonNeg(num0(CFG.targetGraceMs)),
          sameBoss=!!anchorTarget&&!!anchorKey&&anchorTarget.isValid!==false&&strRaw(anchorKey).endsWith('/'+strRaw(scene()));
        if(graceMs>0&&sameBoss){
          const nowMsV=nowMs();
          // A one-shot deadline, not a per-tick countdown: unlisten() below
          // clears ST.targetLostAt, so the old test restarted the window every
          // tick once the anchor survived the teardown.
          if(!ST.graceUntil)ST.graceUntil=nowMsV+graceMs;
          if(nowMsV<=ST.graceUntil){
            ST.targetLostAt=ST.graceUntil-graceMs;
            if(isFarRingKind(strRaw(scope?.kind??''))){
              const ct=ST.centerTap;
              if(ct.active&&ct.probe)centreTapTick(r,scope,null,ct.key,{pos:ct.pos||ST.lastBossPos,probe:true});
              else if(ST.lastBossPos&&centreProbeDue(scope)){
                centreTapTick(r,scope,null,centreProbeKey(scope)+'#'+(ct.probeAttempts+1),{pos:ST.lastBossPos,probe:true});
              }
            }
            bump('targetGraceHits');setReason('target_lost_grace');
            // A grace that re-arms forever is not recovery: on the main account
            // it looped 4848 times with r.c.target=null while HitRun sat in FIGHT,
            // and casting only resumed after a manual click reselected a monster.
            // Far rings already have 09-modes.reacquireFarTarget; on ordinary maps
            // ask the client once for a monster target, bounded and gated by the
            // same user/UI/dead/session rules as every other recovery here.
            if(!isFarRingKind(strRaw(scope?.kind??''))){
              bump('graceStreak');
              if(ST.graceStreak>=6&&nowMsV>=numOf(ST.graceReacquireAt||0)&&
                 !actorDead()&&nowMsV>=numOf(W.__KVPV_USER_UI_UNTIL||0)&&
                 !W.__KVPV_UNIVERSAL_HALTED){
                ST.graceReacquireAt=nowMsV+10000;ST.graceStreak=0;
                const user=combatIns();
                try{
                  if(isFn(user?.selectTar)){
                    user.selectTar(1,-1);bump('graceReacquires');
                    setReason('grace_target_reacquire');
                  }
                }catch(error){lastErr(errStr(error));}
              }
            }
            return;
          }
        }
        unlisten();ST.targetLostAt=0;
        if(isFarRingKind(strRaw(scope?.kind??''))){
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
        if(!isFarRingKind(strRaw(scope?.kind??''))&&!r.c.target&&
           nowMs()>=numOf(ST.graceReacquireAt||0)&&
           !actorDead()&&nowMs()>=numOf(W.__KVPV_USER_UI_UNTIL||0)&&
           !W.__KVPV_UNIVERSAL_HALTED){
          ST.graceReacquireAt=nowMs()+10000;
          const user=combatIns();
          try{
            if(isFn(user?.selectTar)){
              user.selectTar(1,-1);
              bump('graceReacquires');
              setReason('no_target_reselect');
            }
          }catch(error){lastErr(errStr(error));}
        }
        if(ST.lastReason!=='no_target_reselect')
          setReason(scope?.kind==='TRU_TIEN'?'trutien_waiting_native_monster_target':'not_tianquan_boss');
        return;
      }
      ST.targetLostAt=0;

      

      const targetKey=identity(r.c.target)+'/'+strRaw(prop(r.c.target,'occ'))+'/'+scene();
      pacer?.context(targetKey+'/'+(transforming()?'transform':'native'));

      listen(r.c.target,targetKey);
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
         isFarRingKind(strRaw(scope?.kind??''))){
        const preKey='precast/'+strRaw(scope.kind)+'/'+scene()+'/'+
          centreWaveKey(scope)+'/'+strRaw(bossKey??'');
        // Live 2026-12-23: precast centre-tap could gate casting for
        // 20+ minutes at ring 306 (basic cast 1235s old). Precast is a
        // positioning nicety, never a cast prerequisite: bound it to 10s
        // per wave key, then mark done and cast from the ring.
        // Move-once (Abigail 2026-12-26 "nhảy liên tục"): already latched
        // on the ring -> stand and cast, no centre-tap in/out per wave.
        if(ST.centerTap.doneKey!==preKey&&ringLatched(radius(r.a,r.c.target),targetDistance())){
          ST.centerTap.doneKey=preKey;bump('precastCentreLatchedSkips');
        }
        if(ST.preCastKey!==preKey){ST.preCastKey=preKey;ST.preCastAt=nowMs();}
        if(ST.centerTap.doneKey!==preKey&&nowMs()-num0(ST.preCastAt)>10000){
          ST.centerTap.doneKey=preKey;ST.centerTap.active=false;ST.centerTap.phase='idle';
          bump('precastCentreTimeouts');setReason('precast_centre_timeout_cast');
        }else if(ST.centerTap.doneKey!==preKey&&
           centreTapTick(r,scope,r.c.target,preKey)){
          setReason('precast_centre_'+strRaw(ST.centerTap.phase||'in'));
          return;
        }
      }

      

      


      if(towerFinish()&&canFight()){
        moveAttack()?.owner?.(false);
        ST.positioning=false;ST.moveGoal=null;
        const kind=scope?.kind,
          targetKey=kind+'/'+scene()+'/'+identity(r.c.target),
          a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);
        const nativeRange=occRange(prop(r.c.target,'occ'));
        if(ST.finishTarget!==targetKey){
          ST.finishTarget=targetKey;ST.finishCursor=0;
          ST.finishLastMove=-Infinity;ST.finishMoveAttempts=0;
        }
        if(!a||!b||!isFiniteNum(d)||!(isFiniteNum(nativeRange)&&nativeRange>0)){
          setReason('dungeon_finish_waiting_position_or_native_range');return;
        }
        ST.lastDistance=fixed2(d);
        const validRange=isFn(r.c.isValidRange)?r.c.isValidRange()===true:true;
        const goal=nativeRange*.8;
        // Re-approach if the Boss moves, but never fight over HitRun recovery.
        if(d>goal+CFG.tolerance||!validRange){
          const now=nowMs(),moving=r.m.running?.()===true;
          if(moving||now-ST.finishLastMove<600||ST.finishMoveAttempts>=6){
            setReason(moving?'dungeon_finish_approaching':ST.finishMoveAttempts>=6?'dungeon_finish_approach_paused':'dungeon_finish_move_wait');
            return;
          }
          const nextGoal=!validRange&&d<=goal+CFG.tolerance?maxNum(1,d-20):goal;
          if(!isFn(r.m.moveTo)){setReason('dungeon_finish_no_mover');return;}
          ST.ownMove=true;
          try{
            r.m.stop?.();
            r.m.moveTo(b.x+(a.x-b.x)/maxNum(d,1)*nextGoal,
                       b.y+(a.y-b.y)/maxNum(d,1)*nextGoal);
            bump('moves');bump('finishMoveAttempts');ST.finishLastMove=now;
          }finally{ST.ownMove=false;}
          setReason('dungeon_finish_approaching');return;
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
      // Far rings keep ONE movement owner and ONE goal (310) even on a bossless
      // wave: chasing wave mobs to ~80 here fought 09/09-modes pulling back to
      // 310 (Abigail 2026-12-27). Far-ring stageWave is handled below instead.
      if(scope?.kind==='TRU_TIEN'||!ringScope(scope?.kind)||
         (stageWave&&r.c?.isValidRange?.()!==true&&!isFarRingKind(farKindOf(scope)))){
        moveAttack()?.owner?.(false);
        ST.positioning=false;ST.moveGoal=null;ST.lastDistance=radius(r.a,r.c.target);
        if(!canFight()){setReason('trutien_hitrun_wait');return;}
        if(atPosition(r)){setReason('trutien_native_range');fastCast(r);}
        else {
          // HitRun may enter FIGHT without requesting a native chase.
          // Issue a bounded waypoint only when idle; never override user UI or recovery.
          const a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);
          const nativeRange=occRange(prop(r.c.target,'occ'));
          const goal=isFiniteNum(nativeRange)&&nativeRange>0?minNum(80,nativeRange*.7):40;
          const now=nowMs();
          // Why a non-ring target stays out of range cannot be read from the
          // outside: the actor role exposes no combat component, so isValidRange
          // and the target's hp have to be sampled here. Measured freeze: parked
          // at d=80 (= goal) for 127 s with a live monster on the field.
          const thp=prop(r.c.target,'hp');
          ST.nonRingTarget={d:isFiniteNum(d)?fixed2(d):null,goal,
            hp:isArr(thp)?numOf(thp[0]):null,
            valid:r.c.target?.isValid!==false,
            range:isFn(r.c.isValidRange)?r.c.isValidRange()===true:null,
            occ:numOr(prop(r.c.target,'occ'),null),at:now};
          // Gate terms are kept in status (nonRingTarget.gate) so a stall can be
          // attributed to one condition from the live runtime.
          const lastMoveAge=now-ST.lastMove;
          let moverBusy=r.m.running?.()===true;
          // A native path wedged on an obstacle leaves mover.running()===true
          // forever while distance never changes. If d has not moved >2px for
          // >=2000ms while busy, stop the wedged path so chase can re-issue.
          if(moverBusy&&isFiniteNum(d)){
            if(ST.nonRingLastD===undefined||absNum(d-ST.nonRingLastD)>2){ST.nonRingLastD=d;ST.nonRingStuckSince=now;}
            else if(now-(ST.nonRingStuckSince||now)>=2000){
              ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
              moverBusy=r.m.running?.()===true;ST.nonRingStuckSince=now;
            }
          }else{ST.nonRingLastD=d;ST.nonRingStuckSince=now;}
          const uiBlock=now<numOf(W.__KVPV_USER_UI_UNTIL||0),gathering=!!W._Ba?._K_t?._Z7t?.ins?.gathering;
          const moveFn=isFn(r.m.moveTo);
          const canMove=!!(a&&b&&isFiniteNum(d)&&lastMoveAge>=1000&&!moverBusy&&!uiBlock&&!gathering&&moveFn);
          ST.nonRingTarget.gate={a:!!a,b:!!b,dOk:isFiniteNum(d),lastMoveAgeMs:isFiniteNum(lastMoveAge)?roundNum(lastMoveAge):null,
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
            if(zeroVec(ux,uy)){
              const fb=axisFb();
              ux=fb[0];uy=fb[1];bump('approachFallbacks');
            }
            ST.ownMove=true;
            try{r.m.moveTo(b.x+ux*goal,b.y+uy*goal);
                ST.lastMove=now;bump('moves');
                setReason(d<goal*0.5?'trutien_backoff_too_close':d>goal+5?'trutien_chase_commanded':'trutien_deadzone_to_goal');}
            finally{ST.ownMove=false;}
          }else setReason('trutien_native_approach');
        }
        return;
      }
      const goal=targetDistance();

      if(goal===null){setReason('waiting_verified_skill');return;}

      if(goal<CFG.min){setReason('goal_inside_boss_range');return;}

      // Far-ring stageWave: stay on the 310 ring and cast in place; native
      // isValidRange() is the final authority. No inward chase, no radial
      // recovery against wave mobs, no second movement owner.
      if(stageWave&&isFarRingKind(farKindOf(scope))){
        if(ST.positioning&&ST.moveGoal){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}
        resetRingRecovery();ST.positioning=false;ST.moveGoal=null;
        setReason('stage_wave_target');fastCast(r);return;
      }

      const hr=owner;

      

      if(!hr?.running||hr.phase!=='FIGHT'){ST.basicImpactSerial=null;ST.positioning=false;setReason('hitrun_'+(hr?.phase||'off'));return;}

      if(!canFight()){ST.positioning=false;setReason('low_hp_or_disabled');return;}

      if(stageWave){
        // No radial recovery against a wave mob: that would walk the actor
        // back toward the very mobs we just stopped chasing. Cast in place;
        // native isValidRange() remains the final range authority.
        if(ST.positioning&&ST.moveGoal){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}
        resetRingRecovery();ST.positioning=false;ST.moveGoal=null;
        setReason('stage_wave_target');fastCast(r);return;
      }

      

      if(previousPhase&&previousPhase!=='FIGHT'){

        // HitRun releases guards at full HP but its last orbit path may still

        // be running. Cancel it and discard pre-recovery positioning state.

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;ST.arrivalSample=null;ST.arrivalSnap=false;ST.moveGoal=null;ST.lastMove=-Infinity;ST.positioning=true;if(previousPhase==='RETREAT')bump('resumes');

        if(previousPhase==='RETREAT')metrics?.resume();

        note('RESUME',{from:previousPhase,bossId:identity(r.c.target),goal});

      }

      if(W.document?.hidden&&__getKVPV0()?.config?.pauseWhenHidden===true){setReason('hidden_tab');return;}

      // Lease movement with the resolved goal itself. The old CFG.min+4 /
      // CFG.max-3 clamp manufactured a 307 orbit goal on the far rings.
      moveAttack()?.owner?.(true,goal);

      const a=loc(r.a),b=loc(r.c.target),d=radius(r.a,r.c.target);

      ST.lastDistance=d==null?null:fixed2(d);

      if(!a||!b||d==null){setReason('unknown_position');return;}

      

      

      

      const snapCandidate=ST.mode==='SCAN'&&(ST.moveGoal||ST.arrivalSnap)&&outside(d)&&near(d,goal,CFG.tolerance+1);

      if(!snapCandidate){ST.arrivalSample=null;ST.arrivalSnap=false;}

      else{

        const sample=ST.arrivalSample;

        if(!sample||distXY(a.x,a.y,sample.ax,sample.ay)>.25||distXY(b.x,b.y,sample.bx,sample.by)>.25){

          ST.arrivalSample={ax:a.x,ay:a.y,bx:b.x,by:b.y,at:nowMs()};ST.arrivalSnap=false;

        }else if(!ST.arrivalSnap&&nowMs()-sample.at>=1000){

          ST.arrivalSnap=true;note('NATIVE-ARRIVAL-SNAP',{distance:d,goal,extraTolerance:1});

        }

      }

      // Cast-band arrival is not standing arrival: if the actor is castable
      // but off 310 by more than the settle epsilon, fall through to the
      // standstill correction below while continuing to cast.
      if(atPosition(r)&&!(tqStandStill()&&!atFarGoal(d,goal)&&!ringLatched(d,goal))){

        // Arrival is measured from the moving Boss, not from path completion.

        // Stop our remaining path before casting so it cannot carry us past it.

        if(ST.positioning&&ST.moveGoal&&moveAttack()?.allow?.(d,goal)!==true){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}

        resetRingRecovery();
        ST.positioning=false;ST.moveGoal=null;ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;setReason('holding_far');fastCast(r);return;

      }

      if(tqStandStill()){
        const goal=targetDistance();
        const castBand=goal!==null&&tqCastBand(d,goal);
        if(castBand){
          // Inside cast acceptance but off the 310 point on either side:
          // nudge radially back to exactly 310 without blocking the cast.
          // Continuous keeping: do not require mover idle - a running mover
          // here is usually the native inward chase, and the radial moveTo
          // replaces that path. Arm ring recovery so guards whitelist it.
          const nudge=!ringLatched(d,goal)&&Math.abs(d-goal)>10&&nowMs()-ST.lastMove>=3000;
          // On the ring: stop all paths and cast from the fixed standoff spot.
          if(ST.positioning&&ST.moveGoal&&!nudge){ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}}
          resetRingRecovery();
          ST.positioning=false;ST.moveGoal=null;ST.positionSample=null;ST.positionRetries=0;
          ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;setReason('standing_latched_cast');
          if(nudge){
            const a=loc(r.a),b=loc(r.c?.target);
            if(a&&b&&isFn(r.m.moveTo)){
              const owned=W.KVPV?.core?.scene?.combat?.claim?.('08-range-evidence',80,'movement')===true;
              if(owned){try{
                let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
                if(zeroVec(ux,uy)){const fb=axisFb();ux=fb[0];uy=fb[1];bump('radialFallbacks');}
                const x=b.x+ux*goal,y=b.y+uy*goal;
                moveAttack()?.beginRingRecovery?.('08-range-evidence');
                ST.ownMove=true;
                try{r.m.stop?.();try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'radial_nudge',result:'moveTo'});}catch(_){}r.m.moveTo(x,y);}finally{ST.ownMove=false;}
                ST.moveGoal={x,y};bump('moves');ST.lastMove=nowMs();
                setReason(d<goal?'radial_outward_nudge':'radial_inward_nudge');
              }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-range-evidence','movement');}}
            }
          }
          // Holding the ring is not a reason to stop casting. If the exact
          // waypoint tolerance just missed but the shared cast band still
          // accepts the distance, fire from here instead of standing frozen.
          fastCast(r);return;
        }
        // Off the exact goal: one bounded radial waypoint back to 310.
        // No orbit, no back arc, no angular recovery, no second sender.
        // Linh Lung / Phù Văn keep asking the skill package on the way back.
        // Waiting for the exact band is what left those two maps silent.
        const farRecover=isFarRingKind(farKindOf(scope));
        const recoverCast=()=>{if(farRecover)fastCast(r,{recovering:true});};
        moveAttack()?.beginRingRecovery?.('08-range-evidence');
        ST.positionPause=null;ST.positionRetries=0;ST.positionOffset=0;
        if(!a||!b){setReason('unknown_position');recoverCast();return;}
        let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
        if(zeroVec(ux,uy)){const fb=axisFb();ux=fb[0];uy=fb[1];bump('radialFallbacks');}
        // A radial waypoint can land on an unwalkable THIEN_QUAN boundary and
        // leave the actor frozen at 320 with a live timer. Retry with a small
        // alternating arc on the same ring; towers keep their wider sequence.
        const recoverRetries=ST.ringRecoveryAt==null?0:ST.ringRecoveryRetries;
        const recoverAngle=farRecover
          ?degRad((recoverRetries%2?1:-1)*minNum(45,15+recoverRetries*15))
          :(recoverRetries>0?degRad((recoverRetries%2?1:-1)*minNum(15,5*recoverRetries)):0);
        const rv=rotXY(ux,uy,recoverAngle),x=b.x+rv[0]*goal,y=b.y+rv[1]*goal;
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
          const recoveryNow=nowMs();
          const from=ST.ringRecoveryFrom;
          const moved=!from||distXY(a.x,a.y,from.ax,from.ay)>=0.5;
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
          if(!stalled&&!firstRecovery){setReason('ring_recovery_in_progress');recoverCast();return;}
          if(firstRecovery){
            // Stop any inward native path before issuing outward below.
            ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
            ST.lastMove=-Infinity;
          }else{
          bump('ringRecoveryRetries');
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
            setReason('ring_recovery_reissue');
          }
          }
        }
        if(nowMs()-ST.lastMove<CFG.moveWaitMs){setReason('move_wait');recoverCast();return;}
        if(!isFn(r.m.moveTo)){setReason('no_mover');recoverCast();return;}
        ST.positioning=true;ST.ownMove=true;try{try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'ring_recovery_to_goal',result:'moveTo'});}catch(_){}r.m.moveTo(x,y);}finally{ST.ownMove=false;}
        ST.moveGoal={x,y};bump('moves');ST.positionCommands=1;ST.lastMove=nowMs();
        setReason('ring_recovery_to_goal');
        recoverCast();
        return;
      }
      ST.positioning=true;
      // Active orbit owns movement; a second native moveTo here would fight it.
      // Keep casting alive while the orbit drives: native combat() never checks
      // the mover, so only the range band matters. Clear positioning inside the
      // band so castReady() can pass instead of staying sticky-true forever.
      if(moveAttack()?.orbitActive?.()===true){
        ST.positioning=!outside(d);ST.moveGoal=null;
        setReason(ST.positioning?'move_attack_orbit_reposition':'move_attack_orbit_owner');
        if(!ST.positioning)fastCast(r);
        return;
      }

      if(ST.positionPause){

        if(distXY(b.x,b.y,ST.positionPause.x,ST.positionPause.y)<20&&nowMs()-ST.positionPause.at<8000){
          // The pause exists so the mover stops fighting the waypoint; it must
          // not stop the cast. Leaving ST.positioning true here froze every ask
          // for the whole 8s window (blockedBy.positioning 42 on a live fight).
          // Clear the cast gate, keep the movement pause, and cast from the
          // paused spot when the target is natively in range and in target.
          ST.positioning=false;ST.moveGoal=null;
          setReason(ST.positionPause.reason+'_casting');
          if(canFight()&&isFn(r.c?.isValidTarget)&&r.c.isValidTarget()===true&&
            (!isFn(r.c?.isValidRange)||r.c.isValidRange()===true))fastCast(r,{recovering:true}); // recovering gate owns range authority
          return;
        }

        ST.positionPause=null;ST.positionCommands=0;ST.positionRetries=0;ST.positionOffset=0;

        ST.positionSample=null;ST.moveGoal=null;ST.lastMove=-Infinity;bump('positionRecovery');

        note('POSITION-RECOVERY',{cycle:ST.positionRecovery,distance:d});

      }

      if(ST.positionCommands>=24){

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.positionPause={x:b.x,y:b.y,at:nowMs(),reason:'position_oscillation_bounded'};setReason('position_oscillation_bounded');

        note('POSITION-OSCILLATION-PAUSED',{distance:d,goal,commands:ST.positionCommands});return;

      }

      

      

      

      const progress=ST.positionSample;

      if(!progress||distXY(a.x,a.y,progress.ax,progress.ay)>.75||distXY(b.x,b.y,progress.bx,progress.by)>.75)

        ST.positionSample={ax:a.x,ay:a.y,bx:b.x,by:b.y,at:nowMs()};

      else if(ST.moveGoal&&nowMs()-progress.at>=1800&&ST.positionRetries<6){

        bump('positionRetries');
        // Native path may stop short on either side of the 310-radius ring.
        // For a too-distant actor, request a slightly *closer* waypoint; do not widen attack range.
        // Far-ring waypoint radius is always exactly 310; stall recovery may
        // change angle, never radius. Ordinary maps keep bounded offsets.
        ST.positionOffset=farRingBoss()&&!farStandoffOff()?0:(d<goal?minNum(32,ST.positionRetries*8):d>goal+CFG.tolerance?-minNum(24,ST.positionRetries*8):0);

        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

        ST.lastMove=-Infinity;ST.moveGoal=null;ST.positionSample.at=nowMs();

        note('POSITION-RETRY',{distance:d,goal,attempt:ST.positionRetries,waypointExtra:ST.positionOffset});

      }

      if(ST.positionRetries>=6&&ST.positionSample&&nowMs()-ST.positionSample.at>=1800){

        if(ST.lastReason!=='position_stalled_bounded'){

          ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}

          note('POSITION-PAUSED',{distance:d,goal,attempts:ST.positionRetries});

        }

        ST.positionPause={x:b.x,y:b.y,at:nowMs(),reason:'position_stalled_bounded'};setReason('position_stalled_bounded');return;

      }

      

      const ux=d>=1?(a.x-b.x)/d:1,uy=d>=1?(a.y-b.y)/d:0;

      const recoveryAngle=ST.positionRecovery?degRad((ST.positionRecovery%2?1:-1)*minNum(90,ceilNum(ST.positionRecovery/2)*30)):0;

      const angle=recoveryAngle+(ST.positionRetries>=3?degRad((ST.positionRetries%2?1:-1)*minNum(30,(ST.positionRetries-2)*15)):0);

      const waypointRadius=farRingBoss()&&!farStandoffOff()?goal:goal+ST.positionOffset;

      const rv=rotXY(ux,uy,angle),x=b.x+rv[0]*waypointRadius,y=b.y+rv[1]*waypointRadius;

      

      if(isFn(r.m.running)&&r.m.running()&&ST.moveGoal&&nowMs()-ST.lastMove<4500&&

         near(d,goal,CFG.tolerance)&&distXY(ST.moveGoal.x,ST.moveGoal.y,x,y)<15){setReason('positioning_in_progress');return;}

      if(nowMs()-ST.lastMove<CFG.moveWaitMs){setReason('move_wait');return;}

      if(!isFn(r.m.moveTo)){setReason('no_mover');return;}

      ST.ownMove=true;try{r.m.moveTo(x,y);}finally{ST.ownMove=false;}

      ST.moveGoal={x,y};bump('positionCommands');bump('moves');ST.lastMove=nowMs();setReason('positioning_far');

    }catch(e){lastErr(errStr(e));setReason('error');
      bump('errorStreak');
      ST.errorRetryAt=nowMs()+minNum(30000,1000*2**minNum(ST.errorStreak-1,5));}

    finally{metrics?.state(ST.lastReason,ST.lastOwnerPhase,currentPace(),pacer?.lastAction?.()??'learning');}

  }
__esmLocal293=tick;


  

  // `withName` is false by default on purpose: six of the seven callers are
  // dispatch-side and immediately throw the name away with `.map(x=>x.id)`, yet
  // building it costs a linear scan of the learned roster plus a
  // getCfgBySkillIdAndLv lookup and a string alloc per id, on every ask. Only
  // status() publishes the names (nativeTuyetHoc / confirmedSkills), so only it
  // asks for them.
  function copySkillNames(list){const out=[];for(const x of list)pushTo(out,{id:x.id,name:x.name});return out;}
  function candidateIds(active,common){const set=newSet();
    for(const x of concatRows(active,common)){const id=numOf(x?.[0]);if(candidate(id))addToSet(set,id);}
    const out=[];for(const v of set)pushTo(out,v);return out;}
  let skillNamesCache=null,skillNamesSig='';
  function skillNames(withName=false){
    if(__getKVPV19()?.transformed?.())return __callKVPV4();
    const r=role(),active=isArr(r.s?._rtt)?r.s._rtt:[],common=isArr(r.s?._wet)?r.s._wet:[];
    // Roster rebuild per ask/status from the same native rows; cache the
    // id-only form by row-id signature (named form stays uncached).
    if(!withName){
      const sig=rowIdsSig(active)+'|'+rowIdsSig(common);
      if(skillNamesCache&&sig===skillNamesSig)return copySkillNames(skillNamesCache);
      const ids=candidateIds(active,common);
      skillNamesCache=[];for(const id of ids)pushTo(skillNamesCache,{id,name:''});skillNamesSig=sig;
      return copySkillNames(skillNamesCache);
    }
    const ids=candidateIds(active,common),out=[];
    const arr=combatIns()?.skills||[];
    for(const id of ids){let name='';
      try{const level=numOr(learnedEntry(arr,id)?.[1],1);
        name=strRaw(skillCfgIns()?.getCfgBySkillIdAndLv?.(id,level)?.[2]||'');}
      catch(_){__getKVPV20()?.diagnostics?.record(_);}
      pushTo(out,{id,name});}
    return out;
  }
__esmLocal294=skillNames;


  

  // Light context diagnostic for KVPV_CONTEXT_BRAIN.context(): copies fields
  // this module already maintains on the cast path. Never calls status(),
  // skillNames() or targetDistance() (STRICT branch rebuilds the roster), and
  // never guesses a ring goal outside a far-ring scope.
  function contextDiag(){
    const now=nowMs();let distance=null,farRing=false,goal=null;
    try{const r=role();distance=radius(r.a,r.c?.target);}catch(_){distance=null;}
    try{farRing=farRingBoss()===true;if(farRing)goal=farRingGoal();}catch(_){farRing=false;goal=null;}
    return {running:ST.running===true,mode:ST.mode,lastReason:ST.lastReason||null,
      castBlock:ST.castBlock||null,blockedBy:copyObj(ST.blockedBy),lastError:ST.lastError||null,
      positioning:ST.positioning===true,lastTickAt:ST.lastTickAt??null,
      ring:{farRing,goal,distance:isFiniteNum(distance)?distance:null,
        goalReason:farRing?null:'not_far_ring_scope'},
      basic:{lastId:numOr(ST.lastBasicId,null),lastCastAt:numOr(ST.lastBasicCastAt,null),
        commits:num0(ST.basicCommits),gapSkips:num0(ST.basicGapSkips)},
      tuyetHoc:{lastId:numOr(ST.lastThId,null),lastCastAt:numOr(ST.lastThCastAt,null),
        readyCount:finiteNum(ST.thReadyCount)?numOf(ST.thReadyCount):null,
        nextReadyInMs:ST.thNextReadyAt?nonNeg(numOf(ST.thNextReadyAt)-now):0,
        animWait:numOf(ST.thAnimAt)>0,animSkillId:numOr(ST.thAnimId,null),
        cooldownSkips:num0(ST.thCooldownSkips),animationSkips:num0(ST.thAnimationSkips)},
      phiPhong:{enabled:cloakIllusion.enabled===true,ids:copyList(refreshCloakIllusion()),
        idsSource:'phi_phong_skillLst_3901_3925',lastId:numOr(ST.lastCloakId,null),
        lastCastAt:numOr(ST.lastCloakAt,null),
        lastAttemptId:numOr(ST.lastCloakAttemptId,null),
        lastAttemptAt:numOr(ST.lastCloakAttemptAt,null),
        reason:cloakIllusion.ids.length?'cloak_ids_present_player_selector_owner6_absent':'no_cloak_skill_ids_maintained'}};
  }
  let statusCache={at:0,show:null,value:null};
  function status(show=false){
    if(statusReentrant)return {version:'1.0.0',running:ST.running,operation:ST.mode,statusReentrant:true,modeStatus:null};
    if(statusCache.value&&statusCache.show===show&&numOf(W.__KVPV_PERF_GOVERNOR?.level)>=1&&nowMs()-statusCache.at<250)return statusCache.value;
    statusReentrant=true;try{const value=statusImpl(show);statusCache={at:nowMs(),show,value};return value;}finally{statusReentrant=false;}
  }
__esmLocal299=status;

  /* ---- [8] Báo cáo & chẩn đoán (status) ---- */
  function statusImpl(show=false){const occ=stageOcc(),ready=skillNames(true),proved=[],confirmedOver300=[];
    for(const x of ready)if(verified(occ,x.id)){const row=mergeObj(x,{confirmations:proofsSize(occ,x.id)});
      pushTo(proved,row);if(supportedDistance(occ,x.id)>300)pushTo(confirmedOver300,row);}
    // strongestThGapBasic() rebuilds basicRotation() -> learnedBasics() (spreads,
    // a Set, a filter) plus a sort on EVERY status() call, i.e. on every
    // dashboard poll, while the answer can only change when new damage lands.
    // 500ms memo here only; the hot picking path keeps calling the raw function
    // so a live ordering decision is never made on a stale value.
    const statusNow=nowMs();
    if(!(statusNow-numOf(ST.thGapBestAt||0)<500)){ST.thGapBestId=strongestThGapBasic();ST.thGapBestAt=statusNow;}

    let tqIds=null;
    if(tqFive?.active()){tqIds=basicRotation();
      if(!basicSolo4100Active()&&tqFive.allowsTuyetHoc())
        for(const x of ready)if(tqSelectableNative(x.id))pushTo(tqIds,x.id);}
    const ret={basicAnimationSpeed:CFG.basicAnimationSpeed,
       tqTuyetHocVisualSpeed:CFG.tqTuyetHocVisualSpeed,
        tqBasicVisualSpeed:CFG.tqBasicVisualSpeed,tqBasicVisualCalls,tqBasicVisualScaled,tqBasicVisualUnavailable,tqBasicVisualLastSkill,
       tqTuyetHocVisualCalls:thVisualCalls,tqTuyetHocVisualScaled:thVisualScaled,
       tqTuyetHocVisualUnavailable:thVisualUnavailable,tqTuyetHocVisualLastSkill:thVisualLastSkill,
       modeStatus:null, // Avoid calling KVPV_MODE.status(): its inspect path reads this status again.
       scaledBasicAnimations:ST.scaledBasicAnimations??0,scaledTowerSkillAnimations:ST.scaledTowerSkillAnimations,scaledTowerBasicAnimations:ST.scaledTowerBasicAnimations,basicOnly:tqFive?.active()?(basicSolo4100Active()||!tqFive.allowsTuyetHoc()):CFG.basicOnly,playerSkillIds:tqFive?.active()?tqIds:CFG.basicOnly?[basicRotation()[0]??8001]:null,interleavedBasic:tqFive?.active()||mixed.enabled,version:'1.0.0',running:ST.running,operation:ST.mode,goalDistance:targetDistance()??CFG.goal,requestedDistance:CFG.goal,

      requireDistanceGreaterThan:farRingBoss()&&!farStandoffOff()?farRingGoal()-FAR_SETTLE_EPSILON:CFG.min,clientRangeLimit:farRingBoss()&&!farStandoffOff()?farRingGoal()+TQ_CAST_BAND:CFG.max,farSettleEpsilon:FAR_SETTLE_EPSILON,

      nativeTuyetHoc:ready,tuyetHocCalibration:tuyetHocCalibration(occ),tianQuanMpackExtras:{enabled:tqMpack.enabled,ids:tqActiveExtraIds(),source:'native _vX.ins.skills (fallback player model) + native selector + MPACK active category; no passive/proc/scene bypass',learnedSource:isArr((typeof _vX!=='undefined'?_vX?.ins?.skills:null)??W._vX?.ins?.skills)?'native_vX':'player_model_fallback'},confirmedSkills:proved,confirmedOver300,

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
      cooldownZero:thCooldownZero(),
      thRejectBaseMs:thRejectBaseMs(),thRejectHeld:num0(ST.thRejectHeld),thSelfHeld:num0(ST.thSelfHeld),
      thRejectLevelById:copyObj(ST.thRejectLevel),
      thColdSkips:num0(ST.thColdSkips),
      thSlotMix:{overBasic:num0(ST.tqThOverBasic),overRest:num0(ST.tqThOverRest),overIdle:num0(ST.tqThOverIdle)},
      // readyCount is the sweep pool after the real-cooldown gate, so it
      // reads 0 while every ult cools. effectiveReady additionally subtracts
      // ids held only by reject backoff.
      ...(()=>{const ids=[],msById={};for(const id in (ST.thRejectAt||{})){const n=numOf(id);if(thRejected(n)){pushTo(ids,n);msById[n]=numOf(ST.thRejectMs?.[n]||thRejectBaseMs());}}
        return {effectiveReady:nonNeg((ST.thReadyCount??0)-lenOf(ids)),thRejectMsById:msById,thRejectedIds:ids};})(),
      thRealDur:copyObj(ST.thRealDur),nextReadyInMs:ST.thNextReadyAt?nonNeg(ST.thNextReadyAt-nowMs()):0,thFirst:skillPriority==='tuyet_hoc_first',policyAllowed:ST.thPolicyAllowed!==false,animWait:ST.thAnimAt>0,
      // animWait alone is NOT "blocked by the pose": ST.thAnimAt is stamped on
      // every ult commit, so during sustained casting it is non-zero almost
      // always - measured true in 150/150 samples over 15 s while 13 casts
      // landed. Reading it as a stall is how a wrong conclusion gets made, so
      // publish the two facts separately: is the pose actually playing, and how
      // old is the gate.
      posePlaying:animationPlaying(role().c)===true,animGateAgeMs:ST.thAnimAt>0?nowMs()-numOf(ST.thAnimAt):0,
      animWaits:ST.thAnimWaits??0,animTimeouts:ST.thAnimTimeouts??0,animSkillId:num0(ST.thAnimId),animConfirmed:ST.thAnimConfirmed===true,animConfirmBoundMs:thAnimConfirmBoundMs(),animUnconfirmedReleases:num0(ST.thAnimUnconfirmedReleases),animAborts:num0(ST.thAnimAborts),animCapMs:thAnimCapMs(),animLockMs:numOf(TH_ANIM_LOCK_MS[numOf(ST.thAnimId)]||0),castGapMeanMs:basicLatency.castGapN?roundNum(basicLatency.castGapMs/basicLatency.castGapN):null,castGapMinMs:basicLatency.castGapMin||null,castRatePerSec:basicLatency.castGapN?round1(1000/(basicLatency.castGapMs/basicLatency.castGapN)):null,animIdleMs:ST.thIdleMs??0,lastBasicCastAt:ST.lastBasicCastAt??0},
      hpGate:hpGateStatus(),
      hitRotate:{enabled:hitRotate.enabled,phase:hitRotate.phase,basicAt:hitRotate.basicAt,blockSize:lenOf(basicRotation()),lastTh:hitRotate.lastTh,hits:hitRotate.hits,switches:hitRotate.switches,thCasts:hitRotate.thCasts,basicCasts:hitRotate.basicCasts,fallbacks:hitRotate.fallbacks},cooldownForce:{enabled:cooldownForce.enabled,nativeCooldown:true},basicHitQuota:mixed.hitQuota,basicAskMs:CFG.basicAskMs,basicGapSkips:num0(ST.basicGapSkips),basicCommits:num0(ST.basicCommits),
      // basicGapMsPerCast answers "is the 500 ms floor actually costing damage?"
      // in one number, without an A/B run. basicGapSkips counts scan ticks that
      // were suppressed, so ticks * scanMs is the suppressed wall time; dividing
      // by basic commits turns it into "ms lost per basic cast". Near 0 = the
      // native cooldown/animation is the real limiter and lowering basicAskMs
      // buys nothing. Close to basicAskMs = the floor IS the ceiling on the best
      // damage source in the bundle and must come down.
      basicGapMsPerCast:(()=>{const c=num0(ST.basicCommits);if(!c)return 0;
        const ms=(num0(ST.basicGapSkips))*maxNum(1,numOr(CFG.scanMs,1));
        return fixed1(ms/c);})(),targetGraceMs:CFG.targetGraceMs,targetGraceHits:ST.targetGraceHits,graceStreak:ST.graceStreak,graceReacquires:ST.graceReacquires,targetLostMs:ST.targetLostAt?nowMs()-ST.targetLostAt:null,basicSlotSat:(()=>{const r=basicSlotSat.ready,e=basicSlotSat.empty,
        avg=r>0?basicSlotSat.poolSum/r:0,choicePct=r>0?basicSlotSat.choice/r*100:0,
        idle=(r+e)>0?e/(r+e)*100:0,
        regime=r<20?'unknown':avg<1.25?'cooldowns':choicePct>=50?'slots':'mixed';
        return {ready:r,cast:basicSlotSat.cast,reject:basicSlotSat.reject,empty:e,
          avgPoolSize:round2(avg),choicePct:round1(choicePct),
          idlePct:round1(idle),
          nativeRejectPct:r>0?round1(basicSlotSat.reject/r*100):0,regime};})(),basicLatency:{gapHoldMs:roundNum(basicLatency.gapHoldMs),chainHoldMs:roundNum(basicLatency.chainHoldMs),
        meanCastGapMs:basicLatency.castGapN>0?roundNum(basicLatency.castGapMs/basicLatency.castGapN):null,
        minCastGapMs:basicLatency.castGapMin||null,castGaps:basicLatency.castGapN},dominantBasicPicks:num0(ST.dominantBasicPicks),basicBiasEvery:CFG.basicBiasEvery,basicFairEvery:CFG.basicFairEvery,fairBasicPicks:ST.fairBasicPicks??0,basicFairCursor:num0(ST.basicFairCursor),askDedupeMs:CFG.askDedupeMs,basicNativeOrder:CFG.basicNativeOrder!==false,basicPool:ST.basicPool??[],scopeLoss:copyObj(ST.scopeLoss),basicRetry:{holdMs:CFG.basicRetryMs,fails:basicRetry.fails,skips:basicRetry.skips,held:heldIds(),last:basicRetry.last},confirmedSinceTH:mixed.confirmedSinceTH,thCycles:mixed.thCycles,primaryBasicEnabled:tqFive?.active()||mixed.primary,primaryBasicSkillId:primaryBasicId(),primaryBasicClientWaitMs:tqFive?.active()?tqFive.wait():mixed.basicPaceMs,primaryBasicNativeCooldown:!tqFive?.active()&&mixed.basicPaceMs===null,primaryBasicBurstBeforeSkill:basicQuota(),basicRotation:basicRotation(),

      excludedBasicSkillIds:tqFive?.active()?[]:copyList(excludedBasics),tianQuanFiveBasics:tqFive?.report()??null,

      cosmic:{enabled:cosmic.enabled,active:cosmicActive(),thCasts:cosmic.thCasts,basicCasts:cosmic.basicCasts,
        lastNativeSkill:cosmic.lastNativeSkill,
        sinceNativeCastMs:cosmic.lastNativeAt===null?null:nonNeg(nowMs()-cosmic.lastNativeAt),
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
        idleMs:cosmic.lastNativeAt==null?null:nonNeg(nowMs()-cosmic.lastNativeAt),
        possibleIdle:luoFengActive()&&cosmic.lastNativeAt!==null&&nowMs()-cosmic.lastNativeAt>=luoFeng.idleThresholdMs,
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


      positionTolerance:CFG.tolerance,positionRetries:ST.positionRetries,positionCastBypass:ST.positionCastBypass??0,positionStaleClears:ST.positionStaleClears??0,positionCastBypassMs:CFG.positionCastBypassMs,stallWatchdog:{ms:CFG.stallMs,retryMs:CFG.stallRetryMs,recoveries:ST.stallRecoveries??0,strictFallbacks:ST.strictFallbacks??0,ownerRestarts:ST.ownerRestarts??0,ownerFailStreak:ST.ownerFailStreak??0,ownerLast:ST.ownerLast??null,last:ST.stallLast??null,nextInMs:nonNeg(num0(ST.stallNextAt)-nowMs()),ownerNextInMs:nonNeg(num0(ST.ownerNextAt)-nowMs()),dispatchAgeMs:ST.lastDispatchAt?nowMs()-numOf(ST.lastDispatchAt):null,silentDispatches:num0(ST.silentDispatches),silentStreak:dispatch.silentStreak,silentStreakMax:dispatch.silentStreakMax,realSignals:dispatch.signals},positionWaypointExtra:ST.positionOffset,nativeArrivalSnap:ST.arrivalSnap,nativeArrivalExtraTolerance:ST.arrivalSnap?1:0,movementCommands:ST.moves,recoveryResumes:ST.resumes,hitrunPhase:ST.lastOwnerPhase,

      positioning:ST.positioning,castBlock:ST.castBlock,blockedBy:ST.blockedBy,ringRecovery:{at:ST.ringRecoveryAt,distance:ST.ringRecoveryDistance,retries:ST.ringRecoveryRetries},centreTap:copyObj(ST.centerTap),centreTapMs:{inMs:CENTRE_TAP_IN_MS,outMs:CENTRE_TAP_OUT_MS,stallMs:CENTRE_TAP_STALL_MS,radius:CENTRE_TAP_RADIUS,reissueMs:CENTRE_TAP_REISSUE_MS,probeMax:CENTRE_PROBE_MAX,probeCooldownMs:CENTRE_PROBE_COOLDOWN_MS,scopes:copyList(FAR_RING_SCOPES)},centreTapReissues:num0(ST.centreTapReissues),hookRebinds:num0(ST.hookRebinds),lastBossKey:ST.lastBossKey,lastBossPos:ST.lastBossPos?copyObj(ST.lastBossPos):null,lastGoodTargetKey:ST.lastGoodTargetKey??null,graceLeftMs:ST.graceUntil?nonNeg(ST.graceUntil-nowMs()):0,farRecoveries:ST.farRecoveries||0,farRecoveryHealthy:num0(ST.farRecoveryHealthy),farRecoveryIdle:num0(ST.farRecoveryIdle),radialFallbacks:num0(ST.radialFallbacks),approachFallbacks:num0(ST.approachFallbacks),nonRingTarget:ST.nonRingTarget??null,farRecoveryLast:ST.farRecoveryLast??null,paceMs:currentPace(),scanMs:CFG.scanMs,scheduledScanMs:ST.scheduledScanMs,effectiveScanMs:effectiveScanMs(),castRateCap:{cap:castRateCap(),tower:CAST_RATE_TOWER,other:CAST_RATE_OTHER,skips:castBudget.skips,inWindow:castBudget.secCount,override:finiteNum(maxCastsPerSec())?numOf(maxCastsPerSec()):null},farAskGapMs:farAskGapMs(),adaptivePacing:pacer?.status()??null,fastCasts:ST.fastCasts,blockedNativeSteering:ST.blockedSteering,steeringReleased:num0(ST.steeringReleased),

      castAttempts:ST.castAttempts,confirmedCastHitPairs:ST.confirmedPairs,blockedOtherSkills:ST.blocked,

      lastReason:ST.lastReason,lastError:ST.lastError,localLogCleanup:localLogCleanupStatus(),
      scanMates:{active:false,maps:'default',askMs:{},casts:copyObj(scanMate.casts),skill:scanMate.skill,reason:scanMate.reason},

      timerActive:ST.timer!=null,lastTickAt:ST.lastTickAt,tickAgeMs:ST.lastTickAt===null?null:nonNeg(nowMs()-ST.lastTickAt),timerRepairs:ST.timerRepairs,

      warning:lenOf(proved)===0?'No independently verified skill at this distance yet. STRICT will wait; use SCAN to observe combat.':'Observed matching skill damage at tested distance; this does not guarantee safety from Boss attacks.'};

    if(show){const tableRows=[];for(const x of ready)
        pushTo(tableRows,mergeObj(x,{verified:verified(occ,x.id),pairs:proofsSize(occ,x.id)}));
      tableConsole(tableRows);logConsole(TAG,ret);}return ret;

  }
__esmLocal300=statusImpl;


  

  function start(mode='STRICT'){if(mode!=='STRICT'&&mode!=='SCAN')throwErr('Use STRICT or SCAN');

    const liveActor=liveActorId();
    if(liveActor!==''&&liveActor!==actorId)throwErr('wrong actor');

    if(CFG.goal>600)throwErr('Boss danger range exceeds the bounded far-skill trial');

    W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING=true;

    // Trial range is cast acceptance only: far-ring goal 310 + cast band 5.
    __getKVPV7()?.setTrialRange?.(farRingBoss()&&!farStandoffOff()?farRingGoal()+TQ_CAST_BAND:CFG.max);

    // Damage evidence survives across runs of the same actor: damage per cast is
    // a property of the skill and the character, and the controller calls start()
    // per stage/target, so clearing here kept the sample at a couple of hits
    // forever. It is discarded only when a different actor takes over, because
    // then the numbers no longer describe this character. Recency is already
    // handled by the bounded `recent` window, so stale lifetime totals cannot
    // dominate the estimate.
    if(thGap.measuredOwner!==actorId){clearMap(thGap.measured);thGap.measuredOwner=actorId;}
    // Same argument for the whiff split. zeroById counts the damage-0 events the
    // client sends for a dodge (the marker still carries the skill id) and
    // unconfirmedById counts casts that expired with no event at all, so the two
    // together answer "did the server process this cast" - the question the
    // comment in onHit says they exist for. Resetting them with the target made
    // that unanswerable: targets die in seconds, so both maps were wiped long
    // before any skill reached a usable sample, and a per-skill fact was being
    // scoped like a per-fight one.
    if(ST.zeroOwner!==actorId){ST.zeroById={};ST.zeroByIdCount=0;ST.unconfirmedById={};ST.zeroOwner=actorId;}

    resetRingRecovery();ST.positionSample=null;ST.positionRetries=0;ST.positionOffset=0;ST.positionCommands=0;ST.positionPause=null;ST.positionRecovery=0;if(mode==='SCAN'){thCalibration.autoLocked=false;thCalibration.skillId=null;thCalibration.completedAt=null;thCalibration.reason='measuring_confirmed_damage';}ST.mode=mode;ST.running=true;ST.positioning=true;ST.moveGoal=null;ST.lastMove=-Infinity;ST.lastOwnerPhase=null;setReason('starting');lastErr('');

    if(ST.timer==null)restartScanTimer();ensureScanMates();tick();return status(false);

  }
__esmLocal316=start;


  

  

  function repairPolling(){

    if(!ST.running||W.document?.hidden===true||W.__KVPV_UNIVERSAL_HALTED||

      liveActorId()!==actorId)return false;

    if(ST.timer!=null&&ST.lastTickAt!==null&&nowMs()-ST.lastTickAt<2500)return false;

    restartScanTimer();

    bump('timerRepairs');tick();return true;

  }
__esmLocal317=repairPolling;

  // Deterministic far-ring recovery. The watchdog calls this after a real
  // no-cast window. It clears sticky positioning state that can freeze the
  // caster, wins the movement lane, issues exactly one radial waypoint when
  // off-band, and fires a cast when already on the band. This is a recovery
  // of the normal paths, not a bypass: actor/death/UI/event/manual/target
  // gates still apply and native cooldown/range remain authoritative.
  /* ---- [9] Hồi vòng / centre tap / stop ---- */
  function recoverFarRing(reason=''){
    const scope=scopeStatus();
    if(!scope||scope.inside!==true||!isFarRingKind(strRaw(scope.kind??'')))
      return {active:false,reason:'not_far_ring',actions:[]};
    // A centre tap already owns the movement lane and is walking in then out on
    // its own bounded budget. Firing a radial waypoint here would reverse it
    // halfway to the core - exactly the "never reaches the centre" failure the
    // user reported on Thiên Quan / Linh Lung / Phù Văn (order 2026-12-13).
    if(ST.centerTap.active===true)
      return {active:false,reason:'centre_tap_owner',actions:[]};
    if(actorDead()||W.document?.hidden===true||
       entryManual()||eventHold()||
       W.__KVPV_UNIVERSAL_HALTED===true)
      return {active:false,reason:'gated',actions:[]};
    // A shared mode can be stopped by another force-enabled sender while the
    // physical far ring is still live. Re-arm the caster here so recovery never
    // depends on KVPV_MODE's current value.
    if(!ST.running){try{start('SCAN');}catch(error){lastErr(errStr(error));}}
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
      const type=numOf(target?.property?.get?.('type'));
      const hp=target?.property?.get?.('hp');
      const alive=!isArr(hp)||numOf(hp[0])>0;
      if(target?.isValid===false||type!==1||!alive||!loc(target))target=null;
    }
    if(!target)
      return {active:false,reason:'no_eligible_target',actions:[]};
    const goal=targetDistance(),d=radius(r.a,target);
    if(goal===null||!isFiniteNum(d))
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
    // but is not recovered until it is back at 310 within settle epsilon.
    const inBand=atFarGoal(d,goal);
    const watchdogCall=strRaw(reason||'')!=='';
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
    if(watchdogCall&&inBand&&ST.castBlock==null&&(!castable||nowMs()-numOf(ST.lastInvocation||0)<3000)){
      // Counted so the skip is observable: without a counter an early return
      // leaves no trace at all and "did the gate ever fire" would be a guess.
      bump('farRecoveryHealthy');
      if(!castable)bump('farRecoveryIdle');
      return {active:false,reason:castable?'healthy':'healthy_not_castable',distance:fixed2(d),goal,actions};
    }
    // Every map and every recovery path uses the one canonical package.
    const applied=skillPackage()?.applyToScope?.(strRaw(scope.kind),goal);
    if(applied?.applied===false)
      return {active:false,reason:'skill_package_'+applied.reason,actions};
    pushTo(actions,'skill_package');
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
      if(!movementOwned){setReason('movement_dispatch_wait');return {active:false,reason:'movement_dispatch_wait',actions};}
      if(!inBand){
        const a=loc(r.a),b=loc(target);
        if(!a||!b||!isFn(r.m.moveTo)){
          setReason('no_mover');return {active:false,reason:'no_mover',actions};
        }
        moveAttack()?.beginRingRecovery?.('08-range-evidence');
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
        if(zeroVec(ux,uy)){
          const fallback=axisFb();
          ux=fallback[0];uy=fallback[1];
          bump('radialFallbacks');
        }
        const x=b.x+ux*goal,y=b.y+uy*goal;
        ST.ownMove=true;
        try{r.m.stop?.();r.m.moveTo(x,y);}finally{ST.ownMove=false;}
        ST.moveGoal={x,y};bump('moves');ST.lastMove=nowMs();
        setReason('watchdog_radial_recovery');pushTo(actions,'radial_waypoint');
      }else{
        pushTo(actions,'cast_attempt');
        try{fastCast(r,{recovering:true});}catch(error){lastErr(errStr(error));pushTo(actions,'cast_error');}
      }
      if(!inBand&&tqCastBand(d,goal)&&eligible(target,scope)){
        pushTo(actions,'recovery_cast_attempt');
        try{fastCast(r,{recovering:true});}catch(error){lastErr(errStr(error));pushTo(actions,'cast_error');}
      }
      if(repairPolling())pushTo(actions,'poll_repair');
      else try{tick();}catch(error){lastErr(errStr(error));pushTo(actions,'tick_error');}
      ST.farRecoveries=(ST.farRecoveries||0)+1;
      ST.farRecoveryLast={at:nowMs(),reason:strRaw(reason||''),distance:fixed2(d),goal,actions:copyList(actions)};
      return {active:true,reason:strRaw(reason||''),distance:fixed2(d),goal,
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

  function centreBossKey(target){return strRaw(identity(target)||'')+'/'+strRaw(prop(target,'occ')??'');}

  function rememberCentreBoss(target,scope){
    if(!target||!isFarRingKind(strRaw(scope?.effectiveKind??scope?.kind??'')))return;
    try{if(__callKVPV1(target)!==true)return;}catch(_){__getKVPV20()?.diagnostics?.record?.(_);return;}
    // Both towers accept any live monster as eligible. Never use a stray add
    // as the centre anchor, and never let an identity change re-arm the probe.
    const kind=strRaw(scope?.effectiveKind??scope?.kind??'');
    if(kind==='PHU'+'_VAN'||kind==='LINH'+'_LUNG'){
      const occ=numOf(prop(target,'occ'));
      if(isFiniteNum(occ)&&occ>0&&isFn(occCfgIns()?.isBoss)){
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
    const kind=strRaw(scope?.effectiveKind??scope?.kind??'');
    // Ma Than transform skills are cast from the 310 ring. Touching the boss
    // core while transformed made the actor walk into melee and stall the
    // skill sweep, so neither the post-boss tap nor the next-boss probe may
    // start while the form is active. The wave-scoped probe budget is kept
    // intact for when the form ends.
    return !transforming()&&(scope?.inside===true||!!scope?.physical)&&isFarRingKind(kind)&&
      liveActorId()===actorId&&
      !actorDead()&&W.document?.hidden!==true&&
      !entryManual()&&!eventHold()&&
      W.__KVPV_UNIVERSAL_HALTED!==true;
  }

  function centreWaveKey(scope){
    // Use the native floor counter that actually advances a wave, not the
    // derived scope.floor (which can flip between pendingFloor / progress+1 /
    // progress inside one Linh Lung wave and re-arm the probe mid-fight).
    const kind=strRaw(scope?.effectiveKind??scope?.kind??'');
    // Include the wave counter: the same TQ level can hold several waves, and
    // a stale core waypoint inherited across them used to walk the actor into
    // melee before the radial exit could run.
    if(kind==='THIEN'+'_QUAN')return strRaw(tqModel()?.curLv??'')+'/'+strRaw(tqModel()?.curWare??'');
    if(kind==='LINH'+'_LUNG')return strRaw(W._Ba?._tQ?._$Y?.ins?.finishLevel??'');
    if(kind==='PHU'+'_VAN')return strRaw(W._Ba?._IH?._ZY?.inst?.currLv??'');
    return strRaw(scope?.floor??scope?.current??'');
  }
  function centreProbeKey(scope){
    // Stable for the whole wave/floor. Boss identity is deliberately excluded:
    // Phù Văn can flip target generations while no boss is detected, which used
    // to reset the budget and start an endless in/out shuttle.
    const kind=strRaw(scope?.effectiveKind??scope?.kind??'');
    return 'probe/'+kind+'/'+scene()+'/'+centreWaveKey(scope);
  }

  function centreProbeDue(scope){
    const ct=ST.centerTap,key=centreProbeKey(scope),now=nowMs();
    if(ct.probeKey!==key){ct.probeKey=key;ct.probeAttempts=0;ct.probeAt=0;}
    // Fast budget spent is not a dead end: if the client still has not
    // detected the boss, this probe is the only in-file mechanism that can
    // make it detectable, so keep retrying on an escalating slow cadence
    // (30s -> 60s cap, wave-scoped) instead of parking at the ring forever.
    // The slow cadence cannot shuttle: each attempt is a full in/out tap.
    const cooldown=ct.probeAttempts<CENTRE_PROBE_MAX?CENTRE_PROBE_COOLDOWN_MS
      :minNum(60000,30000*2**(ct.probeAttempts-CENTRE_PROBE_MAX));
    return now-ct.probeAt>=cooldown;
  }

  function centreTapTick(r,scope,target,key,options={}){
    const ct=ST.centerTap,probe=options.probe===true;
    // A scope change or a newly gated map must retire an inherited core
    // waypoint immediately; otherwise the radial exit starts from melee.
    if(!centreTapAllowed(scope)){
      if(ct.active){
        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
        moveAttack()?.endCenterTap?.('08-range-evidence');resetRingRecovery();
        assignObj(ct,{active:false,phase:'idle',key:null,pos:null,goal:null,probe:false});
      }
      setReason('centre_tap_gated');return false;
    }
    // If the form activates while a tap is already inbound, retire the core
    // waypoint on this tick instead of walking the transformed actor closer.
    const forceExit=options.forceExit===true||(transforming()&&ct.active&&ct.phase==='in');
    if(ct.active&&ct.key!==key){ct.active=false;ct.phase='idle';ct.key=null;ct.pos=null;ct.probe=false;}
    const livePos=loc(target);
    const pos=livePos||options.pos||ST.lastBossPos,a=loc(r.a),goal=targetDistance();
    if(ct.active&&livePos)ct.pos={x:livePos.x,y:livePos.y}; // moving boss: refresh anchor
    if(!pos||!a||goal===null){setReason('centre_tap_no_position');return true;}
    const d=distXY(a.x,a.y,pos.x,pos.y);
    const tapTimedOut=ct.active&&((ct.phase==='in'&&nowMs()-ct.at>=CENTRE_TAP_IN_MS)||(ct.phase==='out'&&nowMs()-ct.at>=CENTRE_TAP_OUT_MS));
    if(r.m?.running?.()===true&&!forceExit&&!tapTimedOut){
      // A native path can stay "running" on a blocked waypoint forever. With
      // the few-ms recoil, one far-ring tick of no progress is already enough
      // to stop it so the radial exit can be issued on the next tick.
      const now=nowMs();
      if(!ct.runAt){ct.runAt=now;ct.runX=a.x;ct.runY=a.y;}
      const moved=isFiniteNum(ct.runX)&&isFiniteNum(ct.runY)?distXY(a.x,a.y,ct.runX,ct.runY):0;
      if(now-ct.runAt>=CENTRE_TAP_STALL_MS&&moved<0.5){
        ST.ownMove=true;try{r.m.stop?.();}finally{ST.ownMove=false;}
        ct.runAt=0;ct.runX=null;ct.runY=null;
        setReason('centre_tap_stalled_native_move_stopped');return true;
      }
      setReason('centre_tap_native_move_in_flight');return true;
    }
    ct.runAt=0;ct.runX=null;ct.runY=null;
    if(!ct.active){
      if(!probe&&ct.doneKey===key){setReason('centre_tap_done');return true;}
      if(!centreTapAllowed(scope)){setReason('centre_tap_gated');return false;}
      if(W.KVPV?.core?.scene?.combat?.forceClaim?.('08-centre-tap',90,'movement')!==true){
        setReason('centre_tap_dispatch_wait');return true;
      }
      try{
        moveAttack()?.beginCenterTap?.(pos,CENTRE_TAP_IN_MS,'08-range-evidence');
        ST.ownMove=true;try{r.m.stop?.();try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'centre_tap_enter',result:'moveTo'});}catch(_){}r.m.moveTo(pos.x,pos.y);}finally{ST.ownMove=false;}
      }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-centre-tap','movement');}
      assignObj(ct,{active:true,phase:'in',key,pos:{x:pos.x,y:pos.y},goal,
        at:nowMs(),taps:(ct.taps||0)+1,probe,
        probeAt:probe?nowMs():ct.probeAt});
      bump('moves');ST.lastMove=nowMs();setReason(probe?'centre_probe_enter':'centre_tap_enter');
      note(probe?'CENTRE-PROBE-ENTER':'CENTRE-TAP-ENTER',{key,distance:fixed2(d),goal});
      return true;
    }
    if(ct.phase==='in'){
      if(forceExit||d<=CENTRE_TAP_RADIUS||nowMs()-ct.at>=CENTRE_TAP_IN_MS){
        if(W.KVPV?.core?.scene?.combat?.forceClaim?.('08-centre-tap-exit',90,'movement')!==true){
          setReason('centre_tap_exit_dispatch_wait');return true;
        }
        try{
          moveAttack()?.beginRingRecovery?.('08-range-evidence');
          // d === 0 means the actor is standing exactly on the core, so the
          // radial direction is the zero vector and the exit waypoint would
          // collapse onto the spot the actor already occupies. Step out along a
          // cycling axis; the next tick has real geometry again. Same bounded
          // fallback the watchdog radial recovery uses.
          let ux=(a.x-pos.x)/(d>1e-6?d:1),uy=(a.y-pos.y)/(d>1e-6?d:1);
          if(zeroVec(ux,uy)){
            const fallback=axisFb();
            ux=fallback[0];uy=fallback[1];
            bump('radialFallbacks');
          }
          const x=pos.x+ux*goal,y=pos.y+uy*goal;
          ST.ownMove=true;try{r.m.stop?.();try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'centre_tap_out',result:'moveTo'});}catch(_){}r.m.moveTo(x,y);}finally{ST.ownMove=false;}
          ST.moveGoal={x,y};bump('moves');ST.lastMove=nowMs();
          assignObj(ct,{phase:'out',at:nowMs(),moveAt:nowMs()});
        }finally{W.KVPV?.core?.scene?.combat?.withdraw?.('08-centre-tap-exit','movement');}
        setReason(ct.probe?'centre_probe_exit':'centre_tap_exit');
        note(ct.probe?'CENTRE-PROBE-EXIT':'CENTRE-TAP-EXIT',{key,distance:fixed2(d),goal});
      }else{
        // Keep walking IN until the core is actually reached. The old 8 ms
        // release turned this into a one-unit nudge, which is why the boss was
        // never re-synced and the client never advanced the wave.
        if(r.m?.running?.()!==true&&nowMs()-numOf(ct.moveAt||0)>=CENTRE_TAP_REISSUE_MS){
          ct.moveAt=nowMs();
          ST.ownMove=true;try{r.m.stop?.();try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'centre_tap_in_reissue',result:'moveTo'});}catch(_){}r.m.moveTo(pos.x,pos.y);}finally{ST.ownMove=false;}
          bump('moves');ST.lastMove=nowMs();
          bump('centreTapReissues');
        }
        setReason('centre_tap_in_progress');
      }
      return true;
    }
    if(ct.phase==='out'){
      if(atFarGoal(d,goal)||nowMs()-ct.at>=CENTRE_TAP_OUT_MS){
        moveAttack()?.endCenterTap?.('08-range-evidence');
        resetRingRecovery();
        const wasProbe=ct.probe===true;
        assignObj(ct,{active:false,phase:'idle',key:null,pos:null,goal:null,doneKey:key,probe:false});
        if(wasProbe){ct.probeAttempts=(ct.probeAttempts||0)+1;ct.probeAt=nowMs();}
        else{
          // The post-boss core tap already touched this wave's centre, so do
          // not start a second shuttle immediately. Keep exactly one bounded
          // probe in reserve: when the next boss of this wave spawns but the
          // native client has not selected it, the cooldown has elapsed and
          // the probe can touch the remembered core once, then return to the
          // ring. The key stays wave-scoped so identity flicker cannot re-arm.
          ct.probeKey=centreProbeKey(scope);
          ct.probeAttempts=0;
          ct.probeAt=nowMs();
        }
        ST.positioning=false;ST.moveGoal=null;setReason(wasProbe?'centre_probe_done':'centre_tap_done');
        note(wasProbe?'CENTRE-PROBE-DONE':'CENTRE-TAP-DONE',{key,distance:fixed2(d)});
      }else{
        // The outbound leg is the "chạy ra xa" half: keep the radial waypoint
        // alive until the actor is back on the band. 09-modes blocks every
        // native waypoint in the three far rings unless ring recovery is armed,
        // so re-arm it for each re-issue - the same whitelist 08's watchdog
        // radial recovery uses.
        if(r.m?.running?.()!==true&&nowMs()-numOf(ct.moveAt||0)>=CENTRE_TAP_REISSUE_MS){
          ct.moveAt=nowMs();
          moveAttack()?.beginRingRecovery?.('08-range-evidence');
          let ux=(a.x-pos.x)/(d>1e-6?d:1),uy=(a.y-pos.y)/(d>1e-6?d:1);
          if(zeroVec(ux,uy)){
            const fallback=axisFb();
            ux=fallback[0];uy=fallback[1];
            bump('radialFallbacks');
          }
          const x=pos.x+ux*goal,y=pos.y+uy*goal;
          ST.ownMove=true;try{r.m.stop?.();try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'08-range-evidence',reason:'centre_tap_out',result:'moveTo'});}catch(_){}r.m.moveTo(x,y);}finally{ST.ownMove=false;}
          ST.moveGoal={x,y};bump('moves');ST.lastMove=nowMs();
          bump('centreTapReissues');
        }
        setReason('centre_tap_out_progress');
      }
      return true;
    }
    return false;
  }


  function stop(reason='user'){
    if(thStopping)return {running:false,reason:strRaw(reason||ST.lastReason),nestedStop:true};
    thStopping=true;
    try{
      localLogCleanup.enabled=false;const ownPositioning=ST.positioning&&ST.moveGoal,r=role();W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING=false;ST.running=false;ST.mode='OFF';if(ST.timer!=null){clearScanTimer(ST.timer);ST.timer=null;}
      // The auto trigger is part of this package: stopping must not leave a timer
      // casting from a dead closure.
      if(autoState.timer!==null){clearTimer(autoState.timer);autoState.timer=null;}
      autoState.on=false;autoState.reason='off';W.__KVPV_SKILL_AUTO_TIMER=null;

      restoreSpeedClips();
      moveAttack()?.endCenterTap?.('08-range-evidence');

      if(ST.c && ST.c.obj?.combat?.__KVPV_GUARD_PARENT===ST.c.fn)__getKVPV5()?.stop?.('Release guarded far-skill hook');

      unbind();unlisten();if(ownPositioning)r.m?.stop?.();ST.moveGoal=null;
      ST.centerTap.active=false;ST.centerTap.phase='idle';ST.centerTap.key=null;ST.centerTap.pos=null;ST.centerTap.probe=false;
      ST.lastReason=reason;return status(false);
    }finally{thStopping=false;}
  }
__esmLocal318=stop;


  

  function report(){
    expire();
    const combat=role().c,cooldown=isFn(combat?.isCooldown)?combat.isCooldown():null;
    const animating=animationPlaying(combat);
    const tuyetHocRows=[];
    for(const rows of [role().s?._rtt,role().s?._wet]){
      if(!isArr(rows))continue;
      for(const row of rows){
        if(lenOf(tuyetHocRows)>=16)break;
        if(!isTuyetHocSkill(numOf(row?.[0])))continue;
        pushTo(tuyetHocRows,{id:numOf(row[0]),readyAt:numOf(row[1]),ready:finiteNum(row[1])&&numOf(row[1])<nowMs()});
      }
    }
    return {
      hitDiagnostics:mergeObj(hitDiagnostics,{rejected:copyObj(hitDiagnostics.rejected),
        recent:copyRows(hitDiagnostics.recent),thRecent:copyRows(hitDiagnostics.thRecent)}),
      foreignDamage:{hits:ST.foreignHits,damage:ST.foreignDamage,byId:copyById(ST.foreignById),
        note:'Our own damage from sources the selector cannot offer (learned off-row skills, marker-0 procs, mount line). Counted for reporting only: never calibRow, thMeasured or mixed. Off-row skills cannot be scheduled: the native combat component only dispatches what selectSkill() chose, and it never offers an id outside _rtt/_wet (measured: native_selector_cannot_offer_2016).'},
      zeroDamage:{byId:copyObj(ST.zeroById),unconfirmedById:copyObj(ST.unconfirmedById),
        note:'Both counters share one reset boundary (target change), so they are read as a pair. byId[id]>0 means the cast reached the server and missed; unconfirmedById[id]>byId[id] means that many casts were never processed at all.'},
      thHitGap:{gapsMs:gapsMs(),count:lenOf(ST.thHitAt),attemptBudget:thAttemptBudget(),seen:ST.thSeen,landed:ST.thLanded,
        note:'gapsMs is between damage numbers, not casts: one Tuyet Hoc cast can land the normal number plus the huixin/shens components 0..400 ms apart, so a 0-1 ms gap is one cast. seen/landed count casts only (expired vs uniquely matched); landed is independent of tqFive, so attemptBudget survives flag flips and stage changes.'},
      nativeCombat:{
        dispatch:{observed:!!dispatch.actor,calls:dispatch.calls,signals:dispatch.signals,silent:dispatch.silent,silentStreak:dispatch.silentStreak,silentStreakMax:dispatch.silentStreakMax,recent:copyList(dispatch.recent)},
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
        enabled:burst.enabled,experimental:true,minBatchGapMs:maxNum(100,CFG.scanMs),maxSkillsPerBatch:8,
        resultWaitScope:'per_skill',nativeRows:tuyetHocRows,lastPass:burst.lastPass?mergeObj(burst.lastPass,{readyIds:burst.lastPass.readyIds?copyList(burst.lastPass.readyIds):undefined,attempted:burst.lastPass.attempted?copyList(burst.lastPass.attempted):undefined,selectorRejected:burst.lastPass.selectorRejected?copyList(burst.lastPass.selectorRejected):undefined,confirmed:burst.lastPass.confirmed?copyList(burst.lastPass.confirmed):undefined}):null,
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


  

  function setDistance(value){const far=farRingBoss(),melee=far&&farStandoffOff(),d=far?(melee?FAR_MELEE_GOAL:farGoalForCurrent()):numOf(value);if(!isFiniteNum(d)||d<=(melee?0:280)||d>600)throwErr('Distance must be in (280,600]');

    __getKVPV7()?.setTrialRange?.(far&&!melee?d+TQ_CAST_BAND:far?farRingMax():d+10);CFG.goal=d;CFG.min=far?farRingMin():d===300?295:d>300?300:280;CFG.max=far?farRingMax():d+10;

    ST.lastMove=-Infinity;ST.moveGoal=null;ST.positioning=true;if(ST.running)tick();return status(false);}
__esmLocal325=setDistance;


  

  function performance(){const p=metrics?.report()??null;tableConsole(p?.current?.skills??[]);logConsole(TAG,p);return p;}
__esmLocal326=performance;

  function bossInfo(show=true){
    const read=__captureESMFunction((__esmLocal328=(fn=>{try{return fn()??null;}catch{return null;}})),"read");
    const snapshot=__captureESMFunction((__esmLocal329=(value=>read(__captureESMFunction((__esmLocal330=(()=>jsonParse(jsonStr(value)))),"")))),"snapshot");
    const raw=row=>{if(!isArr(row))return null;
      const out=[],n=minNum(lenOf(row),24);
      for(let j=0;j<n;j++){const v=row[j];
        pushTo(out,isPrimitive(v)?v:null);}
      return out;};
    const r=read(__captureESMFunction((__esmLocal333=(()=>role())),"")),boss=r?.c?.target,bossId=identity(boss),occ=numOf(prop(boss,'occ'));
    const nativeBoss=read(__captureESMFunction((__esmLocal334=(()=>occCfgIns()?.isBoss?.(occ))),""));
    if(!boss||boss.isValid===false||!bossId||numOf(prop(boss,'type'))!==1||!hasId([true,1],nativeBoss)){
      const result={at:nowMs(),available:false,reason:'no_selected_native_boss'};
      if(show)logConsole('[Boss]',result);return result;
    }
    const cfg=read(__captureESMFunction((__esmLocal335=(()=>occCfgIns()?.getCfgById?.(occ))),""));
    const bc=read(__captureESMFunction((__esmLocal336=(()=>boss.getComponent?.(Combat))),"")),selector=read(__captureESMFunction((__esmLocal337=(()=>boss.getComponent?.(Skill))),""));
    const cast=read(__captureESMFunction((__esmLocal338=(()=>__getKVPV12()?.status?.(false))),"")),impact=read(__captureESMFunction((__esmLocal339=(()=>__getKVPV11()?.status?.(false))),""));
    const castModel=strRaw(cast?.bossId??'')===bossId?cast:null;
    const impactModel=strRaw(impact?.selectedBoss??'')===bossId?impact:null;
    const rows=headList(concatRows(selector?._rtt,selector?._wet),64);
    const trained=isArr(castModel?.trained)?castModel.trained:[];
    const ids=[];{const seen=newSet();
      const add=id=>{if(isSafeInt(id)&&id>0&&!hasIn(seen,id)&&lenOf(ids)<32){addToSet(seen,id);pushTo(ids,id);}};
      for(const row of rows)add(numOf(row?.[0]));
      for(const row of trained)add(numOf(row.skillId));
      add(numOf(castModel?.pending?.skillId));}
    const skills=[];
    for(const skillId of ids){
      const live=read(()=>bc?._mvt?.(skillId)),fallback=live?null:read(()=>skillCfgIns()?.getCfgBySkillIdAndLv?.(skillId,1)),config=live??fallback;
      const nativeRows=[];for(const row of rows)if(numOf(row?.[0])===skillId)pushTo(nativeRows,raw(row));
      let trainedRow=null;for(const row of trained)if(numOf(row.skillId)===skillId){trainedRow=row;break;}
      pushTo(skills,{skillId,name:isStr(config?.[2])?config[2]:null,configSource:live?'boss_native_config':fallback?'level_1_fallback_not_confirmed_boss_level':'unavailable',nativeRows,configRaw:raw(config),observedCastToDamageMs:snapshot(trainedRow?.castToImpactMs??[])});}
    const hp=snapshot(prop(boss,'hp')),hpNow=isArr(hp)?numOf(hp[0]):NaN,hpMax=isArr(hp)?numOf(hp[1]):NaN;
    const result=snapshot({version:1,at:nowMs(),available:true,actor:actorId,bossId,occ,name:prop(boss,'name'),scene:scene(),hp,hpPct:isFiniteNum(hpNow)&&isFiniteNum(hpMax)&&hpMax>0?100*hpNow/hpMax:null,distance:radius(r.a,boss),nativeBossRange:finiteNum(cfg?.[3])&&numOf(cfg?.[3])>0?numOf(cfg[3]):null,bossConfigRaw:raw(cfg),bossAnimationPlaying:read(__captureESMFunction((__esmLocal348=(()=>bc?._jh?.isPlaying)),"")),skills,existingCastModel:castModel,existingImpactModel:impactModel,limits:'Read-only snapshot using existing observations. No new timers or combat hooks. Configured range is not a guaranteed dodge boundary; static config is not cast windup. Missing skills/signals remain unknown.'});
    if(show){tableConsole([{name:result.name,bossId,occ,hpPct:result.hpPct,distance:result.distance,nativeBossRange:result.nativeBossRange}]);tableConsole(result.skills);logConsole('[Boss]',result);}return result;
  }
__esmLocal327=bossInfo;

  function dps(show=true){const p=metrics?.report()??null;
    if(p){const boss=bossInfo(false);p.bossInfo=boss;p.skill1008=skill1008Info(false);
      p.bossMatchesEncounter=!!boss.available&&strRaw(p.current?.bossId??'')===boss.bossId;}
    if(show){if(p?.current){
      const groupRows=[];for(const group in p.current.groups)pushTo(groupRows,{group,...p.current.groups[group]});
      tableConsole(groupRows);
      const skillRows=[];for(const r of p.current.skills)pushTo(skillRows,{id:r.id,group:r.group,hits:r.hits,matchedDamage:r.matchedDamage,matchedDps:r.matchedDps,rolling10sMatchedDps:r.rolling10sMatchedDps,averageMatchedDamage:r.averageMatchedDamage,animationWaitMs:r.animationWaitMs,animationWaitAverageMs:r.animationWaitAverageMs,animationWaitMaxMs:r.animationWaitMaxMs,unconfirmed:r.unconfirmed});
      tableConsole(skillRows);}
      logConsole('[DPS matched]',p);}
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


  function setBasicPace(value=1){if(value===null){mixed.basicPaceMs=null;clearMap(mixed.ready);return {enabled:false};}

    const n=numOf(value);if(!isFiniteNum(n)||n<0||n>1000)throwErr('Basic client wait must be 0..1000 ms');

    mixed.basicPaceMs=n;clearMap(mixed.ready);return {enabled:true,clientWaitMs:n,nativeAnimationGate:true};}
__esmLocal355=setBasicPace;

  // Basic ask cadence and the refused-cast backoff. askMs only removes our own
  // delay before the next ask; native cooldown/animation/server still gate the
  // cast. holdMs is how long a refused basic sits out before it is offered
  // again, and it is 0 (off) by default; setBasicRetry({holdMs:1000}) opts in.
  function setBasicRetry(config={}){
    if(!isObj(config)||isArr(config))throwErr('Basic retry config must be an object');
    if(config.askMs!==undefined){
      const n=numOf(config.askMs);
      if(!isFiniteNum(n)||n<1||n>5000)throwErr('Basic ask gap must be 1..5000 ms');
      CFG.basicAskMs=n;
    }
    if(config.holdMs!==undefined){
      const n=numOf(config.holdMs);
      if(!isFiniteNum(n)||n<0||n>60000)throwErr('Basic retry hold must be 0..60000 ms');
      CFG.basicRetryMs=n;if(n===0)clearMap(basicRetry.hold);
    }
    // Cap on the Tuyet Hoc pose wait. 0 disables the wait entirely (the old
    // 400ms thHold still applies); the native cooldown gate is never touched.
    if(config.animMaxMs!==undefined){
      const n=numOf(config.animMaxMs);
      if(!isFiniteNum(n)||n<0||n>10000)throwErr('TH animation wait cap must be 0..10000 ms');
      CFG.thAnimMaxMs=n;if(n===0)thAnimClear();
    }
    return {askMs:CFG.basicAskMs,holdMs:CFG.basicRetryMs,animMaxMs:CFG.thAnimMaxMs,fails:basicRetry.fails,skips:basicRetry.skips,held:heldIds(),nativeCooldownPreserved:true};
  }

  // How long a momentarily missing target may hold the session open before the
  // controller tears it down. 0 restores the old first-tick teardown.
  function setTargetGrace(ms=1500){
    const n=numOf(ms);
    if(!isFiniteNum(n)||n<0||n>10000)throwErr('Target grace must be 0..10000 ms');
    CFG.targetGraceMs=n;if(n===0){ST.targetLostAt=0;ST.graceUntil=0;}
    return {graceMs:CFG.targetGraceMs,hits:ST.targetGraceHits};
  }

  // How often the strongest measured basic takes the head of the basic walk.
  // 1 = every ask (damage-max), N = one slot in N, 0 = plain round-robin.
  // basicFairEvery reserves one ask in N for the second-ranked basic, so the
  // rotation never collapses onto a single skill.
  function setBasicBias(every=1){
    const n=numOf(every);
    if(!isFiniteNum(n)||n<0||n>20||!isInt(n))throwErr('Basic bias must be an integer 0..20');
    CFG.basicBiasEvery=n;ST.basicBiasSlot=0;
    return {biasEvery:CFG.basicBiasEvery,fairEvery:CFG.basicFairEvery,biasedPicks:num0(ST.dominantBasicPicks),roundRobin:n===0};
  }
  function setBasicFair(every=6){
    const n=numOf(every);
    if(!isFiniteNum(n)||n<0||n>64||!isInt(n))throwErr('Basic fair slot must be an integer 0..64');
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
    const n=numOf(ms);
    if(!isFiniteNum(n)||n<0||n>500||!isInt(n))throwErr('Ask dedupe must be an integer 0..500');
    CFG.askDedupeMs=n;
    return {askDedupeMs:CFG.askDedupeMs};
  }



  function setAfterTHWait(value=1){if(!isFiniteNum(value)||value<0||value>1000)throwErr('TH wait must be 0..1000 ms');CFG.afterTHWaitMs=value;return value;}
__esmLocal357=setAfterTHWait;

  function setTianQuanTHPace(value=10){const n=numOf(value);if(!isFiniteNum(n)||n<1||n>1000)throwErr('TH pace must be 1..1000 ms');CFG.tqThPaceMs=n;return {paceMs:n,nativeCooldownPreserved:true};}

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
  function setFarAskGap(value=30){const n=numOf(value);
    if(!isFiniteNum(n)||n<8||n>5000)throwErr('Far-ring ask gap must be 8..5000 ms');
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
    return {enabled:hitRotate.enabled,phase:hitRotate.phase,basicAt:hitRotate.basicAt,blockSize:lenOf(basicRotation()),hits:hitRotate.hits,switches:hitRotate.switches,thCasts:hitRotate.thCasts,basicCasts:hitRotate.basicCasts,fallbacks:hitRotate.fallbacks};
  }

  // Re-enable only for a deliberate cooldown-compression experiment. Off keeps
  // the client's own due timestamp for every basic row.
  function setCooldownForce(enabled=false){
    cooldownForce.enabled=enabled===true;
    clearMap(mixed.ready);
    return {enabled:cooldownForce.enabled,basicTrial:cooldownForce.enabled&&(tqFive?.active()||mixed.enabled)&&(tqFive?.active()?tqFive.wait():mixed.basicPaceMs)!==null,nativeCooldown:true};
  }




  function releaseOutsideScope(){if((__getKVPV4()??__getKVPV17())?.inside?.()!==false)return false;

    if(!ST.s&&!ST.c&&!ST.target&&!lenOf(ST.movement))return true;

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
      pushTo(rows,{reason,ms,pct:elapsedMs>0?fixed1(ms/elapsedMs*100):null});}
    sortBy(rows,(a,b)=>b.ms-a.ms);
    const relevant=current?.skills??[],basic=[],th=[];
    for(const r of relevant){if(r.group==='basic')pushTo(basic,r);
      else if(r.group==='tuyetHoc')pushTo(th,r);}
    const groupInfo=rows=>{
      let casts=0,directHits=0,unconfirmed=0,directDamage=0;
      for(const r of rows){casts+=r.attempts;directHits+=r.hits;unconfirmed+=r.unconfirmed;directDamage+=r.matchedDamage;}
      return {casts,directHits,unconfirmed,directDamage};
    };
    const recommendations=[];
    const spent=__captureESMFunction((__esmLocal373=(key=>numOf(states[key]||0))),"spent");
    if(spent('positioning')>0.2*numOf(elapsedMs||0))
      pushTo(recommendations,'Positioning is costly: inspect moving Boss/orbit/retries before changing damage rotation.');
    if(spent('waiting_native_animation')>0.2*numOf(elapsedMs||0))
      pushTo(recommendations,'Native animation gate dominates: inspect animationWaitMs, never assume client visual speed reduces server cooldown.');
    if(spent('native_cooldown')+spent('waiting_native_cooldown')>0.2*numOf(elapsedMs||0))
      pushTo(recommendations,'Native cooldown dominates: prioritize higher confirmed damage on ready skills; 1ms polling cannot shorten server cooldown.');
    if(spent('skill_readiness')+spent('waiting_ready_tuyet_hoc')>0.2*numOf(elapsedMs||0))
      pushTo(recommendations,'Skill readiness dominates: inspect verified TH range and client/native pending casts.');
    if(pilot.phase==='chosen')
      recommendations.push('Boss HP A/B selected '+pilot.selectedMode+'; improvement is observed, not guaranteed on the next Boss.');
    if(!lenOf(recommendations))
      pushTo(recommendations,'Need more confirmed Boss-HP and cast-hit observations before choosing a safe acceleration.');
    const out={stage:numOr(tqModel()?.curLv,null),scope:scopeStatus()?.kind??null,
      distance:radius(role().a,role().c?.target),configuredBossRange:bossRange(),
      elapsedMs,topTimeCosts:headList(rows,8),directMatchedDps:current?.summary?.matchedDps??null,
      rolling10sMatchedDps:current?.summary?.rolling10sMatchedDps??null,
      skillGroups:{basic:groupInfo(basic),tuyetHoc:groupInfo(th)},
      dpsPilot:pilot,recommendations,
      warning:'Client matched-hit DPS omits some damage sources; Boss HP drops can include companions/other players. No server speed guarantee.'};
    if(show){tableConsole(out.topTimeCosts);tableConsole(out.skillGroups);logConsole('[La Phong 4100]',out);}return out;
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
    if(!isInt(windowMs)||windowMs<100||windowMs>2000)throwErr('TH gap window must be 100..2000ms');
    thGap.enabled=!!enabled;thGap.windowMs=windowMs;if(!thGap.enabled)resetThGap();
    return {enabled:thGap.enabled,windowMs:thGap.windowMs,nativeReadyOnly:true,perTHLimit:1};
  }
__esmLocal378=setTianQuanTHGapBasics;

  function setTianQuanTuyetHocVisualSpeed(factor=99){
    if(!hasId([1,9,30,99,99999],factor))throwErr('TH visual speed must be 1, 9, 30, 99 or 99999');
    CFG.tqTuyetHocVisualSpeed=factor;
    if(factor===1)restoreSpeedClips();
  }
__esmLocal379=setTianQuanTuyetHocVisualSpeed;

  function setTianQuanBasicVisualSpeed(factor=1){
    if(!hasId([1,9,30,99,9999,99999],factor))throwErr('TQ basic visual speed must be 1, 9, 30, 99, 9999 or 99999');
    CFG.tqBasicVisualSpeed=factor;
    if(factor===1)restoreSpeedClips();
  }
__esmLocal380=setTianQuanBasicVisualSpeed;

  function setTianQuanVisualSpeed(factor=9999){
    if(!hasId([1,9,30,99,9999,99999],factor))throwErr('Unsupported visual speed');
    if(factor===9999||factor===99999){
      CFG.tqTuyetHocVisualSpeed=factor;
    }else setTianQuanTuyetHocVisualSpeed(factor);
    setTianQuanBasicVisualSpeed(factor);
  }
__esmLocal381=setTianQuanVisualSpeed;

  function setBasicAnimationSpeed(factor=1){CFG.basicAnimationSpeed=factor;return {factor};}
__esmLocal382=setBasicAnimationSpeed;


  function setTianQuanFiveBasics(enabled=true,wait=10,skillIds=null){if(!tqFive)return {enabled:false,available:false,reason:'five_basics_profile_not_loaded'};const out=tqFive.configure(enabled,wait,skillIds);clearMap(mixed.ready);mixed.rotationCursor=0;if(ST.timer!==null)restartScanTimer();return out;}
__esmLocal383=setTianQuanFiveBasics;

  function setTianQuanTuyetHoc(enabled=true){if(!tqFive)return {enabled:false,available:false,reason:'five_basics_profile_not_loaded'};return tqFive.setTuyetHoc(enabled);}
__esmLocal386=setTianQuanTuyetHoc;

  function confirmedSkillCount(){let n=0;const occ=stageOcc();
    for(const x of skillNames())if(verified(occ,x.id))n++;return n;}
  /* ---- [10] API công khai ---- */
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
      lastBossPos:ST.lastBossPos?copyObj(ST.lastBossPos):null}),setDistance,repairPolling,recoverFarRing,sync:tick,export:__captureESMFunction((__esmLocal394=(()=>jsonStr(report(),null,2))),"export"),history:__captureESMFunction((__esmLocal395=(()=>copyList(ST.history))),"history")};

  ensureScanMates();
  W.KVPV_SKILL_PACKAGE_PLAYER=api;

  console?.info?.(TAG,'READY/OFF. START: KVPV_MODE.start("BOSS_SKILL_SCAN") then KVPV_MODE.start("BOSS_SKILL")');

})),""))();


}
export {getKVPV_SKILL_PACKAGE_PLAYER} from '../api.mjs';
export {getKVPV_TQ_BASIC_PROFILE} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=freezeObj({
  get KVPV_SKILL_PACKAGE_PLAYER(){return globalGet('KVPV_SKILL_PACKAGE_PLAYER');},
  get KVPV_TQ_BASIC_PROFILE(){return globalGet('KVPV_TQ_BASIC_PROFILE');},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalGet('KVPV_TQ_SINGLE_STRONGEST_TH');},
});