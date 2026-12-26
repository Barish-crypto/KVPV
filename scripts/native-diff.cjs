#!/usr/bin/env node
/* Làn 16 KVPV — diff bundle client game với hook native của bot.
 *
 * Mục đích: khi game update (đổi tên biến obfuscate / cấu trúc namespace),
 * biết ngay đường native nào của bot gãy, gãy bao nhiêu lượt gọi, và anchor
 * đọc được nào còn sống để adapter bám vào — thay vì chờ bot chết live.
 *
 * Dùng:
 *   node scripts/native-diff.cjs <bundleMoi> [bundleCu] [--json] [--fail-on-missing]
 *
 * - Quét esm/modules/*.mjs lấy mọi đường native (_Ba|_C|_ft|_v|_j).*
 *   (cùng regex với pin test native-hooks-manifest).
 * - Đường "gãy" = có segment không còn xuất hiện trong bundle mới dưới dạng
 *   property (.seg), chuỗi ("seg") hay định danh. Segment còn xuất hiện ở
 *   chỗ khác không chứng minh đường còn đúng — chỉ là sàng lọc lớp đầu;
 *   lớp hai là shape-check runtime trong 00-native-adapter.
 * - Có bundle cũ: báo segment bot dùng bị mất / segment obfuscate mới xuất
 *   hiện (ứng viên đổi tên, CHƯA chứng minh — phải đối chiếu anchor/prototype).
 * - Anchor: tên đọc được (actorId, curSceneId, openByActionId...) sống qua
 *   các vòng obfuscate; mất anchor = đổi cấu trúc thật, không chỉ đổi tên.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ANCHORS = ['actorId', 'isDead', 'selectTar', 'curSceneId', 'intoSce',
  'isInMission', 'openByActionId', 'isOpened', 'selectSkill', 'skills',
  'cooldowns', 'rqEtScene', 'swpCpy', 'window_WinMgr', 'Laya',
  // Anchor của các đường nóng kế tiếp (đo bundle client 2026-12-20):
  // _C._Mn._Cn.currentID, _Ba._Co._Mo.ins.curLv/curWare,
  // _Ba._Ic._aQ.ins.getItemCountById, _C._Ba.instance.getRole/getRoles.
  'currentID', 'curLv', 'curWare', 'getItemCountById', 'getItemsByBagType',
  'getRole', 'getRoles', 'getConfigVersion',
  // Vòng 71: tên nóng bot gọi trực tiếp (15/7/6 lượt), bundle thật còn.
  'getCfgById', 'openPanelByPanelId', 'getStageById'];
// Contract segment trần: không có root namespace nên quét đường không thấy,
// nhưng bot chạm trực tiếp (selector _rtt/_wet, selector nội bộ _f7t).
const BARE_CONTRACTS = ['_rtt', '_wet', '_f7t',
  // Vòng 69: prop sau .ins/.inst bot chạm trực tiếp, quét đường không thấy.
  '_huanhuaActId', '_mgcSelId', '_curLv', '_curExp',
  // Vòng 96: prop game bot đọc trực tiếp trên model/row.
  '_mtItemID', '_curtimes', '_bollZD', '_curprogress'];
const OBFUSCATED = /^_[A-Za-z0-9$]{1,5}$/;

function scanBotPaths(modulesDir) {
  const counts = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\b(_Ba|_C|_ft|_v|_j)((?:\??\._[A-Za-z0-9_$]+)+)/g)) {
      const p = m[1] + m[2].replaceAll('?.', '.');
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
  }
  return counts;
}

// Contract opcode/event-id: bot gửi trực tiếp 7 opcode literal và nghe
// 16 event id số (đo 2026-12-20); phần còn lại đi qua method native.
// Opcode mất khỏi bundle = đường gửi gãy thật; event id mất = listener
// không bao giờ nổ. Cả hai ổn định hơn tên obfuscate nhưng vẫn phải diff.
function scanBotContracts(modulesDir) {
  const opcodes = new Map(), eventIds = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\.send\(\s*["'`]([A-Za-z0-9]{4})["'`]/g))
      opcodes.set(m[1], (opcodes.get(m[1]) ?? 0) + 1);
    for (const m of src.matchAll(/\.(?:on|off|event)\(\s*([0-9]{4})\b/g))
      eventIds.set(m[1], (eventIds.get(m[1]) ?? 0) + 1);
    // Vòng 67: event id viết hex (0x413) quy về thập phân.
    for (const m of src.matchAll(/\.(?:on|off|event)\(\s*0x([0-9a-fA-F]+)\b/g)) {
      const id = String(parseInt(m[1], 16));
      eventIds.set(id, (eventIds.get(id) ?? 0) + 1);
    }
  }
  const panelIds = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\.(?:open|openByActionId|isOpened|close|getPanelById)\(\s*([0-9]{2,4})\b/g))
      panelIds.set(m[1], (panelIds.get(m[1]) ?? 0) + 1);
    for (const m of src.matchAll(/\.(?:open|openByActionId|isOpened|close|getPanelById)\(\s*0x([0-9a-fA-F]+)\b/g)) {
      const id = String(parseInt(m[1], 16));
      panelIds.set(id, (panelIds.get(id) ?? 0) + 1);
    }
  }
  return { opcodes, eventIds, panelIds };
}

function contractPresence(text, contracts) {
  // Vòng 49: opcode phải xuất hiện dạng literal có ngoặc ("TocT") —
  // substring trần cho dương tính giả khi opcode nằm trong token dài
  // hơn (vd XTocTY), verdict sẽ báo OK trong khi đường gửi đã gãy.
  const missingOpcodes = [...contracts.opcodes.keys()]
    .filter(o => !text.includes(`"${o}"`) && !text.includes(`'${o}'`) && !text.includes('`'+o+'`'));
  const presentEvents = new Set();
  if (contracts.eventIds.size) {
    const re = new RegExp(`\\b(${[...contracts.eventIds.keys()].join('|')})\\b`, 'g');
    for (const m of text.matchAll(re)) presentEvents.add(m[1]);
  }
  for (const m of text.matchAll(/\b0x([0-9a-fA-F]+)\b/g)) presentEvents.add(String(parseInt(m[1], 16)));
  const missingEventIds = [...contracts.eventIds.keys()].filter(e => !presentEvents.has(e));
  const presentPanels = new Set();
  if (contracts.panelIds?.size) {
    const re = new RegExp(`\\b(${[...contracts.panelIds.keys()].join('|')})\\b`, 'g');
    for (const m of text.matchAll(re)) presentPanels.add(m[1]);
  }
  for (const m of text.matchAll(/\b0x([0-9a-fA-F]+)\b/g)) presentPanels.add(String(parseInt(m[1], 16)));
  const missingPanelIds = [...(contracts.panelIds?.keys() ?? [])].filter(e => !presentPanels.has(e));
  return { missingOpcodes, missingEventIds, missingPanelIds };
}

function indexBundle(text) {
  // Một lượt quét duy nhất cho props/freq/root (vòng 12: trước đây 4 lượt
  // regex riêng trên 17,6MB + 3 lượt bare + 1 lượt anchor).
  const props = new Set();
  const freq = new Map();
  for (const m of text.matchAll(/\.([A-Za-z_$][\w$]*)|"([A-Za-z_$][\w$]*)"|'([A-Za-z_$][\w$]*)'|`([A-Za-z_$][\w$]*)`|\b(_Ba|_C|_ft|_v|_j)\b/g)) {
    const name = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5];
    props.add(name);
    freq.set(name, (freq.get(name) ?? 0) + 1); // vòng 78: quoted cũng tính tần
  }
  const anchors = Object.fromEntries(ANCHORS.map(a => [a, 0]));
  for (const m of text.matchAll(new RegExp(`(?<![\\w$])(${ANCHORS.join('|')})(?![\\w$])`, 'g')))
    anchors[m[1]]++;
  const bare = {};
  for (const b of BARE_CONTRACTS) {
    // Vòng 76: substring trần đếm cả _rttX/X_rtt; chỉ đếm khi
    // hai phía không phải ký tự định danh.
    let n = 0, i = -1;
    while ((i = text.indexOf(b, i + 1)) >= 0) {
      const before = text[i - 1] ?? '', after = text[i + b.length] ?? '';
      if (!/[\w$]/.test(before) && !/[\w$]/.test(after)) n++;
    }
    bare[b] = n;
  }
  return { props, freq, anchors, bare, bytes: Buffer.byteLength(text) };
}

// Đường đã có resolver tự thích nghi trong 00-native-adapter che: gãy
// segment ở các đường này thì adapter tự giải tên mới bằng anchor, nên
// verdict hạ xuống warn thay vì broken. Pin test đối chiếu map này với
// source adapter + scan bot để không lệch âm thầm.
const COVERED = {
  '_Ba._rJ._O$': 'user', '_Ba._$a._yo': 'scene', '_Ba._$a': 'sceneUtil',
  '_ft._Y4n': 'panelManager', '_C._Mn._Cn': 'sceneClass',
  '_Ba._Co._Mo': 'stageModel', '_Ba._Ic._aQ': 'bag', '_C._Ba': 'roleManager',
  '_ft._po': 'config', '_Ba._sst._Cht': 'sceneEntry', '_ft._h$': 'configLv',
  '_Ba._cm._q3t': 'teamModel', '_Ba._zIt._FIt': 'taskModel',
  '_ft.__Z': 'taskConfig', '_Ba._Yo': 'marryNamespace',
  '_ft._gY': 'thresholdConfig', '_Ba._cm._vJ': 'matchModel',
  '_Ba._MT': 'immortalNamespace', '_Ba._Xo._Ko': 'rpKey',
  '_Ba._s3._ZJ': 'transformModel', '_ft._tY': 'bossConfig',
  '_Ba._YJ._WJ': 'rideModel', '_Ba._ZE._Jgt': 'oneKeyModel',
  '_Ba._K_t._Z7t': 'gatherModel', '_Ba._eW._dEt': 'zhModel',
  '_Ba._tjt._vjt': 'arenaModel', '_Ba._ZE._Qgt': 'valueModel',
  '_Ba._sst._ist': 'cpScene', '_ft._nY': 'skillConfig',
  '_Ba.__1': 'actNamespace', '_Ba._Ic._oJ': 'bagUse',
  '_Ba._ke._Le': 'svipModel', '_Ba._Do._Ho': 'fcModel',
  '_Ba._Jtt._ant': 'specialSkill', '_Ba._$a._Gr': 'exitDungeonModel',
  '_Ba._Jtt._unt': 'skillLevel', '_Ba._YJ._bgt': 'rideRank',
  '_ft._u$': 'lvConfig2', '_Ba._M4._j6t': 'shbingModel',
  '_Ba._zLt._VLt': 'bsListModel', '_Ba._RJ._R6t': 'refineModel',
  '_Ba._a1._h1': 'fightTeam', '_Ba._tQ._$Y': 'copyModel',
  '_Ba._Q9._ttt': 'beautyModel', '_Ba._UJ._XJ': 'handModel',
  '_Ba._UJ._Ujt': 'handFeed', '_Ba._Je._Qe': 'jiuXiao',
  '_Ba._Agt._qgt': 'oneKeyUpModel', '_Ba._u3._ern': 'spiritEquip',
  '_Ba._eW._pEt': 'zhListModel', '_Ba._OJ._VBn': 'petModel',
  '_Ba.__W._$J': 'prigeModel', '_Ba._Zpt._Jpt': 'enterTimeModel',
  '_ft._mY': 'itemConfig', '_Ba._Q9._$dt': 'riseBeauty',
  '_ft._r$': 'huanhuaConfig', '_Ba._KJ._qJ': 'fashModel',
  '_Ba._Yo._tdt': 'marryRelation', '_Ba._s3._Kyt': 'transformingModel',
  '_Ba._Xit._nst': 'ttiModel', '_ft._PZ': 'huanhuaConfig2',
  '_Ba._Dvt._Hvt': 'phyStren', '_Ba._Agt._Rgt': 'partLevModel',
  '_Ba._Ol._C0n': 'anmlModel', '_Ba._JJ._QJ': 'skillLstModel',
  '_ft._iZ': 'initPrt', '_Ba._Zpt._nZt': 'searchObj',
  '_Ba._tjt._ljt': 'arenaTimes', '_Ba._htt._stt': 'warModel',
  '_Ba._OBt._WBt': 'xlModel', '_ft._Jdt': 'cfgByIdLv',
  '_ft._o$': 'fuhunConfig', '_Ba._QV._Wri': 'runeModel',
  '_ft._q6i': 'occConfig', '_ft._Cji': 'resolveConfig',
  '_Ba._CP._n2t': 'scenePromote', '_ft._Pht': 'pTbConfig',
  '_Ba._IH._ZY': 'currLvModel', '_Ba._IY._WRt': 'festivalLogin',
  '_Ba._IY._BY': 'actOpen', '_Ba._wAt._XEn': 'rfSoulModel',
  '_Ba._q7._QQ': 'levStateModel', '_Ba._q7._zen': 'suitUp',
  '_Ba._Zgt._n6t': 'composeReply', '_Ba._K_t._q_t': 'gatherInterrupt',
  '_ft._mei': 'xianweiConfig', '_Ba._m8._bmi': 'escortFairy',
  '_Ba._htt._z0n': 'dragonBoat', '_Ba._MJ._xJ': 'weekCard',
  '_Ba._dCi._wCi': 'awardModel', '_Ba._itt._ntt': 'xjNumModel',
  '_Ba._ogt._Cqt': 'riseMgc', '_Ba._Ab._mat': 'evtLstModel',
  '_Ba._cm._u3t': 'teamHelp', '_Ba._XLt._YLt': 'bsSvr',
  '_Ba._Co._Dit': 'tianguan', '_Ba._OJ._GJ': 'petShow',
  '_Ba._u3._YQ': 'equipIcon', '_Ba._M4._HJ': 'hhuaModel',
  '_Ba._JJ._Oun': 'cloakModel', '_Ba._xf._Kf': 'gradientModel',
  '_Ba._qo._Ro': 'rpModel', '_Ba._G_n._U_n': 'xianweiTask',
  '_Ba._RJ._DJ': 'huanhuaModel', '_ft._NZ': 'gemConfig',
  '_Ba._n4t._t4t': 'towerModel', '_Ba._Fvt._Evt': 'evtModel',
  '_Ba._n1._Pln._Hln': 'weekActive', '_Ba._KJ._Ejt': 'fashModel2',
  '_Ba._kAt._LAt': 'shQiFragment', '_Ba._kAt._IMi': 'shenQiModel',
  '_ft._Qyn': 'stoneConfig', '_Ba._dP._P5t': 'autoFightModel',
  '_Ba._ze._Ve': 'quickUse', '_Ba._Je._bJ': 'nineCommand', '_ft._WNn': 'showIdConfig', '_Ba._QV._Bri': 'godPageModel', '_Ba._n4t._oun': 'trigramCopy', '_Ba._tQ._vJt': 'sweepModel', '_Ba.__W._Kon': 'zodiacModel', '_Ba._G_n.__Yn': 'xianweiInfo', '_Ba._n1._Pln._Fln': 'expeditionModel', '_Ba._a5n._zva': 'lvAwardModel', '_Ba._s6t._f6t': 'onlineReward', '_Ba._rnt._vnt': 'amuletModel', '_ft._wHt': 'happyConfig', '_Ba._hE._olt': 'targetPosModel', '_Ba._Ab._VIt': 'adventureModel', '_Ba._d_t._p_t': 'gatherCountModel', '_ft._ubt': 'needNumConfig','_Ba._dCi._kCi': 'funStateModel','_Ba._wAt._bAt': 'trCheckModel','_ft._xUt': 'bossFloorConfig','_ft._s$': 'fashionPkgConfig','_ft._gci': 'maBossConfig','_ft._$st': 'bossMapConfig','_ft._XZ': 'festivalSkillConfig','_Ba._m8._gmi': 'fairyEscort','_Ba._a1._qvn': 'ftBossModel','_Ba._B_._I_t': 'gatherWaveModel','_Ba._$d._X_t': 'worldOverlord','_Ba._$d._oet': 'overlordState','_ft._oZ': 'exchangeConfig','_Ba._vlt._hcn': 'quizAnswerModel','_Ba._EEt._OEt': 'dbaoModel','_Ba._Lk._yQ': 'partStrongModel','_Ba._$qt._tKt': 'taskElementModel', '_ft.__qt': 'petFeedConfig','_ft._ryh': 'lvConfig3','_ft._Eqt': 'pingZhiConfig','_ft._VKt': 'attrIndicesConfig','_Ba._MJ._O0n': 'weekCardInfo','_Ba._s6t._e6t': 'onlineRewardDic','_Ba._cm._u3n': 'memberSkillModel','_Ba._sj._cFt': 'seveDayModel','_Ba._Be._Pe': 'weekInfoModel','_Ba._dJ._pJ': 'monCardModel','_Ba._g5n._qAh': 'scrollRewardModel','_Ba._aFt._uFt': 'funNodesModel','_Ba._sBt._uBt': 'taskListModel','_Ba.__Ft._pFt': 'weekPayModel','_Ba._eri._Mri': 'killGradeModel','_Ba._eri._Sri': 'xiangyaoModel','_Ba._oBt._mBt': 'payRewardModel','_Ba._iRt._aRt': 'dcTaskModel','_Ba._iRt._uRt': 'kuanghaiModel','_Ba._dYt._rpn': 'emlDataModel','_Ba._n1._k7._eet': 'miningInfoModel','_Ba._Be._Sln': 'weekActive2', '_Ba._oBt._kBt': 'payBroadcastModel','_Ba._dYt._pYt': 'emailModel','_ft._CY': 'unlockConfig','_ft._Tyt': 'huanhuaSkillConfig','_ft._lDt': 'crossPvpConfig','_ft._vqt': 'petAbConfig','_Ba._vf._lf': 'hurtListModel','_Ba._of._x_t': 'pioneerModel','_ft._gZ': 'sceneTypeConfig','_Ba._hE._D1n': 'shuraArenaModel','_Ba._d_t._aIt': 'swimmingModel','_ft._TZ': 'gradeConfig','_ft._xat': 'layerBossConfig','_ft._pat': 'dropConfig','_ft._nqt': 'crossPvpBuffConfig','_ft._UZ': 'activateConfig', '_Ba._gg._Z5t': 'holdPosModel','_Ba._gg._Rhn': 'crossPvpCamp','_ft._BKt': 'handFeedConfig','_ft._NY': 'unlockConfig2','_ft._Ftt': 'fairyGoodsConfig','_Ba._k6._rRt': 'makeCheckModel','_Ba._a1._Rvn': 'teamBossMvp','_ft._uph': 'layerAwdConfig','_Ba._Xit._hst': 'peakMatchModel','_ft._Esi': 'trigramConfig','_Ba._j6.__vt': 'autoBuildModel','_ft._Yrs': 'rankTableConfig','_Ba._aJ._hJ': 'quickUseItemModel','_ft._Bwt': 'vipLimitConfig','_Ba._Lk._Qan': 'quickUseEquipModel','_ft._MWi': 'infoByTypeConfig', '_Ba._iB._C$': 'prvChatModel','_Ba._ze._pmt': 'tarPointModel','_ft._wZ': 'awardLvConfig','_Ba._ke._bYt': 'svipAwardModel','_ft._mNt': 'minesRwdConfig','_ft._yvi': 'skillLvConfig','_ft._hSn': 'towerDefenseConfig','_Ba._BI._ugt': 'signModel','_Ba._Yo.__Gt': 'marriageSeeking','_ft._Qqs': 'resonateConfig','_ft._NWi': 'specialSkillConfig','_ft._MOi': 'goodsSkillConfig','_Ba._cm._Y2n': 'videoRewardModel','_Ba._sj._vFt': 'seveDayAward','_ft._cki': 'dcTaskConfig','_ft._$Ah': 'popedTypesConfig', '_ft._i$': 'vitalConfig','_Ba._dJ._N6t': 'bsRkRecordModel','_Ba._g5n.__5n': 'passLevelGift','_ft._QUh': 'bigFlagConfig','_Ba._aFt._rFt': 'fsRankDaily','_Ba._sBt._rBt': 'investAwardModel','_ft.__ci': 'campScoreConfig','_Ba._zY._jY': 'buyStateModel','_ft._VY': 'rechargeTypeConfig','_Ba._x5n._LEh': 'killCountModel','_ft._kEh': 'bossIdsConfig','_ft._OOi': 'skillInfoConfig','_ft._DZ': 'typeLvConfig','_ft._obt': 'idsByTypeConfig', '_ft._CEh': 'areaTableConfig','_ft._lGh': 'stageConfig','_Ba._FBt._EBt': 'dicntGiftModel','_Ba._Nf._Cf': 'vipCfgModel','_ft._uXs': 'cellRankConfig','_Ba._LI._E6a': 'lotteryModel','_ft._JUh': 'recallConfig','_ft._ori': 'bsEraConfig','_ft._fZ': 'sIdConfig','_ft._Hqt': 'fuhunLvConfig','_ft._YZ': 'expenseConfig','_ft._t$': 'equipIdsConfig','_ft._yoh': 'arenaLayerConfig','_ft._Dli': 'refineAttrConfig', '_ft._YUh': 'maxLevelConfig','_ft._MEh': 'bossCfgConfig2','_ft._IKt': 'fuhunSkillConfig','_Ba._Ol._M0n': 'smeltInfoModel','_ft._CZ': 'awakeConfig','_ft._nXn': 'xTipsConfig','_ft._sSn': 'mainIdsConfig','_ft._JW': 'scienceConfig','_ft._qZ': 'bigTypeConfig','_Ba._af._qwt': 'rechargeRpModel','_Ba._zIt._tLh': 'mergeTimeModel','_ft._kZ': 'nextLvConfig','_ft._EZ': 'partLevelConfig','_ft._mci': 'npcRankConfig', '_Ba._n1._k7._hln': 'expeditionMines','_Ba._ZEt._hFt': 'loginAwardModel','_Ba._af._hf': 'rechargeRewardModel','_Ba._Dvt._Hon': 'autoStrengthModel','_Ba._t8._Scn': 'eightCopyModel','_Ba._T3._E2n': 'strongestTeamModel','_Ba._B_t._KLt': 'oneKeyCheckModel','_Ba._dP._l0n': 'mythicalAnimalModel','_Ba._F_t._E_t': 'extraAwardModel','_Ba._Ic._Xo._Ko': 'rpKeyStateModel','_Ba._tYt._aYt': 'skillHandbookModel','_Ba._Iwt._Dwt': 'storeDataModel','_Ba._Iwt._rLt': 'auctionShopModel','_ft._KXh': 'arenaCfgConfig', '_Ba._ZEt._$Et': 'nodeInfoModel','_ft._JEt': 'cfgBytypeConfig','_ft._Q8t': 'baseAttrConfig','_Ba._t8._w_t': 'firstBossModel','_Ba._T3._G_t': 'bossCfgPosModel','_ft._Cdh': 'mcRewardConfig','_ft._Iqt': 'skillPureConfig','_ft._pLi': 'fuhunTypeConfig','_Ba._tYt._hYt': 'initiativeRedModel','_Ba._We._eJ': 'objListModel','_Ba._vlt._llt': 'followStageModel','_ft._vZ': 'csmRewardConfig','_Ba._EEt._GEt': 'payRewardRunModel','_Ba._Dd._C3n': 'fightFourModel', '_Ba._T_t._k_t': 'keepOutModel','_Ba._T_t._O3n': 'pvnChallengeModel','_ft._UAh': 'ruleAwardConfig','_ft._Gdt': 'buildPetConfig','_Ba._Dd._Kpt': 'npcTargetPosModel','_Ba._ogt._egt': 'tianguanMgcModel','_Ba._a2t._P3n': 'nameModel','_ft._AY': 'unlockConfig3','_ft._CBn': 'skillPureConfig2', '_Ba._cm': 'cmNamespace','_Ba._Ic': 'icNamespace', '_Ba._xf': 'xfNamespace','_Ba._iB': 'ibNamespace','_Ba._Q9': 'q9Namespace','_Ba._zw': 'zwNamespace','_Ba._W8t': 'w8tNamespace', '_Ba._s6t._XWn': 'panelListClass','_Ba._d6t._MBn': 'panelItemsClass','_Ba._k6._Rji': 'showUiClass',
  // Vòng 86: namespace cha được resolver con quét qua mid.
  '_Ba._$qt': 'taskElementModel', '_Ba._T3': 'strongestTeamModel',
  '_Ba._sst': 'sceneEntry', '_Ba._n1._sst._Cht': 'sceneEntry',
  '_Ba._sst._Rqn': 'sceneEntry',
  // Vòng 88: lá cùng mid với resolver anh em (quét namespace mid).
  '_Ba._tQ._kRn': 'sweepModel', '_Ba._j6._yeh': 'autoBuildModel',
  '_Ba._rnt._GDn': 'amuletModel', '_Ba._ze._rui': 'quickUse',
  '_Ba._B_t._P_t': 'oneKeyCheckModel', '_Ba._F_t._eUs': 'extraAwardModel',
  '_Ba._We._p9i': 'objListModel', '_Ba._eW._NTi': 'zhModel',
};

// Verdict một dòng cho làn chính: ok = tích hợp được; warn = có contract/
// anchor mất nhưng đường chính còn; broken = đường native gãy.
function verdict(report) {
  const reasons = [];
  const coveredBroken = (report.broken ?? []).filter(b => COVERED[b.path]);
  const uncoveredBroken = (report.broken ?? []).filter(b => !COVERED[b.path]);
  report.coveredBroken = coveredBroken.map(b => ({ path: b.path, refs: b.refs, resolver: COVERED[b.path] }));
  report.uncoveredBrokenPaths = uncoveredBroken.length;
  report.uncoveredBrokenRefs = uncoveredBroken.reduce((a, b) => a + b.refs, 0);
  if (uncoveredBroken.length) {
    reasons.push(`${uncoveredBroken.length} đường gãy không resolver/${report.uncoveredBrokenRefs} lượt`);
    // Ứng viên đổi tên hạng nhất cho từng segment mất của đường không
    // resolver: làn chính sửa ngay từ dòng verdict, không đọc cả báo cáo.
    const lostSegs = [...new Set(uncoveredBroken.flatMap(b => b.missing))];
    for (const seg of lostSegs.slice(0, 5)) {
      const cand = (report.renameCandidates ?? []).find(r => r.lost === seg)?.candidates?.[0];
      if (cand) reasons.push(`${seg}→${cand.segment}? (ngữ cảnh ${cand.context})`);
    }
  }
  if (coveredBroken.length)
    reasons.push(`${coveredBroken.length} đường gãy có resolver che/${coveredBroken.reduce((a,b)=>a+b.refs,0)} lượt (${[...new Set(coveredBroken.map(b => COVERED[b.path]))].join(',')})`);
  const c = report.contracts;
  if (c?.missingOpcodes.length) reasons.push(`mất opcode ${c.missingOpcodes.join(',')}`);
  if (c?.missingEventIds.length) reasons.push(`mất event ${c.missingEventIds.join(',')}`);
  if (c?.missingPanelIds.length) reasons.push(`mất panel ${c.missingPanelIds.join(',')}`);
  const deadAnchors = ANCHORS.filter(a => report.anchorsNew[a] === 0);
  if (deadAnchors.length) reasons.push(`mất anchor ${deadAnchors.join(',')}`);
  if (report.lostBare?.length) reasons.push(`mất bare ${report.lostBare.join(',')}`);
  // Vòng 54: anchor từng sống ở bundle cũ mà mất ở bundle mới =
  // đổi cấu trúc thật, resolver bám anchor đó sẽ mù — broken, không
  // chỉ warn như anchor vốn đã vắng từ đầu.
  const level = uncoveredBroken.length > 0 || c?.missingOpcodes.length
    || report.lostAnchors?.length || report.lostBare?.length
    // Vòng 56: mất >=3 event/panel từng sống = đổi hệ contract,
    // không còn là lẻ tẻ warn.
    || (c?.lostEventIds?.length ?? 0) >= 3
    || (c?.lostPanelIds?.length ?? 0) >= 3
    ? 'broken' : reasons.length ? 'warn' : 'ok';
  return { level, reasons: [...new Set(reasons)] }; // vòng 64: khử trùng lặp
}

function analyze(newText, oldText, botPaths, contracts) {
  const nw = indexBundle(newText);
  const broken = [];
  let totalRefs = 0;
  for (const [p, refs] of botPaths) {
    totalRefs += refs;
    const missing = p.split('.').filter(s => !nw.props.has(s));
    if (missing.length) broken.push({ path: p, refs, missing });
  }
  broken.sort((a, b) => b.refs - a.refs);
  const top = [...botPaths].sort((a, b) => b[1] - a[1]).slice(0, 40)
    .map(([p, refs]) => ({ path: p, refs, literalInNew: newText.includes(p), covered: !!COVERED[p] }));
  const report = {
    botPaths: botPaths.size,
    botRefs: totalRefs,
    newBytes: nw.bytes,
    brokenPaths: broken.length,
    brokenRefs: broken.reduce((a, b) => a + b.refs, 0),
    broken,
    anchorsNew: nw.anchors,
    bareNew: nw.bare,
    topHooks: top,
  };
  if (contracts) {
    const now = contractPresence(newText, contracts);
    report.contracts = {
      opcodes: contracts.opcodes.size, eventIds: contracts.eventIds.size,
      panelIds: contracts.panelIds?.size ?? 0,
      missingOpcodes: now.missingOpcodes, missingEventIds: now.missingEventIds,
      missingPanelIds: now.missingPanelIds,
    };
    if (oldText != null) {
      const before = contractPresence(oldText, contracts);
      report.contracts.lostOpcodes = now.missingOpcodes.filter(o => !before.missingOpcodes.includes(o));
      report.contracts.lostEventIds = now.missingEventIds.filter(e => !before.missingEventIds.includes(e));
      report.contracts.lostPanelIds = now.missingPanelIds.filter(e => !before.missingPanelIds.includes(e));
    }
  }
  if (oldText != null) {
    const old = indexBundle(oldText);
    const segRefs = new Map();
    for (const [p, refs] of botPaths)
      for (const s of p.split('.')) segRefs.set(s, (segRefs.get(s) ?? 0) + refs);
    report.oldBytes = old.bytes;
    report.lostBotSegments = [...segRefs]
      .filter(([s]) => old.props.has(s) && !nw.props.has(s))
      .map(([segment, refs]) => ({ segment, refs }))
      .sort((a, b) => b.refs - a.refs);
    const gainedAll = [...nw.props]
      .filter(s => !old.props.has(s) && OBFUSCATED.test(s))
      .map(s => ({ segment: s, freq: nw.freq.get(s) ?? 0 }))
      .sort((a, b) => b.freq - a.freq);
    report.gainedObfuscated = gainedAll.slice(0, 30);
    report.anchorsOld = old.anchors;
    report.lostAnchors = ANCHORS.filter(a => old.anchors[a] > 0 && nw.anchors[a] === 0);
    report.bareOld = old.bare;
    report.lostBare = BARE_CONTRACTS.filter(b => old.bare[b] > 0 && nw.bare[b] === 0);
    // Chứng minh ứng viên đổi tên bằng ngữ cảnh cấu trúc + anchor:
    // segment mới thật sự thay segment cũ sẽ đứng cùng vị trí trong đường
    // (segment trước/sau như cũ, vd _rJ._Qq9.ins thay _rJ._O$.ins) và
    // cạnh anchor đọc được mà segment cũ từng đứng cạnh trong bundle cũ.
    // Decoy tần suất cao ở chỗ khác thua cả hai tiêu chí.
    if (report.lostBotSegments.length && report.gainedObfuscated.length) {
      const esc = t => t.replace(/[$]/g, '\\$');
      const count = (text, re) => (text.match(re) || []).length;
      // Đếm literal bằng indexOf (nhanh hơn regex toàn bundle) và điểm
      // successor bị chặn trần: fuzz vòng 18 đổi tên 20 segment cùng lúc
      // cho thấy `.cand.ins` của class tần suất cao nuốt điểm ngữ cảnh,
      // ứng viên đúng chỉ còn top1 5/20. Segment trước (pred) mới là
      // dấu vân tay vị trí, successor chỉ là điểm phụ có trần.
      const countLit = (text, needle) => {
        // Vòng 81: .pred._Qq9X không tính là .pred._Qq9.
        let n = 0, i = -1;
        while ((i = text.indexOf(needle, i + 1)) >= 0) {
          if (!/[\w$]/.test(text[i + needle.length] ?? '')) n++;
        }
        return n;
      };
      const pool = gainedAll.slice(0, 300);
      const succScore = new Map(pool.map(g => [g.segment,
        Math.min(50, countLit(newText, `.${g.segment}.ins`)
          + countLit(newText, `.${g.segment}.inst`)
          + countLit(newText, `.${g.segment}.instance`))]));
      const anchorWindows = (text, anchors) => {
        const windows = [];
        for (const a of anchors) {
          let i = -1, n = 0;
          while ((i = text.indexOf(a, i + 1)) >= 0 && n < 100) {
            // Vòng 82: anchor dính định danh (xactorId) không mở cửa sổ.
            if (/[\w$]/.test(text[i - 1] ?? '') || /[\w$]/.test(text[i + a.length] ?? '')) continue;
            windows.push(text.slice(Math.max(0, i - 160), i + 160));
            n++;
          }
        }
        return windows.join('\n');
      };
      report.renameCandidates = report.lostBotSegments.map(l => {
        // Anchor từng đứng cạnh segment cũ trong bundle cũ.
        const oldHay = anchorWindows(oldText, [l.segment]);
        const affinity = ANCHORS.filter(a => new RegExp(`(?<![\\w$])${a}(?![\\w$])`).test(oldHay));
        const newHay = anchorWindows(newText, affinity.length ? affinity : ANCHORS);
        // Segment trước/sau segment cũ trong đường bot + bundle cũ.
        const preds = new Set(), succs = new Set(['ins', 'inst', 'instance']);
        for (const [path] of botPaths) {
          const parts = path.split('.'), at = parts.indexOf(l.segment);
          // Root generic (_Ba/_ft/_C) đứng trước mọi class nên không
          // phải dấu vân tay vị trí — tính vào chỉ thưởng decoy dày đặc.
          if (at > 0 && !['_Ba', '_ft', '_C'].includes(parts[at - 1]))
            preds.add(parts[at - 1]);
          if (at >= 0 && at < parts.length - 1) succs.add(parts[at + 1]);
        }
        const scored = pool.map(g => {
          let predHits = 0;
          for (const pre of preds)
            predHits += countLit(newText, `.${pre}.${g.segment}`);
          let succHits = 0;
          for (const suc of succs) {
            if (suc === 'ins' || suc === 'inst' || suc === 'instance') continue;
            succHits += countLit(newText, `.${g.segment}.${suc}`);
          }
          // Vòng 19: successor generic (ins/inst) không còn cộng vào
          // context — mọi class tần suất cao đều chạm trần 50 nên chỉ
          // tạo nhiễu khi pred=0; cooccur anchor quyết định các ca đó,
          // succScore chỉ phá hoà cuối.
          const context = 10 * predHits + Math.min(50, succHits);
          // Vòng 29: tần suất ứng viên trong bundle mới gần tần suất
          // segment cũ trong bundle cũ là dấu vân tay phụ khi context
          // hoà 0 (pred cũng bị đổi tên / pred generic _ft): fuzz đổi
          // tên _yo/_po/_Y4n cho thấy cooccur một mình không tách được.
          const oldFreq = old.freq.get(l.segment) ?? 0;
          const freqClose = oldFreq && g.freq
            ? -Math.abs(Math.log(g.freq / oldFreq)) : -99;
          return {
            segment: g.segment, freq: g.freq, context, freqClose,
            cooccur: count(newHay, new RegExp(`(?<![\\w$])${esc(g.segment)}(?![\\w$])`, 'g')),
            succ: succScore.get(g.segment) ?? 0,
          };
        });
        const ranked = scored.filter(g => g.context > 0 || g.cooccur > 0)
          .sort((x, y) => y.context - x.context
            || (x.context === 0 ? y.freqClose - x.freqClose : 0)
            || y.cooccur - x.cooccur || y.freqClose - x.freqClose
            || y.succ - x.succ || y.freq - x.freq)
          .slice(0, 5);
        // Vòng 40: fuzz độ phủ 97,8% lộ ca ứng viên đúng bị lọc sạch
        // (context=0, cooccur=0 — vd _HZ/_RZ/_GZ pingZhi, _Y4n) nên
        // verdict không gợi ý gì. Không ứng viên nào qua lọc thì xếp
        // theo độ gần tần suất, vẫn tốt hơn im lặng.
        const candidates = ranked.length ? ranked
          : scored.sort((x, y) => y.freqClose - x.freqClose).slice(0, 5);
        return { lost: l.segment, refs: l.refs, affinity, candidates };
      });
    }
  }
  report.verdict = verdict(report);
  // Vòng 84: điểm drift tổng hợp để so mức update giữa các bundle.
  report.driftScore = report.brokenRefs
    + 100 * (report.lostAnchors?.length ?? 0)
    + 100 * (report.lostBare?.length ?? 0)
    + 50 * (report.contracts?.missingOpcodes.length ?? 0)
    + 10 * ((report.contracts?.missingEventIds.length ?? 0)
      + (report.contracts?.missingPanelIds.length ?? 0));
  report.driftLevel = driftLevelOf(report.driftScore);
  return report;
}

// Kiểm tra chéo manifest docs/native-hooks.json với scan thật: lệch =
// ai đó sửa caller mà quên cập nhật manifest, verdict warn.
function manifestCheck(manifest, botPaths) {
  const totalRefs = [...botPaths.values()].reduce((a, b) => a + b, 0);
  const issues = [];
  if (manifest.distinctNativePaths !== botPaths.size)
    issues.push(`manifest ${manifest.distinctNativePaths} đường ≠ scan ${botPaths.size} (lệch ${Math.abs(manifest.distinctNativePaths-botPaths.size)})`);
  if (manifest.totalRefs !== totalRefs)
    issues.push(`manifest ${manifest.totalRefs} lượt ≠ scan ${totalRefs} (lệch ${Math.abs(manifest.totalRefs-totalRefs)})`);
  // Vòng 107: kiểm chéo từng topHook, không chỉ tổng.
  for (const h of manifest.topHooks ?? []) {
    const got = botPaths.get(h.path) ?? 0;
    if (got !== h.refs) issues.push(`manifest topHook ${h.path} ${h.refs} ≠ scan ${got}`);
  }
  return issues;
}

// Anchor bundle phụ (Laya/libs/SDK): bot chạm Laya.timer/stage/Point/
// Event trực tiếp — game đổi bản Laya mà mất các tên này thì bot gãy
// dù bundle chính nguyên vẹn. --aux <file> kiểm tra sự hiện diện.
const AUX_ANCHORS = ['Laya', 'timer', 'stage', 'Point', 'Event', 'CLICK'];
function auxCheck(text) {
  const missing = AUX_ANCHORS.filter(a => !text.includes(a));
  return { anchors: AUX_ANCHORS.length, missing };
}

function main(argv) {
  const auxFiles = [];
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--aux' && argv[i + 1]) auxFiles.push(argv[++i]);
    else rest.push(argv[i]);
  }
  const args = rest.filter(a => !a.startsWith('--'));
  const json = rest.includes('--json');
  const failOnMissing = rest.includes('--fail-on-missing');
  if (!args[0]) {
    console.error('Dùng: node scripts/native-diff.cjs <bundleMoi> [bundleCu] [--json] [--fail-on-missing]');
    return 2;
  }
  const modulesDir = path.join(__dirname, '..', 'esm', 'modules');
  const botPaths = scanBotPaths(modulesDir);
  const newText = fs.readFileSync(args[0], 'utf8');
  const oldText = args[1] ? fs.readFileSync(args[1], 'utf8') : null;
  const report = analyze(newText, oldText, botPaths, scanBotContracts(modulesDir));
  try {
    const manifest = JSON.parse(fs.readFileSync(
      path.join(__dirname, '..', 'docs', 'native-hooks.json'), 'utf8'));
    report.manifestIssues = manifestCheck(manifest, botPaths);
    if (report.manifestIssues.length) {
      report.verdict.reasons.push(...report.manifestIssues);
      if (report.verdict.level === 'ok') report.verdict.level = 'warn';
    }
  } catch { report.manifestIssues = ['không đọc được docs/native-hooks.json']; }
  if (auxFiles.length) {
    report.aux = auxFiles.map(f => ({ file: f, ...auxCheck(fs.readFileSync(f, 'utf8')) }));
    for (const a of report.aux) if (a.missing.length) {
      report.verdict.reasons.push(`bundle phụ ${a.file} mất anchor: ${a.missing.join(',')}`);
      // Vòng 62: mất >=3/6 anchor Laya = đổi bản engine, broken.
      if (a.missing.length >= 3) report.verdict.level = 'broken';
      else if (report.verdict.level === 'ok') report.verdict.level = 'warn';
    }
  }
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`VERDICT ${report.verdict.level.toUpperCase()}` +
      (report.verdict.reasons.length ? `: ${report.verdict.reasons.join('; ')}` : ' — tích hợp được'));
    console.log(`Bot: ${report.botPaths} đường native, ${report.botRefs} lượt gọi. Bundle mới ${report.newBytes} byte.`);
    console.log(`Gãy (segment biến mất): ${report.brokenPaths} đường / ${report.brokenRefs} lượt gọi. driftScore=${report.driftScore} (${report.driftLevel})`);
    for (const b of report.broken.slice(0, 30))
      console.log(`  ${b.refs}\t${b.path}\tmất: ${b.missing.join(',')}`);
    if (report.contracts)
      console.log(`Contract opcode/event: ${report.contracts.opcodes} opcode, ${report.contracts.eventIds} event id; ` +
        `mất opcode [${report.contracts.missingOpcodes.join(',')}] event [${report.contracts.missingEventIds.join(',')}] panel [${report.contracts.missingPanelIds.join(',')}]`);
    const deadAnchors = ANCHORS.filter(a => report.anchorsNew[a] === 0);
    console.log(`Anchor đọc được còn sống: ${ANCHORS.length - deadAnchors.length}/${ANCHORS.length}` +
      (deadAnchors.length ? ` — mất: ${deadAnchors.join(', ')}` : ''));
    if (report.lostBotSegments) {
      console.log(`Segment bot dùng bị mất so với bundle cũ: ${report.lostBotSegments.length}`);
      for (const s of report.lostBotSegments.slice(0, 30))
        console.log(`  ${s.refs}\t${s.segment}`);
      console.log('Ứng viên đổi tên (segment obfuscate mới, chưa chứng minh): ' +
        report.gainedObfuscated.slice(0, 15).map(g => `${g.segment}(${g.freq})`).join(' '));
      if (report.lostAnchors.length)
        console.log(`Anchor mất hẳn (đổi cấu trúc thật): ${report.lostAnchors.join(', ')}`);
      if (report.lostBare?.length)
        console.log(`Contract segment trần mất: ${report.lostBare.join(', ')} (adapter che _rtt bằng accessor skills)`);
      for (const r of report.renameCandidates ?? [])
        console.log(`Ứng viên thay ${r.lost} (${r.refs} lượt) theo đồng xuất hiện anchor: ` +
          r.candidates.map(c => `${c.segment}(ngữ cảnh ${c.context}, đồng ${c.cooccur}, tần ${c.freq})`).join(' '));
    }
  }
  return failOnMissing && report.verdict.level !== 'ok' ? 1 : 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
// Vòng 99: phân loại đuôi chưa covered — cố ý bỏ, không phải quên.
const TAIL_REASONS = {
  '_ft._HZ': 'pingZhi trùng prototype', '_ft._RZ': 'pingZhi trùng prototype',
  '_ft._GZ': 'pingZhi trùng prototype', '_ft._FZ': 'pingZhi trùng prototype',
  '_ft._JZ': 'equipIds trùng prototype', '_ft._iSn': 'pingZhi trùng prototype',
  '_Ba._CP._K1i._E1i': 'panel class generic',
  '_Ba._dat._PYn': 'anchor rỗng', '_Ba._LJ._eBi': 'anchor rỗng',
  '_Ba._LJ._fBi': 'anchor rỗng', '_Ba._Ytt._yti': 'anchor rỗng',
  '_ft._Xpt': 'anchor rỗng', '_ft._sbt': 'anchor rỗng',
  '_Ba._R1a': 'model daily-sign chưa anchor tách',
  '_Ba._S5n': 'api daily-sign chưa anchor tách',
  '_Ba._We._Oe': 'lilian-team fr model chưa anchor tách',
  '_Ba._YJ': 'mount blessing namespace chưa anchor tách',
  '_Ba._gg': 'cross-server namespace chưa anchor tách',
};
// Vòng 113: rủi ro đuôi theo lượt gọi (refs) — refs càng cao càng nguy.
const TAIL_RISK = { '_ft._HZ':2,'_ft._RZ':2,'_ft._GZ':2,'_ft._FZ':2,
  '_Ba._CP._K1i._E1i':2,'_ft._JZ':1,'_Ba._dat._PYn':1,'_Ba._LJ._eBi':1,
  '_Ba._LJ._fBi':1,'_Ba._Ytt._yti':1,'_ft._Xpt':1,'_ft._iSn':1,
  '_ft._sbt':1,'_Ba._R1a':1,'_Ba._S5n':1,'_Ba._We._Oe':2,'_Ba._YJ':1,'_Ba._gg':1 };
// Vòng 114: anchor theo nhóm module để biết mất anchor nào đau đâu.
const ANCHOR_GROUPS = {
  user: ['actorId','isDead','selectTar','selectSkill','skills','cooldowns','curLv'],
  scene: ['curSceneId','intoSce','isInMission','rqEtScene','swpCpy','getStageById'],
  panel: ['openByActionId','isOpened','window_WinMgr','openPanelByPanelId'],
  bag: ['curWare','getItemCountById','getItemsByBagType','getCfgById'],
  role: ['currentID','getRole','getRoles','getConfigVersion','Laya'],
};
// Vòng 116 (không chấp kiến): đào lại prototype pingZhi thấy combo
// method khác nhau từng leaf — giả định "không tách được" cần xét lại
// khi có bằng chứng decoy, chưa đủ chắc để mở resolver ngay.
const TAIL_EVIDENCE = {
  '_ft._HZ': ['getShowIds','towerDefensePer','getCrossPvpSkillId'],
  '_ft._RZ': ['getActivateCfgByShowId','getHuanhuaCfgByIdAndLev'],
  '_ft._GZ': ['attrs','getShowIds','towerDefensePer'],
  '_ft._FZ': ['attrs','getSkinCfgByType','getHuanhuaCfgByIdAndLev'],
  '_ft._iSn': ['getShowIds','getSkinCfgByType','towerDefensePer'],
};
function driftLevelOf(score) {
  return score === 0 ? 'none' : score < 50 ? 'minor' : score < 200 ? 'major' : 'critical';
}
// Vòng 139: tần suất anchor trong bundle chuẩn — Laya 10819,
// getCfgById 3336, actorId 811; hiếm nhất window_WinMgr 1.
const ANCHOR_FREQ = { Laya: 10819, getCfgById: 3336, actorId: 811,
  swpCpy: 3, getConfigVersion: 3, window_WinMgr: 1 };
// Vòng 141: planner làn 21 live cần biết native sẵn sàng chưa —
// readiness từ driftScore: 0 = sẵn sàng xếp việc toàn cục.
function plannerReadiness(report) {
  return { ready: report.driftScore === 0, driftScore: report.driftScore,
    driftLevel: report.driftLevel, verdict: report.verdict.level };
}
// Vòng 143: cảnh báo drift cho planner live — drift>0 thì planner
// xếp việc dựa trên native cũ, cần hạ ưu tiên job phụ thuộc native.
function plannerDriftWarning(report) {
  if (report.driftScore === 0) return null;
  return `native drift ${report.driftScore} (${report.driftLevel}): planner hạ ưu tiên job phụ thuộc native`;
}
// Vòng 145: tần suất bare bundle chuẩn — _rtt 83, hiếm nhất 4.
const BARE_FREQ = { _rtt:83,_wet:12,_f7t:13,_huanhuaActId:7,_mgcSelId:4,
  _curLv:7,_curExp:4,_mtItemID:9,_curtimes:4,_bollZD:7,_curprogress:5 };
module.exports = { BARE_FREQ, plannerDriftWarning, plannerReadiness, ANCHOR_FREQ, driftLevelOf, TAIL_REASONS, TAIL_RISK, ANCHOR_GROUPS, TAIL_EVIDENCE, scanBotPaths, scanBotContracts, contractPresence, indexBundle, analyze, verdict, manifestCheck, auxCheck, ANCHORS, AUX_ANCHORS, BARE_CONTRACTS, COVERED };
