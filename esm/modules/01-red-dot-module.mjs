/* ===== KVPV SRC =====
 * Chỗ duy nhất bấm chấm đỏ. register(id) ghi đè catalog và gắn handler. Chỉ chạy khi đúng id đang đỏ, đúng actor, không halt.
 * Mỗi handler một pending. Gửi một lượt, chờ server ACK, hết giờ thì không gửi lại cùng trạng thái. Không mua và không tiêu KNB.
 * Quét mỗi 10 giây. Red dot có handler mặc định bật. Tăng cấp Thần Binh, Thời Trang, Linh Tí, Linh Dực, Phi Phong và Bồi Dưỡng Linh Thú, Ngự Thú tắt cứng (levelUpOff): cả ảo hóa/phụ hồn/tiến cấp, catalog-only, không handler nào chạy.
 *
 * Bảy hệ no-touch (Thần Binh, Thời Trang, Linh Dực, Linh Tí, Phi Phong,
 * bồi dưỡng Linh Thú, bồi dưỡng Ngự Thú): handler cũ (runLinhThu/runMount/
 * phụ hồn 27/33/148/155/646, ảo hóa) còn trong file nhưng levelUpOff +
 * register() bỏ handler, catalog-only, không bao giờ dispatch.
 * 646 là Phi Phong, không phải Thần Binh.
 * Pháp Thuật 19: addSkillLevelOfAll khi còn skill dưới max và đủ tiền chi phí gốc.
 * Pháp Bảo 14: TXio [0] khi Pháp Bảo đã kích hoạt, chưa max, đủ mảnh.
 * 20 Tiên Thể rfSoul theo bậc thấp. 167 Tiên Đơn oneKUseXD theo nhóm và hạn ngày.
 * Ma Thần 657 Huyết Mạch: SpiritEquipBloodLineage khi còn cấp kế và đủ vật phẩm.
 * Ma Thần 656 Phệ Hồn: chờ Hồn Lực server rồi SpiritEquipOneKeySoulEatingUP.
 * SVIP 325: getSvipAward / getSvipDayAward từng mốc, không nạp.
 * Tầm Bảo miễn phí: chấm đỏ chỉ nhận diện thay đổi; opcode TWeX [type, 0, false, false] (1 lượt)
 * được gọi theo trạng thái model isFirst(type) && isFcOpenByType(type), chờ xbRep:
 *   265 Tiên Duyên/9, 266 Thánh Tôn/10, 267 Quái Bàn/11, 680 Thánh Trang/15.
 *   Không dùng chìa, không quay 100, không tiêu tiền.
 * Biến Thân: 234 nâng cấp, 230-233 ảo hóa loại 4/3/5/6, 235 kỹ năng. Lôi Đình 238 ThunderEquipUpgrade(id, pos). Hạng 239 không đăng ký.
 * Việc ngày và phúc lợi khác cũng đăng ký tại đây, mỗi id một RPC đã kiểm: 141 Kỳ Ngộ, 53 EXP nhóm map 2091,
 *   825 Chúa Tể Thiên Mộ tối đa 2 lượt, 21 Tiên Vị getTaskAward, 606 thẻ tuần khi đã có thưởng tích lũy,
 *   375-385 Tiên Duyên nhiệm vụ và nhẫn, 387-388 Phúc Oa bồi dưỡng và cho ăn bằng vật phẩm đang có,
 *   370-372 Cửu Tiêu Lệnh quà miễn phí, 321 cuối tuần, 257 điểm danh ngày, 259 quà online,
 *   57 Treo Máy Hằng Yêu getXiangyaoReward, 15/16/156 Luyện Khí, 119/195/850 dung luyện, 48/49 ghép,
 *   2 dùng đạo cụ an toàn, 46/159 Cổ Bảo, 682 Boss Ma Thần tầng cao nhất bằng thể lực miễn phí rồi giao đội cho 47-boss-team.
 * Nhận thưởng miễn phí đã kiểm chứng từ client: 1052 Tháp Ma (TbEW), 256 Đăng nhập 7 ngày (TqKP),
 *   875/908 Cây Tiền (Trwf/TmGG), 956/957/958 Hoạt động tuần (TMUT/TuNU/TafP), 899 Tháp Thiên (TuNm),
 *   1492 quà cấp Lật Thẻ (TXhU), 1493 quà Parkour (TzbR), nhiệm vụ điểm sự kiện (Tznq),
 *   320 quà mốc (Tmee), 288-296 quà loại hiện tại (Tqjm). Chỉ nhận khi state native báo claimable,
 *   so sánh snapshot trước/sau để xác nhận server, hết giờ thì khóa cùng trạng thái, không mua/KNB.
 * 56-free-treasure.js không được gửi lượt quay. Đường UI cha/con nằm ở 44-red-navigator.js.
 *
 * MỤC LỤC (theo tên hàm, không phụ thuộc số dòng):
 *   - Trạng thái S, redCatalog, redBus (publishRedChange), unknownRedSnapshot, Singularity learner
 *   - runtimeHealth + watchdog, pluginList / syncPluginMappings, inspectRed, refresh*RedDots, Thanh Vân meditation
 *   - handlersFor / catalogView / blockingRedIds, hàng chờ retry (blocked*), cổng ngữ cảnh (safeContext / svipContext)
 *   - Handler theo hoạt động: Tiên Phủ (xianfu* / expedition* / quanHung*), ảo ảnh vũ khí & ngoại hình,
 *     kho báu / phúc lợi tuần / Cửu Tiêu / điểm danh / quà đăng nhập, Cổ Bảo / Thiên Kiếp, hôn nhân / con cái,
 *     Phúc Oa, free claim + lễ hội + quà online, thư (mail), Tiên Thể / Tiên Đan / hồn khí / rune / biến thân,
 *     Ngự Thú / Linh Thú, chiến trường / Tomb boss / trang bị / hồn thạch, dùng vật phẩm, ACK luyện đồ + ghép,
 *     Thần Thú / Ma Thần / kỹ năng nhanh / pháp bảo / SVIP
 *   - Điều phối: runExpGroup, hàng chờ ưu tiên, tickPending, tick, stop/start/register, syncBuiltInHandlers
 *   - Adventure (runAdventure / adventureTick / adventureStatus), báo cáo (redDots, remainingWork)
 */
import {
  getKVPV_ADVENTURE as __getKVPV0, getKVPV_BOSS_TEAM as __getKVPV1, getKVPV_CONFIRM_POPUPS as __getKVPV2, getKVPV_DAILY as __getKVPV3,
  getKVPV_DAILY_TRIAL as __getKVPV4, getKVPV_ENTRY_POLICY as __getKVPV5, getKVPV_EVENT_PRIORITY as __getKVPV6, getKVPV_MAIN_SOLO as __getKVPV7,
  getKVPV_RED_DOT_MODULE as __getKVPV9, getKVPV_RED_DOT_TASKS as __getKVPV10, getKVPV_RED_NAVIGATOR as __getKVPV11, getKVPV_TEAM_COORDINATOR as __getKVPV12,
  getKVPV_TIEN_TON_AUTO as __getKVPV13, getKVPV_V1 as __getKVPV14, getKVPV_V8 as __getKVPV15, getKVPV_V864 as __getKVPV16,
  getKVPV_V871 as __getKVPV17
} from '../api.mjs';
export function call_KVPV_ADVENTURE_sync(...args) { const target = globalThis["KVPV_ADVENTURE"]; const fn = globalThis["KVPV_ADVENTURE"]?.["sync"]; if (typeof fn !== 'function') throw Error("KVPV_ADVENTURE.sync is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_ADVENTURE_stop(...args) { const target = globalThis["KVPV_ADVENTURE"]; const fn = globalThis["KVPV_ADVENTURE"]?.["stop"]; if (typeof fn !== 'function') throw Error("KVPV_ADVENTURE.stop is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_ADVENTURE_status(...args) { const target = globalThis["KVPV_ADVENTURE"]; const fn = globalThis["KVPV_ADVENTURE"]?.["status"]; if (typeof fn !== 'function') throw Error("KVPV_ADVENTURE.status is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_ADVENTURE__handoff(...args) { const target = globalThis["KVPV_ADVENTURE"]; const fn = globalThis["KVPV_ADVENTURE"]?.["_handoff"]; if (typeof fn !== 'function') throw Error("KVPV_ADVENTURE._handoff is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_start(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["start"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.start is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_stop(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["stop"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.stop is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_sync(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["sync"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.sync is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_register(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["register"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.register is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_blockingRedIds(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["blockingRedIds"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.blockingRedIds is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_blocksProgression(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["blocksProgression"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.blocksProgression is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_ownsProgression(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["ownsProgression"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.ownsProgression is not available"); return Reflect.apply(fn, target, args); }
export function call_KVPV_RED_DOT_MODULE_status(...args) { const target = globalThis["KVPV_RED_DOT_MODULE"]; const fn = globalThis["KVPV_RED_DOT_MODULE"]?.["status"]; if (typeof fn !== 'function') throw Error("KVPV_RED_DOT_MODULE.status is not available"); return Reflect.apply(fn, target, args); }
function __captureESMFunction(fn, name) {
  if (fn.name !== name) Object.defineProperty(fn, "name", { value: name, configurable: true });
  return fn;
}
function __captureESMMethod(receiver, key, kind) {
  let owner = receiver;
  while (owner !== null && (typeof owner === "object" || typeof owner === "function") && !Object.prototype.hasOwnProperty.call(owner, key)) owner = Object.getPrototypeOf(owner);
  if (owner === null) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(owner, key);
  return kind === "get" ? descriptor.get : kind === "set" ? descriptor.set : descriptor.value;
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
let __esmLocal323;
let __esmLocal324;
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
let __esmLocal353;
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
let __esmLocal387;
let __esmLocal388;
let __esmLocal389;
let __esmLocal390;
let __esmLocal391;
let __esmLocal392;
let __esmLocal393;
let __esmLocal394;
let __esmLocal395;
let __esmLocal396;
let __esmLocal397;
let __esmLocal398;
let __esmLocal399;
let __esmLocal400;
let __esmLocal401;
let __esmLocal402;
let __esmLocal403;
let __esmLocal404;
let __esmLocal405;
let __esmLocal406;
let __esmLocal407;
let __esmLocal408;
let __esmLocal409;
let __esmLocal410;
let __esmLocal411;
let __esmLocal412;
let __esmLocal413;
let __esmLocal414;
let __esmLocal415;
let __esmLocal416;
let __esmLocal417;
let __esmLocal418;
let __esmLocal419;
let __esmLocal420;
let __esmLocal421;
let __esmLocal422;
let __esmLocal423;
let __esmLocal424;
let __esmLocal425;
let __esmLocal426;
let __esmLocal427;
let __esmLocal428;
let __esmLocal429;
let __esmLocal430;
let __esmLocal431;
let __esmLocal432;
let __esmLocal433;
let __esmLocal434;
let __esmLocal435;
let __esmLocal436;
let __esmLocal437;
let __esmLocal438;
let __esmLocal439;
let __esmLocal440;
let __esmLocal441;
let __esmLocal442;
let __esmLocal443;
let __esmLocal444;
let __esmLocal445;
let __esmLocal446;
let __esmLocal447;
let __esmLocal448;
let __esmLocal449;
let __esmLocal450;
let __esmLocal451;
let __esmLocal452;
let __esmLocal453;
let __esmLocal454;
let __esmLocal455;
let __esmLocal456;
let __esmLocal457;
let __esmLocal458;
let __esmLocal459;
let __esmLocal460;
let __esmLocal461;
let __esmLocal462;
let __esmLocal463;
let __esmLocal464;
let __esmLocal465;
let __esmLocal466;
let __esmLocal467;
let __esmLocal468;
let __esmLocal469;
let __esmLocal470;
let __esmLocal471;
let __esmLocal472;
let __esmLocal473;
let __esmLocal474;
let __esmLocal475;
let __esmLocal476;
let __esmLocal477;
let __esmLocal478;
let __esmLocal479;
let __esmLocal480;
let __esmLocal481;
let __esmLocal482;
let __esmLocal483;
let __esmLocal484;
let __esmLocal485;
let __esmLocal486;
let __esmLocal487;
let __esmLocal488;
let __esmLocal489;
let __esmLocal490;
let __esmLocal491;
let __esmLocal492;
let __esmLocal493;
let __esmLocal494;
let __esmLocal495;
let __esmLocal496;
let __esmLocal497;
let __esmLocal498;
let __esmLocal499;
let __esmLocal500;
let __esmLocal501;
let __esmLocal502;
let __esmLocal503;
let __esmLocal504;
let __esmLocal505;
let __esmLocal506;
let __esmLocal507;
let __esmLocal508;
let __esmLocal509;
let __esmLocal510;
let __esmLocal511;
let __esmLocal512;
let __esmLocal513;
let __esmLocal514;
let __esmLocal515;
let __esmLocal516;
let __esmLocal517;
let __esmLocal518;
let __esmLocal519;
let __esmLocal520;
let __esmLocal521;
let __esmLocal522;
let __esmLocal523;
let __esmLocal524;
let __esmLocal525;
let __esmLocal526;
let __esmLocal527;
let __esmLocal528;
let __esmLocal529;
let __esmLocal530;
let __esmLocal531;
let __esmLocal532;
let __esmLocal533;
let __esmLocal534;
let __esmLocal535;
let __esmLocal536;
let __esmLocal537;
let __esmLocal538;
let __esmLocal539;
let __esmLocal540;
let __esmLocal541;
let __esmLocal542;
let __esmLocal543;
let __esmLocal544;
export { __esmLocal0 as local_anonymous_1_1_0 };
export { __esmLocal1 as local_anonymous_40_57_1 };
export { __esmLocal2 as local_syncPluginMappings_2 };
export { __esmLocal3 as local_svipModel_3 };
export { __esmLocal4 as local_svipRpc_4 };
export { __esmLocal5 as local_inspectRed_5 };
export { __esmLocal6 as local_anonymous_233_63_6 };
export { __esmLocal7 as local_refreshCloakRedDots_7 };
export { __esmLocal8 as local_refreshThanhVanRedDots_8 };
export { __esmLocal9 as local_thanhVanMeditationState_9 };
export { __esmLocal10 as local_runThanhVanMeditation_10 };
export { __esmLocal11 as local_handlersFor_11 };
export { __esmLocal12 as local_catalogView_12 };
export { __esmLocal13 as local_anonymous_330_28_13 };
export { __esmLocal14 as local_blockingRedIds_14 };
export { __esmLocal15 as local_anonymous_338_39_15 };
export { __esmLocal16 as local_anonymous_360_53_16 };
export { __esmLocal17 as local_anonymous_425_23_17 };
export { __esmLocal18 as local_svipProbe_18 };
export { __esmLocal19 as local_owned_19 };
export { __esmLocal20 as local_svipContext_20 };
export { __esmLocal21 as local_xianfuModel_21 };
export { __esmLocal22 as local_xianfuRpc_22 };
export { __esmLocal23 as local_xianfuBuild_23 };
export { __esmLocal24 as local_xianfuWatch_24 };
export { __esmLocal25 as local_ackOk_25 };
export { __esmLocal26 as local_ackErr_26 };
export { __esmLocal27 as local_xianfuSig_27 };
export { __esmLocal28 as local_anonymous_459_35_28 };
export { __esmLocal29 as local_xianfuRefresh_29 };
export { __esmLocal30 as local_anonymous_465_24_30 };
export { __esmLocal31 as local_xianfuRecipeState_31 };
export { __esmLocal32 as local_anonymous_481_27_32 };
export { __esmLocal33 as local_xianfuHandbookState_33 };
export { __esmLocal34 as local_anonymous_512_53_34 };
export { __esmLocal35 as local_anonymous_512_91_35 };
export { __esmLocal36 as local_xianfuTaskSnapshot_36 };
export { __esmLocal37 as local_anonymous_527_49_37 };
export { __esmLocal38 as local_anonymous_529_45_38 };
export { __esmLocal39 as local_anonymous_531_20_39 };
export { __esmLocal40 as local_xianweiSnapshot_40 };
export { __esmLocal41 as local_anonymous_536_33_41 };
export { __esmLocal42 as local_anonymous_536_138_42 };
export { __esmLocal43 as local_anonymous_537_72_43 };
export { __esmLocal44 as local_runXianwei_44 };
export { __esmLocal45 as local_xianfuAppearanceModel_45 };
export { __esmLocal46 as local_xianfuAppearanceRpc_46 };
export { __esmLocal47 as local_xianfuAppearanceBag_47 };
export { __esmLocal48 as local_xianfuAppearanceCount_48 };
export { __esmLocal49 as local_xianfuAppearanceState_49 };
export { __esmLocal50 as local_anonymous_568_170_50 };
export { __esmLocal51 as local_anonymous_574_155_51 };
export { __esmLocal52 as local_anonymous_574_262_52 };
export { __esmLocal53 as local_anonymous_580_160_53 };
export { __esmLocal54 as local_anonymous_580_292_54 };
export { __esmLocal55 as local_anonymous_586_153_55 };
export { __esmLocal56 as local_runXianfuAppearance_56 };
export { __esmLocal57 as local_action_57 };
export { __esmLocal58 as local_action_58 };
export { __esmLocal59 as local_action_59 };
export { __esmLocal60 as local_action_60 };
export { __esmLocal61 as local_action_61 };
export { __esmLocal62 as local_weaponIllusionState_62 };
export { __esmLocal63 as local_anonymous_626_55_63 };
export { __esmLocal64 as local_anonymous_630_26_64 };
export { __esmLocal65 as local_anonymous_630_56_65 };
export { __esmLocal66 as local_anonymous_631_46_66 };
export { __esmLocal67 as local_anonymous_632_55_67 };
export { __esmLocal68 as local_anonymous_632_91_68 };
export { __esmLocal69 as local_runWeaponIllusion_69 };
export { __esmLocal70 as local_model_70 };
export { __esmLocal71 as local_cfg_71 };
export { __esmLocal72 as local_rpc_72 };
export { __esmLocal73 as local_list_73 };
export { __esmLocal74 as local_info_74 };
export { __esmLocal75 as local_getRows_75 };
export { __esmLocal76 as local_getCfg_76 };
export { __esmLocal77 as local_cost_77 };
export { __esmLocal78 as local_eligibility_78 };
export { __esmLocal79 as local_model_79 };
export { __esmLocal80 as local_cfg_80 };
export { __esmLocal81 as local_rpc_81 };
export { __esmLocal82 as local_list_82 };
export { __esmLocal83 as local_info_83 };
export { __esmLocal84 as local_getRows_84 };
export { __esmLocal85 as local_getCfg_85 };
export { __esmLocal86 as local_cost_86 };
export { __esmLocal87 as local_eligibility_87 };
export { __esmLocal88 as local_model_88 };
export { __esmLocal89 as local_cfg_89 };
export { __esmLocal90 as local_rpc_90 };
export { __esmLocal91 as local_list_91 };
export { __esmLocal92 as local_info_92 };
export { __esmLocal93 as local_getRows_93 };
export { __esmLocal94 as local_getCfg_94 };
export { __esmLocal95 as local_cost_95 };
export { __esmLocal96 as local_eligibility_96 };
export { __esmLocal97 as local_model_97 };
export { __esmLocal98 as local_cfg_98 };
export { __esmLocal99 as local_rpc_99 };
export { __esmLocal100 as local_list_100 };
export { __esmLocal101 as local_info_101 };
export { __esmLocal102 as local_getRows_102 };
export { __esmLocal103 as local_getCfg_103 };
export { __esmLocal104 as local_cost_104 };
export { __esmLocal105 as local_eligibility_105 };
export { __esmLocal106 as local_appearanceIllusionState_106 };
export { __esmLocal107 as local_anonymous_671_23_107 };
export { __esmLocal108 as local_anonymous_671_53_108 };
export { __esmLocal109 as local_anonymous_671_137_109 };
export { __esmLocal110 as local_anonymous_671_274_110 };
export { __esmLocal111 as local_runAppearanceIllusion_111 };
export { __esmLocal112 as local_runXianfuTasks_112 };
export { __esmLocal113 as local_runXianfu_113 };
export { __esmLocal114 as local_blessingContext_114 };
export { __esmLocal115 as local_treasureState_115 };
export { __esmLocal116 as local_runTreasureFree_116 };
export { __esmLocal117 as local_weekWelfareState_117 };
export { __esmLocal118 as local_runWeekWelfare_118 };
export { __esmLocal119 as local_jiuXiaoTaskState_119 };
export { __esmLocal120 as local_anonymous_850_24_120 };
export { __esmLocal121 as local_jiuXiaoFreeRewardState_121 };
export { __esmLocal122 as local_anonymous_859_26_122 };
export { __esmLocal123 as local_jiuXiaoState_123 };
export { __esmLocal124 as local_runJiuXiaoLing_124 };
export { __esmLocal125 as local_anonymous_869_109_125 };
export { __esmLocal126 as local_weekendConsumeState_126 };
export { __esmLocal127 as local_anonymous_889_27_127 };
export { __esmLocal128 as local_anonymous_889_88_128 };
export { __esmLocal129 as local_anonymous_890_26_129 };
export { __esmLocal130 as local_runWeekendConsume_130 };
export { __esmLocal131 as local_anonymous_896_138_131 };
export { __esmLocal132 as local_dailyCheckinState_132 };
export { __esmLocal133 as local_runDailyCheckin_133 };
export { __esmLocal134 as local_loginAwardRows_134 };
export { __esmLocal135 as local_anonymous_935_20_135 };
export { __esmLocal136 as local_loginAwardState_136 };
export { __esmLocal137 as local_anonymous_960_14_137 };
export { __esmLocal138 as local_anonymous_961_11_138 };
export { __esmLocal139 as local_runLoginAwards_139 };
export { __esmLocal140 as local_anonymous_980_55_140 };
export { __esmLocal141 as local_coBaoModel_141 };
export { __esmLocal142 as local_coBaoConfig_142 };
export { __esmLocal143 as local_coBaoRpc_143 };
export { __esmLocal144 as local_thienKiepModel_144 };
export { __esmLocal145 as local_thienKiepRpc_145 };
export { __esmLocal146 as local_coBaoWindowMgr_146 };
export { __esmLocal147 as local_coBaoThienKiepPanel_147 };
export { __esmLocal148 as local_coBaoStageReward_148 };
export { __esmLocal149 as local_coBaoFragments_149 };
export { __esmLocal150 as local_anonymous_1078_28_150 };
export { __esmLocal151 as local_anonymous_1082_26_151 };
export { __esmLocal152 as local_anonymous_1084_48_152 };
export { __esmLocal153 as local_coBaoSnapshot_153 };
export { __esmLocal154 as local_runCoBao_154 };
export { __esmLocal155 as local_send_155 };
export { __esmLocal156 as local_send_156 };
export { __esmLocal157 as local_send_157 };
export { __esmLocal158 as local_marryRelation_158 };
export { __esmLocal159 as local_marryRelationRpc_159 };
export { __esmLocal160 as local_marryTaskModel_160 };
export { __esmLocal161 as local_marryTaskRpc_161 };
export { __esmLocal162 as local_marryRingModel_162 };
export { __esmLocal163 as local_marryRingRpc_163 };
export { __esmLocal164 as local_marryTokenModel_164 };
export { __esmLocal165 as local_marryTokenRpc_165 };
export { __esmLocal166 as local_marryTokenConfig_166 };
export { __esmLocal167 as local_marryCardModel_167 };
export { __esmLocal168 as local_marryCardRpc_168 };
export { __esmLocal169 as local_childModel_169 };
export { __esmLocal170 as local_childRpc_170 };
export { __esmLocal171 as local_marrySafe_171 };
export { __esmLocal172 as local_marryTaskRows_172 };
export { __esmLocal173 as local_anonymous_1187_45_173 };
export { __esmLocal174 as local_marrySnapshot_174 };
export { __esmLocal175 as local_anonymous_1194_50_175 };
export { __esmLocal176 as local_anonymous_1210_46_176 };
export { __esmLocal177 as local_anonymous_1221_54_177 };
export { __esmLocal178 as local_ringMaterial_178 };
export { __esmLocal179 as local_ringSkillChoice_179 };
export { __esmLocal180 as local_marryTokenRankChoice_180 };
export { __esmLocal181 as local_anonymous_1273_35_181 };
export { __esmLocal182 as local_anonymous_1274_26_182 };
export { __esmLocal183 as local_runMarriage_183 };
export { __esmLocal184 as local_anonymous_1333_28_184 };
export { __esmLocal185 as local_send_185 };
export { __esmLocal186 as local_send_186 };
export { __esmLocal187 as local_send_187 };
export { __esmLocal188 as local_send_188 };
export { __esmLocal189 as local_send_189 };
export { __esmLocal190 as local_send_190 };
export { __esmLocal191 as local_send_191 };
export { __esmLocal192 as local_phucOaLevelChoice_192 };
export { __esmLocal193 as local_phucOaFeedChoice_193 };
export { __esmLocal194 as local_phucOaSkillChoice_194 };
export { __esmLocal195 as local_runPhucOa_195 };
export { __esmLocal196 as local_send_196 };
export { __esmLocal197 as local_send_197 };
export { __esmLocal198 as local_send_198 };
export { __esmLocal199 as local_runRed389_199 };
export { __esmLocal200 as local_onlineRewardState_200 };
export { __esmLocal201 as local_anonymous_1493_27_201 };
export { __esmLocal202 as local_anonymous_1493_104_202 };
export { __esmLocal203 as local_anonymous_1494_26_203 };
export { __esmLocal204 as local_runOnlineReward_204 };
export { __esmLocal205 as local_anonymous_1500_93_205 };
export { __esmLocal206 as local_dailyMonsterState_206 };
export { __esmLocal207 as local_runDailyMonster_207 };
export { __esmLocal208 as local_anonymous_1534_79_208 };
export { __esmLocal209 as local_anonymous_1535_52_209 };
export { __esmLocal210 as local_payTurntableRewardState_210 };
export { __esmLocal211 as local_anonymous_1545_46_211 };
export { __esmLocal212 as local_anonymous_1545_91_212 };
export { __esmLocal213 as local_anonymous_1546_26_213 };
export { __esmLocal214 as local_runPayTurntableReward_214 };
export { __esmLocal215 as local_anonymous_1552_88_215 };
export { __esmLocal216 as local_happyFrenzyState_216 };
export { __esmLocal217 as local_anonymous_1575_26_217 };
export { __esmLocal218 as local_anonymous_1576_36_218 };
export { __esmLocal219 as local_anonymous_1579_75_219 };
export { __esmLocal220 as local_anonymous_1579_141_220 };
export { __esmLocal221 as local_runHappyFrenzy_221 };
export { __esmLocal222 as local_anonymous_1585_99_222 };
export { __esmLocal223 as local_mailModel_223 };
export { __esmLocal224 as local_mailRpc_224 };
export { __esmLocal225 as local_mailRows_225 };
export { __esmLocal226 as local_mailSignature_226 };
export { __esmLocal227 as local_anonymous_1602_64_227 };
export { __esmLocal228 as local_anonymous_1602_148_228 };
export { __esmLocal229 as local_mailState_229 };
export { __esmLocal230 as local_anonymous_1604_72_230 };
export { __esmLocal231 as local_anonymous_1604_161_231 };
export { __esmLocal232 as local_anonymous_1605_192_232 };
export { __esmLocal233 as local_anonymous_1605_237_233 };
export { __esmLocal234 as local_mailClaimGuard_234 };
export { __esmLocal235 as local_runMail_235 };
export { __esmLocal236 as local_anonymous_1624_39_236 };
export { __esmLocal237 as local_anonymous_1624_70_237 };
export { __esmLocal238 as local_anonymous_1634_57_238 };
export { __esmLocal239 as local_tienTheState_239 };
export { __esmLocal240 as local_anonymous_1675_14_240 };
export { __esmLocal241 as local_anonymous_1676_44_241 };
export { __esmLocal242 as local_runTienThe_242 };
export { __esmLocal243 as local_tienDanState_243 };
export { __esmLocal244 as local_anonymous_1708_30_244 };
export { __esmLocal245 as local_anonymous_1711_25_245 };
export { __esmLocal246 as local_anonymous_1719_41_246 };
export { __esmLocal247 as local_anonymous_1720_40_247 };
export { __esmLocal248 as local_anonymous_1722_40_248 };
export { __esmLocal249 as local_anonymous_1723_73_249 };
export { __esmLocal250 as local_runTienDan_250 };
export { __esmLocal251 as local_weaponSoulState_251 };
export { __esmLocal252 as local_anonymous_1762_69_252 };
export { __esmLocal253 as local_runWeaponSoul_253 };
export { __esmLocal254 as local_cloakSoulState_254 };
export { __esmLocal255 as local_anonymous_1805_69_255 };
export { __esmLocal256 as local_runCloakSoul_256 };
export { __esmLocal257 as local_wingSoulState_257 };
export { __esmLocal258 as local_anonymous_1848_69_258 };
export { __esmLocal259 as local_runWingSoul_259 };
export { __esmLocal260 as local_appearanceSoulSpec_260 };
export { __esmLocal261 as local_appearanceSoulState_261 };
export { __esmLocal262 as local_anonymous_1892_32_262 };
export { __esmLocal263 as local_anonymous_1900_69_263 };
export { __esmLocal264 as local_anonymous_1901_32_264 };
export { __esmLocal265 as local_runAppearanceSoul_265 };
export { __esmLocal266 as local_runeResolveState_266 };
export { __esmLocal267 as local_anonymous_1952_45_267 };
export { __esmLocal268 as local_runRuneResolve_268 };
export { __esmLocal269 as local_anonymous_1970_29_269 };
export { __esmLocal270 as local_anonymous_1971_65_270 };
export { __esmLocal271 as local_transformState_271 };
export { __esmLocal272 as local_anonymous_2019_70_272 };
export { __esmLocal273 as local_runTransform_273 };
export { __esmLocal274 as local_read_274 };
export { __esmLocal275 as local_anonymous_2052_100_275 };
export { __esmLocal276 as local_mountState_276 };
export { __esmLocal277 as local_numericRows_277 };
export { __esmLocal278 as local_anonymous_2070_72_278 };
export { __esmLocal279 as local_anonymous_2084_37_279 };
export { __esmLocal280 as local_anonymous_2109_41_280 };
export { __esmLocal281 as local_anonymous_2127_67_281 };
export { __esmLocal282 as local_runMount_282 };
export { __esmLocal283 as local_context_283 };
export { __esmLocal284 as local_disableBulkBless_284 };
export { __esmLocal285 as local_restoreBulkBless_285 };
export { __esmLocal286 as local_linhThuState_286 };
export { __esmLocal287 as local_anonymous_2177_37_287 };
export { __esmLocal288 as local_anonymous_2197_41_288 };
export { __esmLocal289 as local_anonymous_2211_67_289 };
export { __esmLocal290 as local_runLinhThu_290 };
export { __esmLocal291 as local_frontlineClock_291 };
export { __esmLocal292 as local_anonymous_2237_234_292 };
export { __esmLocal293 as local_frontlineScene_293 };
export { __esmLocal294 as local_runFrontline_294 };
export { __esmLocal295 as local_anonymous_2263_30_295 };
export { __esmLocal296 as local_anonymous_2277_28_296 };
export { __esmLocal297 as local_tombBossSceneType_297 };
export { __esmLocal298 as local_tombBossDayKey_298 };
export { __esmLocal299 as local_anonymous_2291_41_299 };
export { __esmLocal300 as local_tombBossLoadDay_300 };
export { __esmLocal301 as local_tombBossSaveAttempt_301 };
export { __esmLocal302 as local_runTombBoss_302 };
export { __esmLocal303 as local_tombGearState_303 };
export { __esmLocal304 as local_anonymous_2355_31_304 };
export { __esmLocal305 as local_anonymous_2355_61_305 };
export { __esmLocal306 as local_runTombGear_306 };
export { __esmLocal307 as local_gearStrengthState_307 };
export { __esmLocal308 as local_anonymous_2411_41_308 };
export { __esmLocal309 as local_anonymous_2411_94_309 };
export { __esmLocal310 as local_anonymous_2412_59_310 };
export { __esmLocal311 as local_runGearStrength_311 };
export { __esmLocal312 as local_soulStoneState_312 };
export { __esmLocal313 as local_anonymous_2441_52_313 };
export { __esmLocal314 as local_anonymous_2441_116_314 };
export { __esmLocal315 as local_anonymous_2447_70_315 };
export { __esmLocal316 as local_runSoulStone_316 };
export { __esmLocal317 as local_soulForgeState_317 };
export { __esmLocal318 as local_anonymous_2491_27_318 };
export { __esmLocal319 as local_anonymous_2492_48_319 };
export { __esmLocal320 as local_anonymous_2493_47_320 };
export { __esmLocal321 as local_anonymous_2494_34_321 };
export { __esmLocal322 as local_anonymous_2496_46_322 };
export { __esmLocal323 as local_anonymous_2498_40_323 };
export { __esmLocal324 as local_runSoulForge_324 };
export { __esmLocal325 as local_inventoryUseName_325 };
export { __esmLocal326 as local_inventoryUseExclude_326 };
export { __esmLocal327 as local_inventoryUseState_327 };
export { __esmLocal328 as local_runInventoryUse_328 };
export { __esmLocal329 as local_anonymous_2563_62_329 };
export { __esmLocal330 as local_items_330 };
export { __esmLocal331 as local_rpc_331 };
export { __esmLocal332 as local_items_332 };
export { __esmLocal333 as local_rpc_333 };
export { __esmLocal334 as local_items_334 };
export { __esmLocal335 as local_rpc_335 };
export { __esmLocal336 as local_installSmeltAckEvents_336 };
export { __esmLocal337 as local_callback_337 };
export { __esmLocal338 as local_smeltState_338 };
export { __esmLocal339 as local_anonymous_2592_33_339 };
export { __esmLocal340 as local_anonymous_2594_41_340 };
export { __esmLocal341 as local_runSmelt_341 };
export { __esmLocal342 as local_anonymous_2609_36_342 };
export { __esmLocal343 as local_composeRecipeRows_343 };
export { __esmLocal344 as local_anonymous_2626_43_344 };
export { __esmLocal345 as local_composeCandidates_345 };
export { __esmLocal346 as local_installComposeAck_346 };
export { __esmLocal347 as local_composeAckCallback_347 };
export { __esmLocal348 as local_runCompose_348 };
export { __esmLocal349 as local_anonymous_2667_104_349 };
export { __esmLocal350 as local_anonymous_2682_154_350 };
export { __esmLocal351 as local_thanThuStrengthState_351 };
export { __esmLocal352 as local_anonymous_2694_32_352 };
export { __esmLocal353 as local_anonymous_2694_62_353 };
export { __esmLocal354 as local_anonymous_2695_68_354 };
export { __esmLocal355 as local_anonymous_2696_82_355 };
export { __esmLocal356 as local_runThanThuStrength_356 };
export { __esmLocal357 as local_moshenState_357 };
export { __esmLocal358 as local_anonymous_2742_38_358 };
export { __esmLocal359 as local_anonymous_2746_34_359 };
export { __esmLocal360 as local_anonymous_2746_56_360 };
export { __esmLocal361 as local_anonymous_2747_66_361 };
export { __esmLocal362 as local_runMoshen_362 };
export { __esmLocal363 as local_maThanEntryState_363 };
export { __esmLocal364 as local_anonymous_2794_23_364 };
export { __esmLocal365 as local_runMaThan_365 };
export { __esmLocal366 as local_magicQuickState_366 };
export { __esmLocal367 as local_anonymous_2839_40_367 };
export { __esmLocal368 as local_anonymous_2840_67_368 };
export { __esmLocal369 as local_anonymous_2841_31_369 };
export { __esmLocal370 as local_runMagicQuick_370 };
export { __esmLocal371 as local_faBaoQuickState_371 };
export { __esmLocal372 as local_anonymous_2891_60_372 };
export { __esmLocal373 as local_runFaBaoQuick_373 };
export { __esmLocal374 as local_observeSvip_374 };
export { __esmLocal375 as local_runSvip_375 };
export { __esmLocal376 as local_anonymous_2934_69_376 };
export { __esmLocal377 as local_runExpGroup_377 };
export { __esmLocal378 as local_anonymous_2942_264_378 };
export { __esmLocal379 as local_redActionInFlight_379 };
export { __esmLocal380 as local_anonymous_2950_353_380 };
export { __esmLocal381 as local_anonymous_2950_399_381 };
export { __esmLocal382 as local_tick_382 };
export { __esmLocal383 as local_anonymous_2982_121_383 };
export { __esmLocal384 as local_anonymous_3030_45_384 };
export { __esmLocal385 as local_anonymous_3031_16_385 };
export { __esmLocal386 as local_anonymous_3044_52_386 };
export { __esmLocal387 as local_stop_387 };
export { __esmLocal388 as local_start_388 };
export { __esmLocal389 as local_register_389 };
export { __esmLocal390 as local_syncBuiltInHandlers_390 };
export { __esmLocal391 as local_handler_391 };
export { __esmLocal392 as local_handler_392 };
export { __esmLocal393 as local_handler_393 };
export { __esmLocal394 as local_handler_394 };
export { __esmLocal395 as local_handler_395 };
export { __esmLocal396 as local_handler_396 };
export { __esmLocal397 as local_handler_397 };
export { __esmLocal398 as local_handler_398 };
export { __esmLocal399 as local_handler_399 };
export { __esmLocal400 as local_handler_400 };
export { __esmLocal401 as local_handler_401 };
export { __esmLocal402 as local_handler_402 };
export { __esmLocal403 as local_handler_403 };
export { __esmLocal404 as local_handler_404 };
export { __esmLocal405 as local_handler_405 };
export { __esmLocal406 as local_handler_406 };
export { __esmLocal407 as local_handler_407 };
export { __esmLocal408 as local_handler_408 };
export { __esmLocal409 as local_anonymous_3143_343_409 };
export { __esmLocal410 as local_handler_410 };
export { __esmLocal411 as local_handler_411 };
export { __esmLocal412 as local_handler_412 };
export { __esmLocal413 as local_handler_413 };
export { __esmLocal414 as local_handler_414 };
export { __esmLocal415 as local_handler_415 };
export { __esmLocal416 as local_handler_416 };
export { __esmLocal417 as local_handler_417 };
export { __esmLocal418 as local_handler_418 };
export { __esmLocal419 as local_handler_419 };
export { __esmLocal420 as local_handler_420 };
export { __esmLocal421 as local_handler_421 };
export { __esmLocal422 as local_handler_422 };
export { __esmLocal423 as local_handler_423 };
export { __esmLocal424 as local_handler_424 };
export { __esmLocal425 as local_runAdventure_425 };
export { __esmLocal426 as local_adventureTick_426 };
export { __esmLocal427 as local_model_427 };
export { __esmLocal428 as local_rpc_428 };
export { __esmLocal429 as local_ui_429 };
export { __esmLocal430 as local_rows_430 };
export { __esmLocal431 as local_anonymous_3195_83_431 };
export { __esmLocal432 as local_signature_432 };
export { __esmLocal433 as local_panel_433 };
export { __esmLocal434 as local_send_434 };
export { __esmLocal435 as local__onEvent_435 };
export { __esmLocal436 as local_anonymous_3203_61_436 };
export { __esmLocal437 as local_anonymous_3204_43_437 };
export { __esmLocal438 as local_anonymous_3204_91_438 };
export { __esmLocal439 as local_anonymous_3210_26_439 };
export { __esmLocal440 as local_anonymous_3211_69_440 };
export { __esmLocal441 as local_anonymous_3214_26_441 };
export { __esmLocal442 as local_anonymous_3216_103_442 };
export { __esmLocal443 as local_anonymous_3219_103_443 };
export { __esmLocal444 as local_anonymous_3220_184_444 };
export { __esmLocal445 as local_idle_445 };
export { __esmLocal446 as local_anonymous_3226_27_446 };
export { __esmLocal447 as local_anonymous_3227_63_447 };
export { __esmLocal448 as local_anonymous_3228_36_448 };
export { __esmLocal449 as local_anonymous_3229_26_449 };
export { __esmLocal450 as local_anonymous_3230_92_450 };
export { __esmLocal451 as local_anonymous_3231_25_451 };
export { __esmLocal452 as local_stopAdventure_452 };
export { __esmLocal453 as local_adventureStatus_453 };
export { __esmLocal454 as local_anonymous_3240_131_454 };
export { __esmLocal455 as local_anonymous_3240_334_455 };
export { __esmLocal456 as local_anonymous_3240_477_456 };
export { __esmLocal457 as local__handoff_457 };
export { __esmLocal458 as local_redDots_458 };
export { __esmLocal459 as local_anonymous_3245_43_459 };
export { __esmLocal460 as local_anonymous_3245_131_460 };
export { __esmLocal461 as local_isActive_461 };
export { __esmLocal462 as local_activeIds_462 };
export { __esmLocal463 as local_catalog_463 };
export { __esmLocal464 as local_anonymous_3253_106_464 };
export { __esmLocal465 as local_blocksProgression_465 };
export { __esmLocal466 as local_ownsProgression_466 };
export { __esmLocal467 as local_status_467 };
export { __esmLocal468 as local_anonymous_3292_126_468 };
export { __esmLocal469 as local_anonymous_3293_154_469 };
export { __esmLocal470 as local_anonymous_3294_130_470 };
export { __esmLocal471 as local_anonymous_3295_122_471 };
export { __esmLocal472 as local_anonymous_3296_233_472 };
export { __esmLocal473 as local_anonymous_3296_362_473 };
export { __esmLocal474 as local_anonymous_3297_122_474 };
export { __esmLocal475 as local_anonymous_3298_264_475 };
export { __esmLocal476 as local_anonymous_3300_230_476 };
export { __esmLocal477 as local_anonymous_3301_150_477 };
export { __esmLocal478 as local_anonymous_3302_172_478 };
export { __esmLocal479 as local_anonymous_3303_156_479 };
export { __esmLocal480 as local_anonymous_3308_76_480 };
export { __esmLocal481 as local_anonymous_3308_85_481 };
export { __esmLocal482 as local_anonymous_3309_96_482 };
export { __esmLocal483 as local_anonymous_3323_19_483 };
export { __esmLocal484 as local_anonymous_3324_22_484 };
export { __esmLocal485 as local_anonymous_3325_25_485 };
export { __esmLocal486 as local_anonymous_3330_21_486 };
export { __esmLocal487 as local_anonymous_3331_19_487 };
export { __esmLocal488 as local_anonymous_3337_161_488 };
export { __esmLocal489 as local_anonymous_3338_119_489 };
export { __esmLocal490 as local_anonymous_3339_139_490 };
export { __esmLocal491 as local_anonymous_3340_127_491 };
export { __esmLocal492 as local_anonymous_3341_115_492 };
export { __esmLocal493 as local_anonymous_3342_115_493 };
export { __esmLocal494 as local_anonymous_3344_59_494 };
export { __esmLocal495 as local_anonymous_3346_111_495 };
export { __esmLocal496 as local_anonymous_3349_130_496 };
export { __esmLocal497 as local_anonymous_3350_140_497 };
export { __esmLocal498 as local_anonymous_3353_17_498 };
export { __esmLocal499 as local_anonymous_3353_107_499 };
export { __esmLocal500 as local_anonymous_3354_15_500 };
export { __esmLocal501 as local_anonymous_3355_54_501 };
export { __esmLocal502 as local_anonymous_3355_63_502 };
export { __esmLocal503 as local_anonymous_3357_62_503 };
export { __esmLocal504 as local_anonymous_3357_80_504 };
export { __esmLocal505 as local_anonymous_3359_76_505 };
export { __esmLocal506 as local_anonymous_3359_123_506 };
export { __esmLocal507 as local_anonymous_3359_132_507 };
export { __esmLocal508 as local_anonymous_3361_47_508 };
export { __esmLocal509 as local_anonymous_3361_60_509 };
export { __esmLocal510 as local_anonymous_3363_61_510 };
export { __esmLocal511 as local_anonymous_3363_70_511 };
export { __esmLocal512 as local_anonymous_3367_46_512 };
export { __esmLocal513 as local_anonymous_3367_125_513 };
export { __esmLocal514 as local_free_claim_names_514 };
export { __esmLocal515 as local_festival_reds_515 };
export { __esmLocal516 as local_free_claim_active_516 };
export { __esmLocal517 as local_demon_tower_claim_517 };
export { __esmLocal518 as local_login_7_day_row_518 };
export { __esmLocal519 as local_login_7_day_claim_519 };
export { __esmLocal520 as local_money_tree_level_520 };
export { __esmLocal521 as local_money_tree_task_row_521 };
export { __esmLocal522 as local_money_tree_task_522 };
export { __esmLocal523 as local_week_award_523 };
export { __esmLocal524 as local_week_big_row_524 };
export { __esmLocal525 as local_week_big_525 };
export { __esmLocal526 as local_week_daily_row_526 };
export { __esmLocal527 as local_week_daily_527 };
export { __esmLocal528 as local_sky_tower_row_528 };
export { __esmLocal529 as local_sky_tower_task_529 };
export { __esmLocal530 as local_sky_tower_claim_530 };
export { __esmLocal531 as local_free_claim_pending_531 };
export { __esmLocal532 as local_current_type_reds_532 };
export { __esmLocal533 as local_festival_claim_533 };
export { __esmLocal534 as local_pass_gift_level_534 };
export { __esmLocal535 as local_pass_gift_claim_535 };
export { __esmLocal536 as local_parkour_level_536 };
export { __esmLocal537 as local_parkour_claim_537 };
export { __esmLocal538 as local_node_reward_row_538 };
export { __esmLocal539 as local_node_reward_claim_539 };
export { __esmLocal540 as local_current_type_claim_540 };
export { __esmLocal541 as local_xianfu_reward_row_541 };
export { __esmLocal542 as local_xianfu_reward_item_542 };
export function initialize() {
  // Canonical owner of direct red-dot actions; red-navigator owns UI navigation.
  (__captureESMFunction((__esmLocal0 = (() => {
    'use strict';
    const W = window, old = __getKVPV9();
    // Client sea_login_award FitActIdToDatas[act]=[fcId,[rpId]] and the lit
    // dot is rpId (cfg[1][0]); keying by fcId left Phúc Lợi lit forever.
    const loginAwardDefs = new Map([
      [418, { act: 101, kind: 'daily' }], [453, { act: 201, kind: 'daily' }],
      [494, { act: 301, kind: 'daily' }], [495, { act: 401, kind: 'daily' }],
      [496, { act: 501, kind: 'daily' }], [767, { act: 601, kind: 'daily' }],
      [768, { act: 701, kind: 'daily' }], [769, { act: 801, kind: 'daily' }],
      [1238, { act: 901, kind: 'daily' }], [1239, { act: 1001, kind: 'daily' }],
      [1240, { act: 1101, kind: 'daily' }], [1241, { act: 1201, kind: 'daily' }],
      [1390, { act: 1301, kind: 'daily' }], [1391, { act: 1401, kind: 'daily' }],
      [1392, { act: 1501, kind: 'daily' }], [595, { act: 10001, kind: 'hq' }]
    ]);
    const loginAwardIds = new Set(loginAwardDefs.keys());
    // Free claim-only systems added from the verified client bundle. Every entry maps a
    // native red dot to one narrow claim handler; none of these paths buys or spends KNB.
    const freeClaimRed = new Map([
      [1052, 'demonTower'], [256, 'login7Day'], [875, 'moneyTree'], [908, 'moneyTree'],
      [956, 'weeklyActivity'], [957, 'weeklyActivity'], [958, 'weeklyActivity'], [899, 'skyTower'],
      [1492, 'passGift'], [1493, 'parkour'], [320, 'nodeReward'],
      [250, 'campBattleAward'], [853, 'fightTeamMerge'], [823, 'bindPhoneAward'],
      [891, 'expeditionThumbsUp'], [1491, 'xunbaoTargetTask'], [1555, 'fourSymbolFirst'],
      [1455, 'marryExpPkg'], [893, 'fetchRankReward'], [133, 'sprintDailyAward'],
      // Model-param free claims verified from client (round 2): the handler
      // reads the exact model field the client trigger/UI uses for the arg.
      [251, 'campScoreAward'], [109, 'ttiJoinAward'], [125, 'ttiJoinAward'],
      [1510, 'bossFirstKill'], [1511, 'bossFirstKill'], [1512, 'bossFirstKill'],
      [1557, 'fourSymbolStage'], [283, 'csmReward'], [318, 'weekSinglePay'],
      [326, 'vipAward'], [333, 'happyAward'], [653, 'maThanRankAward'], [258, 'monthCard'],
      [1453, 'marryPassTask'], [1454, 'marryPassTask'], [1456, 'marryPassLv'],
      [1461, 'recallAward'], [1462, 'recallAward'],
      // Direct-buy packs: rp lit only when getBuyStateById(id)==1 (already
      // bought, unclaimed) per client updRp; claim TMAw, never sdkBuy.
      ...[182, 183, 184, 479, 480, 648, 649, 650, 651, 652, 679, 778, 779, 780,
        781, 820, 821, 833, 834, 835, 836, 837, 838, 839, 1067]
        .map(id => [id, 'directBuyClaim']),
      ...[348, 447, 530, 531, 532, 704, 705, 706, 1090, 1091, 1092, 1093, 1279, 1280, 1281, 594]
        .map(__captureESMFunction((__esmLocal515 = (id => [id, 'festivalTask'])), "")),
      ...[288, 289, 290, 291, 292, 293, 294, 296].map(__captureESMFunction((__esmLocal532 = (id => [id, 'currentType'])), ""))
    ]);
    const freeClaimNames = [...new Set(freeClaimRed.values())];
    const adventureCarry = __getKVPV0()?._handoff?.(), adventureActor = String(W.__KVPV_OWN_ACTOR_ID || ''), sameAdventure = adventureCarry?.actor === adventureActor;
    __getKVPV0()?.stop?.(); __getKVPV17()?.stop?.();
    old?.stop?.();
    const S = {
      enabled: false, manualOffAt: 0, timer: null, smeltTimer: null, stageTimer: null, pendingTimer: null, stageReason: 'stopped', lastStageTickAt: 0,
      reason: 'stopped', sent: 0, confirmed: 0, lastError: '', startedAt: 0,
      tienThe: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      xianwei: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0 },
      tienDan: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      runeResolve: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'manual_only' },
      weaponSoul: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      wingSoul: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      fashionSoul: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      armSoul: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      cloakSoul: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      bloodline: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      soulEating: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      magicQuick: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      faBaoQuick: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      transform: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      mount: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      linhThu: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      thanThuStrength: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      gearStrength: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      soulStone: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      soulForge: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      inventoryUse: { pending: null, blocked: new Set(), lastSend: 0, lastBagFullProbeAt: 0, blocking: false, reason: 'waiting', used: 0, skipped: 0 },
      smelt: Object.fromEntries(['equip', 'holy', 'pet'].map(__captureESMFunction((__esmLocal1 = (key => [key, { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', ack: 0 }])), ""))),
      compose: { pending: null, lastSend: 0, blocking: false, reason: 'waiting', ack: 0, confirmed: 0, failed: 0, blocked: new Map(), blockedUntil: 0, probe: null },
      tombGear: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      tombBoss: { pending: null, blocking: false, reason: 'waiting', attempts: 0, dayKey: '', blockedBosses: new Set(), activeBoss: null },
      expGroup: { blocking: false, reason: 'waiting_red_dot' },
      frontline: { pending: null, attempted: '', attempts: 0, nextRetry: 0, enteredAt: 0, exitSent: false, lastReselectAt: 0, reason: 'waiting' },
      treasureFree: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      weeklyWelfare: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      jiuXiaoLing: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      weekendConsume: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      dailyCheckin: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      expedition: { pending: null, blocked: null, lastSend: 0, lastAckProbeAt: 0, blocking: false, reason: 'waiting', claimed: 0, error: '', legacyDisabled: false, legacyError: '' },
      expeditionMilestone: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0 },
      quanHung: { pending: null, blocked: null, lastSend: 0, lastFallbackAt: 0, lastFarmProbeAt: 0, lastMineProbeAt: 0, lastCityProbeAt: 0, blocking: false, reason: 'waiting', completed: 0, error: '' },
      loginAwards: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0 },
      marriage: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', intimacyRun: false, claimed: 0, upgraded: 0 },
      phucOa: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', upgraded: 0 },
      coBao: { pending: null, blocked: null, lastSend: 0, lastInfoRefresh: 0, chainPlacement: false, chainStarted: 0, blocking: false, reason: 'waiting', claimed: 0, placed: 0 },
      onlineReward: { pending: null, blocked: null, lastSend: 0, lastRefresh: 0, blocking: false, reason: 'waiting' },
      dailyMonster: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0 },
      adventure: { enabled: true, blocking: false, reason: 'waiting_red_dot', nextAt: 0, dispatched: 0, pending: new Map(sameAdventure ? adventureCarry.pending : []), navigated: new Set(sameAdventure ? adventureCarry.navigated : []), mini: new Map(sameAdventure ? adventureCarry.mini : []), requests: sameAdventure ? adventureCarry.requests : 0, confirmed: sameAdventure ? adventureCarry.confirmed : 0, quickSent: 0, lastRefresh: sameAdventure ? (adventureCarry.lastRefresh ?? -Infinity) : -Infinity, refreshed: new Set(sameAdventure ? adventureCarry.refreshed : []), error: '', notifyReady: false, legacyStopped: false },
      payTurntableReward: { pending: null, blocked: null, lastSend: 0, lastRefresh: 0, blocking: false, reason: 'waiting' },
      happyFrenzy: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      mail: { pending: null, blocked: null, bagBlocked: null, lastSend: 0, lastRefresh: 0, blocking: false, reason: 'waiting', claimed: 0, deleted: 0 },
      xianfu: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', ack: 0, cursor: new Map(), lastRefresh: 0, watcher: false, ackOk: null, ackErr: null, lastTaskQuery: 0, blockedAt: 0, blockedTries: 0 },
      xianfuAppearance: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      weaponIllusion: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      appearanceIllusion: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting' },
      thanhVanMeditation: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', confirmed: 0 },
      maThan: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', confirmed: 0, selected: null },
      ...Object.fromEntries(freeClaimNames.map(__captureESMFunction((__esmLocal514 = (name => [name, {
        pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0
      }])), "")))
    };
    let redScanReady = false, redScanEverOk = false;
    // Shared red-dot catalog, active-state mapping, and handler dispatch.
    /* ---- Catalog chấm đỏ ---- */
    const redCatalog = new Map([
      [15, { name: 'Luyện Khí – Cường Hóa nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native oneKeyUp while owned material and copper permit; promote eligible ranks; no purchase calls', automatic: true }], [16, { name: 'Luyện Khí – Đá Hồn', module: 'esm/01-red-dot-module.mjs', route: 'native quick socket into empty slots; promote master rank only when server marks it ready; no replacement or purchase', automatic: true }], [156, { name: 'Luyện Khí – Thôn Phệ và Đúc Hồn nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native ShOperOneKey for eligible soul-eating parts 1–6 first; then ZhOperOneKey with owned selected material; await server ACK; no purchase', automatic: true }], [249, { name: 'Ghép trang bị', module: 'esm/44-red-navigator.mjs', route: 'action 249', automatic: true }],
      [110, { name: 'Boss Chiến Tuyến Lv.1300', module: 'esm/01-red-dot-module.mjs', route: 'timed window entry (clock-owned, red dot 110 not required); native rqEtScene to map 2151/2152, select only a live Lv.1300 Boss, exit at event end; no attempt purchase', automatic: true }],
      [842, { name: 'Trang Bị Thiên Mộ – Rã nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native getSplitRewards selection + Tmei resolve packet; wait for inventory ACK before strengthening', automatic: true }], [828, { name: 'Trang Bị Thiên Mộ – Cường hóa nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native oneKeyUp after dismantle ACK; precheck owned upgrade material; never purchase currency', automatic: true }],
      [1, { name: 'Bồi dưỡng Linh Thú', module: '', route: 'tắt theo chính sách người dùng', automatic: false }], [7, { name: 'Bồi dưỡng Ngự Thú/Thú Cưỡi', module: '', route: 'tắt theo chính sách người dùng', automatic: false }],
      [19, { name: 'Nâng cấp kỹ năng đặc biệt', module: '', route: 'chưa có handler tự động', automatic: false }],
      [234, { name: 'Nâng cấp Biến Thân', module: 'esm/01-red-dot-module.mjs', route: 'native onTransformingUpgradeReq(0); kiểm tra vật phẩm và chờ dữ liệu cấp xác nhận', automatic: true }],
      [235, { name: 'Kỹ năng Biến Thân có thể nâng cấp/kích hoạt', module: 'esm/01-red-dot-module.mjs', route: 'native onTransformingUpgradeReq(1, skillId); kiểm tra cấp kế và chờ phản hồi game', automatic: true }],
      [230, { name: 'Ảo Hóa Biến Thân loại 4', module: 'esm/01-red-dot-module.mjs', route: 'native RiseTransformingMagicShow; kiểm tra điều kiện, vật phẩm và SVIP', automatic: true }],
      [231, { name: 'Ảo Hóa Biến Thân loại 3', module: 'esm/01-red-dot-module.mjs', route: 'native RiseTransformingMagicShow; kiểm tra điều kiện, vật phẩm và SVIP', automatic: true }],
      [232, { name: 'Ảo Hóa Biến Thân loại 5', module: 'esm/01-red-dot-module.mjs', route: 'native RiseTransformingMagicShow; kiểm tra điều kiện, vật phẩm và SVIP', automatic: true }],
      [233, { name: 'Ảo Hóa Biến Thân loại 6', module: 'esm/01-red-dot-module.mjs', route: 'native RiseTransformingMagicShow; kiểm tra điều kiện, vật phẩm và SVIP', automatic: true }],
      [20, { name: 'Tiên Thể có thể tu luyện', module: 'esm/01-red-dot-module.mjs', route: 'red dot 20; nâng tuần tự các dòng thấp bậc nhất bằng native rfSoul; không mua vàng', automatic: true }], [21, { name: 'Tiên Vị – Nhận nhiệm vụ hoàn thành', module: 'esm/01-red-dot-module.mjs', route: 'red dot 21; native getTaskAward(id) for task rows in state 1; wait for Xianwei task ACK', automatic: true }], [977, { name: 'Viễn Chinh – Nhiệm vụ ngày', module: 'esm/01-red-dot-module.mjs', route: 'red dot 977; native FinishExpeditionTask(id, false) for completed daily tasks only; wait for task-state ACK; no instant completion', automatic: true }], [978, { name: 'Viễn Chinh – Nhiệm vụ giới hạn tuần', module: 'esm/01-red-dot-module.mjs', route: 'red dot 978; native FinishExpeditionTask(id, false) for completed weekly-limit tasks only; wait for task-state ACK; no instant completion', automatic: true }], [173, { name: 'Trang bị có thể ghép trong Túi', module: '', route: 'chưa có handler; cần xác nhận trang bị và nguyên liệu', automatic: false }],
      [167, { name: 'Tiên Đơn có thuốc có thể dùng', module: 'esm/01-red-dot-module.mjs', route: 'red dot 167; dùng nhanh theo nhóm bằng native oneKUseXD, tôn trọng giới hạn ngày và từng loại thuốc', automatic: true }],
      [476, { name: 'Thiên Cơ Đơn', module: '', route: 'red dot riêng; chưa gán handler Tiên Đơn', automatic: false }],
      [159, { name: 'Cổ Bảo – Đặt mảnh đang sở hữu', module: 'esm/01-red-dot-module.mjs', route: 'mở action 189 rồi gọi epFragment([id]) cho mảnh đang sở hữu của Cổ Bảo kế tiếp; chờ epFrgmtsDic ACK', automatic: true }],
      [46, { name: 'Thiên Kiếp – Nhận mảnh Cổ Bảo', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận mốc đã mở khi red dot Nhấp Nhận trên panel Thiên Kiếp hiện; getCpAward(mapId, level), chờ awardLvs ACK', automatic: true }],
      [384, { name: 'Tặng Quà – Tăng cấp vật phẩm hôn nhân', module: 'esm/01-red-dot-module.mjs', route: 'native promoteKeepsakeRank only when all configured cost items are owned; reject KNB item 90140001; wait for rank ACK', automatic: true }],
      [385, { name: 'Tặng Quà – Vật phẩm hôn nhân có thể tăng cấp', module: 'esm/01-red-dot-module.mjs', route: 'native promoteKeepsakeRank only when all configured cost items are owned; reject KNB item 90140001; wait for rank ACK', automatic: true }],
      [36, { name: 'Boss Server → Boss Nhóm (scene type 4)', module: 'esm/03-daily-core.mjs', route: 'khi red dot 36 hoạt động, chọn boss nhóm đủ cấp còn sống bằng dữ liệu server, vào bằng rqEtScene, theo dõi hạ boss rồi thoát; không nạp lượt', automatic: true }], [37, { name: 'Boss có lượt đánh (scene type 10)', module: 'esm/03-daily-core.mjs', route: 'red-dot dispatch Yêu Vương bằng tuyến boss đã xác minh; theo dõi hạ boss rồi thoát', automatic: false }], [435, { name: 'Lượt đấu/nhận thưởng Đấu Hôn Nhân', module: '', route: 'chưa có handler tự động', automatic: false }],
      [45, { name: 'Boss phó bản đơn có thể khiêu chiến', module: '', route: 'chưa có tuyến điều hướng đã xác minh', automatic: false }],
      [54, { name: 'Thưởng tiến độ ải hằng ngày', module: '', route: 'chưa có handler nhận thưởng', automatic: false }], [57, { name: 'Hằng Ngày – Treo Máy Hằng Yêu và Boss Hằng Ngày', module: 'esm/01-red-dot-module.mjs', route: 'native getXiangyaoReward([0/1]) khi đủ số quái/BOSS Yêu Ma và còn lượt nhận; chờ receivedTimes ACK; không mua lượt', automatic: true }], [257, { name: 'Phúc lợi – Điểm danh ngày', module: 'esm/01-red-dot-module.mjs', route: 'native TocT chỉ khi signState cho phép điểm danh; chờ signState/signNum xác nhận; không nhận mốc tích lũy', automatic: true }], [259, { name: 'Phúc lợi – Quà Online', module: 'esm/01-red-dot-module.mjs', route: 'native TBhT([id]) từng mốc online đang nhận được; chờ updateRewardReply xác nhận; không mở giao diện', automatic: true }],
      [48, { name: 'Ghép Đá Hồn', module: 'esm/01-red-dot-module.mjs', route: 'native item_compose type 1; material-count checks; send TdKp one recipe at a time and wait for ComposeReply ACK', automatic: true }], [49, { name: 'Ghép Đạo Cụ', module: 'esm/01-red-dot-module.mjs', route: 'native item_compose type 2; material-count checks; send TdKp one recipe at a time and wait for ComposeReply ACK', automatic: true }], [51, { name: 'Phân giải vật phẩm', module: '', route: 'chưa có handler; không tự phân giải', automatic: false }],
      [118, { name: 'Túi – Đạo Cụ có vật phẩm dùng được', module: 'esm/01-red-dot-module.mjs', route: 'native bag item-use red dot from checkItemCanUseOrNotice; use one eligible prop at a time and wait for inventory ACK; no purchases or UI-flow items', automatic: true }], [119, { name: 'Trang Bị – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native getCanFusionItems + c2sOneKeyFusion; send selected eligible UIDs and wait for server inventory ACK', automatic: true }], [850, { name: 'Thần Thú – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native getAnmlFusions + oneKeyResolve; send selected eligible UIDs and wait for server ACK', automatic: true }],
      [112, { name: 'Sự kiện quảng cáo có lượt/đồ nhận', module: '', route: 'chưa có handler; nhận thưởng thủ công', automatic: false }], [141, { name: 'Kỳ Ngộ – Thám Hiểm', module: 'esm/01-red-dot-module.mjs', route: 'red dot 141; dispatch the verified adventure event-list workflow only while active; native free claims/exploration, wait for event-state ACK; no purchases', automatic: true }],
      [325, { name: 'Thưởng đăng nhập/SVIP', module: 'esm/01-red-dot-module.mjs', route: 'red dot 325: lần lượt nhận mốc SVIP đủ điều kiện rồi nhận thưởng ngày qua RPC gốc, chờ server cập nhật giữa các lượt', automatic: true }],
      [375, { name: 'Tiên Duyên – Nhiệm vụ cả đời', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận các nhiệm vụ kết duyên loại 2 ở trạng thái hoàn thành; dùng RPC gốc và chờ task-list ACK', automatic: true }],
      [376, { name: 'Tiên Duyên – Nhiệm vụ ngày', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận các nhiệm vụ kết duyên loại 1 ở trạng thái hoàn thành; dùng RPC gốc và chờ task-list ACK', automatic: true }],
      [377, { name: 'Tiên Duyên – Phó Bản (tối đa 2 lượt sẵn có)', module: 'esm/03-daily-core.mjs', route: 'dùng tuyến Nhẫn Cưới → Phó Bản Tiên Duyên đã xác minh; chỉ lượt server cấp, không gộp lượt và không mua lượt; chờ xác nhận tiêu lượt rồi xét lượt kế tiếp', automatic: true }],
      [378, { name: 'Tiên Duyên – Bồi dưỡng Nhẫn Cưới', module: 'esm/01-red-dot-module.mjs', route: 'native AddMarryRingExp chỉ khi checkRingUPRP và có sẵn vật liệu 81016; chờ level/exp/túi ACK', automatic: true }],
      [379, { name: 'Tiên Duyên – Bồi dưỡng thân mật', module: 'esm/01-red-dot-module.mjs', route: 'native AddMarryIntimacyExp chỉ dùng vật phẩm 81015 đang sở hữu; dừng khi hết vật phẩm hoặc đạt tối đa', automatic: true }],
      [380, { name: 'Tiên Duyên – Nhận thưởng thân mật', module: 'esm/01-red-dot-module.mjs', route: 'native GetMarryIntimacyLevelReward; chỉ nhận mốc đã mở và chờ reward-level ACK', automatic: true }],
      [382, { name: 'Tiên Duyên – Kỹ năng Nhẫn Cưới cơ bản/đặc biệt', module: 'esm/01-red-dot-module.mjs', route: 'native LevelUpMarryRingSkill/OpenMarryRingSpecialSkill; native eligibility and owned-material checks; await skill ACK', automatic: true }],
      [383, { name: 'Tiên Duyên – Nhận quà Cây Tiền đã mở', module: 'esm/01-red-dot-module.mjs', route: 'native GetMarryRewardCardReward only for an active, claimable owned card; never buy a card', automatic: true }],
      [394, { name: 'Red dot đăng nhập lần đầu', module: '', route: 'thiếu handler; chỉ là cờ onboarding', automatic: false }], [559, { name: 'Thần Thú có thể cường hóa hoặc đổi trang bị', module: 'esm/01-red-dot-module.mjs', route: 'chỉ cường hóa nhanh qua native anmlSptStrth([animalId]) khi có sẵn Tinh Thạch Thú Linh đủ cho một lượt; không tự đổi hoặc trang bị vật phẩm', automatic: true }], [606, { name: 'Thẻ Tuần Phúc Lợi – Nhận thưởng đã tích lũy', module: 'esm/01-red-dot-module.mjs', route: 'red dot 606; native GetWeekCardReward() only when active week card and claimable count > 0; wait for card-state ACK; never open or purchase', automatic: true }], [1003, { name: 'Red dot đăng nhập lần đầu', module: '', route: 'thông báo onboarding', automatic: false }], [1459, { name: 'Thông báo TikTok', module: '', route: 'không phải tác vụ game tự động', automatic: false }],
      [646, { name: 'Phụ Hồn Phi Phong', module: 'esm/01-red-dot-module.mjs', route: 'native refLv theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true }], [27, { name: 'Phụ Hồn Thần Binh', module: 'esm/01-red-dot-module.mjs', route: 'native refLv theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true }],
      [22, { name: 'Tăng cấp/Kỹ năng Thần Binh', module: '', route: 'tắt theo chính sách người dùng', automatic: false }], [641, { name: 'Tăng cấp/Kỹ năng Phi Phong', module: '', route: 'tắt theo chính sách người dùng', automatic: false }],
      [642, { name: 'Ảo Hóa Phi Phong – Trân', module: 'esm/01-red-dot-module.mjs', route: 'native cloak mgcLv([showId]); only eligible Trân-tier item and owned materials; await model ACK', automatic: true }], [643, { name: 'Ảo Hóa Phi Phong – Cực', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); only eligible Cực-tier item and owned materials; await model ACK', automatic: true }], [644, { name: 'Ảo Hóa Phi Phong – Huyền', module: 'esm/01-red-dot-module.mjs', route: 'native cloak mgcLv([showId]); only eligible Huyền-tier item and owned materials; await model ACK', automatic: true }], [645, { name: 'Ảo Hóa Phi Phong – Điển', module: 'esm/01-red-dot-module.mjs', route: 'native cloak mgcLv([showId]); only eligible Điển-tier item and owned materials; await model ACK', automatic: true }], [955, { name: 'Ảo Hóa Phi Phong – Tàng', module: 'esm/01-red-dot-module.mjs', route: 'native cloak mgcLv([showId]); only eligible Tàng-tier item and owned materials; await model ACK', automatic: true }],
      [23, { name: 'Ảo Hóa Thần Binh – Trân (ID cũ)', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); legacy red ID for Trân; wait for model ACK', automatic: true }], [24, { name: 'Ảo Hóa Thần Binh – Cực (ID cũ)', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); legacy red ID for Cực; wait for model ACK', automatic: true }], [25, { name: 'Ảo Hóa Thần Binh – Huyền (ID cũ)', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); legacy red ID for Huyền; wait for model ACK', automatic: true }], [26, { name: 'Ảo Hóa Thần Binh – Điển (ID cũ)', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); legacy red ID for Điển; wait for model ACK', automatic: true }], [872, { name: 'Ảo Hóa Thần Binh – Tàng (ID cũ)', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv([showId]); legacy red ID for Tàng; wait for model ACK', automatic: true }],
      [33, { name: 'Phụ Hồn Linh Dực', module: 'esm/01-red-dot-module.mjs', route: 'native refineLev theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true }], [29, { name: 'Ảo Hóa Linh Dực loại 3', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [30, { name: 'Ảo Hóa Linh Dực loại 4', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [31, { name: 'Ảo Hóa Linh Dực loại 5', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [32, { name: 'Ảo Hóa Linh Dực loại 6', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [871, { name: 'Ảo Hóa Linh Dực loại 7', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [28, { name: 'Tăng cấp/Kỹ năng Linh Dực', module: '', route: 'tắt theo chính sách người dùng', automatic: false }],
      [148, { name: 'Phụ Hồn Thời Trang', module: 'esm/01-red-dot-module.mjs', route: 'native addFashRefine theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true }], [145, { name: 'Ảo Hóa Thời Trang loại 3', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [144, { name: 'Ảo Hóa Thời Trang loại 4', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [146, { name: 'Ảo Hóa Thời Trang loại 5', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [147, { name: 'Ảo Hóa Thời Trang loại 6', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [873, { name: 'Ảo Hóa Thời Trang loại 7', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }],
      [155, { name: 'Phụ Hồn Linh Tí', module: 'esm/01-red-dot-module.mjs', route: 'native addHandRefine theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true }], [152, { name: 'Ảo Hóa Linh Tí loại 3', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [151, { name: 'Ảo Hóa Linh Tí loại 4', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [153, { name: 'Ảo Hóa Linh Tí loại 5', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [154, { name: 'Ảo Hóa Linh Tí loại 6', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [874, { name: 'Ảo Hóa Linh Tí loại 7', module: 'esm/01-red-dot-module.mjs', route: 'native quality-tier illusion handler; owned materials and SVIP limit required; wait for server ACK; no purchases', automatic: true }], [150, { name: 'Tăng cấp Linh Tí', module: '', route: 'tắt theo chính sách người dùng', automatic: false }],
      [688, { name: 'Ảo Hóa Hóa Linh – Trân', module: '', route: 'chưa trace RPC Hóa Linh trong client; catalog-only, không chạy nhầm model Phi Phong', automatic: false }], [689, { name: 'Ảo Hóa Hóa Linh – Cực', module: '', route: 'chưa trace RPC Hóa Linh trong client; catalog-only, không chạy nhầm model Phi Phong', automatic: false }], [690, { name: 'Ảo Hóa Hóa Linh – Huyền', module: '', route: 'chưa trace RPC Hóa Linh trong client; catalog-only, không chạy nhầm model Phi Phong', automatic: false }], [691, { name: 'Ảo Hóa Hóa Linh – Điển', module: '', route: 'chưa trace RPC Hóa Linh trong client; catalog-only, không chạy nhầm model Phi Phong', automatic: false }], [8, { name: 'Ảo Hóa Thú Cưỡi tăng bậc', module: 'esm/01-red-dot-module.mjs', route: 'native riseRideMgcShow(id), giữ điều kiện vật phẩm và SVIP; chờ server ACK', automatic: true }], [10, { name: 'Ảo Hóa Linh Thú (ID cũ)', module: '', route: 'ID cũ sai mapping; giữ tắt, dùng red dot 4', automatic: false }],
      [9, { name: 'Kỹ năng tiến cấp Thú Cưỡi', module: '', route: 'giữ nguyên, chưa được yêu cầu tự động', automatic: false }], [11, { name: 'Kỹ năng tiến cấp Thú Cưỡi', module: '', route: 'giữ nguyên, chưa được yêu cầu tự động', automatic: false }],
      [12, { name: 'Tiến cấp Thú Cưỡi – Chúc Phúc', module: 'esm/01-red-dot-module.mjs', route: 'ưu tiên red dot 12; ép cờ bollZiDong=false trước khi gọi rankRide để game không tự mua đá bằng KNB; chỉ chạy khi đủ vật liệu miễn phí trong túi; chờ ACK', automatic: false }],
      [13, { name: 'Tu Luyện Thú Cưỡi', module: 'esm/01-red-dot-module.mjs', route: 'native riseRideRefine([type,0]); kiểm tra nguyên liệu/cấp và chờ ACK', automatic: false }],
      [105, { name: 'Pháp Trận Thú Cưỡi – Trận', module: 'esm/01-red-dot-module.mjs', route: 'native magicLev(id) trên pháp trận đã kích hoạt; chờ ACK', automatic: false }],
      [106, { name: 'Pháp Trận Thú Cưỡi – Cục', module: 'esm/01-red-dot-module.mjs', route: 'native magicLev(id) trên pháp trận đã kích hoạt; chờ ACK', automatic: false }],
      [107, { name: 'Pháp Trận Thú Cưỡi – Tuyệt', module: 'esm/01-red-dot-module.mjs', route: 'native magicLev(id) trên pháp trận đã kích hoạt; chờ ACK', automatic: false }],
      [44, { name: "Boss Mãn Hoang – Khiêu chiến tầng cao nhất", module: "src/03-daily-core.js", route: "khi red dot 44 hoạt động, dùng getMaxCCEnter() để chọn tầng cao nhất đã mở, vào bằng rqEtScene(map, layer), lần lượt chọn boss còn sống và thoát sau khi hạ hết; không dùng thể lực đơn, mua lượt hoặc tiêu KNB", automatic: true }],
      [53, { name: 'Phó Bản Nhóm – EXP (main mời clone)', module: 'esm/01-red-dot-module.mjs', route: 'chỉ main có red dot 53 mở phòng EXP map 2091; mời đúng clone và chờ clone vào; sau đó bắt đầu ghép ngay cả khi đội mới có 2 acc để người chơi khác ghép vào, tự bắt đầu khi đủ 4; không mua lượt/KNB', automatic: true }],
      [58, { name: 'Vòng quay Rune', module: '', route: 'thưởng ngày khi đã có tầng hoàn thành, hoặc còn thưởng lớn; không tự quay', automatic: false }],
      [73, { name: 'Càn quét phó bản', module: '', route: 'tính năng 107 mở, clearTime = 0, cấp-1 >= 80; không tự quét', automatic: false }],
      [84, { name: 'Nhiệm vụ Tiên Phủ – nhận nhiệm vụ hoàn thành và mốc năng động', module: 'esm/01-red-dot-module.mjs', route: 'native getXianFuTaskAward([id]) for completed tasks; getXianFuActivaAward([index]) for earned milestones; one at a time and wait for server state', automatic: true }],
      [635, { name: 'Ngoại Hình Tiên Phủ – Tăng cấp', module: 'esm/01-red-dot-module.mjs', route: 'native FeedXianFuShow; only owned feed material; wait for feed-level ACK', automatic: true }],
      [636, { name: 'Ngoại Hình Tiên Phủ – Kích hoạt/nâng cấp kỹ năng', module: 'esm/01-red-dot-module.mjs', route: 'native AddXianFuShowSkillLevel(skillId); meet feed-level gate; wait for skill-level ACK', automatic: true }],
      [637, { name: 'Ngoại Hình Tiên Phủ – Kích hoạt/nâng bậc Ảo Hóa', module: 'esm/01-red-dot-module.mjs', route: 'native AddXianFuMagicShow(id); owned material and SVIP gate; wait for show-level ACK', automatic: true }],
      [638, { name: 'Ngoại Hình Tiên Phủ – Tu Luyện Phụ Hồn', module: 'esm/01-red-dot-module.mjs', route: 'native AddXianFuShowRefine(type,flag); only owned material; wait for refine-level ACK', automatic: true }],
      [817, { name: 'Ngoại Hình Tiên Phủ – Kích hoạt/nâng cấp kỹ năng Ảo Hóa', module: 'esm/01-red-dot-module.mjs', route: 'native ActiveXianFuSkill(showId); require owned illusion and native skill readiness; wait for skill ACK', automatic: true }],
      [76, { name: 'Tiên Phủ – Nhận Tụ Linh Trận', module: 'esm/01-red-dot-module.mjs', route: 'red dot 76; native getBuildProduceAward([0]); chờ trạng thái công trình xác nhận', automatic: true }],
      [77, { name: 'Tiên Phủ – Nhận Tụ Bảo Bồn', module: 'esm/01-red-dot-module.mjs', route: 'red dot 77; native getBuildProduceAward([1]); chờ trạng thái công trình xác nhận', automatic: true }],
      [78, { name: 'Tiên Phủ – Nhận và luyện chế', module: 'esm/01-red-dot-module.mjs', route: 'red dot 78; nhận lò hoàn thành, luyện từng loại theo thứ tự với số lượng khả dụng tối đa; không mua hoặc hoàn tất nhanh', automatic: true }],
      [85, { name: 'Đồ Giám Dị Thú – Lam', module: 'esm/01-red-dot-module.mjs', route: 'native PromoteIllustratedHandbook([id]) khi còn cấp kế và đủ nguyên liệu; chờ hbList/hbSP cập nhật', automatic: true }],
      [86, { name: 'Đồ Giám Dị Thú – Tím', module: 'esm/01-red-dot-module.mjs', route: 'native PromoteIllustratedHandbook([id]) khi còn cấp kế và đủ nguyên liệu; chờ hbList/hbSP cập nhật', automatic: true }],
      [87, { name: 'Đồ Giám Dị Thú – Cam', module: 'esm/01-red-dot-module.mjs', route: 'native PromoteIllustratedHandbook([id]) khi còn cấp kế và đủ nguyên liệu; chờ hbList/hbSP cập nhật', automatic: true }],
      [88, { name: 'Đồ Giám Dị Thú – Đỏ', module: 'esm/01-red-dot-module.mjs', route: 'native PromoteIllustratedHandbook([id]) khi còn cấp kế và đủ nguyên liệu; chờ hbList/hbSP cập nhật', automatic: true }],
      [260, { name: 'Tầm Bảo Trang Bị', module: 'esm/01-red-dot-module.mjs', route: 'loại 0, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [261, { name: 'Tầm Bảo Pháp Bảo', module: 'esm/01-red-dot-module.mjs', route: 'loại 4, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [263, { name: 'Tầm Bảo Đỉnh Cao', module: 'esm/01-red-dot-module.mjs', route: 'loại 1, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [264, { name: 'Tầm Bảo Tinh Thạch', module: 'esm/01-red-dot-module.mjs', route: 'loại 2, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [265, { name: 'Tầm Bảo Tiên Duyên', module: 'esm/01-red-dot-module.mjs', route: 'loại 9, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [266, { name: 'Tầm Bảo Thánh Tôn', module: 'esm/01-red-dot-module.mjs', route: 'loại 10, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [267, { name: 'Tầm Bảo Quái Bàn', module: 'esm/01-red-dot-module.mjs', route: 'loại 11, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [680, { name: 'Tầm Bảo Thánh Trang', module: 'esm/01-red-dot-module.mjs', route: 'loại 15, chỉ lượt đầu miễn phí hằng ngày bằng c_sendXunBao; chờ server ACK', automatic: true }],
      [306, { name: 'Vòng Quay Nạp – Nhận mốc thưởng miễn phí', module: 'esm/01-red-dot-module.mjs', route: 'native getPayRewardReward() only when rewardList contains a state-1 milestone; never call paid payRewardRun()', automatic: true }],
      [308, { name: 'Quà còn lượt mua', module: '', route: 'sự kiện chưa kết thúc và còn suất mua; không tự mua', automatic: false }],
      [309, { name: 'Tranh mua còn lượt', module: '', route: 'SoaringPanicBuying, chưa kết thúc và chưa mua hết; không tự mua', automatic: false }],
      [347, { name: 'Đoạt Bảo Phi Thăng', module: '', route: 'cờ soarduobao nút 250, mặc định bật đến khi mở nút; không tự vào', automatic: false }],
      [387, { name: 'Phúc Oa – Bồi dưỡng cấp Tiên Linh', module: 'esm/01-red-dot-module.mjs', route: 'native onFuwaBaseInfoUpReq([fuwaId]) only when game checker confirms next level and owned materials; await server ACK', automatic: true }],
      [388, { name: 'Phúc Oa – Bổ Sung', module: 'esm/01-red-dot-module.mjs', route: 'native onFuwaFeedReq([ownedItemId]) while native feed checker allows; use inventory only and wait for feedTimes ACK', automatic: true }],
      [389, { name: 'Phúc Oa – Tiên Kỹ / Quà Đăng Nhập', module: 'esm/01-red-dot-module.mjs', route: 'route by native state: upgrade eligible Phúc Oa Immortal Skill, or claim active login-event reward; no purchases', automatic: true }],
      [397, { name: 'Bảng xếp hạng còn lượt thích', module: '', route: 'likeRemainTms > 0; không tự thích', automatic: false }],
      [403, { name: 'Tổng dấu đỏ Chiến Đội', module: '', route: 'gộp đơn, thưởng hoặc điều kiện tiêu hao của đội; không tự bấm', automatic: false }],
      [406, { name: 'Chiến Đội đủ vật phẩm hoặc KNB', module: '', route: 'còn lượt cấu hình và đủ vật phẩm hoặc KNB; không tự tiêu hao', automatic: false }],
      [627, { name: 'Thủ Hộ Thủy Tinh còn lượt', module: '', route: 'tính năng 629 mở và remainTimes > 0; không tự vào hoặc mua lượt', automatic: false }],
      [682, { name: 'Boss Ma Thần – tầng cao nhất và lập đội clone', module: 'esm/01-red-dot-module.mjs', route: 'khi có thể lực miễn phí và clone đã kết nối, chọn tầng cao nhất mở được, vào bằng rqEtScene(2711,level,[],line); src/47-boss-team.js lập đội riêng và mời clone, clone chỉ nhận lời mời Ma Thần từ main; không dùng KNB/vật phẩm hồi thể lực', automatic: true }],
      [825, { name: 'Boss Liên Server – Chúa Tể Thiên Mộ (tối đa 2 lượt/ngày)', module: 'esm/01-red-dot-module.mjs', route: 'chỉ vào boss được checkOneRDByBossid xác nhận đang có red dot; chỉ dùng leftnum còn lại, tối đa 2 lượt/ngày; native rqEtScene scene 62, không mua lượt hoặc tiêu KNB', automatic: true }],
      [980, { name: 'Icon tư vấn có quà chưa bấm', module: '', route: 'chưa bấm icon; không tự bấm', automatic: false }],
      [1005, { name: 'Boss Chiến Đội còn lượt đánh', module: '', route: 'leftFightTm > 0 và chưa qua tầng cuối; không tự vào', automatic: false }],
      [1049, { name: 'Xem quảng cáo hoặc còn lượt quay', module: '', route: 'tính năng 1139 mở và còn lượt xem hoặc lượt quay; không tự xem', automatic: false }],
      [1050, { name: 'Còn lượt xem quảng cáo', module: '', route: 'tính năng 1139 mở, còn lượt xem và đã hết thời gian chờ; không tự xem', automatic: false }],
      [1051, { name: 'Hộp chuyển tiếp TP', module: '', route: 'bật khi nhận tin server tpbox; không tự nhảy', automatic: false }],
      [1052, { name: 'Tháp Ma – Nhận thưởng tầng', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận phần thưởng tầng khi canReceiveRwd đúng bằng reqGetDemonTowerLevelReward(1); không vào phó bản, không mua lượt/KNB', automatic: true }],
      [1423, { name: 'Quà Đăng Nhập – Thưởng ngày', module: '', route: 'chưa xác minh ánh xạ act trong loginAwardDefs/FitActIdToDatas — catalog-only, cần live trace; không tự nhận', automatic: false }],
      [1495, { name: 'Cộng đồng WeChat chưa tắt dấu trong ngày', module: '', route: 'weiXinCommunity, cờ lưu theo ngày còn bật; không tự bấm', automatic: false }],
      [3, { name: 'Linh Thú – Chúc Phúc tiến cấp', module: 'esm/01-red-dot-module.mjs', route: 'ưu tiên red dot 3; ép cờ _bolZD=false trước khi gọi rankPet để game không tự mua đá bằng KNB; chỉ chạy khi đủ vật liệu miễn phí trong túi; chờ ACK', automatic: true }],
      [4, { name: 'Linh Thú – Ảo Hóa tăng bậc', module: 'esm/01-red-dot-module.mjs', route: 'native riseMgcShow([id]) trên mục đã mở; kiểm tra vật liệu/SVIP và chờ ACK', automatic: true }],
      [5, { name: 'Linh Thú – Tu Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native riseRefet([type,0]); kiểm tra vật liệu/cấp và chờ ACK', automatic: true }],
      [102, { name: 'Linh Thú – Pháp Trận Trận', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv(id) trên pháp trận đã kích hoạt; kiểm tra vật liệu/SVIP và chờ ACK', automatic: true }],
      [103, { name: 'Linh Thú – Pháp Trận Cục', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv(id) trên pháp trận đã kích hoạt; kiểm tra vật liệu/SVIP và chờ ACK', automatic: true }],
      [104, { name: 'Linh Thú – Pháp Trận Tuyệt', module: 'esm/01-red-dot-module.mjs', route: 'native mgcLv(id) trên pháp trận đã kích hoạt; kiểm tra vật liệu/SVIP và chờ ACK', automatic: true }],
      [193, { name: 'Tứ Tượng có nhánh có thể tăng', module: '', route: 'Thanh Long, Bạch Hổ, Chu Tước hoặc Huyền Vũ đủ tăng sao, thiền định hoặc bồi dưỡng; tăng cấp luôn tắt', automatic: false }],
      [195, { name: 'Thánh Trang – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native getSmeltRank + oneKeySmelt; omit gold protected items and wait for server inventory ACK', automatic: true }],
      [199, { name: 'Tứ Tượng Thanh Long có thể tăng sao', module: '', route: 'tính năng 303 mở, còn sao kế và đủ điều kiện; tăng cấp luôn tắt', automatic: false }],
      [200, { name: 'Tứ Tượng Bạch Hổ có thể tăng sao', module: '', route: 'tính năng 304 mở, còn sao kế và đủ điều kiện; tăng cấp luôn tắt', automatic: false }],
      [201, { name: 'Tứ Tượng Chu Tước có thể tăng sao', module: '', route: 'tính năng 305 mở, còn sao kế và đủ điều kiện; tăng cấp luôn tắt', automatic: false }],
      [202, { name: 'Tứ Tượng Huyền Vũ có thể tăng sao', module: '', route: 'tính năng 306 mở, còn sao kế và đủ điều kiện; tăng cấp luôn tắt', automatic: false }],
      [203, { name: 'Tứ Tượng Thanh Long có thể thiền định', module: '', route: 'tính năng 303 mở, còn cấp thiền, đủ vật phẩm và chưa đầy lượt; tăng cấp luôn tắt', automatic: false }],
      [204, { name: 'Tứ Tượng Bạch Hổ có thể thiền định', module: '', route: 'tính năng 304 mở, còn cấp thiền, đủ vật phẩm và chưa đầy lượt; tăng cấp luôn tắt', automatic: false }],
      [205, { name: 'Tứ Tượng Chu Tước có thể thiền định', module: '', route: 'tính năng 305 mở, còn cấp thiền, đủ vật phẩm và chưa đầy lượt; tăng cấp luôn tắt', automatic: false }],
      [206, { name: 'Tứ Tượng Huyền Vũ có thể thiền định', module: '', route: 'tính năng 306 mở, còn cấp thiền, đủ vật phẩm và chưa đầy lượt; tăng cấp luôn tắt', automatic: false }],
      [238, { name: 'Lôi Đình có vị trí tăng cấp', module: 'esm/01-red-dot-module.mjs', route: 'đủ nguyên liệu và điều kiện mở vị trí; native ThunderEquipUpgrade(id, pos); chờ cấp server xác nhận', automatic: true }],
      [239, { name: 'Lôi Đình có thể tiến bậc', module: '', route: 'chưa tự động tiến bậc', automatic: false }],
      [255, { name: 'Phó bản bang hội còn lượt', module: '', route: 'có bang, cấp-1 >= 65, tính năng 158 mở, còn lượt và chưa xem dấu; không tự vào', automatic: false }],
      [276, { name: 'Túi Tầm Bảo còn vật phẩm', module: '', route: 'túi loại 4 còn đồ; không tự dùng', automatic: false }],
      [346, { name: 'Vui Vẻ Cuồng Nhiệt – Nhận nhiệm vụ và mốc điểm', module: 'esm/01-red-dot-module.mjs', route: 'claim completed tasks first for points, then claim reached point milestones; native claim RPCs only, no spending', automatic: true }],
      [370, { name: 'Cửu Tiêu Lệnh – Thưởng cấp miễn phí', module: 'esm/01-red-dot-module.mjs', route: 'nhận mốc miễn phí bằng Tbyh chỉ khi goldenState=0; bỏ qua nhánh vàng và không mua cấp', automatic: true }],
      [371, { name: 'Nhiệm vụ giai đoạn Cửu Tiêu Lệnh', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận nhiệm vụ trạng thái 1 bằng Ttmx([id]); không tự đi tới mục tiêu', automatic: true }],
      [372, { name: 'Nhiệm vụ mùa Cửu Tiêu Lệnh', module: 'esm/01-red-dot-module.mjs', route: 'chỉ nhận nhiệm vụ trạng thái 1 bằng Tqjh([id]); không tự đi tới mục tiêu', automatic: true }],
      [373, { name: 'Gói EXP Cửu Tiêu Lệnh', module: '', route: 'yêu cầu trạng thái vàng; tắt theo yêu cầu không nạp/tiêu KNB', automatic: false }],
      [695, { name: 'Tiên nhân thường mạnh hơn đang mặc', module: '', route: 'túi hoặc kỹ năng không phải nhẫn có lực chiến cao hơn món yếu nhất; không tự thay', automatic: false }],
      [999, { name: 'Túi còn trang bị tiên nhân có dữ liệu phụ', module: '', route: 'túi loại 8 còn món có mảng dữ liệu phụ; không tự thao tác', automatic: false }],
    ]);
    const navigatorIds = new Set([249]);
    const registeredHandlers = new Map();
    let redDotControls = { groups: {}, ids: {} };
    let ignoredControlKeys = [];
    const redScanMs = 10000;
    // HARD POLICY (Abigail, 2026-12-15): never touch Thần Binh, Thời Trang,
    // Linh Dực, Linh Tí, Phi Phong, bồi dưỡng Linh Thú, bồi dưỡng Ngự Thú —
    // upgrade, illusion (ảo hóa), soul (phụ hồn), rank/refine/formation alike.
    // Catalog-only: register() drops their handlers, dispatch/direct lanes
    // refuse them, controls cannot re-enable them.
    const levelUpOff = new Set([0,
      22, 23, 24, 25, 26, 27, 872,          // Thần Binh
      144, 145, 146, 147, 148, 873,        // Thời Trang
      28, 29, 30, 31, 32, 33, 871,         // Linh Dực
      150, 151, 152, 153, 154, 155, 874,   // Linh Tí
      641, 642, 643, 644, 645, 646, 955,   // Phi Phong
      1, 3, 4, 5, 10, 102, 103, 104,       // bồi dưỡng Linh Thú
      7, 8, 9, 11, 12, 13, 105, 106, 107,  // bồi dưỡng Ngự Thú
    ]);
    const noTouchName = meta => /than binh|thoi trang|linh duc|linh ti\b|phi phong|boi duong linh thu|boi duong ngu thu/
      .test(String(meta?.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd').toLowerCase());
    // Reward-choice blacklist (live 2026-12-17 Thẻ Tuần): claim committed
    // server-side (count 16->0, today-claimed up) and opened a choose
    // upgrade-stone popup defaulting Linh Dực 96/96; closing X did not
    // undo the claim. Any reward whose item name is a choose/upgrade-stone
    // box or names a no-touch system is excluded BEFORE claim/open.
    const normName = v => String(v ?? '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
    const noTouchRewardChoice = (name, itemId, options) => {
      if (W.KVPV_REWARD_GUARD?.check?.(itemId, options)?.blocked) return true;
      const n = normName(name);
      return /chon.*da|da.*tu chon|da tang cap|upgrade stone/.test(n) ||
        /than binh|thoi trang|linh duc|linh ti\b|phi phong|boi duong linh thu|boi duong ngu thu|da linh thu|da ngu thu|da thu cuoi/.test(n);
    };
    const rewardItemName = itemId => {
      const id = Number(itemId);
      if (!Number.isSafeInteger(id) || id <= 0) return '';
      return String(W._et?.getNameById?.(id) ?? W._et?.getCfgById?.(id)?.[1] ?? '');
    };
    for (const [id, meta] of redCatalog) if (levelUpOff.has(id) || noTouchName(meta)) {
      if (noTouchName(meta)) levelUpOff.add(id);
      meta.automatic = false;
      meta.route = 'tắt cứng theo chính sách người dùng — không động vào hệ này';
    }
    let redAt = -Infinity, redActive = new Set(), redAudit = [], cloakRpRefreshAt = -Infinity, thanhVanRedRefreshAt = -Infinity;
    // Red-dot-driven architecture (Abigail 2026-12-25): the game already
    // signals change via red dots, so modules sleep until their dot
    // changes. inspectRed diffs each scan and publishes added/removed on
    // KVPV_RED_DOT_BUS; subscribers wake only then, with a slow resync
    // fallback for state that changes without a dot. Event/boss/TQ
    // schedule modules, safety and in-combat cast keep running: red dots
    // do not announce timed windows or combat state.
    /* ---- Bus thay đổi chấm đỏ + chấm đỏ lạ ---- */
    const redBus = { version: 0, lastChangeAt: 0, subscribers: new Set(), wakeIds: new Set(),
      lastDispatchAt: new Map(), resyncAt: 0, dispatched: 0, skippedSleeping: 0 };
    const redResyncMs = 60000, redRewakeMs = 15000;
    function publishRedChange(added, removed, at) {
      if (!added.length && !removed.length) return;
      redBus.version++; redBus.lastChangeAt = at;
      for (const id of added) redBus.wakeIds.add(id);
      const event = { version: redBus.version, at, added, removed, active: [...redActive] };
      for (const fn of [...redBus.subscribers]) { try { fn(event); } catch (_) {} }
    }
    W.KVPV_RED_DOT_BUS = Object.freeze({
      subscribe(fn) { if (typeof fn !== 'function') return () => {};
        redBus.subscribers.add(fn); return () => redBus.subscribers.delete(fn); },
      active: () => [...redActive], version: () => redBus.version,
      lastChangeAt: () => redBus.lastChangeAt,
      status: () => ({ version: redBus.version, lastChangeAt: redBus.lastChangeAt,
        subscribers: redBus.subscribers.size, wakePending: redBus.wakeIds.size,
        dispatched: redBus.dispatched, skippedSleeping: redBus.skippedSleeping,
        resyncMs: redResyncMs, rewakeMs: redRewakeMs }) });
    // Client knows ~1452 rpIds, bot catalog ~247 (RED_DOT_CLIENT_MAP): a lit
    // parent icon after bot work is usually an uncovered child id, not a
    // stuck bot. Record active ids outside the catalog (deduped, capped) so
    // leftover red is explainable and missing coverage can be mined live.
    // Logging only; dispatch behavior unchanged.
    const unknownRedSeen = new Map(), unknownRedCap = 256;
    function unknownRedSnapshot() {
      const active = [...redActive].filter(id => !redCatalog.has(id)).slice(0, 64);
      const seen = [...unknownRedSeen.values()].filter(e => !redCatalog.has(e.id))
        .sort((a, b) => b.lastAt - a.lastAt).slice(0, 64)
        .map(e => ({ id: e.id, firstAt: e.firstAt, lastAt: e.lastAt, scans: e.scans }));
      return { active, seen, seenCount: seen.length, cap: unknownRedCap };
    }
    // ===== Singularity red-dot learner (bounded recursion) =====
    // Loop: observe lit ids -> classify -> existing verified handlers act
    // (learner itself NEVER sends RPC/clicks) -> observe clear/stuck outcome
    // -> per-id stats persisted locally -> trust adapts blocking order only
    // -> unknown/catalog-only evidence ranks a proposal queue for the next
    // code round. Learning cannot weaken any safety gate, spend, or edit code.
    /* ---- Singularity learner (bounded recursion) ---- */
    const learnerCap = 512, learnerStuckMs = 30 * 60000;
    const learnerKey = 'kvpv_red_learner_' + String(W.__KVPV_OWN_ACTOR_ID || 'unknown');
    const learnerStats = new Map(), learnerLitSince = new Map();
    let learnerLoaded = false, learnerSavedAt = 0, learnerScans = 0;
    function learnerLoad() {
      if (learnerLoaded) return; learnerLoaded = true;
      try {
        const raw = JSON.parse(W.localStorage?.getItem?.(learnerKey) || 'null');
        for (const [id, s] of Object.entries(raw?.stats || {}).slice(0, learnerCap)) {
          const n = Number(id); if (!Number.isSafeInteger(n) || n < 0 || !s || typeof s !== 'object') continue;
          learnerStats.set(n, { episodes: +s.episodes || 0, litScans: +s.litScans || 0,
            successes: +s.successes || 0, failures: +s.failures || 0, clears: +s.clears || 0,
            totalClearMs: +s.totalClearMs || 0, firstAt: +s.firstAt || 0, lastAt: +s.lastAt || 0,
            lastOutcome: String(s.lastOutcome || ''), coLit: (s.coLit && typeof s.coLit === 'object') ? s.coLit : {} });
        }
      } catch (_) {}
    }
    function learnerSave(now, force) {
      if (!force && now - learnerSavedAt < 30000) return; learnerSavedAt = now;
      try { W.localStorage?.setItem?.(learnerKey, JSON.stringify({ v: 1, stats: Object.fromEntries([...learnerStats].slice(0, learnerCap)) })); } catch (_) {}
    }
    function learnerClass(id) {
      const meta = redCatalog.get(id);
      if (!meta) return 'unknown';
      if (meta.automatic === true) return 'handler';
      const route = String(meta.route || '');
      if (/KNB|Nguyên Bảo|vé|ticket/i.test(route) && /catalog-only|tốn|chi tiêu/i.test(route)) return 'costing';
      if (/catalog-only|chưa có handler|thiếu handler/i.test(route)) return 'catalog_only';
      return 'catalog';
    }
    function learnerTrust(s) {
      const n = (s?.successes || 0) + (s?.failures || 0);
      if (!n) return { score: 0.5, level: 'unproven', samples: 0 };
      const score = (s.successes + 1) / (n + 2);
      return { score, samples: n, level: n >= 5 && score >= 0.75 ? 'trusted' : n >= 5 && score <= 0.4 ? 'distrusted' : 'learning' };
    }
    function learnerObserve(now) {
      learnerLoad(); learnerScans++;
      for (const id of redActive) {
        let s = learnerStats.get(id);
        if (!s) { if (learnerStats.size >= learnerCap) continue;
          s = { episodes: 0, litScans: 0, successes: 0, failures: 0, clears: 0, totalClearMs: 0, firstAt: now, lastAt: now, lastOutcome: '', coLit: {} };
          learnerStats.set(id, s); }
        s.litScans++; s.lastAt = now;
        if (!learnerLitSince.has(id)) {
          learnerLitSince.set(id, now); s.episodes++;
          // Co-lit evidence only at episode start (no scan inflation), capped.
          if (learnerClass(id) !== 'handler')
            for (const other of redActive) { if (other === id) continue;
              const k = String(other);
              if (s.coLit[k] !== undefined || Object.keys(s.coLit).length < 8) s.coLit[k] = (s.coLit[k] || 0) + 1; }
        } else if (learnerClass(id) === 'handler' && now - learnerLitSince.get(id) >= learnerStuckMs) {
          s.failures++; s.lastOutcome = 'stuck_timeout'; learnerLitSince.set(id, now);
          recordHealthEvent('red_learner_stuck', { redId: id });
        }
      }
      for (const [id, since] of [...learnerLitSince]) {
        if (redActive.has(id)) continue;
        learnerLitSince.delete(id);
        const s = learnerStats.get(id); if (!s) continue;
        s.clears++; s.totalClearMs += Math.max(0, now - since); s.lastAt = now;
        if (learnerClass(id) === 'handler') { s.successes++; s.lastOutcome = 'cleared_handler'; }
        else s.lastOutcome = 'cleared_external';
      }
      learnerSave(now, false);
    }
    function learnerProposals(limit = 20) {
      learnerLoad();
      return [...learnerStats].filter(([id]) => learnerClass(id) !== 'handler')
        .map(([id, s]) => { const meta = redCatalog.get(id), cls = learnerClass(id);
          const co = Object.entries(s.coLit).sort((a, b) => b[1] - a[1]).slice(0, 5)
            .map(([other, count]) => ({ id: Number(other), count, name: String(redCatalog.get(Number(other))?.name || '') }));
          const score = s.episodes * 10 + Math.min(s.litScans, 200) + co.length * 5 - (cls === 'costing' ? 1000 : 0);
          return { id, name: String(meta?.name || ''), class: cls, score, episodes: s.episodes,
            litScans: s.litScans, clears: s.clears, lastOutcome: s.lastOutcome, coLit: co,
            route: String(meta?.route || 'unknown: mine client trigger + RPC before any handler'),
            action: cls === 'costing' ? 'never_auto_spend' : 'verify_client_then_handler' }; })
        .sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.min(64, limit)));
    }
    function learnerSnapshot() {
      learnerLoad();
      const rows = [...learnerStats].map(([id, s]) => ({ id, class: learnerClass(id),
        name: String(redCatalog.get(id)?.name || ''), episodes: s.episodes, litScans: s.litScans,
        successes: s.successes, failures: s.failures, clears: s.clears,
        avgClearMs: s.clears ? Math.round(s.totalClearMs / s.clears) : null,
        lastOutcome: s.lastOutcome, trust: learnerTrust(s) }));
      return { scans: learnerScans, tracked: rows.length, cap: learnerCap,
        trusted: rows.filter(r => r.trust.level === 'trusted').sort((a, b) => b.trust.score - a.trust.score).slice(0, 16),
        distrusted: rows.filter(r => r.trust.level === 'distrusted').sort((a, b) => a.trust.score - b.trust.score).slice(0, 16),
        proposals: learnerProposals(20),
        brakes: 'learner never sends RPC/clicks, never spends, cannot weaken gates' };
    }
    W.KVPV_RED_DOT_LEARNER = Object.freeze({ status: learnerSnapshot, proposals: learnerProposals,
      exportReport: () => JSON.stringify({ at: Date.now(), ...learnerSnapshot() }, null, 2) });
    let lastTickAt = 0, pluginSyncAt = -Infinity, builtinSyncAt = -Infinity, builtinDispatch = null, builtinDispatchOwner = null, auditAt = -Infinity, auditSignature = '';
    let watchdogTimer = null;
    /* ---- Sức khỏe runtime + watchdog handler ---- */
    const runtimeHealth = {
      lastTickStartedAt: 0, lastTickCompletedAt: 0, lastTickDurationMs: 0, consecutiveTickErrors: 0,
      timerRecoveries: 0, lastRecoveryAt: 0, lastRecovery: '', lastHandlerId: null, events: [],
      // Read-only timing for lag attribution: no new timers, no behavior change.
      tickRuns: 0, maxTickDurationMs: 0, slowTicks: 0, tickDurationTotalMs: 0,
      inspectScans: 0, maxInspectMs: 0, inspectTotalMs: 0, stageRuns: 0, maxStageMs: 0, stageTotalMs: 0, builtinSyncs: 0, pluginCatalogWrites: 0, smeltAckSweeps: 0, smeltAckDetectCount: 0, smeltAckDetectTotalMs: 0, smeltAckDetectMaxMs: 0, composeAckDetectCount: 0, composeAckDetectTotalMs: 0, composeAckDetectMaxMs: 0, mailEvents: 0, coBaoEvents: 0, adventureEvents: 0, xianfuEvents: 0, pendingSweeps: 0, pendingSweepTotalMs: 0, maxPendingSweepMs: 0, slowPendingSweeps: 0, lastPendingSweepMs: 0, slowestStepName: null, slowestStepMs: 0, slowSteps: 0, rwCalls: 0, rwTotalMs: 0, rwMaxMs: 0, catalogCalls: 0, catalogTotalMs: 0, catalogMaxMs: 0, bagNewEvents: 0, fusionInfoEvents: 0, wearEvents: 0, holyWearEvents: 0, bagChangeEvents: 0, bagProbeCoalesced: 0, smeltProbeRuns: 0, smeltProbeDelayTotalMs: 0, smeltProbeDelayMaxMs: 0, holyInfoEvents: 0, equipInfoEvents: 0, taskAwardEvents: 0, taskSingleEvents: 0, mailStateEvents: 0, magicInfoEvents: 0, magicActEvents: 0, rideInfoEvents: 0, sweepCoalesced: 0, adventureInfoEvents: 0, xianfuInfoEvents: 0, resolveReplyEvents: 0, petRefineEvents: 0, awardLvEvents: 0, cpAwardEvents: 0, helpInfoEvents: 0, inspEvents: 0, inspStateEvents: 0, autoInspEvents: 0, cpTimesEvents: 0, cpUpdEvents: 0, broadEndEvents: 0, broadWareEvents: 0, broadIncomeEvents: 0, broadStarEvents: 0, updRecordEvents: 0, joinAwardEvents: 0, ranksEvents: 0, synTimeEvents: 0, bsTimesEvents: 0, bsPromptEvents: 0, bsDeathEvents: 0, cpSceneEvents: 0, sceneOpEvents: 0, preActEvents: 0, impActEvents: 0, namActEvents: 0, namedInfoEvents: 0, dtInitEvents: 0, dtUpdEvents: 0, soulReplyEvents: 0, signInfoEvents: 0, signResultEvents: 0, bsDicEvents: 0, bsDic2Events: 0, actOpenEvents: 0, actOpenReplyEvents: 0, actOpen2Events: 0, fcStateEvents: 0, seveDayEvents: 0, curLvEvents: 0, guideEvents: 0, curLv2Events: 0, guide2Events: 0, cardPickEvents: 0, cardPickCfgEvents: 0, pickMoveEvents: 0, pickMove2Events: 0, curLv3Events: 0, guideListEvents: 0, curGuideEvents: 0, forceFurnitureEvents: 0, clockTmEvents: 0, speedRateEvents: 0, dUpValEvents: 0, xO1Events: 0, xO2Events: 0, xO3Events: 0, xO4Events: 0, updUnitEvents: 0, updRichEvents: 0, guideInfoEvents: 0, guideInfo2Events: 0, guideInfo3Events: 0, checkRpEvents: 0, checkRp2Events: 0, giftPointEvents: 0, evt5174Events: 0, smallGameEvents: 0, guideEvtEvents: 0, chanKhiEvents: 0, evt5178Events: 0, rp5179Events: 0, maxFiEvents: 0, goldNEvents: 0, moneyEvents: 0, catchEvtEvents: 0, customizeEvents: 0, nguyenBaoEvents: 0, customize2Events: 0, customize3Events: 0, evt5189Events: 0, smallGame2Events: 0, guide2EvtEvents: 0, chanKhi2Events: 0, mainRpEvents: 0, oneKeyEvents: 0, oneKey2Events: 0, oneKey3Events: 0, evt5198Events: 0, equip5199Events: 0, thayTheEvents: 0, searchSelectEvents: 0, evt5206Events: 0, evt5207Events: 0, checkRp5208Events: 0, bornLevEvents: 0, checkRp5211Events: 0, skill5212Events: 0, skill5213Events: 0, evt5214Events: 0, dotDis5215Events: 0, dotDis5216Events: 0, evt5217Events: 0, evt5218Events: 0, upLevaeRpEvents: 0, dotDis5220Events: 0, cuongHoa5221Events: 0, dotDis5222Events: 0, evt5223Events: 0, evt5224Events: 0, smeltBlockedCleared: 0, smeltChains: 0, smeltCooldownProbes: 0
    };
    const handlerHealth = new Map();
    const handlerFailureLimit = 3, handlerQuarantineMs = 30000, handlerMaxQuarantines = 3, watchdogTimeoutMs = 15000;
    // A handler disabled after repeated errors used to stay disabled for the rest
    // of the session: `state.disabled` had one writer and no clearer, so a single
    // transient throw (null during a scene switch, a hot-reload race) killed that
    // red-dot feature until F5. Re-arm it after a bounded cooldown instead. The
    // crash-loop guard is preserved: re-arming resets `recoveries`, so a handler
    // that is genuinely broken must burn the full failure -> 30s quarantine ->
    // 3 quarantines budget again before it is disabled once more.
    const handlerDisableRetryMs = 300000;
    const redDotWaitTimeoutMs = 30000, redDotWaitQueue = new Map();
    const redDotFailureCooldownMs = 30000, redDotFailureQueue = new Map();
    let redDotDeferralSequence = 0, lastRedDotWaitRefreshAt = -Infinity;
    let svipPending = null;
    function recordHealthEvent(type, detail = {}) {
      runtimeHealth.events.push({ at: Date.now(), type, ...detail });
      if (runtimeHealth.events.length > 16) runtimeHealth.events.splice(0, runtimeHealth.events.length - 16);
    }
    // KVPV_V8.report() re-scans every RP key (~1452 native calls + sort).
    // handlersFor() runs per lit dot in the audit, so calling report() there
    // multiplied that scan by the number of lit dots every tick. Cache the
    // plugin list; it only changes when modules register.
    let pluginCache = null, pluginCacheAt = -Infinity;
    /* ---- Plugin catalog + quét chấm đỏ ---- */
    function pluginList() {
      const now = Date.now();
      if (pluginCache && now - pluginCacheAt < 30000) return pluginCache;
      const plugins = __getKVPV15()?.report?.()?.plugins;
      pluginCache = Array.isArray(plugins) ? plugins : [];
      pluginCacheAt = now;
      return pluginCache;
    }
    function syncPluginMappings() {
      const now = Date.now(); if (now - pluginSyncAt < 500) return; pluginSyncAt = now;
      const plugins = pluginList();
      if (!plugins.length) return;
      for (const plugin of plugins) {
        if (!Array.isArray(plugin?.redIds)) continue;
        const module = plugin.id === 'monster_plate_strength' ? 'esm/45-monster-plate.mjs' :
          String(plugin.id || '').startsWith('appearance_auto_') ? 'esm/28-appearance-auto.mjs' :
            plugin.id === 'fabao_treasure_keys' ? 'esm/34-fabao-treasure.mjs' : 'esm/01-red-dot-module.mjs';
        for (const rawId of plugin.redIds) {
          const id = Number(rawId);
          if (!Number.isSafeInteger(id) || id < 0) continue;
          const current = redCatalog.get(id);
          const handler = plugin.verified === true;
          const needsHandlerRoute = /chưa có handler/i.test(current?.route || '');
          const policyOff = /tắt (?:cứng )?theo chính sách người dùng|luôn tắt/i.test(current?.route || '');
          const next = {
            name: current?.name || plugin.name || 'Tác vụ đã đăng ký',
            module: current?.module || module,
            route: needsHandlerRoute ? `V8: ${plugin.name || plugin.id}` : current?.route || `V8: ${plugin.name || plugin.id}`,
            automatic: policyOff ? false : current && !needsHandlerRoute ? current.automatic === true : handler
          };
          // Called on blocking/catalog paths with a 500ms memo: identical
          // re-writes churned a fresh catalog object per plugin id twice
          // a second. Skip when nothing changed (metric: pluginCatalogWrites).
          if (!current || current.name !== next.name || current.module !== next.module ||
              current.route !== next.route || current.automatic !== next.automatic) {
            redCatalog.set(id, next);
            runtimeHealth.pluginCatalogWrites++;
          }
        }
      }
    }
    __esmLocal2 = syncPluginMappings;

    const svipModel = __captureESMFunction((__esmLocal3 = (() => W._Ba?._ke?._Le?.instance)), "svipModel");
    const svipRpc = __captureESMFunction((__esmLocal4 = (() => W._Ba?._ke?._bYt?.instance)), "svipRpc");
    function inspectRed(force) {
      if (!force && Date.now() - redAt < redScanMs) return;
      const scanAt = Date.now();
      redAt = scanAt;
      const rp = W._Ba?._Xo?._Ko?.instance, u = rp?._Uu;
      // Scan-failed is "unknown", not "all clear": keep the last known red set
      // so pending handlers do not mass-ACK on isActive()===false and
      // blockingRedIds() does not unblock progression on a broken model.
      if (!u || typeof rp?.getRpKeyState !== 'function') { redScanReady = false; return; }
      try {
        const keys = typeof u.keys === 'function' ? [...u.keys()] : Object.keys(u);
        // Native getRpKeyState(id) = featureGate && _Uu[id], so a falsy
        // _Uu entry can never be active: skip the native call (and its
        // feature-gate walk) for the ~700 registered-but-dark ids and
        // only verify the lit ones. inspectRed runs every dispatch tick.
        const lit = typeof u.keys === 'function' ? keys : keys.filter(id => u[id] === true);
        const prevRedActive = redActive;
        redActive = new Set(lit.slice(0, 4096).map(Number).filter(__captureESMFunction((__esmLocal6 = (id => Number.isSafeInteger(id) && id >= 0 && rp.getRpKeyState(id) === true)), "")));
        redScanReady = true; redScanEverOk = true;
        publishRedChange([...redActive].filter(id => !prevRedActive.has(id)),
          [...prevRedActive].filter(id => !redActive.has(id)), scanAt);
        try { learnerObserve(scanAt); } catch (_) {}
        for (const id of redActive) {
          if (redCatalog.has(id)) continue;
          const seen = unknownRedSeen.get(id);
          if (seen) { seen.lastAt = scanAt; seen.scans++; }
          else if (unknownRedSeen.size < unknownRedCap)
            unknownRedSeen.set(id, { id, firstAt: scanAt, lastAt: scanAt, scans: 1 });
          // Diagnostics only from the 2nd scan: the first scan can run before
          // syncBuiltInHandlers/syncPluginMappings populate the catalog.
          if (unknownRedSeen.get(id)?.scans === 2 && !redCatalog.has(id)) {
            try { __getKVPV14()?.diagnostics?.record?.(new Error('unknown_red_dot_id:' + id)); } catch (_) {}
            recordHealthEvent('unknown_red_dot', { redId: id });
          }
        }
      } catch (e) { redScanReady = false; S.lastError = String(e?.stack ?? e); return; }
      const scanMs = Date.now() - scanAt;
      runtimeHealth.inspectScans++; runtimeHealth.inspectTotalMs += scanMs;
      if (scanMs > runtimeHealth.maxInspectMs) runtimeHealth.maxInspectMs = scanMs;
    }
    __esmLocal5 = inspectRed;

    function refreshCloakRedDots() {
      const now = Date.now();
      if (now - cloakRpRefreshAt < 1000 || !owned() || now < Number(W.__KVPV_USER_UI_UNTIL || 0)) return;
      const model = W._Ba?._JJ?._QJ?.inst;
      if (typeof model?.huanhuaRp !== 'function') return;
      cloakRpRefreshAt = now;
      try { model.huanhuaRp(); redAt = -Infinity; } catch (e) { S.lastError = String(e?.stack ?? e); }
    }
    __esmLocal7 = refreshCloakRedDots;

    function refreshThanhVanRedDots() {
      const now = Date.now();
      if (now - thanhVanRedRefreshAt < 1000 || !owned() || now < Number(W.__KVPV_USER_UI_UNTIL || 0)) return;
      const model = W._Ba?._MT?.immortalsEquipStar?._q$?.ins;
      if (typeof model?.mediaCanUpByType !== 'function') return;
      thanhVanRedRefreshAt = now;
      try { for (let type = 1; type <= 4; type++)model.mediaCanUpByType(type); redAt = -Infinity; } catch (e) { S.lastError = String(e?.stack ?? e); }
    }
    __esmLocal8 = refreshThanhVanRedDots;

    // Thanh Vân event meditation and claim handling.
    function thanhVanMeditationState(redId) {
      const type = Number(redId) - 202, model = W._Ba?._MT?.immortalsEquipStar?._q$?.ins;
      const cfg = W._ft?._i$?.ins, bag = W._Ba?._Ic?._aQ?.ins;
      if (!Number.isInteger(type) || type < 1 || type > 4 || !model || !cfg || !bag || typeof cfg.getMeidaConfig !== 'function' ||
        typeof model.getMeditationCurLevel !== 'function' || typeof model.getMeditationCurCount !== 'function' ||
        typeof model.getMeditationMaxLevel !== 'function' || typeof model.getMeditationMaxCount !== 'function')
        return { ready: false, reason: 'waiting_thanh_van_meditation_data', type };
      const level = Number(model.getMeditationCurLevel(type)), count = Number(model.getMeditationCurCount(type));
      const maxLevel = Number(model.getMeditationMaxLevel(type)), maxCount = Number(model.getMeditationMaxCount(type));
      const current = cfg.getMeidaConfig(type, level), next = cfg.getMeidaConfig(type, level + 1), cost = current?.[2];
      const item = Number(cost?.[0]), need = Number(cost?.[1]), ownedCount = Number(bag.getItemCountById?.(item) || 0);
      const featureOpen = !!W._Ba?._Do?._Ho?.inst?.getFcIsOpen?.(302 + type);
      const redActive = api.isActive(redId), hasMaterials = Number.isSafeInteger(item) && item > 0 && Number.isSafeInteger(need) && need > 0 && ownedCount >= need;
      const underLimits = level < maxLevel && count < maxCount && !!next;
      const signature = type+'|'+level+'|'+count+'|'+maxLevel+'|'+maxCount+'|'+item+'|'+ownedCount; // concat signature, no JSON alloc per probe
      const ready = redActive && featureOpen && hasMaterials && underLimits;
      return {
        ready, reason: !featureOpen ? 'feature_locked' : !redActive ? 'red_dot_clear' : !underLimits ? 'meditation_limit_or_max_level' : !hasMaterials ? 'need_meditation_material' : 'ready',
        type, level, count, maxLevel, maxCount, item, need, owned: ownedCount, redActive, featureOpen, signature
      };
    }
    __esmLocal9 = thanhVanMeditationState;

    function runThanhVanMeditation(redId) {
      const T = S.thanhVanMeditation, now = Date.now(), rpc = W._Ba?._MT?.immortalsEquipStar?._PXt?.ins;
      T.blocking = false;
      if (!S.enabled || !owned() || W._Ba?._$a?.SceneUtil?.isCommonScene !== true || W._Ba?._$a?._yo?.ins?.isInMission === true ||
        now < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = T.pending, after = thanhVanMeditationState(p.redId);
        if (after.signature && after.signature !== p.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + p.redId; T.confirmed++; S.confirmed++; return; }
        if (now - p.at > 25000) { T.blocked = { ...p }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_server_ack_' + p.redId; return;
      }
      if (T.blocked) { const after = thanhVanMeditationState(T.blocked.redId); if (after.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      const state = thanhVanMeditationState(redId);
      if (!state.ready) { T.reason = state.reason; return; }
      if (now - T.lastSend < 800 || typeof rpc?.ComprehendStarBoard !== 'function') { T.reason = 'waiting_native_meditation_rpc'; return; }
      T.pending = { redId, type: state.type, before: state.signature, at: now }; T.lastSend = now; T.blocking = true; T.reason = 'waiting_server_ack_' + redId; S.sent++;
      try { const result = rpc.ComprehendStarBoard(state.type); if (result === false) throw Error('native_ComprehendStarBoard_returned_false'); }
      catch (e) { T.blocked = { ...T.pending }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal10 = runThanhVanMeditation;

    /* ---- Handler, catalog view, blockingRedIds ---- */
    function handlersFor(id) {
      if (levelUpOff.has(Number(id))) return [];
      const list = [];
      if (id === 20) list.push({ id: 'tienTheCultivation', kind: 'work', state: S.tienThe.pending ? 'waiting_ack' : S.tienThe.reason });
      if (id === 167) list.push({ id: 'tienDanUse', kind: 'work', state: S.tienDan.pending ? 'waiting_ack' : S.tienDan.reason });
      if (id === 63) list.push({ id: 'runeResolve', kind: 'work', state: S.runeResolve.pending ? 'waiting_ack' : S.runeResolve.reason });
      if (id === 27) list.push({ id: 'weaponSoul', kind: 'work', state: S.weaponSoul.pending ? 'waiting_ack' : S.weaponSoul.reason });
      if (id === 646) list.push({ id: 'cloakSoul', kind: 'work', state: S.cloakSoul.pending ? 'waiting_ack' : S.cloakSoul.reason });
      if (id === 33) list.push({ id: 'wingSoul', kind: 'work', state: S.wingSoul.pending ? 'waiting_ack' : S.wingSoul.reason });
      if (id === 148) list.push({ id: 'fashionSoul', kind: 'work', state: S.fashionSoul.pending ? 'waiting_ack' : S.fashionSoul.reason });
      if (id === 155) list.push({ id: 'armSoul', kind: 'work', state: S.armSoul.pending ? 'waiting_ack' : S.armSoul.reason });
      if (id === 682) list.push({ id: 'maThanHighestFloor', kind: 'work', state: S.maThan.pending ? 'waiting_ack' : S.maThan.reason });
      if (id === 559) list.push({ id: 'thanThuStrength', kind: 'work', state: S.thanThuStrength.pending ? 'waiting_ack' : S.thanThuStrength.reason });
      if (id === 15) list.push({ id: 'gearStrength', kind: 'work', state: S.gearStrength.pending ? 'waiting_ack' : S.gearStrength.reason });
      if (id === 16) list.push({ id: 'soulStone', kind: 'work', state: S.soulStone.pending ? 'waiting_ack' : S.soulStone.reason });
      if (id === 156) list.push({ id: 'soulForge', kind: 'work', state: S.soulForge.pending ? 'waiting_ack' : S.soulForge.reason });
      if (id === 110) list.push({ id: 'frontlineBoss', kind: 'work', state: S.frontline.reason });
      if (id === 842 || id === 828) list.push({ id: 'tombGear', kind: 'work', state: S.tombGear.pending ? 'waiting_ack' : S.tombGear.reason });
      if (id === 325) list.push({ id: 'svipRewards325', kind: 'claim', state: svipPending ? svipPending.reason : 'ready' });
      if (id === 57) list.push({ id: 'dailyMonster', kind: 'claim', state: S.dailyMonster.pending ? 'waiting_ack' : S.dailyMonster.reason });
      if (id === 141) list.push({ id: 'adventure', kind: 'work', state: S.adventure.reason });
      if (freeClaimRed.has(id)) {
        const name = freeClaimRed.get(id), T = S[name];
        list.push({ id: 'freeClaim:' + name, kind: 'claim', state: T.pending ? 'waiting_ack' : T.reason });
      }
      if (navigatorIds.has(id) && __getKVPV11()) list.push({ id: 'KVPV_RED_NAVIGATOR', kind: 'work', state: 'delegated' });
      const plugins = pluginList();
      if (plugins.length) for (const plugin of plugins) {
        if (id === 27 && /^appearance_auto_weapon_soul_[0-3]$/.test(String(plugin?.id || ''))) continue;
        if (id === 646 && /^appearance_auto_cloak_soul_[0-3]$/.test(String(plugin?.id || ''))) continue;
        if (id === 33 && /^appearance_auto_wing_soul_[0-3]$/.test(String(plugin?.id || ''))) continue;
        if (id === 148 && /^appearance_auto_fashion_soul_[0-3]$/.test(String(plugin?.id || ''))) continue;
        if (id === 155 && /^appearance_auto_arm_soul_[0-3]$/.test(String(plugin?.id || ''))) continue;
        if (id === 8 && plugin?.id === 'appearance_auto_mount_illusion') continue;
        if (Array.isArray(plugin?.redIds) && plugin.redIds.includes(id)) list.push({ id: plugin.id, kind: plugin.kind, state: 'delegated' });
      }
      if (registeredHandlers.has(id)) list.push({ id: 'register:' + id, kind: 'work', state: 'ready' });
      return list;
    }
    __esmLocal11 = handlersFor;

    function catalogGroupFor(meta, hierarchy) {
      if (meta.module === 'esm/01-red-dot-module.mjs' || meta.module === 'KVPV_RED_DOT_MODULE') return 'direct_actions';
      if (meta.module === 'esm/03-daily-core.mjs') return 'daily_tasks';
      if (meta.module === 'esm/44-red-navigator.mjs' || hierarchy) return 'ui_navigation';
      return meta.module ? 'other_automation' : 'unmapped';
    }

    function controlGroupFor(meta) {
      const name = String(meta?.name || '').trim();
      const separator = name.search(/\s+[–—-]\s+/);
      return (separator > 0 ? name.slice(0, separator) : name).trim() || 'Khác';
    }

    function isDirectAction(meta) {
      return meta?.automatic === true &&
        ['esm/01-red-dot-module.mjs', 'KVPV_RED_DOT_MODULE'].includes(meta.module);
    }

    function isDirectActionEnabled(id) {
      const numeric = Number(id), key = String(numeric), meta = redCatalog.get(numeric);
      if (levelUpOff.has(numeric)) return false;
      if (!isDirectAction(meta)) return true;
      if (Object.hasOwn(redDotControls.ids, key)) return redDotControls.ids[key] === true;
      const group = controlGroupFor(meta);
      if (Object.hasOwn(redDotControls.groups, group)) return redDotControls.groups[group] === true;
      return true;
    }

    function setControls(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value) ||
        !Object.keys(value).every(key => key === 'groups' || key === 'ids') ||
        !value.groups || typeof value.groups !== 'object' || Array.isArray(value.groups) ||
        !value.ids || typeof value.ids !== 'object' || Array.isArray(value.ids)) throw Error('Invalid red-dot controls');
      syncBuiltInHandlers(); syncPluginMappings();
      const catalog = [...redCatalog].filter(([, meta]) => isDirectAction(meta));
      const ids = new Set(catalog.map(([id]) => String(id)));
      const groups = new Set(catalog.map(([, meta]) => controlGroupFor(meta)));
      const nextGroups = { ...value.groups }, nextIds = { ...value.ids };
      if (Object.entries(nextGroups).some(([, on]) => typeof on !== 'boolean') ||
        Object.entries(nextIds).some(([, on]) => typeof on !== 'boolean'))
        throw Error('Invalid red-dot controls');
      // A profile saved against an older catalog may still carry group names
      // that no longer exist (the old "Thú Cưỡi" labels, for example). Throwing
      // here made KVPV_DESKTOP_CONTROL.tick() set failedRevision and skip every
      // later setting (combo policy, tower, self invincibility) for that actor.
      // Drop only the stale keys, report them, and keep the profile applied.
      ignoredControlKeys = [
        ...Object.keys(nextGroups).filter(group => !groups.has(group)).map(group => 'group:' + group),
        ...Object.keys(nextIds).filter(id => !ids.has(id)).map(id => 'id:' + id)
      ];
      for (const key of ignoredControlKeys) {
        if (key.startsWith('group:')) delete nextGroups[key.slice(6)];
        else delete nextIds[key.slice(3)];
      }
      redDotControls = { groups: nextGroups, ids: nextIds };
      return { groups: { ...nextGroups }, ids: { ...nextIds } };
    }

    function catalogView(id, meta, active) {
      const hierarchy = __getKVPV11()?.hierarchyFor?.(id) ?? null;
      const handlers = handlersFor(id);
      return {
        id, ...meta, group: catalogGroupFor(meta, hierarchy), controlGroup: controlGroupFor(meta),
        enabled: !isDirectAction(meta) || isDirectActionEnabled(id), automatic: meta.automatic === true && handlers.length > 0, active: active === true, actionModule: meta.module || '',
        navigationModule: hierarchy ? 'esm/44-red-navigator.mjs' : '', hierarchy,
        state: handlers.length ? 'checked' : meta.module === 'esm/44-red-navigator.mjs' ? 'mapped_route' : meta.module ? 'mapped_no_handler' : hierarchy ? 'mapped_route' : 'needs_verified_mapping',
        handlers: handlers.map(__captureESMFunction((__esmLocal13 = (handler => ({ ...handler }))), ""))
      };
    }
    __esmLocal12 = catalogView;

    let blockingCacheAt = -Infinity, blockingCacheValue = null;
    let appearanceIllusionIds = null; // lazy: defs const is declared below
    function blockingRedIds() {
      if (!S.enabled) return [];
      // Called many times per second (stage flow, wait queue, status);
      // 200ms memo is far below every consumer's decision cadence.
      if (blockingCacheValue && Date.now() - blockingCacheAt < 200) return blockingCacheValue.slice();
      inspectRed();
      syncPluginMappings();
      if (!redScanReady && !redScanEverOk) return ['red_scan_unavailable'];
      // Scan failed after a good scan: fall through with the last known red set.
      const active = [...redActive].filter(__captureESMFunction((__esmLocal15 = (id => {
        if (redCatalog.get(id)?.automatic !== true) return false;
        if (!isDirectActionEnabled(id)) return false;
        if (id === 325) return !!svipPending || svipProbe().ready === true;
        if (id === 57) return S.dailyMonster.blocking === true;
        if (id === 141) return S.adventure.blocking === true;
        if (id === 606) return S.weeklyWelfare.blocking === true;
        if (id>=370&&id<=372) return S.jiuXiaoLing.blocking === true && S.jiuXiaoLing.pending?.redId === id;
        if (id === 321) return S.weekendConsume.blocking === true;
        if (id === 257) return S.dailyCheckin.blocking === true;
        if (id === 977 || id === 978) return S.expedition.blocking === true && S.expedition.pending?.redId === id;
        if (id === 979) return S.expeditionMilestone.blocking === true;
        if (id === 892) return S.quanHung.blocking === true && S.quanHung.pending !== null;
        if (id === 389) return (S.loginAwards.blocking === true && S.loginAwards.pending?.redId === id) ||
          (S.phucOa.blocking === true && S.phucOa.pending?.redId === id);
        if (id === 46 || id === 159) return S.coBao.blocking === true && S.coBao.pending?.redId === id;
        if (loginAwardIds.has(id)) return S.loginAwards.blocking === true && S.loginAwards.pending?.redId === id;
        if ((id>=375&&id<=385&&id!==377&&id!==381)) return S.marriage.blocking === true && S.marriage.pending?.redId === id;
        if ((id===387||id===388)) return S.phucOa.blocking === true && S.phucOa.pending?.redId === id;
        if (id === 259) return S.onlineReward.blocking === true;
        if (id === 306) return S.payTurntableReward.blocking === true;
        if (id === 346) return S.happyFrenzy.blocking === true;
        if (id === 84) return S.xianfu.blocking === true && S.xianfu.pending?.redId === 84;
        if (((id>=76&&id<=78)||(id>=85&&id<=88))) return S.xianfu.blocking === true && S.xianfu.pending?.redId === id;
        if (((id>=635&&id<=638)||id===817)) return S.xianfuAppearance.blocking === true && S.xianfuAppearance.pending?.redId === id;
        if (weaponIllusionTiers.has(id)) return S.weaponIllusion.blocking === true && S.weaponIllusion.pending?.redId === id;
        if ((appearanceIllusionIds ??= new Set(Object.values(appearanceIllusionDefs).flatMap(d => d.ids))).has(id)) return S.appearanceIllusion.blocking === true && S.appearanceIllusion.pending?.redId === id;
        if (id === 20) return S.tienThe.blocking === true;
        if (id === 21) return S.xianwei.blocking === true;
        if (id === 167) return S.tienDan.blocking === true;
        if (id === 657) return S.bloodline.blocking === true;
        if (id === 656) return S.soulEating.blocking === true;
        if (id === 682) return S.maThan.blocking === true;
        if (id === 19) return S.magicQuick.blocking === true;
        if (id === 14) return S.faBaoQuick.blocking === true;
        if (id === 63) return S.runeResolve.blocking === true;
        if (id === 27) return S.weaponSoul.blocking === true;
        if (id === 646) return S.cloakSoul.blocking === true;
        if (id === 33) return S.wingSoul.blocking === true;
        if (id === 148) return S.fashionSoul.blocking === true;
        if (id === 155) return S.armSoul.blocking === true;
        if (id === 559) return S.thanThuStrength.blocking === true;
        if (id === 15) return S.gearStrength.blocking === true;
        if (id === 16) return S.soulStone.blocking === true;
        if (id === 156) return S.soulForge.blocking === true;
        if (id === 119) return S.smelt.equip.blocking === true;
        if (id === 195) return S.smelt.holy.blocking === true;
        if (id === 850) return S.smelt.pet.blocking === true;
        if (id === 48 || id === 49) return S.compose.blocking === true;
        if (id === 110) return api.isActive(110) || S.frontline.pending !== null || S.frontline.reason === 'fighting_frontline';
        if (id === 842 || id === 828) return S.tombGear.blocking === true;
        if (id === 825) return S.tombBoss.blocking === true;
        if ((id===8||id===12||id===13||(id>=105&&id<=107))) return S.mount.blocking === true && S.mount.pending?.redId === id;
        if (((id>=3&&id<=5)||(id>=102&&id<=104))) return S.linhThu.blocking === true && S.linhThu.pending?.redId === id;
        if (((id>=260&&id<=267)||id===680)) return S.treasureFree.blocking === true && S.treasureFree.pending?.redId === id;
        if (freeClaimRed.has(id)) return S[freeClaimRed.get(id)].blocking === true;
        return handlersFor(id).length > 0;
      })), ""));
      const addPending = id => {
        if (id !== null && id !== undefined && !active.includes(id)) active.push(id);
      };
      [
        S.treasureFree.pending?.redId,
        S.weeklyWelfare.pending ? 606 : null,
        S.jiuXiaoLing.pending?.redId,
        S.weekendConsume.pending ? 321 : null,
        S.dailyCheckin.pending ? 257 : null,
        S.loginAwards.pending?.redId,
        S.marriage.pending?.redId,
        S.phucOa.pending?.redId,
        S.coBao.pending?.redId,
        S.onlineReward.pending ? 259 : null,
        S.dailyMonster.pending ? 57 : null,
        S.adventure.blocking ? 141 : null,
        S.payTurntableReward.pending ? 306 : null,
        S.happyFrenzy.pending ? 346 : null,
        S.tombBoss.pending || S.tombBoss.blocking ? 825 : null,
        S.xianfu.pending?.redId,
        S.maThan.pending ? 682 : null,
        S.xianfuAppearance.pending?.redId,
        S.weaponIllusion.pending?.redId,
        S.appearanceIllusion.pending?.redId,
        S.tombGear.pending?.redId,
        S.frontline.pending || [21, 68].includes(frontlineScene()) ? 110 : null,
        S.mount.pending?.redId,
        S.gearStrength.pending ? 15 : null,
        S.soulStone.pending ? 16 : null,
        S.soulForge.pending ? 156 : null,
        S.smelt.equip.pending ? 119 : null,
        S.smelt.holy.pending ? 195 : null,
        S.smelt.pet.pending ? 850 : null,
        S.compose.pending ? S.compose.pending.kind === 1 ? 48 : 49 : null,
        S.mount.bulkBless ? 12 : null,
        S.linhThu.pending?.redId,
        S.linhThu.bulkBless ? 3 : null,
        ...freeClaimNames.map(__captureESMFunction((__esmLocal531 = (name => S[name].pending?.redId)), ""))
      ].forEach(addPending);
      __esmLocal17 = compareRedDotPriority;
      const sorted = withPriorityOrderMemo(() => active.sort(compareRedDotWaitPriority));
      blockingCacheAt = Date.now(); blockingCacheValue = sorted.slice();
      return sorted;
    }
    __esmLocal14 = blockingRedIds;

    // Blocked-by-signature escape hatch. Handlers park in T.blocked after an
    // ACK timeout / send error and only unpark when the signature changes; a
    // lost packet with unchanged state used to lose the task for the whole
    // session (and past the 05:00 reset for daily claims whose signature has
    // no date). Central expiry, no per-handler edits: a blocked entry clears
    // when the logical day (05:00 Asia/Saigon) rolls over, or after a long
    // backoff with a bounded number of retries per logical day. The handler
    // still re-checks native ready state before any resend, so a claim the
    // server did process is not sent again. Map/Set blocked stores
    // (compose/inventoryUse) keep their own semantics and are skipped.
    /* ---- Hàng chờ retry bị chặn (blocked*) ---- */
    const blockedTtlMs = 600000, blockedMaxRetriesPerDay = 2;
    const blockedMeta = new WeakMap(), blockedRetryMeta = new WeakMap();
    function logicDayKey(at = Date.now()) {
      const fromClock = W.KVPV_DAILY_CLOCK?.key?.(at);
      return typeof fromClock === 'string' && fromClock ? fromClock
        : new Date(Number(at) + 2 * 3600000).toISOString().slice(0, 10);
    }
    // When a blocked task can actually retry, mirroring expireBlocked:
    // meta.at+TTL, or next logic day (05:00 VN) once the daily retry cap
    // is spent. remainingWork used blocked.at+TTL unconditionally, so a
    // capped block reported a nextAt in the past forever.
    function blockedNextRetryAt(task, now = Date.now()) {
      const blocked = task?.blocked;
      const retry = blockedRetryMeta.get(task);
      if (retry && retry.day === logicDayKey(now) && retry.count >= blockedMaxRetriesPerDay) {
        const shifted = new Date(now + 2 * 3600000);
        shifted.setUTCHours(24, 0, 0, 0);
        return shifted.getTime() - 2 * 3600000;
      }
      const meta = blocked && typeof blocked === 'object' ? blockedMeta.get(blocked) : null;
      return Number(meta?.at ?? blocked?.at ?? now) + blockedTtlMs;
    }
    function expireBlocked(now = Date.now()) {
      const day = logicDayKey(now);
      const tasks = [...Object.values(S), ...Object.values(S.smelt ?? {})];
      for (const T of tasks) {
        const blocked = T?.blocked;
        if (!blocked || typeof blocked !== 'object' || blocked instanceof Map || blocked instanceof Set) continue;
        let meta = blockedMeta.get(blocked);
        if (!meta) { meta = { at: now, day }; blockedMeta.set(blocked, meta); continue; }
        if (meta.day !== day) {
          T.blocked = null; blockedRetryMeta.delete(T);
          recordHealthEvent('blocked_expired_new_logic_day', { day });
          continue;
        }
        if (now - meta.at < blockedTtlMs) continue;
        const retry = blockedRetryMeta.get(T) ?? { day, count: 0 };
        if (retry.day !== day) { retry.day = day; retry.count = 0; }
        if (retry.count >= blockedMaxRetriesPerDay) continue;
        retry.count++; blockedRetryMeta.set(T, retry);
        T.blocked = null;
        recordHealthEvent('blocked_retry_after_backoff', { retry: retry.count, day });
      }
    }

    /* ---- Cổng ngữ cảnh: svipProbe, owned, safeContext, smeltContext ---- */
    function svipProbe() {
      const m = svipModel(), rpc = svipRpc();
      if (!api.isActive(325) || !m?.isGotSvipData || Number(m.curSvipLv) < 1 ||
        typeof rpc?.getSvipAward !== 'function' || typeof rpc?.getSvipDayAward !== 'function') return { ready: false };
      let level = 0;
      for (let lv = 1; lv <= Number(m.curSvipLv); lv++) if (m.getReceState?.(lv) === 1) { level = lv; break; }
      const daily = !level && m.isGetDayAward === false;
      if (!level && !daily) return { ready: false };
      return { ready: true, signature: Number(m.curSvipLv)+'|'+m._WY+'|'+m.isGetDayAward+'|'+level+'|'+daily, level, daily };
    }
    __esmLocal18 = svipProbe;

    function owned() {
      const actor = String(W.__KVPV_OWN_ACTOR_ID || '');
      return actor && actor === String(W._Ba?._rJ?._O$?.ins?.actorId ?? '') && !W.__KVPV_UNIVERSAL_HALTED;
    }
    __esmLocal19 = owned;

    // Thien Quan (Thien Kiep stage, type-35) reads as a common scene and
    // isInMission flickers off between waves, so common+not-mission alone
    // made red-dot/adventure think the actor was idle inside the stage:
    // adventure opened its objective panel (live: Pho Ban EXP, 0/2) over
    // the fight and never closed it. Far-ring inside is never idle/safe.
    function inFarRing() { try { return W.KVPV_FAR_SCOPE?.status?.()?.inside === true; } catch { return false; } }
    function svipContext(allowCommonMission) {
      const scene = W._Ba?._$a?.SceneUtil, actor = W._Ba?._$a?._yo?.ins;
      if (inFarRing()) return false;
      if (scene?.isCommonScene !== true || (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner) return false;
      if (actor?.isInMission !== true) return true;
      // Tiên Phủ may leave isInMission set while the client is already back in a
      // common scene (curSceSwitchState 3). The furnace uses native RPCs only,
      // so allow that one stale-flag case; every other handler keeps the old gate.
      return allowCommonMission === true && Number(actor?.curSceSwitchState) === 3;
    }
    __esmLocal20 = svipContext;

    // One authority for the safe-context gate used by the red-dot handlers that
    // need the SVIP scene check. Same short-circuit order as the inline guard it
    // replaces: owned -> svipContext -> user UI window -> beforeTask. Handlers
    // that also require the module toggle keep `!S.enabled ||` in front of it.
    function safeContext() {
      return owned() && svipContext() &&
        !(Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) &&
        __getKVPV2()?.beforeTask?.() !== true;
    }
    // Quick smelt is an in-place RPC: no panel, no scene/UI lease, no
    // movement. Gating it on svipContext (common scene, no scene owner,
    // not mission, not far-ring) meant it NEVER sent while farming /
    // training / bossing -- exactly when the bag fills (Abigail live
    // 2026-12-23: dung luyen nhanh chua duoc). Only ownership, the
    // user's own UI window and a priority popup yield it; the item
    // guard + ACK + one-type-at-a-time rules stay untouched.
    // Abigail 2026-12-23: auto smelt is TOP priority (above event/trial),
    // runs immediately when smeltable items exist. In-place RPC, so not
    // even user UI / priority popup yield it; guard + ACK unchanged.
    function smeltContext() { return owned(); }
    function smeltHoldReason() { return ''; }

    // Xianfu model/RPC helpers and task snapshots.
    const xianfuModel = __captureESMFunction((__esmLocal21 = (() => W._Ba?._Q9?._ttt?.ins)), "xianfuModel");
    const xianfuRpc = __captureESMFunction((__esmLocal22 = (() => W._Ba?._Q9?._$dt?.ins)), "xianfuRpc");
    const xianfuBuild = __captureESMFunction((__esmLocal23 = (id => xianfuModel()?.getBuildData?.(id))), "xianfuBuild");
    // Client getBuildProduceAward([type], rewardItems) uses the second argument only for the
    // reward popup; build the same item list from the finished building's config row.
    /* ---- Tiên Phủ: thưởng, lò, handbook, nhiệm vụ, expedition, Quan Hùng ---- */
    function xianfuRewardItems(id) {
      const build = xianfuBuild(id), level = Number(build?.[1]), produced = build?.[8];
      const cfg = W._ft?._Jdt?.ins?.getCfgByIdAndLv?.(id, level);
      if (!Array.isArray(produced) || !Array.isArray(cfg?.[5])) return [];
      return produced.flatMap(__captureESMFunction((__esmLocal542 = (row => {
        const choice = cfg[5][Number(row?.[0])];
        if (!Array.isArray(choice)) return [];
        const itemId = Number(row[1] ? choice[5] : choice[0]);
        const qty = Number(row[1] ? choice[6] : 1);
        if (!Number.isFinite(itemId) || itemId <= 0 || !Number.isFinite(qty) || qty <= 0) return [];
        const prepared = W._ft?._iZ?.getInitPrtItem?.(itemId, qty, 0, null);
        return [prepared || [itemId, qty]];
      })), ""));
    }
    function xianfuWatch() {
      const notify = W._Sa?.notify, T = S.xianfu;
      if (T.watcher || typeof notify?.on !== 'function') return;
      try { T.ackOk = __captureESMFunction((__esmLocal25 = (() => { T.ack++; runtimeHealth.xianfuEvents++; scheduleSmeltAckSweep(); })), "ackOk"); T.ackErr = __captureESMFunction((__esmLocal26 = (() => { T.ack++; runtimeHealth.xianfuEvents++; scheduleSmeltAckSweep(); })), "ackErr"); notify.on(5410, T, T.ackOk); notify.on(5411, T, T.ackErr); T.watcher = true; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
    }
    __esmLocal24 = xianfuWatch;

    function xianfuSig(ids) {
      const m = xianfuModel();
      return ids.map(id => id+':'+xianfuBuild(id)).join(',')+'|'+Number(m?.typeInfos?.(0))+'|'+m?.fsList;
    }
    __esmLocal27 = xianfuSig;

    function xianfuRefresh() {
      const T = S.xianfu, r = xianfuRpc();
      if (Date.now() - T.lastRefresh < 30000) return false;
      T.lastRefresh = Date.now();
      try { [0, 1, 2].forEach(__captureESMFunction((__esmLocal30 = (id => r?.getBuildingInfo?.([id]))), "")); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      try { r?.GetXianFuInfo?.(); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      try { r?.getXianFuFengShuiInfo?.(); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      try { r?.getIllustratedHandbook?.(); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      return true;
    }
    __esmLocal29 = xianfuRefresh;

    // The furnace (red dot 78, building 2) used to be able to latch itself shut.
    // `T.blocked` only cleared when the server state changed on its own, which
    // never happens for a furnace that is already full: one rejected claim left
    // the task stuck at `ack_timeout_no_retry` for the rest of the session.
    // A blocked entry is now retried after a bounded wait instead.
    const XIANFU_BLOCK_RETRY_MS = 60000;
    const FURNACE_BUILDING_ID = 2;
    // Buildings 0/1 report "output ready" as status 3. The furnace was only
    // checked for 2, so a client that uses the same enum never reached the
    // claim and never reached the craft either.
    const FURNACE_COLLECT_STATUSES = Object.freeze([2, 3]);

    // One Vietnamese sentence per furnace gate, so a status paste answers
    // "vì sao lò không luyện" without decoding English reason keys.
    const FURNACE_DIAGNOSIS = Object.freeze({
      waiting_furnace_data: 'chưa đọc được dữ liệu lò luyện đơn',
      furnace_not_ready: 'lò chưa ở trạng thái rảnh',
      furnace_busy: 'lò đang luyện, chờ mẻ hiện tại xong',
      waiting_pill_limit_model: 'client không có model giới hạn đan dược',
      waiting_furnace_recipe_config: 'thiếu cấu hình công thức của lò',
      waiting_pill_limit_data: 'chưa đọc được số đan đã có / đã dùng / giới hạn',
      no_furnace_recipes: 'cấu hình lò không có công thức nào',
      pill_limit_reached: 'đã đạt giới hạn số đan được luyện',
      waiting_furnace_energy: 'không đủ nộ khí để luyện thêm',
      no_ready_xianfu_work: 'không có việc Tiên Phủ nào sẵn sàng',
      ack_timeout_no_retry: 'server chưa xác nhận, đang giữ để không gửi trùng',
      xianfu_blocked_retry: 'server từ chối, đã mở khoá để thử lại',
      send_error_no_retry: 'lỗi khi gọi hàm của client',
      waiting_server_ack: 'đã gửi, đang chờ server xác nhận',
      waiting_craft_ack: 'đã gửi lệnh luyện, đang chờ xác nhận',
      waiting_pill_collection_ack: 'đã gửi lệnh nhận đan, đang chờ xác nhận',
      craft_acknowledged: 'đã luyện xong một mẻ',
      collection_acknowledged: 'đã nhận đan từ lò',
      refreshing_xianfu_state: 'đang làm mới dữ liệu Tiên Phủ',
      red_dot_clear: 'chấm đỏ 78 đã tắt'
    });
    function furnaceStatusText(status) {
      if (!Number.isFinite(status)) return 'chưa rõ trạng thái lò';
      if (status === 0) return 'lò đang rảnh';
      if (status === 1) return 'lò đang luyện';
      if (FURNACE_COLLECT_STATUSES.includes(status)) return 'lò có đan chờ nhận';
      return 'trạng thái lò ' + status;
    }
    function xianfuFurnaceDiagnosis() {
      const b = xianfuBuild(FURNACE_BUILDING_ID), reason = String(S.xianfu.reason || '');
      const head = FURNACE_DIAGNOSIS[reason] || reason || 'chưa có trạng thái';
      if (!Array.isArray(b)) return head + ' · chưa đọc được công trình lò';
      return head + ' · ' + furnaceStatusText(Number(b[3]));
    }

    function xianfuRecipeState(buildingId) {
      const m = xianfuModel(), b = xianfuBuild(buildingId), cfg = W._ft?._Jdt?.ins, pills = W._Ba?.n_xD?._pVt?.ins;
      if (!m || !b || typeof cfg?.getCfgByIdAndLv !== 'function') return { ready: false, reason: 'waiting_furnace_data' };
      if (Number(b[3]) !== 0) return { ready: false, reason: 'furnace_not_ready', status: Number(b[3]) };
      const level = Number(b[1]), rows = cfg.getCfgByIdAndLv(buildingId, level)?.[5], energy = Number(m.typeInfos?.(0)), max = Number(m.getSmeltMaxNum?.());
      const reduce = Math.min(99, Math.max(0, Number(m.smeltConsumeReduceValue) || 0));
      if (typeof pills?.getItemCountById !== 'function' || typeof pills?.getUseCountById !== 'function' || typeof pills?.getLmt !== 'function')
        return { ready: false, reason: 'waiting_pill_limit_model' };
      if (!Array.isArray(rows) || !Number.isSafeInteger(level) || !Number.isFinite(energy) || !Number.isSafeInteger(max) || max < 1)
        return { ready: false, reason: 'waiting_furnace_recipe_config' };
      let cursor = S.xianfu.cursor.get(buildingId);
      if (!cursor || cursor.level !== level) { cursor = { level, index: 0 }; S.xianfu.cursor.set(buildingId, cursor); }
      const recipes = rows.map(__captureESMFunction((__esmLocal32 = ((row, index) => {
        const itemId = Number(row?.[0]), unit = Number(row?.[3]) * (1 - reduce / 100);
        if (!Number.isSafeInteger(itemId) || itemId <= 0) return { index, itemId, unit, qty: 0, owned: NaN, used: NaN, limit: NaN, remaining: NaN };
        const owned = Number(pills.getItemCountById(itemId)), used = Number(pills.getUseCountById(itemId)), limit = Number(pills.getLmt(itemId)), remaining = limit - owned + used;
        const qty = Number.isSafeInteger(owned) && owned >= 0 && Number.isSafeInteger(used) && used >= 0 && Number.isSafeInteger(limit) && limit >= 0 && Number.isFinite(unit) && unit > 0
          ? Math.min(max, Math.floor(energy / unit), Math.max(0, Math.floor(remaining))) : 0;
        return { index, itemId, unit, qty, owned, used, limit, remaining };
      })), ""));
      if (!recipes.length) return { ready: false, reason: 'no_furnace_recipes' };
      if (recipes.some(choice => !Number.isSafeInteger(choice.limit) || choice.limit < 0 || !Number.isSafeInteger(choice.owned) || choice.owned < 0 || !Number.isSafeInteger(choice.used) || choice.used < 0))
        return { ready: false, reason: 'waiting_pill_limit_data', buildingId, level, recipes: recipes.length };
      const start = ((cursor.index % recipes.length) + recipes.length) % recipes.length;
      for (let offset = 0; offset < recipes.length; offset++) {
        const index = (start + offset) % recipes.length, choice = recipes[index];
        if (choice.qty > 0 && Number.isSafeInteger(choice.itemId) && choice.itemId > 0) {
          cursor.index = index;
          return {
            ready: true, buildingId, level, choice, recipes: recipes.length, energy, max,
            signature: xianfuSig([buildingId])
          };
        }
      }
      return { ready: false, reason: recipes.every(choice => choice.remaining <= 0) ? 'pill_limit_reached' : 'waiting_furnace_energy', buildingId, level, recipes: recipes.length, energy };
    }
    __esmLocal31 = xianfuRecipeState;

    function xianfuHandbookState(redId) {
      const m = xianfuModel(), cfg = W._ft?._obt?.ins, type = redId - 85;
      if (!m || typeof cfg?.getIdsByType !== 'function' || typeof cfg?.getCfgByIdAndLv !== 'function' ||
        typeof cfg?.items !== 'function' || typeof m.getHbStateById !== 'function')
        return { ready: false, reason: 'waiting_handbook_model' };
      const ids = cfg.getIdsByType(type), choices = [];
      if (!ids) return { ready: false, reason: 'waiting_handbook_ids' };
      for (const rawId of Object.values(ids)) {
        const id = Number(rawId), level = Number(m.hbList?.[id] || 0), cur = cfg.getCfgByIdAndLv(id, level), next = cfg.getCfgByIdAndLv(id, level + 1);
        if (!cur || !next) continue;
        const need = cfg.items(cur, level), have = Number(m.hbSP?.get?.(Number(need?.[0])) || 0);
        const nativeState = Number(m.getHbStateById(id));
        if (Array.isArray(need) && Number.isFinite(have) && have >= Number(need[1]) && [3, 4].includes(nativeState)) choices.push({ id, level, item: Number(need[0]), need: Number(need[1]), have });
      }
      const signature = type+'|'+choices.map(x => x.id+':'+x.level+':'+x.have+':'+Number(m.hbSP?.get?.(x.item) || 0)).join(',');
      return { ready: api.isActive(redId) && choices.length > 0, reason: choices.length ? 'ready' : 'no_handbook_upgrade', choices, signature };
    }
    __esmLocal33 = xianfuHandbookState;

    function xianfuTaskSnapshot() {
      const m = xianfuModel(), r = xianfuRpc(), cfg = W._ft?._ubt?.ins;
      if (!m || !r || typeof r.getXianFuTaskAward !== 'function' || typeof r.getXianFuActivaAward !== 'function' ||
        !Array.isArray(m.taskList) || !Array.isArray(m.taskActivesValue) || !Array.isArray(m.getDcs) || typeof cfg?.getCfgById !== 'function')
        return { ready: false, reason: 'waiting_xianfu_task_data' };
      const rows = m.taskList, eligible = [];
      for (const row of rows) {
        if (!Array.isArray(row) || Number(row[2]) !== 1) continue;
        const id = Number(row[0]), conf = cfg.getCfgById(id);
        if (!Number.isSafeInteger(id) || id < 0 || !conf) continue;
        eligible.push({ kind: 'task', id });
      }
      const milestone = m.taskActivesValue.findIndex(__captureESMFunction((__esmLocal37 = ((threshold, index) => Number(threshold) > 0 && Number(m.taskValue) >= Number(threshold) && !m.getDcs.includes(index))), ""));
      if (milestone >= 0) eligible.push({ kind: 'milestone', index: milestone });
      const signature = rows.map(row => Number(row?.[0])+':'+Number(row?.[1])+':'+Number(row?.[2])).join(',')+'|'+Number(m.taskValue)+'|'+m.getDcs.join(',');
      return {
        ready: api.isActive(84) && eligible.length > 0, reason: eligible.length ? 'ready' : 'no_completed_xianfu_task', eligible, signature,
        rows: rows.map(__captureESMFunction((__esmLocal39 = (row => ({ id: Number(row?.[0]), progress: Number(row?.[1]), state: Number(row?.[2]) }))), "")), milestoneValue: Number(m.taskValue), claimed: [...m.getDcs]
      };
    }
    __esmLocal36 = xianfuTaskSnapshot;

    // Xianwei owns its direct red-dot task claim.
    function xianweiSnapshot() {
      const m = W._Ba?._G_n?._U_n?.ins, r = W._Ba?._G_n?.__Yn?.ins;
      if (!m || !Array.isArray(m._zJn) || typeof r?.getTaskAward !== 'function') return { ready: false, reason: 'waiting_xianwei_task_data' };
      const eligible = m._zJn.filter(__captureESMFunction((__esmLocal41 = (row => Array.isArray(row) && Number.isSafeInteger(Number(row[0])) && Number(row[0]) > 0 && Number(row[1]) === 1)), "")).map(__captureESMFunction((__esmLocal42 = (row => ({ id: Number(row[0]), state: Number(row[1]) }))), ""));
      const signature = Number(m.poslv)+'|'+eligible.map(e => e.id).join(',')+'|'+m._zJn.map(row => Number(row?.[0])+':'+Number(row?.[1])).join(',');
      return { ready: api.isActive(21) && eligible.length > 0, reason: eligible.length ? 'ready' : 'no_completed_xianwei_task', eligible, signature, poslv: Number(m.poslv), modelReady: true, rpcReady: true };
    }
    __esmLocal40 = xianweiSnapshot;

    function runXianwei() {
      const T = S.xianwei, m = W._Ba?._G_n?._U_n?.ins, r = W._Ba?._G_n?.__Yn?.ins; T.blocking = false;
      if (T.pending) { const p = T.pending, after = xianweiSnapshot(); if (after.signature && after.signature !== p.before) { T.claimed++; T.pending = null; T.blocked = null; T.reason = 'task_reward_acknowledged'; S.confirmed++; return; } if (Date.now() - p.at > 25000) { T.blocked = { before: p.before, at: p.at, id: p.id }; T.pending = null; T.reason = 'task_ack_timeout_no_retry'; return; } T.blocking = true; T.reason = 'waiting_task_server_ack'; return; }
      const state = xianweiSnapshot(); if (T.blocked) { if (state.signature === T.blocked.before) { T.reason = 'task_ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (!state.ready) { T.reason = state.reason; return; } if (Date.now() - T.lastSend < 800) { T.reason = 'request_cooldown'; return; }
      const choice = state.eligible[0]; T.pending = { id: choice.id, before: state.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_task_server_ack'; S.sent++;
      try { const result = r.getTaskAward(choice.id); if (result === false) throw Error('native_xianwei_task_award_returned_false'); }
      catch (e) { T.blocked = { id: choice.id, before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'task_send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal44 = runXianwei;

    function expeditionTaskSnapshot(redId) {
      const m = W._Ba?._n1?._Pln?._Fln?.ins, r = W._Ba?._n1?._Pln?._Hln?.ins;
      const getter = redId === 977 ? 'getDailyTasks' : redId === 978 ? 'getLimitTasks' : '';
      const serverTime = Number(W._Sa?.svrTime), expires = Number(m?.nextWeekUpdateTime);
      if (!m || !getter || typeof m[getter] !== 'function' || !Number.isFinite(serverTime) || serverTime <= 0 ||
        !Number.isFinite(expires)) return { ready: false, reason: 'waiting_expedition_task_data', modelReady: false, rows: [] };
      if (expires <= serverTime) return { ready: false, reason: 'expedition_season_inactive', modelReady: true, active: false, rows: [] };
      const rows = m[getter]();
      if (!Array.isArray(rows)) return { ready: false, reason: 'expedition_task_rows_unavailable', modelReady: true, active: true, rows: [] };
      const tasks = rows.filter(Array.isArray).map(row => ({ id: Number(row[0]), state: Number(row[1]), progress: Number(row[2]) }));
      const eligible = tasks.filter(task => Number.isSafeInteger(task.id) && task.id > 0 && task.state === 1);
      const rpcReady = typeof r?.FinishExpeditionTask === 'function';
      const redDot = api.isActive(redId);
      return {
        ready: redDot && eligible.length > 0 && rpcReady, modelReady: true, reason: !redDot ? 'red_dot_inactive' : !rpcReady ? 'expedition_claim_rpc_unavailable' :
          eligible.length ? 'ready' : 'no_completed_expedition_task', active: true, redDot, rpcReady,
        rows: tasks, eligible, signature: tasks.map(task => task.id+':'+task.state+':'+task.progress).join(',')
      };
    }

    function runExpeditionTasks(redId) {
      const T = S.expedition, r = W._Ba?._n1?._Pln?._Hln?.ins;
      T.blocking = false;
      if (T.pending) {
        T.blocking = true;
        const p = T.pending, after = expeditionTaskSnapshot(p.redId);
        const row = after.rows?.find(task => task.id === p.id);
        if (after.modelReady && after.active && (!row || row.state !== 1)) {
          T.blocking = false; T.claimed++; T.pending = null; T.blocked = null; T.error = ''; T.reason = 'task_reward_acknowledged'; S.confirmed++; return;
        }
        if (Date.now() - p.at > 25000) {
          T.blocking = false; T.blocked = { ...p, reason: 'task_ack_timeout_no_retry' }; T.pending = null; T.reason = 'task_ack_timeout_no_retry'; return;
        }
        T.reason = 'waiting_task_server_ack'; return;
      }
      const state = expeditionTaskSnapshot(redId);
      if (T.blocked) {
        const blockedRow = state.rows?.find(task => task.id === T.blocked.id);
        // Manual-claim evidence 2026-12-26 (Nhiem Vu Mai row claimable in
        // panel): a stale ACK-timeout block must not lock a still-claimable
        // free row forever; retry once after 10 minutes.
        const blockedExpired = Date.now() - Number(T.blocked.at || 0) > 600000;
        if (!blockedExpired && (!state.modelReady || !state.active || blockedRow?.state === 1)) {
          T.reason = T.blocked.reason || 'task_ack_timeout_no_retry'; return;
        }
        T.blocked = null;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) {
        T.reason = 'waiting_safe_context'; return;
      }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 800) { T.reason = 'request_cooldown'; return; }
      const task = state.eligible[0];
      T.pending = { id: task.id, redId, before: state.signature, at: Date.now() };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_task_server_ack'; S.sent++;
      try {
        const result = r.FinishExpeditionTask(task.id, false);
        if (result === false) throw Error('native_FinishExpeditionTask_returned_false');
      } catch (error) {
        T.blocked = { ...T.pending, reason: 'task_send_error_no_retry' }; T.pending = null; T.blocking = false;
        T.reason = 'task_send_error_no_retry'; T.error = String(error); S.lastError = T.error;
        console.warn('[RED DOT] Expedition task claim failed:', error);
      }
    }

    function expeditionMilestoneSnapshot() {
      const m = W._Ba?._n1?._Pln?._Fln?.ins, r = W._Ba?._n1?._Pln?._Hln?.ins, c = W._ft?._ryh?.ins;
      const serverTime = Number(W._Sa?.svrTime), expires = Number(m?.nextWeekUpdateTime), score = Number(m?.score);
      if (!m || typeof m.getRewardState !== 'function' || typeof c?.getLvs !== 'function' ||
        !Number.isFinite(serverTime) || serverTime <= 0 || !Number.isFinite(expires) || !Number.isFinite(score))
        return { ready: false, reason: 'waiting_expedition_milestone_data', modelReady: false, rows: [] };
      if (expires <= serverTime) return { ready: false, reason: 'expedition_season_inactive', modelReady: true, active: false, rows: [] };
      const levels = c.getLvs();
      if (!Array.isArray(levels)) return { ready: false, reason: 'expedition_milestone_levels_unavailable', modelReady: true, active: true, rows: [] };
      const rows = [];
      for (const raw of levels) {
        const level = Number(raw), cfg = Number.isSafeInteger(level) && level > 0 ? c.getCfgByLv?.(level) : null;
        if (!cfg) continue;
        const claimed = m.getRewardState(level) === true, required = Number(cfg[1]);
        rows.push({ level, claimed, required });
      }
      const eligible = rows.filter(row => !row.claimed && Number.isFinite(row.required) && row.required >= 0 && score >= row.required);
      const rpcReady = typeof r?.GetExpeditionscoreReward === 'function', redDot = api.isActive(979);
      return {
        ready: redDot && eligible.length > 0 && rpcReady, reason: !redDot ? 'red_dot_inactive' : !rpcReady ? 'expedition_milestone_rpc_unavailable' :
          eligible.length ? 'ready' : 'no_claimable_expedition_milestone', modelReady: true, active: true, redDot, rpcReady,
        score, rows, eligible, signature: score+'|'+rows.map(row => row.level+':'+row.claimed).join(',')
      };
    }

    function runExpeditionMilestone() {
      const T = S.expeditionMilestone, r = W._Ba?._n1?._Pln?._Hln?.ins;
      T.blocking = false;
      if (T.pending) {
        T.blocking = true;
        const p = T.pending, after = expeditionMilestoneSnapshot(), row = after.rows?.find(item => item.level === p.level);
        if (after.modelReady && after.active && row?.claimed === true) {
          T.blocking = false; T.claimed++; T.pending = null; T.blocked = null; T.reason = 'milestone_reward_acknowledged'; S.confirmed++; return;
        }
        if (Date.now() - p.at > 25000) {
          T.blocking = false; T.blocked = { ...p, reason: 'milestone_ack_timeout_no_retry' }; T.pending = null; T.reason = 'milestone_ack_timeout_no_retry'; return;
        }
        T.reason = 'waiting_milestone_server_ack'; return;
      }
      const state = expeditionMilestoneSnapshot();
      if (T.blocked) {
        const blockedExpired = Date.now() - Number(T.blocked.at || 0) > 600000;
        if (!blockedExpired && (!state.modelReady || !state.active || state.signature === T.blocked.before)) {
          T.reason = T.blocked.reason || 'milestone_ack_timeout_no_retry'; return;
        }
        T.blocked = null;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) {
        T.reason = 'waiting_safe_context'; return;
      }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 800) { T.reason = 'request_cooldown'; return; }
      const reward = state.eligible[0];
      T.pending = { level: reward.level, before: state.signature, at: Date.now() };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_milestone_server_ack'; S.sent++;
      try {
        const result = r.GetExpeditionscoreReward(reward.level);
        if (result === false) throw Error('native_GetExpeditionscoreReward_returned_false');
      } catch (error) {
        T.blocked = { ...T.pending, reason: 'milestone_send_error_no_retry' }; T.pending = null; T.blocking = false;
        T.reason = 'milestone_send_error_no_retry'; S.lastError = String(error); console.warn('[RED DOT] Expedition milestone claim failed:', error);
      }
    }

    function quanHungModel() { return W._Ba?._n1?._k7?._eet?.ins; }
    function quanHungRpc() { return W._Ba?._n1?._k7?._hln?.ins; }
    function quanHungConfig() { return W._ft?._mNt?.ins; }
    function quanHungFarmSlot(model) {
      if (!Array.isArray(model?._CNt) || !Array.isArray(model?._SNt)) return null;
      const team = model._CNt, own = model._SNt, ownIdx = own[0] ? Number(own[2]) : -1;
      if (own[0]) return null;
      let consumed = 0;
      for (let idx = 0; idx < 4; idx++) {
        if (idx === ownIdx) { consumed++; continue; }
        if (idx === 2) continue;
        let rowIndex = idx - consumed;
        if (rowIndex < 0) rowIndex = 0;
        if (rowIndex > 3) rowIndex = 3;
        if (!team[rowIndex]) return idx;
      }
      return null;
    }
    function quanHungCityIds(config) {
      if (typeof config?.getMainCityId !== 'function' || typeof config?.getViceCityIds !== 'function') return [];
      const vice = config.getViceCityIds();
      const values = [config.getMainCityId(), ...(Array.isArray(vice) ? vice : [])];
      return [...new Set(values.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))];
    }
    function quanHungMiningActive(model, serverTime) {
      const info = model?.selfCurMiningInfo;
      return Array.isArray(info) && Number(info[0]) > 0 && Array.isArray(info[1]) && Number(info[1][1]) > serverTime;
    }
    function quanHungSnapshot() {
      const model = quanHungModel(), config = quanHungConfig(), serverTime = Number(W._Sa?.svrTime);
      const scene = Number(W._$a?.SceneUtil?.curScene);
      const isOpen = model?.isopen === true || model?.isopen === 1;
      const mine = model?.selfCurMiningInfo;
      const farmSignature = JSON.stringify([
        Number(model?.fmLTms),
        Array.isArray(model?._SNt) ? model._SNt.slice(0, 3) : null,
        Array.isArray(model?._CNt) ? model._CNt.map(row => [row?.[0], row?.[1], row?.[2]]) : null
      ]);
      const mineSignature = JSON.stringify([
        model?._JNt,
        Array.isArray(mine) ? [mine[0], mine[1]?.[0], mine[1]?.[1]] : mine,
        model?._QNt
      ]);
      return {
        model, config, serverTime, scene, redDot: api.isActive(892),
        active: isOpen && Number.isFinite(serverTime) && serverTime > 0,
        challengeLeft: Number(model?.chlgeLTms) || 0, farmLeft: Number(model?.fmLTms) || 0,
        farmSignature, mineSignature,
        challengeSignature: Number(model?.chlgeLTms)+'|'+scene+'|'+api.isActive(892),
        miningActive: Number.isFinite(serverTime) && quanHungMiningActive(model, serverTime)
      };
    }
    function quanHungChallengeTarget(state) {
      const { model, config, serverTime } = state;
      const selfCamp = Number(model?.selfCamp);
      if (selfCamp !== 1 && selfCamp !== 2) return null;
      if (typeof config?.getAllCityIds !== 'function' || typeof config?.getCfgById !== 'function' ||
        typeof model?.getCityInfoById !== 'function' || typeof model?.getProtectTm !== 'function') return null;
      const ids = config.getAllCityIds();
      if (!Array.isArray(ids)) return null;
      for (const rawId of ids) {
        const cityId = Number(rawId), row = config.getCfgById(cityId);
        if (!Number.isSafeInteger(cityId) || cityId <= 0 || !row) continue;
        const mapId = Number(row[4]), info = model.getCityInfoById(cityId);
        if (!Number.isSafeInteger(mapId) || mapId <= 0) continue;
        if (info && Number(info[2]) === selfCamp) continue;
        if (info) {
          const protectedUntil = Number(info[4]) + Number(model.getProtectTm(cityId) || 0);
          if (Number.isFinite(protectedUntil) && protectedUntil > serverTime) continue;
        }
        return { cityId, mapId };
      }
      return null;
    }
    function quanHungProbe(T, state, rpc, cityId) {
      const now = Date.now();
      if (typeof rpc?.getExFarmingInfo === 'function' && (!Array.isArray(state.model?._CNt) || !Array.isArray(state.model?._SNt)) &&
        now - T.lastFarmProbeAt >= 3000) { T.lastFarmProbeAt = now; rpc.getExFarmingInfo(); }
      if (typeof rpc?.reqCurMinesInfo === 'function' &&
        (!Object.prototype.hasOwnProperty.call(state.model || {}, '_JNt') ||
          !Object.prototype.hasOwnProperty.call(state.model || {}, '_ZNt')) && now - T.lastMineProbeAt >= 3000) {
        T.lastMineProbeAt = now; rpc.reqCurMinesInfo();
      }
      if (Number.isSafeInteger(cityId) && cityId > 0 && typeof rpc?.reqCityMinesInfo === 'function' &&
        (!Array.isArray(state.model?._QNt) || Number(state.model._QNt[0]) !== cityId) && now - T.lastCityProbeAt >= 3000) {
        T.lastCityProbeAt = now; rpc.reqCityMinesInfo([cityId]);
      }
    }
    function quanHungStartMining(T, state, rpc) {
      const { model, config } = state;
      if (!Object.prototype.hasOwnProperty.call(model || {}, '_JNt') ||
        !Object.prototype.hasOwnProperty.call(model || {}, '_ZNt')) return 'waiting_mining_state';
      const mineState = model.selfMinesInfo;
      if (!Array.isArray(mineState)) return 'waiting_mining_state';
      if (Number(mineState[1]) <= 0) return 'no_free_mining_time';
      if (state.miningActive) return 'already_mining';
      const cityIds = quanHungCityIds(config);
      if (!cityIds.length) return 'no_owned_mining_cities';
      for (const cityId of cityIds) {
        const cfg = config.getCfgById?.(cityId), capacity = Number(cfg?.[12]);
        if (!Number.isSafeInteger(capacity) || capacity <= 0) continue;
        const info = model.cityMinesInfo;
        if (!Array.isArray(info) || Number(info[0]) !== cityId || !Array.isArray(info[1])) {
          quanHungProbe(T, state, rpc, cityId);
          return 'waiting_city_mine_info';
        }
        if (info[1].length >= capacity) continue;
        if (typeof rpc?.reqMinesOpt !== 'function') return 'mining_rpc_unavailable';
        T.pending = { kind: 'mine', cityId, before: state.mineSignature, at: Date.now() };
        T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_mining_server_ack'; S.sent++;
        try {
          const result = rpc.reqMinesOpt([cityId, 0]);
          if (result === false) throw Error('native_reqMinesOpt_returned_false');
        } catch (error) {
          T.blocked = { ...T.pending, reason: 'mining_send_error_no_retry' };
          T.pending = null; T.blocking = false; T.reason = 'mining_send_error_no_retry'; T.error = String(error); S.lastError = T.error;
          console.warn('[RED DOT] Quanh Hung mining request failed:', error);
        }
        return T.pending ? 'waiting_mining_server_ack' : T.reason;
      }
      return 'no_free_mining_pit';
    }
    function runQuanHung() {
      const T = S.quanHung; T.blocking = false;
      const state = quanHungSnapshot(), model = state.model, rpc = quanHungRpc(), config = state.config;
      const currentScene = Number.isFinite(state.scene) ? state.scene : null;
      if (T.pending) {
        const p = T.pending, after = quanHungSnapshot(), sameMine = after.miningActive &&
          Number(after.model?.selfCurMiningInfo?.[0]) === Number(p.cityId);
        const acknowledged = p.kind === 'farm' ?
          (after.farmLeft < p.farmBefore || !!after.model?.myPointInfo?.[0]) :
          p.kind === 'mine' ? sameMine :
            (after.challengeLeft < p.challengeBefore ||
              (Number.isFinite(p.sceneBefore) && Number.isFinite(after.scene) && after.scene !== p.sceneBefore) ||
              W._$a?.SceneUtil?.isCommonScene === false);
        if (acknowledged) { T.completed++; T.pending = null; T.blocked = null; T.reason = 'server_state_acknowledged'; S.confirmed++; return; }
        if (Date.now() - p.at > 25000) {
          T.blocked = { ...p, reason: p.kind + '_ack_timeout_no_retry' }; T.pending = null;
          T.blocking = false; T.reason = T.blocked.reason; return;
        }
        T.blocking = true; T.reason = 'waiting_' + p.kind + '_server_ack'; return;
      }
      if (T.blocked) {
        const p = T.blocked, unchanged = p.kind === 'farm' ?
          state.farmLeft === p.farmBefore && state.farmSignature === p.before :
          p.kind === 'mine' ? state.mineSignature === p.before :
            state.challengeSignature === p.before;
        if (unchanged) { T.reason = p.reason; return; }
        T.blocked = null;
      }
      if (!S.enabled || !owned() || !state.model || !state.config || !state.active) {
        T.reason = !state.model || !state.config ? 'waiting_quanhung_models' :
          !state.active ? 'event_closed' : 'waiting_safe_context';
        return;
      }
      if (W._$a?.SceneUtil?.isCommonScene !== true ||
        Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true ||
        W._Ba?._$a?._yo?.ins?.isInMission === true || W._Ba?._rJ?._O$?.ins?.isDead === true ||
        (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner ||
        redActionInFlight()) {
        T.reason = 'waiting_safe_context'; return;
      }
      if (Date.now() - T.lastSend < 1200) { T.reason = 'request_cooldown'; return; }
      if (state.farmLeft > 0 && (model.guidIsDone === true || model.guidIsDone === 1) && Array.isArray(model._SNt) &&
        Array.isArray(model._CNt) && !model._SNt[0]) {
        const slot = quanHungFarmSlot(model);
        if (slot !== null) {
          if (typeof rpc?.reqExFarming !== 'function') { T.reason = 'farming_rpc_unavailable'; return; }
          T.pending = { kind: 'farm', slot, farmBefore: state.farmLeft, before: state.farmSignature, at: Date.now() };
          T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_farm_server_ack'; S.sent++;
          try {
            const result = rpc.reqExFarming([slot]);
            if (result === false) throw Error('native_reqExFarming_returned_false');
          } catch (error) {
            T.blocked = { ...T.pending, reason: 'farming_send_error_no_retry' };
            T.pending = null; T.blocking = false; T.reason = 'farming_send_error_no_retry'; T.error = String(error); S.lastError = T.error;
            console.warn('[RED DOT] Quanh Hung occupation request failed:', error);
          }
          return;
        }
      }
      quanHungProbe(T, state, rpc);
      if (model._JNt && model._ZNt !== undefined) {
        const mineResult = quanHungStartMining(T, state, rpc);
        if (T.pending) { T.reason = mineResult; return; }
        if (mineResult === 'waiting_mining_state' || mineResult === 'waiting_city_mine_info')
          T.reason = mineResult;
      }
      if (state.challengeLeft <= 0) { T.reason = 'no_free_challenge_attempts'; return; }
      const target = quanHungChallengeTarget(state);
      if (!target) { T.reason = 'no_eligible_enemy_city'; return; }
      const sceneRpc = W._Ba?._n1?._sst?._Cht?.inst;
      if (typeof sceneRpc?.rqEtScene !== 'function') { T.reason = 'challenge_rpc_unavailable'; return; }
      try { W.KVPV_ENTRY_LEDGER?.observe(target.mapId, { remaining: state.challengeLeft, source: 'quanh_hung_challenge' }); } catch (_) {}
      T.pending = {
        kind: 'challenge', cityId: target.cityId, mapId: target.mapId,
        challengeBefore: state.challengeLeft, before: state.challengeSignature, sceneBefore: currentScene, at: Date.now()
      };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_challenge_server_ack'; S.sent++;
      try {
        const result = sceneRpc.rqEtScene(7401, target.mapId);
        if (result === false) throw Error('native_rqEtScene_returned_false');
      } catch (error) {
        T.blocked = { ...T.pending, reason: 'challenge_send_error_no_retry' };
        T.pending = null; T.blocking = false; T.reason = 'challenge_send_error_no_retry'; T.error = String(error); S.lastError = T.error;
        console.warn('[RED DOT] Quanh Hung challenge request failed:', error);
      }
    }

    function disableLegacyExpeditionTaskPlugins() {
      const T = S.expedition, v = __getKVPV15();
      if (T.legacyDisabled) return;
      if (typeof v?.toggle !== 'function') { T.reason = 'waiting_legacy_plugin_api'; return; }
      try {
        v.toggle('dailyExpedition', false);
        v.toggle('limitedExpedition', false);
        v.toggle('expeditionMilestone', false);
        T.legacyDisabled = true; T.legacyError = '';
      } catch (error) {
        T.legacyError = String(error); S.lastError = T.legacyError;
        console.warn('[RED DOT] Could not disable legacy expedition task claims:', error);
      }
    }

    const xianfuAppearanceModel = __captureESMFunction((__esmLocal45 = (() => W._Ba?._Q9?.home_mansion?._tZ?.ins)), "xianfuAppearanceModel");
    const xianfuAppearanceRpc = __captureESMFunction((__esmLocal46 = (() => W._Ba?._Q9?.home_mansion?._Hun?.ins)), "xianfuAppearanceRpc");
    const xianfuAppearanceBag = __captureESMFunction((__esmLocal47 = (() => W._Ba?._Ic?._aQ?.ins)), "xianfuAppearanceBag");
    const xianfuAppearanceCount = __captureESMFunction((__esmLocal48 = (id => Number(xianfuAppearanceBag()?.getItemCountById?.(Number(id)) || 0))), "xianfuAppearanceCount");
    // Xianfu appearance, illusion, and task handlers.
    function xianfuAppearanceState(redId) {
      const m = xianfuAppearanceModel(), feed = W._ft?._yvi?.ins, magic = W._ft?._hSn?.ins, refine = W._ft?._DZ?.ins;
      if (!m) return { ready: false, reason: 'waiting_appearance_model' };
      if (redId === 635) {
        const level = Number(m.feedLevel), cur = feed?.getCfgByLv?.(level), next = feed?.getCfgByLv?.(level + 1), cost = cur?.[1]?.[0];
        const ownedCount = xianfuAppearanceCount(cost);
        const ready = api.isActive(635) && m.getFeedUpRP?.() === true && !!next && Number.isSafeInteger(Number(cost)) && ownedCount >= Number(cur?.[1]?.[1]);
        return {
          ready, reason: ready ? 'ready' : next ? 'no_feed_material' : 'feed_max', level, cost: Number(cost), need: Number(cur?.[1]?.[1]), owned: ownedCount,
          signature: ''+level, resourceSignature: Number(cost)+'|'+ownedCount
        };
      }
      if (redId === 636) {
        const ids = feed?.getAllSkillId?.() || [], choices = []; let sigRows = '';
        for (const raw of ids) {
          const id = Number(raw), level = Number(m.getFeedSkillLvById?.(id) || 0), required = feed?.getAllCanUpLvBySkillid?.(id)?.[level], skillId = id * 10000 + level;
          sigRows += id+':'+level+',';
          if (Number.isFinite(required) && Number(m.feedLevel) >= required && W._ft?._nY?.ins?.getCfgById?.(skillId + 1)) choices.push({ id, level, skillId, required });
        }
        return { ready: api.isActive(636) && choices.length > 0, reason: choices.length ? 'ready' : 'no_feed_skill_ready', choices, signature: Number(m.feedLevel)+'|'+sigRows, resourceSignature: ''+Number(m.feedLevel) };
      }
      if (redId === 637) {
        const ids = magic?.getShowids?.() || [], choices = []; let sigRows = '', resRows = '';
        for (const raw of ids) {
          const id = Number(raw), level = Number(m.getShowidsInfo?.(id)?.[1] || 0), cfg = magic?.getCfgByIdAndLv?.(id, level), cost = cfg?.[2]?.[0], item = Number(cost?.[0]), need = Number(cost?.[1]), have = xianfuAppearanceCount(item), vipNeed = Number(W._et?.getSvipLimit?.(item) || 0), vip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv || 0);
          sigRows += id+':'+level+','; resRows += Number(cost?.[0])+':'+have+',';
          if (cfg && Number.isSafeInteger(item) && item > 0 && need > 0 && have >= need && vip >= vipNeed) choices.push({ id, level, item, need, have, vipNeed });
        }
        return { ready: api.isActive(637) && choices.length > 0, reason: choices.length ? 'ready' : 'no_illusion_upgrade_ready', choices, signature: sigRows, resourceSignature: resRows };
      }
      if (redId === 638) {
        const choices = []; let sigRows = '', resRows = '';
        for (let type = 0; type < 4; type++) {
          const row = m.getRefineInfoByType?.(type), level = Number(row?.[1] || 0), cfg = refine?.getCfgByTypeAndLv?.(type, level), cost = cfg?.[2]?.[0], item = Number(cost?.[0]), need = Number(cost?.[1]), have = xianfuAppearanceCount(item), max = Number(refine?.getMaxLvByLv?.(type, level));
          sigRows += type+':'+level+','; resRows += Number(cost?.[0])+':'+xianfuAppearanceCount(cost?.[0])+',';
          if (cfg && Number.isFinite(max) && level < max && Number.isSafeInteger(item) && item > 0 && need > 0 && have >= need) choices.push({ type, level, item, need, have, max });
        }
        return { ready: api.isActive(638) && choices.length > 0, reason: choices.length ? 'ready' : 'no_refine_material_ready', choices, signature: sigRows, resourceSignature: resRows };
      }
      if (redId === 817) {
        const ids = magic?.getShowids?.() || [], choices = [];
        for (const raw of ids) {
          const id = Number(raw), show = m.getShowidsInfo?.(id), level = Number(show?.[1] || 0), active = m.getActiveSkillById?.(id), base = magic?.getCfgByIdAndLv?.(id, 0)?.[8], skill = active ? Number(W._et?._XQ?.(active[1], active[2]) || 0) : Number(base || 0), nextSkill = W._ft?._nY?.ins?.getCfgById?.(skill + 1);
          if (level > 0 && skill > 0 && nextSkill && m.isActiveIluSkill?.(id) === true) choices.push({ id, level, skill, active: !!active });
        }
        return { ready: api.isActive(817) && choices.length > 0, reason: choices.length ? 'ready' : 'no_illusion_skill_ready', choices, signature: JSON.stringify(ids.map(__captureESMFunction((__esmLocal55 = (id => [Number(id), Number(m.getShowidsInfo?.(Number(id))?.[1] || 0), m.getActiveSkillById?.(Number(id))])), ""))) };
      }
      return { ready: false, reason: 'unknown_appearance_action' };
    }
    __esmLocal49 = xianfuAppearanceState;

    function runXianfuAppearance(redId) {
      const T = S.xianfuAppearance, m = xianfuAppearanceModel(), r = xianfuAppearanceRpc(); T.blocking = false;
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      const p = T.pending;
      if (p) {
        const after = xianfuAppearanceState(p.redId);
        if (after.signature && after.signature !== p.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + p.redId; S.confirmed++; return; }
        if (Date.now() - p.at > 25000) { T.blocked = { redId: p.redId, before: p.before, resourceBefore: p.resourceBefore, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        if (Date.now() - Number(p.lastProbe || p.at) >= 3000) { p.lastProbe = Date.now(); try { r?._Fun?.(); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); } }
        T.blocking = true; T.reason = 'waiting_server_ack_' + p.redId; return;
      }
      if (T.blocked) { const after = xianfuAppearanceState(T.blocked.redId); if (!after.signature || (after.signature === T.blocked.before && after.resourceSignature === T.blocked.resourceBefore)) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      const state = xianfuAppearanceState(redId); if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 700) return;
      let choice, action;
      if (redId === 635) { choice = { level: state.level }; action = __captureESMFunction((__esmLocal57 = (() => r.FeedXianFuShow())), "action"); }
      else if (redId === 636) { choice = state.choices[0]; action = __captureESMFunction((__esmLocal58 = (() => r.AddXianFuShowSkillLevel(choice.skillId))), "action"); }
      else if (redId === 637) { choice = state.choices[0]; action = __captureESMFunction((__esmLocal59 = (() => r.AddXianFuMagicShow(choice.id))), "action"); }
      else if (redId === 638) { choice = state.choices[0]; const vip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv || 0), vipNeed = Number(W._et?.getSvipLimit?.(68001) || 0); action = __captureESMFunction((__esmLocal60 = (() => r.AddXianFuShowRefine(choice.type, vip >= vipNeed ? 1 : 0))), "action"); }
      else { choice = state.choices[0]; action = __captureESMFunction((__esmLocal61 = (() => r.ActiveXianFuSkill(choice.id))), "action"); }
      if (typeof action !== 'function' || !r) { T.reason = 'waiting_appearance_rpc'; return; }
      T.pending = { redId, before: state.signature, resourceBefore: state.resourceSignature, choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack_' + redId; S.sent++;
      try { const result = action(); if (result === false) throw Error('native_xianfu_appearance_rpc_returned_false'); }
      catch (e) { T.blocked = { redId, before: state.signature, resourceBefore: state.resourceSignature, at: Date.now() }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal56 = runXianfuAppearance;

    // Client: Thần Binh ảo hóa 23/24/25/26/872; Phi Phong 642/643/644/645/955
    // (cloak below); Hóa Linh 688-691 has no verified RPC here, catalog-only.
    /* ---- Ảo ảnh vũ khí / ngoại hình ---- */
    const weaponIllusionTiers = new Map([[23, 3], [24, 4], [25, 5], [26, 6], [872, 7]]);
    const weaponIllusionNames = { 3: 'Trân', 4: 'Cực', 5: 'Huyền', 6: 'Điển', 7: 'Tàng' };
    function weaponIllusionState(redId) {
      const tier = weaponIllusionTiers.get(Number(redId)), m = W._Ba?._M4?._HJ?.inst, cfg = W._ft?._r$?.ins, bag = W._Ba?._Ic?._aQ?.ins, rpc = W._Ba?._M4?._j6t?.inst;
      if (!tier || !m || !cfg || !bag || typeof m._Hyt !== 'function' || typeof cfg.getSkinCfgByType !== 'function' || typeof cfg.getHuanhuaCfgByIdAndLev !== 'function' || typeof rpc?.mgcLv !== 'function') return { ready: false, reason: 'waiting_weapon_illusion_data' };
      const rows = cfg.getSkinCfgByType(tier) || [], choices = [];
      for (const row of rows) {
        const id = Number(row?.[0]), entry = m.hhuaLst?.get?.(id), level = Number(entry?.[1] || 0), current = cfg.getHuanhuaCfgByIdAndLev(id, level), next = cfg.getHuanhuaCfgByIdAndLev(id, level + 1);
        if (!Number.isSafeInteger(id) || id <= 0 || !current || !next) continue;
        let eligible = false; try { eligible = m._Hyt(id, level, entry?.[2] || false, Number(entry?.[3] || 0)) === true; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
        if (!eligible) continue;
        const costs = current?.[2] || [], available = costs.map(__captureESMFunction((__esmLocal63 = (cost => ({ item: Number(cost?.[0]), need: Number(cost?.[1]), owned: Number(bag.getItemCountById?.(Number(cost?.[0])) || 0) }))), ""));
        const selected = typeof m._cqt === 'function' ? m._cqt(current) : available[0] ? [available[0].item, available[0].need] : null;
        choices.push({ id, level, tier, item: Number(selected?.[0]), need: Number(selected?.[1]), owned: Number(bag.getItemCountById?.(Number(selected?.[0])) || 0), costs: available });
      }
      const allIds = rows.map(__captureESMFunction((__esmLocal64 = (row => Number(row?.[0]))), "")).filter(__captureESMFunction((__esmLocal65 = (id => Number.isSafeInteger(id) && id > 0)), ""));
      const signature = JSON.stringify(allIds.map(__captureESMFunction((__esmLocal66 = (id => { const entry = m.hhuaLst?.get?.(id); return [id, Number(entry?.[1] || 0), entry?.[2] === true, Number(entry?.[3] || 0)]; })), "")));
      const resourceSignature = JSON.stringify(choices.map(__captureESMFunction((__esmLocal67 = (choice => [choice.id, choice.costs.map(__captureESMFunction((__esmLocal68 = (cost => [cost.item, cost.owned])), ""))])), "")));
      return { ready: api.isActive(redId) && choices.length > 0, reason: choices.length ? 'ready' : 'no_eligible_' + weaponIllusionNames[tier] + '_upgrade', tier, choices, signature, resourceSignature };
    }
    __esmLocal62 = weaponIllusionState;

    function runWeaponIllusion(redId) {
      const T = S.weaponIllusion, m = W._Ba?._M4?._HJ?.inst, rpc = W._Ba?._M4?._j6t?.inst; T.blocking = false;
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const after = weaponIllusionState(T.pending.redId);
        if (after.signature && after.signature !== T.pending.before) { const ackId = T.pending.redId; T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + ackId; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { redId: T.pending.redId, before: T.pending.before, resourceBefore: T.pending.resourceBefore, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_server_ack_' + T.pending.redId; return;
      }
      if (T.blocked) { const after = weaponIllusionState(T.blocked.redId); if (!after.signature || (after.signature === T.blocked.before && after.resourceSignature === T.blocked.resourceBefore)) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      const state = weaponIllusionState(redId); if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 800) return;
      const choice = state.choices[0]; T.pending = { redId, before: state.signature, resourceBefore: state.resourceSignature, choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack_' + weaponIllusionNames[state.tier]; S.sent++;
      try { const result = rpc.mgcLv([choice.id]); if (result === false) throw Error('native_weapon_illusion_rpc_returned_false'); }
      catch (e) { T.blocked = { redId, before: state.signature, resourceBefore: state.resourceSignature, at: Date.now() }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal69 = runWeaponIllusion;

    const appearanceIllusionDefs = {
      wing: { ids: [29, 30, 31, 32, 871], tiers: [3, 4, 5, 6, 7], model: __captureESMFunction((__esmLocal70 = (() => W._Ba?._RJ?._DJ?.ins)), "model"), cfg: __captureESMFunction((__esmLocal71 = (() => W._ft?._PZ?.ins)), "cfg"), rpc: __captureESMFunction((__esmLocal72 = (() => W._Ba?._RJ?._R6t?.ins)), "rpc"), method: 'magicLev', list: __captureESMFunction((__esmLocal73 = (m => m?.huanhuaLs)), "list"), info: __captureESMFunction((__esmLocal74 = ((m, id) => m?.huanhuaLs?.get?.(id))), "info"), getRows: __captureESMFunction((__esmLocal75 = ((c, t) => c?.getSkinCfgByType?.(t) || [])), "getRows"), getCfg: __captureESMFunction((__esmLocal76 = ((c, id, lv) => c?.getHuanhuaCfgByIdAndLv?.(id, lv))), "getCfg"), cost: __captureESMFunction((__esmLocal77 = ((m, row, current) => m?._cqt?.(current))), "cost"), eligibility: __captureESMFunction((__esmLocal78 = ((m, id, lv, e) => m?._Hyt?.(id, lv, e?.[2] || false, Number(e?.[3] || 0)) === true)), "eligibility") },
      fashion: { ids: [145, 144, 146, 147, 873], tiers: [3, 4, 5, 6, 7], model: __captureESMFunction((__esmLocal79 = (() => W._Ba?._KJ?._qJ?.inst)), "model"), cfg: __captureESMFunction((__esmLocal80 = (() => W._ft?._Eqt?.ins)), "cfg"), rpc: __captureESMFunction((__esmLocal81 = (() => W._Ba?._KJ?._Ejt?.inst)), "rpc"), method: 'addFashMgcShow', list: __captureESMFunction((__esmLocal82 = (m => m?.fashInfo?.[4])), "list"), info: __captureESMFunction((__esmLocal83 = ((m, id) => m?.getMgcShowInfoById?.(id))), "info"), getRows: __captureESMFunction((__esmLocal84 = ((c, t) => c?.getCfgsByQuality?.(t) || [])), "getRows"), getCfg: __captureESMFunction((__esmLocal85 = ((c, id, lv) => c?.getCfgByShowIdAndLevel?.(id, lv))), "getCfg"), cost: __captureESMFunction((__esmLocal86 = ((m, row) => m?.getActLst?.(row))), "cost"), eligibility: __captureESMFunction((__esmLocal87 = (() => true)), "eligibility") },
      arm: { ids: [152, 151, 153, 154, 874], tiers: [3, 4, 5, 6, 7], model: __captureESMFunction((__esmLocal88 = (() => W._Ba?._UJ?._XJ?.ins)), "model"), cfg: __captureESMFunction((__esmLocal89 = (() => W._ft?._VKt?.ins)), "cfg"), rpc: __captureESMFunction((__esmLocal90 = (() => W._Ba?._UJ?._Ujt?.ins)), "rpc"), method: 'addHandMagShow', list: __captureESMFunction((__esmLocal91 = (m => m?.handInfo?.[4])), "list"), info: __captureESMFunction((__esmLocal92 = ((m, id) => m?.getMagicShowInfoById?.(id))), "info"), getRows: __captureESMFunction((__esmLocal93 = ((c, t) => c?.getCfgsByQuality?.(t) || [])), "getRows"), getCfg: __captureESMFunction((__esmLocal94 = ((c, id, lv) => c?.getCfgByShowIdAndLevel?.(id, lv))), "getCfg"), cost: __captureESMFunction((__esmLocal95 = ((m, row, current) => m?._NKt?.(row))), "cost"), eligibility: __captureESMFunction((__esmLocal96 = (() => true)), "eligibility") },
      cloak: { ids: [642, 643, 644, 645, 955], tiers: [3, 4, 5, 6, 7], model: __captureESMFunction((__esmLocal97 = (() => W._Ba?._JJ?._QJ?.inst)), "model"), cfg: __captureESMFunction((__esmLocal98 = (() => W._ft?._o$?.ins)), "cfg"), rpc: __captureESMFunction((__esmLocal99 = (() => W._Ba?._JJ?._Oun?.inst)), "rpc"), method: 'mgcLv', list: __captureESMFunction((__esmLocal100 = (m => m?.hhuaLst)), "list"), info: __captureESMFunction((__esmLocal101 = ((m, id) => m?.getMgcShowInfoById?.(id) || m?.hhuaLst?.get?.(id))), "info"), getRows: __captureESMFunction((__esmLocal102 = ((c, t) => c?.getSkinCfgByType?.(t) || [])), "getRows"), getCfg: __captureESMFunction((__esmLocal103 = ((c, id, lv) => c?.getHuanhuaCfgByIdAndLev?.(id, lv) || c?.getCfgByIdAndLv?.(id, lv))), "getCfg"), cost: __captureESMFunction((__esmLocal104 = ((m, row, current) => m?._cqt?.(current))), "cost"), eligibility: __captureESMFunction((__esmLocal105 = ((m, id, lv, e) => m?._Hyt?.(id, lv, e?.[2] || false, Number(e?.[3] || 0)) === true)), "eligibility") }
    };
    const appearanceIllusionName = { wing: 'Linh Dực', fashion: 'Thời Trang', arm: 'Linh Tí', cloak: 'Phi Phong' };
    function appearanceIllusionState(kind, redId) {
      const d = appearanceIllusionDefs[kind], m = d?.model?.(), c = d?.cfg?.(), bag = W._Ba?._Ic?._aQ?.ins, rpc = d?.rpc?.(), idx = d?.ids?.indexOf(Number(redId)), tier = idx >= 0 ? d.tiers[idx] : 0;
      if (!d || !tier || !m || !c || !bag || typeof rpc?.[d.method] !== 'function') return { ready: false, reason: 'waiting_' + kind + '_illusion_data' };
      const rows = d.getRows(c, tier) || [], choices = [];
      for (const row of rows) {
        const id = Number(row?.[0]), entry = d.info(m, id), level = Number(entry?.[1] || 0), current = d.getCfg(c, id, level), next = d.getCfg(c, id, level + 1);
        if (!Number.isSafeInteger(id) || id <= 0 || !current || !next) continue;
        let eligible = false; try { eligible = d.eligibility(m, id, level, entry) === true; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
        if (!eligible) continue;
        const cost = d.cost?.(m, row, current) || current?.[2]?.[0], item = Number(cost?.[0]), need = Number(cost?.[1]), ownedCount = Number(bag.getItemCountById?.(item) || 0), vipLimit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
        if (!Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || ownedCount < need || !Number.isFinite(vipLimit) || !Number.isFinite(svip) || svip < vipLimit) continue;
        choices.push({ id, level, tier, item, need, owned: ownedCount, svip, vipLimit });
      }
      const ids = rows.map(__captureESMFunction((__esmLocal107 = (row => Number(row?.[0]))), "")).filter(__captureESMFunction((__esmLocal108 = (id => Number.isSafeInteger(id) && id > 0)), "")), list = d.list(m), signature = JSON.stringify(ids.map(__captureESMFunction((__esmLocal109 = (id => { const e = d.info(m, id); return [id, Number(e?.[1] || 0), e?.[2] === true, Number(e?.[3] || 0)]; })), ""))), resourceSignature = JSON.stringify(choices.map(__captureESMFunction((__esmLocal110 = (x => [x.id, x.item, Number(bag.getItemCountById?.(x.item) || 0)])), "")));
      return { ready: api.isActive(redId) && choices.length > 0, reason: choices.length ? 'ready' : 'no_eligible_' + kind + '_illusion_upgrade', tier, choices, signature, resourceSignature, listReady: !!list };
    }
    __esmLocal106 = appearanceIllusionState;

    function runAppearanceIllusion(kind, redId) {
      const T = S.appearanceIllusion, d = appearanceIllusionDefs[kind], rpc = d?.rpc?.(); T.blocking = false;
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) { const p = T.pending, after = appearanceIllusionState(p.kind, p.redId); if (after.signature && after.signature !== p.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + p.kind + '_' + p.redId; S.confirmed++; return; } if (Date.now() - p.at > 25000) { T.blocked = { ...p }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; } T.blocking = true; T.reason = 'waiting_server_ack_' + p.kind; return; }
      if (T.blocked) { const after = appearanceIllusionState(T.blocked.kind, T.blocked.redId); if (!after.signature || (after.signature === T.blocked.before && after.resourceSignature === T.blocked.resourceBefore)) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      const state = appearanceIllusionState(kind, redId); if (!state.ready) { T.reason = state.reason; return; } if (Date.now() - T.lastSend < 800) return;
      const choice = state.choices[0]; T.pending = { kind, redId, before: state.signature, resourceBefore: state.resourceSignature, choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack_' + kind + '_' + state.tier; S.sent++;
      try { const result = kind === 'fashion' || kind === 'arm' ? rpc[d.method](choice.id) : rpc[d.method]([choice.id]); if (result === false) throw Error('native_' + kind + '_illusion_rpc_returned_false'); }
      catch (e) { T.blocked = { ...T.pending }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal111 = runAppearanceIllusion;

    function runXianfuTasks() {
      const T = S.xianfu, r = xianfuRpc(); T.blocking = false;
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = xianfuTaskSnapshot();
      if (state.reason === 'waiting_xianfu_task_data' && Date.now() - T.lastTaskQuery >= 30000) {
        T.lastTaskQuery = Date.now(); try { r?.getXianfuTaskList?.(); T.reason = 'refreshing_task_data'; } catch (e) { T.reason = 'task_query_error'; S.lastError = String(e); } return;
      }
      if (T.pending) {
        const p = T.pending;
        if (p.kind === 'xianfu_task' || p.kind === 'xianfu_milestone') {
          if (Date.now() - Number(p.lastProbe || p.at) >= 3000) { p.lastProbe = Date.now(); try { r?.getXianfuTaskList?.(); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); } }
          const after = xianfuTaskSnapshot();
          if (after.signature && after.signature !== p.before) { T.pending = null; T.blocked = null; T.reason = 'task_reward_acknowledged'; S.confirmed++; return; }
        }
        if (Date.now() - p.at > 30000) { T.blocked = { before: p.before, at: p.at, kind: p.kind, redId: p.redId }; T.pending = null; T.reason = 'task_ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_task_server_ack'; return; }
      }
      if (T.blocked) {
        const nowState = xianfuTaskSnapshot();
        if (!nowState.signature || nowState.signature === T.blocked.before) { T.reason = 'task_ack_timeout_no_retry'; return; }
        T.blocked = null;
      }
      if (!state.ready) { T.reason = state.reason; return; }
      const choice = state.eligible[0], before = state.signature;
      T.pending = { kind: choice.kind === 'task' ? 'xianfu_task' : 'xianfu_milestone', redId: 84, choice, before, at: Date.now() };
      T.lastSend = Date.now(); T.blocking = true; T.reason = 'waiting_task_server_ack'; S.sent++;
      try {
        const result = choice.kind === 'task' ? r.getXianFuTaskAward([choice.id]) : r.getXianFuActivaAward([choice.index]);
        if (result === false) throw Error('native_task_reward_api_returned_false');
      } catch (e) { T.blocked = { before, at: Date.now(), kind: T.pending.kind, redId: 84 }; T.pending = null; T.blocking = false; T.reason = 'task_send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal112 = runXianfuTasks;

    function runXianfu(redId) {
      const T = S.xianfu, m = xianfuModel(), r = xianfuRpc(); T.blocking = false; xianfuWatch();
      if (!S.enabled || !owned() || !svipContext(redId === 78) || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = T.pending;
        if (p.kind === 'craft' && T.ack > p.ack) {
          const afterSig = xianfuSig([p.buildingId]);
          if (afterSig !== p.before) {
            const recipes = W._ft?._Jdt?.ins?.getCfgByIdAndLv?.(p.buildingId, p.level)?.[5];
            T.cursor.set(p.buildingId, { level: p.level, index: (p.choice.index + 1) % Math.max(1, Array.isArray(recipes) ? recipes.length : 1) });
            T.pending = null; T.blocked = null; T.reason = 'craft_acknowledged'; S.confirmed++; return;
          }
        } else if (p.kind === 'handbook') {
          const after = xianfuHandbookState(p.redId);
          if (after.signature && after.signature !== p.before) { T.pending = null; T.blocked = null; T.reason = 'handbook_acknowledged'; S.confirmed++; return; }
        } else if (p.kind === 'collect') {
          if (xianfuSig(p.ids) !== p.before) { T.pending = null; T.blocked = null; T.reason = 'collection_acknowledged'; S.confirmed++; return; }
        }
        if (Date.now() - Number(p.lastProbe || p.at) >= 3000) {
          p.lastProbe = Date.now();
          try {
            if (p.kind === 'handbook') r?.getIllustratedHandbook?.();
            else if (p.kind === 'collect') for (const id of p.ids || []) r?.getBuildingInfo?.([id]);
            else if (p.kind === 'craft') r?.getBuildingInfo?.([p.buildingId]);
          } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
        }
        if (Date.now() - p.at > 30000) { T.blocked = { before: p.before, at: p.at, kind: p.kind, redId: p.redId, ids: p.ids, buildingId: p.buildingId }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (T.blocked) {
        let current = '';
        if (T.blocked.kind === 'handbook') current = xianfuHandbookState(T.blocked.redId).signature || '';
        else if (T.blocked.kind === 'collect') current = xianfuSig(T.blocked.ids || []);
        else if (T.blocked.kind === 'craft') current = xianfuRecipeState(T.blocked.buildingId).signature || '';
        else current = xianfuSig([0, 1, 2]);
        if (current !== T.blocked.before) { T.blocked = null; T.blockedAt = 0; T.blockedTries = 0; }
        else if (!T.blockedAt) { T.blockedAt = Date.now(); T.reason = 'ack_timeout_no_retry'; return; }
        else if (Date.now() - T.blockedAt >= XIANFU_BLOCK_RETRY_MS) {
          // Retry instead of waiting for a state change that will never come,
          // but bounded: max 3 blocked retries per logic day, then stay
          // blocked until the signature or the day changes (was infinite).
          const day = logicDayKey();
          if (T.blockedDay !== day) { T.blockedDay = day; T.blockedTries = 0; }
          if (Number(T.blockedTries || 0) >= 3) { T.reason = 'xianfu_blocked_retry_limit'; return; }
          T.blockedTries = Number(T.blockedTries || 0) + 1;
          T.blocked = null; T.blockedAt = 0; T.reason = 'xianfu_blocked_retry';
        } else { T.reason = 'ack_timeout_no_retry'; return; }
      }
      if (!m || !r) { T.reason = 'waiting_xianfu_model'; return; }
      if (xianfuRefresh()) { T.reason = 'refreshing_xianfu_state'; return; }
      if ([76, 77].includes(redId)) {
        const id = redId === 76 ? 0 : 1, b = xianfuBuild(id);
        if (!Array.isArray(b) || Number(b[3]) !== 3 || typeof r.getBuildProduceAward !== 'function') { T.reason = 'no_collectible_building'; return; }
        const before = xianfuSig([id]); T.pending = { kind: 'collect', redId, ids: [id], before, at: Date.now() }; T.lastSend = Date.now(); T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
        try { r.getBuildProduceAward([id], xianfuRewardItems(id)); } catch (e) { T.blocked = { kind: 'collect', ids: [id], before, at: Date.now() }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
        return;
      }
      if ([85, 86, 87, 88].includes(redId)) {
        const state = xianfuHandbookState(redId), rpc = r;
        if (!state.ready || typeof rpc.PromoteIllustratedHandbook !== 'function') { T.reason = state.reason || 'waiting_handbook_rpc'; return; }
        const choice = state.choices[0]; T.pending = { kind: 'handbook', redId, choice, before: state.signature, at: Date.now() }; T.lastSend = Date.now(); T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
        try { rpc.PromoteIllustratedHandbook([choice.id]); } catch (e) { T.blocked = { kind: 'handbook', redId, before: state.signature, at: Date.now() }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
        return;
      }
      if (redId !== 78 || !api.isActive(78)) { T.reason = 'red_dot_clear'; return; }
      for (const id of [FURNACE_BUILDING_ID]) {
        const b = xianfuBuild(id), status = Number(b?.[3]);
        if (!Array.isArray(b) || !Number.isFinite(status)) { T.reason = 'waiting_furnace_data'; return; }
        if (FURNACE_COLLECT_STATUSES.includes(status)) {
          const before = xianfuSig([id]); T.pending = { kind: 'collect', redId: 78, ids: [id], before, at: Date.now() }; T.lastSend = Date.now(); T.blocking = true; T.reason = 'waiting_pill_collection_ack'; S.sent++;
          try { r.getBuildProduceAward([id], xianfuRewardItems(id)); } catch (e) { T.blocked = { kind: 'collect', ids: [id], before, at: Date.now() }; T.blockedAt = 0; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
          return;
        }
        if (status !== 0) { T.reason = 'furnace_busy'; return; }
        const state = xianfuRecipeState(id);
        // Never fall through to `no_ready_xianfu_work` here: that generic reason
        // hid every real furnace gate (energy, pill limit, missing config), which
        // is why "lò không luyện" had no visible cause.
        if (!state.ready) { T.reason = state.reason || 'furnace_not_ready'; return; }
        const before = state.signature, ack = T.ack, choice = state.choice;
        T.pending = { kind: 'craft', redId: 78, buildingId: id, level: state.level, choice, before, ack, at: Date.now() }; T.lastSend = Date.now(); T.blocking = true; T.reason = 'waiting_craft_ack'; S.sent++;
        try { r.makeItem([id, [[choice.index, choice.qty]]]); } catch (e) { T.blocked = { kind: 'craft', buildingId: id, before, at: Date.now() }; T.blockedAt = 0; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
        return;
      }
      T.reason = 'no_ready_xianfu_work';
    }
    __esmLocal113 = runXianfu;

    // Daily and weekly reward, check-in, and login-award handlers.
    function blessingContext(allowHoldKey) {
      // Entry rqEtScene from inside another instance only earns the
      // "Trong phó bản không thể đổi" banner; require common, non-far-ring.
      // The entry owner for a reserved event must allow its own 62 hold:
      // requiring no hold at all made the tientuyen reservation block
      // red-dot 110 entry for the whole window.
      const hold = __getKVPV6()?.hold?.();
      return W._Ba?._$a?.SceneUtil?.isCommonScene === true && !inFarRing() && W._Ba?._$a?._yo?.ins?.isInMission !== true &&
        W._Ba?._rJ?._O$?.ins?.isDead !== true && !(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner &&
        (!hold || hold.key === allowHoldKey);
    }
    __esmLocal114 = blessingContext;

    /* ---- Kho báu, phúc lợi tuần, Cửu Tiêu, điểm danh, quà đăng nhập ---- */
    const treasureTypes = new Map([[260, 0], [261, 4], [262, 3], [263, 1], [264, 2], [265, 9], [266, 10], [267, 11], [680, 15]]);
    function treasureState(type, redId) {
      const m = W._Ba?._ze?._Ve?.ins;
      if (!m || typeof m.isFirst !== 'function' || typeof m.isFcOpenByType !== 'function') return null;
      const first = m.isFirst(type);
      // Red dot is a change-detection signal only (wake + ACK snapshot),
      // never a gate for sending the free-draw opcode.
      const dot = redId !== undefined ? (api.isActive(redId) ? 1 : 0) : '';
      return { free: (first === true || first === 1) && m.isFcOpenByType(type) === true,
        signature: first+'|'+m.getValue?.(type)+'|'+m.getNum?.(type)+'|'+m.getTimes?.(type)+'|'+dot };
    }
    __esmLocal115 = treasureState;

    function runTreasureFree(redId) {
      const T = S.treasureFree;
      T.blocking = false;
      const m = W._Ba?._ze?._Ve?.ins;
      if (T.pending) {
        const p = T.pending, now = treasureState(p.type, p.redId), reply = m?.xbRep;
        if (now && now.signature !== p.before && now.free === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_free_draw'; S.confirmed++; return; }
        if (reply !== p.reply && Array.isArray(reply) && Number(reply[0]) === p.type) {
          if (Number(reply[1]) === 0) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_free_draw'; S.confirmed++; return; }
          T.blocked = { before: p.before, at: p.at }; T.pending = null; T.reason = 'server_rejected_no_retry'; return;
        }
        if (Date.now() - p.at > 25000) { T.blocked = { before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      // TWeX [type,0,false,false] is a pure native free draw: no UI, no scene
      // change, no currency/item spend. svipContext()'s common-scene and
      // !inFarRing() gates starved all 9 daily free turns while the actor farms
      // Thiên Quan or runs timed events. Keep owned / user-UI / popup / death /
      // scene-transition gates; the server ACK (xbRep / isFirst) decides the rest.
      const scene = W.KVPV?.core?.scene;
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true ||
          W._Ba?._rJ?._O$?.ins?.isDead === true || (scene?.statusLite?.() ?? scene?.status?.())?.owner) {
        T.reason = 'waiting_safe_context'; return;
      }
      const type = treasureTypes.get(Number(redId));
      if (type === undefined) { T.reason = 'unknown_treasure_type'; return; }
      const state = treasureState(type, redId);
      if (!state?.free) { T.reason = 'no_daily_free_turn'; return; }
      if (T.blocked) { if (T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { redId: Number(redId), type, before: state.signature, reply: m.xbRep, at: Date.now() };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      // Client bundle: c_sendXunBao(0,true,false,type,false) resolves to
      // runXunbao(type,0,false,false) -> _v.ins.send('TWeX',[type,0,false,false]).
      // Send the opcode directly (no client UI/effect path, no key/ingot spend);
      // 02-scene ARG_GUARDED_RPC still blocks TWeX with arg[1]>0 (10x/50x).
      try {
        if (typeof W._v?.ins?.send !== 'function') throw Error('missing_native_send');
        if (m) m.xbNum = 1;
        W._v.ins.send('TWeX', [type, 0, false, false]);
      } catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal116 = runTreasureFree;

    // Red dot only detects change; the opcode is authorized by model state
    // (isFirst + feature open), so a free draw still fires if the dot is off.
    function sweepTreasureFreeOpcode() {
      const T = S.treasureFree;
      if (T.pending || T.blocking || !S.enabled || !owned()) return;
      for (const [redId, type] of treasureTypes) {
        if (treasureState(type, redId)?.free) { runTreasureFree(redId); return; }
      }
    }

    function weekWelfareState() {
      const m = W._Ba?._MJ?._xJ?.ins, r = W._Ba?._MJ?._O0n?.ins, card = m?.getCardInfo?.();
      if (!Array.isArray(card) || typeof m?.hasWeekCard !== 'function' || typeof r?.GetWeekCardReward !== 'function') return { ready: false, reason: 'waiting_week_card_data' };
      const count = Number(card[4] || 0), active = m.hasWeekCard() === true;
      // Abigail 2026-12-25: this reward is still on the server, unclaimed
      // -- claiming it is receiving, not touching client stones. The
      // choose-stone popup it may open stays untouched (22-confirm skips
      // actual choice popups; bag guards block using the box). Do not
      // blanket-lock the claim by reward name.
      const rewardItemId = Number(W._ft?._gY?.ins?.getCfgById?.(234001)?.[2]?.[0]);
      const rewardName = rewardItemName(rewardItemId);
      return { ready: api.isActive(606) && active && count > 0,
        reason: !active ? 'week_card_inactive' : count > 0 ? 'ready' : 'no_accumulated_reward',
        active, count, rewardItemId: Number.isSafeInteger(rewardItemId) ? rewardItemId : null,
        rewardName: rewardName || null, excluded: false,
        signature: JSON.stringify(card) };
    }
    __esmLocal117 = weekWelfareState;

    function runWeekWelfare() {
      const T = S.weeklyWelfare, m = W._Ba?._MJ?._xJ?.ins, r = W._Ba?._MJ?._O0n?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending, after = weekWelfareState();
        if ((after.signature && after.signature !== p.before) || after.active === false || api.isActive(606) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_week_reward'; S.confirmed++; return; }
        if (!p.probedAt && Date.now() - p.at >= 1800) { p.probedAt = Date.now(); try { r?.GetWeekCardInfo?.(); T.reason = 'refreshing_week_card_state'; } catch (e) { T.reason = 'week_card_refresh_error'; S.lastError = String(e); } }
        if (Date.now() - p.at > 30000) { T.blocked = { before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_week_card_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = weekWelfareState(); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) { if (T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: state.signature, at: Date.now(), probedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_week_card_ack'; S.sent++;
      try { const result = r.GetWeekCardReward(); if (result === false) throw Error('native_week_card_reward_rpc_returned_false'); }
      catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal118 = runWeekWelfare;

    function jiuXiaoTaskState(redId) {
      const m = W._Ba?._Je?._bJ?.ins, rpc = W._Ba?._Je?._Qe?.ins, kind = Number(redId) === 371 ? 'stage' : 'season', list = kind === 'stage' ? m?.stageTaskList : m?.seasonTaskList;
      if (!Array.isArray(list) || typeof rpc?.[kind === 'stage' ? 'getStageTaskReward' : 'getSeasonTaskReward'] !== 'function') return { ready: false, reason: 'waiting_jiuxiao_task_data' };
      const row = list.find(__captureESMFunction((__esmLocal120 = (x => Number(x?._state) === 1 && Number.isSafeInteger(Number(x?._id)) && Number(x._id) > 0)), ""));
      if (!row) return { ready: false, reason: 'no_completed_task', kind };
      const active=api.isActive(redId);return { ready: active, reason: active ? 'ready' : 'red_dot_clear', kind, id: Number(row._id), signature: kind+'|'+Number(row._id)+'|'+Number(row._state)+'|'+Number(row._curprogress)+'|'+Number(row._curtimes) };
    }
    __esmLocal119 = jiuXiaoTaskState;

    function jiuXiaoFreeRewardState() {
      const m = W._Ba?._Je?._bJ?.ins, rpc = W._Ba?._Je?._Qe?.ins;
      if (!m || typeof m.getRewardList !== 'function' || typeof m.getCurLvRewardState2 !== 'function' || typeof rpc?.getJiuXiaoLingReward !== 'function') return { ready: false, reason: 'waiting_jiuxiao_reward_data' };
      const level = Number(m.jiuxiaolingMyLevel), claimed = Number(m.jiuxiaolingHaveRewardLV), golden = Number(m.goldenState), levels = m.getRewardList();
      if (!Number.isSafeInteger(level) || !Number.isSafeInteger(claimed) || !Number.isFinite(golden) || !Array.isArray(levels)) return { ready: false, reason: 'invalid_jiuxiao_reward_data' };
      const row = levels.find(__captureESMFunction((__esmLocal122 = (x => Number(x?.[0]) > claimed && Number(x?.[0]) <= level && Array.isArray(x?.[3]) && x[3].length > 0 && m.getCurLvRewardState2(Number(x[0])) === 1)), ""));
      const canClaim = api.isActive(370) && golden === 0 && !!row;
      return { ready: canClaim, reason: !api.isActive(370) ? 'red_dot_clear' : golden !== 0 ? 'skip_paid_reward_track' : row ? 'ready' : 'no_free_level_reward', kind: 'level', level, claimed, golden, signature: JSON.stringify([level, claimed, golden]), rewardLevel: Number(row?.[0] || 0) };
    }
    __esmLocal121 = jiuXiaoFreeRewardState;

    function jiuXiaoState(redId) { return Number(redId) === 370 ? jiuXiaoFreeRewardState() : jiuXiaoTaskState(redId); }
    __esmLocal123 = jiuXiaoState;

    function runJiuXiaoLing(redId) {
      const T = S.jiuXiaoLing, m = W._Ba?._Je?._bJ?.ins, rpc = W._Ba?._Je?._Qe?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending; let acknowledged = false;
        if (p.kind === 'level') { const current = Number(m?.jiuxiaolingHaveRewardLV); acknowledged = Number.isFinite(current) && current > p.claimed; }
        else { const list = p.kind === 'stage' ? m?.stageTaskList : m?.seasonTaskList, row = Array.isArray(list) ? list.find(__captureESMFunction((__esmLocal125 = (x => Number(x?._id) === p.id)), "")) : null; acknowledged = !row || Number(row._state) !== 1; }
        if (acknowledged || api.isActive(p.redId) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + p.kind; S.confirmed++; return; }
        if (!p.probedAt && Date.now() - p.at >= 1800) { p.probedAt = Date.now(); try { rpc?.getJiuXiaoLingInfo?.(); T.reason = 'refreshing_jiuxiao_state'; } catch (e) { T.reason = 'jiuxiao_refresh_error'; S.lastError = String(e); } }
        if (Date.now() - p.at > 30000) { T.blocked = { redId: p.redId, kind: p.kind, id: p.id, before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_jiuxiao_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = jiuXiaoState(redId); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) { if (T.blocked.redId === Number(redId) && T.blocked.kind === state.kind && T.blocked.id === state.id && T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { redId: Number(redId), kind: state.kind, id: state.id, claimed: state.claimed, before: state.signature, at: Date.now(), probedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_jiuxiao_ack'; S.sent++;
      try {
        const result = state.kind === 'stage' ? rpc.getStageTaskReward(state.id) : state.kind === 'season' ? rpc.getSeasonTaskReward(state.id) : rpc.getJiuXiaoLingReward();
        if (result === false) throw Error('native_jiuxiaoling_reward_returned_false');
      } catch (e) { T.blocked = { redId: Number(redId), kind: state.kind, id: state.id, before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal124 = runJiuXiaoLing;

    function weekendConsumeState() {
      const m = W._Ba?._dCi?._kCi?.instance, r = W._Ba?._dCi?._wCi?.instance, rows = m?.arr;
      if (!m || !Array.isArray(rows) || typeof r?.getAward !== 'function') return { ready: false, reason: 'waiting_weekend_consume_data' };
      const serverTime = Number(W._Sa?.svrTime), endTime = Number(m.time), active = !!m.state && Number.isFinite(serverTime) && Number.isFinite(endTime) && endTime >= serverTime;
      const data = rows.filter(__captureESMFunction((__esmLocal127 = (x => Array.isArray(x) && Number.isSafeInteger(Number(x[0])))), "")).map(__captureESMFunction((__esmLocal128 = (x => [Number(x[0]), Number(x[1]), Number(x[2])])), ""));
      const ready = data.find(__captureESMFunction((__esmLocal129 = (x => x[1] === 1)), ""));
      return { ready: api.isActive(321) && active && !!ready, reason: !api.isActive(321) ? 'red_dot_clear' : !active ? 'weekend_consume_inactive' : ready ? 'ready' : 'no_claimable_consume_reward', id: ready?.[0] ?? 0, signature: JSON.stringify(data), active, endTime };
    }
    __esmLocal126 = weekendConsumeState;

    function runWeekendConsume() {
      const T = S.weekendConsume, r = W._Ba?._dCi?._wCi?.instance; T.blocking = false;
      if (T.pending) {
        const p = T.pending, after = weekendConsumeState(), row = Array.isArray(W._Ba?._dCi?._kCi?.instance?.arr) ? W._Ba._dCi._kCi.instance.arr.find(__captureESMFunction((__esmLocal131 = (x => Number(x?.[0]) === p.id)), "")) : null;
        if (!row || Number(row[1]) !== 1 || api.isActive(321) === false || after.active === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_consume_reward'; S.confirmed++; return; }
        if (!p.probedAt && Date.now() - p.at >= 1800) { p.probedAt = Date.now(); try { r?.getInfo?.(); T.reason = 'refreshing_weekend_consume_state'; } catch (e) { T.reason = 'weekend_consume_refresh_error'; S.lastError = String(e); } }
        if (Date.now() - p.at > 30000) { refreshOnlineReward(true); T.blocked = { before: p.before, id: p.id, at: Date.now() }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_weekend_consume_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = weekendConsumeState(); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) { if (T.blocked.id === state.id) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { id: state.id, before: state.signature, at: Date.now(), probedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_weekend_consume_ack'; S.sent++;
      try { const result = r.getAward(state.id); if (result === false) throw Error('native_weekend_consume_reward_returned_false'); }
      catch (e) { T.blocked = { before: state.signature, id: state.id, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal130 = runWeekendConsume;

    function dailyCheckinState() {
      const m = W._Ba?._BI?._ugt?.ins, signState = Number(m?.signState), signNum = Number(m?.signNum), dayNum = Number(m?.dayNum);
      if (!m || !Number.isFinite(signState) || !Number.isFinite(signNum) || !Number.isFinite(dayNum)) return { ready: false, reason: 'waiting_checkin_data' };
      const canClaim = signState === 1 && signNum <= dayNum;
      return { ready: api.isActive(257) && canClaim, reason: !api.isActive(257) ? 'red_dot_clear' : canClaim ? 'ready' : 'no_daily_checkin', signState, signNum, dayNum, signature: JSON.stringify([signState, signNum, dayNum]) };
    }
    __esmLocal132 = dailyCheckinState;

    function runDailyCheckin() {
      const T = S.dailyCheckin; T.blocking = false;
      if (T.pending) {
        const p = T.pending, after = dailyCheckinState();
        if ((after.signature && after.signature !== p.before && after.signState !== 1) || api.isActive(257) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_checkin'; S.confirmed++; return; }
        if (Date.now() - p.at > 30000) { T.blocked = { before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_checkin_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = dailyCheckinState(); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) { if (T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: state.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_checkin_ack'; S.sent++;
      try { W._v.ins.send('TocT', null); } catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal133 = runDailyCheckin;

    function loginAwardRows(act) {
      const model = W._Ba?.__1?.sea_login_award?._m1?.instance;
      const rows = model?.getStateList?.(Number(act));
      return Array.isArray(rows)
        ? rows.filter(__captureESMFunction((__esmLocal135 = (row => Array.isArray(row) && Number.isSafeInteger(Number(row[0])) && Number(row[0]) > 0)), ""))
        : [];
    }
    __esmLocal134 = loginAwardRows;

    function loginAwardState(redId) {
      const id = Number(redId);
      const def = loginAwardDefs.get(id);
      const model = W._Ba?.__1?.sea_login_award?._m1?.instance;
      const rpc = W._Ba?._IY?._WRt?.ins;
      const activity = W._Ba?.__1?.sea_login_award;
      if (!def || !model || typeof model.getStateList !== 'function' || typeof rpc?.getFestivalLoginReward !== 'function') {
        return { ready: false, reason: 'waiting_login_award_model_or_rpc' };
      }

      const act = Number(def.act);
      const activeAct = Number(def.kind === 'hq' ? model._cts : model._fts);
      const table = def.kind === 'hq' ? activity?.FitActIdToDatasHQ : activity?.FitActIdToDatas;
      if (!table?.[act] || Number(table[act][1]?.[0]) !== id) {
        return { ready: false, reason: 'login_award_config_mismatch' };
      }
      if (activeAct !== act || W._Ba?._IY?._BY?.ins?.getActIsOpen?.(act) !== true) {
        return { ready: false, reason: 'login_award_activity_not_open', act, activeAct };
      }

      const rows = loginAwardRows(act);
      const claimable = rows
        .filter(__captureESMFunction((__esmLocal137 = (row => Number(row[1]) === 1)), ""))
        .map(__captureESMFunction((__esmLocal138 = (row => ({ id: Number(row[0]), state: Number(row[1]), row }))), ""));
      const active = api.isActive(id);
      return {
        ready: active && claimable.length > 0,
        reason: !active ? 'red_dot_clear' : claimable.length ? 'ready' : 'no_claimable_login_reward',
        redId: id,
        act,
        kind: def.kind,
        claimable,
        rows,
        signature: JSON.stringify(rows)
      };
    }
    __esmLocal136 = loginAwardState;

    function runLoginAwards(redId) {
      const task = S.loginAwards;
      const id = Number(redId);
      task.blocking = false;
      if (task.pending) {
        const pending = task.pending;
        const current = loginAwardRows(pending.act).find(__captureESMFunction((__esmLocal140 = (row => Number(row[0]) === pending.id)), ""));
        if (!current || Number(current[1]) !== 1 || api.isActive(pending.redId) === false) {
          task.pending = null;
          task.blocked = null;
          task.reason = 'server_acknowledged_login_reward';
          task.claimed++;
          S.confirmed++;
          return;
        }
        if (Date.now() - pending.at > 30000) {
          task.blocked = { act: pending.act, id: pending.id, before: pending.before, redId: pending.redId, at: pending.at };
          task.pending = null;
          task.reason = 'ack_timeout_no_retry';
          return;
        }
        task.blocking = true;
        task.reason = 'waiting_login_reward_ack';
        return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) ||
        __getKVPV2()?.beforeTask?.() === true || !svipContext()) {
        task.reason = 'waiting_safe_context';
        return;
      }

      const state = loginAwardState(id);
      if (!state.ready) {
        task.reason = state.reason;
        return;
      }
      const choice = state.claimable[0];
      const before = JSON.stringify(choice.row);
      if (task.blocked) {
        if (task.blocked.act === state.act && task.blocked.id === choice.id && task.blocked.before === before) {
          task.reason = 'ack_timeout_no_retry';
          return;
        }
        task.blocked = null;
      }
      if (Date.now() - task.lastSend < 800) {
        task.blocking = true;
        task.reason = 'request_cooldown';
        return;
      }

      task.pending = {
        redId: id,
        act: state.act,
        id: choice.id,
        before,
        signature: state.signature,
        at: Date.now()
      };
      task.lastSend = task.pending.at;
      task.blocking = true;
      task.reason = 'waiting_login_reward_ack';
      S.sent++;
      try {
        const result = W._Ba._IY._WRt.ins.getFestivalLoginReward(choice.id);
        if (result === false) throw Error('native_getFestivalLoginReward_returned_false');
      } catch (error) {
        task.blocked = { act: state.act, id: choice.id, before, redId: id, at: task.pending.at };
        task.pending = null;
        task.blocking = false;
        task.reason = 'send_error_no_retry';
        S.lastError = String(error);
      }
    }
    __esmLocal139 = runLoginAwards;

    /* ---- Cổ Bảo / Thiên Kiếp ---- */
    const coBaoModel = __captureESMFunction((__esmLocal141 = (() => W._Ba?._kAt?._LAt?.inst)), "coBaoModel");
    const coBaoConfig = __captureESMFunction((__esmLocal142 = (() => W._ft?._WNn?.ins)), "coBaoConfig");
    const coBaoRpc = __captureESMFunction((__esmLocal143 = (() => W._Ba?._kAt?._IMi?.inst)), "coBaoRpc");
    const thienKiepModel = __captureESMFunction((__esmLocal144 = (() => W._Ba?._Co?._Mo?.ins)), "thienKiepModel");
    const thienKiepRpc = __captureESMFunction((__esmLocal145 = (() => W._Ba?._sst?._Cht?.inst)), "thienKiepRpc");
    const coBaoWindowMgr = __captureESMFunction((__esmLocal146 = (() => (typeof _j !== 'undefined' && _j?.ins) || W.window_WinMgr || null)), "coBaoWindowMgr");
    function coBaoThienKiepPanel() {
      let cfg = null;
      try { cfg = W._Sa?.getWindowCfgByFcId?.(46); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      const id = Number(cfg?.[0]), mgr = coBaoWindowMgr();
      const open = Number.isSafeInteger(id) && id > 0 && mgr?.isOpened?.(id) === true;
      return {
        id: Number.isSafeInteger(id) && id > 0 ? id : 0, open,
        ui: open ? (mgr.getPanelById?.(id) || mgr.getDialogById?.(id) || null) : null
      };
    }
    __esmLocal147 = coBaoThienKiepPanel;

    function coBaoStageReward() {
      const stage = thienKiepModel(), levels = stage?.awardLvs;
      if (!Array.isArray(levels) || !levels.length) return null;
      const level = Number(levels[0]), current = Number(stage?.curLv);
      if (!Number.isSafeInteger(level) || level <= 0 || !Number.isSafeInteger(current) || current <= level) return null;
      const cfg = W._ft?._h$?.ins?.getCfgByLv?.(level);
      if (!Array.isArray(cfg) || !Number.isSafeInteger(Number(cfg[0])) || Number(cfg[0]) <= 0) return null;
      const list = W._ft?._h$?.ins?.award?.(cfg, level);
      return {
        level, mapId: Number(cfg[0]), list: Array.isArray(list) ? list : [],
        signature: JSON.stringify([current, levels])
      };
    }
    __esmLocal148 = coBaoStageReward;

    function coBaoFragments() {
      const model = coBaoModel(), config = coBaoConfig();
      const count = Array.isArray(model?.shenqi) ? model.shenqi.length : null;
      const cfg = count !== null ? config?.getCfgById?.(count) : null;
      if (!model || !Array.isArray(cfg?.[2])) return { ready: false, reason: 'waiting_cobao_fragment_config', count, rows: [] };
      const rows = cfg[2].map(__captureESMFunction((__esmLocal150 = ((rawId, index) => {
        const id = Number(rawId);
        return { id, index, owned: id > 0 && !!model.frgmtsDic?.get?.(id), placed: id > 0 && !!model.epFrgmtsDic?.get?.(id) };
      })), ""));
      const own = rows.find(__captureESMFunction((__esmLocal151 = (row => row.id > 0 && row.owned && !row.placed)), "")) || null;
      return {
        ready: model.__gn === true, reason: model.__gn === true ? 'ready' : 'waiting_cobao_server_info', count, rows, own,
        signature: JSON.stringify([count, rows.map(__captureESMFunction((__esmLocal152 = (row => [row.id, row.owned, row.placed])), ""))])
      };
    }
    __esmLocal149 = coBaoFragments;

    function coBaoSnapshot(action, detail = {}) {
      if (action === 'claimStage') {
        const stage = thienKiepModel();
        return JSON.stringify([Number(stage?.curLv), stage?.awardLvs]);
      }
      if (action === 'putFragment') return JSON.stringify(!!coBaoModel()?.epFrgmtsDic?.get?.(Number(detail.id)));
      if (action === 'syncInfo') return JSON.stringify([coBaoModel()?.__gn === true, coBaoFragments().signature]);
      return null;
    }
    __esmLocal153 = coBaoSnapshot;

    // Co Bảo / Thiên Kiếp stage rewards and owned-fragment placement.
    function runCoBao(redId) {
      const task = S.coBao, id = Number(redId), now = Date.now();
      task.blocking = false;
      if (task.pending) {
        const pending = task.pending, after = coBaoSnapshot(pending.action, pending.detail);
        const acknowledged = pending.action === 'claimStage' ? after !== pending.before
          : pending.action === 'putFragment' ? after === 'true'
            : pending.action === 'syncInfo' ? JSON.parse(after)?.[0] === true && after !== pending.before : false;
        if (acknowledged) {
          task.pending = null; task.blocked = null; task.reason = 'server_acknowledged_' + pending.action;
          if (pending.action === 'claimStage') { task.claimed++; task.chainPlacement = true; task.chainStarted = now; task.lastInfoRefresh = 0; }
          if (pending.action === 'putFragment') { task.placed++; task.chainPlacement = false; }
          S.confirmed++; return;
        }
        if (now - pending.at > 30000) {
          task.blocked = { ...pending }; task.pending = null; task.reason = 'ack_timeout_no_retry'; return;
        }
        task.blocking = true; task.reason = 'waiting_' + pending.action + '_ack'; return;
      }
      if (!S.enabled || !owned() || !svipContext() || now < Number(W.__KVPV_USER_UI_UNTIL || 0) ||
        __getKVPV2()?.beforeTask?.() === true) { task.reason = 'waiting_safe_context'; return; }
      if (String(__getKVPV16()?.task?.()?.id || '') === 'm1094') { task.reason = 'legacy_cobao_quest_owner'; return; }
      if (![46, 159].includes(id) || (!api.isActive(id) && !(id === 159 && task.chainPlacement))) { task.reason = 'red_dot_clear'; return; }

      let action = '', detail = {}, before = null, send = null;
      if (id === 46) {
        const reward = coBaoStageReward();
        if (!reward) { task.reason = 'no_claimable_thien_kiep_fragment_reward'; return; }
        const rpc = thienKiepRpc();
        if (typeof rpc?.getCpAward !== 'function') { task.reason = 'native_getCpAward_unavailable'; return; }
        action = 'claimStage'; detail = { mapId: reward.mapId, level: reward.level }; before = coBaoSnapshot(action, detail);
        send = __captureESMFunction((__esmLocal155 = (() => rpc.getCpAward(reward.mapId, reward.level))), "send");
      } else {
        const fragments = coBaoFragments(), rpc = coBaoRpc();
        if (!fragments.ready) {
          if (now - task.lastSend < 5000) { task.reason = 'waiting_cobao_info_refresh'; return; }
          if (typeof rpc?.getShQiInfo !== 'function') { task.reason = fragments.reason; return; }
          action = 'syncInfo'; detail = {}; before = coBaoSnapshot(action, detail); send = __captureESMFunction((__esmLocal156 = (() => rpc.getShQiInfo())), "send");
        } else if (!fragments.own) {
          if (task.chainPlacement && now - task.chainStarted < 30000 && now - task.lastInfoRefresh >= 5000 && typeof rpc?.getShQiInfo === 'function') {
            task.lastInfoRefresh = now; task.lastSend = now; task.reason = 'refreshing_cobao_fragments_after_claim'; S.sent++;
            try { rpc.getShQiInfo(); } catch (error) { task.reason = 'cobao_info_refresh_error'; S.lastError = String(error); }
            return;
          }
          if (task.chainPlacement && now - task.chainStarted >= 30000) task.chainPlacement = false;
          task.reason = task.chainPlacement ? 'waiting_claimed_fragment_sync' : 'no_owned_unplaced_cobao_fragment'; return;
        }
        else if (typeof coBaoWindowMgr()?.openByActionId === 'function' &&
          coBaoWindowMgr()?.isOpened?.(Number(W._Sa?.getWindowCfgByFcId?.(189)?.[0])) !== true) {
          coBaoWindowMgr().openByActionId(189); task.reason = 'opening_cobao_tab'; return;
        } else if (typeof rpc?.epFragment !== 'function') { task.reason = 'native_epFragment_unavailable'; return; }
        else {
          action = 'putFragment'; detail = { id: fragments.own.id, index: fragments.own.index };
          before = coBaoSnapshot(action, detail); send = __captureESMFunction((__esmLocal157 = (() => rpc.epFragment([fragments.own.id]))), "send");
        }
      }
      if (now - task.lastSend < 900) { task.reason = 'request_cooldown'; return; }
      if (task.blocked?.action === action && task.blocked.before === before) { task.reason = 'ack_timeout_no_retry'; return; }
      task.blocked = null; task.pending = { redId: id, action, detail, before, at: now };
      task.lastSend = now; task.blocking = true; task.reason = 'waiting_' + action + '_ack'; S.sent++;
      try {
        const result = send();
        if (result === false) throw Error('native_cobao_action_returned_false');
      } catch (error) {
        task.blocked = { ...task.pending }; task.pending = null; task.blocking = false;
        task.reason = 'send_error_no_retry'; S.lastError = String(error);
      }
    }
    __esmLocal154 = runCoBao;

    // Marriage and Phúc Oa direct-action handlers.
    /* ---- Hôn nhân / con cái ---- */
    const marryRelation = __captureESMFunction((__esmLocal158 = (() => W._Ba?._Yo?._tdt?.instance)), "marryRelation");
    const marryRelationRpc = __captureESMFunction((__esmLocal159 = (() => W._Ba?._Yo?.__Gt?.ins)), "marryRelationRpc");
    const marryTaskModel = __captureESMFunction((__esmLocal160 = (() => W._Ba?._Yo?.marryTask?._eOt?.ins)), "marryTaskModel");
    const marryTaskRpc = __captureESMFunction((__esmLocal161 = (() => W._Ba?._Yo?.marryTask?._fOt?.ins)), "marryTaskRpc");
    const marryRingModel = __captureESMFunction((__esmLocal162 = (() => W._Ba?._Yo?.marryRing?._Wo?.ins)), "marryRingModel");
    const marryRingRpc = __captureESMFunction((__esmLocal163 = (() => W._Ba?._Yo?.marryRing?._gGt?.ins)), "marryRingRpc");
    const marryTokenModel = __captureESMFunction((__esmLocal164 = (() => W._Ba?._Yo?.marryToken?._nKs?.ins)), "marryTokenModel");
    const marryTokenRpc = __captureESMFunction((__esmLocal165 = (() => W._Ba?._Yo?.marryToken?._Oqs?.ins)), "marryTokenRpc");
    const marryTokenConfig = __captureESMFunction((__esmLocal166 = (() => W._ft?._Qqs?.ins)), "marryTokenConfig");
    const marryCardModel = __captureESMFunction((__esmLocal167 = (() => W._Ba?._Yo?.marryCard?._YGt?.ins)), "marryCardModel");
    const marryCardRpc = __captureESMFunction((__esmLocal168 = (() => W._Ba?._Yo?.marryCard?._QGt?.ins)), "marryCardRpc");
    const childModel = __captureESMFunction((__esmLocal169 = (() => W._Ba?._Yo?.marryChild?._nZ?.ins)), "childModel");
    const childRpc = __captureESMFunction((__esmLocal170 = (() => W._Ba?._Yo?.marryChild?._uf?.ins)), "childRpc");
    const marrySafe = __captureESMFunction((__esmLocal171 = (() => S.enabled && owned() && svipContext() &&
      Date.now() >= Number(W.__KVPV_USER_UI_UNTIL || 0) &&
      __getKVPV2()?.beforeTask?.() !== true)), "marrySafe");
    function marryTaskRows(type) {
      const rows = marryTaskModel()?.getTask?.(Number(type));
      return Array.isArray(rows) ? rows.filter(__captureESMFunction((__esmLocal173 = (row => Array.isArray(row) && Number.isSafeInteger(Number(row[0])))), "")) : [];
    }
    __esmLocal172 = marryTaskRows;

    function marrySnapshot(action, detail = {}) {
      const relation = marryRelation();
      const ring = marryRingModel();
      const bag = W._Ba?._Ic?._aQ?.ins;
      if (action === 'task') {
        const row = marryTaskRows(detail.type).find(__captureESMFunction((__esmLocal175 = (item => Number(item[0]) === detail.id)), ""));
        return row ? JSON.stringify(row) : null;
      }
      if (action === 'intimacy' || action === 'intimacyReward') {
        return JSON.stringify([relation?.getIntimateLevel?.(), relation?.getIntimateExp?.(),
        relation?.getIntimacyRewardLevel?.(), bag?.getItemCountById?.(detail.itemId)]);
      }
      if (action === 'ring') {
        return JSON.stringify([ring?._level, ring?._exp, bag?.getItemCountById?.(detail.itemId)]);
      }
      if (action === 'ringSkill') {
        const row = (detail.kind === 'special' ? ring?.specialSkillList : ring?.skillList)?.get?.(detail.id);
        return row ? JSON.stringify(row) : null;
      }
      if (action === 'tokenRank') {
        const level = Number(marryTokenModel()?.getLvByItemId?.(detail.itemId) || 0);
        const counts = (detail.costs || []).map(__captureESMFunction((__esmLocal176 = (([itemId]) => Number(bag?.getItemCountById?.(itemId) || 0))), ""));
        return JSON.stringify([level, counts]);
      }
      if (action === 'card') {
        const card = marryCardModel();
        return JSON.stringify([card?.marryRewardItemState, card?.marryRewardState]);
      }
      if (action === 'childLevel') return JSON.stringify(childModel()?.getOneChildLV?.(detail.id));
      if (action === 'childFeed') return JSON.stringify(childModel()?.getOneFeedCurInfo?.(detail.id));
      if (action === 'childSkill') {
        const skills = childModel()?.getInmortalSkillInfo?.();
        const row = Array.isArray(skills) ? skills.find(__captureESMFunction((__esmLocal177 = (item => Math.floor(Number(item?.[1]) / 10000) === detail.id)), "")) : null;
        return row ? JSON.stringify(row) : null;
      }
      return null;
    }
    __esmLocal174 = marrySnapshot;

    function ringMaterial() {
      const itemId = Number(W._ft?._gY?.ins?.getCfgById?.(81016)?.[2]?.[0]);
      const count = Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(itemId) || 0);
      return { itemId, count };
    }
    __esmLocal178 = ringMaterial;

    function ringSkillChoice() {
      const ring = marryRingModel();
      const repository = W._ft?._NWi?.ins || W._AWi?.ins;
      const actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level || 0);
      if (!ring || !repository || typeof repository.getactiveSpecialNeedLV !== 'function' ||
        ring.checkRingSkillRP?.() !== true) return null;
      for (const [kind, list] of [['base', ring.skillList], ['special', ring.specialSkillList]]) {
        const keys = Array.isArray(list?.keys) ? list.keys : [];
        for (const key of keys) {
          const row = list.get?.(key);
          if (!Array.isArray(row)) continue;
          const level = Number(row[1] || 0);
          const config = repository.getactiveSpecialNeedLV(Number(key), level);
          if (!Array.isArray(config)) continue;
          if (Number(row[2]) !== 0) {
            const need = config[3]?.[0];
            const item = Number(need?.[0]), count = Number(need?.[1]);
            if (item > 0 && count > 0 && Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(item) || 0) >= count) {
              return { kind, id: Number(key), row: [...row], itemId: item, action: 'level' };
            }
          } else if (kind === 'special') {
            const need = config[4];
            if (!Array.isArray(need)) continue;
            const needType = Number(need[0]), value = Number(need[1]);
            const available = needType === 1
              ? actorLevel >= value
              : value > 0 && Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(value) || 0) > 0;
            if (available) return { kind, id: Number(key), row: [...row], itemId: needType === 1 ? 0 : value, action: 'open' };
          }
        }
      }
      return null;
    }
    __esmLocal179 = ringSkillChoice;

    function marryTokenRankChoice() {
      const model = marryTokenModel(), config = marryTokenConfig(), bag = W._Ba?._Ic?._aQ?.ins;
      if (!model || !config || typeof config.getAllItemId !== 'function' || typeof config.getCostListByIdAndLv !== 'function') return null;
      for (const rawId of config.getAllItemId() || []) {
        const itemId = Number(rawId), level = Number(model.getLvByItemId?.(itemId) || 0);
        const maxLevel = Number(config.getMaxLvById?.(itemId) || 0);
        if (itemId <= 0 || level <= 0 || maxLevel <= level) continue;
        const costs = config.getCostListByIdAndLv(itemId, level);
        if (!Array.isArray(costs) || !costs.length) continue;
        const ownedCosts = costs.map(__captureESMFunction((__esmLocal181 = (row => [Number(row?.[0]), Number(row?.[1])])), ""));
        if (ownedCosts.some(__captureESMFunction((__esmLocal182 = (([costId, need]) => !Number.isSafeInteger(costId) || costId <= 0 ||
          costId === 90140001 || !Number.isSafeInteger(need) || need <= 0 ||
          Number(bag?.getItemCountById?.(costId) || 0) < need)), ""))) continue;
        return { itemId, level, costs: ownedCosts };
      }
      return null;
    }
    __esmLocal180 = marryTokenRankChoice;

    function runMarriage(redId) {
      const task = S.marriage;
      const id = Number(redId);
      const now = Date.now();
      task.blocking = false;
      if (task.pending) {
        const pending = task.pending;
        const after = marrySnapshot(pending.action, pending.detail);
        const confirmed = pending.action === 'task'
          ? !after || JSON.parse(after)?.[3] !== 1
          : pending.action === 'intimacy'
            ? after !== pending.before
            : pending.action === 'intimacyReward'
              ? Number(marryRelation()?.getIntimacyRewardLevel?.() || 0) > pending.rewardBefore
              : pending.action === 'ring'
                ? after !== pending.before
                : pending.action === 'ringSkill'
                  ? after !== pending.before
                  : pending.action === 'tokenRank'
                    ? Number(marryTokenModel()?.getLvByItemId?.(pending.detail.itemId) || 0) > pending.detail.level
                    : pending.action === 'card'
                      ? Number(marryCardModel()?.marryRewardItemState) === 2 || after !== pending.before
                      : false;
        if (confirmed) {
          task.pending = null;
          task.blocked = null;
          task.reason = 'server_acknowledged_' + pending.action;
          task.claimed += pending.action === 'task' || pending.action === 'intimacyReward' || pending.action === 'card' ? 1 : 0;
          task.upgraded += pending.action === 'intimacy' || pending.action === 'ring' || pending.action === 'ringSkill' || pending.action === 'tokenRank' ? 1 : 0;
          S.confirmed++;
          return;
        }
        if (now - pending.at > 30000) {
          task.blocked = { ...pending };
          task.pending = null;
          task.reason = 'ack_timeout_no_retry';
          return;
        }
        task.blocking = true;
        task.reason = 'waiting_' + pending.action + '_ack';
        return;
      }
      if (!marrySafe()) { task.reason = 'waiting_safe_context'; return; }
      if (!(id>=375&&id<=385&&id!==377&&id!==381) || !api.isActive(id)) {
        task.reason = 'red_dot_clear';
        return;
      }

      let action = '', detail = {}, send = null, before = null;
      if (id === 375 || id === 376) {
        const type = id === 376 ? 1 : 2;
        const rows = marryTaskRows(type);
        const row = rows.find(__captureESMFunction((__esmLocal184 = (item => Number(item[3]) === 1)), ""));
        const rpc = marryTaskRpc();
        if (!row || typeof rpc?.GetMarryTaskReward !== 'function') { task.reason = 'no_completed_marriage_task'; return; }
        action = 'task'; detail = { type, id: Number(row[0]) }; before = JSON.stringify(row);
        send = __captureESMFunction((__esmLocal185 = (() => rpc.GetMarryTaskReward(detail.id))), "send");
      } else if (id === 379) {
        const relation = marryRelation(), rpc = marryRelationRpc();
        const itemId = Number(W._ft?._gY?.ins?.getCfgById?.(81015)?.[2]?.[0]);
        const count = Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(itemId) || 0);
        const fate = W._Ba?._Yo?.marryFate?._jUt?.ins;
        if (!relation?.isMarry?.() || fate?.checkLVUPRP?.() !== true || itemId <= 0 || count <= 0 || typeof rpc?.AddMarryIntimacyExp !== 'function') {
          task.reason = count <= 0 ? 'no_owned_intimacy_material' : 'no_intimacy_upgrade_ready'; return;
        }
        action = 'intimacy'; detail = { itemId }; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal186 = (() => rpc.AddMarryIntimacyExp())), "send");
      } else if (id === 380) {
        const relation = marryRelation(), rpc = marryRelationRpc();
        const level = Number(relation?.getIntimateLevel?.() || 0);
        const rewardLevel = Number(relation?.getIntimacyRewardLevel?.() || 0);
        if (!relation?.isMarry?.() || rewardLevel >= level || level <= 0 || typeof rpc?.GetMarryIntimacyLevelReward !== 'function') {
          task.reason = 'no_intimacy_reward_ready'; return;
        }
        action = 'intimacyReward'; detail = { itemId: 0 }; before = marrySnapshot(action, detail); task.pending = null;
        task.rewardBefore = rewardLevel;
        send = __captureESMFunction((__esmLocal187 = (() => rpc.GetMarryIntimacyLevelReward())), "send");
      } else if (id === 378) {
        const ring = marryRingModel(), rpc = marryRingRpc(), material = ringMaterial();
        if (!ring?.checkRingUPRP?.() || material.itemId <= 0 || material.count <= 0 || typeof rpc?.AddMarryRingExp !== 'function') {
          task.reason = 'no_owned_ring_material_or_upgrade'; return;
        }
        action = 'ring'; detail = material; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal188 = (() => rpc.AddMarryRingExp())), "send");
      } else if (id === 382) {
        const choice = ringSkillChoice(), rpc = marryRingRpc();
        if (!choice || typeof rpc?.LevelUpMarryRingSkill !== 'function' ||
          choice.action === 'open' && typeof rpc?.OpenMarryRingSpecialSkill !== 'function') {
          task.reason = 'no_ring_skill_upgrade_with_owned_material'; return;
        }
        action = 'ringSkill'; detail = choice; before = JSON.stringify(choice.row);
        send = __captureESMFunction((__esmLocal189 = (() => choice.action === 'open'
          ? rpc.OpenMarryRingSpecialSkill(choice.id)
          : rpc.LevelUpMarryRingSkill(choice.id))), "send");
      } else if (id === 384 || id === 385) {
        const choice = marryTokenRankChoice(), rpc = marryTokenRpc();
        if (!choice || typeof rpc?.promoteKeepsakeRank !== 'function') { task.reason = 'no_gift_rank_upgrade_with_owned_nonpremium_material'; return; }
        action = 'tokenRank'; detail = choice; before = marrySnapshot(action, detail);
        task.levelBefore = choice.level;
        send = __captureESMFunction((__esmLocal190 = (() => rpc.promoteKeepsakeRank([choice.itemId]))), "send");
      } else if (id === 383) {
        const card = marryCardModel(), rpc = marryCardRpc();
        if (Number(card?.marryRewardItemState) !== 1 || Number(card?.marryRewardState) !== 1 ||
          typeof rpc?.GetMarryRewardCardReward !== 'function') { task.reason = 'no_active_claimable_gift_card'; return; }
        action = 'card'; detail = {}; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal191 = (() => rpc.GetMarryRewardCardReward())), "send");
      }
      if (!action || now - task.lastSend < 800) { task.reason = 'request_cooldown'; return; }
      if (task.blocked && task.blocked.action === action && task.blocked.before === before) {
        task.reason = 'ack_timeout_no_retry'; return;
      }
      task.blocked = null;
      task.pending = { redId: id, action, detail, before, rewardBefore: task.rewardBefore, levelBefore: detail.level, at: now };
      task.lastSend = now;
      task.blocking = true;
      task.reason = 'waiting_' + action + '_ack';
      S.sent++;
      try {
        const result = send();
        if (result === false) throw Error('native_marriage_action_returned_false');
      } catch (error) {
        task.blocked = { ...task.pending };
        task.pending = null;
        task.blocking = false;
        task.reason = 'send_error_no_retry';
        S.lastError = String(error);
      }
    }
    __esmLocal183 = runMarriage;

    /* ---- Phúc Oa ---- */
    function phucOaLevelChoice() {
      const model = childModel(), config = W._ft?._MOi?.ins;
      if (!model || !config || typeof model.checkOneChildXNUpRP !== 'function') return null;
      for (const rawId of config.getIds?.() || []) {
        const id = Number(rawId), level = Number(model.getOneChildLV?.(id) || 0);
        if (id > 0 && level > 0 && model.checkOneChildXNUpRP(id) === true) return { id, level };
      }
      return null;
    }
    __esmLocal192 = phucOaLevelChoice;

    function phucOaFeedChoice() {
      const model = childModel(), config = W._ft?._OOi?.ins;
      if (!model || !config || typeof model.checkOneFeedRP !== 'function') return null;
      for (const rawId of config.getAllIds?.() || []) {
        const id = Number(rawId), count = Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(id) || 0);
        if (id > 0 && count > 0 && model.checkOneFeedRP(id) === true) {
          return { id, count: count, feedTimes: Number(model.getOneFeedCurInfo?.(id) || 0) };
        }
      }
      return null;
    }
    __esmLocal193 = phucOaFeedChoice;

    function phucOaSkillChoice() {
      const model = childModel();
      if (!model || typeof model.getCurSkillInfo !== 'function' || typeof model.checkOneInmortalSkillRP !== 'function') return null;
      for (const row of model.getCurSkillInfo() || []) {
        const id = Number(row?.[0]), level = Number(row?.[1]);
        if (id > 0 && model.checkOneInmortalSkillRP(id, level) === true) return { id, level };
      }
      return null;
    }
    __esmLocal194 = phucOaSkillChoice;

    function runPhucOa(redId) {
      const task = S.phucOa, id = Number(redId), now = Date.now();
      task.blocking = false;
      if (task.pending) {
        const pending = task.pending, after = marrySnapshot(pending.action, pending.detail);
        if (after !== pending.before) {
          task.pending = null; task.blocked = null; task.reason = 'server_acknowledged_' + pending.action;
          task.upgraded++; S.confirmed++; return;
        }
        if (now - pending.at > 30000) {
          task.blocked = { ...pending }; task.pending = null; task.reason = 'ack_timeout_no_retry'; return;
        }
        task.blocking = true; task.reason = 'waiting_' + pending.action + '_ack'; return;
      }
      if (!marrySafe()) { task.reason = 'waiting_safe_context'; return; }
      if ((id !== 387 && id !== 388 && id !== 389) || !api.isActive(id)) { task.reason = 'red_dot_clear'; return; }
      const rpc = childRpc();
      let action, detail, send, before;
      if (id === 387) {
        const choice = phucOaLevelChoice();
        if (!choice || typeof rpc?.onFuwaBaseInfoUpReq !== 'function') { task.reason = 'no_owned_phuc_oa_nurture_material'; return; }
        action = 'childLevel'; detail = choice; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal196 = (() => rpc.onFuwaBaseInfoUpReq(choice.id))), "send");
      } else if (id === 388) {
        const choice = phucOaFeedChoice();
        if (!choice || typeof rpc?.onFuwaFeedReq !== 'function') { task.reason = 'no_owned_phuc_oa_feed_material'; return; }
        action = 'childFeed'; detail = choice; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal197 = (() => rpc.onFuwaFeedReq(choice.id))), "send");
      } else {
        const choice = phucOaSkillChoice();
        if (!choice || typeof rpc?.onFuwaInmortalSkillUpReq !== 'function') { task.reason = 'no_owned_phuc_oa_immortal_skill_material'; return; }
        action = 'childSkill'; detail = choice; before = marrySnapshot(action, detail);
        send = __captureESMFunction((__esmLocal198 = (() => rpc.onFuwaInmortalSkillUpReq(choice.id))), "send");
      }
      if (now - task.lastSend < 800) { task.reason = 'request_cooldown'; return; }
      if (task.blocked && task.blocked.action === action && task.blocked.before === before) { task.reason = 'ack_timeout_no_retry'; return; }
      task.blocked = null; task.pending = { redId: id, action, detail, before, at: now };
      task.lastSend = now; task.blocking = true; task.reason = 'waiting_' + action + '_ack'; S.sent++;
      try {
        const result = send();
        if (result === false) throw Error('native_phuc_oa_action_returned_false');
      } catch (error) {
        task.blocked = { ...task.pending }; task.pending = null; task.blocking = false;
        task.reason = 'send_error_no_retry'; S.lastError = String(error);
      }
    }
    __esmLocal195 = runPhucOa;

    function runRed389() {
      // 389 is Phúc Oa Tiên Kỹ; the login-event dot is rpId 418 (fcId 389
      // was the namespace mix-up that left Phúc Lợi lit).
      return runPhucOa(389);
    }
    __esmLocal199 = runRed389;

    function onlineRewardState() {
      const m = W._Ba?._s6t?._e6t?.ins, rows = m?.updateRewardReply;
      if (!Array.isArray(rows) || typeof W._v?.ins?.send !== 'function') return { ready: false, reason: 'waiting_online_reward_data' };
      const data = rows.filter(__captureESMFunction((__esmLocal201 = (x => Array.isArray(x) && Number.isSafeInteger(Number(x[0])) && Number(x[0]) > 0)), "")).map(__captureESMFunction((__esmLocal202 = (x => [Number(x[0]), Number(x[1])])), ""));
      const ready = data.find(__captureESMFunction((__esmLocal203 = (x => x[1] === 1)), ""));
      return { ready: api.isActive(259) && !!ready, reason: ready && !api.isActive(259) ? 'online_reward_row_ready_rp259_off' : !api.isActive(259) ? 'red_dot_clear' : ready ? 'ready' : 'no_claimable_online_reward', id: ready?.[0] ?? 0, signature: JSON.stringify(data) };
    }
    __esmLocal200 = onlineRewardState;

    // Free claim-only systems. One pending per handler, narrow snapshot ACK, and no
    // purchase, ad, or instant-complete RPC is ever registered here.
    let weekdayFmt = null;
    /* ---- Free claim + lễ hội + quà online ---- */
    const freeClaimSpecs = new Map();
    function freeClaimSend(rpc, method, args, opcode) {
      if (typeof rpc?.[method] === 'function') return rpc[method](...args);
      if (typeof W._v?.ins?.send === 'function') return W._v.ins.send(opcode, args.length ? args : null);
      return false;
    }
    function runFreeClaim(name) {
      const T = S[name], spec = freeClaimSpecs.get(name);
      if (!T || !spec) { S.reason = 'free_claim_spec_missing'; return; }
      T.blocking = false;
      if (T.pending) {
        const after = spec.snapshot();
        if (after && after !== T.pending.before) {
          T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + name;
          T.claimed++; S.confirmed++; return;
        }
        if (Date.now() - Number(T.pending.at) > 30000) {
          T.blocked = { before: T.pending.before, key: T.pending.key, at: T.pending.at }; T.pending = null;
          T.reason = 'ack_timeout_no_retry'; return;
        }
        T.blocking = true; T.reason = 'waiting_' + name + '_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) ||
        __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      if (!spec.reds.some(__captureESMFunction((__esmLocal516 = (id => api.isActive(id))), ""))) { T.reason = 'red_dot_clear'; return; }
      const state = spec.state();
      if (!state?.ready) { T.reason = state?.reason || 'no_claimable_' + name; return; }
      if (T.blocked) {
        if (T.blocked.key === state.key && T.blocked.before === state.snapshot) { T.reason = 'ack_timeout_no_retry'; return; }
        T.blocked = null;
      }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { redId: state.redId || spec.reds[0], key: state.key, before: state.snapshot, at: Date.now() };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_' + name + '_ack'; S.sent++;
      try {
        const result = state.send();
        if (result === false) throw Error('native_free_claim_returned_false');
      } catch (error) {
        T.blocked = { ...T.pending }; T.pending = null; T.blocking = false;
        T.reason = 'send_error_no_retry'; S.lastError = String(error);
      }
    }

    freeClaimSpecs.set('demonTower', {
      reds: [1052],
      snapshot() {
        const m = W._Ba?._cm?._u3n?.ins;
        return m ? JSON.stringify([m.canReceiveRwd, Number(m.level), m._h_0]) : '';
      },
      state() {
        const m = W._Ba?._cm?._u3n?.ins, rpc = W._Ba?._cm?._Y2n?.ins;
        if (!m || typeof rpc?.reqGetDemonTowerLevelReward !== 'function')
          return { ready: false, reason: 'waiting_demon_tower_data' };
        if (m.canReceiveRwd !== true) return { ready: false, reason: 'no_demon_tower_level_reward' };
        return { ready: true, key: 'level', snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal517 = (() => rpc.reqGetDemonTowerLevelReward(1))), "send") };
      }
    });

    freeClaimSpecs.set('login7Day', {
      reds: [256],
      snapshot() {
        const rows = W._Ba?._sj?._cFt?.instance?.seveDayInfo?.[1];
        return Array.isArray(rows) ? JSON.stringify(rows) : '';
      },
      state() {
        const m = W._Ba?._sj?._cFt?.instance, rpc = W._Ba?._sj?._vFt?.ins;
        const info = m?.seveDayInfo, rows = Array.isArray(info?.[1]) ? info[1] : [];
        const day = Number(info?.[0] ?? m?.curDay);
        if (!m || !Number.isFinite(day) || typeof rpc?.getSeveDayAward !== 'function')
          return { ready: false, reason: 'waiting_login_7_day_data' };
        const row = rows.filter(x => Number(x?.[0]) <= day && Number(x?.[1]) === 0).sort((a, b) => Number(a[0]) - Number(b[0]))[0];
        if (!row) return { ready: false, reason: 'no_claimable_login_7_day_reward' };
        return { ready: true, key: 'day:' + Number(row[0]), snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal519 = (() => rpc.getSeveDayAward(Number(row[0])))), "send") };
      }
    });

    freeClaimSpecs.set('moneyTree', {
      reds: [875, 908],
      snapshot() {
        const m = W._Ba?.__1?.tree_coin?._re?.instance;
        if (!m) return '';
        return JSON.stringify([m.getLevelReward?.(143), m.getTaskListByActid?.(143)]);
      },
      state() {
        const m = W._Ba?.__1?.tree_coin?._re?.instance, rpc = W._Ba?.__1?.tree_coin?._bin?.ins;
        if (!m || typeof rpc?.GetTreeCoinLevelReward !== 'function' || typeof rpc?.FinishTreeCoinTask !== 'function')
          return { ready: false, reason: 'waiting_money_tree_data' };
        if (m.getStateByActId?.(143) !== true) return { ready: false, reason: 'money_tree_not_active' };
        const level = Number(m.getlevel?.(143)), claimed = m.getLevelReward?.(143) || [];
        if (Number.isFinite(level)) {
          for (let i = 1; i <= Math.min(5, level); i++) if (!claimed.includes(i)) {
            return { ready: true, redId: 875, key: 'level:' + i, snapshot: this.snapshot(),
              send: __captureESMFunction((__esmLocal520 = (() => freeClaimSend(rpc, 'GetTreeCoinLevelReward', [143, i], 'Trwf'))), "send") };
          }
        }
        const task = (m.getTaskListByActid?.(143) || []).find(__captureESMFunction((__esmLocal521 = (x => Number(x?.[1]) === 1)), ""));
        if (!task) return { ready: false, reason: 'no_claimable_money_tree_reward' };
        const id = Number(task[0]);
        return { ready: true, redId: 875, key: 'task:' + id, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal522 = (() => freeClaimSend(rpc, 'FinishTreeCoinTask', [143, id], 'TmGG'))), "send") };
      }
    });

    freeClaimSpecs.set('weeklyActivity', {
      reds: [956, 957, 958],
      snapshot() {
        const m = W._Ba?._Be?._Pe?.ins;
        return m ? JSON.stringify([m.weekAwdState, m.rewardList, m.bigRewardList]) : '';
      },
      state() {
        const m = W._Ba?._Be?._Pe?.ins, rpc = W._Ba?._Be?._Sln?.ins ?? W._Ba?._Be?._Sln; // weekly controller (client), not expedition _n1
        if (!m || !rpc) return { ready: false, reason: 'waiting_weekly_activity_data' };
        if (api.isActive(958) && Number(m.weekAwdState) === 1) {
          return { ready: true, redId: 958, key: 'weekAward', snapshot: this.snapshot(),
            send: __captureESMFunction((__esmLocal523 = (() => freeClaimSend(rpc, 'getWeekActiveReward', [], 'TafP'))), "send") };
        }
        if (api.isActive(957)) {
          const big = (Array.isArray(m.bigRewardList) ? m.bigRewardList : []).find(__captureESMFunction((__esmLocal524 = (x => Number(x?.[1]) === 1)), ""));
          if (big) {
            const id = Number(big[0]);
            return { ready: true, redId: 957, key: 'big:' + id, snapshot: this.snapshot(),
              send: __captureESMFunction((__esmLocal525 = (() => freeClaimSend(rpc, 'getWeekActiveBigReward', [id], 'TuNU'))), "send") };
          }
        }
        if (api.isActive(956)) {
          // `_Sa.svrTime` is epoch milliseconds, but a 0/bogus value would make
          // new Date(0) a Thursday and claim the wrong weekday row. Same sanity
          // window as serverMs() in 03-daily-core: >1e12 and within 12h of local.
          const sv = Number(W._Sa?.svrTime);
          const svMs = Number.isFinite(sv) && sv > 1e12 && Math.abs(sv - Date.now()) <= 12 * 3600000 ? sv : Date.now();
          // Weekday in Asia/Saigon, not PC timezone.
          weekdayFmt = weekdayFmt || new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short' });
          const wdName = weekdayFmt.format(new Date(svMs));
          const weekday = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[wdName] || 7;
          const weekCard = W._Ba?._MJ?._xJ?.ins?.hasWeekCard?.() === true;
          const row = (Array.isArray(m.rewardList) ? m.rewardList : []).find(__captureESMFunction((__esmLocal526 = (x => {
            const state = Number(x?.[1]);
            if (state === 2) return weekCard;
            if (state !== 0) return false;
            const cfg = W._ft?._cki?.ins?.getCfgById?.(Number(x?.[0]));
            return Number(cfg?.[1]) === weekday;
          })), ""));
          if (row) {
            const id = Number(row[0]);
            return { ready: true, redId: 956, key: 'daily:' + id, snapshot: this.snapshot(),
              send: __captureESMFunction((__esmLocal527 = (() => freeClaimSend(rpc, 'signWeekActive', [id], 'TMUT'))), "send") };
          }
        }
        return { ready: false, reason: 'no_claimable_weekly_activity_reward' };
      }
    });

    freeClaimSpecs.set('skyTower', {
      reds: [899],
      snapshot() {
        const m = W._Ba?.__1?.tower_sky?._ve?.ins;
        if (!m) return '';
        return JSON.stringify((m.taskIds?.(147) || []).map(__captureESMFunction((__esmLocal528 = (id => [id, m.taskInfo?.(147, id)?.[1]])), "")));
      },
      state() {
        const m = W._Ba?.__1?.tower_sky?._ve?.ins, rpc = W._Ba?.__1?.tower_sky?._Cin?.ins;
        if (!m || typeof rpc?.c2sGetPoint !== 'function')
          return { ready: false, reason: 'waiting_sky_tower_data' };
        if (Number(m.state?.(147)) !== 1) return { ready: false, reason: 'sky_tower_not_active' };
        const id = (m.taskIds?.(147) || []).find(__captureESMFunction((__esmLocal529 = (taskId => Number(m.taskInfo?.(147, taskId)?.[1]) === 1)), ""));
        if (!Number.isFinite(Number(id))) return { ready: false, reason: 'no_claimable_sky_tower_point' };
        return { ready: true, key: 'point:' + id, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal530 = (() => freeClaimSend(rpc, 'c2sGetPoint', [147, Number(id)], 'TuNm'))), "send") };
      }
    });

    // Thẻ tháng: client lights 258 when monCardInfo[3] has a state-1 row;
    // claim getMonCardAward(rowId) (TzzF), never buy/renew.
    freeClaimSpecs.set('monthCard', {
      reds: [258],
      snapshot() { const m = W._Ba?._dJ?._pJ?.instance; return JSON.stringify(m?.monCardInfo?.[3] || []); },
      state() {
        const m = W._Ba?._dJ?._pJ?.instance, rpc = W._Ba?._dJ?._N6t?.instance;
        const rows = Array.isArray(m?.monCardInfo?.[3]) ? m.monCardInfo[3] : [];
        if (!m || typeof rpc?.getMonCardAward !== 'function') return { ready: false, reason: 'waiting_month_card_data' };
        const row = rows.find(r => Number(r?.[1]) === 1);
        if (!row) return { ready: false, reason: 'no_claimable_month_card' };
        return { ready: true, redId: 258, key: 'moncard:' + Number(row[0]), snapshot: this.snapshot(),
          send: () => freeClaimSend(rpc, 'getMonCardAward', [Number(row[0])], 'TzzF') };
      }
    });
    const festivalClaimReds = [348, 447, 530, 531, 532, 704, 705, 706, 1090, 1091, 1092, 1093, 1279, 1280, 1281, 594];
    freeClaimSpecs.set('festivalTask', {
      reds: festivalClaimReds,
      snapshot() {
        const m = W._Ba?.__1?.act_give_rank?._j1?.instance;
        if (!m) return '';
        const cfg = this.config?.(m);
        const taskId = Number(cfg?.[2]);
        return JSON.stringify([m._fts, taskId, m.taskInfo?.(taskId)]);
      },
      config(m) {
        const act = Number(m?._fts), scope = W._Ba?.__1?.act_give_rank;
        return scope?.FitActIdToDatas?.[act] || scope?.FitActIdToDatasHQ?.[act] || null;
      },
      state() {
        const m = W._Ba?.__1?.act_give_rank?._j1?.instance, rpc = W._Ba?.__1?.act_give_rank?._ytn?.instance;
        if (!m || typeof rpc?.GetFestivalActivityScoreTaskReward !== 'function')
          return { ready: false, reason: 'waiting_festival_task_data' };
        const cfg = this.config(m);
        const taskId = Number(cfg?.[2]);
        if (!Number.isFinite(taskId) || taskId < 0) return { ready: false, reason: 'waiting_festival_task_config' };
        const row = m.taskInfo?.(taskId);
        if (Number(row?.[1]) !== 1) return { ready: false, reason: 'no_claimable_festival_task' };
        const redId = Number(cfg[1]?.[0]);
        return { ready: true, redId: festivalClaimReds.includes(redId) ? redId : festivalClaimReds[0],
          key: 'festival:' + taskId, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal533 = (() => freeClaimSend(rpc, 'GetFestivalActivityScoreTaskReward', [taskId], 'Tznq'))), "send") };
      }
    });

    freeClaimSpecs.set('passGift', {
      reds: [1492],
      snapshot() {
        const m = W._Ba?._g5n?._qAh?.instance;
        return m ? JSON.stringify(m.c_getRewards?.() || []) : '';
      },
      state() {
        const m = W._Ba?._g5n?._qAh?.instance, rpc = W._Ba?._g5n?.__5n?.instance;
        if (!m || typeof rpc?.c_getPassLevelGiftReward !== 'function')
          return { ready: false, reason: 'waiting_pass_gift_data' };
        if (m.c_isOpen !== true) return { ready: false, reason: 'pass_gift_not_active' };
        const levels = W._ft?._QUh?.ins?.c_getLevels?.() || [];
        const id = levels.find(__captureESMFunction((__esmLocal534 = (level => Number(m.c_getLevelState?.(level)) === 1)), ""));
        if (!Number.isFinite(Number(id))) return { ready: false, reason: 'no_claimable_pass_gift' };
        return { ready: true, key: 'pass:' + id, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal535 = (() => freeClaimSend(rpc, 'c_getPassLevelGiftReward', [Number(id)], 'TXhU'))), "send") };
      }
    });

    freeClaimSpecs.set('parkour', {
      reds: [1493],
      snapshot() {
        const m = W._Ba?.parkour?._Xe?.inst;
        return m ? JSON.stringify([m.getCommonLevel?.(), m.getLevel?.()]) : '';
      },
      state() {
        const m = W._Ba?.parkour?._Xe?.inst, rpc = W._Ba?.parkour?._c5n?.inst;
        if (!m || typeof rpc?.getParkourLevelReward !== 'function')
          return { ready: false, reason: 'waiting_parkour_data' };
        const levels = W._ft?._YUh?.ins?.getLevels?.() || [];
        const level = levels.find(__captureESMFunction((__esmLocal536 = (lv => Number(m.awardState?.(lv, 0)) === 1)), ""));
        if (!Number.isFinite(Number(level))) return { ready: false, reason: 'no_claimable_parkour_reward' };
        return { ready: true, key: 'parkour:' + level, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal537 = (() => freeClaimSend(rpc, 'getParkourLevelReward', [], 'TzbR'))), "send") };
      }
    });

    freeClaimSpecs.set('nodeReward', {
      reds: [320],
      snapshot() {
        const m = W._Ba?._aFt?._uFt?.instance;
        return m ? JSON.stringify(m.nodes || []) : '';
      },
      state() {
        const m = W._Ba?._aFt?._uFt?.instance, rpc = W._Ba?._aFt?._rFt?.instance;
        if (!m || typeof rpc?.getAward !== 'function') return { ready: false, reason: 'waiting_node_reward_data' };
        const svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv ?? 0);
        const node = (Array.isArray(m.nodes) ? m.nodes : []).find(__captureESMFunction((__esmLocal538 = (row => {
          return Number(row?.[2]) === 1 && Number(row?.[1] || 0) <= svip;
        })), ""));
        if (!node) return { ready: false, reason: 'no_claimable_node_reward' };
        const id = Number(node[0]);
        return { ready: true, key: 'node:' + id, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal539 = (() => freeClaimSend(rpc, 'getAward', [id], 'Tmee'))), "send") };
      }
    });

    freeClaimSpecs.set('currentType', {
      reds: [288, 289, 290, 291, 292, 293, 294, 296],
      snapshot() {
        const m = W._Ba?._sBt?._uBt?.instance;
        if (!m) return '';
        const type = Number(m.curType), row = m.taskList?.[type];
        return JSON.stringify([type, row]);
      },
      state() {
        const m = W._Ba?._sBt?._uBt?.instance, rpc = W._Ba?._sBt?._rBt?.instance;
        if (!m || typeof rpc?.getAward !== 'function') return { ready: false, reason: 'waiting_current_type_data' };
        const type = Number(m.curType), row = m.taskList?.[type];
        if (!Number.isFinite(type) || Number(row?.[2]) !== 1 || Number(row?.[4]) === 1)
          return { ready: false, reason: 'no_claimable_current_type_reward' };
        const redId = type >= 1 && type <= 7 ? 287 + type : 296;
        return { ready: true, redId, key: 'currentType:' + type, snapshot: this.snapshot(),
          send: __captureESMFunction((__esmLocal540 = (() => freeClaimSend(rpc, 'getAward', [], 'Tqjm'))), "send") };
      }
    });

    // Client-verified no-arg free claims (RED_DOT_403_TRIAGE.md): the client
    // lights each rpId only while its claimable state holds (hasCanGetMyAward,
    // mgRewardState==1, bindPhoneState==1, !thumbsUpTag, c_getTaskState()==1,
    // firstAwardLv<_sY, isMarry&&isActiveGold&&!isGotExpPkg,
    // fetchRankRewardFlag==1, canGetAward), so rp-active is the precondition
    // and rp clearing is the ACK. One narrow opcode, no args, no spend.
    for (const [name, red, opcode] of [
      ['campBattleAward', 250, 'T0Jm'], ['fightTeamMerge', 853, 'Tnfk'],
      ['bindPhoneAward', 823, 'TXtn'], ['expeditionThumbsUp', 891, 'Trwh'],
      ['xunbaoTargetTask', 1491, 'TaxU'], ['fourSymbolFirst', 1555, 'TrMc'],
      ['marryExpPkg', 1455, 'TdRN'], ['fetchRankReward', 893, 'TmGV'],
      ['sprintDailyAward', 133, 'TrMu']
    ]) {
      freeClaimSpecs.set(name, {
        reds: [red],
        snapshot() { return api.isActive(red) ? '1' : '0'; },
        state() {
          if (typeof W._v?.ins?.send !== 'function')
            return { ready: false, reason: 'waiting_native_send' };
          if (!api.isActive(red)) return { ready: false, reason: 'red_dot_clear' };
          return { ready: true, redId: red, key: name, snapshot: this.snapshot(),
            send: __captureESMFunction((() => freeClaimSend(null, '', [], opcode)), "send") };
        }
      });
    }

    // Model-param free claims (round 2, client-verified): each state() reads
    // the same model field/method the client rp trigger and claim button use
    // to build the RPC arg, and only sends while that claimable state holds.
    // Snapshot = claimable set + rp flags, so ACK is the row leaving the set
    // or the rp clearing. No buy/spend RPC is ever sent from here.
    const claimableSnapshot = (reds, list) =>
      JSON.stringify([list, reds.map(id => api.isActive(id) ? 1 : 0)]);
    const sendOpcode = (opcode, args) =>
      __captureESMFunction((() => freeClaimSend(null, '', args, opcode)), "send");

    freeClaimSpecs.set('campScoreAward', {
      reds: [251],
      claimable() {
        const m = W._Ba?._W8t?.award?._pWt?.ins, cfg = W._ft?.__ci?.ins?.getCampScoreCfg?.();
        if (!m || !cfg || typeof m.isGetConTributeAward !== 'function') return null;
        return Object.values(cfg).map(row => Number(row?.[0]))
          .filter(id => Number.isSafeInteger(id) && m.isGetConTributeAward(id));
      },
      snapshot() { return claimableSnapshot(this.reds, this.claimable() || []); },
      state() {
        const ids = this.claimable();
        if (!ids) return { ready: false, reason: 'waiting_camp_score_data' };
        if (!ids.length) return { ready: false, reason: 'no_claimable_camp_score_award' };
        return { ready: true, redId: 251, key: 'campScore:' + ids[0],
          snapshot: this.snapshot(), send: sendOpcode('TdSW', [ids[0]]) };
      }
    });

    freeClaimSpecs.set('ttiJoinAward', {
      reds: [109, 125],
      snapshot() {
        const rows = W._Ba?._Xit?._nst?.inst?.joinAwardStates;
        return claimableSnapshot(this.reds, Array.isArray(rows) ? rows : []);
      },
      state() {
        const rows = W._Ba?._Xit?._nst?.inst?.joinAwardStates;
        if (!Array.isArray(rows)) return { ready: false, reason: 'waiting_tti_join_data' };
        // rp109/125 also lights for the scene-16 navigation branch; only a
        // state-1 row is a claim (client _O4i sends Tmey [idx] for those).
        const idx = rows.findIndex(row => Number(row?.[1]) === 1);
        if (idx < 0) return { ready: false, reason: 'no_claimable_tti_join_award' };
        return { ready: true, redId: api.isActive(125) ? 125 : 109, key: 'ttiJoin:' + idx,
          snapshot: this.snapshot(), send: sendOpcode('Tmey', [idx]) };
      }
    });

    freeClaimSpecs.set('directBuyClaim', {
      reds: [182, 183, 184, 479, 480, 648, 649, 650, 651, 652, 679, 778, 779,
        780, 781, 820, 821, 833, 834, 835, 836, 837, 838, 839, 1067],
      claimable() {
        const m = W._Ba?._zY?._jY?.instance, cfg = W._ft?._VY?.ins;
        if (!m || typeof m.getBuyStateById !== 'function' ||
          typeof m.isOpenByType !== 'function' ||
          typeof m.isDirBuyTypeFitState !== 'function' ||
          typeof cfg?.getValsByTypeAndField !== 'function') return null;
        const ids = [];
        for (let type = 2; type <= 12; type++) {
          if (!m.isOpenByType(type) || !m.isDirBuyTypeFitState(type, [1])) continue;
          for (const raw of cfg.getValsByTypeAndField(type, 0) || []) {
            const id = Number(raw);
            // State 1 = already bought, unclaimed (client claim button);
            // state 0 is the sdkBuy branch and is never sent here.
            if (Number.isSafeInteger(id) && Number(m.getBuyStateById(id)) === 1) ids.push(id);
          }
        }
        return ids;
      },
      snapshot() { return claimableSnapshot(this.reds, this.claimable() || []); },
      state() {
        const ids = this.claimable();
        if (!ids) return { ready: false, reason: 'waiting_direct_buy_data' };
        if (!ids.length) return { ready: false, reason: 'no_claimable_direct_buy_pack' };
        return { ready: true, redId: this.reds.find(id => api.isActive(id)) || 183,
          key: 'directBuy:' + ids[0], snapshot: this.snapshot(),
          send: sendOpcode('TMAw', [ids[0]]) };
      }
    });

    freeClaimSpecs.set('bossFirstKill', {
      reds: [1510, 1511, 1512],
      lanes() {
        const m = W._Ba?._x5n?._LEh?.ins;
        if (!m) return null;
        const pick = (ids, fn) => (Array.isArray(ids) ? ids : [])
          .map(Number).filter(id => Number.isSafeInteger(id) && fn(id));
        return [
          { red: 1510, opcode: 'TBMe', ids: pick(W._ft?._kEh?.ins?.getBossIds?.(),
            id => typeof m.getRpByPersonBossId === 'function' && m.getRpByPersonBossId(id)) },
          { red: 1511, opcode: 'TWci', ids: pick(W._ft?._MEh?.ins?.getBossIds?.(),
            id => typeof m.getRpByServerBossId === 'function' && m.getRpByServerBossId(id)) },
          { red: 1512, opcode: 'TMbp', ids: pick(W._ft?._CEh?.ins?.getIds?.(),
            id => typeof m.getTitleRpByBossId === 'function' && m.getTitleRpByBossId(id)) }
        ];
      },
      snapshot() {
        const lanes = this.lanes();
        return claimableSnapshot(this.reds, lanes ? lanes.map(l => l.ids) : []);
      },
      state() {
        const lanes = this.lanes();
        if (!lanes) return { ready: false, reason: 'waiting_boss_first_kill_data' };
        const lane = lanes.find(l => api.isActive(l.red) && l.ids.length);
        if (!lane) return { ready: false, reason: 'no_claimable_boss_first_kill_award' };
        return { ready: true, redId: lane.red, key: 'firstKill:' + lane.red + ':' + lane.ids[0],
          snapshot: this.snapshot(), send: sendOpcode(lane.opcode, [lane.ids[0]]) };
      }
    });

    freeClaimSpecs.set('fourSymbolStage', {
      reds: [1557],
      claimable() {
        const m = W._Ba?._zw?.tower?._Moa?.ins, cfgs = W._ft?._lGh?.ins?.getStageCfgs?.();
        if (!m || !Array.isArray(cfgs) || typeof m.stageAwardState !== 'function') return null;
        return cfgs.map(row => Number(row?.[1]))
          .filter(lv => Number.isSafeInteger(lv) && Number(m.stageAwardState(lv)) === 1);
      },
      snapshot() { return claimableSnapshot(this.reds, this.claimable() || []); },
      state() {
        const lvs = this.claimable();
        if (!lvs) return { ready: false, reason: 'waiting_four_symbol_stage_data' };
        if (!lvs.length) return { ready: false, reason: 'no_claimable_four_symbol_stage_award' };
        return { ready: true, redId: 1557, key: 'fourSymbolStage:' + lvs[0],
          snapshot: this.snapshot(), send: sendOpcode('Tzix', [lvs[0]]) };
      }
    });

    freeClaimSpecs.set('csmReward', {
      reds: [283],
      claimable() {
        const tab = W._Ba?._FBt?._EBt?.inst?.rewarTab;
        if (!tab || typeof tab !== 'object') return null;
        return Object.values(tab).filter(row => Number(row?.[1]) === 1)
          .map(row => Number(row[0])).filter(Number.isSafeInteger);
      },
      snapshot() { return claimableSnapshot(this.reds, this.claimable() || []); },
      state() {
        const ids = this.claimable();
        if (!ids) return { ready: false, reason: 'waiting_csm_reward_data' };
        if (!ids.length) return { ready: false, reason: 'no_claimable_csm_reward' };
        return { ready: true, redId: 283, key: 'csm:' + ids[0],
          snapshot: this.snapshot(), send: sendOpcode('TApW', [ids[0]]) };
      }
    });

    freeClaimSpecs.set('weekSinglePay', {
      reds: [318],
      snapshot() {
        const m = W._Ba?.__Ft?._pFt?.instance;
        return claimableSnapshot(this.reds, [m?.state ?? null,
          Array.isArray(m?.list) ? m.list : []]);
      },
      state() {
        const m = W._Ba?.__Ft?._pFt?.instance;
        if (!m || !Array.isArray(m.list)) return { ready: false, reason: 'waiting_week_single_pay_data' };
        // Client claim button: model.state truthy and row count > 0 (state 2
        // in getState); count 0 is the recharge branch, never sent here.
        const row = m.state ? m.list.find(r => Number(r?.[1]) > 0) : null;
        if (!row) return { ready: false, reason: 'no_claimable_week_single_pay_award' };
        const id = Number(row[0]);
        if (!Number.isSafeInteger(id)) return { ready: false, reason: 'waiting_week_single_pay_data' };
        return { ready: true, redId: 318, key: 'weekSinglePay:' + id,
          snapshot: this.snapshot(), send: sendOpcode('T0xp', [id]) };
      }
    });

    freeClaimSpecs.set('vipAward', {
      reds: [326],
      claimable() {
        const m = W._Ba?._Nf?._Cf?.instance;
        if (!m || typeof m.canReceive !== 'function' || !Number.isFinite(Number(m.curVipLv)))
          return null;
        const lvs = [];
        for (let lv = 51; lv <= Math.min(Number(m.curVipLv), 500); lv++)
          if (Number(m.canReceive(lv)) === 1) lvs.push(lv);
        return lvs;
      },
      snapshot() { return claimableSnapshot(this.reds, this.claimable() || []); },
      state() {
        const lvs = this.claimable();
        if (!lvs) return { ready: false, reason: 'waiting_vip_award_data' };
        if (!lvs.length) return { ready: false, reason: 'no_claimable_vip_award' };
        return { ready: true, redId: 326, key: 'vip:' + lvs[0],
          snapshot: this.snapshot(), send: sendOpcode('TApt', [lvs[0]]) };
      }
    });

    freeClaimSpecs.set('happyAward', {
      reds: [333],
      snapshot() {
        const m = W._Ba?._itt?._ntt?.instance;
        return claimableSnapshot(this.reds, [m?.happyVal ?? null, m?.gotAwardIs ?? []]);
      },
      state() {
        const m = W._Ba?._itt?._ntt?.instance, info = m?.getHappyAwardInfo?.();
        if (!m || !Array.isArray(info)) return { ready: false, reason: 'waiting_happy_award_data' };
        if (!(Number(m.happyVal) >= Number(info[0])))
          return { ready: false, reason: 'happy_val_below_threshold' };
        const idx = Number(info[1]);
        if (!Number.isSafeInteger(idx)) return { ready: false, reason: 'waiting_happy_award_data' };
        return { ready: true, redId: 333, key: 'happy:' + idx,
          snapshot: this.snapshot(), send: sendOpcode('TWev', [idx]) };
      }
    });

    freeClaimSpecs.set('maThanRankAward', {
      reds: [653],
      snapshot() {
        const m = W._Ba?._Dvt?._Hvt?.ins;
        return claimableSnapshot(this.reds,
          [m?.lastMyRank ?? null, m?.getAwardsState?.() ?? null]);
      },
      state() {
        const m = W._Ba?._Dvt?._Hvt?.ins, cfg = W._ft?._uXs?.ins;
        if (!m || typeof m.getAwardsState !== 'function' ||
          typeof cfg?.getRewardsByRank !== 'function')
          return { ready: false, reason: 'waiting_mathan_rank_award_data' };
        const rank = Number(m.lastMyRank), rewards = rank > 0 ? cfg.getRewardsByRank(rank) : null;
        if (Number(m.getAwardsState()) !== 0 || !Array.isArray(rewards) || !rewards.length)
          return { ready: false, reason: 'no_claimable_mathan_rank_award' };
        return { ready: true, redId: 653, key: 'maThanRank:' + rank,
          snapshot: this.snapshot(), send: sendOpcode('TbuB', []) };
      }
    });

    freeClaimSpecs.set('marryPassTask', {
      reds: [1453, 1454],
      claimable() {
        const m = W._Ba?._a5n?._zva?.ins;
        if (!m) return null;
        const rows = dic => Object.values(dic || {})
          .filter(row => Number(row?.[3]) === 1)
          .map(row => [Number(row[0]), Number(row[2]) === 0 ? 0 : 1])
          .filter(row => Number.isSafeInteger(row[0]));
        return { grade: rows(m.taskGradeDic),
          season: m.isActiveGold ? rows(m.taskSeasonDic) : [] };
      },
      snapshot() {
        const c = this.claimable();
        return claimableSnapshot(this.reds, c ? [c.grade, c.season] : []);
      },
      state() {
        const c = this.claimable();
        if (!c) return { ready: false, reason: 'waiting_marry_pass_task_data' };
        // Season tasks only claim while the gold pass is already active
        // (client button opens the buy panel otherwise; never sent here).
        const lane = api.isActive(1453) && c.grade.length ? { red: 1453, row: c.grade[0] }
          : api.isActive(1454) && c.season.length ? { red: 1454, row: c.season[0] } : null;
        if (!lane) return { ready: false, reason: 'no_claimable_marry_pass_task' };
        return { ready: true, redId: lane.red, key: 'marryPassTask:' + lane.row[0],
          snapshot: this.snapshot(), send: sendOpcode('TmcL', lane.row) };
      }
    });

    freeClaimSpecs.set('marryPassLv', {
      reds: [1456],
      snapshot() {
        const m = W._Ba?._a5n?._zva?.ins;
        return claimableSnapshot(this.reds,
          [m?.level ?? null, m?.awardLvNormal ?? null, m?.awardLvGold ?? null]);
      },
      state() {
        const m = W._Ba?._a5n?._zva?.ins;
        if (!m || typeof m.isLvAwardGet !== 'function')
          return { ready: false, reason: 'waiting_marry_pass_lv_data' };
        // LingType normal=0, gold=1; getAwardState gates gold on the pass
        // already being active, so this never buys levels or the pass.
        if (!m.isLvAwardGet(0) && !m.isLvAwardGet(1))
          return { ready: false, reason: 'no_claimable_marry_pass_lv_award' };
        return { ready: true, redId: 1456, key: 'marryPassLv',
          snapshot: this.snapshot(), send: sendOpcode('T0zw', []) };
      }
    });

    freeClaimSpecs.set('recallAward', {
      reds: [1461, 1462],
      claimable() {
        const m = W._Ba?._LI?._E6a?.ins, cfg = W._ft?._JUh?.ins;
        if (!m || typeof m.awardState !== 'function' ||
          typeof cfg?.getCfgsByType !== 'function') return null;
        const byType = type => (cfg.getCfgsByType(type) || [])
          .map(row => Number(row?.[0]))
          .filter(id => Number.isSafeInteger(id) && Number(m.awardState(id)) === 1);
        return { 1461: byType(2), 1462: byType(3) };
      },
      snapshot() {
        const c = this.claimable();
        return claimableSnapshot(this.reds, c ? [c[1461], c[1462]] : []);
      },
      state() {
        const c = this.claimable();
        if (!c) return { ready: false, reason: 'waiting_recall_award_data' };
        const red = this.reds.find(id => api.isActive(id) && c[id].length);
        if (!red) return { ready: false, reason: 'no_claimable_recall_award' };
        return { ready: true, redId: red, key: 'recall:' + c[red][0],
          snapshot: this.snapshot(), send: sendOpcode('TXhz', [c[red][0]]) };
      }
    });

    const freeClaimLabels = {
      demonTower: { name: 'Tháp Ma – Nhận thưởng tầng', route: 'native reqGetDemonTowerLevelReward(1) / TbEW only while canReceiveRwd is true; wait for tower level ACK; no attempt purchase or KNB' },
      login7Day: { name: 'Đăng nhập 7 ngày – Nhận quà ngày', route: 'native getSeveDayAward(day) / TqKP for a state-0 day reward already reached; wait for seveDayInfo ACK; no cumulative or paid reward' },
      moneyTree: { name: 'Cây Tiền – Nhận thưởng miễn phí', route: 'native GetTreeCoinLevelReward / Trwf for unclaimed levels and FinishTreeCoinTask / TmGG for state-1 tasks; wait for model ACK; never use FreeGrowTreeCoin with paid currency' },
      weeklyActivity: { name: 'Hoạt động tuần – Nhận thưởng đã mở', route: 'native signWeekActive / getWeekActiveBigReward / getWeekActiveReward only for native claimable rows and week milestone; wait for weekly state ACK; no purchase' },
      skyTower: { name: 'Tháp Thiên – Nhận điểm nhiệm vụ', route: 'native c2sGetPoint / TuNm only for taskInfo state 1 in active event 147; wait for task state ACK; no next-layer or purchase RPC' },
      passGift: { name: 'Lật Thẻ – Nhận quà vượt ải', route: 'native c_getPassLevelGiftReward / TXhU for claimable pass levels only; wait for reward-state ACK; no paid pass' },
      parkour: { name: 'Parkour – Nhận quà thành tích', route: 'native getParkourLevelReward / TzbR only when the client marks a level reward claimable; wait for parkour state ACK; no paid retry' },
      monthCard: { name: 'Phúc lợi – Thẻ tháng', route: 'native getMonCardAward(rowId) / TzzF for state-1 monCardInfo rows only; wait for monCardInfo ACK; never buy or renew' },
      festivalTask: { name: 'Sự kiện – Nhận thưởng nhiệm vụ điểm', route: 'native GetFestivalActivityScoreTaskReward / Tznq for state-1 score tasks only; wait for score-task info ACK; no rank or paid reward' },
      nodeReward: { name: 'Mốc phần thưởng – Nhận quà', route: 'native getAward / Tmee for claimable node rewards only; wait for model ACK; no purchase' },
      currentType: { name: 'Quà loại hiện tại – Nhận thưởng', route: 'native getAward / Tqjm only while the client reports a claimable current-type reward; wait for model ACK; no purchase' },
      campBattleAward: { name: 'Trận doanh – Nhận quà cá nhân', route: 'native GetSelfCampBattleReward / T0Jm only while rp250 lit (hasCanGetMyAward); wait for rp ACK; no purchase' },
      fightTeamMerge: { name: 'Chiến đội – Nhận quà hợp nhất', route: 'native getFightTeamMergeReward / Tnfk only while rp853 lit (mgRewardState==1); wait for rp ACK; no purchase' },
      bindPhoneAward: { name: 'Liên kết SĐT – Nhận quà', route: 'native getBindPhoneReward / TXtn only while rp823 lit (bindPhoneState==1); never bind or send phone data; wait for rp ACK' },
      expeditionThumbsUp: { name: 'Viễn chinh – Thích top1 nhận quà', route: 'native onExRankThumbsUp / Trwh only while rp891 lit (rank1 exists, not yet thumbed); wait for rp ACK; no purchase' },
      xunbaoTargetTask: { name: 'Tầm bảo – Nhận thưởng nhiệm vụ mục tiêu', route: 'native c_reqTarTaskRwd / TaxU only while rp1491 lit (task state 1); never the point reward or paid draws; wait for rp ACK' },
      fourSymbolFirst: { name: 'Tứ tượng – Nhận quà lần đầu', route: 'native c2sGetFirstAward / TrMc only while rp1555 lit (firstAwardLv below claimable); wait for rp ACK; no purchase' },
      marryExpPkg: { name: 'Tiên duyên kim lệnh – Nhận gói EXP', route: 'native c2sGetExpPkg / TdRN only while rp1455 lit (married, gold pass already active, pkg unclaimed); never buy the pass or levels; wait for rp ACK' },
      fetchRankReward: { name: 'Thưởng hạng – Nhận quà', route: 'native FetchRankReward / TmGV only while rp893 lit (fetchRankRewardFlag==1); wait for rp ACK; no purchase' },
      sprintDailyAward: { name: 'Sprint rank gift – Nhận quà ngày', route: 'native GetSprintRankGiftDailyReward / TrMu only while rp133 lit (canGetAward); rp134 shares the flag and stays catalog-only to avoid double-claim; wait for rp ACK' },
      campScoreAward: { name: 'Trận doanh – Nhận quà điểm cống hiến', route: 'native GetSelfCampBattleScoreReward / TdSW [cfgId] only for a cfg row isGetConTributeAward confirms claimable; wait for claimable-set/rp ACK; no purchase' },
      ttiJoinAward: { name: 'Thiên Thê – Nhận quà tham gia', route: 'native getTtiJoinAward / Tmey [idx] only for a joinAwardStates row in state 1; scene-navigation branch of rp109/125 never sends; wait for model ACK' },
      directBuyClaim: { name: 'Gói mua trực tiếp – Nhận gói đã mua', route: 'native c2sGetDirectBuyReward / TMAw [id] only while isOpenByType and getBuyStateById(id)==1 (already bought, unclaimed); state 0 sdkBuy branch never sent; wait for claimable-set/rp ACK' },
      bossFirstKill: { name: 'Boss diệt đầu – Nhận quà', route: 'native TBMe/TWci/TMbp [bossId] only for boss/title ids the client getRpBy* checks mark claimable; wait for claimable-set/rp ACK; no purchase' },
      fourSymbolStage: { name: 'Tứ tượng – Nhận quà đoạn tầng', route: 'native c2sGetStageAward / Tzix [stageLv] only for a stage cfg with stageAwardState==1; wait for claimable-set/rp ACK; no sweep or purchase' },
      csmReward: { name: 'Tiêu phí – Nhận quà mốc', route: 'native GetCsmReward2Reward / TApW [id] only for a rewarTab row in state 1; wait for claimable-set/rp ACK; never spend to reach a milestone' },
      weekSinglePay: { name: 'Nạp đơn tuần – Nhận quà mốc', route: 'native getWSiglePayAward / T0xp [id] only while model.state is truthy and a list row count > 0; recharge branch never sent; wait for model ACK' },
      vipAward: { name: 'VIP – Nhận quà cấp', route: 'native getVipAward / TApt [lv] only for lv 51..curVipLv with canReceive(lv)==1; wait for claimable-set/rp ACK; never recharge' },
      happyAward: { name: 'Vui vẻ – Nhận quà mốc điểm', route: 'native getHappyAward / TWev [idx] only while happyVal reaches getHappyAwardInfo threshold; wait for model ACK; no item use' },
      maThanRankAward: { name: 'Ma Thần – Nhận quà hạng kỳ trước', route: 'native getAward / TbuB only while getAwardsState()==0 and lastMyRank has configured rewards; wait for model/rp ACK; no challenge purchase' },
      marryPassTask: { name: 'Tiên duyên kim lệnh – Nhận thưởng nhiệm vụ', route: 'native c2sGetTaskAward / TmcL [id,flag] only for taskGradeDic/taskSeasonDic rows in state 1, season only while gold pass already active; never buy the pass; wait for claimable-set/rp ACK' },
      marryPassLv: { name: 'Tiên duyên kim lệnh – Nhận quà cấp', route: 'native c2sGetAward / T0zw only while isLvAwardGet(normal|gold); gold branch is gated on the pass already being active; never buy levels; wait for model ACK' },
      recallAward: { name: 'Hồi quy – Nhận quà mốc', route: 'native c2sGetAward / TXhz [id] only for type 2/3 cfg rows with awardState(id)==1; never start the lottery; wait for claimable-set/rp ACK' }
    };

    function refreshOnlineReward(force) {
      const T = S.onlineReward, now = Date.now();
      if (!force && now - Number(T.lastRefresh || 0) < 30000) return false;
      const ctl = W._Ba?._s6t?._f6t?.ins;
      if (typeof ctl?.getOnlineReward !== 'function') return false;
      T.lastRefresh = now;
      try { ctl.getOnlineReward(); return true; } catch (e) { S.lastError = String(e); return false; }
    }
    function runOnlineReward() {
      const T = S.onlineReward, m = W._Ba?._s6t?._e6t?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending, rows = Array.isArray(m?.updateRewardReply) ? m.updateRewardReply : [];
        const acked = p.all
          ? rows.length > 0 && rows.every(__captureESMFunction((__esmLocal205 = (x => Number(x?.[1]) !== 1)), ""))
          : (() => { const row = rows.find(x => Number(x?.[0]) === p.id); return !row || Number(row[1]) !== 1; })();
        if (acked || api.isActive(259) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_online_reward'; S.confirmed++; return; }
        if (Date.now() - p.at > 30000) { T.blocked = { before: p.before, id: p.id, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_online_reward_ack'; return;
      }
      if (!S.enabled || !owned()) { T.reason = 'waiting_safe_context'; return; }
      // Refresh-only while the user is in UI: data stays fresh so the
      // claim can fire the tick UI closes; never send while waiting.
      refreshOnlineReward(false);
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) { T.reason = 'waiting_user_ui_refreshed'; return; }
      const state = onlineRewardState(); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) {
        // Retry cap per signature: 3 ack-timeout cycles, then defer to
        // next logic day instead of resending every 60s forever.
        if ((T.blocked.cycles || 0) >= 3 && T.blocked.before === state.signature) { T.reason = 'online_reward_retry_cap'; return; }
        if (Date.now() - Number(T.blocked.at || 0) > 60000) { T.blocked = { ...T.blocked, at: Date.now(), cycles: (T.blocked.cycles || 0) + 1, expired: true }; refreshOnlineReward(true); if (T.blocked.cycles >= 3) { T.reason = 'online_reward_retry_cap'; return; } T.blocked = null; }
        else if (T.blocked.id === state.id && T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; }
        else T.blocked = null;
      }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { id: state.id, before: state.signature, at: Date.now(), all: false }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_online_reward_ack'; S.sent++;
      try {
        // Native one-key path when the client enables it (TbTF, ACK ToND/5236):
        // claiming every eligible milestone at once avoids one RPC per row.
        // Keep the raw TBhT single-claim path as the verified fallback.
        // Client one-key lives on _Ba._s6t._f6t (same controller as
        // getOnlineReward), not _ULh.
        const ctl = W._Ba?._s6t?._f6t?.ins;
        const oneKey = W._Ba?._rJ?._O$?.ins?.isOpenOneKey === true &&
          typeof ctl?.oneKeyGetAwd === 'function';
        if (oneKey) { T.pending.all = true; ctl.oneKeyGetAwd(); }
        else W._v.ins.send('TBhT', [state.id]);
      } catch (e) { T.blocked = { before: state.signature, id: state.id, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal204 = runOnlineReward;

    function dailyMonsterState(type) {
      const m = W._Ba?._eri?._Mri?.ins, cfg = W._ft?._ori?.ins, rpc = W._Ba?._eri?._Sri?.ins;
      if (!m || !cfg || typeof rpc?.getXiangyaoReward !== 'function' || ![0, 1].includes(Number(type))) return { ready: false, reason: 'waiting_daily_monster_data' };
      const k = Number(type), born = Number(m.bornLv), received = Number(m.receivedTimes?.[k]), max = Number(m.maxReceivedTimes?.[k]);
      const kills = Number(m.killNumber?.[k]), grade = Number(m.grade?.[k]);
      if (![born, received, max, kills, grade].every(Number.isFinite)) return { ready: false, reason: 'waiting_daily_monster_state', type: k };
      const row = k === 0 ? cfg.getLittleCfgByEraLv?.(born, grade) || cfg.getLittleCfgByEraLv?.(born, grade - 1) : cfg.getBsCfgByEra?.(born, grade) || cfg.getBsCfgByEra?.(born, grade - 1);
      if (!Array.isArray(row)) return { ready: false, reason: 'waiting_daily_monster_config', type: k, born, grade };
      const need = Number(row[3]), remaining = received < max, eligible = Number.isFinite(need) && need >= 0 && kills >= need;
      const signature = JSON.stringify([k, born, grade, kills, received, max, need]);
      const ready = api.isActive(57) && remaining && eligible;
      return { ready, reason: !api.isActive(57) ? 'red_dot_clear' : !remaining ? 'daily_claim_limit_reached' : !eligible ? 'kill_requirement_not_met' : 'ready', type: k, born, grade, kills, received, max, need, signature };
    }
    __esmLocal206 = dailyMonsterState;

    function runDailyMonster() {
      const T = S.dailyMonster, m = W._Ba?._eri?._Mri?.ins, rpc = W._Ba?._eri?._Sri?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending, received = Number(m?.receivedTimes?.[p.type]);
        if (Number.isFinite(received) && received > p.received) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_type_' + p.type; T.claimed++; S.confirmed++; return; }
        if (Date.now() - p.at > 30000) { T.blocked = { type: p.type, before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_daily_monster_ack_type_' + p.type; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const states = [dailyMonsterState(0), dailyMonsterState(1)], state = states.find(__captureESMFunction((__esmLocal208 = (x => x.ready)), ""));
      if (!state) { T.reason = api.isActive(57) ? states.map(__captureESMFunction((__esmLocal209 = (x => x.reason)), "")).join('|') : 'red_dot_clear'; return; }
      if (T.blocked) { if (T.blocked.type === state.type && T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { type: state.type, received: state.received, before: state.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_daily_monster_ack_type_' + state.type; S.sent++;
      try { const result = rpc.getXiangyaoReward([state.type]); if (result === false) throw Error('native_getXiangyaoReward_returned_false'); }
      catch (e) { T.blocked = { type: state.type, before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal207 = runDailyMonster;

    function payTurntableRewardState() {
      const m = W._Ba?._oBt?._mBt?.ins, rpc = W._Ba?._oBt?._kBt?.ins, rows = m?.rewardList;
      if (!Array.isArray(rows) || typeof rpc?.getPayRewardReward !== 'function') return { ready: false, reason: 'waiting_pay_turntable_data', modelReady: !!m, rpcReady: typeof rpc?.getPayRewardReward === 'function', rewardCount: Number(m?.rewardCount) || 0 };
      const data = rows.filter(Array.isArray).map(__captureESMFunction((__esmLocal211 = (row => [Number(row[0]), Number(row[1])])), "")).filter(__captureESMFunction((__esmLocal212 = (row => Number.isFinite(row[0]) && row[0] > 0)), ""));
      const ready = data.find(__captureESMFunction((__esmLocal213 = (row => row[1] === 1)), ""));
      return { ready: api.isActive(306) && !!ready, reason: !api.isActive(306) ? 'red_dot_clear' : ready ? 'ready' : 'no_free_milestone_claim', id: ready?.[0] ?? 0, signature: JSON.stringify(data), rewardCount: Number(m.rewardCount) || 0, modelReady: true, rpcReady: true, rewards: data };
    }
    __esmLocal210 = payTurntableRewardState;

    function runPayTurntableReward() {
      const T = S.payTurntableReward, rpc = W._Ba?._oBt?._kBt?.ins, m = W._Ba?._oBt?._mBt?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending, rows = Array.isArray(m?.rewardList) ? m.rewardList : [], row = rows.find(__captureESMFunction((__esmLocal215 = (x => Number(x?.[0]) === p.id)), ""));
        if (!row || Number(row[1]) !== 1 || api.isActive(306) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_free_milestone'; S.confirmed++; return; }
        if (!p.probedAt && Date.now() - p.at >= 1800) { p.probedAt = Date.now(); try { rpc?.getPayRewardInfo?.(); T.reason = 'refreshing_pay_turntable_state'; } catch (e) { T.reason = 'refresh_error'; S.lastError = String(e); } }
        if (Date.now() - p.at > 30000) { T.blocked = { id: p.id, before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_free_milestone_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = payTurntableRewardState(); if (!state.ready) {
        T.reason = state.reason;
        if (api.isActive(306) && S.enabled && owned() && Date.now() >= Number(W.__KVPV_USER_UI_UNTIL || 0) && __getKVPV2()?.beforeTask?.() !== true && svipContext() && typeof rpc?.getPayRewardInfo === 'function' && Date.now() - T.lastRefresh >= 15000) {
          T.lastRefresh = Date.now(); try { rpc.getPayRewardInfo(); T.reason = 'refreshing_pay_turntable_state'; } catch (e) { T.reason = 'refresh_error'; S.lastError = String(e); }
        }
        return;
      }
      if (T.blocked) { if (T.blocked.id === state.id && T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { id: state.id, before: state.signature, at: Date.now(), probedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_free_milestone_ack'; S.sent++;
      try { const result = rpc.getPayRewardReward(); if (result === false) throw Error('native_free_milestone_claim_returned_false'); }
      catch (e) { T.blocked = { id: state.id, before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal214 = runPayTurntableReward;

    function happyFrenzyState() {
      const m = W._Ba?._iRt?._aRt?.ins, rpc = W._Ba?._iRt?._uRt?.ins, tasks = m?.taskArr, milestones = m?.dcArr;
      if (!m || !Array.isArray(tasks) || !Array.isArray(milestones) || typeof rpc?.getKuanghaiTaskAward !== 'function' || typeof rpc?.getKuanghaiAward !== 'function') return { ready: false, reason: 'waiting_happy_frenzy_data' };
      const task = tasks.find(__captureESMFunction((__esmLocal217 = (row => Array.isArray(row) && Number(row[1]) === 1 && Number(row[0]) > 0)), ""));
      const milestone = milestones.find(__captureESMFunction((__esmLocal218 = (row => Array.isArray(row) && Number(row[1]) === 1 && Number(row[0]) > 0)), ""));
      const kind = task ? 'task' : milestone ? 'milestone' : '';
      const row = task || milestone;
      const signature = JSON.stringify([Number(m.id), Number(m.value), tasks.map(__captureESMFunction((__esmLocal219 = (x => [Number(x?.[0]), Number(x?.[1]), Number(x?.[2])])), "")), milestones.map(__captureESMFunction((__esmLocal220 = (x => [Number(x?.[0]), Number(x?.[1])])), ""))]);
      return { ready: api.isActive(346) && !!row, reason: !api.isActive(346) ? 'red_dot_clear' : task ? 'claim_task_for_points' : milestone ? 'claim_point_milestone' : 'no_claimable_task_or_milestone', kind, id: Number(row?.[0]) || 0, signature, points: Number(m.value) || 0, taskCount: tasks.length, milestoneCount: milestones.length };
    }
    __esmLocal216 = happyFrenzyState;

    function runHappyFrenzy() {
      const T = S.happyFrenzy, m = W._Ba?._iRt?._aRt?.ins, rpc = W._Ba?._iRt?._uRt?.ins; T.blocking = false;
      if (T.pending) {
        const p = T.pending, list = p.kind === 'task' ? m?.taskArr : m?.dcArr, row = Array.isArray(list) ? list.find(__captureESMFunction((__esmLocal222 = (x => Number(x?.[0]) === p.id)), "")) : null;
        if (!row || Number(row[1]) !== 1 || api.isActive(346) === false) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + p.kind; S.confirmed++; return; }
        if (!p.probedAt && Date.now() - p.at >= 1800) { p.probedAt = Date.now(); try { rpc?.getKuanghaiInfo?.(); T.reason = 'refreshing_happy_frenzy_state'; } catch (e) { T.reason = 'refresh_error'; S.lastError = String(e); } }
        if (Date.now() - p.at > 30000) { T.blocked = { kind: p.kind, id: p.id, before: p.before, at: p.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_' + p.kind + '_ack'; return;
      }
      if (!S.enabled || !owned() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !svipContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = happyFrenzyState(); if (!state.ready) { T.reason = state.reason; return; }
      if (T.blocked) { if (T.blocked.kind === state.kind && T.blocked.id === state.id && T.blocked.before === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { kind: state.kind, id: state.id, before: state.signature, at: Date.now(), probedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_' + state.kind + '_ack'; S.sent++;
      try { const result = state.kind === 'task' ? rpc.getKuanghaiTaskAward(state.id) : rpc.getKuanghaiAward(state.id); if (result === false) throw Error('native_happy_frenzy_claim_returned_false'); }
      catch (e) { T.blocked = { kind: state.kind, id: state.id, before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal221 = runHappyFrenzy;

    // Mail attachment claims and acknowledged read-mail cleanup.
    /* ---- Thư (mail) tự động ---- */
    function mailModel() { return W._Ba?._dYt?._rpn?.ins; }
    __esmLocal223 = mailModel;

    function mailRpc() { return W._Ba?._dYt?._pYt?.ins; }
    __esmLocal224 = mailRpc;

    function mailRows() { const m = mailModel(); return Array.isArray(m?.emlDataShow) ? m.emlDataShow : []; }
    __esmLocal225 = mailRows;

    function mailSignature() { return JSON.stringify(mailRows().map(__captureESMFunction((__esmLocal227 = (row => [String(row?.[0] ?? ''), Number(row?.[5]), (Array.isArray(row?.[6]) ? row[6] : []).map(__captureESMFunction((__esmLocal228 = (x => [Number(x?.[0]), Number(x?.[1])])), ""))])), ""))); }
    __esmLocal226 = mailSignature;

    // Claimable mail states are exactly 0 (unread) and 1 (read) with
    // attachments; state 2 is already claimed (client disturbEml buckets).
    // Anything else with attachments is excluded with a named reason instead
    // of being swept into getAwardAll by a `!== 2` test.
    function mailState(light) {
      const m = mailModel(), rpc = mailRpc(), rows = mailRows(), claim = [], deletable = [], excluded = [];
      for (const row of rows) {
        const state = Number(row?.[5]), hasAttach = Array.isArray(row?.[6]) && row[6].length > 0;
        // Client row[8]===249 is a system row the native quick-receive
        // skips (04-engine attachments()); never sweep it into getAwardAll.
        if (Number(row?.[8]) === 249) { excluded.push({ id: String(row?.[0] ?? ''), state: Number.isFinite(state) ? state : null, reason: 'row_type_249_excluded' }); continue; }
        if (hasAttach && (state === 0 || state === 1)) claim.push(row);
        else if (hasAttach) excluded.push({ id: String(row?.[0] ?? ''), state: Number.isFinite(state) ? state : null, reason: state === 2 ? 'state_2_already_claimed' : 'state_unknown_' + String(row?.[5]) });
        else if (state === 1) deletable.push(row);
        else excluded.push({ id: String(row?.[0] ?? ''), state: Number.isFinite(state) ? state : null, reason: state === 0 ? 'unread_no_attachments' : state === 2 ? 'state_2_already_claimed_no_attachments' : 'state_unknown_' + String(row?.[5]) + '_no_attachments' });
      }
      const uuidCount = Array.isArray(m?.emlUuidData) ? m.emlUuidData.length
        : Number.isSafeInteger(Number(m?.emlUuidData)) ? Number(m.emlUuidData) : null;
      return { available: !!m?.hasEml && typeof rpc?.getAwardAll === 'function' && typeof rpc?.oneKeyDelete === 'function', hasMail: m?.hasEml === true, loaded: Array.isArray(m?.emlDataShow), claimIds: claim.map(row => String(row[0])), deleteIds: deletable.map(row => String(row[0])), excluded, rowCount: rows.length, uuidCount, truncated: uuidCount !== null && uuidCount > rows.length, signature: light ? '' : mailSignature(), receiving: !!m?.getAttach, delPending: !!m?.delEmail, modelReady: !!m, rpcReady: typeof rpc?.getAwardAll === 'function' && typeof rpc?.oneKeyDelete === 'function' };
    }
    __esmLocal229 = mailState;

    function mailClaimGuard() {
      // Pure guard: bag-left + cfg thresholds only. The old
      // BeiBaoTool isShowFusionTip call has an alert side-effect in the
      // client, so calling it every tick could pop fusion confirmations.
      const rows = mailRows(), bag = W._Ba?._Ic?._aQ?.ins;
      if (!bag || typeof bag.getBagLeftNumById !== 'function') return { reason: 'waiting_bag_data' };
      const needed = { 5: 0, 8: 0, 11: 0, 14: 0 };
      for (const row of rows) {
        const state = Number(row?.[5]);
        if (Number(row?.[8]) === 249) continue;
        if (!Array.isArray(row?.[6]) || row[6].length === 0 || (state !== 0 && state !== 1)) continue;
        for (const item of row[6]) {
          const id = Number(item?.[0]), count = Number(item?.[1]) || 0;
          // Abigail 2026-12-25: mail attachments are server-side unclaimed
          // stones/items -- claim them into the bag. Once in the client,
          // inventoryUseExclude + KVPV_ITEM_USE_GUARD keep upgrade stones
          // and choice boxes untouched. Name-based blanket block here
          // locked all mail claiming.
          let type = Number(W._et?.getTypeById?.(id));
          if (!Number.isFinite(type) || type <= 0) type = Math.trunc(id / 1e7);
          if (type in needed) needed[type] += type === 11 ? count : 1;
        }
      }
      // Fusion thresholds from client cfg (04-engine mailSafety):
      // bag 8 -> limit cfg 10012, bag 14 -> 10020, min free = cfg[2][0].
      const limitCfg = { 8: 10012, 14: 10020 };
      for (const type of [11, 5, 8, 14]) {
        if (!needed[type]) continue;
        const free = Number(bag.getBagLeftNumById(type));
        if (!Number.isFinite(free) || free < 0)
          return { reason: 'waiting_bag_slots', bagType: type, needed: needed[type], free: null };
        let threshold = null;
        if (limitCfg[type]) {
          const v = Number(W._ft?._gY?.ins?.getCfgById?.(limitCfg[type])?.[2]?.[0]);
          if (Number.isFinite(v)) threshold = v;
        }
        if (needed[type] > free || (threshold !== null && free <= threshold))
          return { reason: type === 11 ? 'animal_bag_space_insufficient' : 'fusion_bag_space_insufficient',
            bagType: type, needed: needed[type], free, threshold };
      }
      return null;
    }
    __esmLocal234 = mailClaimGuard;

    // Bounded receive retry: at most 3 sends per row signature per logic
    // day, backing off 30s then 120s. A stuck native getAttach flag (the
    // client only clears it in the getAwardAll reply handler, so a lost
    // reply wedges "Nhận nhanh" silently forever) is refreshed once via
    // c_reqEmailCount and, if rows are still unchanged ~90s later, cleared
    // once per attempt so the capped retry can actually run.
    const MAIL_MAX_ATTEMPTS = 3, MAIL_BACKOFF_MS = [30000, 120000], MAIL_STALE_CLEAR_MS = 90000;
    function mailBagLeft() {
      const bag = W._Ba?._Ic?._aQ?.ins, out = {};
      for (const type of [0, 1, 5, 8, 11, 14]) {
        try { const free = Number(bag?.getBagLeftNumById?.(type)); out[type] = Number.isFinite(free) && free >= 0 ? free : null; }
        catch { out[type] = null; }
      }
      return out;
    }
    function mailEnsure(T) {
      const day = logicDayKey(Date.now());
      if (T.attemptDay !== day) {
        T.attemptDay = day; T.attempts = T.pending?.phase === 'receive' ? Number(T.pending.attempt || 0) : 0; T.attemptSignature = T.pending?.before ?? null; T.nextRetryAt = 0;
        T.stale = null; T.excludedSignature = null;
        if (T.blocked?.phase === 'receive') T.blocked = null;
      }
      if (!Number.isFinite(T.attempts)) T.attempts = 0;
      if (!Number.isFinite(T.nextRetryAt)) T.nextRetryAt = 0;
      if (!('lastFailure' in T)) T.lastFailure = null;
      if (!Array.isArray(T.events)) T.events = [];
      return T;
    }
    function mailLog(T, event, detail, diag) {
      T.events.push({ at: Date.now(), event, detail }); if (T.events.length > 40) T.events.shift();
      if (diag) try { __getKVPV14()?.diagnostics?.record?.(new Error('mail_' + event + ':' + JSON.stringify(detail).slice(0, 300))); } catch { }
    }
    function mailFail(T, reason, state, outstanding, guard) {
      const now = Date.now(), m = mailModel();
      T.lastFailure = { at: now, reason, attempt: T.attempts, outstanding: outstanding ? [...outstanding] : [], getAttach: !!m?.getAttach, guard: guard ? { ...guard } : null, bagLeft: mailBagLeft() };
      T.nextRetryAt = T.attempts >= MAIL_MAX_ATTEMPTS ? 0 : now + (MAIL_BACKOFF_MS[Math.min(T.attempts, MAIL_BACKOFF_MS.length) - 1] ?? MAIL_BACKOFF_MS[0]);
      mailLog(T, 'receive_failure', { reason, attempt: T.attempts, outstanding: T.lastFailure.outstanding.length, getAttach: T.lastFailure.getAttach, nextRetryAt: T.nextRetryAt }, true);
      S.lastError = 'mail_' + reason;
      return T.lastFailure;
    }
    function mailRefreshOnce(T, rpc) {
      if (typeof rpc?.c_reqEmailCount !== 'function') return false;
      if (Date.now() - T.lastRefresh < 30000) return true; // a refresh just went out
      T.lastRefresh = Date.now();
      try { rpc.c_reqEmailCount(); return true; }
      catch (e) { S.lastError = String(e); mailLog(T, 'refresh_error', { error: String(e?.message || e) }); return false; }
    }
    // Returns true when the flag was cleared and the caller may proceed to
    // the capped-retry gate in the same tick.
    function mailStaleGetAttach(T, m, rpc, state) {
      const now = Date.now();
      if (!T.stale || T.stale.signature !== state.signature) {
        T.stale = { signature: state.signature, since: now, refreshed: mailRefreshOnce(T, rpc), clearedForAttempt: -1 };
        mailLog(T, 'stale_getAttach_watch', { claimIds: state.claimIds.length, refreshed: T.stale.refreshed });
        T.reason = 'mail_receive_already_pending_refreshing'; T.blocking = true; return false;
      }
      if (now - T.stale.since >= MAIL_STALE_CLEAR_MS && T.stale.clearedForAttempt !== T.attempts) {
        T.stale.clearedForAttempt = T.attempts; m.getAttach = false;
        mailLog(T, 'stale_getAttach_cleared', { claimIds: state.claimIds.length, attempt: T.attempts, stuckMs: now - T.stale.since }, true);
        T.reason = 'stale_getAttach_cleared'; return true;
      }
      T.reason = 'mail_receive_already_pending'; T.blocking = true; return false;
    }
    function mailWaitingReason() {
      if (!S.enabled) return 'waiting_module_disabled';
      if (!owned()) return 'waiting_not_owned';
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) return 'waiting_user_using_ui';
      if (__getKVPV2()?.beforeTask?.() === true) return 'waiting_priority_popup';
      if (!svipContext()) return 'waiting_unsafe_scene';
      return null;
    }

    function runMail() {
      const T = mailEnsure(S.mail), m = mailModel(), rpc = mailRpc(); T.blocking = false;
      if (T.pending) {
        const p = T.pending, state = mailState();
        if (p.phase === 'receive') {
          const outstanding = p.ids.filter(id => { const row = mailRows().find(item => String(item?.[0]) === id); const s = Number(row?.[5]); return row && (s === 0 || s === 1) && Array.isArray(row[6]) && row[6].length > 0; });
          if (!m?.getAttach && outstanding.length === 0) {
            T.claimed += p.ids.length; T.attempts = 0; T.attemptSignature = null; T.nextRetryAt = 0; T.stale = null;
            if (state.deleteIds.length) { T.pending = { phase: 'delete', at: Date.now(), before: state.signature, ids: state.deleteIds, sent: false }; T.reason = 'receive_acknowledged_deleting'; }
            else { T.pending = null; T.blocked = null; T.reason = 'receive_acknowledged_no_read_mail_to_delete'; S.confirmed++; }
            return;
          }
          // Server replied (client reply handler cleared getAttach) but the
          // rows are still claimable: a reject/no-op, not a slow ACK. Give
          // the row-state packet a short grace window, then fail with
          // backoff instead of resending blind every 30s forever.
          if (m?.getAttach) { p.sawGetAttach = true; p.clearedAt = 0; }
          else if (p.sawGetAttach && outstanding.length) {
            if (!p.clearedAt) p.clearedAt = Date.now();
            else if (Date.now() - p.clearedAt >= 3000) {
              T.blocked = { phase: 'receive', signature: p.before, at: p.at };
              mailFail(T, 'server_rejected_or_noop', state, outstanding, mailClaimGuard());
              T.pending = null; T.reason = T.attempts >= MAIL_MAX_ATTEMPTS ? 'mail_receive_retry_cap_exhausted' : 'mail_receive_server_rejected_backoff'; return;
            }
          }
        } else if (p.phase === 'delete') {
          if (p.sent !== true) {
            if (!p.ids?.length) { T.pending = null; T.reason = 'no_read_mail_to_delete'; return; }
            if (Date.now() - T.lastSend < 800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
            p.sent = true; p.at = Date.now(); T.lastSend = p.at; T.blocking = true; T.reason = 'waiting_mail_delete_ack'; S.sent++;
            try { const result = rpc.oneKeyDelete(); if (result === false) throw Error('native_mail_quick_delete_returned_false'); m.delEmail = true; }
            catch (e) { T.blocked = { phase: 'delete', signature: p.before, at: p.at }; T.pending = null; T.blocking = false; T.reason = 'mail_delete_send_error'; S.lastError = String(e); mailLog(T, 'delete_send_error', { error: String(e?.message || e) }); } return;
          }
          if (!m?.delEmail) { const remaining = mailRows().some(row => p.ids.includes(String(row?.[0]))); if (!remaining) { T.deleted += p.ids.length; T.pending = null; T.blocked = null; T.reason = 'delete_acknowledged'; S.confirmed++; return; } }
        }
        if (Date.now() - p.at > 30000) {
          T.blocked = { phase: p.phase, signature: p.before, at: p.at }; T.pending = null;
          if (p.phase === 'receive') {
            const outstanding = p.ids.filter(id => { const row = mailRows().find(item => String(item?.[0]) === id); const s = Number(row?.[5]); return row && (s === 0 || s === 1); });
            mailFail(T, 'ack_timeout', state, outstanding, mailClaimGuard());
            // Refresh once; if getAttach is still stuck and rows stay
            // unchanged ~90s from here, mailStaleGetAttach clears it once.
            if (m?.getAttach) {
              T.stale = { signature: state.signature, since: Date.now(), refreshed: mailRefreshOnce(T, rpc), clearedForAttempt: -1 };
              mailLog(T, 'stale_getAttach_watch', { claimIds: state.claimIds.length, refreshed: T.stale.refreshed, afterTimeout: true });
            }
            T.reason = T.attempts >= MAIL_MAX_ATTEMPTS ? 'mail_receive_retry_cap_exhausted' : 'mail_receive_ack_timeout_backoff';
          } else T.reason = 'ack_timeout_no_retry';
          return;
        }
        T.blocking = true; T.reason = p.phase === 'receive' ? 'waiting_mail_receive_ack' : 'waiting_mail_delete_ack'; return;
      }
      const state = mailState(); T.bagBlocked = null; T.excluded = state.excluded;
      if (state.excluded.length && T.excludedSignature !== state.signature) {
        T.excludedSignature = state.signature;
        mailLog(T, 'excluded_rows', { excluded: state.excluded.slice(0, 20) });
      }
      if (!state.available) { T.reason = !state.modelReady ? 'waiting_mail_model' : !state.rpcReady ? 'waiting_mail_rpc' : !state.hasMail ? 'no_mail' : 'waiting_mail_data'; return; }
      // Stale getAttach watch/clear runs BEFORE the waiting/guard gates so
      // a user-UI window or bag block cannot park the 90s clear forever.
      // Clearing never sends: the waiting gate below still blocks the send.
      if (state.claimIds.length && m.getAttach && !mailStaleGetAttach(T, m, rpc, state)) return;
      const waiting = mailWaitingReason(); if (waiting) { T.reason = waiting; return; }
      if (!state.loaded || state.rowCount === 0) { if (Date.now() - T.lastRefresh >= 30000 && typeof rpc?.c_reqEmailCount === 'function') { T.reason = mailRefreshOnce(T, rpc) ? 'refreshing_mail_list' : 'mail_refresh_error'; } else T.reason = 'waiting_mail_list'; return; }
      if (state.claimIds.length) {
        if (T.attemptSignature !== state.signature) { T.attemptSignature = state.signature; T.attempts = 0; T.nextRetryAt = 0; if (T.blocked?.phase === 'receive') T.blocked = null; }
        const guard = mailClaimGuard();
        T.bagBlocked = guard?.bagType ? { ...guard, at: Date.now(), action: 'deferred_no_inventory_cleanup' } : null;
        if (guard) { T.reason = guard.reason; return; }
        // Honor the blocked signature: same rows that already failed wait
        // out the backoff / cap instead of resending on the next tick.
        if ((T.blocked?.phase === 'receive' && T.blocked.signature === state.signature) || T.attempts > 0) {
          if (T.attempts >= MAIL_MAX_ATTEMPTS) { T.reason = 'mail_receive_retry_cap_exhausted'; return; }
          if (Date.now() < T.nextRetryAt) { T.reason = 'mail_receive_retry_backoff'; return; }
        }
        if (Date.now() - T.lastSend < 800) { T.reason = 'request_cooldown'; return; }
        T.attempts++; T.blocked = null; T.stale = null;
        T.pending = { phase: 'receive', ids: state.claimIds, before: state.signature, at: Date.now(), attempt: T.attempts, sawGetAttach: false, clearedAt: 0 }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_mail_receive_ack'; S.sent++;
        try { const result = rpc.getAwardAll(); if (result === false) throw Error('native_mail_quick_receive_returned_false'); m.getAttach = true; T.pending.sawGetAttach = true; }
        catch (e) {
          T.blocked = { phase: 'receive', signature: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false;
          mailFail(T, 'send_error:' + String(e?.message || e), state, state.claimIds, guard);
          T.reason = T.attempts >= MAIL_MAX_ATTEMPTS ? 'mail_receive_retry_cap_exhausted' : 'mail_receive_send_error';
        } return;
      }
      if (state.deleteIds.length) {
        if (T.blocked?.phase === 'delete' && T.blocked.signature === state.signature) { T.reason = 'ack_timeout_no_retry'; return; } if (T.blocked?.phase === 'delete') T.blocked = null;
        if (m.delEmail) { T.reason = 'mail_delete_already_pending'; T.blocking = true; return; }
        if (Date.now() - T.lastSend < 800) { T.reason = 'request_cooldown'; return; }
        T.pending = { phase: 'delete', ids: state.deleteIds, before: state.signature, at: Date.now(), sent: true }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_mail_delete_ack'; S.sent++;
        try { const result = rpc.oneKeyDelete(); if (result === false) throw Error('native_mail_quick_delete_returned_false'); m.delEmail = true; }
        catch (e) { T.blocked = { phase: 'delete', signature: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'mail_delete_send_error'; S.lastError = String(e); mailLog(T, 'delete_send_error', { error: String(e?.message || e) }); } return;
      }
      if (state.truncated) {
        // emlUuidData > emlDataShow: client display cap hid rows, so
        // "clear" would be false. Fetch remaining batches (bounded
        // refresh) and stay actionable/unknown until rows catch up.
        T.reason = mailRefreshOnce(T, rpc) ? 'fetching_remaining_mail_batches' : 'mail_rows_truncated_unknown';
        T.blocking = true; return;
      }
      T.reason = state.excluded.length ? 'no_claimable_mail_excluded_' + state.excluded[0].reason : 'no_claimable_or_read_mail';
    }
    __esmLocal235 = runMail;


    // Character progression: Tiên Thể and Tiên Đơn.
    /* ---- Tu luyện: Tiên Thể, Tiên Đan, hồn khí, rune, biến thân ---- */
    function tienTheState() {
      const model = W._Ba?._wAt?._bAt?.inst, rpc = W._Ba?._wAt?._XEn?.inst;
      const names = model?._KIn, data = model?._ref?.[0];
      if (!Array.isArray(names) || !Array.isArray(data) || typeof rpc?.rfSoul !== 'function') return { ready: false, reason: 'waiting_model' };
      const copper = Number(W._Ba?._rJ?._O$?.ins?.copper);
      if (!Number.isFinite(copper) || copper < 0) return { ready: false, reason: 'waiting_gold_data' };
      const rows = [];
      for (let i = 0; i < names.length; i++)try {
        if (model.ckOpById(i, false) !== true || model.ckIsFitCd(i) !== true || model.ckCanTrByLv(i) !== true) continue;
        const cost = Number(model._n$n?.[i]);
        if (!Number.isFinite(cost) || cost <= 0 || cost > copper) continue;
        const rank = Number(model.getInfoById?.(i)), level = Number(model.getNwLvById?.(i));
        if (!Number.isFinite(rank) || !Number.isFinite(level) || model.ckCanTrById(i) !== true) continue;
        rows.push({ index: i, name: String(names[i]), rank, level, cost });
      } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      rows.sort(__captureESMFunction((__esmLocal240 = ((a, b) => a.rank - b.rank || a.level - b.level || a.cost - b.cost || a.index - b.index)), ""));
      const signature = JSON.stringify(data.map(__captureESMFunction((__esmLocal241 = (row => [row?.[0], row?.[1]])), "")));
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : copper === 0 ? 'waiting_gold' : 'no_eligible_line', choice: rows[0] ?? null, copper, signature };
    }
    __esmLocal239 = tienTheState;

    function runTienThe() {
      const T = S.tienThe; T.blocking = false;
      if (!S.enabled || !api.isActive(20)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = tienTheState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = tienTheState();
      if (T.blocked) {
        if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; }
        T.blocked = null;
      }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._wAt._XEn.inst.rfSoul(p.choice.index); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal242 = runTienThe;

    function tienDanState() {
      const model = W._Ba?.n_xD?._pVt?.ins, cfg = W._ft?._fZ?.ins, rpc = W._Ba?.n_xD?._KDt?.ins;
      if (!Array.isArray(cfg?.sIds) || typeof cfg?.getIdsBySId !== 'function' ||
        typeof model?.getUseCountBySId !== 'function' || typeof model?.getItemCountById !== 'function' ||
        typeof model?.getUseCountById !== 'function' || typeof model?.getLmt !== 'function' ||
        typeof model?.getLmtByVipLv !== 'function' || typeof rpc?.oneKUseXD !== 'function') return { ready: false, reason: 'waiting_model' };
      const dailyLimit = Number(model.getLmtByVipLv());
      const groups = cfg.sIds.map(__captureESMFunction((__esmLocal244 = (sid => {
        const ids = cfg.getIdsBySId(sid) || [];
        const used = Number(model.getUseCountBySId(sid)) || 0;
        const rows = ids.map(__captureESMFunction((__esmLocal245 = (id => ({
          id: Number(id), owned: Number(model.getItemCountById(id)) || 0,
          used: Number(model.getUseCountById(id)) || 0, limit: Number(model.getLmt(id)) || 0
        }))), ""));
        return { sid: Number(sid), used, dailyLimit, rows };
      })), ""));
      const signature = JSON.stringify(groups);
      let choice = null;
      for (const group of groups) {
        if (!Number.isSafeInteger(group.sid) || group.used >= dailyLimit) continue;
        const totalLimit = group.rows.reduce(__captureESMFunction((__esmLocal246 = ((sum, row) => sum + row.limit)), ""), 0);
        const totalUsed = group.rows.reduce(__captureESMFunction((__esmLocal247 = ((sum, row) => sum + row.used)), ""), 0);
        if (totalLimit > 0 && totalUsed / totalLimit >= 1) continue;
        const available = group.rows.filter(__captureESMFunction((__esmLocal248 = (row => row.owned > 0 && row.used < row.limit)), ""));
        if (available.length) { choice = { sid: group.sid, available: available.map(__captureESMFunction((__esmLocal249 = (row => row.id)), "")), dailyUsed: group.used, dailyLimit }; break; }
      }
      return { ready: !!choice, reason: choice ? 'ready' : 'no_usable_pill', choice, signature, groups };
    }
    __esmLocal243 = tienDanState;

    function runTienDan() {
      const T = S.tienDan; T.blocking = false;
      if (!S.enabled || !api.isActive(167)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = tienDanState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = tienDanState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba.n_xD._KDt.ins.oneKUseXD(p.choice.sid); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal250 = runTienDan;

    // Soul-line progression across weapon, cloak, wing, and appearance systems.
    function weaponSoulState() {
      const model = W._Ba?._M4?._HJ?.inst, cfg = W._ft?._r$?.ins, rpc = W._Ba?._M4?._j6t?.inst;
      const bag = W._Ba?._Ic?._aQ?.ins, actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
      if (typeof model?.getFhunLstByType !== 'function' || typeof cfg?.getFuhunCfgByTypeAndLev !== 'function' ||
        typeof bag?.getItemCountById !== 'function' || typeof rpc?.refLv !== 'function' || !Number.isFinite(actorLevel))
        return { ready: false, reason: 'waiting_model' };
      const rows = [];
      for (let type = 0; type < 4; type++) {
        const current = model.getFhunLstByType(type), level = Number(current?.[1] ?? 0);
        if (!Number.isSafeInteger(level) || level < 0) continue;
        const row = cfg.getFuhunCfgByTypeAndLev(type, level), next = cfg.getFuhunCfgByTypeAndLev(type, level + 1);
        const item = Number(row?.[2]?.[0]), need = Number(row?.[2]?.[1]), have = Number(bag.getItemCountById(item)), requiredLevel = Number(row?.[3]);
        if (!row || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 ||
          !Number.isFinite(have) || have < need || !Number.isFinite(requiredLevel) || requiredLevel > actorLevel) continue;
        rows.push({ type, level, item, need, have, requiredLevel });
      }
      const signature = JSON.stringify([actorLevel, Array.from({ length: 4 }, __captureESMFunction((__esmLocal252 = ((_, type) => {
        const current = model.getFhunLstByType(type), level = Number(current?.[1] ?? 0);
        const row = Number.isSafeInteger(level) && level >= 0 ? cfg.getFuhunCfgByTypeAndLev(type, level) : null;
        const item = Number(row?.[2]?.[0]);
        return [type, level, item, Number.isSafeInteger(item) && item > 0 ? Number(bag.getItemCountById(item)) : null];
      })), ""))]);
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : 'no_eligible_soul_line', choice: rows[0] ?? null, signature };
    }
    __esmLocal251 = weaponSoulState;

    function runWeaponSoul() {
      const T = S.weaponSoul; T.blocking = false;
      if (!S.enabled || !api.isActive(27)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = weaponSoulState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = weaponSoulState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._M4._j6t.inst.refLv([p.choice.type, 0]); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal253 = runWeaponSoul;

    function cloakSoulState() {
      const model = W._Ba?._JJ?._QJ?.inst, cfg = W._ft?._o$?.ins, rpc = W._Ba?._JJ?._Oun?.inst;
      const bag = W._Ba?._Ic?._aQ?.ins, actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
      if (typeof model?.getFhunLstByType !== 'function' || typeof cfg?.getFuhunCfgByTypeAndLev !== 'function' ||
        typeof bag?.getItemCountById !== 'function' || typeof rpc?.refLv !== 'function' || !Number.isFinite(actorLevel))
        return { ready: false, reason: 'waiting_model' };
      const rows = [];
      for (let type = 0; type < 4; type++) {
        const current = model.getFhunLstByType(type), level = Number(current?.[1] ?? 0);
        if (!Number.isSafeInteger(level) || level < 0) continue;
        const row = cfg.getFuhunCfgByTypeAndLev(type, level), next = cfg.getFuhunCfgByTypeAndLev(type, level + 1);
        const item = Number(row?.[2]?.[0]), need = Number(row?.[2]?.[1]), have = Number(bag.getItemCountById(item)), requiredLevel = Number(row?.[3]);
        if (!row || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 ||
          !Number.isFinite(have) || have < need || !Number.isFinite(requiredLevel) || requiredLevel > actorLevel) continue;
        rows.push({ type, level, item, need, have, requiredLevel });
      }
      const signature = JSON.stringify([actorLevel, Array.from({ length: 4 }, __captureESMFunction((__esmLocal255 = ((_, type) => {
        const current = model.getFhunLstByType(type), level = Number(current?.[1] ?? 0);
        const row = Number.isSafeInteger(level) && level >= 0 ? cfg.getFuhunCfgByTypeAndLev(type, level) : null;
        const item = Number(row?.[2]?.[0]);
        return [type, level, item, Number.isSafeInteger(item) && item > 0 ? Number(bag.getItemCountById(item)) : null];
      })), ""))]);
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : 'no_eligible_soul_line', choice: rows[0] ?? null, signature };
    }
    __esmLocal254 = cloakSoulState;

    function runCloakSoul() {
      const T = S.cloakSoul; T.blocking = false;
      if (!S.enabled || !api.isActive(646)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = cloakSoulState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = cloakSoulState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._JJ._Oun.inst.refLv([p.choice.type, 0]); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal256 = runCloakSoul;

    function wingSoulState() {
      const model = W._Ba?._RJ?._DJ?.ins, cfg = W._ft?._PZ?.ins, rpc = W._Ba?._RJ?._R6t?.ins;
      const bag = W._Ba?._Ic?._aQ?.ins, actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
      if (typeof model?.getFuhunLsByType !== 'function' || typeof cfg?.getFuhunCfgByTypeAndLev !== 'function' ||
        typeof bag?.getItemCountById !== 'function' || typeof rpc?.refineLev !== 'function' || !Number.isFinite(actorLevel))
        return { ready: false, reason: 'waiting_model' };
      const rows = [];
      for (let type = 0; type < 4; type++) {
        const current = model.getFuhunLsByType(type), level = Number(current?.[1] ?? 0);
        if (!Number.isSafeInteger(level) || level < 0) continue;
        const row = cfg.getFuhunCfgByTypeAndLev(type, level), next = cfg.getFuhunCfgByTypeAndLev(type, level + 1);
        const item = Number(row?.[2]?.[0]), need = Number(row?.[2]?.[1]), have = Number(bag.getItemCountById(item)), requiredLevel = Number(row?.[3]);
        if (!row || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 ||
          !Number.isFinite(have) || have < need || !Number.isFinite(requiredLevel) || requiredLevel > actorLevel) continue;
        rows.push({ type, level, item, need, have, requiredLevel });
      }
      const signature = JSON.stringify([actorLevel, Array.from({ length: 4 }, __captureESMFunction((__esmLocal258 = ((_, type) => {
        const current = model.getFuhunLsByType(type), level = Number(current?.[1] ?? 0);
        const row = Number.isSafeInteger(level) && level >= 0 ? cfg.getFuhunCfgByTypeAndLev(type, level) : null;
        const item = Number(row?.[2]?.[0]);
        return [type, level, item, Number.isSafeInteger(item) && item > 0 ? Number(bag.getItemCountById(item)) : null];
      })), ""))]);
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : 'no_eligible_soul_line', choice: rows[0] ?? null, signature };
    }
    __esmLocal257 = wingSoulState;

    function runWingSoul() {
      const T = S.wingSoul; T.blocking = false;
      if (!S.enabled || !api.isActive(33)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = wingSoulState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = wingSoulState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._RJ._R6t.ins.refineLev([p.choice.type, 0]); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal259 = runWingSoul;

    // Rune, appearance, and transformation red-dot upgrades.
    function appearanceSoulSpec(kind) {
      if (kind === 'fashion') return {
        state: S.fashionSoul, redId: 148, model: W._Ba?._KJ?._qJ?.inst, rows: W._Ba?._KJ?._qJ?.inst?.fashInfo?.[7],
        cfg: W._ft?._Hqt?.ins, rpc: W._Ba?._KJ?._Ejt?.inst, method: 'addFashRefine'
      };
      return {
        state: S.armSoul, redId: 155, model: W._Ba?._UJ?._XJ?.ins, rows: W._Ba?._UJ?._XJ?.ins?.handInfo?.[7],
        cfg: W._ft?._IKt?.ins, rpc: W._Ba?._UJ?._Ujt?.ins, method: 'addHandRefine'
      };
    }
    __esmLocal260 = appearanceSoulSpec;

    function appearanceSoulState(kind) {
      const d = appearanceSoulSpec(kind), bag = W._Ba?._Ic?._aQ?.ins, actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
      if (!Array.isArray(d.rows) || typeof d.cfg?.getCfgByTypeAndLv !== 'function' ||
        typeof bag?.getItemCountById !== 'function' || typeof d.rpc?.[d.method] !== 'function' || !Number.isFinite(actorLevel))
        return { ready: false, reason: 'waiting_model' };
      const rows = [];
      for (let type = 0; type < 4; type++) {
        const current = d.rows.find(__captureESMFunction((__esmLocal262 = (row => Number(row?.[0]) === type)), "")), level = Number(current?.[1] ?? 0);
        if (!Number.isSafeInteger(level) || level < 0) continue;
        const row = d.cfg.getCfgByTypeAndLv(type, level), next = d.cfg.getCfgByTypeAndLv(type, level + 1);
        const item = Number(row?.[2]?.[0]), need = Number(row?.[2]?.[1]), have = Number(bag.getItemCountById(item)), requiredLevel = Number(row?.[3]);
        if (!row || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 ||
          !Number.isFinite(have) || have < need || !Number.isFinite(requiredLevel) || requiredLevel > actorLevel) continue;
        rows.push({ type, level, item, need, have, requiredLevel });
      }
      const signature = JSON.stringify([actorLevel, Array.from({ length: 4 }, __captureESMFunction((__esmLocal263 = ((_, type) => {
        const current = d.rows.find(__captureESMFunction((__esmLocal264 = (row => Number(row?.[0]) === type)), "")), level = Number(current?.[1] ?? 0);
        const row = Number.isSafeInteger(level) && level >= 0 ? d.cfg.getCfgByTypeAndLv(type, level) : null;
        const item = Number(row?.[2]?.[0]);
        return [type, level, item, Number.isSafeInteger(item) && item > 0 ? Number(bag.getItemCountById(item)) : null];
      })), ""))]);
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : 'no_eligible_soul_line', choice: rows[0] ?? null, signature };
    }
    __esmLocal261 = appearanceSoulState;

    function runAppearanceSoul(kind, allowFallback = true) {
      const d = appearanceSoulSpec(kind), T = d.state; T.blocking = false;
      if (!S.enabled || !api.isActive(d.redId)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = appearanceSoulState(kind);
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = appearanceSoulState(kind);
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) {
        const other = kind === 'fashion' ? 'arm' : 'fashion', otherRedId = other === 'fashion' ? 148 : 155;
        if (allowFallback && api.isActive(otherRedId) && appearanceSoulState(other).ready) return runAppearanceSoul(other, false);
        T.reason = p.reason; return;
      }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now(), choice: p.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { d.rpc[d.method]([p.choice.type, 0]); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal265 = runAppearanceSoul;

    function runeResolveState() {
      const model = W._Ba?._QV?._Bri?.ins, rpc = W._Ba?._QV?._Wri?.ins;
      const bag = W._Ba?._Ic?._aQ?.ins, items = bag?.getItemsByBagType?.(5);
      const cfg = W._ft?._CY?.ins;
      if (!Array.isArray(items) || !Array.isArray(model?.rflags) ||
        typeof rpc?.resolveRune !== 'function' || typeof W._et?.getQltyById !== 'function' ||
        typeof W._et?.getStnTypeById !== 'function' || !Number.isFinite(Number(cfg?.resolveRuneSubTypeId)))
        return { ready: false, reason: 'waiting_model' };
      const selected = new Set(model.rflags.map(Number));
      const rows = [];
      for (const row of items) {
        if (!Array.isArray(row) || !Number.isSafeInteger(Number(row[0])) || !Number.isSafeInteger(Number(row[2]))) continue;
        const id = Number(row[0]), uid = Number(row[2]), count = Number(row[1]) || 0;
        if (uid <= 0 || count <= 0) continue;
        const subtype = W._et.getStnTypeById(id), quality = Number(W._et.getQltyById(id));
        const eligible = subtype === cfg.resolveRuneSubTypeId || selected.has(quality - 1);
        if (!eligible) continue;
        // The native UI asks for confirmation before resolving these protected runes.
        if (subtype >= 90 || model.getIsSGodById?.(id, 2) === true || model.getIsSGodById?.(id, 1) === true) continue;
        rows.push([uid, count, id]);
      }
      const signature = JSON.stringify(items.map(__captureESMFunction((__esmLocal267 = (row => Array.isArray(row) ? [row[0], row[1], row[2], row[3]] : row)), "")));
      return { ready: rows.length > 0, reason: rows.length ? 'ready' : 'no_safe_runes', rows, signature };
    }
    __esmLocal266 = runeResolveState;

    function runRuneResolve() {
      const T = S.runeResolve; T.blocking = false;
      if (!S.enabled || !api.isActive(63)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = runeResolveState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; S.confirmed++; T.reason = 'server_acknowledged'; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; }
        return;
      }
      const p = runeResolveState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      const request = p.rows.map(__captureESMFunction((__esmLocal269 = (([uid, count]) => [uid, count])), ""));
      T.pending = { before: p.signature, at: Date.now(), items: p.rows.map(__captureESMFunction((__esmLocal270 = (row => row[2])), "")) }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._QV._Wri.ins.resolveRune(request); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal268 = runRuneResolve;

    function transformState(kind, redId) {
      const model = W._Ba?._s3?._ZJ?.ins, feed = model?.feed, cfg = W._ft?._Tyt?.ins,
        magic = W._ft?._YZ?.ins, rpc = W._Ba?._s3?._Kyt?.ins, bag = W._Ba?._Ic?._aQ?.ins;
      if (kind === 'thunder') {
        const thunder = W._Ba?._s3?._ZJ?.ins, thunderRpc = W._Ba?._s3?._Kyt?.ins,
          equipCfg = W._ft?._t$?.ins, levelCfg = W._ft?._JZ?.ins;
        if (typeof thunder?.getEquipPosTypeLv !== 'function' || typeof thunder?.equipCanUp !== 'function' ||
          !Array.isArray(equipCfg?.equipIds) || typeof levelCfg?.getCfgInfo !== 'function' ||
          typeof thunderRpc?.ThunderEquipUpgrade !== 'function' || typeof bag?.getItemCountById !== 'function')
          return { ready: false, reason: 'waiting_thunder_model' };
        const signatureRows = [], candidates = [];
        for (const rawId of equipCfg.equipIds) {
          const id = Number(rawId); if (!Number.isSafeInteger(id) || id <= 0) continue;
          for (let pos = 1; pos <= 5; pos++) {
            const level = Number(thunder.getEquipPosTypeLv(id, pos)), row = levelCfg.getCfgInfo(id, pos, level), cost = row?.[4],
              item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number.isSafeInteger(item) && item > 0 ? Number(bag.getItemCountById(item)) : null;
            signatureRows.push([id, pos, level, item, have]);
            if (Number.isSafeInteger(level) && level >= 0 && row && levelCfg.getCfgInfo(id, pos, level + 1) &&
              Number.isSafeInteger(item) && item > 0 && Number.isSafeInteger(need) && need > 0 && Number.isFinite(have) && have >= need &&
              thunder.equipCanUp(id, pos) === pos) candidates.push({ id, pos, level, item, need, have });
          }
        }
        const choice = candidates[0] ?? null;
        return { ready: api.isActive(238) && !!choice, reason: 'no_eligible_thunder_level', signature: JSON.stringify(signatureRows), choice };
      }
      if (!Array.isArray(feed) || typeof rpc?.onTransformingUpgradeReq !== 'function' ||
        typeof bag?.getItemCountById !== 'function') return { ready: false, reason: 'waiting_model' };
      if (kind === 'level') {
        const level = Number(feed[0]), row = cfg?.getFeedCfgByLv?.(level), next = cfg?.getFeedCfgByLv?.(level + 1), cost = row?.[2];
        const item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
        const signature = JSON.stringify([level, Number(feed[1]), item, have]);
        return {
          ready: api.isActive(234) && Number.isSafeInteger(level) && level >= 0 && !!row && !!next &&
            Number.isSafeInteger(item) && item > 0 && Number.isSafeInteger(need) && need > 0 && have >= need,
          reason: 'no_transform_level_materials', signature, level, item, need, have
        };
      }
      if (kind === 'skill') {
        const rows = Array.isArray(feed[3]) ? feed[3] : [], tableCfg = W._ft?._Tyt?.ins, normalize = W._et?._KQ;
        const choices = [];
        for (const row of rows) {
          const id = Number(row?.[0]), level = Number(row?.[1]), count = Number(row?.[2]);
          const table = typeof normalize === 'function' ? tableCfg?.getLvTableBySkillId?.(normalize(id)) : null;
          if (Number.isSafeInteger(id) && id > 0 && Number.isSafeInteger(level) && level >= 0 && count > 0 && table?.[level + 1])
            choices.push({ id, level, count });
        }
        const choice = choices[0] ?? null, signature = JSON.stringify(rows.map(__captureESMFunction((__esmLocal272 = (r => [r?.[0], r?.[1], r?.[2]])), "")));
        return { ready: api.isActive(235) && !!choice, reason: 'no_transform_skill_upgrade', signature, choice };
      }
      const typeByRed = { 230: 4, 231: 3, 232: 5, 233: 6 }, type = typeByRed[redId];
      const rows = magic?.getSkinCfgByType?.(type), owned = model.huanhuaList?.() ?? {};
      if (!Array.isArray(rows) || typeof magic?.getHuanhuaCfgByIdAndLev !== 'function' ||
        typeof model.checkCondition !== 'function' || typeof rpc.RiseTransformingMagicShow !== 'function')
        return { ready: false, reason: 'waiting_illusion_model' };
      for (const skin of rows) {
        const id = Number(skin?.[0]); if (!Number.isSafeInteger(id) || id <= 0) continue;
        const entry = owned[id], level = Number(entry?.[1] ?? 0), current = magic.getHuanhuaCfgByIdAndLev(id, level), next = magic.getHuanhuaCfgByIdAndLev(id, level + 1);
        const cost = current?.[6], item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
        if (!current || !next || !Array.isArray(cost) || !model.checkCondition(current[7]) ||
          !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need) continue;
        const limit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
        if (!Number.isFinite(limit) || !Number.isFinite(svip) || svip < limit) continue;
        const signature = JSON.stringify([id, level, item, have]);
        return { ready: api.isActive(redId), reason: 'no_transform_illusion_materials', signature, id, level, item, need, have };
      }
      return { ready: false, reason: 'no_transform_illusion_candidate' };
    }
    __esmLocal271 = transformState;

    function runTransform() {
      const T = S.transform; T.blocking = false;
      if (!S.enabled || !safeContext()) { T.reason = 'waiting_safe_context'; return; }
      const read = __captureESMFunction((__esmLocal274 = (p => transformState(p.kind, p.redId))), "read");
      if (T.pending) {
        const after = read(T.pending);
        if (after.signature && after.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.blocking = false; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 30000) { T.blocked = { kind: T.pending.kind, redId: T.pending.redId, before: T.pending.before }; T.pending = null; T.blocking = false; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (T.blocked) { const after = read(T.blocked); if (!after.signature || after.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      const candidates = [{ kind: 'thunder', redId: 238 }, { kind: 'level', redId: 234 }, ...([230, 231, 232, 233].map(__captureESMFunction((__esmLocal275 = (redId => ({ kind: 'illusion', redId }))), ""))), { kind: 'skill', redId: 235 }];
      let task = null, state = null;
      for (const candidate of candidates) { const probe = transformState(candidate.kind, candidate.redId); if (probe.ready) { task = candidate; state = probe; break; } }
      if (!task) { T.reason = 'no_eligible_transform_red_dot'; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { ...task, before: state.signature, level: state.level, choice: state.choice, at: Date.now() };
      T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      const rpc = W._Ba._s3._Kyt.ins;
      try {
        if (task.kind === 'thunder') rpc.ThunderEquipUpgrade(state.choice.id, state.choice.pos);
        else if (task.kind === 'level') rpc.onTransformingUpgradeReq(0);
        else if (task.kind === 'skill') rpc.onTransformingUpgradeReq(1, state.choice.id);
        else { W._Ba._s3._ZJ.ins._huanhuaActId = state.id; rpc.RiseTransformingMagicShow(state.id); }
      } catch (e) { T.blocked = { kind: task.kind, redId: task.redId, before: state.signature }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal273 = runTransform;

    // Thú Cưỡi actions; Linh Thú blessing/rank actions are handled separately below.
    /* ---- Ngự Thú / Linh Thú ---- */
    function mountState(redId) {
      const m = W._Ba?._YJ?._WJ?.ins, bag = W._Ba?._Ic?._aQ?.ins, rankCfg = W._ft?._lDt?.ins;
      if (!m || typeof bag?.getItemCountById !== 'function') return { ready: false, reason: 'waiting_mount_model' };
      const numericRows = __captureESMFunction((__esmLocal277 = (rows => JSON.stringify(Array.isArray(rows) ? rows.map(__captureESMFunction((__esmLocal278 = (r => Array.isArray(r) ? r.slice(0, 4) : r)), "")) : rows))), "numericRows");
      if (redId === 12) {
        const rank = m.rank, level = Number(rank?.[0]), cur = rankCfg?.getPetRankCfgBySt?.(level), next = rankCfg?.getPetRankCfgBySt?.(level + 1);
        const cost = cur?.[2], item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
        const eligible = api.isActive(12) || have >= need;
        const signature = JSON.stringify([rank?.[0], rank?.[1], rank?.[4], item, have]);
        return {
          ready: eligible && Array.isArray(rank) && Number.isSafeInteger(level) && level >= 0 && !!cur && !!next &&
            Number.isSafeInteger(item) && item > 0 && Number.isSafeInteger(need) && need > 0 && have >= need &&
            typeof W._Ba?._YJ?._bgt?.ins?.rankRide === 'function', reason: have < need ? 'no_single_blessing_material' : 'no_blessing_upgrade', signature, choice: { item, need, have }
        };
      }
      if (redId === 13) {
        const rows = m.refine?.[0], cfg = W._ft?._vqt?.ins, choices = [];
        if (!Array.isArray(rows) || typeof cfg?.getCfgByTypeAndLv !== 'function') return { ready: false, reason: 'waiting_mount_cultivation_data' };
        for (let type = 0; type < 4; type++) {
          const level = Number(rows.find(__captureESMFunction((__esmLocal279 = (r => Number(r?.[0]) === type)), ""))?.[1] ?? 0), cur = cfg.getCfgByTypeAndLv(type, level), next = cfg.getCfgByTypeAndLv(type, level + 1), cost = cur?.[2];
          const item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item)), actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
          if (!cur || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need ||
            !Number.isFinite(actorLevel) || Number(cur?.[3]) > actorLevel || level === Number(cfg.getMaxLvByLv?.(type, level))) continue;
          choices.push({ type, level, item, need, have });
        }
        const choice = choices[0] ?? null;
        return {
          ready: api.isActive(13) && !!choice, reason: choice ? 'ready' : 'no_mount_cultivation_materials', choice,
          signature: numericRows(rows)
        };
      }
      const rpc = W._Ba?._YJ?._bgt?.ins;
      if (redId === 8) {
        const cfg = W._ft?._HZ?.ins, ids = cfg?.getShowIds?.() ?? [], choices = [];
        if (!Array.isArray(ids) || typeof cfg?.getCfgByIdAndLv !== 'function' || typeof m.getShowInfoById !== 'function' || typeof m._bqt !== 'function' || typeof rpc?.magicLev !== 'function') return { ready: false, reason: 'waiting_mount_illusion_model' };
        for (const raw of ids) {
          const id = Number(raw), entry = m.getShowInfoById(id), level = Number(entry?.[1]);
          if (!Number.isSafeInteger(id) || id <= 0 || !entry || !Number.isSafeInteger(level) || level < 1) continue;
          const cur = cfg.getCfgByIdAndLv(id, level), next = cfg.getCfgByIdAndLv(id, level + 1), cost = cur && m._bqt(cur, 2), item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
          const limit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
          if (!cur || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need ||
            !Number.isFinite(limit) || !Number.isFinite(svip) || svip < limit) continue;
          choices.push({ id, level, item, need, have });
        }
        const choice = choices[0] ?? null;
        return {
          ready: api.isActive(8) && !!choice, reason: choice ? 'ready' : 'no_mount_illusion_upgrade', choice,
          signature: JSON.stringify(ids.map(__captureESMFunction((__esmLocal280 = (id => { const e = m.getShowInfoById(Number(id)); return [Number(id), e?.[1], e?.[2], e?.[3]]; })), "")))
        };
      }
      const formationType = { 105: 3, 106: 4, 107: 5 }[redId], cfg = W._ft?._RZ?.ins, list = m.huanhuaList;
      if (formationType === undefined || !cfg || !list || typeof cfg.getSkinCfgByType !== 'function' ||
        typeof cfg.getHuanhuaCfgByIdAndLev !== 'function' || typeof m._Hyt !== 'function' || typeof m._bqt !== 'function' || typeof rpc?.magicLev !== 'function')
        return { ready: false, reason: 'waiting_mount_formation_model' };
      const skins = cfg.getSkinCfgByType(formationType), choices = [];
      for (const skin of Array.isArray(skins) ? skins : []) {
        const id = Number(skin?.[0]), entry = list.get?.(id), level = Number(entry?.[1]);
        if (!Number.isSafeInteger(id) || id <= 0 || !entry || !Number.isSafeInteger(level) || level < 1 || ![true, 1].includes(entry[2])) continue;
        const cur = cfg.getHuanhuaCfgByIdAndLev(id, level), next = cfg.getHuanhuaCfgByIdAndLev(id, level + 1), cost = cur && m._bqt(cur, 2), item = Number(cost?.[0]), need = Number(cost?.[1]);
        const have = Number(bag.getItemCountById(item)), limit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
        if (!cur || !next || m._Hyt(id, level, entry[2], entry[3]) !== true || !Number.isSafeInteger(item) || item <= 0 ||
          !Number.isSafeInteger(need) || need <= 0 || have < need || !Number.isFinite(limit) || !Number.isFinite(svip) || svip < limit) continue;
        choices.push({ id, level, item, need, have });
      }
      const choice = choices[0] ?? null;
      return {
        ready: api.isActive(redId) && !!choice, reason: choice ? 'ready' : 'no_active_mount_formation_upgrade', choice,
        signature: JSON.stringify((Array.isArray(skins) ? skins : []).map(__captureESMFunction((__esmLocal281 = (s => { const e = list.get?.(Number(s?.[0])); return [Number(s?.[0]), e?.[1], e?.[2], e?.[3]]; })), "")))
      };
    }
    __esmLocal276 = mountState;

    function runMount(redId) {
      const T = S.mount; T.blocking = false;
      const context = __captureESMFunction((__esmLocal283 = (() => S.enabled && owned() && blessingContext() && Date.now() >= Number(W.__KVPV_USER_UI_UNTIL || 0) && __getKVPV2()?.beforeTask?.() !== true)), "context");
      if (T.pending) {
        const after = mountState(T.pending.redId);
        if (after.signature && after.signature !== T.pending.before) { const doneId = T.pending.redId; T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; if (doneId === 12 && !mountState(12).ready) restoreBulkBless(T); return; }
        if (Date.now() - T.pending.at > 30000) { const doneId = T.pending.redId; T.blocked = { redId: doneId, before: T.pending.before }; T.pending = null; T.reason = 'ack_timeout_no_retry'; if (doneId === 12) restoreBulkBless(T); }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!context()) { if (T.bulkBless && !T.pending) restoreBulkBless(T); T.reason = 'waiting_safe_context'; return; }
      if (!api.isActive(redId) && redId !== 12) { T.reason = 'red_dot_clear'; return; }
      const state = mountState(redId);
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { if (redId === 12) restoreBulkBless(T); T.reason = state.reason || 'no_eligible_mount_action'; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { redId, before: state.signature, choice: state.choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try {
        const rpc = W._Ba?._YJ?._bgt?.ins;
        if (redId === 12) { disableBulkBless(T, W._Ba._YJ._WJ.ins, 'bollZiDong'); rpc.rankRide(); }
        else if (redId === 13) rpc.riseRideRefine([state.choice.type, 0]);
        else if (redId === 8) { W._Ba._YJ._WJ.ins.huanhuaActId = state.choice.id; rpc.magicLev(state.choice.id); }
        else { W._Ba._YJ._WJ.ins.huanhuaActId = state.choice.id; rpc.magicLev(state.choice.id); }
      } catch (e) { T.blocked = { redId, before: state.signature }; T.pending = null; T.blocking = false; if (redId === 12) restoreBulkBless(T); T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal282 = runMount;

    // Set the native bulk-bless flag to FALSE before calling rankRide()/rankPet().
    // When the flag is TRUE, the game client auto-buys missing upgrade stones with KNB.
    // We force it FALSE so the native RPC only consumes materials already owned and
    // never spends premium currency. The previous value is saved so it can be restored
    // after the single-click RPC completes.
    function disableBulkBless(state, model, flag) {
      if (!state || !model || !flag) return;
      if (state.bulkBless && state.bulkBless.model === model && state.bulkBless.flag === flag) return;
      state.bulkBless = { model, flag, previous: model[flag] };
      try { model[flag] = false; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
    }
    __esmLocal284 = disableBulkBless;

    function restoreBulkBless(state) {
      const bulk = state?.bulkBless; if (!bulk) return;
      try { if (bulk.model && typeof bulk.model === 'object') bulk.model[bulk.flag] = bulk.previous; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      state.bulkBless = null;
    }
    __esmLocal285 = restoreBulkBless;

    // Linh Thú red-dot ownership and native blessing/rank flow.
    function linhThuState(redId) {
      const m = W._Ba?._OJ?._GJ?.inst, bag = W._Ba?._Ic?._aQ?.ins, rpc = W._Ba?._OJ?._VBn?.inst;
      if (!m || typeof bag?.getItemCountById !== 'function' || !rpc) return { ready: false, reason: 'waiting_linh_thu_model' };
      if (redId === 3) {
        const level = Number(m._star), cfg = W._ft?._nqt?.ins, cur = cfg?.getPetRankCfgBySt?.(level), next = cfg?.getPetRankCfgBySt?.(level + 1);
        const cost = cur?.[2], item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
        const eligible = api.isActive(3) || have >= need;
        return {
          ready: eligible && Number.isSafeInteger(level) && level >= 0 && !!cur && !!next && Number.isSafeInteger(item) && item > 0 &&
            Number.isSafeInteger(need) && need > 0 && have >= need && typeof rpc.rankPet === 'function', reason: have < need ? 'no_single_blessing_material' : 'no_linh_thu_rank_upgrade',
          signature: JSON.stringify([m._star, m._bless, m.rank?.[0], m.rank?.[1], item, have]), choice: { item, need, have }
        };
      }
      if (redId === 5) {
        const rows = m._ref?.[0], cfg = W._ft?._UZ?.ins, choices = [];
        if (!Array.isArray(rows) || typeof cfg?.getCfgByTypeAndLv !== 'function' || typeof rpc.riseRefet !== 'function') return { ready: false, reason: 'waiting_linh_thu_cultivation_data' };
        for (let type = 0; type < 4; type++) {
          const level = Number(rows.find(__captureESMFunction((__esmLocal287 = (r => Number(r?.[0]) === type)), ""))?.[1] ?? 0), cur = cfg.getCfgByTypeAndLv(type, level), next = cfg.getCfgByTypeAndLv(type, level + 1), cost = cur?.[2];
          const item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item)), actorLevel = Number(W._Ba?._rJ?._O$?.ins?.level);
          if (!cur || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need || !Number.isFinite(actorLevel) || Number(cur?.[3]) > actorLevel || level === Number(cfg.getMaxLvByLv?.(type, level))) continue;
          choices.push({ type, level, item, need, have });
        }
        return { ready: api.isActive(5) && choices.length > 0, reason: choices.length ? 'ready' : 'no_linh_thu_cultivation_materials', choice: choices[0], signature: JSON.stringify(rows) };
      }
      const rpcIllusion = W._Ba?._ogt?._Cqt?.inst;
      if (redId === 4) {
        const cfg = W._ft?._GZ?.ins, ids = cfg?.getShowIds?.() ?? [], choices = [];
        if (!Array.isArray(ids) || typeof cfg?.getCfgByIdAndLv !== 'function' || typeof m.getShowInfoById !== 'function' || typeof m._cqt !== 'function' || typeof rpcIllusion?.riseMgcShow !== 'function') return { ready: false, reason: 'waiting_linh_thu_illusion_model' };
        for (const raw of ids) {
          const id = Number(raw), entry = m.getShowInfoById(id), level = Number(entry?.[1]);
          if (!Number.isSafeInteger(id) || id <= 0 || !entry || !Number.isSafeInteger(level) || level < 1 || ![true, 1].includes(entry[2])) continue;
          const cur = cfg.getCfgByIdAndLv(id, level), next = cfg.getCfgByIdAndLv(id, level + 1), cost = cur && m._cqt(cur, 2), item = Number(cost?.[0]), need = Number(cost?.[1]), have = Number(bag.getItemCountById(item));
          const limit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
          if (!cur || !next || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need || !Number.isFinite(limit) || !Number.isFinite(svip) || svip < limit) continue;
          choices.push({ id, level, item, need, have });
        }
        return {
          ready: api.isActive(4) && choices.length > 0, reason: choices.length ? 'ready' : 'no_linh_thu_illusion_upgrade', choice: choices[0],
          signature: JSON.stringify(ids.map(__captureESMFunction((__esmLocal288 = (id => { const e = m.getShowInfoById(Number(id)); return [Number(id), e?.[1], e?.[2], e?.[3]]; })), "")))
        };
      }
      const formationType = { 102: 3, 103: 4, 104: 5 }[redId], cfg = W._ft?._FZ?.ins, list = m.hhuaLst;
      if (formationType === undefined || !list || typeof cfg?.getSkinCfgByType !== 'function' || typeof cfg?.getHuanhuaCfgByIdAndLev !== 'function' || typeof m._Hyt !== 'function' || typeof m._cqt !== 'function' || typeof rpc.mgcLv !== 'function') return { ready: false, reason: 'waiting_linh_thu_formation_model' };
      const skins = cfg.getSkinCfgByType(formationType), choices = [];
      for (const skin of Array.isArray(skins) ? skins : []) {
        const id = Number(skin?.[0]), entry = list.get?.(id), level = Number(entry?.[1]);
        if (!Number.isSafeInteger(id) || id <= 0 || !entry || !Number.isSafeInteger(level) || level < 1 || ![true, 1].includes(entry[2])) continue;
        const cur = cfg.getHuanhuaCfgByIdAndLev(id, level), next = cfg.getHuanhuaCfgByIdAndLev(id, level + 1), cost = cur && m._cqt(cur, 2), item = Number(cost?.[0]), need = Number(cost?.[1]);
        const have = Number(bag.getItemCountById(item)), limit = Number(W._et?.getSvipLimit?.(item)), svip = Number(W._Ba?._ke?._Le?.instance?.curSvipLv);
        if (!cur || !next || m._Hyt(id, level, entry[2], entry[3]) !== true || !Number.isSafeInteger(item) || item <= 0 || !Number.isSafeInteger(need) || need <= 0 || have < need || !Number.isFinite(limit) || !Number.isFinite(svip) || svip < limit) continue;
        choices.push({ id, level, item, need, have });
      }
      return {
        ready: api.isActive(redId) && choices.length > 0, reason: choices.length ? 'ready' : 'no_active_linh_thu_formation_upgrade', choice: choices[0],
        signature: JSON.stringify((Array.isArray(skins) ? skins : []).map(__captureESMFunction((__esmLocal289 = (s => { const e = list.get?.(Number(s?.[0])); return [Number(s?.[0]), e?.[1], e?.[2], e?.[3]]; })), "")))
      };
    }
    __esmLocal286 = linhThuState;

    function runLinhThu(redId) {
      const T = S.linhThu; T.blocking = false;
      if (T.pending) {
        const after = linhThuState(T.pending.redId);
        if (after.signature && after.signature !== T.pending.before) { const doneId = T.pending.redId; T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; if (doneId === 3 && !linhThuState(3).ready) restoreBulkBless(T); return; }
        if (Date.now() - T.pending.at > 30000) { const doneId = T.pending.redId; T.blocked = { redId: doneId, before: T.pending.before }; T.pending = null; T.reason = 'ack_timeout_no_retry'; if (doneId === 3) restoreBulkBless(T); }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { if (T.bulkBless && !T.pending) restoreBulkBless(T); T.reason = 'waiting_safe_context'; return; }
      if (!api.isActive(redId) && redId !== 3) { T.reason = 'red_dot_clear'; return; }
      const state = linhThuState(redId);
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { if (redId === 3) restoreBulkBless(T); T.reason = state.reason || 'no_eligible_linh_thu_action'; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { redId, before: state.signature, choice: state.choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try {
        const m = W._Ba._OJ._GJ.inst, rpc = W._Ba._OJ._VBn.inst;
        if (redId === 3) { disableBulkBless(T, m, '_bolZD'); rpc.rankPet(); }
        else if (redId === 5) rpc.riseRefet([state.choice.type, 0]);
        else if (redId === 4) { W._Ba._ogt._egt.inst._mgcSelId = state.choice.id; W._Ba._ogt._Cqt.inst.riseMgcShow([state.choice.id]); }
        else { m._hhuaActId = state.choice.id; rpc.mgcLv(state.choice.id); }
      } catch (e) { T.blocked = { redId, before: state.signature }; T.pending = null; T.blocking = false; if (redId === 3) restoreBulkBless(T); T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal290 = runLinhThu;

    let frontlineClockSec = -1, frontlineClockParts = null, frontlineClockFmt = null, tombBossDayFmt = null;
    /* ---- Chiến trường / Tomb boss / trang bị / hồn thạch ---- */
    function frontlineClock() {
      // Server clock when available: the 21:30/12:00 window edges must not
      // shift with a skewed PC clock.
      const svr=Number(W._Sa?.svrTime),local=Date.now();
      const base=Number.isFinite(svr)&&svr>1e12&&Math.abs(svr-local)<=12*3600000?svr:local;
      const sec = Math.floor(base / 1000);
      if (sec !== frontlineClockSec) {
        frontlineClockSec = sec;
        frontlineClockFmt = frontlineClockFmt || new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
        frontlineClockParts = Object.fromEntries(frontlineClockFmt.formatToParts(new Date(base)).map(__captureESMFunction((__esmLocal292 = (x => [x.type, x.value])), "")));
      }
      const p = frontlineClockParts;
      const minute = Number(p.hour) * 60 + Number(p.minute);
      // 03-daily-core owns the event window table. This used to be a second copy
      // of the same literals, so #47 moved the front-line end from :30 to :25 in
      // 03 only: this handler kept reporting a live slot until 12:30 and the
      // !clock.slot exit branch below therefore never fired in 12:25-12:30,
      // leaving the actor inside map 21/68 exactly when the Lanh Dia team has to
      // be built in the common scene. Prefer the owner; the literals are the
      // fallback for the first tick before 03 publishes KVPV_DAILY and must stay
      // in sync with it.
      let slot = minute >= 720 && minute < 745 ? '1200' : minute >= 1290 && minute < 1320 ? '2130' : '';
      const ownerClock = __getKVPV3()?.vnTime;
      if (typeof ownerClock === 'function') {
        try { const f = ownerClock().frontline; slot = f === '12:00' ? '1200' : f === '21:30' ? '2130' : ''; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      }
      return { minute, slot, key: `${p.year}-${p.month}-${p.day}/${slot}` };
    }
    __esmLocal291 = frontlineClock;

    function frontlineScene() { return Number(W._Ba?._$a?.SceneUtil?.curScene); }
    __esmLocal293 = frontlineScene;

    // Timed event-entry handlers: frontline and tomb encounters.
    function runFrontline() {
      const F = S.frontline, scene = frontlineScene(), inside = scene === 21 || scene === 68, clock = frontlineClock();
      const boss = W._Ba?._sst?._ist?.inst, reward = W._Ba?._XLt?._YLt?.inst;
      F.blocking = false;
      if (F.pending?.kind === 'enter') {
        if (inside) { F.pending = null; F.enteredAt = Date.now(); F.exitSent = false; F.reason = 'fighting_frontline'; S.confirmed++; }
        else if (Date.now() - F.pending.at > 30000) {
          // ACK never arrived: release the lock and retry within the same
          // window. Attempts count real sends only (incremented at send);
          // counting the timeout too spent the budget twice as fast.
          F.pending = null;
          F.nextRetry = Date.now() + Math.min(30000, 10000 * Math.max(1, F.attempts));
          F.reason = F.attempts >= 6 ? 'entry_retry_limit' : 'entry_timeout_will_retry';
        }
        else { F.blocking = true; F.reason = 'waiting_frontline_entry'; return; }
      }
      if (F.pending?.kind === 'exit') {
        if (!inside) { F.pending = null; F.enteredAt = 0; F.exitSent = false; F.reason = 'frontline_exited'; S.confirmed++; return; }
        if (Date.now() - F.pending.at > 30000) {
          // A refused exitDungeon used to end here: the pending row stayed, exitSent
          // stayed true so nothing re-sent it, and the reason read as a normal wait
          // while the actor sat in the frontline map. Re-request on the same 30s
          // clock and expose tries so a real dead-end is visible in status().
          const exit = W._Ba?._$a?._Gr?.ins?.exitDungeon;
          F.pending.at = Date.now(); F.pending.tries = (Number(F.pending.tries) || 0) + 1;
          F.blocking = true; F.reason = 'waiting_frontline_exit';
          if (typeof exit === 'function') { try { exit.call(W._Ba._$a._Gr.ins); } catch (e) { S.lastError = String(e); } }
          else F.reason = 'waiting_native_exit';
          return;
        }
        F.blocking = true; F.reason = 'waiting_frontline_exit'; return;
      }
      if (inside) {
        F.enteredAt ||= Date.now(); F.blocking = true; F.reason = 'fighting_frontline';
        const stage = W._Ba?._Co?._Mo?.ins;
        if (stage && stage.auto !== true && W.KVPV_EVENT_PRIORITY?.canStageNow?.('stage:frontline')!==false) W.KVPV_STAGE_AUTO?.request?.(stage,'01-red-dot-frontline',true,{priority:55,ttlMs:30000});
        try {
          const state = boss?.getCpSceneStateByType?.(scene), ids = W._ft?._q6i?.ins?.getOccAll?.(state?.[8]) || [];
          const target = ids.find(__captureESMFunction((__esmLocal295 = (id => Number(reward?.getCfgByid?.(id)?.[6]) === 1300 && [0, false].includes(boss?.getBsInfoById?.(id)?.[2]?.[0]))), ""));
          // Re-arm on respawn (Abigail 2027-01-01 "không tự nhận diện boss 1300
          // hồi sinh"): a killed Lv.1300 revives under the same occ id while
          // the native selection was invalidated by its death, so a
          // changed-id-only guard never re-selects and the actor idles. Re-issue
          // at most every 15s, mirroring the proven Tinh Than flow.
          if (target != null && (reward?.lstBsOcc !== target || Date.now() - Number(F.lastReselectAt || 0) >= 15000) && typeof reward?.setSelTarget === 'function') { reward.setSelTarget(target); F.lastReselectAt = Date.now(); }
        } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
        if (!clock.slot && !F.exitSent) {
          const exit = W._Ba?._$a?._Gr?.ins?.exitDungeon;
          if (typeof exit === 'function') { F.pending = { kind: 'exit', at: Date.now() }; F.exitSent = true; F.reason = 'waiting_frontline_exit'; S.sent++; try { exit.call(W._Ba._$a._Gr.ins); } catch (e) { F.pending = null; F.reason = 'exit_error'; S.lastError = String(e); } }
          else F.reason = 'waiting_native_exit';
        }
        return;
      }
      // Clock-owned entry: the native ready state below (getCpSceneStateByType
      // [2]===2 && [7] && remainTimes>0) is the authoritative "event open"
      // gate. A server that never lights red dot 110 no longer leaves the
      // actor outside for the whole window (Abigail 2027-01-01).
      if (!S.enabled || !owned() || !clock.slot) { F.reason = 'outside_frontline_hours'; return; }
      if (F.attempted !== clock.key) { F.attempted = clock.key; F.attempts = 0; F.nextRetry = 0; }
      if (F.attempts >= 6) { F.reason = 'frontline_entry_retry_limit'; return; }
      if (Date.now() < F.nextRetry) { F.reason = 'frontline_entry_backoff'; return; }
      // Live 2026-12-23 12:20: bot stayed in TQ, never entered frontline.
      // blessingContext requires non-far-ring but nobody exited TQ for the
      // event. Exit the far ring first, entry follows on common scene.
      // Thiên Quan holds its 310 ring through the event (Abigail 2026-12-29):
      // never exit TQ for Boss Chiến Tuyến. Other far rings keep leaving.
      if (__getKVPV6()?.tqStay?.() === true) { F.blocking = true; F.reason = 'tq_stay_310_during_event'; return; }
      if (inFarRing()) { const exit = W._Ba?._$a?._Gr?.ins?.exitDungeon;
        if (typeof exit === 'function' && Date.now() - Number(F.farExitAt || 0) > 10000) { F.farExitAt = Date.now(); try { exit.call(W._Ba._$a._Gr.ins); } catch (e) { S.lastError = String(e); } }
        F.blocking = true; F.reason = 'exiting_far_ring_for_frontline'; return; }
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true || !blessingContext('tientuyen')) { F.reason = 'waiting_safe_context'; return; }
      const states = [boss?.getCpSceneStateByType?.(21), boss?.getCpSceneStateByType?.(68)];
      const ready = states.find(__captureESMFunction((__esmLocal296 = (s => s && Number(s[2]) === 2 && Boolean(s[7]))), ""));
      if (!ready || !Number.isFinite(Number(reward?.remainTimes)) || Number(reward.remainTimes) <= 0) { F.reason = 'frontline_not_open_or_no_attempts'; return; }
      const map = ready === states[1] ? 2152 : 2151, entry = W._Ba?._sst?._Cht?.inst;
      try { W.KVPV_ENTRY_LEDGER?.observe(map, { remaining: Number(reward.remainTimes), source: 'frontline_remainTimes' }); } catch (_) {}
      // Abigail 2026-12-25: frontline rewards are server-side unclaimed;
      // stone ids in the reward table must not lock event entry. Client
      // bag guards protect the stones once received.
      if (typeof entry?.rqEtScene !== 'function') { F.reason = 'native_frontline_entry_unavailable'; return; }
      // A running native stage auto used to outlive the slot start and hold
      // entry off forever ('waiting_stage_stop' with nobody releasing it).
      // Pause it through the owned gate — false writes always pass — and the
      // inside branch re-requests auto=true once entry is confirmed.
      if (W._Ba?._Co?._Mo?.ins?.auto === true) { W.KVPV_STAGE_AUTO?.request?.(W._Ba._Co._Mo.ins,'01-red-dot-frontline',false,{priority:55,ttlMs:30000}); F.reason = 'waiting_stage_stop'; return; }
      F.pending = { kind: 'enter', key: clock.key, map, at: Date.now() }; F.blocking = true; F.reason = 'waiting_frontline_entry'; S.sent++; F.attempts++;
      try { entry.rqEtScene(map); } catch (e) { F.pending = null; F.nextRetry = Date.now() + 10000; F.reason = 'frontline_entry_error_will_retry'; S.lastError = String(e); }
    }
    __esmLocal294 = runFrontline;

    function tombBossSceneType() {
      const scene = W._Ba?._$a?.SceneUtil, sceneId = W._Ba?._$a?._yo?.ins?.curSceneId;
      try { return Number(typeof scene?.getSceneType === 'function' ? scene.getSceneType(sceneId) : scene?.curScene); } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); return 0; }
    }
    __esmLocal297 = tombBossSceneType;

    let tombBossDayStamp = -1, tombBossDayText = '';
    function tombBossDayKey() {
      const stamp = Math.floor((Date.now() + 25200000) / 86400000);
      if (stamp !== tombBossDayStamp) {
        tombBossDayStamp = stamp;
        tombBossDayFmt = tombBossDayFmt || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' });
        const parts = tombBossDayFmt.formatToParts(new Date());
        const d = Object.fromEntries(parts.map(__captureESMFunction((__esmLocal299 = (x => [x.type, x.value])), ""))); tombBossDayText = `${d.year}-${d.month}-${d.day}`;
      }
      return tombBossDayText;
    }
    __esmLocal298 = tombBossDayKey;

    function tombBossLoadDay(T) {
      const key = logicDayKey(); if (T.dayKey === key) return;
      T.dayKey = key; T.blockedBosses = new Set(); T.activeBoss = null;
      try { T.attempts = Math.max(0, Math.min(2, Number(W.localStorage.getItem('kvpv_tomb_boss_attempts_' + String(W.__KVPV_OWN_ACTOR_ID || '') + '_' + key)) || 0)); } catch { T.attempts = 0; }
    }
    __esmLocal300 = tombBossLoadDay;

    function tombBossSaveAttempt(T) {
      T.attempts = Math.min(2, T.attempts + 1);
      try { W.localStorage.setItem('kvpv_tomb_boss_attempts_' + String(W.__KVPV_OWN_ACTOR_ID || '') + '_' + T.dayKey, String(T.attempts)); } catch { }
    }
    __esmLocal301 = tombBossSaveAttempt;

    function runTombBoss() {
      const T = S.tombBoss, model = W._Ba?._vf?._lf?.instance, cfg = W._ft?._yoh?.ins, bag = W._Ba?._q7?._QQ?.inst,
        controller = W._Ba?._sst?._Cht?.inst, sceneType = tombBossSceneType();
      T.blocking = false; tombBossLoadDay(T);
      if (T.pending) {
        if (sceneType === 62) { T.activeBoss = T.pending.bossId; T.pending = null; T.blocking = true; T.reason = 'fighting_tracked_red_dot_boss'; S.confirmed++; tombBossSaveAttempt(T); } // attempt counts on entry ACK, not on send
        else if (Date.now() - T.pending.at > 45000) { T.blockedUntil = T.blockedUntil || {}; T.blockedUntil[T.pending.bossId] = Date.now() + 180000; T.pending = null; T.reason = 'entry_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_tomb_boss_entry'; return; }
      }
      if (sceneType === 62 && T.activeBoss) { T.blocking = true; T.reason = 'fighting_tracked_red_dot_boss'; return; }
      if (T.activeBoss) { T.activeBoss = null; T.blocking = false; T.reason = 'tomb_boss_run_finished'; return; }
      if (!S.enabled || !owned() || !api.isActive(825)) { T.reason = 'tomb_boss_red_dot_clear'; return; }
      if (T.attempts >= 2) { T.reason = 'daily_two_attempt_limit'; return; }
      if (!model || !cfg || !bag || !controller || typeof cfg.getCfgsByLayer !== 'function' || typeof model.checkOneRDByBossid !== 'function' || typeof controller.rqEtScene !== 'function') {
        T.reason = 'waiting_tomb_boss_native_model'; return;
      }
      if (Number(model.leftnum) <= 0) { T.reason = 'no_free_tomb_boss_attempts'; return; }
      if (W._Ba?._$a?.SceneUtil?.isCommonScene !== true || W._Ba?._$a?._yo?.ins?.isInMission === true ||
        Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true ||
        W._Ba?._rJ?._O$?.ins?.isDead === true || (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner) { T.reason = 'waiting_safe_tomb_boss_context'; return; }
      if (model.isopen === false) { T.reason = 'tomb_boss_not_open'; return; }
      if (Number(model.activeExitCopyTime) > 0 && Number(W._Sa?.svrTime||Date.now()) < Number(model.activeExitCopyTime) + 60000) { T.reason = 'tomb_boss_exit_cooldown'; return; }
      T.blockedUntil = T.blockedUntil || {};
      let target = null;
      for (let layer = 1; layer <= 3; layer++) {
        const rows = cfg.getCfgsByLayer(layer);
        for (const row of Array.isArray(rows) ? rows : []) {
          const bossId = Number(row?.[3]), tmNum = Number(bag.tmNum);
          if (!Number.isSafeInteger(bossId) || bossId <= 0 || !Number.isSafeInteger(Number(row?.[0])) ||
            !Number.isSafeInteger(Number(row?.[1])) || Number(row[1]) < 1) continue;
          if (Date.now() < Number(T.blockedUntil[bossId] || 0)) continue;
          if (Number.isFinite(tmNum) && tmNum < Number(row[12] || 0)) continue; // client checkOneRDByBossid has no upper bound
          let red = false; try { red = model.checkOneRDByBossid(bossId) === true; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
          if (red && (!target || Number(row[1]) > Number(target.row[1]))) target = { bossId, layer, row };
        }
      }
      if (!target) { T.reason = 'no_tracked_boss_red_dot'; return; }
      try { W.KVPV_ENTRY_LEDGER?.observe(Number(target.row[0]), { remaining: Number(model.leftnum), cap: 2, source: 'tomb_boss_leftnum' }); } catch (_) {}
      if (Date.now() - Number(T.lastSend || 0) < 2500) { T.reason = 'tomb_boss_request_cooldown'; return; }
      T.lastSend = Date.now(); T.pending = { ...target, at: T.lastSend }; T.blocking = true; T.reason = 'waiting_tomb_boss_entry'; S.sent++;
      try {
        if (typeof model.setSceneInfo === 'function') model.setSceneInfo(Number(target.row[1]));
        controller.rqEtScene(Number(target.row[0]), Number(target.row[1]), [], 0, target.bossId);
      } catch (e) { T.pending = null; T.blocking = false; T.blockedUntil[target.bossId] = Date.now() + 180000; T.reason = 'native_entry_error_backoff'; S.lastError = String(e); }
    }
    __esmLocal302 = runTombBoss;

    // Tomb gear and equipment strength progression.
    function tombGearState() {
      const model = W._Ba?._q7?._QQ?.inst, rpc = W._Ba?._q7?._zen?.inst;
      const bag = W._Ba?._Ic?._aQ?.ins, cfg = W._ft?._Dli?.ins, net = W._v?.ins;
      if (!model || !bag || typeof bag.getItemCountById !== 'function' || !cfg || !rpc || typeof rpc.oneKeyUp !== 'function')
        return { ready: false, reason: 'waiting_tomb_gear_model' };
      let split;
      try { split = model.getSplitRewards; } catch { return { ready: false, reason: 'split_probe_error' }; }
      const rows = Array.isArray(split?.[1]) ? split[1] : [];
      const rewardRows = Array.isArray(split?.[0]) ? split[0] : [];
      // Never dismantle a piece better than equipped: client getSplitRewards
      // includes every 1-star bag piece; getBestEquips(13) is the wear-first
      // set (red 827). Exclude those uids from the dissolve list.
      let bestUids = new Set();
      try {
        const best = model.getBestEquips?.(13);
        const list = Array.isArray(best) ? best : (best && typeof best === 'object' ? Object.values(best) : []);
        for (const item of list) { const uid = Number(item?.[2] ?? item?.uid ?? item?.id); if (Number.isSafeInteger(uid) && uid > 0) bestUids.add(uid); }
      } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      const dissolveIds = rows.map(__captureESMFunction((__esmLocal304 = (row => Number(row?.[2]))), "")).filter(__captureESMFunction((__esmLocal305 = (id => Number.isSafeInteger(id) && id > 0 && !bestUids.has(id))), ""));
      let dissolveConfig;
      try { dissolveConfig = W._ft?._Cji?.ins?.getResolveCfgByScls?.(2102, 401)?.[0]; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
      const levels = [];
      for (let part = 1; part <= 8; part++)levels.push(Number(model.partLev?.get?.(part) ?? 0));
      const levState = Array.isArray(model.levState) ? model.levState.slice() : null;
      const candidates = [];
      for (let part = 1; part <= 8; part++) {
        const level = levels[part - 1], current = cfg.getCfgByPart?.(part, level), next = cfg.getCfgByPart?.(part, level + 1);
        const costs = current && cfg.items?.(current, level);
        if (!next || !Array.isArray(costs) || !costs.length) continue;
        const item = Number(costs[0]?.[0]), need = Number(costs[0]?.[1]), have = Number(bag.getItemCountById(item));
        if (Number.isSafeInteger(item) && item > 0 && Number.isFinite(need) && need > 0 && Number.isFinite(have) && have >= need)
          candidates.push({ part, level, item, need, have });
      }
      const signature = JSON.stringify({ dissolveIds, rewardRows, levels, levState, candidates });
      if (api.isActive(842) && dissolveIds.length) {
        return {
          ready: true, stage: 'dismantle', signature, choice: {
            ids: dissolveIds, rewardCount: rewardRows.length,
            resolveId: Number(dissolveConfig?.[0]), configReady: Number.isSafeInteger(Number(dissolveConfig?.[0])) && Number(dissolveConfig[0]) > 0
          }
        };
      }
      if (api.isActive(828)) {
        const canWholeLevel = !!levState?.[1];
        const choice = candidates.length ? candidates[0] : null;
        if (choice || canWholeLevel) return { ready: true, stage: 'strengthen', signature, choice: choice || { wholeLevel: true } };
      }
      return { ready: false, reason: api.isActive(842) ? 'no_selected_dismantle_candidates' : 'no_owned_upgrade_material' };
    }
    __esmLocal303 = tombGearState;

    function runTombGear() {
      const T = S.tombGear; T.blocking = false;
      if (T.pending) {
        const after = tombGearState();
        if (after.signature && after.signature !== T.pending.before) { const doneStage = T.pending.stage; T.pending = null; T.blocked = null; T.reason = 'server_acknowledged_' + doneStage; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 30000) { T.blocked = { before: T.pending.before, stage: T.pending.stage, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      const state = tombGearState();
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { T.reason = state.reason; return; }
      if (state.stage === 'dismantle' && (!state.choice.configReady || !Array.isArray(state.choice.ids) || !state.choice.ids.length)) {
        T.reason = 'waiting_valid_native_dismantle_selection'; return;
      }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      const stage = state.stage; T.pending = { before: state.signature, stage, redId: stage === 'dismantle' ? 842 : 828, choice: state.choice, at: Date.now() }; T.lastSend = T.pending.at;
      T.blocking = true; T.reason = 'waiting_server_ack_' + stage; S.sent++;
      try {
        if (stage === 'dismantle') W._v.ins.send('Tmei', [state.choice.resolveId, state.choice.ids, 1]);
        else W._Ba._q7._zen.inst.oneKeyUp();
      } catch (e) { T.blocked = { before: state.signature, stage, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal306 = runTombGear;

    function gearStrengthState() {
      const model = W._Ba?._Agt?._Rgt?.ins, api = W._Ba?._Agt?._qgt?.ins;
      const bag = W._Ba?._Ic?._aQ?.ins, levels = model?.partLev;
      if (!model || !levels?.keys || typeof levels.get !== 'function' || typeof api?.oneKeyUp !== 'function' || typeof bag?.getItemCountById !== 'function')
        return { ready: false, reason: 'waiting_strength_model' };
      const items = Number(bag.getItemCountById(10120001) || 0), copper = Number(W._Ba?._rJ?._O$?.ins?.copper ?? W._Ba?._rJ?._O$?.ins?.coin ?? 0);
      const ranks = (model.levState || []).map(__captureESMFunction((__esmLocal308 = ((row, index) => ({ index, ready: row?.[1] === true }))), "")).filter(__captureESMFunction((__esmLocal309 = (row => row.ready)), ""));
      const signature = JSON.stringify({ levels: levels.keys.map(__captureESMFunction((__esmLocal310 = (key => [key, levels.get(key)])), "")), levState: model.levState, items, copper, can: model.isCanUpEquip === true });
      if (model.isCanUpEquip === true && items > 0) return { ready: true, reason: 'strength_materials_available', signature, choice: { kind: 'quick', items, copper } };
      if (ranks.length) return { ready: true, reason: 'strength_rank_available', signature, choice: { kind: 'rank', index: ranks[0].index } };
      return { ready: false, reason: 'no_owned_strength_material_or_rank' };
    }
    __esmLocal307 = gearStrengthState;

    function runGearStrength() {
      const T = S.gearStrength; T.blocking = false;
      if (T.pending) {
        const after = gearStrengthState();
        if (after.signature && after.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !api.isActive(15)) { T.reason = 'red_dot_clear'; return; }
      if (!owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      const state = gearStrengthState();
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 1400) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      const net = W._v?.ins; if (state.choice.kind === 'rank' && typeof net?.send !== 'function') { T.reason = 'waiting_native_rank_rpc'; return; }
      T.pending = { before: state.signature, choice: state.choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { if (state.choice.kind === 'quick') W._Ba._Agt._qgt.ins.oneKeyUp(); else net.send('TWeb', [state.choice.index]); }
      catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal311 = runGearStrength;

    function soulStoneState() {
      const model = W._Ba?._ZE?._Qgt?.ins, rpc = W._Ba?._ZE?._Jgt?.ins, slots = model?.getValueByPos?.(), cfg = W._ft?._Qyn?.ins, bag = W._Ba?._Ic?._aQ?.ins;
      if (!model || !slots || typeof slots.get !== 'function' || typeof rpc?.oneKeyHandler !== 'function' || typeof model.getStByType !== 'function' || typeof cfg?.getUpStoneByLev !== 'function')
        return { ready: false, reason: 'waiting_soul_stone_model' };
      const parts = model.getHavePos?.() || [];
      const signature = JSON.stringify({ slots: parts.map(__captureESMFunction((__esmLocal313 = (raw => { const part = Number(raw); return [part, Array.from({ length: 5 }, __captureESMFunction((__esmLocal314 = ((_, i) => slots.get(part * 10 + i) ?? null)), ""))]; })), "")), master: model.otherValue });
      // Same candidate rule as the native one-key button: SVIP slot 0 may take
      // any stone from the bag, other slots only stones of their own type.
      let vipStones;
      const hasHigherStone = __captureESMFunction((__esmLocal543 = ((row, slot) => {
        const type = Number(row?.[3]), current = Number(row?.[5]);
        if (!Number.isFinite(type) || !Number.isFinite(current)) return false;
        let candidates;
        if (slot === 0 && model.vipIsOpen === true) {
          if (vipStones === undefined) vipStones = bag?.getItemsByBagType?.(2) ?? null;
          candidates = vipStones;
        } else candidates = model.getStByType(type);
        return Array.isArray(candidates) && candidates.some(__captureESMFunction((__esmLocal544 = (candidate => Number(cfg.getCfgById?.(Number(candidate?.[0]))?.[5]) > current)), ""));
      })), "hasHigherStone");
      for (const raw of parts) {
        const part = Number(raw); if (!Number.isInteger(part) || part < 1 || part > 10) continue;
        for (let slot = 0; slot < 5; slot++) {
          if (slots.get(part * 10 + slot) != null || (slot === 0 && model.vipIsOpen !== true)) continue;
          let hasStones = false;
          try { hasStones = slot === 0 && model.vipIsOpen === true ? [1, 2, 3, 4].some(__captureESMFunction((__esmLocal315 = (type => model.getStByType(type)?.length > 0)), "")) : model.getStByType(slot)?.length > 0; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
          if (hasStones) return { ready: true, reason: 'empty_socket_available', signature, choice: { kind: 'socket', part, slot } };
        }
      }
      for (const raw of parts) {
        const part = Number(raw); if (!Number.isInteger(part) || part < 1 || part > 10) continue;
        for (let slot = 0; slot < 5; slot++) {
          const id = slots.get(part * 10 + slot), row = id == null ? null : cfg.getCfgById?.(id);
          const level = Number(row?.[5]), maxLevel = Number(cfg.stoneMaxLv), need = Number(row?.[6]), have = Number(bag?.getItemCountById?.(id));
          if (!row || !Number.isFinite(level) || !Number.isFinite(maxLevel) || level >= maxLevel) continue;
          // Native quick-button priority: replace with a higher stone before
          // spending duplicates on a level-up of the current stone.
          if (hasHigherStone(row, slot)) return { ready: true, reason: 'socket_stone_replace_available', signature, choice: { kind: 'replace', part, slot, itemId: Number(id), level } };
          if (!Number.isSafeInteger(need) || need <= 1 || !Number.isFinite(have) || have + 1 < need) continue;
          return { ready: true, reason: 'socket_stone_upgrade_materials_available', signature, choice: { kind: 'upgrade', part, slot, itemId: Number(id), level, need, owned: have } };
        }
      }
      const value = model.otherValue, level = Number(value?.[0]), max = Number(cfg.maxLv), rank = cfg.getUpStoneByLev?.(level);
      if (Number.isSafeInteger(level) && level >= 0 && level < max && Boolean(value?.[1]) && Number(rank?.[1]) > 0 && Number.isFinite(Number(rank?.[1])) && Number(value?.[3]) >= Number(rank[1]) && typeof W._v?.ins?.send === 'function')
        return { ready: true, reason: 'soul_master_rank_available', signature, choice: { kind: 'rank', level } };
      return { ready: false, reason: 'no_empty_socket_or_ready_master_rank' };
    }
    __esmLocal312 = soulStoneState;

    function runSoulStone() {
      const T = S.soulStone; T.blocking = false;
      if (T.pending) {
        const after = soulStoneState();
        if (after.signature && after.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !api.isActive(16)) { T.reason = 'red_dot_clear'; return; }
      if (!owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      const state = soulStoneState();
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 1000) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: state.signature, choice: state.choice, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { if (state.choice.kind === 'socket') W._Ba._ZE._Jgt.ins.oneKeyHandler([state.choice.part, 0]); else if (state.choice.kind === 'replace') W._Ba._ZE._Jgt.ins.oneKeyHandler([state.choice.part, 1]); else if (state.choice.kind === 'upgrade') W._Ba._ZE._Jgt.ins.oneKeyHandler([state.choice.part, 2]); else W._v.ins.send('TBhu', null); }
      catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal316 = runSoulStone;

    function soulForgeState() {
      const model = W._Ba?._eW?._pEt?.inst, rpc = W._Ba?._eW?._dEt?.inst;
      const bag = W._Ba?._Ic?._aQ?.ins, parts = W._Ba?._rJ?._O$?.ins?.equipsDic?.keys;
      const material = Number(model?._mtItemID?.[0]), ownedCount = Number(bag?.getItemCountById?.(material) || 0);
      if (!Array.isArray(model?.zhList) || !Array.isArray(model?.shList) || typeof model?.getCanUpZH !== 'function' ||
        typeof model?.getCanUpSh !== 'function' || typeof rpc?.ShOperOneKey !== 'function' || typeof rpc?.ZhOperOneKey !== 'function' ||
        !Array.isArray(parts) || !Number.isSafeInteger(material) || material <= 0 || typeof bag?.getItemCountById !== 'function')
        return { ready: false, reason: 'waiting_soul_forge_model' };
      const levels = parts.map(__captureESMFunction((__esmLocal318 = (raw => { const part = Number(raw), row = model.zhList[part]; return [part, row?.[0], row?.[1], row?.[2]]; })), ""));
      const soulEatingParts = Array.from({ length: 6 }, __captureESMFunction((__esmLocal319 = ((_, i) => i + 1)), ""));
      const soulEatingLevels = soulEatingParts.map(__captureESMFunction((__esmLocal320 = (part => { const row = model.shList[part]; return [part, row?.[0], row?.[1]]; })), ""));
      const consumption = [0, 1, 2].map(__captureESMFunction((__esmLocal321 = (i => [model.getCsmpNum?.(i), model.getCsmptExp?.(i)])), ""));
      const signature = JSON.stringify({ levels, soulEatingLevels, material, ownedCount, consumption });
      const soulEatingPart = soulEatingParts.find(__captureESMFunction((__esmLocal322 = (part => model.getCanUpSh(part) === true)), ""));
      if (soulEatingPart !== undefined) return { ready: true, reason: 'soul_eating_part_can_upgrade', signature, choice: { kind: 'soulEating', part: soulEatingPart } };
      const choice = parts.map(Number).find(__captureESMFunction((__esmLocal323 = (part => Number.isInteger(part) && part >= 1 && part <= 10 && model.getCanUpZH(part) === true)), ""));
      if (ownedCount > 0 && choice !== undefined) return { ready: true, reason: 'selected_material_can_forge', signature, choice: { kind: 'forge', material, ownedCount, part: choice } };
      return { ready: false, reason: ownedCount <= 0 ? 'no_owned_selected_forge_material' : 'no_eligible_forge_level', signature };
    }
    __esmLocal317 = soulForgeState;

    function runSoulForge() {
      const T = S.soulForge; T.blocking = false;
      if (T.pending) {
        const after = soulForgeState();
        if (after.signature && after.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 30000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !api.isActive(156)) { T.reason = 'red_dot_clear'; return; }
      if (!owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      const state = soulForgeState();
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: state.signature, at: Date.now(), choice: state.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try {
        if (state.choice.kind === 'soulEating') W._Ba._eW._dEt.inst.ShOperOneKey(state.choice.part);
        else W._Ba._eW._dEt.inst.ZhOperOneKey(state.choice.material);
      }
      catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal324 = runSoulForge;

    // Inventory-use, smelting, and composition handlers.
    function inventoryUseName(item) {
      const id = Number(item?.[0]), cfg = W._et?.getCfgById?.(id), raw = String(cfg?.[1] ?? cfg?.name ?? '');
      return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }
    __esmLocal325 = inventoryUseName;

    function inventoryUseExclude(item) {
      const id = Number(item?.[0]), name = inventoryUseName(item), type = Number(W._et?.getTypeById?.(id));
      if (!name || ![2, 3].includes(type)) return 'unsupported_item_type_or_missing_name';
      if (/\b(ve|the|ticket|voucher|coupon)\b/.test(name)) return 'ticket_reserved';
      if (name.includes('ma tuy don')) return 'reserved_ma_tuy_don';
      if (name.includes('nguyen luc don')) return 'reserved_nguyen_luc_don';
      if (name.includes('da tang cap') || name.includes('chon da tang cap') || name.includes('da luyen tinh')) return 'upgrade_stone_reserved';
      if (noTouchRewardChoice(name, id)) return 'no_touch_reward_choice';
      if (name.includes('que diem') || name.includes('phao hoa')) return 'fireworks_match_reserved';
      const cfg = W._et?.getCfgById?.(id);
      if (Number(cfg?.[11] || 0) > 0) return 'opens_native_panel';
      return '';
    }
    __esmLocal326 = inventoryUseExclude;

    function clonePropBagFull() {
      const clone = String(__getKVPV3()?.config?.tinhThanCloneId || '').trim();
      const bag = W._Ba?._Ic?._aQ?.ins;
      return !!clone && String(W._Ba?._rJ?._O$?.ins?.actorId ?? '') === clone && bag?.isBagInited === true &&
        typeof bag.getBagLeftNumById === 'function' && Number(bag.getBagLeftNumById(0)) === 0;
    }

    /* ---- Dùng vật phẩm trong túi ---- */
    function inventoryUseState() {
      const bag = W._Ba?._Ic?._aQ?.ins, tool = W._Ba?._Ic?.BeiBaoTool, rpc = W._Ba?._Ic?._oJ?.instance;
      if (bag?.isBagInited !== true || typeof bag?.getItemsByBagType !== 'function' ||
        typeof tool?.checkItemCanUseOrNotice !== 'function' || typeof rpc?.c2sUseBagItem !== 'function' ||
        typeof W._et?.getCfgById !== 'function' || typeof W._et?.getTypeById !== 'function')
        return { ready: false, reason: 'waiting_inventory_native_api' };
      const rows = bag.getItemsByBagType(0);
      if (!Array.isArray(rows)) return { ready: false, reason: 'waiting_prop_bag' };
      const inspected = [];
      for (const item of rows) {
        if (!Array.isArray(item) || !Number.isSafeInteger(Number(item[0])) || !Number.isSafeInteger(Number(item[1])) || Number(item[1]) <= 0) continue;
        const id = Number(item[0]), uid = String(item[2] ?? ''), key = id + '/' + uid, excluded = inventoryUseExclude(item);
        if (excluded) { inspected.push({ id, uid, excluded }); continue; }
        if (S.inventoryUse.blocked.has(key)) { inspected.push({ id, uid, excluded: 'ack_timeout_no_retry' }); continue; }
        if (!Array.isArray(item[5]) || item[5].length < 3) { inspected.push({ id, uid, excluded: 'item_use_state_unavailable' }); continue; }
        if (tool.checkItemCanUseOrNotice(item, false) !== true) { inspected.push({ id, uid, excluded: 'native_use_check_false' }); continue; }
        return { ready: true, reason: 'native_item_red_dot_use_available', choice: { id, uid, count: Number(item[1]), name: inventoryUseName(item), redDot: true }, inspected };
      }
      return { ready: false, reason: 'no_safe_usable_prop_items', inspected };
    }
    __esmLocal327 = inventoryUseState;

    function runInventoryUse() {
      const T = S.inventoryUse; T.blocking = false;
      const bag = W._Ba?._Ic?._aQ?.ins, rpc = W._Ba?._Ic?._oJ?.instance;
      if (T.pending) {
        const p = T.pending, row = bag?.getItemsByBagType?.(0)?.find(__captureESMFunction((__esmLocal329 = (item => Number(item?.[0]) === p.id && String(item?.[2] ?? '') === p.uid)), "")), count = Number(row?.[1] ?? 0);
        if (count < p.before) { T.pending = null; T.blocked.delete(p.id + '/' + p.uid); T.reason = 'server_inventory_acknowledged'; T.used++; S.confirmed++; return; }
        if (Date.now() - p.at > 20000) { T.blocked.add(p.id + '/' + p.uid); T.pending = null; T.reason = 'ack_timeout_no_retry'; T.skipped++; }
        else { T.blocking = true; T.reason = 'waiting_inventory_ack'; return; }
      }
      const fullCloneBag = clonePropBagFull();
      if (!api.isActive(118) && !fullCloneBag) { T.reason = 'red_dot_clear'; return; }
      if (!S.enabled || !owned() || !blessingContext() || Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true) { T.reason = 'waiting_safe_context'; return; }
      const state = inventoryUseState(); T.probe = { reason: state.reason, choice: state.choice ?? null, inspected: state.inspected?.slice(0, 40) ?? [] };
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 2000) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { ...state.choice, before: state.choice.count, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_inventory_ack'; S.sent++;
      try { rpc.c2sUseBagItem(Number(state.choice.uid), state.choice.id, 1); }
      catch (e) { T.blocked.add(state.choice.id + '/' + state.choice.uid); T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal328 = runInventoryUse;

    const smeltSpecs = {
      equip: { redId: 119, event: 5081, refresh: __captureESMFunction((__esmLocal330 = (() => W._Ba?._Ic?._aQ?.ins?.setFusionRank?.())), "refresh"), items: __captureESMFunction((__esmLocal330 = (() => W._Ba?._Ic?._aQ?.ins?.getCanFusionItems?.())), "items"), rpc: __captureESMFunction((__esmLocal331 = (() => W._Ba?._Ic?._oJ?.instance)), "rpc"), method: 'c2sOneKeyFusion' },
      holy: { redId: 195, event: 5765, refresh: __captureESMFunction((__esmLocal332 = (() => W._Ba?._MT?.immortalsEquipSb?._Mtt?.ins?.setSmeltRank?.(195))), "refresh"), items: __captureESMFunction((__esmLocal332 = (() => W._Ba?._MT?.immortalsEquipSb?._Mtt?.ins?.getSmeltRank?.())), "items"), rpc: __captureESMFunction((__esmLocal333 = (() => W._Ba?._MT?.immortalsEquipSb?._xtt?.ins)), "rpc"), method: 'oneKeySmelt' },
      pet: { redId: 850, event: 6297, items: __captureESMFunction((__esmLocal334 = (() => W._Ba?._Ic?._aQ?.ins?.getAnmlFusions?.(850))), "items"), rpc: __captureESMFunction((__esmLocal335 = (() => W._Ba?._Ol?._C0n?.ins)), "rpc"), method: 'oneKeyResolve' }
    };
    const smeltAckOwner = {}, smeltAckCallbacks = {}, smeltAckRegistered = new Set();
    let smeltAckSweepTimer = null;
    // ACK event -> sweep in ~50ms instead of waiting for the 1s pending
    // tick (chain latency quantization). Holy list may still be rebuilding
    // (2s native timer): that sweep parks as waiting_ack_list_refresh and
    // the regular 1s tick finishes it, so this is strictly earlier.
    /* ---- ACK luyện đồ (smelt) + ghép trang bị ---- */
    function scheduleSmeltAckSweep() {
      if (smeltAckSweepTimer !== null) { runtimeHealth.sweepCoalesced++; return; }
      if (!S.enabled) return;
      smeltAckSweepTimer = setTimeout(() => {
        smeltAckSweepTimer = null;
        runtimeHealth.smeltAckSweeps++;
        tickPending();
      }, 50);
    }
    let smeltAckEventsReady = false;
    // Native bag-change event 5078 carries the changed bag types
    // (1 equip, 8 holy, 11 pet). Probe smelting ~1s after loot lands
    // instead of waiting out the 30s scan; holy waits 2.1s because its
    // native list rebuilds via Laya.timer.once(2000). Repeated events
    // coalesce but never defer the probe past 5s from the first event.
    function onBagChanged(types) {
      if (!S.enabled) return;
      const list = Array.isArray(types) ? types : null;
      if (list && !list.some(t => t === 1 || t === 8 || t === 11)) return;
      runtimeHealth.bagChangeEvents++;
      const now = Date.now();
      // Mixed loot (equip/pet + holy): equip/pet probe at 300ms, holy
      // gets its own 2.1s slot for the native list rebuild instead of
      // holding the whole probe back.
      if (list?.includes(8) && list.some(t => t === 1 || t === 11)) {
        const holyDue = now + 2100;
        S.smeltHolyProbeDueAt = S.smeltHolyProbeDueAt && S.smeltHolyProbeDueAt > now
          ? Math.min(Math.max(S.smeltHolyProbeDueAt, holyDue), (S.smeltHolyProbeFirstAt || now) + 5000)
          : holyDue;
        if (!S.smeltHolyProbeFirstAt) S.smeltHolyProbeFirstAt = now;
      }
      const delay = !list || (list.includes(8) && !list.some(t => t === 1 || t === 11)) ? 2100 : 300;
      const due = now + delay;
      if (S.smeltProbeDueAt && S.smeltProbeDueAt <= now) {
        // Probe already due, waiting on the 1s pending tick: a loot
        // burst must not push it out again (300ms equip delay made
        // bursts land after the due time and re-arm it forever).
        runtimeHealth.bagProbeCoalesced++;
      } else if (S.smeltProbeDueAt && S.smeltProbeDueAt > now) {
        runtimeHealth.bagProbeCoalesced++;
        // Holy events may push the probe to the rebuild-ready time;
        // equip/pet loot must not defer an already-armed probe (loot
        // bursts used to push it to the 5s cap).
        S.smeltProbeDueAt = Math.min(S.smeltProbeDueAt, due);
      } else {
        S.smeltProbeDueAt = due; S.smeltProbeFirstAt = now;
      }
    }
    function installSmeltAckEvents() {
      if (smeltAckEventsReady) return true;
      const notify = W._Sa?.notify; if (typeof notify?.on !== 'function') return false;
      // Per-key registration: a throw mid-loop used to leave the earlier
      // listeners installed but unrecorded, so the retry double-registered
      // them (ack counted twice) and stop() never removed them.
      try {
        for (const [key, spec] of Object.entries(smeltSpecs)) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => { S.smelt[key].ack++; S.smelt[key].ackAt = Date.now(); scheduleSmeltAckSweep(); })), "callback");
          notify.on(spec.event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        if (!smeltAckRegistered.has('bag')) {
          notify.on(5078, smeltAckOwner, onBagChanged);
          smeltAckRegistered.add('bag');
        }
        // 5074 = all bag types initialized (login/reconnect): probe once
        // the holy list rebuild lands instead of waiting out the 30s scan.
        if (!smeltAckRegistered.has('bagInit')) {
          notify.on(5074, smeltAckOwner, onBagChanged);
          smeltAckRegistered.add('bagInit');
        }
        // 5079 = new items entered the bag (native _Ctt flushes _eK as
        // [items]); payload carries rows not bag types, so probe with the
        // conservative holy-rebuild delay. Covers loot paths that emit
        // 5079 without a 5078 type change.
        if (!smeltAckRegistered.has('bagNew')) {
          if (!smeltAckCallbacks.bagNew) smeltAckCallbacks.bagNew = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bagNewEvents++; onBagChanged([8]);
          })), "callback");
          notify.on(5079, smeltAckOwner, smeltAckCallbacks.bagNew);
          smeltAckRegistered.add('bagNew');
        }
        // 5088 = mail list changed (new mail arrived / list emptied,
        // native emlUuidRef/addUuidAndEmlData). Claim within ~50ms
        // instead of the next 10s dispatch tick.
        if (!smeltAckRegistered.has('mail')) {
          if (!smeltAckCallbacks.mail) smeltAckCallbacks.mail = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.mailEvents++; S.mailEventDue = true; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5088, smeltAckOwner, smeltAckCallbacks.mail);
          smeltAckRegistered.add('mail');
        }
        // 5600/5601 = coBao info/fragment list updated (native _cJt after
        // getShQiInfoRep/updFrgmtLst, also sets RP 159). Place the claimed
        // fragment within ~50ms instead of the 5s chain refresh poll.
        if (!smeltAckRegistered.has('coBao')) {
          if (!smeltAckCallbacks.coBao) smeltAckCallbacks.coBao = __captureESMFunction((__esmLocal338 = (() => {
            runtimeHealth.coBaoEvents++; S.coBaoEventDue = true; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5601, smeltAckOwner, smeltAckCallbacks.coBao);
          smeltAckRegistered.add('coBao');
        }
        // 5080 = fusion info updated (native initFusionInfo/updFusionInfo
        // notify after curFusionLv/Exp change) — a smelt just landed
        // server-side; sweep ACKs now instead of the next 1s tick.
        if (!smeltAckRegistered.has('fusionInfo')) {
          if (!smeltAckCallbacks.fusionInfo) smeltAckCallbacks.fusionInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.fusionInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5080, smeltAckOwner, smeltAckCallbacks.fusionInfo);
          smeltAckRegistered.add('fusionInfo');
        }
        // 5082 = worn-equip slots refreshed (native _Lai dataSource
        // rebuild then notify.event(5082)); best-equip exclusion in the
        // fusion list changes, so probe smelt again shortly after.
        if (!smeltAckRegistered.has('wear')) {
          if (!smeltAckCallbacks.wear) smeltAckCallbacks.wear = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.wearEvents++; onBagChanged([1]);
          })), "callback");
          notify.on(5082, smeltAckOwner, smeltAckCallbacks.wear);
          smeltAckRegistered.add('wear');
        }
        // 5056 = holy-equip wear set/scheme changed (native setEquips /
        // curWearSchemeNo setter notify.event(5056)); holy smelt list
        // exclusion changes, probe with holy-rebuild delay.
        if (!smeltAckRegistered.has('holyWear')) {
          if (!smeltAckCallbacks.holyWear) smeltAckCallbacks.holyWear = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.holyWearEvents++; onBagChanged([8]);
          })), "callback");
          notify.on(5056, smeltAckOwner, smeltAckCallbacks.holyWear);
          smeltAckRegistered.add('holyWear');
        }
        // 5764 = holy smelt info updated (initSmeltInfo/updSmeltInfo
        // set smeltLev/Exp then notify) — holy smelt landed server-side.
        if (!smeltAckRegistered.has('holyInfo')) {
          if (!smeltAckCallbacks.holyInfo) smeltAckCallbacks.holyInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.holyInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5764, smeltAckOwner, smeltAckCallbacks.holyInfo);
          smeltAckRegistered.add('holyInfo');
        }
        // 6295/6296 = equip strengthen / rank-up success replies
        // (native _Xan/_Uan notify after success toast); gear pending
        // ACKs confirm on the 50ms sweep instead of the 1s tick.
        for (const [key, event] of [['equipStr', 6295], ['equipRank', 6296]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.equipInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5084 = got-award task ids updated (native updateGotAwardTaskIds
        // path); task-reward pending ACKs confirm on the 50ms sweep.
        if (!smeltAckRegistered.has('taskAward')) {
          if (!smeltAckCallbacks.taskAward) smeltAckCallbacks.taskAward = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.taskAwardEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5084, smeltAckOwner, smeltAckCallbacks.taskAward);
          smeltAckRegistered.add('taskAward');
        }
        // 5085 = single got-award task id added, 5086 = single done
        // task id added (native updateGotAwardTaskIds/_EIt with [id]).
        for (const [key, event] of [['taskGot', 5085], ['taskDone', 5086]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.taskSingleEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5087 = a mail row state changed in place (native emlA1/A2Data
        // row[5] update + disturbEml); re-check claimable mail promptly.
        if (!smeltAckRegistered.has('mailState')) {
          if (!smeltAckCallbacks.mailState) smeltAckCallbacks.mailState = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.mailStateEvents++; S.mailEventDue = true; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5087, smeltAckOwner, smeltAckCallbacks.mailState);
          smeltAckRegistered.add('mailState');
        }
        // 5090/5091 = magic/bless model rebuilt then checkRedPt()
        // (native fd/rank/mgcShow update); bless pending ACKs confirm
        // on the 50ms sweep. 5089 is mail show-count only, not listened.
        for (const [key, event] of [['magicInit', 5090], ['magicUpd', 5091]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.magicInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5420 = magic level/change action succeeded (native _I6t
        // popActAlert + hhuaRedPt); 5093 is mgcSId setter only.
        if (!smeltAckRegistered.has('magicAct')) {
          if (!smeltAckCallbacks.magicAct) smeltAckCallbacks.magicAct = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.magicActEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5420, smeltAckOwner, smeltAckCallbacks.magicAct);
          smeltAckRegistered.add('magicAct');
        }
        // 5202 = ride magic changed, 5204 = ride refine success
        // (native _ggt); mount pending ACKs confirm on 50ms sweep.
        // 5205 is a UI toggle close, not listened.
        for (const [key, event] of [['rideMagic', 5202], ['rideRefine', 5204]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.rideInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5473 = adventure point changed, 5474 = adventure htLst set
        // (native setters then _vat); adventure pending confirm on sweep.
        for (const [key, event] of [['advPoint', 5473], ['advList', 5474]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.adventureInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5412 = xianfu beauty info updated + RP checks, 5413 =
        // relation count updated; xianfu pending confirm on sweep.
        for (const [key, event] of [['xianfuInfo', 5412], ['xianfuRel', 5413]]) {
          if (smeltAckRegistered.has(key)) continue;
          if (!smeltAckCallbacks[key]) smeltAckCallbacks[key] = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.xianfuInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(event, smeltAckOwner, smeltAckCallbacks[key]);
          smeltAckRegistered.add(key);
        }
        // 5226 = ResolveReply setter (compose sibling of 5225);
        // resolve pending confirm on the 50ms sweep.
        if (!smeltAckRegistered.has('resolveReply')) {
          if (!smeltAckCallbacks.resolveReply) smeltAckCallbacks.resolveReply = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.resolveReplyEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5226, smeltAckOwner, smeltAckCallbacks.resolveReply);
          smeltAckRegistered.add('resolveReply');
        }
        if (!smeltAckRegistered.has('petRefine')) {
          if (!smeltAckCallbacks.petRefine) smeltAckCallbacks.petRefine = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.petRefineEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5095, smeltAckOwner, smeltAckCallbacks.petRefine);
          smeltAckRegistered.add('petRefine');
        }
        if (!smeltAckRegistered.has('awardLv')) {
          if (!smeltAckCallbacks.awardLv) smeltAckCallbacks.awardLv = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.awardLvEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5099, smeltAckOwner, smeltAckCallbacks.awardLv);
          smeltAckRegistered.add('awardLv');
        }
        if (!smeltAckRegistered.has('cpAward')) {
          if (!smeltAckCallbacks.cpAward) smeltAckCallbacks.cpAward = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cpAwardEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5104, smeltAckOwner, smeltAckCallbacks.cpAward);
          smeltAckRegistered.add('cpAward');
        }
        if (!smeltAckRegistered.has('helpInfo')) {
          if (!smeltAckCallbacks.helpInfo) smeltAckCallbacks.helpInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.helpInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5105, smeltAckOwner, smeltAckCallbacks.helpInfo);
          smeltAckRegistered.add('helpInfo');
        }
        if (!smeltAckRegistered.has('insp')) {
          if (!smeltAckCallbacks.insp) smeltAckCallbacks.insp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.inspEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5107, smeltAckOwner, smeltAckCallbacks.insp);
          smeltAckRegistered.add('insp');
        }
        if (!smeltAckRegistered.has('inspState')) {
          if (!smeltAckCallbacks.inspState) smeltAckCallbacks.inspState = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.inspStateEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5108, smeltAckOwner, smeltAckCallbacks.inspState);
          smeltAckRegistered.add('inspState');
        }
        if (!smeltAckRegistered.has('autoInsp')) {
          if (!smeltAckCallbacks.autoInsp) smeltAckCallbacks.autoInsp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.autoInspEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5109, smeltAckOwner, smeltAckCallbacks.autoInsp);
          smeltAckRegistered.add('autoInsp');
        }
        if (!smeltAckRegistered.has('cpTimes')) {
          if (!smeltAckCallbacks.cpTimes) smeltAckCallbacks.cpTimes = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cpTimesEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5110, smeltAckOwner, smeltAckCallbacks.cpTimes);
          smeltAckRegistered.add('cpTimes');
        }
        if (!smeltAckRegistered.has('cpUpd')) {
          if (!smeltAckCallbacks.cpUpd) smeltAckCallbacks.cpUpd = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cpUpdEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5111, smeltAckOwner, smeltAckCallbacks.cpUpd);
          smeltAckRegistered.add('cpUpd');
        }
        if (!smeltAckRegistered.has('broadEnd')) {
          if (!smeltAckCallbacks.broadEnd) smeltAckCallbacks.broadEnd = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.broadEndEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5112, smeltAckOwner, smeltAckCallbacks.broadEnd);
          smeltAckRegistered.add('broadEnd');
        }
        if (!smeltAckRegistered.has('broadWare')) {
          if (!smeltAckCallbacks.broadWare) smeltAckCallbacks.broadWare = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.broadWareEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5113, smeltAckOwner, smeltAckCallbacks.broadWare);
          smeltAckRegistered.add('broadWare');
        }
        if (!smeltAckRegistered.has('broadIncome')) {
          if (!smeltAckCallbacks.broadIncome) smeltAckCallbacks.broadIncome = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.broadIncomeEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5114, smeltAckOwner, smeltAckCallbacks.broadIncome);
          smeltAckRegistered.add('broadIncome');
        }
        if (!smeltAckRegistered.has('broadStar')) {
          if (!smeltAckCallbacks.broadStar) smeltAckCallbacks.broadStar = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.broadStarEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5115, smeltAckOwner, smeltAckCallbacks.broadStar);
          smeltAckRegistered.add('broadStar');
        }
        if (!smeltAckRegistered.has('updRecord')) {
          if (!smeltAckCallbacks.updRecord) smeltAckCallbacks.updRecord = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.updRecordEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5116, smeltAckOwner, smeltAckCallbacks.updRecord);
          smeltAckRegistered.add('updRecord');
        }
        if (!smeltAckRegistered.has('joinAward')) {
          if (!smeltAckCallbacks.joinAward) smeltAckCallbacks.joinAward = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.joinAwardEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5117, smeltAckOwner, smeltAckCallbacks.joinAward);
          smeltAckRegistered.add('joinAward');
        }
        if (!smeltAckRegistered.has('ranks')) {
          if (!smeltAckCallbacks.ranks) smeltAckCallbacks.ranks = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.ranksEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5119, smeltAckOwner, smeltAckCallbacks.ranks);
          smeltAckRegistered.add('ranks');
        }
        if (!smeltAckRegistered.has('synTime')) {
          if (!smeltAckCallbacks.synTime) smeltAckCallbacks.synTime = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.synTimeEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5118, smeltAckOwner, smeltAckCallbacks.synTime);
          smeltAckRegistered.add('synTime');
        }
        if (!smeltAckRegistered.has('bsTimes')) {
          if (!smeltAckCallbacks.bsTimes) smeltAckCallbacks.bsTimes = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bsTimesEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5120, smeltAckOwner, smeltAckCallbacks.bsTimes);
          smeltAckRegistered.add('bsTimes');
        }
        if (!smeltAckRegistered.has('bsPrompt')) {
          if (!smeltAckCallbacks.bsPrompt) smeltAckCallbacks.bsPrompt = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bsPromptEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5121, smeltAckOwner, smeltAckCallbacks.bsPrompt);
          smeltAckRegistered.add('bsPrompt');
        }
        if (!smeltAckRegistered.has('bsDeath')) {
          if (!smeltAckCallbacks.bsDeath) smeltAckCallbacks.bsDeath = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bsDeathEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5122, smeltAckOwner, smeltAckCallbacks.bsDeath);
          smeltAckRegistered.add('bsDeath');
        }
        if (!smeltAckRegistered.has('cpScene')) {
          if (!smeltAckCallbacks.cpScene) smeltAckCallbacks.cpScene = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cpSceneEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5123, smeltAckOwner, smeltAckCallbacks.cpScene);
          smeltAckRegistered.add('cpScene');
        }
        if (!smeltAckRegistered.has('sceneOp')) {
          if (!smeltAckCallbacks.sceneOp) smeltAckCallbacks.sceneOp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.sceneOpEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5124, smeltAckOwner, smeltAckCallbacks.sceneOp);
          smeltAckRegistered.add('sceneOp');
        }
        if (!smeltAckRegistered.has('preAct')) {
          if (!smeltAckCallbacks.preAct) smeltAckCallbacks.preAct = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.preActEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5125, smeltAckOwner, smeltAckCallbacks.preAct);
          smeltAckRegistered.add('preAct');
        }
        if (!smeltAckRegistered.has('impAct')) {
          if (!smeltAckCallbacks.impAct) smeltAckCallbacks.impAct = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.impActEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5126, smeltAckOwner, smeltAckCallbacks.impAct);
          smeltAckRegistered.add('impAct');
        }
        if (!smeltAckRegistered.has('namAct')) {
          if (!smeltAckCallbacks.namAct) smeltAckCallbacks.namAct = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.namActEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5127, smeltAckOwner, smeltAckCallbacks.namAct);
          smeltAckRegistered.add('namAct');
        }
        if (!smeltAckRegistered.has('namedInfo')) {
          if (!smeltAckCallbacks.namedInfo) smeltAckCallbacks.namedInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.namedInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5128, smeltAckOwner, smeltAckCallbacks.namedInfo);
          smeltAckRegistered.add('namedInfo');
        }
        if (!smeltAckRegistered.has('dtInit')) {
          if (!smeltAckCallbacks.dtInit) smeltAckCallbacks.dtInit = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dtInitEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5129, smeltAckOwner, smeltAckCallbacks.dtInit);
          smeltAckRegistered.add('dtInit');
        }
        if (!smeltAckRegistered.has('dtUpd')) {
          if (!smeltAckCallbacks.dtUpd) smeltAckCallbacks.dtUpd = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dtUpdEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5130, smeltAckOwner, smeltAckCallbacks.dtUpd);
          smeltAckRegistered.add('dtUpd');
        }
        if (!smeltAckRegistered.has('soulReply')) {
          if (!smeltAckCallbacks.soulReply) smeltAckCallbacks.soulReply = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.soulReplyEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5131, smeltAckOwner, smeltAckCallbacks.soulReply);
          smeltAckRegistered.add('soulReply');
        }
        if (!smeltAckRegistered.has('signInfo')) {
          if (!smeltAckCallbacks.signInfo) smeltAckCallbacks.signInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.signInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5132, smeltAckOwner, smeltAckCallbacks.signInfo);
          smeltAckRegistered.add('signInfo');
        }
        if (!smeltAckRegistered.has('signResult')) {
          if (!smeltAckCallbacks.signResult) smeltAckCallbacks.signResult = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.signResultEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5133, smeltAckOwner, smeltAckCallbacks.signResult);
          smeltAckRegistered.add('signResult');
        }
        if (!smeltAckRegistered.has('bsDic')) {
          if (!smeltAckCallbacks.bsDic) smeltAckCallbacks.bsDic = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bsDicEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5134, smeltAckOwner, smeltAckCallbacks.bsDic);
          smeltAckRegistered.add('bsDic');
        }
        if (!smeltAckRegistered.has('bsDic2')) {
          if (!smeltAckCallbacks.bsDic2) smeltAckCallbacks.bsDic2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bsDic2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5135, smeltAckOwner, smeltAckCallbacks.bsDic2);
          smeltAckRegistered.add('bsDic2');
        }
        if (!smeltAckRegistered.has('actOpen')) {
          if (!smeltAckCallbacks.actOpen) smeltAckCallbacks.actOpen = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.actOpenEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5136, smeltAckOwner, smeltAckCallbacks.actOpen);
          smeltAckRegistered.add('actOpen');
        }
        if (!smeltAckRegistered.has('actOpenReply')) {
          if (!smeltAckCallbacks.actOpenReply) smeltAckCallbacks.actOpenReply = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.actOpenReplyEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5137, smeltAckOwner, smeltAckCallbacks.actOpenReply);
          smeltAckRegistered.add('actOpenReply');
        }
        if (!smeltAckRegistered.has('actOpen2')) {
          if (!smeltAckCallbacks.actOpen2) smeltAckCallbacks.actOpen2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.actOpen2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5138, smeltAckOwner, smeltAckCallbacks.actOpen2);
          smeltAckRegistered.add('actOpen2');
        }
        if (!smeltAckRegistered.has('fcState')) {
          if (!smeltAckCallbacks.fcState) smeltAckCallbacks.fcState = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.fcStateEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5139, smeltAckOwner, smeltAckCallbacks.fcState);
          smeltAckRegistered.add('fcState');
        }
        if (!smeltAckRegistered.has('seveDay')) {
          if (!smeltAckCallbacks.seveDay) smeltAckCallbacks.seveDay = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.seveDayEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5140, smeltAckOwner, smeltAckCallbacks.seveDay);
          smeltAckRegistered.add('seveDay');
        }
        if (!smeltAckRegistered.has('curLv')) {
          if (!smeltAckCallbacks.curLv) smeltAckCallbacks.curLv = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.curLvEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5143, smeltAckOwner, smeltAckCallbacks.curLv);
          smeltAckRegistered.add('curLv');
        }
        if (!smeltAckRegistered.has('guide')) {
          if (!smeltAckCallbacks.guide) smeltAckCallbacks.guide = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5144, smeltAckOwner, smeltAckCallbacks.guide);
          smeltAckRegistered.add('guide');
        }
        if (!smeltAckRegistered.has('curLv2')) {
          if (!smeltAckCallbacks.curLv2) smeltAckCallbacks.curLv2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.curLv2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5146, smeltAckOwner, smeltAckCallbacks.curLv2);
          smeltAckRegistered.add('curLv2');
        }
        if (!smeltAckRegistered.has('guide2')) {
          if (!smeltAckCallbacks.guide2) smeltAckCallbacks.guide2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guide2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5147, smeltAckOwner, smeltAckCallbacks.guide2);
          smeltAckRegistered.add('guide2');
        }
        if (!smeltAckRegistered.has('cardPick')) {
          if (!smeltAckCallbacks.cardPick) smeltAckCallbacks.cardPick = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cardPickEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5148, smeltAckOwner, smeltAckCallbacks.cardPick);
          smeltAckRegistered.add('cardPick');
        }
        if (!smeltAckRegistered.has('cardPickCfg')) {
          if (!smeltAckCallbacks.cardPickCfg) smeltAckCallbacks.cardPickCfg = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cardPickCfgEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5149, smeltAckOwner, smeltAckCallbacks.cardPickCfg);
          smeltAckRegistered.add('cardPickCfg');
        }
        if (!smeltAckRegistered.has('pickMove')) {
          if (!smeltAckCallbacks.pickMove) smeltAckCallbacks.pickMove = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.pickMoveEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5150, smeltAckOwner, smeltAckCallbacks.pickMove);
          smeltAckRegistered.add('pickMove');
        }
        if (!smeltAckRegistered.has('pickMove2')) {
          if (!smeltAckCallbacks.pickMove2) smeltAckCallbacks.pickMove2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.pickMove2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5151, smeltAckOwner, smeltAckCallbacks.pickMove2);
          smeltAckRegistered.add('pickMove2');
        }
        if (!smeltAckRegistered.has('curLv3')) {
          if (!smeltAckCallbacks.curLv3) smeltAckCallbacks.curLv3 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.curLv3Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5153, smeltAckOwner, smeltAckCallbacks.curLv3);
          smeltAckRegistered.add('curLv3');
        }
        if (!smeltAckRegistered.has('guideList')) {
          if (!smeltAckCallbacks.guideList) smeltAckCallbacks.guideList = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideListEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5154, smeltAckOwner, smeltAckCallbacks.guideList);
          smeltAckRegistered.add('guideList');
        }
        if (!smeltAckRegistered.has('curGuide')) {
          if (!smeltAckCallbacks.curGuide) smeltAckCallbacks.curGuide = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.curGuideEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5155, smeltAckOwner, smeltAckCallbacks.curGuide);
          smeltAckRegistered.add('curGuide');
        }
        if (!smeltAckRegistered.has('forceFurniture')) {
          if (!smeltAckCallbacks.forceFurniture) smeltAckCallbacks.forceFurniture = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.forceFurnitureEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5156, smeltAckOwner, smeltAckCallbacks.forceFurniture);
          smeltAckRegistered.add('forceFurniture');
        }
        if (!smeltAckRegistered.has('clockTm')) {
          if (!smeltAckCallbacks.clockTm) smeltAckCallbacks.clockTm = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.clockTmEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5157, smeltAckOwner, smeltAckCallbacks.clockTm);
          smeltAckRegistered.add('clockTm');
        }
        if (!smeltAckRegistered.has('speedRate')) {
          if (!smeltAckCallbacks.speedRate) smeltAckCallbacks.speedRate = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.speedRateEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5158, smeltAckOwner, smeltAckCallbacks.speedRate);
          smeltAckRegistered.add('speedRate');
        }
        if (!smeltAckRegistered.has('dUpVal')) {
          if (!smeltAckCallbacks.dUpVal) smeltAckCallbacks.dUpVal = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dUpValEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5159, smeltAckOwner, smeltAckCallbacks.dUpVal);
          smeltAckRegistered.add('dUpVal');
        }
        if (!smeltAckRegistered.has('xO1')) {
          if (!smeltAckCallbacks.xO1) smeltAckCallbacks.xO1 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.xO1Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5160, smeltAckOwner, smeltAckCallbacks.xO1);
          smeltAckRegistered.add('xO1');
        }
        if (!smeltAckRegistered.has('xO2')) {
          if (!smeltAckCallbacks.xO2) smeltAckCallbacks.xO2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.xO2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5161, smeltAckOwner, smeltAckCallbacks.xO2);
          smeltAckRegistered.add('xO2');
        }
        if (!smeltAckRegistered.has('xO3')) {
          if (!smeltAckCallbacks.xO3) smeltAckCallbacks.xO3 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.xO3Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5162, smeltAckOwner, smeltAckCallbacks.xO3);
          smeltAckRegistered.add('xO3');
        }
        if (!smeltAckRegistered.has('xO4')) {
          if (!smeltAckCallbacks.xO4) smeltAckCallbacks.xO4 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.xO4Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5163, smeltAckOwner, smeltAckCallbacks.xO4);
          smeltAckRegistered.add('xO4');
        }
        if (!smeltAckRegistered.has('updUnit')) {
          if (!smeltAckCallbacks.updUnit) smeltAckCallbacks.updUnit = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.updUnitEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5164, smeltAckOwner, smeltAckCallbacks.updUnit);
          smeltAckRegistered.add('updUnit');
        }
        if (!smeltAckRegistered.has('updRich')) {
          if (!smeltAckCallbacks.updRich) smeltAckCallbacks.updRich = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.updRichEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5165, smeltAckOwner, smeltAckCallbacks.updRich);
          smeltAckRegistered.add('updRich');
        }
        if (!smeltAckRegistered.has('guideInfo')) {
          if (!smeltAckCallbacks.guideInfo) smeltAckCallbacks.guideInfo = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideInfoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5166, smeltAckOwner, smeltAckCallbacks.guideInfo);
          smeltAckRegistered.add('guideInfo');
        }
        if (!smeltAckRegistered.has('guideInfo2')) {
          if (!smeltAckCallbacks.guideInfo2) smeltAckCallbacks.guideInfo2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideInfo2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5167, smeltAckOwner, smeltAckCallbacks.guideInfo2);
          smeltAckRegistered.add('guideInfo2');
        }
        if (!smeltAckRegistered.has('guideInfo3')) {
          if (!smeltAckCallbacks.guideInfo3) smeltAckCallbacks.guideInfo3 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideInfo3Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5168, smeltAckOwner, smeltAckCallbacks.guideInfo3);
          smeltAckRegistered.add('guideInfo3');
        }
        if (!smeltAckRegistered.has('checkRp')) {
          if (!smeltAckCallbacks.checkRp) smeltAckCallbacks.checkRp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.checkRpEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5171, smeltAckOwner, smeltAckCallbacks.checkRp);
          smeltAckRegistered.add('checkRp');
        }
        if (!smeltAckRegistered.has('checkRp2')) {
          if (!smeltAckCallbacks.checkRp2) smeltAckCallbacks.checkRp2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.checkRp2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5172, smeltAckOwner, smeltAckCallbacks.checkRp2);
          smeltAckRegistered.add('checkRp2');
        }
        if (!smeltAckRegistered.has('giftPoint')) {
          if (!smeltAckCallbacks.giftPoint) smeltAckCallbacks.giftPoint = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.giftPointEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5173, smeltAckOwner, smeltAckCallbacks.giftPoint);
          smeltAckRegistered.add('giftPoint');
        }
        if (!smeltAckRegistered.has('evt5174')) {
          if (!smeltAckCallbacks.evt5174) smeltAckCallbacks.evt5174 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5174Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5174, smeltAckOwner, smeltAckCallbacks.evt5174);
          smeltAckRegistered.add('evt5174');
        }
        if (!smeltAckRegistered.has('smallGame')) {
          if (!smeltAckCallbacks.smallGame) smeltAckCallbacks.smallGame = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.smallGameEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5175, smeltAckOwner, smeltAckCallbacks.smallGame);
          smeltAckRegistered.add('smallGame');
        }
        if (!smeltAckRegistered.has('guideEvt')) {
          if (!smeltAckCallbacks.guideEvt) smeltAckCallbacks.guideEvt = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guideEvtEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5176, smeltAckOwner, smeltAckCallbacks.guideEvt);
          smeltAckRegistered.add('guideEvt');
        }
        if (!smeltAckRegistered.has('chanKhi')) {
          if (!smeltAckCallbacks.chanKhi) smeltAckCallbacks.chanKhi = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.chanKhiEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5177, smeltAckOwner, smeltAckCallbacks.chanKhi);
          smeltAckRegistered.add('chanKhi');
        }
        if (!smeltAckRegistered.has('evt5178')) {
          if (!smeltAckCallbacks.evt5178) smeltAckCallbacks.evt5178 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5178Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5178, smeltAckOwner, smeltAckCallbacks.evt5178);
          smeltAckRegistered.add('evt5178');
        }
        if (!smeltAckRegistered.has('rp5179')) {
          if (!smeltAckCallbacks.rp5179) smeltAckCallbacks.rp5179 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.rp5179Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5179, smeltAckOwner, smeltAckCallbacks.rp5179);
          smeltAckRegistered.add('rp5179');
        }
        if (!smeltAckRegistered.has('maxFi')) {
          if (!smeltAckCallbacks.maxFi) smeltAckCallbacks.maxFi = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.maxFiEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5180, smeltAckOwner, smeltAckCallbacks.maxFi);
          smeltAckRegistered.add('maxFi');
        }
        if (!smeltAckRegistered.has('goldN')) {
          if (!smeltAckCallbacks.goldN) smeltAckCallbacks.goldN = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.goldNEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5181, smeltAckOwner, smeltAckCallbacks.goldN);
          smeltAckRegistered.add('goldN');
        }
        if (!smeltAckRegistered.has('money')) {
          if (!smeltAckCallbacks.money) smeltAckCallbacks.money = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.moneyEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5182, smeltAckOwner, smeltAckCallbacks.money);
          smeltAckRegistered.add('money');
        }
        if (!smeltAckRegistered.has('catchEvt')) {
          if (!smeltAckCallbacks.catchEvt) smeltAckCallbacks.catchEvt = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.catchEvtEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5183, smeltAckOwner, smeltAckCallbacks.catchEvt);
          smeltAckRegistered.add('catchEvt');
        }
        if (!smeltAckRegistered.has('customize')) {
          if (!smeltAckCallbacks.customize) smeltAckCallbacks.customize = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.customizeEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5184, smeltAckOwner, smeltAckCallbacks.customize);
          smeltAckRegistered.add('customize');
        }
        if (!smeltAckRegistered.has('nguyenBao')) {
          if (!smeltAckCallbacks.nguyenBao) smeltAckCallbacks.nguyenBao = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.nguyenBaoEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5185, smeltAckOwner, smeltAckCallbacks.nguyenBao);
          smeltAckRegistered.add('nguyenBao');
        }
        if (!smeltAckRegistered.has('customize2')) {
          if (!smeltAckCallbacks.customize2) smeltAckCallbacks.customize2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.customize2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5186, smeltAckOwner, smeltAckCallbacks.customize2);
          smeltAckRegistered.add('customize2');
        }
        if (!smeltAckRegistered.has('customize3')) {
          if (!smeltAckCallbacks.customize3) smeltAckCallbacks.customize3 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.customize3Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5187, smeltAckOwner, smeltAckCallbacks.customize3);
          smeltAckRegistered.add('customize3');
        }
        if (!smeltAckRegistered.has('evt5189')) {
          if (!smeltAckCallbacks.evt5189) smeltAckCallbacks.evt5189 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5189Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5189, smeltAckOwner, smeltAckCallbacks.evt5189);
          smeltAckRegistered.add('evt5189');
        }
        if (!smeltAckRegistered.has('smallGame2')) {
          if (!smeltAckCallbacks.smallGame2) smeltAckCallbacks.smallGame2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.smallGame2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5190, smeltAckOwner, smeltAckCallbacks.smallGame2);
          smeltAckRegistered.add('smallGame2');
        }
        if (!smeltAckRegistered.has('guide2Evt')) {
          if (!smeltAckCallbacks.guide2Evt) smeltAckCallbacks.guide2Evt = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.guide2EvtEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5191, smeltAckOwner, smeltAckCallbacks.guide2Evt);
          smeltAckRegistered.add('guide2Evt');
        }
        if (!smeltAckRegistered.has('chanKhi2')) {
          if (!smeltAckCallbacks.chanKhi2) smeltAckCallbacks.chanKhi2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.chanKhi2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5192, smeltAckOwner, smeltAckCallbacks.chanKhi2);
          smeltAckRegistered.add('chanKhi2');
        }
        if (!smeltAckRegistered.has('mainRp')) {
          if (!smeltAckCallbacks.mainRp) smeltAckCallbacks.mainRp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.mainRpEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5194, smeltAckOwner, smeltAckCallbacks.mainRp);
          smeltAckRegistered.add('mainRp');
        }
        if (!smeltAckRegistered.has('oneKey')) {
          if (!smeltAckCallbacks.oneKey) smeltAckCallbacks.oneKey = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.oneKeyEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5195, smeltAckOwner, smeltAckCallbacks.oneKey);
          smeltAckRegistered.add('oneKey');
        }
        if (!smeltAckRegistered.has('oneKey2')) {
          if (!smeltAckCallbacks.oneKey2) smeltAckCallbacks.oneKey2 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.oneKey2Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5196, smeltAckOwner, smeltAckCallbacks.oneKey2);
          smeltAckRegistered.add('oneKey2');
        }
        if (!smeltAckRegistered.has('oneKey3')) {
          if (!smeltAckCallbacks.oneKey3) smeltAckCallbacks.oneKey3 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.oneKey3Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5197, smeltAckOwner, smeltAckCallbacks.oneKey3);
          smeltAckRegistered.add('oneKey3');
        }
        if (!smeltAckRegistered.has('evt5198')) {
          if (!smeltAckCallbacks.evt5198) smeltAckCallbacks.evt5198 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5198Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5198, smeltAckOwner, smeltAckCallbacks.evt5198);
          smeltAckRegistered.add('evt5198');
        }
        if (!smeltAckRegistered.has('equip5199')) {
          if (!smeltAckCallbacks.equip5199) smeltAckCallbacks.equip5199 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.equip5199Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5199, smeltAckOwner, smeltAckCallbacks.equip5199);
          smeltAckRegistered.add('equip5199');
        }
        if (!smeltAckRegistered.has('thayThe')) {
          if (!smeltAckCallbacks.thayThe) smeltAckCallbacks.thayThe = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.thayTheEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5200, smeltAckOwner, smeltAckCallbacks.thayThe);
          smeltAckRegistered.add('thayThe');
        }
        if (!smeltAckRegistered.has('searchSelect')) {
          if (!smeltAckCallbacks.searchSelect) smeltAckCallbacks.searchSelect = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.searchSelectEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5201, smeltAckOwner, smeltAckCallbacks.searchSelect);
          smeltAckRegistered.add('searchSelect');
        }
        if (!smeltAckRegistered.has('evt5206')) {
          if (!smeltAckCallbacks.evt5206) smeltAckCallbacks.evt5206 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5206Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5206, smeltAckOwner, smeltAckCallbacks.evt5206);
          smeltAckRegistered.add('evt5206');
        }
        if (!smeltAckRegistered.has('evt5207')) {
          if (!smeltAckCallbacks.evt5207) smeltAckCallbacks.evt5207 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5207Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5207, smeltAckOwner, smeltAckCallbacks.evt5207);
          smeltAckRegistered.add('evt5207');
        }
        if (!smeltAckRegistered.has('checkRp5208')) {
          if (!smeltAckCallbacks.checkRp5208) smeltAckCallbacks.checkRp5208 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.checkRp5208Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5208, smeltAckOwner, smeltAckCallbacks.checkRp5208);
          smeltAckRegistered.add('checkRp5208');
        }
        if (!smeltAckRegistered.has('bornLev')) {
          if (!smeltAckCallbacks.bornLev) smeltAckCallbacks.bornLev = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.bornLevEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5209, smeltAckOwner, smeltAckCallbacks.bornLev);
          smeltAckRegistered.add('bornLev');
        }
        if (!smeltAckRegistered.has('checkRp5211')) {
          if (!smeltAckCallbacks.checkRp5211) smeltAckCallbacks.checkRp5211 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.checkRp5211Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5211, smeltAckOwner, smeltAckCallbacks.checkRp5211);
          smeltAckRegistered.add('checkRp5211');
        }
        if (!smeltAckRegistered.has('skill5212')) {
          if (!smeltAckCallbacks.skill5212) smeltAckCallbacks.skill5212 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.skill5212Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5212, smeltAckOwner, smeltAckCallbacks.skill5212);
          smeltAckRegistered.add('skill5212');
        }
        if (!smeltAckRegistered.has('skill5213')) {
          if (!smeltAckCallbacks.skill5213) smeltAckCallbacks.skill5213 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.skill5213Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5213, smeltAckOwner, smeltAckCallbacks.skill5213);
          smeltAckRegistered.add('skill5213');
        }
        if (!smeltAckRegistered.has('evt5214')) {
          if (!smeltAckCallbacks.evt5214) smeltAckCallbacks.evt5214 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5214Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5214, smeltAckOwner, smeltAckCallbacks.evt5214);
          smeltAckRegistered.add('evt5214');
        }
        if (!smeltAckRegistered.has('dotDis5215')) {
          if (!smeltAckCallbacks.dotDis5215) smeltAckCallbacks.dotDis5215 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dotDis5215Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5215, smeltAckOwner, smeltAckCallbacks.dotDis5215);
          smeltAckRegistered.add('dotDis5215');
        }
        if (!smeltAckRegistered.has('dotDis5216')) {
          if (!smeltAckCallbacks.dotDis5216) smeltAckCallbacks.dotDis5216 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dotDis5216Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5216, smeltAckOwner, smeltAckCallbacks.dotDis5216);
          smeltAckRegistered.add('dotDis5216');
        }
        if (!smeltAckRegistered.has('evt5217')) {
          if (!smeltAckCallbacks.evt5217) smeltAckCallbacks.evt5217 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5217Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5217, smeltAckOwner, smeltAckCallbacks.evt5217);
          smeltAckRegistered.add('evt5217');
        }
        if (!smeltAckRegistered.has('evt5218')) {
          if (!smeltAckCallbacks.evt5218) smeltAckCallbacks.evt5218 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5218Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5218, smeltAckOwner, smeltAckCallbacks.evt5218);
          smeltAckRegistered.add('evt5218');
        }
        if (!smeltAckRegistered.has('upLevaeRp')) {
          if (!smeltAckCallbacks.upLevaeRp) smeltAckCallbacks.upLevaeRp = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.upLevaeRpEvents++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5219, smeltAckOwner, smeltAckCallbacks.upLevaeRp);
          smeltAckRegistered.add('upLevaeRp');
        }
        if (!smeltAckRegistered.has('dotDis5220')) {
          if (!smeltAckCallbacks.dotDis5220) smeltAckCallbacks.dotDis5220 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dotDis5220Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5220, smeltAckOwner, smeltAckCallbacks.dotDis5220);
          smeltAckRegistered.add('dotDis5220');
        }
        if (!smeltAckRegistered.has('cuongHoa5221')) {
          if (!smeltAckCallbacks.cuongHoa5221) smeltAckCallbacks.cuongHoa5221 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.cuongHoa5221Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5221, smeltAckOwner, smeltAckCallbacks.cuongHoa5221);
          smeltAckRegistered.add('cuongHoa5221');
        }
        if (!smeltAckRegistered.has('dotDis5222')) {
          if (!smeltAckCallbacks.dotDis5222) smeltAckCallbacks.dotDis5222 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.dotDis5222Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5222, smeltAckOwner, smeltAckCallbacks.dotDis5222);
          smeltAckRegistered.add('dotDis5222');
        }
        if (!smeltAckRegistered.has('evt5223')) {
          if (!smeltAckCallbacks.evt5223) smeltAckCallbacks.evt5223 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5223Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5223, smeltAckOwner, smeltAckCallbacks.evt5223);
          smeltAckRegistered.add('evt5223');
        }
        if (!smeltAckRegistered.has('evt5224')) {
          if (!smeltAckCallbacks.evt5224) smeltAckCallbacks.evt5224 = __captureESMFunction((__esmLocal337 = (() => {
            runtimeHealth.evt5224Events++; scheduleSmeltAckSweep();
          })), "callback");
          notify.on(5224, smeltAckOwner, smeltAckCallbacks.evt5224);
          smeltAckRegistered.add('evt5224');
        }
        smeltAckEventsReady = true; return true;
      }
      catch (e) { S.lastError = String(e); return false; }
    }
    __esmLocal336 = installSmeltAckEvents;

    function smeltState(key) {
      const spec = smeltSpecs[key];
      if (!spec) return { ready: false, reason: 'waiting_smelt_list' };
      // Fail-closed on a throwing native getter/guard: this runs inside
      // processPendingAcks, so an exception here used to abort the whole
      // pending sweep (every later handler starved) and repeat each tick.
      try {
        // Native quick-smelt refreshes the list cache first
        // (quickOneKeyFusion: setFusionRank(); getCanFusionItems()).
        // Reading the cache cold can return empty/stale forever if a
        // bag-change rebuild was missed -- quick smelt looked dead
        // with a full bag (Abigail live 2026-12-23, build 0cf33a1c).
        let refreshError = false;
        if (key === 'equip') { try { spec.refresh?.(); } catch { refreshError = true; } }
        const list = spec.items?.();
        let refreshing = false;
        if (key === 'holy' && Array.isArray(list) && !list.length) {
          refreshing = Date.now() - Number(S.smelt.holy.lastRefreshAt || 0) < 2500;
          // Holy cache _Ltt rebuilds async 2s after setSmeltRank();
          // kick it (throttled) and re-probe when it lands.
          const T = S.smelt.holy, now = Date.now();
          if (now - Number(T.lastRefreshAt || 0) >= 5000) {
            T.lastRefreshAt = now;
            try { spec.refresh?.(); } catch { }
            if (!S.smeltHolyProbeDueAt) { S.smeltHolyProbeDueAt = now + 2100; S.smeltHolyProbeFirstAt = now; }
            refreshing = true;
          }
        }
        if (!Array.isArray(list)) return { ready: false, reason: 'waiting_smelt_list' };
        // Smelt guard: never send the game's raw auto-selected list (live
        // session saw Bậc 14 gear + thần thú items pre-selected). Guard absent
        // => fail-closed, smelt nothing.
        const guard = W.KVPV_SMELT_GUARD;
        if (typeof guard?.filter !== 'function') return { ready: false, reason: 'smelt_guard_unavailable' };
        const filtered = guard.filter(list);
        if (!Array.isArray(filtered)) return { ready: false, reason: 'smelt_guard_error' };
        const candidates = filtered.filter(__captureESMFunction((__esmLocal339 = (row => Array.isArray(row) && row[2] != null && Number.isFinite(Number(row[2])) &&
          (key !== 'holy' || !(Array.isArray(row?.[4]?.[1]) && row[4][1].length > 0)))), ""));
        const goldHeldAll = key === 'holy' && filtered.length > 0 && filtered.every(row => Array.isArray(row) && row[2] != null && Number.isFinite(Number(row[2])) && Array.isArray(row?.[4]?.[1]) && row[4][1].length > 0);
        const ids = [...new Set(candidates.map(__captureESMFunction((__esmLocal340 = (row => Number(row[2]))), "")))];
        return { ready: ids.length > 0, reason: ids.length ? 'smelt_items_ready' : (goldHeldAll ? 'smelt_gold_held_all' : filtered.length ? 'smelt_no_valid_uid' : list.length ? 'smelt_guard_held_all' : refreshing ? 'smelt_list_refreshing' : refreshError ? 'smelt_list_refresh_error' : 'no_native_eligible_items'), ids, heldItems: Math.max(0, list.length - ids.length), signature: JSON.stringify(ids) };
      } catch (e) { S.lastError = String(e); return { ready: false, reason: 'smelt_list_error' }; }
    }
    __esmLocal338 = smeltState;

    // One smelt type at a time (waiting_other_smelt_ack), but the next type
    // used to wait for the next 30s probe after an ACK that landed in ~1s,
    // so clearing equip+holy+pet took up to ~90s. Chain the other types on
    // the ACK tick instead; dispatchHoldReason keeps red-dot (P1 rank 35)
    // yielding to event/daily/lease holds exactly like the 30s probe in tick().
    function chainSmelt(except) {
      runtimeHealth.smeltChains++;
      if (smeltHoldReason()) {
        // Hold (user UI / event / lease) at the ACK tick used to drop the
        // chain entirely: the next type waited for the 30s scan or a bag
        // event. Defer to the early-probe slot instead; tickPending
        // re-checks the hold every 1s and fires as soon as it clears.
        const due = Date.now() + 1000;
        if (!S.smeltProbeDueAt || S.smeltProbeDueAt > due) {
          S.smeltProbeDueAt = due; S.smeltProbeFirstAt = S.smeltProbeFirstAt || Date.now();
        }
        return;
      }
      // Rotate after the finished type so a refilling equip list cannot
      // starve pet on every chain (equip-first order always won).
      const keys = Object.keys(S.smelt), start = keys.indexOf(except);
      for (let i = 1; i <= keys.length; i++) {
        const other = keys[(start + i) % keys.length];
        // except last, only when ready again: red reappearing right
        // after ACK re-probes same type without clobbering ACK reason.
        if (!S.smelt[other].pending && (other !== except || smeltState(other).ready)) runSmelt(other);
      }
    }

    function runSmelt(key) {
      const T = S.smelt[key], spec = smeltSpecs[key]; if (!T || !spec) return;
      T.blocking = false;
      if (T.pending) {
        const after = smeltState(key), sentIds = T.pending.ids ?? [];
        T.readyItems = Array.isArray(after.ids) ? after.ids.length : null; T.probedAt = Date.now();
        // ACK = the sent UIDs are gone. Any signature change used to count,
        // so a new drop joining the list cleared pending while the sent
        // items were still there and the next probe re-sent them.
        if (Array.isArray(after.ids) && sentIds.length && !sentIds.some(id => after.ids.includes(id))) {
          if (Number(T.ackAt) > Number(T.pending.at)) {
            const lag = Math.max(0, Date.now() - Number(T.ackAt));
            runtimeHealth.smeltAckDetectCount++;
            runtimeHealth.smeltAckDetectTotalMs += lag;
            if (lag > runtimeHealth.smeltAckDetectMaxMs) runtimeHealth.smeltAckDetectMaxMs = lag;
          }
          T.pending = null; T.blocked = null; T.reason = 'server_inventory_acknowledged'; T.lastAckAt = Date.now(); S.confirmed++; chainSmelt(key); return;
        }
        if (T.ack > T.pending.ackBefore) {
          // Native list caches lag the ACK: holy setSmeltRank rebuilds via
          // Laya.timer.once(2000) after the bag change, equip _ztt rebuilds
          // on bag update. Sent UIDs still listed <3s after the ACK event
          // is refresh lag, not a stale/rejected batch — keep waiting
          // instead of parking blocked and delaying the chain a probe cycle.
          if (Date.now() - Number(T.ackAt || T.pending.at) < 3000 && Date.now() - T.pending.at <= 25000) {
            T.blocking = true; T.reason = 'waiting_ack_list_refresh'; return;
          }
          T.blocked = { before: T.pending.before, ids: sentIds.slice(), at: T.pending.at }; T.pending = null; T.reason = 'server_ack_list_stale_no_retry'; T.lastAckAt = Date.now(); S.confirmed++; chainSmelt(key); return;
        }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, ids: sentIds.slice(), at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; chainSmelt(key); return; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      // Auto smelt (Abigail 2026-12-19): no red-dot gate. Eligible items
      // (through KVPV_SMELT_GUARD) smelt whenever safe, probed every 30s
      // from tick() as well as via the red-dot handlers.
      // Top-priority auto smelt is independent of the red-dot module
      // toggle: a preset turning red-dot off (live 2026-12-23, preset
      // Chi TQ) must not kill smelting. Universal halt still stops it
      // via owned()/smeltContext().
      installSmeltAckEvents();
      let state = smeltState(key);
      // Cached for status()/redRemainingWork(): neither may probe native
      // lists on their own (aggregator reads remainingWork as a light call).
      T.readyItems = Array.isArray(state.ids) ? state.ids.length : null;
      T.heldItems = Number(state.heldItems) || 0;
      T.probeReason = state.reason; T.probedAt = Date.now();
      if (state.reason === 'smelt_guard_held_all') { if (!T.guardHeldSince) T.guardHeldSince = Date.now(); }
      else T.guardHeldSince = 0;
      if (!smeltContext()) {
        T.reason = !owned() ? 'waiting_owned'
          : Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0) ? 'waiting_user_ui'
          : 'waiting_priority_popup';
        return;
      }
      if (Object.entries(S.smelt).some(__captureESMFunction((__esmLocal342 = (([other, task]) => other !== key && task.pending)), ""))) { T.reason = 'waiting_other_smelt_ack'; return; }
      // Blocked unparks only when the blocked UIDs themselves are gone (or
      // expireBlocked's backoff/day expiry); a new item joining the list
      // must not resurrect a no-retry batch.
      if (T.blocked) {
        const blockedIds = T.blocked.ids ?? [];
        const cleared = Array.isArray(state.ids) && (blockedIds.length
          ? !blockedIds.some(id => state.ids.includes(id))
          : state.signature !== T.blocked.before);
        if (!cleared) {
          // One rejected/stale UID must not freeze the whole type:
          // smelt the rest of the batch, keep the blocked UIDs parked
          // (never re-sent until they vanish or expireBlocked fires).
          const remaining = (state.ids ?? []).filter(id => !blockedIds.includes(id));
          if (!remaining.length) { T.reason = 'ack_timeout_no_retry'; return; }
          state = { ...state, ids: remaining, ready: true, signature: JSON.stringify(remaining) };
        } else { T.blocked = null; runtimeHealth.smeltBlockedCleared++; }
      }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 1500) { T.blocking = true; T.reason = 'request_cooldown';
        // Chain lost to cooldown used to wait for 30s scan: probe again
        // exactly when cooldown ends.
        const due = T.lastSend + 1500;
        if (!S.smeltProbeDueAt || S.smeltProbeDueAt > due) { S.smeltProbeDueAt = due; S.smeltProbeFirstAt = S.smeltProbeFirstAt || Date.now(); runtimeHealth.smeltCooldownProbes++; }
        return; }
      const rpc = spec.rpc?.(); if (typeof rpc?.[spec.method] !== 'function') { T.reason = 'waiting_smelt_rpc'; return; }
      // Chunk the RPC batch at 25 ids (native SMELT25 batchSize): one
      // giant batch is the server-reject class (error 135016, no ACK),
      // which parked the whole list blocked and made quick smelt look
      // dead with a full bag (Abigail live 2026-12-26). ACK-chain
      // drains the remaining chunks; a rejected chunk parks only its
      // 25 UIDs, the rest still sends via the blocked-remainder path.
      const batch = state.ids.slice(0, 25), batchSig = JSON.stringify(batch);
      T.pending = { before: batchSig, ackBefore: T.ack, at: Date.now(), ids: batch.slice() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { if (key === 'pet') rpc[spec.method]([batch]); else rpc[spec.method](batch); }
      catch (e) { T.blocked = { before: batchSig, ids: batch.slice(), at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); chainSmelt(key); }
    }
    __esmLocal341 = runSmelt;

    /* ---- Ghép trang bị ---- */
    function composeRecipeRows(kind) {
      const cfg = W._ft?._NZ?.ins;
      if (typeof cfg?.getComposeCfgByTclass === 'function') {
        const rows = cfg.getComposeCfgByTclass(kind); if (Array.isArray(rows)) return rows.filter(Array.isArray);
      }
      const rows = W._Sa?.getCfg?.('item_compose');
      return Array.isArray(rows) ? rows.filter(__captureESMFunction((__esmLocal344 = (row => Array.isArray(row) && Number(row?.[3]?.[0]) === kind)), "")) : [];
    }
    __esmLocal343 = composeRecipeRows;

    function composeCandidates(kind) {
      const bag = W._Ba?._Ic?._aQ?.ins, game = __getKVPV7()?.config ?? {};
      if (bag?.isBagInited !== true || typeof bag?.getItemCountById !== 'function' || typeof bag?.getItemsById !== 'function') return { ready: false, reason: 'waiting_compose_bag' };
      const excluded = new Set([...(game.composeExcludedRecipes ?? [])].map(String)), protectedIds = new Set([...(game.composeProtectedItems ?? [])].map(String));
      const candidates = [];
      for (const row of composeRecipeRows(kind)) {
        const id = Number(row?.[0]), result = Number(row?.[1]), materials = row?.[6];
        if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(result) || result <= 0 || Number(row?.[3]?.[0]) !== kind || excluded.has(String(id)) ||
          protectedIds.has(String(result)) || !Array.isArray(materials) || materials.length < 1 || materials.length > 4) continue;
        if (typeof W._et?.getStageById === 'function' && Number(W._et.getStageById(result)) === 4) continue;
        const uidList = [], counts = [], matIds = []; let good = true;
        for (const material of materials) {
          const itemId = Number(material?.[0]), need = Number(material?.[1]);
          if (!Number.isSafeInteger(itemId) || itemId <= 0 || !Number.isSafeInteger(need) || need <= 0 || matIds.includes(itemId) || protectedIds.has(String(itemId))) { good = false; break; }
          const name = String(W._et?.getNameById?.(itemId) ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          if (name.includes('da than trang') || name.includes('than trang')) { good = false; break; }
          const keep = Math.max(0, Number(game.composeKeepByItemId?.[itemId]) || 0), count = Number(bag.getItemCountById(itemId)), stacks = bag.getItemsById(itemId);
          if (!Number.isFinite(count) || count - keep < need || !Array.isArray(stacks) || !stacks.length || !Number.isFinite(Number(stacks[0]?.[1])) || Number(stacks[0]?.[1]) < need || !Number.isSafeInteger(Number(stacks[0]?.[2])) || Number(stacks[0]?.[2]) <= 0) { good = false; break; }
          uidList.push(stacks[0][2]); matIds.push(itemId); counts.push(count);
        }
        if (!good) continue;
        const signature = JSON.stringify([id, result, matIds, counts, uidList]);
        if (S.compose.blocked.get(id) === signature) continue;
        if (S.compose.blocked.has(id)) S.compose.blocked.delete(id);
        candidates.push({ id, result, kind, uidList, matIds, counts, signature });
      }
      return { ready: candidates.length > 0, reason: candidates.length ? 'recipe_materials_available' : 'no_recipe_with_owned_materials', candidates };
    }
    __esmLocal345 = composeCandidates;

    let composeAckCallback = null, composeAckOwner = null;
    function installComposeAck() {
      if (composeAckCallback) return true;
      const notify = W._Sa?.notify; if (typeof notify?.on !== 'function') return false;
      composeAckOwner = {}; composeAckCallback = __captureESMFunction((__esmLocal347 = (() => { const reply = W._Ba?._Zgt?._n6t?.ins?.ComposeReply; S.compose.ack++; S.compose.ackAt = Date.now(); S.compose.reply = Array.isArray(reply) ? Number(reply[0]) : null; scheduleSmeltAckSweep(); })), "composeAckCallback");
      try { notify.on(5225, composeAckOwner, composeAckCallback); return true; } catch (e) { composeAckCallback = null; composeAckOwner = null; S.lastError = String(e); return false; }
    }
    __esmLocal346 = installComposeAck;

    // Red 173 (equip compose, tcls>=3): native RP = fc249 && _BWh() ->
    // getTClsIsRP -> getSlassIsRPByDate(row): materials row[5] (equip,
    // vague/worn counting via getNum(id,true)) + row[6] (items), level
    // gate row[10] (isOpenCom), stage/star special cases (_zWh/_jWh).
    // Executor deliberately NOT built: row[5] can consume worn/real
    // equipment and protect rules are not traceable offline. This probe
    // only counts recipes whose materials are owned, so live status shows
    // how much work 173 represents before anyone enables an executor.
    function equipComposeProbe() {
      const T = S.compose, now = Date.now();
      if (T.equipProbe && now - Number(T.equipProbeAt || 0) < 30000) return T.equipProbe;
      let probe = { ready: false, reason: 'waiting_compose_bag', recipes: 0, materialsReady: 0, sample: [] };
      try {
        const bag = W._Ba?._Ic?._aQ?.ins;
        const rows = W._Sa?.getCfg?.('item_compose');
        if (bag?.isBagInited === true && typeof bag?.getItemCountById === 'function' && Array.isArray(rows)) {
          let total = 0, ready = 0; const sample = [];
          for (const row of rows) {
            const tcls = Number(row?.[3]?.[0]);
            if (!Number.isSafeInteger(tcls) || tcls === 1 || tcls === 2) continue;
            total++;
            const mats = [...(Array.isArray(row[5]) ? row[5] : []), ...(Array.isArray(row[6]) ? row[6] : [])];
            if (!mats.length) continue;
            const ok = mats.every(m => {
              const itemId = Number(m?.[0]), need = Number(m?.[1]);
              return Number.isSafeInteger(itemId) && itemId > 0 && Number.isSafeInteger(need) && need > 0 &&
                Number(bag.getItemCountById(itemId)) >= need;
            });
            if (ok) { ready++; if (sample.length < 8) sample.push(Number(row[0])); }
          }
          probe = { ready: ready > 0, reason: ready ? 'equip_compose_materials_ready_no_executor' : 'no_equip_compose_materials', recipes: total, materialsReady: ready, sample };
        }
      } catch (e) { probe = { ready: false, reason: 'equip_compose_probe_error', recipes: 0, materialsReady: 0, sample: [] }; }
      T.equipProbe = probe; T.equipProbeAt = now;
      return probe;
    }
    function runCompose(kind) {
      const T = S.compose, redId = kind === 1 ? 48 : 49; T.blocking = false;
      if (T.pending) {
        if (T.ack > T.pending.ackBefore) {
          if (Number(T.ackAt) > Number(T.pending.at)) {
            const lag = Math.max(0, Date.now() - Number(T.ackAt));
            runtimeHealth.composeAckDetectCount++;
            runtimeHealth.composeAckDetectTotalMs += lag;
            if (lag > runtimeHealth.composeAckDetectMaxMs) runtimeHealth.composeAckDetectMaxMs = lag;
          }
          const p = T.pending, code = T.reply, current = composeCandidates(p.kind), fresh = current.candidates?.find(__captureESMFunction((__esmLocal349 = (row => row.id === p.recipe.id)), ""));
          T.pending = null; T.blocking = false;
          if (code === 0) { const stale = fresh?.signature === p.recipe.signature; if (stale) { T.blocked.set(p.recipe.id, p.recipe.signature); T.blockedUntil = Date.now() + 5000; } else T.blocked.delete(p.recipe.id); T.confirmed++; S.confirmed++; T.reason = stale ? 'server_ack_waiting_inventory_refresh' : 'server_acknowledged'; }
          else { T.blocked.set(p.recipe.id, fresh?.signature ?? p.recipe.signature); T.failed++; T.reason = 'server_rejected_recipe_' + String(T.reply); }
          return;
        }
        if (Date.now() - T.pending.at > 18000) { const p = T.pending; T.blocked.set(p.recipe.id, p.recipe.signature); T.pending = null; T.blockedUntil = Date.now() + 15 * 60 * 1000; T.failed++; T.reason = 'ack_timeout_no_retry'; return; }
        else { T.blocking = true; T.reason = 'waiting_compose_ack'; return; }
      }
      if (!S.enabled || !api.isActive(redId)) { T.reason = 'red_dot_clear'; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (Date.now() < T.blockedUntil) { T.reason = 'ack_timeout_backoff'; return; }
      // No T.pending check here: the block at the top of runCompose() returns on
      // every pending path (ack / 18s timeout / waiting), so it is always null here.
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      if (!installComposeAck()) { T.reason = 'waiting_compose_ack_api'; return; }
      const state = composeCandidates(kind); T.probe = { kind, reason: state.reason, available: state.candidates?.length ?? 0, recipes: state.candidates?.slice(0, 20).map(__captureESMFunction((__esmLocal350 = (row => row.id)), "")) ?? [] };
      const recipe = state.candidates?.[0]; if (!recipe) { T.reason = state.reason; return; }
      if (typeof W._v?.ins?.send !== 'function') { T.reason = 'waiting_native_compose_rpc'; return; }
      T.pending = { kind, recipe, ackBefore: T.ack, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_compose_ack'; S.sent++;
      try { W._v.ins.send('TdKp', [recipe.id, recipe.uidList, 1, 0]); }
      catch (e) { T.blocked.set(recipe.id, recipe.signature); T.pending = null; T.blocking = false; T.failed++; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal348 = runCompose;

    // Than Thú, Ma Thần, and eligible quick-upgrade handlers.
    /* ---- Thần Thú / Ma Thần / kỹ năng nhanh / pháp bảo / SVIP ---- */
    function thanThuStrengthState() {
      const model = W._Ba?._Ol?._M0n?.ins, cfg = W._ft?._CZ?.ins, rpc = W._Ba?._Ol?._C0n?.ins;
      if (!model || !Array.isArray(cfg?.datas) || typeof model.canStrength !== 'function' ||
        typeof model.getAnmlInfo !== 'function' || typeof rpc?.anmlSptStrth !== 'function')
        return { ready: false, reason: 'waiting_than_thu_strength_model' };
      const animals = cfg.datas.map(__captureESMFunction((__esmLocal352 = (row => Number(row?.[1]))), "")).filter(__captureESMFunction((__esmLocal353 = (id => Number.isSafeInteger(id) && id > 0)), ""));
      const signature = JSON.stringify([model.animalCrystal, animals.map(__captureESMFunction((__esmLocal354 = (id => {
        const info = model.getAnmlInfo(id), parts = Array.isArray(info?.[3]) ? info[3].map(__captureESMFunction((__esmLocal355 = (row => [row?.[0], row?.[1]?.[8]?.[3]])), "")) : null;
        return [id, parts];
      })), ""))]);
      for (const id of animals) {
        if (!model.getAnmlInfo(id)) continue;
        let ready = false; try { ready = model.canStrength(id) === true; } catch (e) { __getKVPV14()?.diagnostics?.record?.(e); }
        if (ready) return { ready: true, reason: 'ready', signature, choice: { animalId: id, crystal: Number(model.animalCrystal) } };
      }
      return { ready: false, reason: 'no_owned_animal_strength_cost_available', signature };
    }
    __esmLocal351 = thanThuStrengthState;

    function runThanThuStrength() {
      const T = S.thanThuStrength; T.blocking = false;
      if (T.pending) {
        const after = thanThuStrengthState();
        if (after.signature && after.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      if (!S.enabled || !api.isActive(559)) { T.reason = 'red_dot_clear'; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      const state = thanThuStrengthState();
      if (T.blocked) { if (!state.signature || state.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!state.ready) { T.reason = state.reason; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: state.signature, at: Date.now(), choice: state.choice }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._Ol._C0n.ins.anmlSptStrth(state.choice.animalId); }
      catch (e) { T.blocked = { before: state.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal356 = runThanThuStrength;

    function moshenState(redId) {
      const model = W._Ba?._u3?._YQ?.ins, rpc = W._Ba?._u3?._ern?.ins;
      const bag = W._Ba?._Ic?._aQ?.ins;
      if (!model || typeof bag?.getItemCountById !== 'function' || !rpc) return { ready: false, reason: 'waiting_moshen_model' };
      if (redId === 657) {
        const level = Number(model.bloodLineage), exp = Number(model.bloodLineageExp), item = Number(model._NOi);
        const cfg = W._ft?._nXn?.ins;
        if (!Number.isSafeInteger(level) || level < 0 || !Number.isFinite(exp) || !Number.isSafeInteger(item) || item <= 0 ||
          typeof cfg?.getCfgByLv !== 'function' || typeof rpc.SpiritEquipBloodLineage !== 'function') return { ready: false, reason: 'waiting_bloodline_data' };
        const next = cfg.getCfgByLv(level + 1), have = Number(bag.getItemCountById(item));
        return {
          ready: api.isActive(657) && !!next && have >= 1, reason: have < 1 ? 'waiting_bloodline_material' : 'no_bloodline_upgrade',
          signature: JSON.stringify([level, exp, have]), level, exp, item, have
        };
      }
      const exp = Number(model.soulEatingexp?.()), showId = Number(model.msShowid);
      const showCfg = W._ft?._sSn?.ins?.getInfoByShowid?.(showId), itemType = Number(showCfg?.[1] ?? 1);
      if (!Number.isFinite(exp) || typeof model.checkSHRP !== 'function' || typeof model.checkQHPartRP !== 'function' ||
        typeof model.soulEatingpartlvdic !== 'function' || typeof model.getQHItemByPart !== 'function' ||
        typeof rpc.SpiritEquipOneKeySoulEatingUP !== 'function') return { ready: false, reason: 'waiting_soul_force_data' };
      const parts = Array.from({ length: 6 }, __captureESMFunction((__esmLocal358 = ((_, i) => {
        const id = i + 1, level = Number(model.soulEatingpartlvdic(id)) || 0;
        return { id, level, equipped: !!model.getQHItemByPart(itemType, id), ready: model.checkQHPartRP(itemType, id) === true };
      })), ""));
      const readyParts = parts.filter(__captureESMFunction((__esmLocal359 = (part => part.ready)), "")).map(__captureESMFunction((__esmLocal360 = (part => part.id)), "")), nativeReady = model.checkSHRP() === true;
      const signature = JSON.stringify([exp, showId, itemType, parts.map(__captureESMFunction((__esmLocal361 = (part => [part.id, part.level, part.equipped, part.ready])), ""))]);
      return {
        ready: api.isActive(656) && exp > 0 && nativeReady && readyParts.length > 0,
        reason: exp <= 0 ? 'waiting_soul_force' : readyParts.length ? 'ready' : 'no_soul_eating_upgrade', signature, exp, showId, itemType, parts, readyParts
      };
    }
    __esmLocal357 = moshenState;

    function runMoshen(redId) {
      const T = redId === 657 ? S.bloodline : S.soulEating; T.blocking = false;
      if (!S.enabled || !api.isActive(redId)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = moshenState(redId);
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      const p = moshenState(redId);
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try {
        const rpc = W._Ba._u3._ern.ins;
        if (redId === 657) rpc.SpiritEquipBloodLineage();
        else rpc.SpiritEquipOneKeySoulEatingUP();
      } catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal362 = runMoshen;

    function maThanEntryState() {
      const m = W._Ba?._Dvt?._Hvt?.ins, team = W._Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance, cfg = W._ft?._xUt?.ins, blood = W._Ba?._u3?._YQ?.ins;
      const scene = Number(W._Ba?._$a?.SceneUtil?.curScene), into = W._Ba?._$a?._yo?.ins?.intoSce;
      if (!m || !cfg || typeof cfg.getBossFloorInfo !== 'function' || typeof cfg.getCopyInfo !== 'function' ||
        typeof cfg.getBloodFloor !== 'function' || typeof team?.getLineInfos !== 'function' || typeof m.checkLineRp !== 'function')
        return { ready: false, reason: 'waiting_ma_than_native_data' };
      const challenge = Number(m.challengePhyStren), unlock = Number(m.unLockLv), bloodFloor = Number(cfg.getBloodFloor(blood?.bloodLineage));
      const active = scene === 55 && Number(into?.[0]) === 2711;
      const floors = Array.isArray(cfg.floors) ? [...new Set(cfg.floors.map(Number).filter(Number.isSafeInteger))] : [];
      let selected = null;
      let floorLimit = 0;
      if (Number.isFinite(unlock) && Number.isFinite(bloodFloor)) {
        floorLimit = Math.min(Math.max(0, Math.trunc(unlock)), Math.max(0, ...floors));
        const candidates = floors.filter(floor => floor >= 1 && floor <= floorLimit).sort((a, b) => b - a);
        for (const floor of candidates) {
          if (selected) break;
          for (let difficulty = 3; difficulty >= 1 && !selected; difficulty--) {
            const row = cfg.getBossFloorInfo(floor, difficulty), level = Number(row?.[1]), copy = Number.isSafeInteger(level) ? cfg.getCopyInfo(2711, level) : null;
            if (!row || !Number.isSafeInteger(level) || level <= 0 || !copy || bloodFloor < Number(copy?.[2]) - 1) continue;
            const lines = team.getLineInfos(2711, level), options = [];
            if (Array.isArray(lines)) for (const item of lines) {
              const line = Number(item?.[0]), state = Number(item?.[1]);
              if (!Number.isSafeInteger(line) || line < 0 || state === 2 || m.checkLineRp(2711, level, line, true) !== true) continue;
              options.push({ line, occupancy: Number(item?.[2]) || 0 });
            }
            options.sort(__captureESMFunction((__esmLocal364 = ((a, b) => b.occupancy - a.occupancy)), ""));
            if (options.length) selected = { floor, difficulty, level, line: options[0].line, occupancy: options[0].occupancy };
          }
        }
      }
      const signature = JSON.stringify([scene, Number(into?.[0]), Number(into?.[3]), challenge, Number(m.curFloor), Number(m.curDif)]);
      return {
        ready: api.isActive(682) && challenge > 0 && !active && !!selected, reason: active ? 'already_in_ma_than' : challenge <= 0 ? 'no_free_challenge_stamina' : !selected ? 'no_open_highest_floor_line' : 'ready',
        active, scene, map: Number(into?.[0]), challenge, bloodFloor, unlock, floorLimit, selected, signature
      };
    }
    __esmLocal363 = maThanEntryState;

    function runMaThan() {
      const T = S.maThan, now = Date.now(), rpc = W._Ba?._sst?._Cht?.inst;
      T.blocking = false;
      if (T.pending) {
        const state = maThanEntryState(), p = T.pending;
        if (state.active && Number(state.map) === 2711 && Number(W._Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance?.curMapLvScene) === p.level) {
          T.pending = null; T.blocked = null; T.blocking = false; T.reason = 'highest_floor_entry_acknowledged'; T.confirmed++; S.confirmed++; return;
        }
        if (now - p.at > 90000) { T.blocked = { ...p }; T.pending = null; T.blocking = false; T.reason = 'entry_ack_timeout_no_retry'; return; }
        T.blocking = true; T.reason = 'waiting_ma_than_entry_ack'; return;
      }
      if (T.blocked) { T.reason = 'entry_ack_timeout_no_retry'; return; }
      if (!S.enabled || !owned() || !api.isActive(682)) { T.reason = 'red_dot_clear'; return; }
      if (W._Ba?._$a?.SceneUtil?.isCommonScene !== true || W._Ba?._$a?._yo?.ins?.isInMission === true ||
        now < Number(W.__KVPV_USER_UI_UNTIL || 0) || __getKVPV2()?.beforeTask?.() === true ||
        (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner || __getKVPV6()?.hold?.()) { T.reason = 'waiting_safe_common_scene'; return; }
      const state = maThanEntryState();
      if (!state.ready) { T.reason = state.reason; return; }
      if (String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole ?? '').toLowerCase() === 'clone') { T.reason = 'clone_waits_for_main_invite'; return; }
      const bossTeam = W.KVPV_BOSS_TEAM?.status?.() ?? {};
      const peers = W.KVPV_TEAM_COORDINATOR?.status?.()?.accounts ?? [];
      const clonePeer = peers.find(p => String(p.actor) !== String(W.__KVPV_OWN_ACTOR_ID ?? '') && (p?.role === 'clone' || peers.length === 2));
      const clone = String(clonePeer?.actor || '').trim();
      // Abigail flow: only enter when BOTH accounts are online; a configured
      // clone id alone does not prove the clone tab is alive.
      if (!/^[1-9]\d{4,24}$/.test(clone) || clone === String(W.__KVPV_OWN_ACTOR_ID || '')) { T.reason = 'waiting_both_accounts_online'; return; }
      const myPower = Number(peers.find(p => String(p.actor) === String(W.__KVPV_OWN_ACTOR_ID ?? ''))?.power) || Number(W._Ba?._qo?._Ro?.ins?.fight) || 0;
      if (myPower < Number(clonePeer?.power || 0)) { T.reason = 'clone_waits_for_higher_power_main'; return; }
      if (typeof rpc?.rqEtScene !== 'function') { T.reason = 'native_ma_than_entry_unavailable'; return; }
      if (now - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      const choice = state.selected;
      try { W.KVPV_ENTRY_LEDGER?.observe(2711, { remaining: Number(state.challenge), source: 'ma_than_challengePhyStren' }); } catch (_) {}
      T.pending = { at: now, floor: choice.floor, difficulty: choice.difficulty, level: choice.level, line: choice.line, before: state.signature };
      T.selected = { ...choice }; T.lastSend = now; T.blocking = true; T.reason = 'waiting_ma_than_entry_ack'; S.sent++;
      try { rpc.rqEtScene(2711, choice.level, [], choice.line); }
      catch (e) { T.blocked = { ...T.pending }; T.pending = null; T.blocking = false; T.reason = 'entry_send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal365 = runMaThan;

    function magicQuickState() {
      const model = W._Ba?._Jtt?._ant?.ins, rpc = W._Ba?._Jtt?._unt?.ins;
      const moneyModel = W._Ba?._rJ?._O$?.ins, cfg = W._ft?._JW?.ins;
      if (!Array.isArray(model?.spcialSkills) || !model.spcialSkills.length || typeof model.checkLvUp !== 'function' ||
        typeof model.getKdgeInfoById !== 'function' || typeof cfg?.zq !== 'function' || typeof moneyModel?.getMoneyById !== 'function' ||
        typeof rpc?.addSkillLevelOfAll !== 'function') return { ready: false, reason: 'waiting_magic_skill_model' };
      const max = Number(model.maxlv), money = Number(moneyModel.getMoneyById(90530001));
      if (!Number.isFinite(max) || !Number.isFinite(money) || money < 0) return { ready: false, reason: 'waiting_magic_currency' };
      const skills = model.spcialSkills.map(__captureESMFunction((__esmLocal367 = ((row, index) => ({ id: Number(row?.[0]), level: Number(row?.[1]), index }))), ""));
      const signature = JSON.stringify([Number(model.power), skills.map(__captureESMFunction((__esmLocal368 = (({ id, level }) => [id, level])), ""))]);
      const canRaise = skills.some(__captureESMFunction((__esmLocal369 = (skill => {
        if (!Number.isSafeInteger(skill.id) || skill.id <= 0 || !Number.isSafeInteger(skill.level) || skill.level < 0 ||
          skill.level >= max || model.checkLvUp(skill.index) !== true) return false;
        const cfgId = 10000 * skill.id + skill.level, info = model.getKdgeInfoById(cfgId);
        const cost = Number(cfg.zq(info, cfgId));
        return !!info && Number.isFinite(cost) && cost >= 0 && cost <= money;
      })), ""));
      return { ready: api.isActive(19) && canRaise, reason: canRaise ? 'ready' : 'no_eligible_magic_skill', signature, money, skills, max };
    }
    __esmLocal366 = magicQuickState;

    function runMagicQuick() {
      const T = S.magicQuick; T.blocking = false;
      if (!S.enabled || !api.isActive(19)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = magicQuickState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      const p = magicQuickState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { W._Ba._Jtt._unt.ins.addSkillLevelOfAll(); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal370 = runMagicQuick;

    function faBaoQuickState() {
      const model = W._Ba?._rnt?._vnt?.ins, cfg = W._ft?._s$?.ins, bag = W._Ba?._Ic?._aQ?.ins;
      const network = typeof _v !== 'undefined' ? _v : W._v;
      if (typeof model?.getRedDot !== 'function' || typeof model?.getAmuletRefineQuaArr !== 'function' ||
        typeof model?.getFaBaoLv !== 'function' || typeof cfg?.getMaxLvById !== 'function' ||
        typeof bag?.getItemCountById !== 'function' || typeof network?.ins?.send !== 'function')
        return { ready: false, reason: 'waiting_fabao_model' };
      const red = model.getRedDot();
      if (!Array.isArray(red)) return { ready: false, reason: 'waiting_fabao_red_data' };
      const choices = [];
      for (let group = 0; group < red.length; group++) {
        if (red[group] !== true && red[group] !== 1) continue;
        const rows = model.getAmuletRefineQuaArr(group);
        if (!Array.isArray(rows)) continue;
        for (const row of rows) {
          const id = Number(row?.[0]), level = Number(model.getFaBaoLv(id)), max = Number(cfg.getMaxLvById(id));
          const required = Number(row?.[3]?.[1]), alt = Number(row?.[4]);
          const have = Number(bag.getItemCountById(id)) + (Number.isSafeInteger(alt) && alt > 0 ? Number(bag.getItemCountById(alt)) : 0);
          if (Number.isSafeInteger(id) && id > 0 && Number.isSafeInteger(level) && level > 0 && Number.isFinite(max) && level < max &&
            Number.isFinite(required) && required > 0 && Number.isFinite(have) && have >= required) choices.push([id, level, have, required]);
        }
      }
      const rise = model.getAmuletRise?.(), refine = model.getAmuletRefine?.();
      const signature = JSON.stringify([rise, refine, choices.map(__captureESMFunction((__esmLocal372 = (row => row.slice(0, 2))), ""))]);
      return { ready: api.isActive(14) && choices.length > 0, reason: choices.length ? 'ready' : 'no_eligible_fabao_upgrade', signature, choices };
    }
    __esmLocal371 = faBaoQuickState;

    function runFaBaoQuick() {
      const T = S.faBaoQuick; T.blocking = false;
      if (!S.enabled || !api.isActive(14)) { T.reason = 'red_dot_clear'; T.pending = null; T.blocked = null; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      if (T.pending) {
        const p = faBaoQuickState();
        if (p.signature && p.signature !== T.pending.before) { T.pending = null; T.blocked = null; T.reason = 'server_acknowledged'; S.confirmed++; return; }
        if (Date.now() - T.pending.at > 25000) { T.blocked = { before: T.pending.before, at: T.pending.at }; T.pending = null; T.reason = 'ack_timeout_no_retry'; }
        else { T.blocking = true; T.reason = 'waiting_server_ack'; return; }
      }
      const p = faBaoQuickState();
      if (T.blocked) { if (!p.signature || p.signature === T.blocked.before) { T.reason = 'ack_timeout_no_retry'; return; } T.blocked = null; }
      if (!p.ready) { T.reason = p.reason; return; }
      if (Date.now() - T.lastSend < 1800) { T.blocking = true; T.reason = 'request_cooldown'; return; }
      T.pending = { before: p.signature, at: Date.now() }; T.lastSend = T.pending.at; T.blocking = true; T.reason = 'waiting_server_ack'; S.sent++;
      try { (typeof _v !== 'undefined' ? _v : W._v).ins.send('TXio', [0]); }
      catch (e) { T.blocked = { before: p.signature, at: T.pending.at }; T.pending = null; T.blocking = false; T.reason = 'send_error_no_retry'; S.lastError = String(e); }
    }
    __esmLocal373 = runFaBaoQuick;

    function observeSvip() {
      if (!svipPending) return;
      try {
        const after = svipProbe()?.signature;
        if (after !== null && after !== undefined && String(after) !== svipPending.before) {
          svipPending = null; S.confirmed++;
        } else if (Date.now() - svipPending.at > blockedTtlMs) { svipPending = null; recordHealthEvent('svip_blocked_retry_after_backoff', {}); }
        else if (Date.now() - svipPending.at > 30000) svipPending.reason = 'waiting_ack_no_retry';
      } catch (e) { svipPending.reason = 'probe_error_no_retry'; svipPending.error = String(e); }
    }
    __esmLocal374 = observeSvip;

    // SVIP rewards and the remaining EXP/adventure task groups.
    function runSvip() {
      observeSvip();
      if (svipPending || !owned()) return;
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) { S.reason = 'user_using_ui'; return; }
      if (__getKVPV2()?.beforeTask?.() === true) { S.reason = 'priority_popup'; return; }
      if (!svipContext()) return;
      const state = svipProbe();
      if (state?.ready !== true || state.signature == null) return;
      const rpc = svipRpc();
      svipPending = { before: String(state.signature), at: Date.now(), reason: 'waiting_server' };
      S.sent++;
      try {
        const result = state.level ? rpc.getSvipAward(state.level) : rpc.getSvipDayAward();
        if (result && typeof result.catch === 'function') result.catch(__captureESMFunction((__esmLocal376 = (e => { svipPending.reason = 'send_error_no_retry'; svipPending.error = String(e); })), ""));
      } catch (e) { svipPending.reason = 'send_error_no_retry'; svipPending.error = String(e); S.lastError = String(e); }
    }
    __esmLocal375 = runSvip;

    /* ---- Điều phối: hàng chờ ưu tiên, pending ACK, tick ---- */
    function runExpGroup() {
      const T = S.expGroup; T.blocking = false;
      if (!S.enabled || !api.isActive(53)) { T.reason = 'red_dot_clear'; return; }
      if (!safeContext()) { T.reason = 'waiting_safe_context'; return; }
      const coordinator = __getKVPV12(), state = coordinator?.status?.();
      if (state?.session?.type === 2) { const main = String(__getKVPV3()?.config?.tinhThanMainId || window.__KVPV_OWN_ACTOR_ID || ''), pair = [main, String(__getKVPV3()?.config?.tinhThanCloneId || '')].sort(); if (state.session.leader === main && state.session.ids?.length === 2 && pair.every(__captureESMFunction((__esmLocal378 = (id => state.session.ids.includes(id))), ""))) { T.blocking = true; T.reason = String(state.reason || 'waiting_group_dungeon_team'); return; } T.reason = 'other_exp_team_preserved'; return; }
      const result = coordinator?.startExpGroup?.();
      T.blocking = result?.started === true && result?.session?.type === 2;
      T.reason = String(result?.reason || state?.reason || 'waiting_team_coordinator');
    }
    __esmLocal377 = runExpGroup;

    function redActionInFlight(maxPendingAgeMs = Infinity) {
      const keys = ['tienThe', 'xianwei', 'tienDan', 'runeResolve', 'weaponSoul', 'wingSoul', 'fashionSoul', 'armSoul', 'cloakSoul', 'bloodline', 'soulEating', 'maThan', 'magicQuick', 'faBaoQuick', 'transform', 'mount', 'linhThu', 'thanThuStrength', 'gearStrength', 'soulStone', 'soulForge', 'tombGear', 'tombBoss', 'treasureFree', 'inventoryUse', 'dailyCheckin', 'expedition', 'expeditionMilestone', 'quanHung', 'loginAwards', 'onlineReward', 'dailyMonster', 'payTurntableReward', 'happyFrenzy', 'mail', 'weekendConsume', 'jiuXiaoLing', 'thanhVanMeditation', 'adventure'];
      const pendingIsInFlight = pending => {
        if (!pending) return false;
        if (!Number.isFinite(maxPendingAgeMs)) return true;
        const at = Number(pending.at);
        return !Number.isFinite(at) || Date.now() - at < maxPendingAgeMs;
      };
      if ((__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.())?.inFlight === true) return true;
      const frontlineRedActive = api.isActive(110) && (
        !Number.isFinite(maxPendingAgeMs) || !(Number(redDotWaitQueue.get(110)?.deferOrder) > 0));
      const tombBossInFlight = S.tombBoss.blocking && (
        !Number.isFinite(maxPendingAgeMs) || !S.tombBoss.pending || pendingIsInFlight(S.tombBoss.pending));
      if (pendingIsInFlight(svipPending) || S.expGroup.blocking || pendingIsInFlight(S.weeklyWelfare.pending) ||
        S.adventure.blocking || frontlineRedActive || pendingIsInFlight(S.frontline.pending) ||
        S.frontline.reason === 'fighting_frontline' || tombBossInFlight || pendingIsInFlight(S.compose.pending) ||
        pendingIsInFlight(S.xianfu.pending) || pendingIsInFlight(S.xianfuAppearance.pending) ||
        pendingIsInFlight(S.weaponIllusion.pending) || pendingIsInFlight(S.appearanceIllusion.pending) ||
        Object.values(S.smelt).some(__captureESMFunction((__esmLocal380 = (task => task.blocking && pendingIsInFlight(task.pending))), "")) ||
        keys.some(__captureESMFunction((__esmLocal381 = (key => pendingIsInFlight(S[key]?.pending) && S[key]?.blocking === true)), ""))) return true;
      const nav = (__getKVPV11()?.statusLite?.()??__getKVPV11()?.status?.());
      if (nav?.pending === true || /^(opening_|waiting_.*panel|select_|waiting_native_)/.test(String(nav?.reason || ''))) return true;
      const daily = __getKVPV3()?.quickState?.();
      return !!daily?.running && !['rảnh', 'ranh'].includes(String(daily.job || ''));
    }
    __esmLocal379 = redActionInFlight;

    function tickStageFlow() {
      if (!S.enabled) return;
      const now = Date.now();
      if (now - S.lastStageTickAt < 200) return;
      S.lastStageTickAt = now;
      const stageAt = Date.now();
      try {
        const daily = __getKVPV3(), stage = W._Ba?._Co?._Mo?.ins;
        if (!daily) { S.stageReason = 'daily_module_unavailable'; return; }
        daily.tuVuotProgressTick?.();
        if (daily.tuVuotCanRun?.() !== true) { S.stageReason = 'tuvuot_disabled_or_locked'; return; }
        if (stage?.auto === true) { S.stageReason = 'native_tuvuot_running'; return; }
        if (!owned()) { S.stageReason = 'waiting_actor_ownership'; return; }
        if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) { S.stageReason = 'user_using_ui'; return; }
        if (__getKVPV2()?.beforeTask?.() === true) { S.stageReason = 'priority_popup'; return; }
        if (W._Ba?._$a?.SceneUtil?.isCommonScene !== true ||
          W._Ba?._$a?._yo?.ins?.isInMission === true ||
          W._Ba?._rJ?._O$?.ins?.isDead === true ||
          (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner ||
          __getKVPV6()?.hold?.()) {
          S.stageReason = 'waiting_safe_stage_context'; return;
        }
        const nav = (__getKVPV11()?.statusLite?.()??__getKVPV11()?.status?.());
        if (nav?.pending === true || /^(opening_|waiting_.*panel|select_|waiting_native_)/.test(String(nav?.reason || ''))) {
          S.stageReason = 'waiting_red_dot_navigation'; return;
        }
        // Red-dot priority must win the timer race: this flow runs every 1s
        // while the dispatcher tick is 10s, so a fresh blocking red dot gets
        // a bounded grace window (redDotWaitTimeoutMs) to be handled before
        // Tu Vuot starts. A blocker nobody can clear for that long no longer
        // starves stage progression.
        const blockers = refreshRedDotWaitQueue();
        const freshBlockers = [...blockers].filter(id => {
          const wait = redDotWaitQueue.get(id);
          return !wait || now - wait.since < redDotWaitTimeoutMs;
        });
        if (freshBlockers.length) {
          S.stageReason = 'waiting_blocking_red_dot_' + freshBlockers.slice(0, 4).join('_'); return;
        }
        if (!stage) { S.stageReason = 'stage_model_unavailable'; return; }
        S.stageReason = daily.tuVuotIdle?.() === true ? 'native_tuvuot_started' : 'waiting_stage_eligibility';
      } catch (error) {
        S.stageReason = 'tick_error'; S.lastError = String(error?.stack ?? error);
        recordHealthEvent('stage_flow_error', { error: S.lastError.slice(0, 500) });
      } finally {
        const stageMs = Date.now() - stageAt;
        runtimeHealth.stageRuns++; runtimeHealth.stageTotalMs += stageMs;
        if (stageMs > runtimeHealth.maxStageMs) runtimeHealth.maxStageMs = stageMs;
      }
    }

    function deferRedDotAfterFailure(id, handler, failedAt) {
      const previous = redDotFailureQueue.get(id);
      const failure = { failures: (previous?.failures || 0) + 1, retryAt: failedAt + redDotFailureCooldownMs, deferOrder: ++redDotDeferralSequence };
      redDotFailureQueue.set(id, failure);
      recordHealthEvent('red_dot_deprioritized_after_handler_failure', {
        redId: id, handler: handler.name || 'anonymous', retryAt: failure.retryAt, failures: failure.failures
      });
    }

    function refreshRedDotFailureQueue() {
      const now = Date.now();
      for (const [id, state] of redDotFailureQueue) {
        if (!redActive.has(id)) {
          redDotFailureQueue.delete(id);
        } else if (now >= state.retryAt) {
          redDotFailureQueue.delete(id);
          recordHealthEvent('red_dot_handler_failure_cooldown_elapsed', { redId: id, failures: state.failures });
        }
      }
    }

    function dispatchRegisteredHandler(id, handler) {
      const now = Date.now(), state = handlerHealth.get(handler) || { failures: 0, quarantinedUntil: 0, recoveries: 0, disabled: false, disabledAt: 0, lastError: '' };
      handlerHealth.set(handler, state); runtimeHealth.lastHandlerId = id;
      // Self-heal: a disabled handler gets one probe after the cooldown. It is
      // not a free pass - the failure budget below is reset, not skipped.
      if (state.disabled && now - Number(state.disabledAt || 0) >= handlerDisableRetryMs) {
        state.disabled = false; state.disabledAt = 0; state.recoveries = 0;
        state.failures = 0; state.quarantinedUntil = 0;
        state.lastAction = 'handler_rearmed_after_disable';
        recordHealthEvent('handler_rearmed', { redId: id, handler: handler.name || 'anonymous', afterMs: handlerDisableRetryMs });
      }
      if (state.disabled || state.quarantinedUntil > now || redDotFailureQueue.get(id)?.retryAt > now) return;
      if (state.quarantinedUntil) {
        state.quarantinedUntil = 0;
        state.lastAction = 'handler_retry_after_quarantine';
        recordHealthEvent('handler_retry_after_quarantine', { redId: id, handler: handler.name || 'anonymous' });
      }
      const markSuccess = () => {
        state.failures = 0; state.lastSuccessAt = Date.now();
        if (state.lastAction === 'handler_retry_after_quarantine') {
          state.lastAction = 'handler_recovered';
          recordHealthEvent('handler_recovered', { redId: id, handler: handler.name || 'anonymous' });
        }
      };
      const markFailure = error => {
        const failedAt = Date.now();
        state.failures++; state.lastError = String(error?.stack ?? error).slice(0, 500); state.lastFailureAt = failedAt; state.lastRedId = id;
        S.lastError = state.lastError;
        deferRedDotAfterFailure(id, handler, failedAt);
        recordHealthEvent('handler_error', { redId: id, handler: handler.name || 'anonymous', error: state.lastError });
        if (state.failures >= handlerFailureLimit) {
          state.failures = 0; state.recoveries++;
          if (state.recoveries >= handlerMaxQuarantines) {
            state.disabled = true; state.disabledAt = failedAt; state.quarantinedUntil = 0; state.lastAction = 'handler_disabled_after_repeated_errors';
            recordHealthEvent('handler_disabled', { redId: id, handler: handler.name || 'anonymous', quarantines: state.recoveries });
          } else {
            state.quarantinedUntil = failedAt + handlerQuarantineMs; state.lastAction = 'handler_quarantined_30s';
            recordHealthEvent('handler_quarantined', { redId: id, handler: handler.name || 'anonymous', until: state.quarantinedUntil, quarantines: state.recoveries });
          }
        }
      };
      try {
        const result = handler(id);
        if (result && typeof result.then === 'function') {
          result.then(markSuccess, markFailure);
        } else markSuccess();
      } catch (error) {
        markFailure(error);
      }
    }

    function compareRedDotPriority(a, b) {
      const aOrder = redDotPriorityOrder(a);
      const bOrder = redDotPriorityOrder(b);
      return comparePriorityOrder(aOrder, bOrder, a, b);
    }

    // hierarchyFor() walks every red-dot panel, and the comparators below call it
    // per comparison — O(n log n) full panel scans per dispatch. Nothing mutates
    // the UI inside a sort, so the order cannot change mid-pass: remember it per
    // id for the duration of one sort instead of recomputing it thousands of
    // times (measured as 3% of the tab's CPU in a CPU profile).
    // var, not let: blockingRedIds() is defined earlier in this closure and may
    // run before this line during initialize(), which would hit the TDZ.
    var priorityOrderMemo = null;
    function redDotPriorityOrder(id) {
      if (!priorityOrderMemo) return __getKVPV11()?.hierarchyFor?.(id)?.order;
      if (!priorityOrderMemo.has(id)) priorityOrderMemo.set(id, __getKVPV11()?.hierarchyFor?.(id)?.order);
      return priorityOrderMemo.get(id);
    }
    function withPriorityOrderMemo(run) {
      const previous = priorityOrderMemo;
      priorityOrderMemo = new Map();
      try { return run(); } finally { priorityOrderMemo = previous; }
    }

    function compareRedDotWaitPriority(a, b) {
      const aFailure = redDotFailureQueue.get(a), bFailure = redDotFailureQueue.get(b), now = Date.now();
      const aFailed = aFailure?.retryAt > now, bFailed = bFailure?.retryAt > now;
      if (aFailed !== bFailed) return aFailed ? 1 : -1;
      if (aFailed && bFailed && aFailure.deferOrder !== bFailure.deferOrder) return aFailure.deferOrder - bFailure.deferOrder;
      const aWait = redDotWaitQueue.get(a), bWait = redDotWaitQueue.get(b);
      const aDeferred = Number(aWait?.deferOrder) > 0, bDeferred = Number(bWait?.deferOrder) > 0;
      if (aDeferred !== bDeferred) return aDeferred ? 1 : -1;
      if (aDeferred && bDeferred && aWait.deferOrder !== bWait.deferOrder) return aWait.deferOrder - bWait.deferOrder;
      // Learner tiebreak only: proven handlers first, distrusted last.
      // Never overrides failure/wait deferral or any safety gate.
      const aTrust = learnerTrust(learnerStats.get(a)), bTrust = learnerTrust(learnerStats.get(b));
      if (aTrust.samples >= 5 && bTrust.samples >= 5 && Math.abs(aTrust.score - bTrust.score) >= 0.3)
        return bTrust.score - aTrust.score;
      return compareRedDotPriority(a, b);
    }

    function refreshRedDotWaitQueue() {
      const now = Date.now();
      if (now - lastRedDotWaitRefreshAt < 250) return new Set(blockingRedIds());
      lastRedDotWaitRefreshAt = now;
      const waiting = new Set(blockingRedIds());
      if (S.quanHung.pending) waiting.add(892);
      for (const id of redDotWaitQueue.keys()) if (!waiting.has(id)) redDotWaitQueue.delete(id);
      for (const id of waiting) {
        let state = redDotWaitQueue.get(id);
        if (!state) {
          const deferOrder = typeof id === 'number' ? ++redDotDeferralSequence : 0;
          state = { since: now, nextMoveAt: now + redDotWaitTimeoutMs, deferOrder };
          redDotWaitQueue.set(id, state);
          if (deferOrder) recordHealthEvent('red_dot_deprioritized_when_blocked', { redId: id, waitedMs: 0 });
        } else if (now >= state.nextMoveAt) {
          state.deferOrder = ++redDotDeferralSequence;
          state.nextMoveAt = now + redDotWaitTimeoutMs;
          recordHealthEvent('red_dot_deprioritized_after_30s', { redId: id, waitedMs: now - state.since });
        }
      }
      return waiting;
    }

    function comparePriorityOrder(aOrder, bOrder, aId, bId) {
      return (Number.isFinite(aOrder) ? aOrder : Number.MAX_SAFE_INTEGER) -
        (Number.isFinite(bOrder) ? bOrder : Number.MAX_SAFE_INTEGER) || aId - bId;
    }

    function compareRegisteredDispatchPriority(a, b) {
      const aFailure = redDotFailureQueue.get(a), bFailure = redDotFailureQueue.get(b), now = Date.now();
      const aFailed = aFailure?.retryAt > now, bFailed = bFailure?.retryAt > now;
      if (aFailed !== bFailed) return aFailed ? 1 : -1;
      if (aFailed && bFailed && aFailure.deferOrder !== bFailure.deferOrder) return aFailure.deferOrder - bFailure.deferOrder;
      const aWait = redDotWaitQueue.get(a), bWait = redDotWaitQueue.get(b);
      const aDeferred = Number(aWait?.deferOrder) > 0, bDeferred = Number(bWait?.deferOrder) > 0;
      if (aDeferred !== bDeferred) return aDeferred ? 1 : -1;
      if (aDeferred && bDeferred && aWait.deferOrder !== bWait.deferOrder) return aWait.deferOrder - bWait.deferOrder;
      if (a === 53 || b === 53) return a === 53 ? -1 : 1;
      return compareRedDotPriority(a, b);
    }

    function dispatchRegisteredHandlers() {
      refreshRedDotFailureQueue();
      refreshRedDotWaitQueue();
      // Only dispatch handlers whose red dot is actually active (plus 892's
      // native fallback below): poll-all used to probe ~159 handlers per
      // tick, most returning red_dot_clear. Pending ACKs are reconciled
      // separately in processPendingAcks, so nothing is starved by this.
      // Wake gating: a handler runs when its dot newly lit, when the 60s
      // resync is due, or 15s after its last run while still lit (chains
      // like compose/smelt keep progressing without 10s poll-all probes).
      const dispatchNow = Date.now(), resyncDue = dispatchNow >= redBus.resyncAt;
      if (resyncDue) redBus.resyncAt = dispatchNow + redResyncMs;
      const ids = withPriorityOrderMemo(() => [...registeredHandlers.keys()]
        .filter(id => !navigatorIds.has(id) && redCatalog.get(id)?.automatic === true && isDirectActionEnabled(id) && api.isActive(id))
        .filter(id => { const awake = resyncDue || redBus.wakeIds.has(id) ||
            dispatchNow - (redBus.lastDispatchAt.get(id) || 0) >= redRewakeMs;
          if (!awake) redBus.skippedSleeping++; return awake; })
        .sort(compareRegisteredDispatchPriority));
      for (const id of ids) { redBus.wakeIds.delete(id); redBus.lastDispatchAt.set(id, dispatchNow); redBus.dispatched++; }
      const otherRedDotReady = ids.some(id => id !== 892 && api.isActive(id) && !(redDotFailureQueue.get(id)?.retryAt > Date.now()));
      const quanHungDeferred = Number(redDotWaitQueue.get(892)?.deferOrder) > 0;
      if (!quanHungDeferred || !otherRedDotReady) {
        if (isDirectActionEnabled(892) && !redActive.has(892) && !redActionInFlight() && Date.now() - S.quanHung.lastFallbackAt >= 500) {
          S.quanHung.lastFallbackAt = Date.now();
          pendingStep('quanHungFallback', S.quanHung, () => { if (quanHungSnapshot().active) runQuanHung(); });
          if (S.quanHung.pending) {
            S.reason = 'quanhung_priority_' + String(S.quanHung.reason || 'waiting');
            return true;
          }
        }
      }
      const dispatched = new Set();

      const dispatchStartedAt = Date.now();
      for (const id of ids) {
        const handler = registeredHandlers.get(id);
        if (!handler || dispatched.has(handler)) continue;
        dispatched.add(handler);
        dispatchRegisteredHandler(id, handler);

        if (id === 53 && api.isActive(53) && S.expGroup.blocking === true &&
          !(Number(redDotWaitQueue.get(53)?.deferOrder) > 0) &&
          !(redDotFailureQueue.get(53)?.retryAt > Date.now())) {
          S.reason = 'red_dot_priority_53_' + String(S.expGroup.reason || 'waiting');
          return true;
        }
      }

      if (!redActionInFlight()) {
        if (isDirectActionEnabled(3)) pendingStep('linhThuDispatch', S.linhThu, () => { if (linhThuState(3).ready) runLinhThu(3); });
        if (isDirectActionEnabled(12) && !S.linhThu.pending && !S.linhThu.bulkBless) pendingStep('mountDispatch', S.mount, () => { if (mountState(12).ready) runMount(12); });
      }
      return false;
    }

    function restartStalledTimer() {
      if (!S.enabled) return;
      const timerMissing = S.timer === null;
      const schedule = __getKVPV14()?.timers?.setInterval ?? W.setInterval;
      const cancel = __getKVPV14()?.timers?.clearInterval ?? W.clearInterval;
      if (typeof schedule !== 'function' || typeof cancel !== 'function') return;
      if (S.stageTimer === null) { S.stageTimer = schedule(tickStageFlow, 1000); S.stageReason = 'timer_restored'; }
      if (S.pendingTimer === null) S.pendingTimer = schedule(tickPending, 1000);
      if (!timerMissing && Date.now() - runtimeHealth.lastTickStartedAt < watchdogTimeoutMs) return;
      if (!timerMissing) cancel(S.timer);
      S.timer = schedule(tick, redScanMs); runtimeHealth.lastRecoveryAt = Date.now();
      runtimeHealth.lastRecovery = timerMissing ? 'red_dot_timer_restored' : 'red_dot_timer_restarted'; runtimeHealth.timerRecoveries++;
      recordHealthEvent(runtimeHealth.lastRecovery, { reason: S.reason });
      S.reason = 'watchdog_red_dot_timer_restarted';
    }

    function bagCapacitySnapshot() {
      const bag = W._Ba?._Ic?._aQ?.ins;
      if (typeof bag?.getBagLeftNumById !== 'function') return { ready: false, reason: 'bag_capacity_api_unavailable', bags: [] };
      const bags = [0, 1, 11].map(type => {
        try {
          const free = Number(bag.getBagLeftNumById(type));
          return Number.isFinite(free) && free >= 0 ? { type, free, full: free === 0 } : { type, free: null, reason: 'slot_count_unavailable' };
        } catch (error) { return { type, free: null, reason: 'slot_count_error', error: String(error?.message ?? error).slice(0, 200) }; }
      });
      return { ready: bag.isBagInited === true, bags };
    }

    // Dung luyen uu tien (Abigail 2026-12-21): tui gan day/full se ket
    // loot, xu ly ngay truoc train/farm (rank 7, sau daily trial 6).
    // Chi doc so o trong tu nhien; guard gia tri van o smeltState.
    function smeltBagPressure() {
      const snap = bagCapacitySnapshot();
      if (!snap.ready) return null;
      const urgent = snap.bags.filter(b => (b.type === 1 || b.type === 11) &&
        Number.isFinite(b.free) && b.free <= 5);
      return urgent.length ? { rank: 7, bags: urgent } : null;
    }

    // Pending ACK reconciliation, shared by the 10s dispatcher tick and the
    // 1s pending timer. Runs BEFORE every priority early-return in tick()
    // (Tien Ton / event hold / daily trial / EXP group / night window) so a
    // sent RPC is never starved of its ACK check while a hold lasts; the
    // 1s timer only reconciles pending + blocked expiry and never forces
    // the 10s model scan (inspectRed stays debounced) or new dispatch.
    // New-work continuations (bulk-bless, chain placement, mail sweep,
    // navigator UI, daily red-dot tasks) stay in tick() after the holds.
    // Baseline tự động hoá toàn bộ: one throwing pending handler must not
    // starve every later handler's ACK (the sweep repeats at 1s, so a
    // single bad native getter used to wedge all pending work until a
    // human reloaded). Isolate each step; a pending whose own timeout
    // logic is unreachable because the handler keeps throwing is parked
    // by backstop after 90s (longest in-handler pending timeout is 45s)
    // into blocked/backoff, so it self-recovers via expireBlocked.
    const pendingErrorAt = new Map();
    function pendingStep(name, task, fn) {
      const stepT0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      try { fn(); }
      catch (e) {
        S.lastError = String(e?.stack ?? e);
        const now = Date.now();
        if (now - (pendingErrorAt.get(name) || 0) >= 60000) {
          pendingErrorAt.set(name, now);
          recordHealthEvent('pending_step_error', { step: name, error: S.lastError.slice(0, 300) });
        }
        const pending = task?.pending;
        if (pending && typeof pending === 'object' && !(pending instanceof Set) && !(pending instanceof Map) &&
            Number.isFinite(Number(pending.at)) && now - Number(pending.at) > 90000) {
          // Park into each task's own blocked store shape (object/Map/Set).
          if (task.blocked instanceof Set) { if (pending.id != null) task.blocked.add(pending.id + '/' + (pending.uid ?? '')); }
          else if (task.blocked instanceof Map) { if (pending.recipe?.id != null) task.blocked.set(pending.recipe.id, pending.recipe.signature); }
          else if (!task.blocked) task.blocked = { before: pending.before, ids: pending.ids?.slice?.(), redId: pending.redId, kind: pending.kind, at: pending.at };
          task.pending = null;
          if ('blocking' in task) task.blocking = false;
          task.reason = 'pending_error_timeout_no_retry';
          restoreBulkBless(task);
          recordHealthEvent('pending_error_parked', { step: name, ageMs: now - Number(pending.at) });
        }
      }
      finally {
        // Per-step cost: names the exact handler eating frame time when
        // slowPendingSweeps rises. Measure-only, never blocks work.
        const ms = Math.max(0, ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - stepT0);
        if (ms > 16) runtimeHealth.slowSteps++;
        if (ms > runtimeHealth.slowestStepMs) {
          runtimeHealth.slowestStepMs = Math.round(ms * 10) / 10;
          runtimeHealth.slowestStepName = name;
        }
      }
    }

    function processPendingAcks(tickAt) {
      // Sweep cost telemetry: this runs every 1s plus 50ms ACK-event
      // sweeps; a slow sweep is frame time stolen from the game. Live
      // max/avg/slow(>16ms) tells whether red-dot still lags the tab.
      const sweepT0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      try { processPendingAcksInner(tickAt); }
      finally {
        const ms = Math.max(0, ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - sweepT0);
        runtimeHealth.pendingSweeps++;
        runtimeHealth.pendingSweepTotalMs += ms;
        runtimeHealth.lastPendingSweepMs = Math.round(ms * 10) / 10;
        if (ms > runtimeHealth.maxPendingSweepMs) runtimeHealth.maxPendingSweepMs = Math.round(ms * 10) / 10;
        if (ms > 16) runtimeHealth.slowPendingSweeps++;
      }
    }
    function processPendingAcksInner(tickAt) {
      pendingStep('inspectRed', null, () => inspectRed());
      pendingStep('expireBlocked', null, () => expireBlocked(tickAt));
      pendingStep('expedition', S.expedition, () => { if (S.expedition.pending && tickAt - S.expedition.lastAckProbeAt >= 250) { S.expedition.lastAckProbeAt = tickAt; runExpeditionTasks(S.expedition.pending.redId); } });
      if (S.expeditionMilestone.pending) pendingStep('expeditionMilestone', S.expeditionMilestone, () => runExpeditionMilestone());
      if (S.quanHung.pending) pendingStep('quanHung', S.quanHung, () => runQuanHung());
      if (S.tombGear.pending) pendingStep('tombGear', S.tombGear, () => runTombGear());
      if (S.xianwei.pending) pendingStep('xianwei', S.xianwei, () => runXianwei());
      if (S.gearStrength.pending) pendingStep('gearStrength', S.gearStrength, () => runGearStrength());
      if (S.soulStone.pending) pendingStep('soulStone', S.soulStone, () => runSoulStone());
      if (S.soulForge.pending) pendingStep('soulForge', S.soulForge, () => runSoulForge());
      if (S.inventoryUse.pending) pendingStep('inventoryUse', S.inventoryUse, () => runInventoryUse());
      for (const key of Object.keys(S.smelt)) if (S.smelt[key].pending) pendingStep('smelt_' + key, S.smelt[key], () => runSmelt(key));
      if (S.compose.pending) pendingStep('compose', S.compose, () => runCompose(S.compose.pending.kind));
      // Clock-owned entry (Abigail 2027-01-01 "boss chiến tuyến phải tự vào"):
      // during the slot window this handler runs even with no pending row, no
      // scene 21/68 presence and no lit red dot — the window + native ready
      // state below decide the entry, not the dot.
      if (S.frontline.pending || [21, 68].includes(frontlineScene()) || frontlineClock().slot) pendingStep('frontline', S.frontline, () => runFrontline());
      if (S.tombBoss.pending || S.tombBoss.blocking) pendingStep('tombBoss', S.tombBoss, () => runTombBoss());
      if (S.treasureFree.pending) pendingStep('treasureFree', S.treasureFree, () => runTreasureFree(S.treasureFree.pending.redId));
      if (S.weeklyWelfare.pending) pendingStep('weeklyWelfare', S.weeklyWelfare, () => runWeekWelfare());
      if (S.jiuXiaoLing.pending) pendingStep('jiuXiaoLing', S.jiuXiaoLing, () => runJiuXiaoLing(S.jiuXiaoLing.pending.redId));
      if (S.weekendConsume.pending) pendingStep('weekendConsume', S.weekendConsume, () => runWeekendConsume());
      if (S.dailyCheckin.pending) pendingStep('dailyCheckin', S.dailyCheckin, () => runDailyCheckin());
      if (S.loginAwards.pending) pendingStep('loginAwards', S.loginAwards, () => runLoginAwards(S.loginAwards.pending.redId));
      if (S.marriage.pending) pendingStep('marriage', S.marriage, () => runMarriage(S.marriage.pending.redId));
      if (S.phucOa.pending) pendingStep('phucOa', S.phucOa, () => runPhucOa(S.phucOa.pending.redId));
      if (S.coBao.pending) pendingStep('coBao', S.coBao, () => runCoBao(S.coBao.pending.redId));
      if (S.onlineReward.pending || (S.enabled && owned())) pendingStep('onlineReward', S.onlineReward, () => runOnlineReward());
      if (S.dailyMonster.pending) pendingStep('dailyMonster', S.dailyMonster, () => runDailyMonster());
      for (const name of freeClaimNames) if (S[name].pending) pendingStep(name, S[name], () => runFreeClaim(name));
      if (S.adventure.blocking && S.adventure.pending?.size > 0) pendingStep('adventure', S.adventure, () => runAdventure());
      if (S.payTurntableReward.pending) pendingStep('payTurntableReward', S.payTurntableReward, () => runPayTurntableReward());
      if (S.happyFrenzy.pending) pendingStep('happyFrenzy', S.happyFrenzy, () => runHappyFrenzy());
      if (S.mail.pending) pendingStep('mail', S.mail, () => runMail());
      if (S.maThan.pending) pendingStep('maThan', S.maThan, () => runMaThan());
      if (S.xianfu.pending?.redId === 84) pendingStep('xianfu', S.xianfu, () => runXianfuTasks());
      else if (S.xianfu.pending) pendingStep('xianfu', S.xianfu, () => runXianfu(S.xianfu.pending.redId));
      if (S.xianfuAppearance.pending) pendingStep('xianfuAppearance', S.xianfuAppearance, () => runXianfuAppearance(S.xianfuAppearance.pending.redId));
      if (S.weaponIllusion.pending) pendingStep('weaponIllusion', S.weaponIllusion, () => runWeaponIllusion(S.weaponIllusion.pending.redId));
      if (S.appearanceIllusion.pending) pendingStep('appearanceIllusion', S.appearanceIllusion, () => runAppearanceIllusion(S.appearanceIllusion.pending.kind, S.appearanceIllusion.pending.redId));
      if (S.thanhVanMeditation.pending) pendingStep('thanhVanMeditation', S.thanhVanMeditation, () => runThanhVanMeditation(S.thanhVanMeditation.pending.redId));
      if (S.mount.pending) pendingStep('mount', S.mount, () => runMount(S.mount.pending.redId));
      if (S.linhThu.pending) pendingStep('linhThu', S.linhThu, () => runLinhThu(S.linhThu.pending.redId));
      if (S.tienThe.pending) pendingStep('tienThe', S.tienThe, () => runTienThe());
      if (S.tienDan.pending) pendingStep('tienDan', S.tienDan, () => runTienDan());
      if (S.runeResolve.pending) pendingStep('runeResolve', S.runeResolve, () => runRuneResolve());
      if (S.weaponSoul.pending) pendingStep('weaponSoul', S.weaponSoul, () => runWeaponSoul());
      if (S.wingSoul.pending) pendingStep('wingSoul', S.wingSoul, () => runWingSoul());
      if (S.cloakSoul.pending) pendingStep('cloakSoul', S.cloakSoul, () => runCloakSoul());
      if (S.fashionSoul.pending) pendingStep('fashionSoul', S.fashionSoul, () => runAppearanceSoul('fashion'));
      if (S.armSoul.pending) pendingStep('armSoul', S.armSoul, () => runAppearanceSoul('arm'));
      if (S.bloodline.pending) pendingStep('bloodline', S.bloodline, () => runMoshen(657));
      if (S.soulEating.pending) pendingStep('soulEating', S.soulEating, () => runMoshen(656));
      if (S.transform.pending) pendingStep('transform', S.transform, () => runTransform());
      if (S.thanThuStrength.pending) pendingStep('thanThuStrength', S.thanThuStrength, () => runThanThuStrength());
      if (S.magicQuick.pending) pendingStep('magicQuick', S.magicQuick, () => runMagicQuick());
      if (S.faBaoQuick.pending) pendingStep('faBaoQuick', S.faBaoQuick, () => runFaBaoQuick());
      pendingStep('observeSvip', null, () => observeSvip());
      try { if ((__getKVPV11()?.statusLite?.()??__getKVPV11()?.status?.())?.pending === true) __getKVPV11()?.sync?.(); } catch (e) { S.lastError = String(e); }
    }
    // Shared dispatch gate for the 10s tick and the ACK-chain continuation:
    // night window, Tiên Tôn, Đua Thuyền Rồng 15:00-15:30 (75 owns the team;
    // red-dot team-creating handlers must not delay the race), daily/event
    // holds, user UI and priority popups all yield.
    function dispatchHoldReason() {
      if (W.KVPV_TQ_FOCUS?.nightWindow?.() === true) return 'night_tq_only';
      const tienTon = (__getKVPV13()?.statusLite?.()??__getKVPV13()?.status?.()), daily = __getKVPV3();
      if (tienTon?.enabled === true && tienTon.withinHours === true && Number(tienTon.challengeLeft) > 0 &&
        daily?.config?.enableTienTonAuto !== false && W.KVPV?.events?.config?.enabled !== false)
        return 'event_priority_tien_ton';
      const boat = (W.KVPV_DRAGON_BOAT_AUTO?.statusLite?.()??W.KVPV_DRAGON_BOAT_AUTO?.status?.());
      if (boat?.withinHours === true && boat?.phase !== 'done' &&
        W.KVPV?.events?.config?.enabled !== false)
        return 'event_priority_dragon_boat';
      const dailyProgress = daily?.redDotTick?.();
      if (dailyProgress?.eventPriority) return 'event_priority_' + String(dailyProgress.job || 'scheduled');
      const eventHold = __getKVPV6()?.hold?.();
      if (eventHold) return 'event_priority_' + (eventHold.mode || 'auto') + '_' + String(eventHold.key || 'scheduled');
      const leaseGate = W.KVPV_BOT_MANAGER?.canRun?.('01-red-dot-module.js', 'scene');
      if (leaseGate && leaseGate.ok === false) return leaseGate.reason;
      const uiGate = W.KVPV_BOT_MANAGER?.canRun?.('01-red-dot-module.js', 'ui');
      if (uiGate && uiGate.ok === false) return uiGate.reason;
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) return 'user_using_ui';
      if (__getKVPV2()?.beforeTask?.() === true) return 'priority_popup';
      return '';
    }

    function tickPending() {
      try {
        const confirmedBefore = S.confirmed;
        processPendingAcks(Date.now());
        // A server ACK is a change event: wake lit handlers for the next
        // chain step instead of waiting out the rewake window.
        if (S.confirmed !== confirmedBefore)
          for (const id of redActive) redBus.wakeIds.add(id);
        if (S.mailEventDue && !dispatchHoldReason()) {
          S.mailEventDue = false;
          pendingStep('mailEvent', S.mail, () => { if (mailModel()?.hasEml) runMail(); });
        }
        if (S.coBaoEventDue && !dispatchHoldReason()) {
          S.coBaoEventDue = false;
          if (!S.coBao.pending && (S.coBao.chainPlacement || api.isActive(159)))
            pendingStep('coBaoEvent', S.coBao, () => runCoBao(159));
        }
        const smeltPressure = smeltBagPressure();
        if (smeltPressure && Date.now() >= Number(W.__KVPV_USER_UI_UNTIL || 0) &&
            __getKVPV2()?.beforeTask?.() !== true) {
          S.smeltPressure = smeltPressure;
          for (const key of Object.keys(S.smelt)) if (!S.smelt[key].pending)
            pendingStep('smeltBagFull_' + key, S.smelt[key], () => runSmelt(key));
        } else if (S.smeltProbeDueAt && Date.now() >= S.smeltProbeDueAt && !smeltHoldReason()) {
          const probeDelay = S.smeltProbeFirstAt ? Date.now() - S.smeltProbeFirstAt : 0;
          runtimeHealth.smeltProbeRuns++; runtimeHealth.smeltProbeDelayTotalMs += probeDelay;
          if (probeDelay > runtimeHealth.smeltProbeDelayMaxMs) runtimeHealth.smeltProbeDelayMaxMs = probeDelay;
          S.smeltProbeDueAt = 0; S.smeltProbeFirstAt = 0;
          S.lastSmeltProbeAt = Date.now();
          for (const key of Object.keys(S.smelt)) if (!S.smelt[key].pending) pendingStep('smeltBagProbe_' + key, S.smelt[key], () => runSmelt(key));
        }
        if (S.smeltHolyProbeDueAt && Date.now() >= S.smeltHolyProbeDueAt && !smeltHoldReason()) {
          S.smeltHolyProbeDueAt = 0; S.smeltHolyProbeFirstAt = 0;
          if (!S.smelt.holy.pending) pendingStep('smeltHolyProbe', S.smelt.holy, () => runSmelt('holy'));
        }
        // ACK-chain smoothness: a confirmed step used to wait for the next
        // 10s dispatch tick even though handler cooldowns are ~0.7-2.5s.
        // Dispatch the next step on this 1s tick instead (handlers still
        // enforce their own cooldown/pending/guards). Worst-case chain step
        // latency drops from ~10s to ~1s + cooldown.
        if (S.confirmed > confirmedBefore) S.chainDispatchDue = true;
        if (S.chainDispatchDue && !dispatchHoldReason() && W.KVPV_BOT_MANAGER?.acquire?.('ui', '01-red-dot-module.js', 2500)?.ok !== false) {
          S.chainDispatchDue = false;
          dispatchRegisteredHandlers();
        }
      }
      catch (e) {
        S.lastError = String(e?.stack ?? e);
        recordHealthEvent('pending_tick_error', { error: S.lastError.slice(0, 500) });
      }
    }

    function smeltOnlyTick() {
      if (S.enabled || W.__KVPV_UNIVERSAL_HALTED) return;
      try {
        processPendingAcks(Date.now());
        for (const key of Object.keys(S.smelt)) pendingStep('smeltOnly_' + key, S.smelt[key], () => runSmelt(key));
      } catch (e) { S.lastError = String(e?.stack ?? e); }
    }

    function tick() {
      if (!S.enabled) { const tickAt0=Date.now(); if(tickAt0-(S.lastSmeltProbeAt||0)>=3000){S.lastSmeltProbeAt=tickAt0; for(const key of Object.keys(S.smelt)) if(!S.smelt[key].pending) pendingStep('smeltProbe_'+key,S.smelt[key],()=>runSmelt(key));} return; }
      const tickAt = Date.now();
      if (tickAt - lastTickAt < 1) return;
      lastTickAt = tickAt;
      runtimeHealth.lastTickStartedAt = tickAt;
      let tickFailed = false;
      try {
        processPendingAcks(tickAt);
        // Quick-smelt scan runs BEFORE the dispatch hold return: event /
        // lease / night holds used to starve the 30s probe for whole
        // farm/event sessions. In-place RPC, smeltContext() still yields
        // to user UI / priority popup inside runSmelt.
        if (tickAt - (S.lastSmeltProbeAt || 0) >= 10000) {
          S.lastSmeltProbeAt = tickAt; S.smeltProbeDueAt = 0; S.smeltProbeFirstAt = 0;
          for (const key of Object.keys(S.smelt)) if (!S.smelt[key].pending) pendingStep('smeltProbe_' + key, S.smelt[key], () => runSmelt(key));
        }
        // Daily trial first (Abigail 2026-12-21, rank 6): sync it BEFORE
        // the red-dot dispatch hold, whose scene/ui lease gate (rank 35)
        // used to starve trial behind an ordinary daily job. Trial itself
        // yields to a timed big-event hold inside its tick.
        const dailyTrial = __getKVPV4();
        if (dailyTrial) {
          const trial = dailyTrial.sync?.() ?? dailyTrial.status?.();
          if (trial?.inFlight === true || dailyTrial.hasPriority?.() === true) {
            S.reason = 'daily_trial_priority_' + String(trial?.phase || 'ready'); return;
          }
        }
        // Red dot = change detection; opcode = the call. Free treasure fires
        // from model state (isFirst + feature open), not from the dot being lit,
        // and does not wait on event/boss dispatch holds: it only sends
        // TWeX [type,0,false,false] under its own safe-context gate.
        if (!S.treasureFree.pending && !S.treasureFree.blocking)
          pendingStep('treasureFreeOpcode', S.treasureFree, () => sweepTreasureFreeOpcode());
        const holdReason = dispatchHoldReason();
        if (holdReason && holdReason !== 'user_using_ui' && holdReason !== 'priority_popup') { S.reason = holdReason; return; }
        const expTeamState = __getKVPV12()?.status?.();
        const expMainId = String(__getKVPV3()?.config?.tinhThanMainId || window.__KVPV_OWN_ACTOR_ID || ''), expPair = [expMainId, String(__getKVPV3()?.config?.tinhThanCloneId || '')].sort(), expSession = expTeamState?.session;
        S.expGroup.blocking = expSession?.type === 2 && expSession.leader === expMainId && expSession.ids?.length === 2 && expPair.every(__captureESMFunction((__esmLocal383 = (id => expSession.ids.includes(id))), ""));
        if (S.expGroup.blocking) { S.expGroup.reason = String(expTeamState.reason || 'group_dungeon_active'); S.reason = 'group_exp_priority_' + S.expGroup.reason; return; }
        else if (!api.isActive(53)) S.expGroup.reason = 'red_dot_clear';
        pendingStep('refreshThanhVan', null, () => refreshThanhVanRedDots());
        pendingStep('refreshCloak', null, () => refreshCloakRedDots());
        inspectRed(true);
        pendingStep('syncBuiltInHandlers', null, () => syncBuiltInHandlers());
        if (!S.inventoryUse.pending && tickAt - S.inventoryUse.lastBagFullProbeAt >= 1000 && !api.isActive(118)) {
          pendingStep('inventoryBagFull', S.inventoryUse, () => { if (clonePropBagFull()) { S.inventoryUse.lastBagFullProbeAt = tickAt; runInventoryUse(); } });
        }
        if (!S.coBao.pending && S.coBao.chainPlacement) pendingStep('coBaoChain', S.coBao, () => runCoBao(159));
        if (S.adventure.blocking) pendingStep('adventureTick', S.adventure, () => runAdventure());
        if (!S.mail.pending) pendingStep('mailTick', S.mail, () => { if (mailModel()?.hasEml) runMail(); });
        if (!S.mount.pending && S.mount.bulkBless) {
          if (isDirectActionEnabled(12) && mountState(12).ready) runMount(12);
          else restoreBulkBless(S.mount);
        }
        if (!S.linhThu.pending && S.linhThu.bulkBless) {
          if (isDirectActionEnabled(3) && linhThuState(3).ready) runLinhThu(3);
          else restoreBulkBless(S.linhThu);
        }
        try { __getKVPV11()?.sync?.(); } catch (e) { S.lastError = String(e); __getKVPV14()?.diagnostics?.record?.(e); }
        try { __getKVPV10()?.tick?.(); } catch (e) { S.lastError = String(e?.stack ?? e); __getKVPV14()?.diagnostics?.record?.(e); }
        const userBusy = Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0);
        const popup = __getKVPV2()?.beforeTask?.() === true;
        if (!userBusy && !popup) {
          if (W.KVPV_BOT_MANAGER?.acquire?.('ui', '01-red-dot-module.js', 2500)?.ok !== false &&
              dispatchRegisteredHandlers()) return;
        }
        const auditSig = redActive.size + ':' + [...redActive].slice(0, 16).join(',');
        if (tickAt - auditAt >= 250 && auditSig !== auditSignature) {
          auditSignature = auditSig;
          redAudit = [...redActive].slice(0, 256).map(__captureESMFunction((__esmLocal386 = (id => ({ id, handlers: handlersFor(id) }))), ""));
          auditAt = tickAt;
        }
        const pending = blockingRedIds();
        if (pending.length) {
          S.reason = 'red_dot_priority_' + pending.slice(0, 8).join('_'); return;
        }
        if (S.mail.pending) { S.reason = 'red_dot_priority_mail'; return; }
        if (userBusy) { S.reason = 'user_using_ui'; return; }
        if (popup) { S.reason = 'priority_popup'; return; }
        const scene = W._Ba?._$a;
        if (scene?.SceneUtil?.isCommonScene !== true || scene?._yo?.ins?.isInMission === true ||
          W._Ba?._rJ?._O$?.ins?.isDead === true || (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner ||
          __getKVPV6()?.hold?.()) {
          S.reason = 'red_clear_waiting_safe_stage_context'; return;
        }
        S.reason = 'red_dot_idle_stage_flow_' + S.stageReason;
      } catch (e) {
        tickFailed = true; runtimeHealth.consecutiveTickErrors++;
        S.lastError = String(e?.stack ?? e); S.reason = 'error';
        recordHealthEvent('dispatcher_tick_error', { count: runtimeHealth.consecutiveTickErrors, error: S.lastError.slice(0, 500) });
      } finally {
        runtimeHealth.lastTickCompletedAt = Date.now();
        runtimeHealth.lastTickDurationMs = runtimeHealth.lastTickCompletedAt - tickAt;
        runtimeHealth.tickRuns++; runtimeHealth.tickDurationTotalMs += runtimeHealth.lastTickDurationMs;
        if (runtimeHealth.lastTickDurationMs > runtimeHealth.maxTickDurationMs) runtimeHealth.maxTickDurationMs = runtimeHealth.lastTickDurationMs;
        if (runtimeHealth.lastTickDurationMs >= 50) runtimeHealth.slowTicks++;
        if (!tickFailed) runtimeHealth.consecutiveTickErrors = 0;
      }
    }
    __esmLocal382 = tick;

    /* ---- stop / start / register / syncBuiltInHandlers ---- */
    function stop() {
      // A stop observed while owned and not halted is the manual/profile-off
      // proof remainingWork() needs; reload stops the old closure, whose API
      // is replaced, so it cannot leak into the new closure's slice.
      if (owned() && !W.__KVPV_UNIVERSAL_HALTED) S.manualOffAt = Date.now();
      S.enabled = false; S.reason = 'stopped'; stopAdventure();
      restoreBulkBless(S.mount); restoreBulkBless(S.linhThu);
      if (S.timer !== null) (__getKVPV14()?.timers?.clearInterval ?? W.clearInterval)(S.timer);
      if (S.stageTimer !== null) (__getKVPV14()?.timers?.clearInterval ?? W.clearInterval)(S.stageTimer);
      if (S.pendingTimer !== null) (__getKVPV14()?.timers?.clearInterval ?? W.clearInterval)(S.pendingTimer);
      if (watchdogTimer !== null) { (__getKVPV14()?.timers?.clearInterval ?? W.clearInterval)(watchdogTimer); watchdogTimer = null; }
      if (S.xianfu.watcher) { try { W._Sa?.notify?.off?.(5410, S.xianfu, S.xianfu.ackOk); W._Sa?.notify?.off?.(5411, S.xianfu, S.xianfu.ackErr); } catch { } S.xianfu.watcher = false; S.xianfu.ackOk = S.xianfu.ackErr = null; }
      if (smeltAckRegistered.size) { for (const key of smeltAckRegistered) { try { if (key === 'bag') W._Sa?.notify?.off?.(5078, smeltAckOwner, onBagChanged); else if (key === 'bagInit') W._Sa?.notify?.off?.(5074, smeltAckOwner, onBagChanged); else if (key === 'bagNew') W._Sa?.notify?.off?.(5079, smeltAckOwner, smeltAckCallbacks.bagNew); else if (key === 'fusionInfo') W._Sa?.notify?.off?.(5080, smeltAckOwner, smeltAckCallbacks.fusionInfo); else if (key === 'wear') W._Sa?.notify?.off?.(5082, smeltAckOwner, smeltAckCallbacks.wear); else if (key === 'holyWear') W._Sa?.notify?.off?.(5056, smeltAckOwner, smeltAckCallbacks.holyWear); else if (key === 'holyInfo') W._Sa?.notify?.off?.(5764, smeltAckOwner, smeltAckCallbacks.holyInfo); else if (key === 'equipStr') W._Sa?.notify?.off?.(6295, smeltAckOwner, smeltAckCallbacks.equipStr); else if (key === 'equipRank') W._Sa?.notify?.off?.(6296, smeltAckOwner, smeltAckCallbacks.equipRank); else if (key === 'taskAward') W._Sa?.notify?.off?.(5084, smeltAckOwner, smeltAckCallbacks.taskAward); else if (key === 'taskGot') W._Sa?.notify?.off?.(5085, smeltAckOwner, smeltAckCallbacks.taskGot); else if (key === 'taskDone') W._Sa?.notify?.off?.(5086, smeltAckOwner, smeltAckCallbacks.taskDone); else if (key === 'mailState') W._Sa?.notify?.off?.(5087, smeltAckOwner, smeltAckCallbacks.mailState); else if (key === 'magicInit') W._Sa?.notify?.off?.(5090, smeltAckOwner, smeltAckCallbacks.magicInit); else if (key === 'magicUpd') W._Sa?.notify?.off?.(5091, smeltAckOwner, smeltAckCallbacks.magicUpd); else if (key === 'magicAct') W._Sa?.notify?.off?.(5420, smeltAckOwner, smeltAckCallbacks.magicAct); else if (key === 'rideMagic') W._Sa?.notify?.off?.(5202, smeltAckOwner, smeltAckCallbacks.rideMagic); else if (key === 'rideRefine') W._Sa?.notify?.off?.(5204, smeltAckOwner, smeltAckCallbacks.rideRefine); else if (key === 'advPoint') W._Sa?.notify?.off?.(5473, smeltAckOwner, smeltAckCallbacks.advPoint); else if (key === 'advList') W._Sa?.notify?.off?.(5474, smeltAckOwner, smeltAckCallbacks.advList); else if (key === 'xianfuInfo') W._Sa?.notify?.off?.(5412, smeltAckOwner, smeltAckCallbacks.xianfuInfo); else if (key === 'xianfuRel') W._Sa?.notify?.off?.(5413, smeltAckOwner, smeltAckCallbacks.xianfuRel); else if (key === 'resolveReply') W._Sa?.notify?.off?.(5226, smeltAckOwner, smeltAckCallbacks.resolveReply); else if (key === 'petRefine') W._Sa?.notify?.off?.(5095, smeltAckOwner, smeltAckCallbacks.petRefine); else if (key === 'awardLv') W._Sa?.notify?.off?.(5099, smeltAckOwner, smeltAckCallbacks.awardLv); else if (key === 'cpAward') W._Sa?.notify?.off?.(5104, smeltAckOwner, smeltAckCallbacks.cpAward); else if (key === 'helpInfo') W._Sa?.notify?.off?.(5105, smeltAckOwner, smeltAckCallbacks.helpInfo); else if (key === 'insp') W._Sa?.notify?.off?.(5107, smeltAckOwner, smeltAckCallbacks.insp); else if (key === 'inspState') W._Sa?.notify?.off?.(5108, smeltAckOwner, smeltAckCallbacks.inspState); else if (key === 'autoInsp') W._Sa?.notify?.off?.(5109, smeltAckOwner, smeltAckCallbacks.autoInsp); else if (key === 'cpTimes') W._Sa?.notify?.off?.(5110, smeltAckOwner, smeltAckCallbacks.cpTimes); else if (key === 'cpUpd') W._Sa?.notify?.off?.(5111, smeltAckOwner, smeltAckCallbacks.cpUpd); else if (key === 'broadEnd') W._Sa?.notify?.off?.(5112, smeltAckOwner, smeltAckCallbacks.broadEnd); else if (key === 'broadWare') W._Sa?.notify?.off?.(5113, smeltAckOwner, smeltAckCallbacks.broadWare); else if (key === 'broadIncome') W._Sa?.notify?.off?.(5114, smeltAckOwner, smeltAckCallbacks.broadIncome); else if (key === 'broadStar') W._Sa?.notify?.off?.(5115, smeltAckOwner, smeltAckCallbacks.broadStar); else if (key === 'updRecord') W._Sa?.notify?.off?.(5116, smeltAckOwner, smeltAckCallbacks.updRecord); else if (key === 'joinAward') W._Sa?.notify?.off?.(5117, smeltAckOwner, smeltAckCallbacks.joinAward); else if (key === 'ranks') W._Sa?.notify?.off?.(5119, smeltAckOwner, smeltAckCallbacks.ranks); else if (key === 'synTime') W._Sa?.notify?.off?.(5118, smeltAckOwner, smeltAckCallbacks.synTime); else if (key === 'bsTimes') W._Sa?.notify?.off?.(5120, smeltAckOwner, smeltAckCallbacks.bsTimes); else if (key === 'bsPrompt') W._Sa?.notify?.off?.(5121, smeltAckOwner, smeltAckCallbacks.bsPrompt); else if (key === 'bsDeath') W._Sa?.notify?.off?.(5122, smeltAckOwner, smeltAckCallbacks.bsDeath); else if (key === 'cpScene') W._Sa?.notify?.off?.(5123, smeltAckOwner, smeltAckCallbacks.cpScene); else if (key === 'sceneOp') W._Sa?.notify?.off?.(5124, smeltAckOwner, smeltAckCallbacks.sceneOp); else if (key === 'preAct') W._Sa?.notify?.off?.(5125, smeltAckOwner, smeltAckCallbacks.preAct); else if (key === 'impAct') W._Sa?.notify?.off?.(5126, smeltAckOwner, smeltAckCallbacks.impAct); else if (key === 'namAct') W._Sa?.notify?.off?.(5127, smeltAckOwner, smeltAckCallbacks.namAct); else if (key === 'namedInfo') W._Sa?.notify?.off?.(5128, smeltAckOwner, smeltAckCallbacks.namedInfo); else if (key === 'dtInit') W._Sa?.notify?.off?.(5129, smeltAckOwner, smeltAckCallbacks.dtInit); else if (key === 'dtUpd') W._Sa?.notify?.off?.(5130, smeltAckOwner, smeltAckCallbacks.dtUpd); else if (key === 'soulReply') W._Sa?.notify?.off?.(5131, smeltAckOwner, smeltAckCallbacks.soulReply); else if (key === 'signInfo') W._Sa?.notify?.off?.(5132, smeltAckOwner, smeltAckCallbacks.signInfo); else if (key === 'signResult') W._Sa?.notify?.off?.(5133, smeltAckOwner, smeltAckCallbacks.signResult); else if (key === 'bsDic') W._Sa?.notify?.off?.(5134, smeltAckOwner, smeltAckCallbacks.bsDic); else if (key === 'bsDic2') W._Sa?.notify?.off?.(5135, smeltAckOwner, smeltAckCallbacks.bsDic2); else if (key === 'actOpen') W._Sa?.notify?.off?.(5136, smeltAckOwner, smeltAckCallbacks.actOpen); else if (key === 'actOpenReply') W._Sa?.notify?.off?.(5137, smeltAckOwner, smeltAckCallbacks.actOpenReply); else if (key === 'actOpen2') W._Sa?.notify?.off?.(5138, smeltAckOwner, smeltAckCallbacks.actOpen2); else if (key === 'fcState') W._Sa?.notify?.off?.(5139, smeltAckOwner, smeltAckCallbacks.fcState); else if (key === 'seveDay') W._Sa?.notify?.off?.(5140, smeltAckOwner, smeltAckCallbacks.seveDay); else if (key === 'curLv') W._Sa?.notify?.off?.(5143, smeltAckOwner, smeltAckCallbacks.curLv); else if (key === 'guide') W._Sa?.notify?.off?.(5144, smeltAckOwner, smeltAckCallbacks.guide); else if (key === 'curLv2') W._Sa?.notify?.off?.(5146, smeltAckOwner, smeltAckCallbacks.curLv2); else if (key === 'guide2') W._Sa?.notify?.off?.(5147, smeltAckOwner, smeltAckCallbacks.guide2); else if (key === 'cardPick') W._Sa?.notify?.off?.(5148, smeltAckOwner, smeltAckCallbacks.cardPick); else if (key === 'cardPickCfg') W._Sa?.notify?.off?.(5149, smeltAckOwner, smeltAckCallbacks.cardPickCfg); else if (key === 'pickMove') W._Sa?.notify?.off?.(5150, smeltAckOwner, smeltAckCallbacks.pickMove); else if (key === 'pickMove2') W._Sa?.notify?.off?.(5151, smeltAckOwner, smeltAckCallbacks.pickMove2); else if (key === 'curLv3') W._Sa?.notify?.off?.(5153, smeltAckOwner, smeltAckCallbacks.curLv3); else if (key === 'guideList') W._Sa?.notify?.off?.(5154, smeltAckOwner, smeltAckCallbacks.guideList); else if (key === 'curGuide') W._Sa?.notify?.off?.(5155, smeltAckOwner, smeltAckCallbacks.curGuide); else if (key === 'forceFurniture') W._Sa?.notify?.off?.(5156, smeltAckOwner, smeltAckCallbacks.forceFurniture); else if (key === 'clockTm') W._Sa?.notify?.off?.(5157, smeltAckOwner, smeltAckCallbacks.clockTm); else if (key === 'speedRate') W._Sa?.notify?.off?.(5158, smeltAckOwner, smeltAckCallbacks.speedRate); else if (key === 'dUpVal') W._Sa?.notify?.off?.(5159, smeltAckOwner, smeltAckCallbacks.dUpVal); else if (key === 'xO1') W._Sa?.notify?.off?.(5160, smeltAckOwner, smeltAckCallbacks.xO1); else if (key === 'xO2') W._Sa?.notify?.off?.(5161, smeltAckOwner, smeltAckCallbacks.xO2); else if (key === 'xO3') W._Sa?.notify?.off?.(5162, smeltAckOwner, smeltAckCallbacks.xO3); else if (key === 'xO4') W._Sa?.notify?.off?.(5163, smeltAckOwner, smeltAckCallbacks.xO4); else if (key === 'updUnit') W._Sa?.notify?.off?.(5164, smeltAckOwner, smeltAckCallbacks.updUnit); else if (key === 'updRich') W._Sa?.notify?.off?.(5165, smeltAckOwner, smeltAckCallbacks.updRich); else if (key === 'guideInfo') W._Sa?.notify?.off?.(5166, smeltAckOwner, smeltAckCallbacks.guideInfo); else if (key === 'guideInfo2') W._Sa?.notify?.off?.(5167, smeltAckOwner, smeltAckCallbacks.guideInfo2); else if (key === 'guideInfo3') W._Sa?.notify?.off?.(5168, smeltAckOwner, smeltAckCallbacks.guideInfo3); else if (key === 'checkRp') W._Sa?.notify?.off?.(5171, smeltAckOwner, smeltAckCallbacks.checkRp); else if (key === 'checkRp2') W._Sa?.notify?.off?.(5172, smeltAckOwner, smeltAckCallbacks.checkRp2); else if (key === 'giftPoint') W._Sa?.notify?.off?.(5173, smeltAckOwner, smeltAckCallbacks.giftPoint); else if (key === 'evt5174') W._Sa?.notify?.off?.(5174, smeltAckOwner, smeltAckCallbacks.evt5174); else if (key === 'smallGame') W._Sa?.notify?.off?.(5175, smeltAckOwner, smeltAckCallbacks.smallGame); else if (key === 'guideEvt') W._Sa?.notify?.off?.(5176, smeltAckOwner, smeltAckCallbacks.guideEvt); else if (key === 'chanKhi') W._Sa?.notify?.off?.(5177, smeltAckOwner, smeltAckCallbacks.chanKhi); else if (key === 'evt5178') W._Sa?.notify?.off?.(5178, smeltAckOwner, smeltAckCallbacks.evt5178); else if (key === 'rp5179') W._Sa?.notify?.off?.(5179, smeltAckOwner, smeltAckCallbacks.rp5179); else if (key === 'maxFi') W._Sa?.notify?.off?.(5180, smeltAckOwner, smeltAckCallbacks.maxFi); else if (key === 'goldN') W._Sa?.notify?.off?.(5181, smeltAckOwner, smeltAckCallbacks.goldN); else if (key === 'money') W._Sa?.notify?.off?.(5182, smeltAckOwner, smeltAckCallbacks.money); else if (key === 'catchEvt') W._Sa?.notify?.off?.(5183, smeltAckOwner, smeltAckCallbacks.catchEvt); else if (key === 'customize') W._Sa?.notify?.off?.(5184, smeltAckOwner, smeltAckCallbacks.customize); else if (key === 'nguyenBao') W._Sa?.notify?.off?.(5185, smeltAckOwner, smeltAckCallbacks.nguyenBao); else if (key === 'customize2') W._Sa?.notify?.off?.(5186, smeltAckOwner, smeltAckCallbacks.customize2); else if (key === 'customize3') W._Sa?.notify?.off?.(5187, smeltAckOwner, smeltAckCallbacks.customize3); else if (key === 'evt5189') W._Sa?.notify?.off?.(5189, smeltAckOwner, smeltAckCallbacks.evt5189); else if (key === 'smallGame2') W._Sa?.notify?.off?.(5190, smeltAckOwner, smeltAckCallbacks.smallGame2); else if (key === 'guide2Evt') W._Sa?.notify?.off?.(5191, smeltAckOwner, smeltAckCallbacks.guide2Evt); else if (key === 'chanKhi2') W._Sa?.notify?.off?.(5192, smeltAckOwner, smeltAckCallbacks.chanKhi2); else if (key === 'mainRp') W._Sa?.notify?.off?.(5194, smeltAckOwner, smeltAckCallbacks.mainRp); else if (key === 'oneKey') W._Sa?.notify?.off?.(5195, smeltAckOwner, smeltAckCallbacks.oneKey); else if (key === 'oneKey2') W._Sa?.notify?.off?.(5196, smeltAckOwner, smeltAckCallbacks.oneKey2); else if (key === 'oneKey3') W._Sa?.notify?.off?.(5197, smeltAckOwner, smeltAckCallbacks.oneKey3); else if (key === 'evt5198') W._Sa?.notify?.off?.(5198, smeltAckOwner, smeltAckCallbacks.evt5198); else if (key === 'equip5199') W._Sa?.notify?.off?.(5199, smeltAckOwner, smeltAckCallbacks.equip5199); else if (key === 'thayThe') W._Sa?.notify?.off?.(5200, smeltAckOwner, smeltAckCallbacks.thayThe); else if (key === 'searchSelect') W._Sa?.notify?.off?.(5201, smeltAckOwner, smeltAckCallbacks.searchSelect); else if (key === 'evt5206') W._Sa?.notify?.off?.(5206, smeltAckOwner, smeltAckCallbacks.evt5206); else if (key === 'evt5207') W._Sa?.notify?.off?.(5207, smeltAckOwner, smeltAckCallbacks.evt5207); else if (key === 'checkRp5208') W._Sa?.notify?.off?.(5208, smeltAckOwner, smeltAckCallbacks.checkRp5208); else if (key === 'bornLev') W._Sa?.notify?.off?.(5209, smeltAckOwner, smeltAckCallbacks.bornLev); else if (key === 'checkRp5211') W._Sa?.notify?.off?.(5211, smeltAckOwner, smeltAckCallbacks.checkRp5211); else if (key === 'skill5212') W._Sa?.notify?.off?.(5212, smeltAckOwner, smeltAckCallbacks.skill5212); else if (key === 'skill5213') W._Sa?.notify?.off?.(5213, smeltAckOwner, smeltAckCallbacks.skill5213); else if (key === 'evt5214') W._Sa?.notify?.off?.(5214, smeltAckOwner, smeltAckCallbacks.evt5214); else if (key === 'dotDis5215') W._Sa?.notify?.off?.(5215, smeltAckOwner, smeltAckCallbacks.dotDis5215); else if (key === 'dotDis5216') W._Sa?.notify?.off?.(5216, smeltAckOwner, smeltAckCallbacks.dotDis5216); else if (key === 'evt5217') W._Sa?.notify?.off?.(5217, smeltAckOwner, smeltAckCallbacks.evt5217); else if (key === 'evt5218') W._Sa?.notify?.off?.(5218, smeltAckOwner, smeltAckCallbacks.evt5218); else if (key === 'upLevaeRp') W._Sa?.notify?.off?.(5219, smeltAckOwner, smeltAckCallbacks.upLevaeRp); else if (key === 'dotDis5220') W._Sa?.notify?.off?.(5220, smeltAckOwner, smeltAckCallbacks.dotDis5220); else if (key === 'cuongHoa5221') W._Sa?.notify?.off?.(5221, smeltAckOwner, smeltAckCallbacks.cuongHoa5221); else if (key === 'dotDis5222') W._Sa?.notify?.off?.(5222, smeltAckOwner, smeltAckCallbacks.dotDis5222); else if (key === 'evt5223') W._Sa?.notify?.off?.(5223, smeltAckOwner, smeltAckCallbacks.evt5223); else if (key === 'evt5224') W._Sa?.notify?.off?.(5224, smeltAckOwner, smeltAckCallbacks.evt5224); else if (key === 'mail') W._Sa?.notify?.off?.(5088, smeltAckOwner, smeltAckCallbacks.mail); else if (key === 'coBao') W._Sa?.notify?.off?.(5601, smeltAckOwner, smeltAckCallbacks.coBao); else W._Sa?.notify?.off?.(smeltSpecs[key].event, smeltAckOwner, smeltAckCallbacks[key]); } catch { } } smeltAckRegistered.clear(); smeltAckEventsReady = false; }
      S.smeltProbeDueAt = 0; S.smeltProbeFirstAt = 0;
      // Sweep timer can be armed by compose/adventure ACKs even when the
      // smelt cluster never registered; clear unconditionally + dues.
      if (smeltAckSweepTimer !== null) { clearTimeout(smeltAckSweepTimer); smeltAckSweepTimer = null; }
      S.mailEventDue = false; S.coBaoEventDue = false; S.chainDispatchDue = false;
      if (composeAckCallback) { try { W._Sa?.notify?.off?.(5225, composeAckOwner, composeAckCallback); } catch { } composeAckCallback = null; composeAckOwner = null; }
      S.timer = null; S.stageTimer = null; S.pendingTimer = null; S.stageReason = 'stopped';
      // Smelt survives red-dot off (preset Chi TQ live bug): keep a
      // 1s smelt-only timer; universal halt / not-owned still gate sends.
      if (S.smeltTimer === null && !W.__KVPV_UNIVERSAL_HALTED) {
        const schedule = __getKVPV14()?.timers?.setInterval ?? W.setInterval;
        if (typeof schedule === 'function') S.smeltTimer = schedule(smeltOnlyTick, 1000);
      }
    }
    __esmLocal387 = stop;

    function start() {
      S.manualOffAt = 0;
      if (S.smeltTimer !== null) { (__getKVPV14()?.timers?.clearInterval ?? W.clearInterval)(S.smeltTimer); S.smeltTimer = null; }
      if (S.timer !== null) {
        S.enabled = true; S.adventure.enabled = true;
        if (S.stageTimer === null || S.pendingTimer === null || watchdogTimer === null) {
          const schedule = __getKVPV14()?.timers?.setInterval ?? W.setInterval;
          if (typeof schedule === 'function') {
            if (S.stageTimer === null) { S.stageTimer = schedule(tickStageFlow, 1000); S.stageReason = 'timer_restored'; }
            if (S.pendingTimer === null) S.pendingTimer = schedule(tickPending, 1000);
            if (watchdogTimer === null) watchdogTimer = schedule(restartStalledTimer, 5000);
          }
        }
        return;
      }
      S.enabled = true; S.adventure.enabled = true; S.startedAt = Date.now(); redScanReady = false;
      const schedule = __getKVPV14()?.timers?.setInterval ?? W.setInterval;
      if (typeof schedule === 'function') {
        S.timer = schedule(tick, redScanMs); runtimeHealth.lastTickStartedAt = Date.now();
        S.stageTimer = schedule(tickStageFlow, 1000); S.stageReason = 'starting';
        S.pendingTimer = schedule(tickPending, 1000);
        watchdogTimer = schedule(restartStalledTimer, 5000);
      }
      tick();
    }
    __esmLocal388 = start;

    function register(id, meta = {}) {
      const n = Number(id);
      if (!Number.isSafeInteger(n) || n < 0 || !meta || typeof meta !== 'object') return false;

      const hardOff = levelUpOff.has(n);
      const handler = !hardOff && typeof meta.handler === 'function' ? meta.handler : null;
      const route = String(meta.route || '').trim();
      const name = String(meta.name || 'Chưa ánh xạ').trim() || 'Chưa ánh xạ';
      const moduleName = String(meta.module || (handler ? 'KVPV_RED_DOT_MODULE' : '')).trim();
      const automatic = handler !== null && meta.automatic === true;

      redCatalog.set(n, {
        name,
        module: moduleName,
        route: hardOff ? 'tắt cứng theo chính sách người dùng — không động vào hệ này' : route || (handler ? 'registered_handler' : 'thiếu handler'),
        automatic,
      });

      if (handler) {
        registeredHandlers.set(n, handler);
        return true;
      }

      registeredHandlers.delete(n);
      return true;
    }
    __esmLocal389 = register;

    function syncBuiltInHandlers() {
      disableLegacyExpeditionTaskPlugins();
      const tasks = __getKVPV10(), daily = __getKVPV3();
      const dispatch = typeof tasks?.dispatch === 'function' ? tasks.dispatch :
        typeof daily?.redDotDispatch === 'function' ? daily.redDotDispatch : null;
      const dispatchOwner = tasks?.dispatch === dispatch ? tasks : daily, now = Date.now();
      // Built-in registrations are static; only the daily dispatch owner
      // can appear/change. Identity memo (was 500ms: ~150 register() +
      // closure allocations on every 10s tick and catalog() call).
      // Sentinel 141 keeps the self-heal: an external register() that
      // overwrites a built-in handler forces a full re-sync.
      if (dispatch === builtinDispatch && dispatchOwner === builtinDispatchOwner &&
          registeredHandlers.get(141) === runAdventure) return;
      builtinDispatch = dispatch; builtinDispatchOwner = dispatchOwner; builtinSyncAt = now;
      runtimeHealth.builtinSyncs++;
      register(141, { name: 'Kỳ Ngộ – Thám Hiểm', module: 'esm/01-red-dot-module.mjs', route: 'red dot 141; dispatch the verified adventure event-list workflow only while active; free native claims/exploration, wait for event-state ACK; no purchases', automatic: true, handler: runAdventure });
      for (let type = 1; type <= 4; type++) {
        const id = 202 + type, name = ['Thiên', 'Địa', 'Huyền', 'Hoàng'][type - 1];
        register(id, {
          name: `Thánh Văn ${name} – Lĩnh Ngộ`, module: 'esm/01-red-dot-module.mjs',
          route: 'native mediaCanUpByType red dot; require open feature, current level/material and remaining count; ComprehendStarBoard(type), wait for model ACK; no purchases',
          automatic: true, handler: __captureESMFunction((__esmLocal391 = (() => runThanhVanMeditation(id))), "handler")
        });
      }
      if (!dispatch) for (const id of [36, 37, 44]) register(id, {
        name: ({ 36: 'Boss Nhóm', 37: 'Yêu Vương', 44: 'Boss Mãn Hoang' })[id],
        module: '', route: 'chưa có dispatch của 03-daily-core — catalog-only, không tự dispatch', automatic: false
      });
      if (dispatch) for (const id of [36, 37, 44]) register(id, {
        name: ({ 36: 'Boss Nhóm', 37: 'Yêu Vương', 44: 'Boss Mãn Hoang', 53: 'Phó bản EXP', 377: 'Phó Bản Tiên Duyên' })[id],
        module: 'esm/03-daily-core.mjs', route: id === 44 ? 'red dot 44; game getMaxCCEnter() chọn tầng cao nhất đã mở, chỉ dùng thể lực sẵn có, đánh boss còn sống rồi thoát; không mua lượt/KNB' : id === 377 ? 'red dot 377; tối đa hai lượt server đang cấp, không gộp và không mua lượt; chờ xác nhận mỗi lượt' : 'red-dot dispatch through verified task handler', automatic: true,
        handler: __captureESMFunction((__esmLocal392 = (() => dispatch.call(tasks?.dispatch === dispatch ? tasks : daily, id))), "handler")
      });
      register(53, { name: 'Phó Bản Nhóm – EXP', module: 'esm/01-red-dot-module.mjs', route: 'main red dot 53 → create EXP map 2091 room → invite configured clone → clone auto-accepts → start matchmaking once both configured accounts are present, even below 4 players; auto-start when the roster fills; no purchases or KNB', automatic: true, handler: runExpGroup });
      register(825, { name: 'Boss Liên Server – Chúa Tể Thiên Mộ', module: 'esm/01-red-dot-module.mjs', route: 'chỉ vào boss mà native checkOneRDByBossid xác nhận đang đỏ; tối đa 2 lượt/ngày, chỉ leftnum hiện có; không mua lượt hoặc tiêu KNB', automatic: true, handler: runTombBoss });
      register(325, { name: 'Quà SVIP đủ điều kiện', module: 'esm/01-red-dot-module.mjs', route: 'nhận tuần tự quà mốc SVIP hoặc Quà Ngày bằng RPC gốc; không nạp; chờ server ACK', automatic: true, handler: runSvip });
      register(977, { name: 'Viễn Chinh – Nhiệm vụ ngày', module: 'esm/01-red-dot-module.mjs', route: 'native FinishExpeditionTask(id, false) chỉ cho nhiệm vụ ngày hoàn thành; chờ trạng thái nhiệm vụ ACK; không tiêu điểm để hoàn thành ngay', automatic: true, handler: () => runExpeditionTasks(977) });
      register(978, { name: 'Viễn Chinh – Nhiệm vụ giới hạn tuần', module: 'esm/01-red-dot-module.mjs', route: 'native FinishExpeditionTask(id, false) chỉ cho nhiệm vụ giới hạn tuần hoàn thành; chờ trạng thái nhiệm vụ ACK; không tiêu điểm để hoàn thành ngay', automatic: true, handler: () => runExpeditionTasks(978) });
      register(979, { name: 'Viễn Chinh – Thưởng mốc điểm mùa giải', module: 'esm/01-red-dot-module.mjs', route: 'native GetExpeditionscoreReward(level) for reached, unclaimed season milestones only; wait for claimed-state ACK; no task-point spending', automatic: true, handler: runExpeditionMilestone });
      register(892, { name: 'Quần Hùng Trục Lộc – Chiếm giữ, đào mỏ và khiêu chiến', module: 'esm/01-red-dot-module.mjs', route: 'event mở: dùng các lượt miễn phí và điều kiện native để chiếm giữ, đào mỏ, khiêu chiến dù red dot 892 tắt; chờ ACK; không mua/hồi lượt hoặc thu hồi mỏ', automatic: true, handler: runQuanHung });
      register(21, { name: 'Tiên Vị – Nhận nhiệm vụ hoàn thành', module: 'esm/01-red-dot-module.mjs', route: 'red dot 21; native getTaskAward(id) for task rows in state 1; wait for Xianwei task ACK', automatic: true, handler: runXianwei });
      register(606, { name: 'Thẻ Tuần Phúc Lợi – Nhận thưởng đã tích lũy', module: 'esm/01-red-dot-module.mjs', route: 'native GetWeekCardReward() only while red dot 606 is active, card is valid, and accumulated reward count is positive; wait for card-state ACK; do not open or buy', automatic: true, handler: runWeekWelfare });
      register(375, { name: 'Tiên Duyên – Nhiệm vụ cả đời', module: 'esm/01-red-dot-module.mjs', route: 'nhận từng nhiệm vụ loại 2 ở trạng thái hoàn thành; chờ task-list ACK', automatic: true, handler: __captureESMFunction((__esmLocal393 = (() => runMarriage(375))), "handler") });
      register(376, { name: 'Tiên Duyên – Nhiệm vụ ngày', module: 'esm/01-red-dot-module.mjs', route: 'nhận từng nhiệm vụ loại 1 ở trạng thái hoàn thành; chờ task-list ACK', automatic: true, handler: __captureESMFunction((__esmLocal394 = (() => runMarriage(376))), "handler") });
      register(46, { name: 'Thiên Kiếp – Nhận mảnh Cổ Bảo', module: 'esm/01-red-dot-module.mjs', route: 'chỉ gọi getCpAward(mapId, level) khi panel Thiên Kiếp báo Nhấp Nhận; chờ awardLvs server ACK', automatic: true, handler: __captureESMFunction((__esmLocal395 = (() => runCoBao(46))), "handler") });
      register(159, { name: 'Cổ Bảo – Đặt mảnh đang sở hữu', module: 'esm/01-red-dot-module.mjs', route: 'mở action 189 rồi gọi epFragment([id]) cho mảnh chưa đặt thuộc Cổ Bảo kế tiếp; chờ epFrgmtsDic server ACK', automatic: true, handler: __captureESMFunction((__esmLocal396 = (() => runCoBao(159))), "handler") });
      register(377, dispatch ? { name: 'Tiên Duyên – Phó Bản (tối đa 2 lượt)', module: 'esm/03-daily-core.mjs', route: 'mở Phó Bản qua Nhẫn Cưới, dùng lượt miễn phí còn lại từng lượt và xác nhận server trước lượt tiếp theo; không mua lượt hoặc KNB', automatic: true, handler: __captureESMFunction((__esmLocal397 = (() => dispatch.call(tasks?.dispatch === dispatch ? tasks : daily, 377))), "handler") } : { name: 'Tiên Duyên – Phó Bản (tối đa 2 lượt)', module: '', route: 'chưa có dispatch của 03-daily-core — catalog-only, không tự dispatch', automatic: false });
      register(378, { name: 'Tiên Duyên – Bồi dưỡng Nhẫn Cưới', module: 'esm/01-red-dot-module.mjs', route: 'AddMarryRingExp only when checkRingUPRP and owned item 81016 are available; wait for level/exp/inventory ACK', automatic: true, handler: __captureESMFunction((__esmLocal398 = (() => runMarriage(378))), "handler") });
      register(379, { name: 'Tiên Duyên – Bồi dưỡng thân mật', module: 'esm/01-red-dot-module.mjs', route: 'AddMarryIntimacyExp only while native eligibility and owned item 81015 are confirmed; never purchase', automatic: true, handler: __captureESMFunction((__esmLocal399 = (() => runMarriage(379))), "handler") });
      register(380, { name: 'Tiên Duyên – Nhận thưởng thân mật', module: 'esm/01-red-dot-module.mjs', route: 'GetMarryIntimacyLevelReward only for reached levels; wait for reward-level ACK', automatic: true, handler: __captureESMFunction((__esmLocal400 = (() => runMarriage(380))), "handler") });
      register(382, { name: 'Tiên Duyên – Kỹ năng Nhẫn Cưới', module: 'esm/01-red-dot-module.mjs', route: 'LevelUpMarryRingSkill/OpenMarryRingSpecialSkill after owned-material or character-level checks; wait for skill ACK', automatic: true, handler: __captureESMFunction((__esmLocal401 = (() => runMarriage(382))), "handler") });
      register(383, { name: 'Tiên Duyên – Quà Cây Tiền', module: 'esm/01-red-dot-module.mjs', route: 'GetMarryRewardCardReward only for already activated claimable rewards; never buy a card', automatic: true, handler: __captureESMFunction((__esmLocal402 = (() => runMarriage(383))), "handler") });
      register(384, { name: 'Tặng Quà – Tăng cấp vật phẩm hôn nhân', module: 'esm/01-red-dot-module.mjs', route: 'promoteKeepsakeRank([id]) only when every configured cost is already owned and no KNB item is required; wait for rank ACK', automatic: true, handler: __captureESMFunction((__esmLocal403 = (() => runMarriage(384))), "handler") });
      register(385, { name: 'Tặng Quà – Tăng cấp vật phẩm hôn nhân', module: 'esm/01-red-dot-module.mjs', route: 'promoteKeepsakeRank([id]) only when every configured cost is already owned and no KNB item is required; wait for rank ACK', automatic: true, handler: __captureESMFunction((__esmLocal404 = (() => runMarriage(385))), "handler") });
      register(387, { name: 'Phúc Oa – Bồi Dưỡng Tiên Linh', module: 'esm/01-red-dot-module.mjs', route: 'onFuwaBaseInfoUpReq only after native next-level and owned-material checks; wait for child-level ACK', automatic: true, handler: __captureESMFunction((__esmLocal405 = (() => runPhucOa(387))), "handler") });
      register(388, { name: 'Phúc Oa – Bổ Sung', module: 'esm/01-red-dot-module.mjs', route: 'onFuwaFeedReq for owned feed items only; wait for feedTimes ACK', automatic: true, handler: __captureESMFunction((__esmLocal406 = (() => runPhucOa(388))), "handler") });
      register(370, { name: 'Cửu Tiêu Lệnh – Thưởng cấp miễn phí', module: 'esm/01-red-dot-module.mjs', route: 'native getJiuXiaoLingReward only for claimable free level rewards while goldenState is zero; wait for free-reward-level ACK; no purchase', automatic: true, handler: runJiuXiaoLing });
      register(371, { name: 'Cửu Tiêu Lệnh – Nhiệm vụ giai đoạn hoàn thành', module: 'esm/01-red-dot-module.mjs', route: 'native getStageTaskReward(id) for completed state-1 tasks only; wait for task-list ACK; no target navigation', automatic: true, handler: __captureESMFunction((__esmLocal407 = (() => runJiuXiaoLing(371))), "handler") });
      register(372, { name: 'Cửu Tiêu Lệnh – Nhiệm vụ mùa hoàn thành', module: 'esm/01-red-dot-module.mjs', route: 'native getSeasonTaskReward(id) for completed state-1 tasks only; wait for task-list ACK; no target navigation', automatic: true, handler: __captureESMFunction((__esmLocal408 = (() => runJiuXiaoLing(372))), "handler") });
      register(321, { name: 'Cuối Tuần Vui Vẻ – Nhận quà tiêu phí', module: 'esm/01-red-dot-module.mjs', route: 'native _Ba._dCi._wCi.instance.getAward(id) for claimable rows only while weekend consume is active; wait for arr state ACK; no purchases', automatic: true, handler: runWeekendConsume });
      register(257, { name: 'Phúc lợi – Điểm danh ngày', module: 'esm/01-red-dot-module.mjs', route: 'native TocT only while signState allows today attendance; wait for sign-state ACK; do not claim cumulative milestones', automatic: true, handler: runDailyCheckin });
      for (const id of loginAwardIds) register(id, { name: 'Quà Đăng Nhập – Nhận thưởng tương ứng', module: 'esm/01-red-dot-module.mjs', route: 'native getFestivalLoginReward(id) only for active login-event rows in state 1; one reward per ACK; no recharge or purchases', automatic: true, handler: __captureESMFunction((__esmLocal409 = (() => runLoginAwards(id))), "") });
      register(389, { name: 'Phúc Oa Tiên Kỹ', module: 'esm/01-red-dot-module.mjs', route: 'native Phúc Oa skill upgrade only with owned material; wait for ACK', automatic: true, handler: runRed389 });
      register(259, { name: 'Phúc lợi – Quà Online', module: 'esm/01-red-dot-module.mjs', route: 'native TBhT([id]) for one elapsed online reward at a time; wait for updateRewardReply ACK; no UI opening', automatic: true, handler: runOnlineReward });
      register(57, { name: 'Hằng Ngày – Treo Máy Hằng Yêu và Boss Hằng Ngày', module: 'esm/01-red-dot-module.mjs', route: 'native getXiangyaoReward([0]) after the daily monster kill threshold or ([1]) after the Boss Yêu Ma threshold; require remaining receive count and wait for receivedTimes server ACK; no purchase', automatic: true, handler: runDailyMonster });
      register(306, { name: 'Vòng Quay Nạp – Nhận mốc thưởng miễn phí', module: 'esm/01-red-dot-module.mjs', route: 'native getPayRewardReward() only for rewardList rows in claimable state; never call paid payRewardRun()', automatic: true, handler: runPayTurntableReward });
      register(346, { name: 'Vui Vẻ Cuồng Nhiệt – Nhận nhiệm vụ và mốc điểm', module: 'esm/01-red-dot-module.mjs', route: 'native getKuanghaiTaskAward(id) for completed tasks first; then getKuanghaiAward(id) for point milestones with state 1; wait for model ACK; no spending', automatic: true, handler: runHappyFrenzy });
      register(84, { name: 'Nhiệm vụ Tiên Phủ – nhận hoàn thành/mốc năng động', module: 'esm/01-red-dot-module.mjs', route: 'native getXianFuTaskAward([id]) or getXianFuActivaAward([index]); only completed tasks and reached milestones; await model ACK; no task teleport', automatic: true, handler: runXianfuTasks });
      for (const [id, tier] of weaponIllusionTiers) register(id, { name: `Ảo Hóa Thần Binh – ${weaponIllusionNames[tier]}`, module: 'esm/01-red-dot-module.mjs', route: `native Thần Binh mgcLv([showId]); use the matching ${weaponIllusionNames[tier]} tier red dot, validate native unlock/material gates, wait for model ACK`, automatic: true, handler: __captureESMFunction((__esmLocal410 = (() => runWeaponIllusion(id))), "handler") });
      for (const kind of Object.keys(appearanceIllusionDefs)) { const d = appearanceIllusionDefs[kind]; for (let i = 0; i < d.ids.length; i++) { const id = d.ids[i], tier = d.tiers[i]; register(id, { name: `Ảo Hóa ${appearanceIllusionName[kind]} – ${weaponIllusionNames[tier]}`, module: 'esm/01-red-dot-module.mjs', route: `native ${d.method}; tier ${weaponIllusionNames[tier]}, native eligibility and owned material check, wait for model ACK; no purchases`, automatic: true, handler: __captureESMFunction((__esmLocal411 = (() => runAppearanceIllusion(kind, id))), "handler") }); } }
      for (const [id, name] of [[635, 'Ngoại Hình Tiên Phủ – Tăng cấp'], [636, 'Ngoại Hình Tiên Phủ – Kỹ năng feed'], [637, 'Ngoại Hình Tiên Phủ – Ảo Hóa'], [638, 'Ngoại Hình Tiên Phủ – Tu Luyện Phụ Hồn'], [817, 'Ngoại Hình Tiên Phủ – Kỹ năng Ảo Hóa']]) register(id, { name, module: 'esm/01-red-dot-module.mjs', route: ({ 635: 'native FeedXianFuShow; only owned material and wait for feed-level ACK', 636: 'native AddXianFuShowSkillLevel(skillId); require feed-level gate and wait for skill ACK', 637: 'native AddXianFuMagicShow(id); require owned material and SVIP gate; wait for show-level ACK', 638: 'native AddXianFuShowRefine(type,flag); use only owned material and wait for refine-level ACK', 817: 'native ActiveXianFuSkill(showId); require activated illusion, native level gate, and wait for skill ACK' })[id], automatic: true, handler: __captureESMFunction((__esmLocal412 = (() => runXianfuAppearance(id))), "handler") });
      for (const [id, name] of [[76, 'Tiên Phủ – Nhận Tụ Linh Trận'], [77, 'Tiên Phủ – Nhận Tụ Bảo Bồn'], [78, 'Tiên Phủ – Lò Luyện Đơn'], [85, 'Đồ Giám Dị Thú – Lam'], [86, 'Đồ Giám Dị Thú – Tím'], [87, 'Đồ Giám Dị Thú – Cam'], [88, 'Đồ Giám Dị Thú – Đỏ']]) register(id, { name, module: 'esm/01-red-dot-module.mjs', route: id === 76 || id === 77 ? 'native getBuildProduceAward when building status is 3; wait for building-state update, no red-dot signal required' : id === 78 ? 'claim finished furnace output, then makeItem max affordable quantity in recipe order; no purchase or instant-finish' : `native PromoteIllustratedHandbook for quality ${id - 85}; require next level and owned material`, automatic: true, handler: __captureESMFunction((__esmLocal413 = (() => runXianfu(id))), "handler") });
      register(559, { name: 'Thần Thú – Cường hóa nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native anmlSptStrth(animalId); chỉ khi canStrength xác nhận đủ Tinh Thạch Thú Linh cho một lượt; không tự đổi hoặc trang bị; chờ server ACK', automatic: true, handler: runThanThuStrength });
      register(110, { name: 'Boss Chiến Tuyến Lv.1300', module: 'esm/01-red-dot-module.mjs', route: 'only during 12:00-12:30/21:30-22:00 (clock-owned, red dot 110 not required), native rqEtScene(2151/2152), select live Lv.1300 Boss, exit when event closes; no attempt purchase', automatic: true, handler: runFrontline });
      register(842, { name: 'Trang Bị Thiên Mộ – Rã nhanh', module: 'esm/01-red-dot-module.mjs', route: 'use the game-selected getSplitRewards list and native Tmei packet; wait for inventory ACK before strengthening', automatic: true, handler: runTombGear });
      register(828, { name: 'Trang Bị Thiên Mộ – Cường hóa nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native oneKeyUp after dismantle ACK; verify owned material; never purchase currency', automatic: true, handler: runTombGear });
      register(15, { name: 'Luyện Khí – Cường Hóa nhanh', module: 'esm/01-red-dot-module.mjs', route: 'repeat native oneKeyUp while the game confirms owned material and copper; process ready rank promotions; no purchase RPC', automatic: true, handler: runGearStrength });
      register(16, { name: 'Luyện Khí – Đá Hồn', module: 'esm/01-red-dot-module.mjs', route: 'native quick socket owned stones into empty positions, upgrade equipped stones when owned material is sufficient, then promote master rank only when ready; no replacement or purchase', automatic: true, handler: runSoulStone });
      register(156, { name: 'Luyện Khí – Thôn Phệ và Đúc Hồn nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native ShOperOneKey for parts 1–6 first when getCanUpSh confirms eligibility, then ZhOperOneKey with selected owned material; verify server ACK; no purchase', automatic: true, handler: runSoulForge });
      register(119, { name: 'Trang Bị – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native eligible getCanFusionItems list and c2sOneKeyFusion; wait for server ACK; no inventory replacement or purchase', automatic: true, handler: __captureESMFunction((__esmLocal414 = (() => runSmelt('equip'))), "handler") });
      register(195, { name: 'Thánh Trang – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native getSmeltRank list and oneKeySmelt; keep gold-protected items and wait for server ACK', automatic: true, handler: __captureESMFunction((__esmLocal415 = (() => runSmelt('holy'))), "handler") });
      register(850, { name: 'Thần Thú – Dung Luyện', module: 'esm/01-red-dot-module.mjs', route: 'native eligible getAnmlFusions list and oneKeyResolve; wait for server ACK; no purchase', automatic: true, handler: __captureESMFunction((__esmLocal416 = (() => runSmelt('pet'))), "handler") });
      register(48, { name: 'Ghép Đá Hồn', module: 'esm/01-red-dot-module.mjs', route: 'native item_compose type 1; validate owned stacks, send TdKp one recipe at a time and wait for ComposeReply ACK; no purchases', automatic: true, handler: __captureESMFunction((__esmLocal417 = (() => runCompose(1))), "handler") });
      register(49, { name: 'Ghép Đạo Cụ', module: 'esm/01-red-dot-module.mjs', route: 'native item_compose type 2; validate owned stacks, send TdKp one recipe at a time and wait for ComposeReply ACK; no purchases', automatic: true, handler: __captureESMFunction((__esmLocal418 = (() => runCompose(2))), "handler") });
      register(118, { name: 'Túi – Đạo Cụ có vật phẩm dùng được', module: 'esm/01-red-dot-module.mjs', route: 'use one prop item only when native checkItemCanUseOrNotice shows its bag red dot; on the configured clone only, also use red-dot items when the prop bag is full; exclude tickets, Ma Tủy Đơn, Nguyên Lực Đơn, and upgrade stones; skip items that open a UI flow; wait for inventory ACK; no purchases or equipment disposal', automatic: true, handler: runInventoryUse });
      for (const [id, name] of [[12, 'Tiến cấp Thú Cưỡi – Chúc Phúc'], [8, 'Ảo Hóa Thú Cưỡi tăng bậc'], [13, 'Tu Luyện Thú Cưỡi'], [105, 'Pháp Trận Thú Cưỡi – Trận'], [106, 'Pháp Trận Thú Cưỡi – Cục'], [107, 'Pháp Trận Thú Cưỡi – Tuyệt']]) register(id, { name, module: 'esm/01-red-dot-module.mjs', route: id === 12 ? 'rankRide ép bollZiDong=false trước RPC để game không tự mua đá KNB; chỉ dùng vật liệu miễn phí sẵn có trong túi; chờ ACK' : 'native riseRideRefine([type,0]); kiểm tra vật phẩm, cấp nhân vật và chờ ACK', automatic: false, handler: __captureESMFunction((__esmLocal419 = (() => runMount(id))), "handler") });
      for (const [id, name] of [[3, 'Linh Thú – Chúc Phúc tiến cấp'], [4, 'Linh Thú – Ảo Hóa tăng bậc'], [5, 'Linh Thú – Tu Luyện'], [102, 'Linh Thú – Pháp Trận Trận'], [103, 'Linh Thú – Pháp Trận Cục'], [104, 'Linh Thú – Pháp Trận Tuyệt']]) register(id, { name, module: 'esm/01-red-dot-module.mjs', route: id === 3 ? 'rankPet ép _bolZD=false trước RPC để game không tự mua đá KNB; chỉ dùng vật liệu miễn phí sẵn có trong túi; chờ ACK' : id === 5 ? 'native riseRefet([type,0]); kiểm tra vật liệu/cấp và chờ ACK' : 'native riseMgcShow([id]) hoặc mgcLv(id) trên mục đã mở, đủ vật liệu/SVIP và chờ ACK', automatic: false, handler: __captureESMFunction((__esmLocal420 = (() => runLinhThu(id))), "handler") });
      for (const id of [260, 261, 262, 263, 264, 265, 266, 267, 680]) register(id, { name: redCatalog.get(id)?.name || 'Tầm Bảo miễn phí hằng ngày', module: 'esm/01-red-dot-module.mjs', route: 'chấm đỏ chỉ nhận diện thay đổi; opcode TWeX [type,0,false,false] gọi khi isFirst(type) && isFcOpenByType(type) (kể cả chấm đỏ tắt); chờ server ACK xbRep; không dùng vật phẩm hoặc tiền', automatic: true, handler: runTreasureFree });
      for (const id of [234, 235, 230, 231, 232, 233, 238]) register(id, { name: ({ 234: 'Nâng cấp Biến Thân', 235: 'Kỹ năng Biến Thân', 230: 'Ảo Hóa Biến Thân loại 4', 231: 'Ảo Hóa Biến Thân loại 3', 232: 'Ảo Hóa Biến Thân loại 5', 233: 'Ảo Hóa Biến Thân loại 6', 238: 'Tăng cấp Lôi Đình' })[id], module: 'esm/01-red-dot-module.mjs', route: id === 238 ? 'native ThunderEquipUpgrade(id, pos); kiểm tra vật phẩm, điều kiện vị trí và chờ ACK' : 'native transformation level/skill/illusion; kiểm tra nguyên liệu và chờ server ACK', automatic: true, handler: runTransform });
      register(20, { name: 'Tiên Thể', module: 'esm/01-red-dot-module.mjs', route: 'native rfSoul; tuần tự ưu tiên bậc thấp; chờ ACK và vàng; không mua', automatic: true, handler: runTienThe });
      // rp63 tiêu vật phẩm: Rivera chốt 2027-01-02 giữ THỦ CÔNG. Handler
      // đăng ký automatic:false nên scan 10s không bao giờ dispatch và
      // controls không bật lại được (isDirectAction đòi automatic:true);
      // chỉ chạy khi người dùng bấm runManual(63). Guard rune thần giữ nguyên.
      register(63, { name: 'Rã Phù Văn', module: 'esm/01-red-dot-module.mjs', route: 'thủ công theo quyết định người dùng — tiêu vật phẩm, scan tự động không dispatch, chỉ chạy khi bấm runManual(63); native resolveRune chỉ cho rune đủ điều kiện native, bỏ qua rune được bảo vệ (subtype>=90/thần); chờ bag ACK', automatic: false, handler: runRuneResolve });
      register(167, { name: 'Tiên Đơn', module: 'esm/01-red-dot-module.mjs', route: 'native oneKUseXD theo nhóm, giới hạn ngày và từng loại thuốc; chờ server ACK', automatic: true, handler: runTienDan });
      register(657, { name: 'Ma Thần – Huyết Mạch', module: 'esm/01-red-dot-module.mjs', route: 'native SpiritEquipBloodLineage; chỉ tăng khi đủ vật phẩm, còn cấp kế và chờ server ACK', automatic: true, handler: __captureESMFunction((__esmLocal421 = (() => runMoshen(657))), "handler") });
      register(656, { name: 'Ma Thần – Phệ Hồn', module: 'esm/01-red-dot-module.mjs', route: 'chờ Hồn Lực được server cập nhật và red dot đủ điều kiện, sau đó gọi native SpiritEquipOneKeySoulEatingUP; chờ ACK', automatic: true, handler: __captureESMFunction((__esmLocal422 = (() => runMoshen(656))), "handler") });
      register(682, { name: 'Boss Ma Thần – tầng cao nhất và lập đội clone', module: 'esm/01-red-dot-module.mjs', route: 'red dot 682; chọn tầng cao nhất mở được bằng cấu hình gốc, chỉ dùng thể lực khiêu chiến miễn phí; vào rồi src/47-boss-team.js tạo đội riêng/mời clone và clone tự nhận lời mời map 2711; không dùng KNB hay vật phẩm hồi thể lực', automatic: true, handler: runMaThan });
      register(19, { name: 'Pháp Thuật – Tuyệt Học tăng nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native addSkillLevelOfAll; kiểm tra red dot, giới hạn cấp, điều kiện nhân vật và tiền theo chi phí gốc; chờ server ACK', automatic: true, handler: runMagicQuick });
      register(14, { name: 'Pháp Bảo tăng nhanh', module: 'esm/01-red-dot-module.mjs', route: 'native TXio [0] quick-up; chỉ khi red dot 14 báo có Pháp Bảo đã kích hoạt, còn cấp và đủ mảnh; chờ dữ liệu server xác nhận', automatic: true, handler: runFaBaoQuick });
      register(646, { name: 'Phụ Hồn Phi Phong', module: 'esm/01-red-dot-module.mjs', route: 'native refLv theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true, handler: runCloakSoul });
      register(27, { name: 'Phụ Hồn Thần Binh', module: 'esm/01-red-dot-module.mjs', route: 'native refLv theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true, handler: runWeaponSoul });
      register(33, { name: 'Phụ Hồn Linh Dực', module: 'esm/01-red-dot-module.mjs', route: 'native refineLev theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true, handler: runWingSoul });
      register(148, { name: 'Phụ Hồn Thời Trang', module: 'esm/01-red-dot-module.mjs', route: 'native addFashRefine theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true, handler: __captureESMFunction((__esmLocal423 = (() => runAppearanceSoul('fashion'))), "handler") });
      register(155, { name: 'Phụ Hồn Linh Tí', module: 'esm/01-red-dot-module.mjs', route: 'native addHandRefine theo từng loại; kiểm tra vật phẩm và cấp; chờ server ACK', automatic: true, handler: __captureESMFunction((__esmLocal424 = (() => runAppearanceSoul('arm'))), "handler") });
      // Triaged out-of-coverage ids (RED_DOT_403_TRIAGE.md): catalog-only so
      // status/unknown-logging can explain a leftover red icon. No handler,
      // automatic=false, never dispatched. Existing entries win.
      // Round 2: ids below stay catalog-only here because another lane owns
      // the claim, or the opcode is known but the model-arg path is not yet
      // verified from the client — reason names the exact blocker.
      const deferredReason = {
        134: 'chia sẻ cờ canGetAward với rp133 (đã có handler TrMu) — catalog-only để tránh nhận trùng; getYesdayAward/TWvb chưa xác minh là quà riêng',
        286: 'đã có lane riêng esm/31-skill-rewards.mjs (GetSkillHandbookInfoReward) — catalog-only ở đây để không dispatch trùng',
        313: 'cùng hệ vòng quay nạp với rp306 (lane payTurntableReward) — catalog-only, không dispatch trùng getPayRewardReward',
        317: 'cùng hệ vòng quay nạp với rp306 (lane payTurntableReward) — catalog-only, không dispatch trùng getPayRewardReward',
        350: 'claim TApY [id,actId] đã rõ opcode nhưng thứ tự/ý nghĩa arg trong collectioniInfo chưa xác minh đủ — catalog-only, cần trace panel',
        391: 'đã có lane riêng esm/05-event-manager.mjs (GetWorldOverlordLucky, chỉ record đầu của mình, getLuckstate==0) — catalog-only ở đây',
        392: 'đã có lane riêng esm/05-event-manager.mjs (rank/kill/lucky bá chủ) — catalog-only ở đây để không dispatch trùng',
        393: 'đã có lane riêng esm/05-event-manager.mjs (GetWorldOverlordKillReward) — catalog-only ở đây để không dispatch trùng',
        399: 'claim getTRAward/TmvV không tham số đã rõ, nhưng namespace model _Z2t chưa xác minh đường đọc — catalog-only, cần trace',
        433: 'claim GetMarryArenaSegAward/ToCG [id] đã rõ opcode, namespace model hasSatgeAwd chưa xác minh — catalog-only, cần trace',
        434: 'quà đoạn ngày đấu hôn nhân, RPC claim chưa tách được khỏi model — catalog-only, cần trace panel',
        68: 'claim getContPayReward/TBhc [grade,day] đã rõ opcode, ánh xạ grade/day từ hàng award type2 chưa xác minh — catalog-only',
        284: 'claim getContPayReward/TBhc [grade,day] đã rõ opcode, ánh xạ grade/day từ awardTable chưa xác minh — catalog-only',
        1042: 'claim GetFshRkBfRwd/TdSt không tham số, model canGetAward namespace chưa xác minh (biến thể TadT của 1043) — catalog-only để không gửi nhầm biến thể',
        1043: 'claim GetFshRkBfRwd/TadT không tham số, model canGetAward namespace chưa xác minh (biến thể TdSt của 1042) — catalog-only để không gửi nhầm biến thể',
        1477: 'cùng RPC getParkourLevelReward/TzbR với lane parkour rp1493 (claim khi awardState==1) — catalog-only ở đây, nhánh fight không tự vào',
        1479: 'nhánh pass-level đã có lane passGift rp1492 (TXhU); nhánh gatecrashers TXho chưa xác minh model — catalog-only ở đây',
        1562: 'đã có lane riêng esm/89-free-daily-sign.mjs (reqSignAwd chỉ ô free hôm nay) — catalog-only ở đây; nhánh pay không bao giờ tự nhận',
        8011: 'rp key dãy 80xx trùng dãy skill id, trigger/RPC chưa xác minh (live 2026-12-26) — catalog-only, không tự dispatch, hết spam unknown',
        8013: 'rp key dãy 80xx trùng dãy skill id, trigger/RPC chưa xác minh (live 2026-12-26) — catalog-only, không tự dispatch, hết spam unknown'
      };
      for (const [cls, ids] of [
      ['free-claim', [35,40,52,55,56,60,66,68,69,70,71,72,80,83,113,130,131,132,134,137,165,185,278,281,282,284,285,286,287,297,298,299,300,301,302,303,304,305,310,311,313,314,315,317,319,324,350,391,392,393,399,400,401,410,414,433,434,468,473,474,484,554,602,624,632,640,665,667,670,671,672,673,784,786,816,822,824,844,851,864,869,982,983,984,1004,1007,1010,1039,1042,1043,1047,1062,1063,1412,1413,1425,1426,1428,1429,1431,1432,1435,1438,1441,1444,1447,1450,1463,1464,1465,1467,1475,1476,1477,1479,1494,1500,1550,1562,1563,1566,1569]],
      ['material-upgrade', [0,2,6,47,50,62,64,65,74,75,93,94,95,96,99,142,143,149,158,161,168,169,174,186,187,188,189,198,214,217,218,219,220,221,222,223,224,225,226,228,229,236,237,252,253,386,413,430,560,603,607,626,647,655,658,660,661,662,686,687,693,785,845,862,960,1011,1065,1553,1554,1558,1559,1560,1564]],
      ['navigation-only', [34,38,41,42,43,79,81,82,111,129,135,136,138,139,166,322,345,374,381,395,404,409,411,429,436,470,555,556,558,601,608,625,633,692,795,812,826,843,847,852,865,868,870,959,1001,1008,1037,1038,1040,1041,1044,1046,1048,1061,1064,1068,1069,1420,1421,1443,1445,1466,1556,1561,1565]],
      ['KNB-or-ticket', [67,120,122,162,164,268,269,270,271,272,273,274,275,280,307,390,454,455,639,666,681,1045,1419,1460,1478,1490]],
      ['seasonal-dead', [59,126,323,402,469,472,475,683,694,848,863,867,1427,1430,1433,1436,1437,1439,1440,1442,1446,1448,1449,1452,1458,1474,1480,1568]],
      ['item-use', [39,61,128,140,191,192,194,212,213,215,216,227,277,330,344,412,697,783,827,849,981,1002,1411]],
      ['unknown', [18,157,170,254,312,327,405,477,478,557,684,685,696,866,895,896,1006,1009,1434,1451,8011,8013,8014,8015,8016,8017,8018,8019,8020,8021,8022,8023,8024,8025,8026,8027,8028,8029,8030,8031,8032]],
      ]) {
        for (const id of ids) {
          if (redCatalog.has(id) || registeredHandlers.has(id)) continue;
          register(id, { name: 'Chấm đỏ đã rà soát – ' + cls, module: '',
            route: deferredReason[id] || {"free-claim": "free claim chưa xác minh đủ RPC/tham số từ client — catalog-only, không tự dispatch (RED_DOT_403_TRIAGE.md)", "material-upgrade": "nâng cấp tiêu vật liệu — catalog-only, không tự tiêu ngoài handler đã có", "navigation-only": "điều hướng panel/boss — catalog-only, module riêng xử lí", "KNB-or-ticket": "có đường tiêu KNB/vé — catalog-only, không bao giờ tự động", "seasonal-dead": "sự kiện mùa/platform khác/trigger tắt — catalog-only", "item-use": "tiêu vật phẩm — catalog-only, cần quyết định riêng", "unknown": "chưa rõ trigger/RPC — catalog-only, cần trace hoặc live probe"}[cls], automatic: false });
        }
      }
      for (const [id, name] of freeClaimRed) {
        const label = freeClaimLabels[name];
        register(id, {
          name: label.name, module: 'esm/01-red-dot-module.mjs', route: label.route,
          automatic: true, handler: __captureESMFunction((() => runFreeClaim(name)), "handler")
        });
      }
    }
    __esmLocal390 = syncBuiltInHandlers;

    /* ---- Adventure ---- */
    function runAdventure() {
      const T = S.adventure;
      if (!S.enabled || !T.enabled || (!api.isActive(141) && !T.blocking)) { T.blocking = false; T.reason = 'red_dot_clear'; return; }
      const now = Date.now(); if (now < T.nextAt) return; T.nextAt = now + 500;
      if (!T.legacyStopped) { try { __getKVPV17()?.stop?.(); } catch { } T.legacyStopped = true; }
      try {
        adventureTick(); T.dispatched++;
      } catch (e) { T.blocking = false; T.reason = 'dispatch_error'; T.error = String(e?.stack ?? e); S.lastError = T.error; }
    }
    __esmLocal425 = runAdventure;

    function adventureTick() {
      const T = S.adventure, model = __captureESMFunction((__esmLocal427 = (() => W._Ba?._Ab?._mat?.inst)), "model"), rpc = __captureESMFunction((__esmLocal428 = (() => W._Ba?._Ab?._VIt?.inst)), "rpc"), ui = __captureESMFunction((__esmLocal429 = (() => W._j?.ins)), "ui");
      const rows = __captureESMFunction((__esmLocal430 = (() => Array.isArray(model()?.evtLst) ? model().evtLst.slice(0, 4).filter(__captureESMFunction((__esmLocal431 = (r => Array.isArray(r) && Number.isSafeInteger(Number(r[0])) && Number(r[0]) > 0)), "")) : [])), "rows");
      const signature = __captureESMFunction((__esmLocal432 = (r => JSON.stringify(r))), "signature"), panel = __captureESMFunction((__esmLocal433 = (() => ui()?.isOpened?.(247) ? (ui().getPanelById?.(247) || ui().getDialogById?.(247)) : null)), "panel");
      function send(row, kind, fn) { const key = String(row[0]); T.pending.set(key, { kind, before: signature(row), at: Date.now() }); T.requests++; T.reason = 'waiting_' + kind + '_ack'; fn(); }
      __esmLocal434 = send;

      T._onEvent ??= __captureESMFunction((__esmLocal435 = (function (data) { const id = String(data?.[0]?.[0] ?? ''), pending = T.pending.get(id); if (pending?.kind === 'mini') { pending.acked = true; runtimeHealth.adventureEvents++; scheduleSmeltAckSweep(); } })), "_onEvent");
      try { if (!T.notifyReady && typeof W._Sa?.notify?.on === 'function' && typeof W._Sa?.notify?.off === 'function') { W._Sa.notify.on(5475, T, T._onEvent); T.notifyReady = true; } } catch { }
      if (!T.enabled || !owned()) { T.blocking = false; T.reason = 'waiting_actor'; return; }
      // A panel we opened for an objective must not stay up forever (live:
      // Pho Ban EXP 0/2 sat over Thien Quan >2 min, blocking everything).
      // Close only the exact panel id we opened, after a bounded wait for
      // server progress; a panel the user opened themselves is untouched.
      if (T.openedPanel) {
        if (ui()?.isOpened?.(T.openedPanel.id) !== true) T.openedPanel = null;
        else if (Date.now() - T.openedPanel.at > 20000) {
          try { ui()?.close?.(T.openedPanel.id); } catch { }
          T.openedPanel = null; T.blocking = false; T.reason = 'objective_panel_timeout_closed'; return;
        }
      }
      const m = model(), r = rpc(); if (!m || !Array.isArray(m.evtLst)) { T.blocking = false; T.reason = 'waiting_model'; return; }
      const list = rows();
      for (const [id, pending] of T.pending) { const row = list.find(__captureESMFunction((__esmLocal436 = (row => String(row[0]) === id)), "")); if (!row || signature(row) !== pending.before) { T.pending.delete(id); T.confirmed++; S.confirmed++; } }
      const unresolved = [...T.pending].filter(__captureESMFunction((__esmLocal437 = (([, pending]) => Date.now() - pending.at >= 10000)), "")).map(__captureESMFunction((__esmLocal438 = (([id, pending]) => id + '/' + pending.kind + '/' + pending.at)), "")).sort().join('|');
      if (unresolved && !T.refreshed.has(unresolved) && Date.now() - T.lastRefresh >= 30000 && typeof r?._IIt === 'function') { T.lastRefresh = Date.now(); T.refreshed.add(unresolved); r._IIt(); }
      if (api.isActive(141) !== true) { T.blocking = T.pending.size > 0; T.reason = T.pending.size ? 'waiting_event_ack_after_red_dot_clear' : 'red_dot_clear'; return; }
      // User order 2026-12-12: stop Adventure/Thám Hiểm immediately once daily
      // free points (điểm vận chuyển m.yL) reach 0/20 — do not run quick-finish
      // or accept new events when no free points remain.
      if (!(Number(m.yL) > 0)) { T.blocking = false; T.reason = 'no_free_event_points'; return; }
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) { T.blocking = T.pending.size > 0; T.reason = 'user_using_ui'; return; }
      if (__getKVPV1()?.priority?.()) { T.blocking = T.pending.size > 0; T.reason = 'team_invitation_priority'; return; }
      if (!r) { T.blocking = T.pending.size > 0; T.reason = 'waiting_model'; return; }
      // The in-game "xong nhanh" button is visible only when the native
      // privilege state is 2; phu account (state 0) keeps the manual workflow.
      const idleNow = () => !inFarRing() && W._Ba?._$a?.SceneUtil?.isCommonScene === true && W._Ba?._$a?._yo?.ins?.isInMission !== true && W._Ba?._$a?._yo?.ins?.isInArena !== true && W._Ba?._cm?._q3t?.ins?.getHasTeams?.() !== true && W._Ba?._cm?._vJ?.ins?.isHaveRoom !== true && W._Ba?._of?._x_t?.ins?.haveTeam !== true && !(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner && __getKVPV3()?.quickState?.()?.job === 'rảnh';
      if (Number(W._Ba?.__W?._$J?.inst?.getPrigeState?.(1)) === 2 && typeof m?.getAllIds === 'function' && typeof r?.onKeyFinshAdventure === 'function' && idleNow()) {
        const ids = m.getAllIds() ?? [];
        let sent = 0;
        for (const id of ids) {
          const key = String(id);
          if (T.pending.has(key)) continue;
          const row = list.find(item => String(item[0]) === key);
          if (!row) continue;
          send(row, 'quick', () => r.onKeyFinshAdventure(id));
          T.quickSent++; sent++;
        }
        if (sent) { T.blocking = true; T.reason = 'waiting_quick_ack'; return; }
      }
      const ready = list.find(__captureESMFunction((__esmLocal439 = (row => !T.pending.has(String(row[0])) && (Number(row[1]) === 1 && Number(row[4]) === 1 || Number(row[1]) === 5 && Number(row[3]) > 0 && Number(row[3]) < Number(W._Sa?.svrTime)))), ""));
      if (ready && typeof r.getAdreAward === 'function') { send(ready, 'claim', __captureESMFunction((__esmLocal440 = (() => r.getAdreAward(ready[0]))), "")); T.blocking = true; return; }
      const mini = panel();
      if (mini) {
        const row = list.find(__captureESMFunction((__esmLocal441 = (row => String(row[0]) === String(mini._myi?.[0]))), "")); if (!row || Number(row[1]) !== 0) { T.blocking = false; T.reason = 'unknown_minigame_preserved'; return; }
        const id = String(row[0]), out = mini._yTt;
        if ((out === 0 || out === 1) && !T.pending.has(id) && typeof mini.close === 'function') { send(row, 'mini_close', __captureESMFunction((__esmLocal442 = (() => mini.close())), "")); T.blocking = true; return; }
        const pending = T.pending.get(id);
        if (pending?.kind === 'mini' && pending.acked === true && (out === 0 || out === 1 || out === 2 && mini.sp_0?.mouseEnabled === true)) { T.pending.delete(id); T.confirmed++; S.confirmed++; }
        if ((out === 0 || out === 1) && !T.pending.has(id) && typeof mini.close === 'function') { send(row, 'mini_close', __captureESMFunction((__esmLocal443 = (() => mini.close())), "")); T.blocking = true; return; }
        // Live 7448: panel data[5][0] is the winning gesture index (observed [3] = Côn trùng;
        // choosing index 0 lost, index 3 won twice). Old code always clicked sp_0.
        const ans = Number(mini._myi?.[5]?.[0]), pick = (Number.isInteger(ans) && ans >= 0 && ans <= 3 ? mini['sp_' + ans] : null) || mini.sp_3;
        if (Number(m.yL) > 0 && !T.pending.has(id) && pick?.mouseEnabled === true && typeof mini._GAn === 'function' && (T.mini.get(id) || 0) < 3) { T.mini.set(id, (T.mini.get(id) || 0) + 1); send(row, 'mini', __captureESMFunction((__esmLocal444 = (() => mini._GAn(pick))), "")); T.blocking = true; return; }
        T.blocking = true; T.reason = 'waiting_minigame_result'; return;
      }
      const idle = __captureESMFunction((__esmLocal445 = idleNow), "idle");
      if (!idle()) { T.blocking = false; T.reason = T.pending.size ? 'waiting_idle_scene_with_unconfirmed_events' : 'waiting_idle_scene'; return; }
      const accept = list.find(__captureESMFunction((__esmLocal446 = (row => !T.pending.has(String(row[0])) && Number(row[1]) === 1 && Number(row[4]) !== 1 && Number(row[7]) === 0)), ""));
      if (accept && typeof r.chg === 'function') { send(accept, 'accept', __captureESMFunction((__esmLocal447 = (() => r.chg(accept))), "")); T.blocking = true; return; }
      if (!(Number(m.yL) > 0)) { T.blocking = false; T.reason = 'no_free_event_points'; return; }
      if ([...T.pending.values()].some(__captureESMFunction((__esmLocal448 = (pending => pending.kind === 'explore')), ""))) { T.blocking = true; T.reason = 'waiting_exploration_ack'; return; }
      const start = list.find(__captureESMFunction((__esmLocal449 = (row => !T.pending.has(String(row[0])) && ([2, 3, 4].includes(Number(row[1])) || Number(row[1]) === 5 && Number(row[3]) === 0))), ""));
      if (!__getKVPV5()?.manual && start && typeof r.chg === 'function') { send(start, 'explore', __captureESMFunction((__esmLocal450 = (() => r.chg(start))), "")); T.blocking = true; return; }
      const game = list.find(__captureESMFunction((__esmLocal451 = (row => !T.pending.has(String(row[0])) && Number(row[1]) === 0 && (T.mini.get(String(row[0])) || 0) < 3)), ""));
      if (game && typeof ui()?.open === 'function') { const key = 'mini/' + game[0]; if (!T.navigated.has(key)) { T.navigated.add(key); ui().open(247, game); T.blocking = true; T.reason = 'opened_minigame'; return; } }
      for (const row of list) if (Number(row[1]) === 1 && Number(row[4]) !== 1 && Number(row[7]) > 0) {
        const cfg = W._ft?._$Ah?.ins?.getCfgById?.(row[7]), fc = Number(cfg?.[3]);
        if ([219,220,221,222,679,24,25,445].includes(fc)) { T.reason = (fc===445?'auction_objective_fc_445':'no_touch_objective_fc_' + fc); continue; }
        const win = fc > 0 ? W._Sa?.getWindowCfgByFcId?.(fc) : null, id = Number(win?.[0]), key = row[0] + '/' + row[7];
        if (Number.isSafeInteger(id) && id > 0 && typeof ui()?.open === 'function' && !T.navigated.has(key)) { T.navigated.add(key); if (W._Ba?._iB?.ChatTool?.isChatPanel?.(id)) { if (W._Ba?._iB?._C$?.instance) W._Ba._iB._C$.instance.openPanelId = 246; ui().open(id, Number(row[7]) === 23 ? 2 : 0); } else ui().open(id); T.openedPanel = { id, at: Date.now(), key }; T.blocking = false; T.reason = 'opened_objective_wait_server_progress'; return; }
      }
      T.blocking = T.pending.size > 0; T.reason = T.pending.size ? 'waiting_event_ack_no_retry' : 'waiting_objective_or_event';
    }
    __esmLocal426 = adventureTick;

    function stopAdventure() { const T = S.adventure; T.enabled = false; T.blocking = false; if (T.notifyReady) { try { W._Sa?.notify?.off?.(5475, T, T._onEvent); } catch { } T.notifyReady = false; } }
    __esmLocal452 = stopAdventure;

    function adventureStatus() { const T = S.adventure, m = W._Ba?._Ab?._mat?.inst, rows = Array.isArray(m?.evtLst) ? m.evtLst.slice(0, 4).filter(__captureESMFunction((__esmLocal454 = (row => Array.isArray(row) && Number(row[0]) > 0)), "")) : []; return { enabled: T.enabled, reason: T.reason, lastError: T.error, requests: T.requests, confirmed: T.confirmed, quickSent: T.quickSent, quickReady: Number(W._Ba?.__W?._$J?.inst?.getPrigeState?.(1)) === 2, freePoints: Number(m?.yL) || 0, pending: [...T.pending].map(__captureESMFunction((__esmLocal455 = (([id, p]) => ({ id, kind: p.kind, at: p.at, ageMs: Date.now() - p.at, unconfirmed: Date.now() - p.at >= 10000 }))), "")), refreshQueries: T.refreshed.size, events: rows.map(__captureESMFunction((__esmLocal456 = (row => ({ id: row[0], type: row[1], progress: row[3], rewardReady: row[4], objective: row[7] }))), "")), allowKNB: false }; }
    __esmLocal453 = adventureStatus;

    W.KVPV_ADVENTURE = Object.freeze({ sync: runAdventure, stop: stopAdventure, status: adventureStatus, _handoff: __captureESMFunction((__esmLocal457 = (() => { const T = S.adventure; return { actor: adventureActor, lastRefresh: T.lastRefresh, refreshed: [...T.refreshed], pending: [...T.pending], navigated: [...T.navigated], mini: [...T.mini], requests: T.requests, confirmed: T.confirmed }; })), "_handoff") });
    /* ---- Báo cáo: redDots, rwGate, remainingWork ---- */
    function redDots() {
      inspectRed();
      syncPluginMappings();
      const compareCatalogPriority = __captureESMFunction((__esmLocal460 = ((a, b) =>
        comparePriorityOrder(a.hierarchy?.order, b.hierarchy?.order, a.id, b.id))), "");
      return [...redActive].slice(0, 256)
        .map(__captureESMFunction((__esmLocal459 = (id => catalogView(id, redCatalog.get(id) ?? { name: 'Chưa ánh xạ', automatic: false }, true))), ""))
        .sort(compareCatalogPriority);
    }
    __esmLocal458 = redDots;

    // Cheap quest-first leaves (Abigail, 2026-12-17). remainingWork()
    // returns {red_dot, mail} slices in one call; mailRemainingWork()
    // returns just the mail slice (the aggregator prefers it, so mail is
    // not built twice). Maintained state only: no inspectRed forcing, no
    // catalog/plugin sync, no status(), no handler probes — redActive/
    // redAt/catalog/handler flags and the mail row model are read exactly
    // as tick maintains them. Slice contract: {source,actor,at,ttlMs,
    // enabled,manualOff,quality,unknownReason,items:[{id,label,state,
    // reason,nextAt,owner}]} with state done|actionable|deferred|excluded|
    // unknown. manualOff=true only when stop() was observed while owned
    // and not halted (per-id/group controls prove it per item); null means
    // disabled-but-unproven, which stays quality unknown (fail-closed).
    // The catalog automatic flag is the free classification: automatic
    // handlers are verified no-buy/no-KNB (owned-material/gold work the
    // user authorized still counts as remaining work).
    const RW_TTL_MS = 5000, RW_RECHECK_MS = 60000;
    const RW_TRIAGE = /–\s*(free-claim|material-upgrade|navigation-only|KNB-or-ticket|seasonal-dead|item-use|unknown)\s*$/;
    const RW_OTHER_LANE = /đã có lane riêng/i;
    const RW_CHAT = /chat|trò chuyện|wechat|tiktok|cộng đồng|quảng cáo|lượt thích|likeRemain/i;
    const RW_SPEND = /KNB|Nguyên Bảo|premium|nạp|mua|tiêu hao|tiêu phí|trả phí|ticket/i;
    const RW_POLICY_OFF = /luôn tắt|tắt theo chính sách|tắt cứng|không phải tác vụ|onboarding/i;
    const RW_NEEDS_VERIFIED = /chưa có handler|thiếu handler|chưa xác minh|chưa trace|chưa gán|chưa có tuyến/i;
    const RW_NOT_AUTOMATED = /không tự|chưa tự động|giữ nguyên|thủ công/i;
    const rwItem = (id, label, state, reason, owner, nextAt = null) =>
      ({ id: String(id), label: String(label || id), state, reason, nextAt, owner });
    function rwGate() {
      const actor = String(W.__KVPV_OWN_ACTOR_ID || '');
      if (W.__KVPV_UNIVERSAL_HALTED) return { actor, unknownReason: 'universal_halted', manualOff: null };
      if (!owned()) return { actor, unknownReason: 'actor_not_owned', manualOff: null };
      return { actor, unknownReason: null, manualOff: S.enabled ? false : S.manualOffAt > 0 ? true : null };
    }
    function redRemainingWork() {
      const now = Date.now(), gate = rwGate(), ttlMs = redScanMs * 2;
      const redAtFinite = Number.isFinite(redAt) ? redAt : null;
      const redAgeMs = redAtFinite === null ? null : Math.max(0, now - redAtFinite);
      const items = [];
      for (const id of redActive) {
        if (items.length >= 256) {
          items.push(rwItem('red_dot_truncated', 'Chấm đỏ (còn nữa)', 'unknown', 'red_dot_items_truncated', 'red_dot'));
          break;
        }
        const meta = redCatalog.get(id), label = meta?.name || 'Chấm đỏ chưa ánh xạ ' + id, owner = meta?.module || 'red_dot';
        if (levelUpOff.has(id)) { items.push(rwItem(id, label, 'excluded', 'no_touch', owner)); continue; }
        if (id === 63) { items.push(rwItem(id, label, 'excluded', 'manual_only', owner)); continue; }
        if (id === 606) {
          const st = weekWelfareState();
          if (st.ready) items.push(rwItem(id, label, 'actionable', 'week_card_reward_ready', owner));
          else items.push(rwItem(id, label, 'unknown', st.reason || 'week_card_unknown', owner));
          continue;
        }
        if (id === 34) {
          // Red 34 = daily-trial navigation. Only allowlisted maps count;
          // forbidden-only remainder is excluded, never quest-first blocking.
          let trial = null; try { trial = (__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.()); } catch (_) {}
          const next = trial?.nextAction;
          if (next && [2051,2061,2721,2071,2081,2301,2331,2321,2311,2341].includes(Number(next.id)))
            items.push(rwItem(id, label, 'actionable', 'daily_trial_allowed_map_' + next.id, 'daily_trial'));
          else if (trial?.inFlight === true && [2051,2061,2721,2071,2081,2301,2331,2321,2311,2341].includes(Number(trial?.pending?.id)))
            items.push(rwItem(id, label, 'actionable', 'daily_trial_in_flight_allowed', 'daily_trial'));
          else if (trial)
            items.push(rwItem(id, label, 'excluded',
              trial.firstExcluded?.reason === 'no_touch_scene' ? 'no_touch_scene_only' : 'no_allowed_daily_trial_map',
              'daily_trial'));
          else items.push(rwItem(id, label, 'unknown', 'daily_trial_status_unavailable', 'daily_trial'));
          continue;
        }
        if (gate.manualOff === true) { items.push(rwItem(id, label, 'excluded', 'manual_off', owner)); continue; }
        if (!meta) { items.push(rwItem(id, label, 'unknown', 'unmapped_red_dot', owner)); continue; }
        if (meta.automatic === true) {
          const handler = registeredHandlers.has(id) || freeClaimRed.has(id) || navigatorIds.has(id) || !!meta.module;
          if (!handler) items.push(rwItem(id, label, 'unknown', 'needs_verified_handler', owner));
          else if (isDirectAction(meta) && !isDirectActionEnabled(id)) items.push(rwItem(id, label, 'excluded', 'manual_off', owner));
          else items.push(rwItem(id, label, 'actionable', 'lit_automatic_handler', owner));
          continue;
        }
        const text = String(meta.name || '') + ' ' + String(meta.route || '');
        const triage = RW_TRIAGE.exec(String(meta.name || ''))?.[1];
        if (RW_OTHER_LANE.test(text)) items.push(rwItem(id, label, 'excluded', 'other_lane_recorded', owner));
        else if (triage === 'KNB-or-ticket') items.push(rwItem(id, label, 'excluded', 'spend_knb_premium', owner));
        else if (triage === 'material-upgrade') items.push(rwItem(id, label, 'excluded', 'material_spend_catalog_only', owner));
        else if (triage === 'item-use') items.push(rwItem(id, label, 'excluded', 'item_use_catalog_only', owner));
        else if (triage === 'seasonal-dead') items.push(rwItem(id, label, 'excluded', 'seasonal_dead_catalog_only', owner));
        else if (triage) items.push(rwItem(id, label, 'unknown', 'needs_verified_mapping', owner));
        else if (RW_CHAT.test(text)) items.push(rwItem(id, label, 'excluded', 'chat_social_recorded', owner));
        else if (RW_SPEND.test(text)) items.push(rwItem(id, label, 'excluded', 'spend_knb_premium', owner));
        else if (RW_POLICY_OFF.test(text)) items.push(rwItem(id, label, 'excluded', 'policy_off_recorded', owner));
        else if (RW_NEEDS_VERIFIED.test(text)) items.push(rwItem(id, label, 'unknown', 'needs_verified_mapping', owner));
        else if (RW_NOT_AUTOMATED.test(text)) items.push(rwItem(id, label, 'excluded', 'not_automated_recorded', owner));
        else items.push(rwItem(id, label, 'unknown', 'spend_unclassified', owner));
      }
      // Auto-smelt slice: dung luyện runs without a lit red dot, so the
      // quest-first aggregator otherwise never sees ready items. Cached
      // probe data only (no native list reads here). Ready/blocked work is
      // deferred to the next probe/backoff expiry instead of actionable,
      // so a guard-held or unsafe-context bag cannot block far-ring entry
      // forever; an in-flight ACK is actionable until it lands (<=25s).
      if (S.enabled && gate.manualOff !== true && !gate.unknownReason) {
        const nextProbeAt = Math.max(now, Math.min(Number(S.lastSmeltProbeAt || 0) + 10000, Number(S.smeltProbeDueAt || Infinity)));
        for (const [key, task] of Object.entries(S.smelt)) {
          const label = { equip: 'Dung luyện trang bị', holy: 'Dung luyện thánh trang', pet: 'Dung luyện thần thú' }[key];
          if (task.pending) items.push(rwItem('smelt_' + key, label, 'actionable', 'waiting_smelt_ack', 'red_dot', Number(task.pending.at || now) + 25000));
          else if (task.blocked) items.push(rwItem('smelt_' + key, label, 'deferred', 'smelt_blocked_no_retry', 'red_dot', Math.max(nextProbeAt, blockedNextRetryAt(task, now))));
          else if (Number(task.readyItems) > 0) items.push(rwItem('smelt_' + key, label, 'deferred',
            /^(waiting_smelt_rpc|waiting_owned|disabled|send_error)/.test(String(task.reason || ''))
              ? task.reason + '_ready_' + task.readyItems
              : 'smelt_items_ready_' + task.readyItems + (task.heldItems ? '_held_' + task.heldItems : ''), 'red_dot', nextProbeAt));
          else if (task.probeReason === 'smelt_guard_unavailable' || task.probeReason === 'smelt_guard_error' || task.probeReason === 'smelt_list_error' || task.probeReason === 'smelt_guard_held_all' || task.probeReason === 'smelt_list_refreshing' || task.probeReason === 'smelt_list_refresh_error' || task.probeReason === 'smelt_no_valid_uid' || task.probeReason === 'smelt_gold_held_all')
            items.push(rwItem('smelt_' + key, label, 'deferred',
              task.probeReason === 'smelt_guard_held_all' && task.guardHeldSince && now - task.guardHeldSince > 600000
                ? 'smelt_guard_held_long' : task.probeReason, 'red_dot', task.probeReason === 'smelt_list_refreshing' ? Math.max(now, Number(S.smeltHolyProbeDueAt || now + 2100)) : now + RW_RECHECK_MS));
        }
      }
      // Compose 48/49 slice: pending ACK and ack-timeout backoff were
      // invisible to the aggregator (only the generic lit-red item
      // showed), so quest-first could not tell a 18s ACK wait or a 15min
      // backoff from actionable work. Cached state only.
      if (S.enabled && gate.manualOff !== true && !gate.unknownReason) {
        const C = S.compose;
        if (C.pending) items.push(rwItem('compose_48_49', 'Ghép đá/đạo cụ', 'actionable', 'waiting_compose_ack', 'red_dot', Number(C.pending.at || now) + 18000));
        else if (Number(C.blockedUntil) > now) items.push(rwItem('compose_48_49', 'Ghép đá/đạo cụ', 'deferred', 'compose_ack_timeout_backoff', 'red_dot', Number(C.blockedUntil)));
        else if (Number(C.probe?.available) > 0) items.push(rwItem('compose_48_49', 'Ghép đá/đạo cụ', 'deferred', 'compose_recipes_ready_' + Number(C.probe.available), 'red_dot', now + RW_RECHECK_MS));
      }
      // coBao + adventure slices: both run pending ACKs (30s) that were
      // invisible to the aggregator beyond the generic lit-red item.
      if (S.enabled && gate.manualOff !== true && !gate.unknownReason) {
        const B = S.coBao;
        if (B.pending) items.push(rwItem('cobao_46_159', 'Cổ Bảo/Thiên Kiếp', 'actionable', 'waiting_cobao_' + String(B.pending.action || 'ack') + '_ack', 'red_dot', Number(B.pending.at || now) + 30000));
        else if (B.blocked) items.push(rwItem('cobao_46_159', 'Cổ Bảo/Thiên Kiếp', 'deferred', 'cobao_blocked_no_retry', 'red_dot', blockedNextRetryAt(B, now)));
        else if (B.chainPlacement) items.push(rwItem('cobao_46_159', 'Cổ Bảo/Thiên Kiếp', 'deferred', 'waiting_claimed_fragment_sync', 'red_dot', now + RW_RECHECK_MS));
        const A = S.adventure;
        if (A.pending?.size > 0) {
          const oldest = Math.min(...[...A.pending.values()].map(v => Number(v?.at || now)));
          items.push(rwItem('adventure_141', 'Kỳ ngộ', 'actionable', 'waiting_adventure_ack_' + A.pending.size, 'red_dot', oldest + 30000));
        }
      }
      // Catch-all pending slice: ~54 pending systems, only smelt/compose/
      // coBao/adventure/mail have dedicated slices. Any other in-flight
      // ACK was invisible to the aggregator. Count them generically from
      // cached task state (object/Map/Set pending shapes).
      if (S.enabled && gate.manualOff !== true && !gate.unknownReason) {
        const sliced = new Set(['smelt', 'compose', 'coBao', 'adventure', 'mail']);
        const names = []; let oldest = Infinity;
        for (const [key, task] of Object.entries(S)) {
          if (sliced.has(key) || !task || typeof task !== 'object') continue;
          const pending = task.pending;
          const count = pending instanceof Map || pending instanceof Set ? pending.size
            : pending && typeof pending === 'object' ? 1 : 0;
          if (!count) continue;
          names.push(key + (count > 1 ? 'x' + count : ''));
          const ats = pending instanceof Map || pending instanceof Set
            ? [...pending.values()].map(v => Number(v?.at || now))
            : [Number(pending.at || now)];
          oldest = Math.min(oldest, ...ats);
        }
        if (names.length) items.push(rwItem('red_pending_other', 'Chấm đỏ chờ ACK (' + names.length + ')', 'actionable',
          'waiting_ack:' + names.slice(0, 8).join(','), 'red_dot', (Number.isFinite(oldest) ? oldest : now) + 30000));
        // Blocked catch-all: same systems parked in ack_timeout_no_retry
        // were invisible too; deferred to the earliest real retry time
        // (blockedNextRetryAt mirrors expireBlocked incl. daily cap).
        const blockedNames = []; let earliestRetry = Infinity;
        for (const [key, task] of Object.entries(S)) {
          if (sliced.has(key) || !task || typeof task !== 'object') continue;
          const blocked = task.blocked;
          const count = blocked instanceof Map || blocked instanceof Set ? blocked.size
            : blocked && typeof blocked === 'object' ? 1 : 0;
          if (!count || task.pending) continue;
          blockedNames.push(key + (count > 1 ? 'x' + count : ''));
          earliestRetry = Math.min(earliestRetry, blockedNextRetryAt(task, now));
        }
        if (blockedNames.length) items.push(rwItem('red_blocked_other', 'Chấm đỏ chờ backoff (' + blockedNames.length + ')', 'deferred',
          'blocked_no_retry:' + blockedNames.slice(0, 8).join(','), 'red_dot',
          Math.max(now + RW_RECHECK_MS, Number.isFinite(earliestRetry) ? earliestRetry : now + RW_RECHECK_MS)));
      }
      // at is the last scan attempt (redAt) so the aggregator's own
      // age>ttlMs check also lands on stale_red_dot; a failed scan keeps
      // redAt fresh, so redScanReady carries that failure as unknown.
      let quality = 'ok', unknownReason = null, at = redAtFinite;
      if (gate.unknownReason) { quality = 'unknown'; unknownReason = gate.unknownReason; at = now; }
      else if (gate.manualOff === true) at = now;
      else if (!S.enabled) { quality = 'unknown'; unknownReason = 'red_dot_disabled_unproven'; at = now; }
      else if (!redScanEverOk) { quality = 'unknown'; unknownReason = 'red_scan_unavailable'; at = now; }
      else if (!redScanReady) { quality = 'unknown'; unknownReason = 'red_scan_failed'; }
      else if (redAgeMs === null || redAgeMs > ttlMs) { quality = 'unknown'; unknownReason = 'stale_red_dot'; }
      if (!items.length) items.push(quality !== 'ok'
        ? rwItem('red_dot', 'Chấm đỏ', 'unknown', unknownReason, 'red_dot')
        : gate.manualOff === true
          ? rwItem('red_dot', 'Chấm đỏ', 'excluded', 'manual_off', 'red_dot')
          : rwItem('red_dot', 'Chấm đỏ', 'done', 'no_lit_red_dots', 'red_dot'));
      return {
        source: 'red_dot', actor: gate.actor, at, ttlMs, enabled: S.enabled,
        manualOff: gate.manualOff, quality, unknownReason,
        redAt: redAtFinite, redAgeMs, redScanMs, redScanReady, items
      };
    }
    function rwNextLogicDay(now) {
      const shifted = now + 7 * 3600000;
      let candidate = Math.floor(shifted / 86400000) * 86400000 + 5 * 3600000 - 7 * 3600000;
      if (candidate <= now) candidate += 86400000;
      return candidate;
    }
    function mailRemainingWork() {
      const now = Date.now(), gate = rwGate(), T = S.mail;
      const base = {
        source: 'mail', actor: gate.actor, at: now, ttlMs: RW_TTL_MS,
        enabled: S.enabled, manualOff: gate.manualOff
      };
      if (gate.unknownReason) return {
        ...base, quality: 'unknown', unknownReason: gate.unknownReason,
        items: [rwItem('mail', 'Thư', 'unknown', gate.unknownReason, 'mail')]
      };
      if (gate.manualOff === true) return {
        ...base, quality: 'ok', unknownReason: null,
        items: [rwItem('mail', 'Thư', 'excluded', 'manual_off', 'mail')]
      };
      let attempts = T.attemptDay === logicDayKey(now) ? Number(T.attempts || 0) : 0;
      // Signature only when retry/blocked state must be matched to the
      // current rows; the common path stays a plain row scan.
      const state = mailState(!(attempts > 0 || T.blocked));
      if (attempts > 0 && T.attemptSignature && state.signature !== T.attemptSignature) attempts = 0;
      let quality = 'ok', unknownReason = null;
      if (!state.modelReady) { quality = 'unknown'; unknownReason = 'mail_model_unavailable'; }
      else if (!state.rpcReady) { quality = 'unknown'; unknownReason = 'mail_rpc_unavailable'; }
      else if (!state.loaded || (state.hasMail && state.rowCount === 0)) { quality = 'unknown'; unknownReason = 'mail_not_loaded'; }
      else if (!state.hasMail && state.rowCount > 0) { quality = 'unknown'; unknownReason = 'mail_state_inconsistent'; }
      const items = [], claimCount = state.claimIds.length, deleteCount = state.deleteIds.length;
      if (T.pending?.phase === 'receive' || claimCount) {
        let itemState = 'actionable', nextAt = null;
        let reason = T.pending?.phase === 'receive' ? 'waiting_mail_receive_ack' : 'claimable_mail';
        if (!T.pending) {
          if (attempts >= MAIL_MAX_ATTEMPTS) {
            itemState = 'deferred'; reason = 'mail_receive_retry_cap'; nextAt = rwNextLogicDay(now);
          } else if (attempts > 0 && Number(T.nextRetryAt) > now) {
            itemState = 'deferred'; reason = 'mail_receive_retry_backoff'; nextAt = Number(T.nextRetryAt);
          } else if (T.bagBlocked) {
            itemState = 'deferred'; reason = String(T.bagBlocked.reason || 'mail_bag_blocked');
            nextAt = Math.max(now + RW_RECHECK_MS, Number(T.bagBlocked.at || 0) + RW_RECHECK_MS);
          } else if (state.receiving && T.stale) {
            itemState = 'deferred'; reason = 'mail_receive_already_pending';
            nextAt = Math.max(now + 1000, Number(T.stale.since || now) + MAIL_STALE_CLEAR_MS);
          } else if (state.receiving) reason = 'mail_receive_already_pending';
        }
        items.push(rwItem('mail_claim', 'Thư nhận thưởng (' + Math.max(claimCount, T.pending?.ids?.length || 0) + ')',
          itemState, reason, 'mail', nextAt));
      }
      if (T.pending?.phase === 'delete' || deleteCount) {
        let itemState = 'actionable', nextAt = null;
        let reason = T.pending?.phase === 'delete' ? 'waiting_mail_delete_ack'
          : state.delPending ? 'mail_delete_already_pending' : 'delete_only_mail';
        if (!T.pending && T.blocked?.phase === 'delete' && T.blocked.signature === state.signature) {
          itemState = 'deferred'; reason = 'mail_delete_blocked_no_retry';
          nextAt = Math.max(now + RW_RECHECK_MS, blockedNextRetryAt(T, now));
        }
        items.push(rwItem('mail_cleanup', 'Thư đã đọc chờ xóa (' + Math.max(deleteCount, T.pending?.ids?.length || 0) + ')',
          itemState, reason, 'mail', nextAt));
      }
      const excludedByReason = new Map();
      for (const row of state.excluded) excludedByReason.set(row.reason, (excludedByReason.get(row.reason) || 0) + 1);
      for (const [reason, count] of excludedByReason)
        items.push(rwItem('mail_excluded:' + reason, 'Thư loại trừ (' + count + ')', 'excluded', reason, 'mail'));
      if (state.truncated && !claimCount && !deleteCount && !T.pending) {
        items.unshift(rwItem('mail_truncated', 'Thư (còn hàng bị ẩn)', 'unknown',
          'mail_rows_truncated_uuid_gt_rows', 'mail'));
        if (quality === 'ok') { quality = 'unknown'; unknownReason = 'mail_rows_truncated_uuid_gt_rows'; }
      } else if (!claimCount && !deleteCount && !T.pending) {
        if (quality === 'ok') items.unshift(rwItem('mail', 'Thư', 'done', 'no_claimable_or_delete_mail', 'mail'));
        else if (!items.length) items.push(rwItem('mail', 'Thư', 'unknown', unknownReason, 'mail'));
      }
      if (!S.enabled && quality === 'ok') { quality = 'unknown'; unknownReason = 'mail_disabled_unproven'; }
      return { ...base, quality, unknownReason, items };
    }
    function remainingWork() {
      const t0 = performance.now();
      try { return { red_dot: redRemainingWork(), mail: mailRemainingWork() }; }
      finally {
        const ms = performance.now() - t0;
        runtimeHealth.rwCalls++; runtimeHealth.rwTotalMs += ms;
        if (ms > runtimeHealth.rwMaxMs) runtimeHealth.rwMaxMs = ms;
      }
    }

    // Manual-only lane (rp63): the ONLY way a registered non-automatic
    // handler runs. Automatic scan filters automatic===true, controls
    // cannot re-enable non-automatic ids, levelUpOff stays refused.
    function runManual(id) {
      const n = Number(id);
      syncBuiltInHandlers();
      const meta = redCatalog.get(n), handler = registeredHandlers.get(n);
      if (!Number.isSafeInteger(n) || levelUpOff.has(n) || !handler || meta?.automatic === true)
        return { ok: false, id: n, reason: 'not_manual_handler' };
      if (!S.enabled) return { ok: false, id: n, reason: 'red_dot_disabled' };
      if (!api.isActive(n)) return { ok: false, id: n, reason: 'red_dot_clear' };
      dispatchRegisteredHandler(n, handler);
      return { ok: true, id: n, reason: 'manual_dispatched' };
    }
    const api = Object.freeze({
      isActive(id) {
        __esmLocal461 = __captureESMMethod(this, "isActive", "init");
        if (!S.enabled) return false; inspectRed(); return redActive.has(Number(id));
      },
      activeIds() {
        __esmLocal462 = __captureESMMethod(this, "activeIds", "init");
        if (!S.enabled) return []; inspectRed(); return [...redActive];
      },
      catalog() {
        __esmLocal463 = __captureESMMethod(this, "catalog", "init");
        const t0 = performance.now();
        try { syncBuiltInHandlers(); inspectRed(); syncPluginMappings(); return [...redCatalog].map(__captureESMFunction((__esmLocal464 = (([id, meta]) => catalogView(id, meta, redActive.has(id)))), "")); }
        finally { const ms = performance.now() - t0; runtimeHealth.catalogCalls++; runtimeHealth.catalogTotalMs += ms; if (ms > runtimeHealth.catalogMaxMs) runtimeHealth.catalogMaxMs = ms; }
      }
    });
    W.KVPV_RED_DOT = api;
    W.KVPV_RED_DOT_MODULE = Object.freeze({
      start, stop, sync: tick, register, setControls, runManual,
      controlSettings() {
        return { groups: { ...redDotControls.groups }, ids: { ...redDotControls.ids } };
      },
      blockingRedIds, remainingWork, mailRemainingWork, redRemainingWork,
      // Planner-live feed (Abigail 2026-12-21): red-dot work in
      // planJobs shape so the global brain knows when/what. Pure read
      // of remainingWork; actionable release=now, deferred release=
      // nextAt, deadline=release+15m, rank 35 (daily/quest 30 first).
      plannerJobs(now = Date.now()) {
        if (!Number.isFinite(now)) now = Date.now();
        const rw = remainingWork();
        // Abigail 2026-12-21: smelt rank 7 when equip/pet bag <=5 free.
        let bagNearFull = false;
        try {
          const bag = W._Ba?._Ic?._aQ?.ins;
          for (const type of [1, 8, 11]) {
            const free = Number(bag?.getBagLeftNumById?.(type));
            if (Number.isFinite(free) && free >= 0 && free <= 5) bagNearFull = true;
          }
        } catch {}
        const jobs = [];
        for (const slice of [rw.red_dot, rw.mail]) {
          for (const item of slice?.items || []) {
            if (item.state !== 'actionable' && item.state !== 'deferred') continue;
            const releaseMs = item.state === 'actionable' ? now : Math.max(now, Number(item.nextAt) || now);
            jobs.push({ key: 'reddot:' + item.id, label: item.label, owner: '01-red-dot-module',
              state: item.state, reason: item.reason,
              rank: String(item.id).startsWith('smelt_') ? 1 : 35,
              priority: String(item.id).startsWith('smelt_') ? 1 : 35, travelMs: 0, inPlace: true, bagNearFull,
              releaseMs, deadlineMs: releaseMs + (String(item.id).startsWith('smelt_') ? 60000 : 900000),
              // Learned duration: smelt ACK detect avg when sampled,
              // else 30s prior; clamped 5s..120s for planner honesty.
              durationMs: Math.min(120000, Math.max(5000,
                runtimeHealth.smeltAckDetectCount
                  ? Math.round(runtimeHealth.smeltAckDetectTotalMs / runtimeHealth.smeltAckDetectCount) + 5000
                  : 30000)),
              // Aging input: how long this job has been waiting past
              // its release (actionable) — planner caps aging at 1.5x.
              waitMs: item.state === 'actionable' ? Math.max(0, now - (Number(item.nextAt) || now)) : 0,
              heldItems: String(item.id).startsWith('smelt_') ? (Number(S.smelt[String(item.id).slice(6)]?.heldItems) || 0) : 0,
              pendingAgeMs: String(item.id).startsWith('smelt_') && S.smelt[String(item.id).slice(6)]?.pending ? Math.max(0, now - S.smelt[String(item.id).slice(6)].pending.at) : 0,
              value: /^(smelt_guard_held|smelt_gold_held|smelt_no_valid_uid|smelt_list_refresh|waiting_smelt_rpc|waiting_owned|disabled|send_error)/.test(String(item.reason)) ? 1 : (item.state === 'actionable' ? 10 : 5) });
          }
        }
        const seen = new Map();
        for (const j of jobs) {
          const prev = seen.get(j.key);
          if (!prev || j.releaseMs < prev.releaseMs) seen.set(j.key, j);
        }
        jobs.length = 0; jobs.push(...seen.values());
        for (const j of jobs) {
          j.slackMs = j.deadlineMs - Math.max(now, j.releaseMs) - j.durationMs;
          j.valuePerMin = Math.round(j.value / (j.durationMs / 60000) * 100) / 100;
          j.feasible = j.slackMs >= 0;
        }
        return jobs.sort((a, b) => a.releaseMs - b.releaseMs || b.value - a.value);
      },
      plannerSummary(now = Date.now()) {
        const jobs = this.plannerJobs(now);
        const act = jobs.filter(j => j.state === 'actionable').length;
        const next = jobs.length ? Math.max(0, jobs[0].releaseMs - now) : null;
        const held = Object.values(S.smelt).reduce((a, t) => a + (Number(t.heldItems) || 0), 0);
        const blocked = Object.values(S.smelt).filter(t => t.blocked).length;
        return 'rd j=' + jobs.length + ' b=' + (jobs.some(j => j.bagNearFull) ? 1 : 0) + ' r=' + Object.values(S.smelt).reduce((a, t) => a + (Number(t.readyItems) || 0), 0) + ' hd=' + held + ' ml=' + runtimeHealth.mailEvents + ' cb=' + runtimeHealth.coBaoEvents + ' pn=' + Object.values(S.smelt).filter(t => t.pending).length + ' bk=' + blocked + ' av=' + runtimeHealth.adventureEvents + ' cl=' + runtimeHealth.smeltBlockedCleared + ' xf=' + runtimeHealth.xianfuEvents + ' ch=' + runtimeHealth.smeltChains + ' cd=' + runtimeHealth.smeltCooldownProbes + ' sw=' + runtimeHealth.sweepCoalesced + ' bg=' + runtimeHealth.bagChangeEvents + ' li=' + smeltAckRegistered.size + ' pd=' + (runtimeHealth.smeltProbeRuns ? Math.round(runtimeHealth.smeltProbeDelayTotalMs / runtimeHealth.smeltProbeRuns) : '-') + ' ug=' + jobs.filter(j => j.rank < 35).length + ' fs=' + jobs.filter(j => j.feasible).length + ' a=' + act +
          ' d=' + (jobs.length - act) + ' nx=' + (next === null ? '-' : Math.round(next / 1000)) +
          ' du=' + (jobs[0] ? Math.round(jobs[0].durationMs / 1000) : '-') + ' ak=' + (runtimeHealth.smeltAckDetectCount ? Math.round(runtimeHealth.smeltAckDetectTotalMs / runtimeHealth.smeltAckDetectCount) : '-');
      },
      blocksProgression() {
        __esmLocal465 = __captureESMMethod(this, "blocksProgression", "init");
        return blockingRedIds().length > 0;
      },
      blocksProgressionAfterWait() {
        refreshRedDotWaitQueue();
        const blockers = blockingRedIds();
        if (blockers.some(redId => !(Number(redDotWaitQueue.get(redId)?.deferOrder) > 0))) return true;
        return redActionInFlight(redDotWaitTimeoutMs);
      },
      ownsProgression() {
        __esmLocal466 = __captureESMMethod(this, "ownsProgression", "init");
        return S.enabled;
      },
      health() {
        const now = Date.now(), tickStalled = S.enabled && now - runtimeHealth.lastTickStartedAt > watchdogTimeoutMs;
        const pendingAcks = Object.entries(S).flatMap(([module, state]) => {
          const pending = state && typeof state === 'object' ? state.pending : null;
          if (!pending || typeof pending !== 'object' || pending.at === null || pending.at === undefined || !Number.isFinite(Number(pending.at))) return [];
          const ageMs = Math.max(0, now - Number(pending.at));
          const redId = pending.redId === null || pending.redId === undefined ? null :
            Number.isFinite(Number(pending.redId)) ? Number(pending.redId) : null;
          const catalog = redId === null ? null : redCatalog.get(redId);
          return [{ module, redId, name: catalog?.name ?? module, reason: String(state.reason ?? ''), ageMs, stalled: ageMs >= 60000 }];
        }).slice(0, 32);
        const handlerFaults = [...handlerHealth].filter(([, state]) => state.lastError || state.recoveries || state.disabled)
          .sort((a, b) => (b[1].lastFailureAt ?? 0) - (a[1].lastFailureAt ?? 0)).slice(0, 8)
          .map(([handler, state]) => ({
            handler: handler.name || 'anonymous', redId: state.lastRedId ?? null, failures: state.failures,
            quarantinedUntil: state.quarantinedUntil, recoveries: state.recoveries, disabled: state.disabled === true,
            disabledAt: state.disabledAt ?? 0, rearmInMs: state.disabled ? Math.max(0, handlerDisableRetryMs - (Date.now() - Number(state.disabledAt || 0))) : 0,
            lastFailureAt: state.lastFailureAt ?? 0, lastAction: state.lastAction ?? '', error: state.lastError
          }));
        const blockers = blockingRedIds().slice(0, 32).map(redId => {
          const catalog = redCatalog.get(redId);
          return { redId, name: catalog?.name ?? '', route: String(catalog?.route ?? '') };
        });
        return {
          enabled: S.enabled, timerActive: S.timer !== null, watchdogActive: watchdogTimer !== null, tickStalled,
          dispatchPolicy: 'red-dot dispatcher and native auto-stage run on independent timers',
          stageFlow: { running: S.stageTimer !== null, intervalMs: 1000, reason: S.stageReason, lastTickAt: S.lastStageTickAt },
          diagnosis: !S.enabled ? 'stopped' : S.timer === null ? 'dispatcher_timer_missing' : tickStalled ? 'dispatcher_tick_stalled' :
            runtimeHealth.consecutiveTickErrors ? 'dispatcher_tick_errors' :
              handlerFaults.some(item => item.disabled) ? 'handler_disabled' :
                handlerFaults.some(item => item.quarantinedUntil > now) ? 'handler_quarantined' :
                  pendingAcks.some(item => item.stalled) ? 'pending_ack_stalled' : 'healthy',
          reason: S.reason, lastError: S.lastError, lastTickStartedAt: runtimeHealth.lastTickStartedAt,
          lastTickCompletedAt: runtimeHealth.lastTickCompletedAt, lastTickDurationMs: runtimeHealth.lastTickDurationMs,
          timing: {
            tickRuns: runtimeHealth.tickRuns, maxTickDurationMs: runtimeHealth.maxTickDurationMs, slowTicks: runtimeHealth.slowTicks, tickAvgMs: runtimeHealth.tickRuns ? Math.round(runtimeHealth.tickDurationTotalMs / runtimeHealth.tickRuns * 100) / 100 : 0,
            inspectScans: runtimeHealth.inspectScans, maxInspectMs: runtimeHealth.maxInspectMs, inspectAvgMs: runtimeHealth.inspectScans ? Math.round(runtimeHealth.inspectTotalMs / runtimeHealth.inspectScans * 100) / 100 : 0,
            stageRuns: runtimeHealth.stageRuns, maxStageMs: runtimeHealth.maxStageMs, stageAvgMs: runtimeHealth.stageRuns ? Math.round(runtimeHealth.stageTotalMs / runtimeHealth.stageRuns * 100) / 100 : 0
          },
          consecutiveTickErrors: runtimeHealth.consecutiveTickErrors, timerRecoveries: runtimeHealth.timerRecoveries,
          lastRecoveryAt: runtimeHealth.lastRecoveryAt, lastRecovery: runtimeHealth.lastRecovery, lastHandlerId: runtimeHealth.lastHandlerId,
          activeRedIds: [...redActive].slice(0, 64).map(redId => {
            const catalog = redCatalog.get(redId);
            return { redId, name: String(catalog?.name ?? ''), automatic: catalog?.automatic === true };
          }), blockingRedIds: blockers,
          unknownRedIds: [...redActive].filter(id => !redCatalog.has(id)).slice(0, 64),
          learnerProposals: learnerProposals(8),
          deferredFailedRedDots: [...redDotFailureQueue]
            .filter(([, state]) => state.retryAt > now)
            .sort((a, b) => a[1].deferOrder - b[1].deferOrder)
            .slice(0, 32)
            .map(([redId, state]) => ({
              redId, name: String(redCatalog.get(redId)?.name ?? ''), failures: state.failures,
              retryAt: state.retryAt, retryInMs: Math.max(0, state.retryAt - now)
            })),
          deferredRedDots: [...redDotWaitQueue].filter(([, state]) => state.deferOrder > 0)
            .sort((a, b) => a[1].deferOrder - b[1].deferOrder)
            .map(([redId, state]) => ({ redId, name: String(redCatalog.get(redId)?.name ?? ''), waitedMs: Math.max(0, now - state.since) })),
          lastHandlerName: runtimeHealth.lastHandlerId === null ? '' : String(redCatalog.get(runtimeHealth.lastHandlerId)?.name ?? ''),
          pendingAcks, repairPolicy: 'allowlisted_runtime_recovery_only', handlerFaults,
          recentEvents: runtimeHealth.events.slice(-16).map(event => ({ ...event })),
          quanHung: (() => {
            const state = quanHungSnapshot(), mine = state.model?.selfMinesInfo;
            return {
              reason: S.quanHung.reason, redDot: state.redDot, active: state.active, pending: S.quanHung.pending ? { ...S.quanHung.pending } : null,
              blocked: S.quanHung.blocked ? { kind: S.quanHung.blocked.kind, reason: S.quanHung.blocked.reason } : null,
              challengeLeft: state.challengeLeft, farmLeft: state.farmLeft, hasOwnedPoint: !!state.model?.myPointInfo?.[0],
              freeMiningTime: Array.isArray(mine) ? Number(mine[1]) || 0 : null, miningActive: state.miningActive
            };
          })(),
          bagCapacity: bagCapacitySnapshot(), mailBagBlock: S.mail.bagBlocked ? { ...S.mail.bagBlocked } : null,
          maThan: {
            reason: S.maThan.reason, selected: S.maThan.selected ?? null,
            lastAttempt: S.maThan.blocked ?? S.maThan.pending ?? null,
            probe: (() => {
              const p = maThanEntryState(); return {
                ready: p.ready, reason: p.reason, floorLimit: p.floorLimit,
                bloodFloor: p.bloodFloor, unlock: p.unlock, selected: p.selected
              };
            })()
          }
        };
      },
      statusLite: () => ({ enabled: S.enabled, reason: S.reason, sent: S.sent, confirmed: S.confirmed,
        // Smelt diagnosis for the panel head: reason/ready/held per type
        // so 'dung luyen nhanh chua duoc' shows its cause live instead
        // of a silent bag (Abigail 2026-12-26, head had no smelt line).
        smelt: Object.fromEntries(Object.entries(S.smelt).map(([key, task]) => [key, {
          reason: task.reason, probeReason: task.probeReason ?? null,
          readyItems: task.readyItems ?? null, heldItems: task.heldItems ?? 0,
          pendingItems: task.pending?.ids?.length ?? 0,
          blockedItems: task.blocked?.ids?.length ?? 0 }])) }),
      status: __captureESMFunction((__esmLocal467 = (() => ({
        enabled: S.enabled, pollMs: redScanMs, workCadenceMs: redScanMs, redDotSnapshotMs: redScanMs, catalogSyncMs: redScanMs, auditRefreshMs: redScanMs, pendingPollMs: 1000, pendingTimerActive: S.pendingTimer !== null, redScanReady,
        redDotControlKeysIgnored: ignoredControlKeys.slice(0, 32),
        dispatchPolicy: 'red-dot dispatcher and native auto-stage run on independent timers',
        stageFlow: { running: S.stageTimer !== null, intervalMs: 1000, reason: S.stageReason, lastTickAt: S.lastStageTickAt },
        timing: {
          tickRuns: runtimeHealth.tickRuns, maxTickDurationMs: runtimeHealth.maxTickDurationMs, slowTicks: runtimeHealth.slowTicks, tickAvgMs: runtimeHealth.tickRuns ? Math.round(runtimeHealth.tickDurationTotalMs / runtimeHealth.tickRuns * 100) / 100 : 0,
          inspectScans: runtimeHealth.inspectScans, maxInspectMs: runtimeHealth.maxInspectMs, inspectAvgMs: runtimeHealth.inspectScans ? Math.round(runtimeHealth.inspectTotalMs / runtimeHealth.inspectScans * 100) / 100 : 0,
          stageRuns: runtimeHealth.stageRuns, maxStageMs: runtimeHealth.maxStageMs, stageAvgMs: runtimeHealth.stageRuns ? Math.round(runtimeHealth.stageTotalMs / runtimeHealth.stageRuns * 100) / 100 : 0, builtinSyncs: runtimeHealth.builtinSyncs, pluginCatalogWrites: runtimeHealth.pluginCatalogWrites, smeltAckSweeps: runtimeHealth.smeltAckSweeps, smeltAckDetectAvgMs: runtimeHealth.smeltAckDetectCount ? Math.round(runtimeHealth.smeltAckDetectTotalMs / runtimeHealth.smeltAckDetectCount) : null, smeltAckDetectMaxMs: runtimeHealth.smeltAckDetectMaxMs, composeAckDetectAvgMs: runtimeHealth.composeAckDetectCount ? Math.round(runtimeHealth.composeAckDetectTotalMs / runtimeHealth.composeAckDetectCount) : null, composeAckDetectMaxMs: runtimeHealth.composeAckDetectMaxMs, mailEvents: runtimeHealth.mailEvents, coBaoEvents: runtimeHealth.coBaoEvents, adventureEvents: runtimeHealth.adventureEvents, xianfuEvents: runtimeHealth.xianfuEvents, pendingSweeps: runtimeHealth.pendingSweeps, pendingSweepAvgMs: runtimeHealth.pendingSweeps ? Math.round(runtimeHealth.pendingSweepTotalMs / runtimeHealth.pendingSweeps * 10) / 10 : null, maxPendingSweepMs: runtimeHealth.maxPendingSweepMs, slowPendingSweeps: runtimeHealth.slowPendingSweeps, lastPendingSweepMs: runtimeHealth.lastPendingSweepMs, slowestStepName: runtimeHealth.slowestStepName, slowestStepMs: runtimeHealth.slowestStepMs, slowSteps: runtimeHealth.slowSteps, rwCalls: runtimeHealth.rwCalls, rwAvgMs: runtimeHealth.rwCalls ? Math.round(runtimeHealth.rwTotalMs / runtimeHealth.rwCalls * 100) / 100 : 0, rwMaxMs: Math.round(runtimeHealth.rwMaxMs * 100) / 100, catalogCalls: runtimeHealth.catalogCalls, catalogAvgMs: runtimeHealth.catalogCalls ? Math.round(runtimeHealth.catalogTotalMs / runtimeHealth.catalogCalls * 100) / 100 : 0, catalogMaxMs: Math.round(runtimeHealth.catalogMaxMs * 100) / 100, bagNewEvents: runtimeHealth.bagNewEvents, fusionInfoEvents: runtimeHealth.fusionInfoEvents, wearEvents: runtimeHealth.wearEvents, holyWearEvents: runtimeHealth.holyWearEvents, bagChangeEvents: runtimeHealth.bagChangeEvents, bagProbeCoalesced: runtimeHealth.bagProbeCoalesced, smeltProbeRuns: runtimeHealth.smeltProbeRuns, smeltProbeDelayAvgMs: runtimeHealth.smeltProbeRuns ? Math.round(runtimeHealth.smeltProbeDelayTotalMs / runtimeHealth.smeltProbeRuns) : null, smeltProbeDelayMaxMs: runtimeHealth.smeltProbeDelayMaxMs, holyInfoEvents: runtimeHealth.holyInfoEvents, equipInfoEvents: runtimeHealth.equipInfoEvents, taskAwardEvents: runtimeHealth.taskAwardEvents, taskSingleEvents: runtimeHealth.taskSingleEvents, mailStateEvents: runtimeHealth.mailStateEvents, magicInfoEvents: runtimeHealth.magicInfoEvents, magicActEvents: runtimeHealth.magicActEvents, rideInfoEvents: runtimeHealth.rideInfoEvents, sweepCoalesced: runtimeHealth.sweepCoalesced, adventureInfoEvents: runtimeHealth.adventureInfoEvents, xianfuInfoEvents: runtimeHealth.xianfuInfoEvents, resolveReplyEvents: runtimeHealth.resolveReplyEvents, petRefineEvents: runtimeHealth.petRefineEvents, awardLvEvents: runtimeHealth.awardLvEvents, cpAwardEvents: runtimeHealth.cpAwardEvents, helpInfoEvents: runtimeHealth.helpInfoEvents, inspEvents: runtimeHealth.inspEvents, inspStateEvents: runtimeHealth.inspStateEvents, autoInspEvents: runtimeHealth.autoInspEvents, cpTimesEvents: runtimeHealth.cpTimesEvents, cpUpdEvents: runtimeHealth.cpUpdEvents, broadEndEvents: runtimeHealth.broadEndEvents, broadWareEvents: runtimeHealth.broadWareEvents, broadIncomeEvents: runtimeHealth.broadIncomeEvents, broadStarEvents: runtimeHealth.broadStarEvents, updRecordEvents: runtimeHealth.updRecordEvents, joinAwardEvents: runtimeHealth.joinAwardEvents, ranksEvents: runtimeHealth.ranksEvents, synTimeEvents: runtimeHealth.synTimeEvents, bsTimesEvents: runtimeHealth.bsTimesEvents, bsPromptEvents: runtimeHealth.bsPromptEvents, bsDeathEvents: runtimeHealth.bsDeathEvents, cpSceneEvents: runtimeHealth.cpSceneEvents, sceneOpEvents: runtimeHealth.sceneOpEvents, preActEvents: runtimeHealth.preActEvents, impActEvents: runtimeHealth.impActEvents, namActEvents: runtimeHealth.namActEvents, namedInfoEvents: runtimeHealth.namedInfoEvents, dtInitEvents: runtimeHealth.dtInitEvents, dtUpdEvents: runtimeHealth.dtUpdEvents, soulReplyEvents: runtimeHealth.soulReplyEvents, signInfoEvents: runtimeHealth.signInfoEvents, signResultEvents: runtimeHealth.signResultEvents, bsDicEvents: runtimeHealth.bsDicEvents, bsDic2Events: runtimeHealth.bsDic2Events, actOpenEvents: runtimeHealth.actOpenEvents, actOpenReplyEvents: runtimeHealth.actOpenReplyEvents, actOpen2Events: runtimeHealth.actOpen2Events, fcStateEvents: runtimeHealth.fcStateEvents, seveDayEvents: runtimeHealth.seveDayEvents, curLvEvents: runtimeHealth.curLvEvents, guideEvents: runtimeHealth.guideEvents, curLv2Events: runtimeHealth.curLv2Events, guide2Events: runtimeHealth.guide2Events, cardPickEvents: runtimeHealth.cardPickEvents, cardPickCfgEvents: runtimeHealth.cardPickCfgEvents, pickMoveEvents: runtimeHealth.pickMoveEvents, pickMove2Events: runtimeHealth.pickMove2Events, curLv3Events: runtimeHealth.curLv3Events, guideListEvents: runtimeHealth.guideListEvents, curGuideEvents: runtimeHealth.curGuideEvents, forceFurnitureEvents: runtimeHealth.forceFurnitureEvents, clockTmEvents: runtimeHealth.clockTmEvents, speedRateEvents: runtimeHealth.speedRateEvents, dUpValEvents: runtimeHealth.dUpValEvents, xO1Events: runtimeHealth.xO1Events, xO2Events: runtimeHealth.xO2Events, xO3Events: runtimeHealth.xO3Events, xO4Events: runtimeHealth.xO4Events, updUnitEvents: runtimeHealth.updUnitEvents, updRichEvents: runtimeHealth.updRichEvents, guideInfoEvents: runtimeHealth.guideInfoEvents, guideInfo2Events: runtimeHealth.guideInfo2Events, guideInfo3Events: runtimeHealth.guideInfo3Events, checkRpEvents: runtimeHealth.checkRpEvents, checkRp2Events: runtimeHealth.checkRp2Events, giftPointEvents: runtimeHealth.giftPointEvents, evt5174Events: runtimeHealth.evt5174Events, smallGameEvents: runtimeHealth.smallGameEvents, guideEvtEvents: runtimeHealth.guideEvtEvents, chanKhiEvents: runtimeHealth.chanKhiEvents, evt5178Events: runtimeHealth.evt5178Events, rp5179Events: runtimeHealth.rp5179Events, maxFiEvents: runtimeHealth.maxFiEvents, goldNEvents: runtimeHealth.goldNEvents, moneyEvents: runtimeHealth.moneyEvents, catchEvtEvents: runtimeHealth.catchEvtEvents, customizeEvents: runtimeHealth.customizeEvents, nguyenBaoEvents: runtimeHealth.nguyenBaoEvents, customize2Events: runtimeHealth.customize2Events, customize3Events: runtimeHealth.customize3Events, evt5189Events: runtimeHealth.evt5189Events, smallGame2Events: runtimeHealth.smallGame2Events, guide2EvtEvents: runtimeHealth.guide2EvtEvents, chanKhi2Events: runtimeHealth.chanKhi2Events, mainRpEvents: runtimeHealth.mainRpEvents, oneKeyEvents: runtimeHealth.oneKeyEvents, oneKey2Events: runtimeHealth.oneKey2Events, oneKey3Events: runtimeHealth.oneKey3Events, evt5198Events: runtimeHealth.evt5198Events, equip5199Events: runtimeHealth.equip5199Events, thayTheEvents: runtimeHealth.thayTheEvents, searchSelectEvents: runtimeHealth.searchSelectEvents, evt5206Events: runtimeHealth.evt5206Events, evt5207Events: runtimeHealth.evt5207Events, checkRp5208Events: runtimeHealth.checkRp5208Events, bornLevEvents: runtimeHealth.bornLevEvents, checkRp5211Events: runtimeHealth.checkRp5211Events, skill5212Events: runtimeHealth.skill5212Events, skill5213Events: runtimeHealth.skill5213Events, evt5214Events: runtimeHealth.evt5214Events, dotDis5215Events: runtimeHealth.dotDis5215Events, dotDis5216Events: runtimeHealth.dotDis5216Events, evt5217Events: runtimeHealth.evt5217Events, evt5218Events: runtimeHealth.evt5218Events, upLevaeRpEvents: runtimeHealth.upLevaeRpEvents, dotDis5220Events: runtimeHealth.dotDis5220Events, cuongHoa5221Events: runtimeHealth.cuongHoa5221Events, dotDis5222Events: runtimeHealth.dotDis5222Events, evt5223Events: runtimeHealth.evt5223Events, evt5224Events: runtimeHealth.evt5224Events, smeltBlockedCleared: runtimeHealth.smeltBlockedCleared, smeltChains: runtimeHealth.smeltChains, smeltCooldownProbes: runtimeHealth.smeltCooldownProbes, eventDues: { mail: !!S.mailEventDue, coBao: !!S.coBaoEventDue, chainDispatch: !!S.chainDispatchDue }, ackListeners: smeltAckRegistered.size
        },
        reason: S.reason, sent: S.sent, confirmed: S.confirmed, lastError: S.lastError,
        personalDungeon: __getKVPV4()?.status?.() ?? null,
        expGroup: { reason: S.expGroup.reason, blocking: S.expGroup.blocking, red53: api.isActive(53), coordinator: __getKVPV12()?.status?.() ?? null },
        pending: [...(svipPending ? [{ id: 'svipRewards325', at: svipPending.at, reason: svipPending.reason, error: svipPending.error ?? '' }] : []),
        ...(S.expedition.pending ? [{ id: 'expeditionTask', redId: S.expedition.pending.redId, taskId: S.expedition.pending.id, at: S.expedition.pending.at }] : []),
        ...(S.expeditionMilestone.pending ? [{ id: 'expeditionMilestone', redId: 979, level: S.expeditionMilestone.pending.level, at: S.expeditionMilestone.pending.at }] : []),
        ...(S.quanHung.pending ? [{ id: 'quanHung892', kind: S.quanHung.pending.kind, cityId: S.quanHung.pending.cityId ?? null, at: S.quanHung.pending.at }] : []),
        ...(S.weeklyWelfare.pending ? [{ id: 'weeklyWelfare606', at: S.weeklyWelfare.pending.at, probedAt: S.weeklyWelfare.pending.probedAt }] : []),
        ...(S.jiuXiaoLing.pending ? [{ id: 'jiuXiaoLing', redId: S.jiuXiaoLing.pending.redId, kind: S.jiuXiaoLing.pending.kind, taskId: S.jiuXiaoLing.pending.id, at: S.jiuXiaoLing.pending.at, probedAt: S.jiuXiaoLing.pending.probedAt }] : []),
        ...(S.weekendConsume.pending ? [{ id: 'weekendConsume321', rewardId: S.weekendConsume.pending.id, at: S.weekendConsume.pending.at, probedAt: S.weekendConsume.pending.probedAt }] : []),
        ...(S.dailyCheckin.pending ? [{ id: 'dailyCheckin257', at: S.dailyCheckin.pending.at }] : []),
        ...(S.loginAwards.pending ? [{ id: 'loginAward', redId: S.loginAwards.pending.redId, act: S.loginAwards.pending.act, rewardId: S.loginAwards.pending.id, at: S.loginAwards.pending.at }] : []),
        ...(S.onlineReward.pending ? [{ id: 'onlineReward259', rewardId: S.onlineReward.pending.id, at: S.onlineReward.pending.at }] : []),
        ...(S.dailyMonster.pending ? [{ id: 'dailyMonster57', type: S.dailyMonster.pending.type, at: S.dailyMonster.pending.at }] : []),
        ...(S.payTurntableReward.pending ? [{ id: 'payTurntableReward306', rewardId: S.payTurntableReward.pending.id, at: S.payTurntableReward.pending.at, probedAt: S.payTurntableReward.pending.probedAt }] : []),
        ...(S.happyFrenzy.pending ? [{ id: 'happyFrenzy346', kind: S.happyFrenzy.pending.kind, rewardId: S.happyFrenzy.pending.id, at: S.happyFrenzy.pending.at, probedAt: S.happyFrenzy.pending.probedAt }] : []),
        ...(S.mail.pending ? [{ id: 'mail', phase: S.mail.pending.phase, ids: S.mail.pending.ids?.length ?? 0, at: S.mail.pending.at }] : []),
        ...(S.tienThe.pending ? [{ id: 'tienTheCultivation', at: S.tienThe.pending.at, choice: S.tienThe.pending.choice }] : []),
        ...(S.runeResolve.pending ? [{ id: 'runeResolve', at: S.runeResolve.pending.at, items: S.runeResolve.pending.items }] : []),
        ...(S.weaponSoul.pending ? [{ id: 'weaponSoul', at: S.weaponSoul.pending.at, choice: S.weaponSoul.pending.choice }] : []),
        ...(S.wingSoul.pending ? [{ id: 'wingSoul', at: S.wingSoul.pending.at, choice: S.wingSoul.pending.choice }] : []),
        ...(S.fashionSoul.pending ? [{ id: 'fashionSoul', at: S.fashionSoul.pending.at, choice: S.fashionSoul.pending.choice }] : []),
        ...(S.armSoul.pending ? [{ id: 'armSoul', at: S.armSoul.pending.at, choice: S.armSoul.pending.choice }] : []),
        ...(S.maThan.pending ? [{ id: 'maThanHighestFloor', at: S.maThan.pending.at, ...S.maThan.pending }] : []),
        ...(S.thanThuStrength.pending ? [{ id: 'thanThuStrength', at: S.thanThuStrength.pending.at, choice: S.thanThuStrength.pending.choice }] : []),
        ...(S.tombGear.pending ? [{ id: 'tombGear', redId: S.tombGear.pending.redId, stage: S.tombGear.pending.stage, choice: S.tombGear.pending.choice, at: S.tombGear.pending.at }] : []),
        ...(S.cloakSoul.pending ? [{ id: 'cloakSoul', at: S.cloakSoul.pending.at, choice: S.cloakSoul.pending.choice }] : []),
        ...(S.mount.pending ? [{ id: 'mount', redId: S.mount.pending.redId, choice: S.mount.pending.choice, at: S.mount.pending.at }] : []),
        ...(S.linhThu.pending ? [{ id: 'linhThu', redId: S.linhThu.pending.redId, choice: S.linhThu.pending.choice, at: S.linhThu.pending.at }] : []),
        ...(S.treasureFree.pending ? [{ id: 'treasureFree', redId: S.treasureFree.pending.redId, type: S.treasureFree.pending.type, at: S.treasureFree.pending.at }] : []),
        ...(S.transform.pending ? [{ id: 'transform', at: S.transform.pending.at, kind: S.transform.pending.kind, redId: S.transform.pending.redId }] : [])],
        tienThe: { reason: S.tienThe.reason, pending: !!S.tienThe.pending, blocked: !!S.tienThe.blocked },
        weeklyWelfare: { reason: S.weeklyWelfare.reason, pending: !!S.weeklyWelfare.pending, blocked: !!S.weeklyWelfare.blocked, probe: (__captureESMFunction((__esmLocal468 = (() => { const p = weekWelfareState(); return { ready: p.ready, reason: p.reason, active: p.active, count: p.count }; })), ""))() },
        jiuXiaoLing: { reason: S.jiuXiaoLing.reason, pending: !!S.jiuXiaoLing.pending, blocked: !!S.jiuXiaoLing.blocked, probe: Object.fromEntries([370, 371, 372].map(__captureESMFunction((__esmLocal469 = (id => { const p = jiuXiaoState(id); return [id, { ready: p.ready, reason: p.reason, kind: p.kind, taskId: p.id, level: p.level, claimed: p.claimed, rewardLevel: p.rewardLevel }]; })), ""))) },
        weekendConsume: { reason: S.weekendConsume.reason, pending: !!S.weekendConsume.pending, blocked: !!S.weekendConsume.blocked, probe: (__captureESMFunction((__esmLocal470 = (() => { const p = weekendConsumeState(); return { ready: p.ready, reason: p.reason, id: p.id, active: p.active, endTime: p.endTime }; })), ""))() },
        dailyCheckin: { reason: S.dailyCheckin.reason, pending: !!S.dailyCheckin.pending, blocked: !!S.dailyCheckin.blocked, probe: (__captureESMFunction((__esmLocal471 = (() => { const p = dailyCheckinState(); return { ready: p.ready, reason: p.reason, signState: p.signState, signNum: p.signNum, dayNum: p.dayNum }; })), ""))() },
        loginAwards: { reason: S.loginAwards.reason, pending: S.loginAwards.pending ? { ...S.loginAwards.pending } : null, blocking: S.loginAwards.blocking, blocked: !!S.loginAwards.blocked, claimed: S.loginAwards.claimed, probes: [...loginAwardIds].map(__captureESMFunction((__esmLocal472 = (id => { const p = loginAwardState(id); return { redId: id, ready: p.ready, reason: p.reason, act: p.act, kind: p.kind, claimable: p.claimable?.map(__captureESMFunction((__esmLocal473 = (row => row.id)), "")) ?? [] }; })), "")) },
        onlineReward: { reason: S.onlineReward.reason, pending: !!S.onlineReward.pending, blocked: !!S.onlineReward.blocked, probe: (__captureESMFunction((__esmLocal474 = (() => { const p = onlineRewardState(); return { ready: p.ready, reason: p.reason, id: p.id }; })), ""))() },
        dailyMonster: { reason: S.dailyMonster.reason, pending: S.dailyMonster.pending ? { ...S.dailyMonster.pending } : null, blocking: S.dailyMonster.blocking, blocked: !!S.dailyMonster.blocked, claimed: S.dailyMonster.claimed, probe: [dailyMonsterState(0), dailyMonsterState(1)].map(__captureESMFunction((__esmLocal475 = (p => ({ type: p.type, ready: p.ready, reason: p.reason, kills: p.kills, need: p.need, received: p.received, max: p.max, born: p.born, grade: p.grade }))), "")) },
        adventure: { reason: S.adventure.reason, blocking: S.adventure.blocking, dispatched: S.adventure.dispatched, native: __getKVPV0()?.status?.() ?? null },
        payTurntableReward: { reason: S.payTurntableReward.reason, pending: !!S.payTurntableReward.pending, blocking: S.payTurntableReward.blocking, blocked: !!S.payTurntableReward.blocked, lastRefresh: S.payTurntableReward.lastRefresh, probe: (__captureESMFunction((__esmLocal476 = (() => { const p = payTurntableRewardState(); return { ready: p.ready, reason: p.reason, id: p.id, rewardCount: p.rewardCount, modelReady: p.modelReady, rpcReady: p.rpcReady, rewards: p.rewards }; })), ""))() },
        happyFrenzy: { reason: S.happyFrenzy.reason, pending: !!S.happyFrenzy.pending, blocking: S.happyFrenzy.blocking, blocked: !!S.happyFrenzy.blocked, probe: (__captureESMFunction((__esmLocal477 = (() => { const p = happyFrenzyState(); return { ready: p.ready, reason: p.reason, kind: p.kind, id: p.id, points: p.points, taskCount: p.taskCount, milestoneCount: p.milestoneCount }; })), ""))() },
        mail: { reason: S.mail.reason, pending: S.mail.pending?.phase ?? null, blocking: S.mail.blocking, blocked: !!S.mail.blocked, bagBlocked: S.mail.bagBlocked ? { ...S.mail.bagBlocked } : null, claimed: S.mail.claimed, deleted: S.mail.deleted, attempts: S.mail.attempts ?? 0, nextRetryAt: S.mail.nextRetryAt ?? 0, lastFailure: S.mail.lastFailure ? { ...S.mail.lastFailure } : null, staleGetAttach: S.mail.stale ? { since: S.mail.stale.since, refreshed: S.mail.stale.refreshed, clearedForAttempt: S.mail.stale.clearedForAttempt } : null, excluded: S.mail.excluded ?? [], events: (S.mail.events ?? []).slice(-8), probe: (__captureESMFunction((__esmLocal478 = (() => { const p = mailState(); return { available: p.available, hasMail: p.hasMail, loaded: p.loaded, rowCount: p.rowCount, claimIds: p.claimIds, deleteIds: p.deleteIds, excluded: p.excluded, receiving: p.receiving, delPending: p.delPending, modelReady: p.modelReady, rpcReady: p.rpcReady }; })), ""))() },
        xianwei: { reason: S.xianwei.reason, pending: !!S.xianwei.pending, blocking: S.xianwei.blocking, blocked: !!S.xianwei.blocked, claimed: S.xianwei.claimed, probe: (__captureESMFunction((__esmLocal479 = (() => { const p = xianweiSnapshot(); return { ready: p.ready, reason: p.reason, poslv: p.poslv, eligible: p.eligible, modelReady: p.modelReady, rpcReady: p.rpcReady }; })), ""))() },
        expeditionTasks: { reason: S.expedition.reason, pending: S.expedition.pending ? { ...S.expedition.pending } : null, blocked: S.expedition.blocked ? { ...S.expedition.blocked } : null, blocking: S.expedition.blocking, claimed: S.expedition.claimed, error: S.expedition.error, legacyDisabled: S.expedition.legacyDisabled, legacyError: S.expedition.legacyError, probes: [977, 978].map(redId => { const p = expeditionTaskSnapshot(redId); return { redId, ready: p.ready, reason: p.reason, active: p.active, eligible: p.eligible?.length ?? 0, rpcReady: p.rpcReady }; }) },
        expeditionMilestone: { reason: S.expeditionMilestone.reason, pending: S.expeditionMilestone.pending ? { ...S.expeditionMilestone.pending } : null, blocked: S.expeditionMilestone.blocked ? { ...S.expeditionMilestone.blocked } : null, claimed: S.expeditionMilestone.claimed, probe: (() => { const p = expeditionMilestoneSnapshot(); return { ready: p.ready, reason: p.reason, active: p.active, score: p.score, eligible: p.eligible?.length ?? 0, rpcReady: p.rpcReady }; })() },
        quanHung: { reason: S.quanHung.reason, pending: S.quanHung.pending ? { ...S.quanHung.pending } : null, blocked: S.quanHung.blocked ? { kind: S.quanHung.blocked.kind, reason: S.quanHung.blocked.reason, at: S.quanHung.blocked.at } : null, completed: S.quanHung.completed, error: S.quanHung.error, redDot: api.isActive(892), probe: (() => { const p = quanHungSnapshot(); return { active: p.active, challengeLeft: p.challengeLeft, farmLeft: p.farmLeft, miningActive: p.miningActive }; })() },
        tienDan: { reason: S.tienDan.reason, pending: !!S.tienDan.pending, blocked: !!S.tienDan.blocked },
        marriage: {
          reason: S.marriage.reason, pending: S.marriage.pending ? { ...S.marriage.pending } : null,
          blocking: S.marriage.blocking, blocked: !!S.marriage.blocked, claimed: S.marriage.claimed, upgraded: S.marriage.upgraded,
          probes: Object.fromEntries([375, 376, 378, 379, 380, 382, 383, 384, 385].map(__captureESMFunction((__esmLocal480 = (id => [id, (__captureESMFunction((__esmLocal481 = (() => {
            if (id === 375 || id === 376) { const rows = marryTaskRows(id === 376 ? 1 : 2); return { ready: rows.some(__captureESMFunction((__esmLocal482 = (row => Number(row[3]) === 1)), "")), rows: rows.length }; }
            if (id === 378) { const p = marryRingModel(); return { ready: !!p?.checkRingUPRP?.(), level: Number(p?._level || 0), exp: Number(p?._exp || 0) }; }
            if (id === 379) { const p = W._Ba?._Yo?.marryFate?._jUt?.ins; return { ready: p?.checkLVUPRP?.() === true, material: ringMaterial().count }; }
            if (id === 380) { const p = marryRelation(); return { ready: Number(p?.getIntimacyRewardLevel?.() || 0) < Number(p?.getIntimateLevel?.() || 0), level: Number(p?.getIntimateLevel?.() || 0), rewardLevel: Number(p?.getIntimacyRewardLevel?.() || 0) }; }
            if (id === 382) { const p = ringSkillChoice(); return { ready: !!p, choice: p }; }
            if (id === 383) { const p = marryCardModel(); return { ready: Number(p?.marryRewardItemState) === 1 && Number(p?.marryRewardState) === 1 }; }
            if (id === 384 || id === 385) { const p = marryTokenRankChoice(); return { ready: !!p, choice: p }; }
            return { ready: api.isActive(id) };
          })), ""))()])), "")))
        },
        phucOa: {
          reason: S.phucOa.reason, pending: S.phucOa.pending ? { ...S.phucOa.pending } : null,
          blocking: S.phucOa.blocking, blocked: !!S.phucOa.blocked, upgraded: S.phucOa.upgraded,
          probes: {
            nurture: (__captureESMFunction((__esmLocal483 = (() => { const p = phucOaLevelChoice(); return { ready: !!p, choice: p }; })), ""))(),
            supplement: (__captureESMFunction((__esmLocal484 = (() => { const p = phucOaFeedChoice(); return { ready: !!p, choice: p }; })), ""))(),
            immortalSkill: (__captureESMFunction((__esmLocal485 = (() => { const p = phucOaSkillChoice(); return { ready: !!p, choice: p }; })), ""))()
          }
        },
        coBao: {
          reason: S.coBao.reason, pending: S.coBao.pending ? { ...S.coBao.pending } : null, blocking: S.coBao.blocking,
          blocked: !!S.coBao.blocked, chainPlacement: S.coBao.chainPlacement, claimed: S.coBao.claimed, placed: S.coBao.placed,
          stageReward: (__captureESMFunction((__esmLocal486 = (() => { const p = coBaoStageReward(); return { ready: !!p, level: p?.level ?? null, mapId: p?.mapId ?? null, panel: coBaoThienKiepPanel().open }; })), ""))(),
          fragments: (__captureESMFunction((__esmLocal487 = (() => { const p = coBaoFragments(); return { ready: p.ready, reason: p.reason, count: p.count, owned: p.own, rows: p.rows }; })), ""))()
        },
        runeResolve: { reason: S.runeResolve.reason, pending: !!S.runeResolve.pending, blocked: !!S.runeResolve.blocked, automatic: false, manual: true },
        weaponSoul: { reason: S.weaponSoul.reason, pending: !!S.weaponSoul.pending, blocked: !!S.weaponSoul.blocked },
        wingSoul: { reason: S.wingSoul.reason, pending: !!S.wingSoul.pending, blocked: !!S.wingSoul.blocked },
        fashionSoul: { reason: S.fashionSoul.reason, pending: !!S.fashionSoul.pending, blocked: !!S.fashionSoul.blocked },
        armSoul: { reason: S.armSoul.reason, pending: !!S.armSoul.pending, blocked: !!S.armSoul.blocked },
        maThan: { reason: S.maThan.reason, pending: !!S.maThan.pending, blocked: !!S.maThan.blocked, selected: S.maThan.selected, confirmed: S.maThan.confirmed, probe: (__captureESMFunction((__esmLocal488 = (() => { const p = maThanEntryState(); return { ready: p.ready, reason: p.reason, active: p.active, challenge: p.challenge, bloodFloor: p.bloodFloor, unlock: p.unlock, floorLimit: p.floorLimit, selected: p.selected }; })), ""))() },
        soulEating: { reason: S.soulEating.reason, pending: !!S.soulEating.pending, blocked: !!S.soulEating.blocked, probe: (__captureESMFunction((__esmLocal489 = (() => { const p = moshenState(656); return { ready: p.ready, reason: p.reason, exp: p.exp, showId: p.showId, itemType: p.itemType, parts: p.parts, readyParts: p.readyParts }; })), ""))() },
        thanThuStrength: { reason: S.thanThuStrength.reason, pending: !!S.thanThuStrength.pending, blocked: !!S.thanThuStrength.blocked, probe: (__captureESMFunction((__esmLocal490 = (() => { const p = thanThuStrengthState(); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        gearStrength: { reason: S.gearStrength.reason, pending: !!S.gearStrength.pending, blocked: !!S.gearStrength.blocked, probe: (__captureESMFunction((__esmLocal491 = (() => { const p = gearStrengthState(); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        soulStone: { reason: S.soulStone.reason, pending: !!S.soulStone.pending, blocked: !!S.soulStone.blocked, probe: (__captureESMFunction((__esmLocal492 = (() => { const p = soulStoneState(); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        soulForge: { reason: S.soulForge.reason, pending: !!S.soulForge.pending, blocked: !!S.soulForge.blocked, probe: (__captureESMFunction((__esmLocal493 = (() => { const p = soulForgeState(); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        inventoryUse: { reason: S.inventoryUse.reason, pending: !!S.inventoryUse.pending, blocking: S.inventoryUse.blocking, used: S.inventoryUse.used, skipped: S.inventoryUse.skipped, probe: S.inventoryUse.probe ?? null },
        smelt: Object.fromEntries(Object.entries(S.smelt).map(__captureESMFunction((__esmLocal494 = (([key, task]) => [key, {
          reason: task.reason, pending: !!task.pending, blocking: task.blocking, ack: task.ack,
          items: task.pending?.ids?.length ?? 0, readyItems: task.readyItems ?? null, heldItems: task.heldItems ?? 0,
          blocked: !!task.blocked, blockedItems: task.blocked?.ids?.length ?? 0,
          probeReason: task.probeReason ?? null, rpcReady: typeof smeltSpecs[key]?.rpc?.()?.[smeltSpecs[key]?.method] === 'function', guardHeldMs: task.guardHeldSince ? Math.max(0, Date.now() - task.guardHeldSince) : 0, lastAckAt: task.lastAckAt ?? null,
          nextProbeInMs: Math.max(0, Math.min(Number(S.lastSmeltProbeAt || 0) + 10000, Number(S.smeltProbeDueAt || Infinity)) - Date.now())
        }])), ""))),
        compose: { reason: S.compose.reason, pending: !!S.compose.pending, blocking: S.compose.blocking, ack: S.compose.ack, confirmed: S.compose.confirmed, failed: S.compose.failed, blockedUntil: S.compose.blockedUntil, probe: S.compose.probe, equip173: equipComposeProbe() },
        tombGear: { reason: S.tombGear.reason, pending: !!S.tombGear.pending, blocked: !!S.tombGear.blocked, probe: (__captureESMFunction((__esmLocal495 = (() => { const p = tombGearState(); return { ready: p.ready, reason: p.reason, stage: p.stage, choice: p.choice }; })), ""))() },
        cloakSoul: { reason: S.cloakSoul.reason, pending: !!S.cloakSoul.pending, blocked: !!S.cloakSoul.blocked },
        transform: { reason: S.transform.reason, pending: !!S.transform.pending, blocked: !!S.transform.blocked },
        mount: { reason: S.mount.reason, pending: !!S.mount.pending, blocked: !!S.mount.blocked, bulkBless: !!S.mount.bulkBless, probe: (__captureESMFunction((__esmLocal496 = (() => { const p = mountState(12); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        linhThu: { reason: S.linhThu.reason, pending: !!S.linhThu.pending, blocked: !!S.linhThu.blocked, bulkBless: !!S.linhThu.bulkBless, probe: (__captureESMFunction((__esmLocal497 = (() => { const p = linhThuState(3); return { ready: p.ready, reason: p.reason, choice: p.choice }; })), ""))() },
        treasureFree: { reason: S.treasureFree.reason, pending: !!S.treasureFree.pending, blocked: !!S.treasureFree.blocked },
        xianfu: {
          reason: S.xianfu.reason, pending: S.xianfu.pending ? { ...S.xianfu.pending } : null, blocked: !!S.xianfu.blocked, ack: S.xianfu.ack,
          blockedTries: Number(S.xianfu.blockedTries || 0), blockedRetryInMs: S.xianfu.blockedAt ? Math.max(0, XIANFU_BLOCK_RETRY_MS - (Date.now() - S.xianfu.blockedAt)) : 0,
          // One Vietnamese sentence for the pill furnace (red dot 78), including
          // the live building status, so "lò không luyện" always has a cause.
          diagnosis: xianfuFurnaceDiagnosis(),
          furnace: (__captureESMFunction((__esmLocal498 = (() => { const m = xianfuModel(); return { energy: Number(m?.typeInfos?.(0)), max: Number(m?.getSmeltMaxNum?.()), buildings: [0, 1, 2].map(__captureESMFunction((__esmLocal499 = (id => { const b = xianfuBuild(id); return { id, level: Number(b?.[1]), status: Number(b?.[3]) }; })), "")) }; })), ""))(),
          tasks: (__captureESMFunction((__esmLocal500 = (() => { const p = xianfuTaskSnapshot(); return { ready: p.ready, reason: p.reason, eligible: p.eligible, rows: p.rows, milestoneValue: p.milestoneValue, claimed: p.claimed }; })), ""))(),
          handbook: Object.fromEntries([85, 86, 87, 88].map(__captureESMFunction((__esmLocal501 = (id => [id, (__captureESMFunction((__esmLocal502 = (() => { const p = xianfuHandbookState(id); return { ready: p.ready, reason: p.reason, choices: p.choices?.slice(0, 12) }; })), ""))()])), "")))
        },
        weaponIllusion: {
          reason: S.weaponIllusion.reason, pending: S.weaponIllusion.pending ? { ...S.weaponIllusion.pending } : null, blocked: !!S.weaponIllusion.blocked,
          tiers: Object.fromEntries([...weaponIllusionTiers].map(__captureESMFunction((__esmLocal503 = (([id, tier]) => [id, (__captureESMFunction((__esmLocal504 = (() => { const p = weaponIllusionState(id); return { tier: weaponIllusionNames[tier], ready: p.ready, reason: p.reason, choices: p.choices?.slice(0, 8) }; })), ""))()])), "")))
        },
        appearanceIllusion: {
          reason: S.appearanceIllusion.reason, pending: S.appearanceIllusion.pending ? { ...S.appearanceIllusion.pending } : null, blocked: !!S.appearanceIllusion.blocked,
          tiers: Object.fromEntries(Object.entries(appearanceIllusionDefs).map(__captureESMFunction((__esmLocal505 = (([kind, d]) => [kind, Object.fromEntries(d.ids.map(__captureESMFunction((__esmLocal506 = (id => [id, (__captureESMFunction((__esmLocal507 = (() => { const p = appearanceIllusionState(kind, id); return { tier: weaponIllusionNames[p.tier] || '', ready: p.ready, reason: p.reason, choices: p.choices?.slice(0, 8) }; })), ""))()])), "")))])), "")))
        },
        thanhVanMeditation: {
          reason: S.thanhVanMeditation.reason, pending: S.thanhVanMeditation.pending ? { ...S.thanhVanMeditation.pending } : null, blocked: !!S.thanhVanMeditation.blocked, confirmed: S.thanhVanMeditation.confirmed,
          types: Object.fromEntries([1, 2, 3, 4].map(__captureESMFunction((__esmLocal508 = (type => [type, (__captureESMFunction((__esmLocal509 = (() => { const p = thanhVanMeditationState(202 + type); return { name: ['', 'Thiên', 'Địa', 'Huyền', 'Hoàng'][type], ready: p.ready, reason: p.reason, level: p.level, count: p.count, maxLevel: p.maxLevel, maxCount: p.maxCount, item: p.item, need: p.need, owned: p.owned, redActive: p.redActive }; })), ""))()])), "")))
        },
        xianfuAppearance: {
          reason: S.xianfuAppearance.reason, pending: S.xianfuAppearance.pending ? { ...S.xianfuAppearance.pending } : null, blocked: !!S.xianfuAppearance.blocked,
          actions: Object.fromEntries([635, 636, 637, 638, 817].map(__captureESMFunction((__esmLocal510 = (id => [id, (__captureESMFunction((__esmLocal511 = (() => { const p = xianfuAppearanceState(id); return { ready: p.ready, reason: p.reason, level: p.level, cost: p.cost, need: p.need, owned: p.owned, choices: p.choices?.slice(0, 8) }; })), ""))()])), "")))
        },
        frontline: { reason: S.frontline.reason, pending: S.frontline.pending ? { ...S.frontline.pending } : null, attempted: S.frontline.attempted, attempts: S.frontline.attempts, nextRetryInMs: Math.max(0, S.frontline.nextRetry - Date.now()), scene: frontlineScene(), window: frontlineClock().slot, targetLevel: 1300 },
        tombBoss: { reason: S.tombBoss.reason, pending: S.tombBoss.pending ? { bossId: S.tombBoss.pending.bossId, layer: S.tombBoss.pending.layer } : null, blocking: S.tombBoss.blocking, attempts: S.tombBoss.attempts, dayKey: S.tombBoss.dayKey, activeBoss: S.tombBoss.activeBoss, red825: api.isActive(825), leftnum: Number(W._Ba?._vf?._lf?.instance?.leftnum ?? 0) },
        redDots: redDots(),
        unknownRedDots: unknownRedSnapshot(),
        learner: learnerSnapshot(),
        missingHandlers: [...redCatalog].filter(__captureESMFunction((__esmLocal512 = (([, meta]) => meta.automatic !== true && /thiếu handler/.test(meta.route))), "")).map(__captureESMFunction((__esmLocal513 = (([id, meta]) => ({ id, name: meta.name, route: meta.route }))), ""))
      }))), "status")
    });
  })), ""))();

}
export { getKVPV_ADVENTURE } from '../api.mjs';
export { getKVPV_RED_DOT } from '../api.mjs';
export { getKVPV_RED_DOT_MODULE } from '../api.mjs';
export const api = Object.freeze({
  get KVPV_ADVENTURE() { return globalThis.KVPV_ADVENTURE; },
  get KVPV_RED_DOT() { return globalThis.KVPV_RED_DOT; },
  get KVPV_RED_DOT_MODULE() { return globalThis.KVPV_RED_DOT_MODULE; },
});