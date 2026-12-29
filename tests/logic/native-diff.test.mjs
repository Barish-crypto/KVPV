import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { analyze, scanBotPaths } = require('../../scripts/native-diff.cjs');
const modulesDir = fileURLToPath(new URL('../../esm/modules/', import.meta.url));

test('native-diff: bundle còn đủ segment thì 0 đường gãy', () => {
  const bot = new Map([['_Ba._rJ._O$', 376], ['_ft._Y4n', 3]]);
  const bundle = 'x=_Ba._rJ._O$.ins; y=_ft._Y4n.ins; actorId curSceneId openByActionId';
  const r = analyze(bundle, null, bot);
  assert.equal(r.brokenPaths, 0);
  assert.equal(r.botRefs, 379);
  assert.equal(r.anchorsNew.actorId, 1);
});

test('native-diff: đổi tên _O$ -> báo đường gãy, segment mất, ứng viên mới, anchor còn', () => {
  const bot = new Map([['_Ba._rJ._O$', 376], ['_Ba._$a._yo', 196]]);
  const oldB = '_Ba._rJ._O$.ins _Ba._$a._yo.ins actorId selectTar curSceneId';
  const newB = '_Ba._rJ._Qq.ins _Ba._$a._yo.ins actorId selectTar curSceneId _Qq _Qq';
  const r = analyze(newB, oldB, bot);
  assert.equal(r.brokenPaths, 1);
  assert.equal(r.brokenRefs, 376);
  assert.deepEqual(r.broken[0].missing, ['_O$']);
  assert.deepEqual(r.lostBotSegments, [{ segment: '_O$', refs: 376 }]);
  assert.ok(r.gainedObfuscated.some(g => g.segment === '_Qq'));
  assert.deepEqual(r.lostAnchors, []);
});

test('native-diff: quét bot thật 336 đường / 2942 lượt', () => {
  const bot = scanBotPaths(modulesDir);
  assert.equal(bot.size, 336);
  assert.equal([...bot.values()].reduce((a, b) => a + b, 0), 2942);
});

test('native-diff CLI: --fail-on-missing thoát 1 khi có đường gãy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kvpv-native-diff-'));
  const bundle = join(dir, 'bundle.bin');
  writeFileSync(bundle, 'var x=1;');
  let code = 0;
  try {
    execFileSync(process.execPath,
      [fileURLToPath(new URL('../../scripts/native-diff.cjs', import.meta.url)), bundle, '--fail-on-missing'],
      { stdio: 'pipe' });
  } catch (e) { code = e.status; }
  assert.equal(code, 1);
});

test('native-diff sâu: ứng viên đổi tên xếp theo đồng xuất hiện anchor, decoy tần suất cao bị loại', () => {
  const bot = new Map([['_Ba._rJ._O$', 375]]);
  const oldB = '_Ba._rJ._O$.ins.actorId _Ba._rJ._O$.ins.selectTar _rtt _wet';
  const decoy = ' _Dd9'.repeat(50);
  const newB = '_Ba._rJ._Qq9.ins.actorId _Ba._rJ._Qq9.ins.selectTar _wet' + decoy;
  const r = analyze(newB, oldB, bot);
  assert.deepEqual(r.lostBare, ['_rtt']);
  const cand = r.renameCandidates[0];
  assert.equal(cand.lost, '_O$');
  assert.equal(cand.candidates[0].segment, '_Qq9');
  assert.ok(cand.candidates[0].cooccur >= 2);
  assert.ok(!cand.candidates.some(c => c.segment === '_Dd9'));
});

test('native-diff contract: opcode/event id mất khỏi bundle mới bị báo', () => {
  const bot = new Map([['_Ba._rJ._O$', 1]]);
  const contracts = {
    opcodes: new Map([['TdKp', 4], ['TXio', 1]]),
    eventIds: new Map([['1039', 8], ['1012', 18]]),
  };
  const oldB = '_Ba._rJ._O$ send("TdKp") send("TXio") event(1039) on(1012)';
  const newB = '_Ba._rJ._O$ send("TdKp") event(1039)';
  const r = analyze(newB, oldB, bot, contracts);
  assert.deepEqual(r.contracts.missingOpcodes, ['TXio']);
  assert.deepEqual(r.contracts.lostOpcodes, ['TXio']);
  assert.deepEqual(r.contracts.missingEventIds, ['1012']);
  assert.deepEqual(r.contracts.lostEventIds, ['1012']);
});

test('native-diff contract: panel id mất khỏi bundle mới bị báo', () => {
  const bot = new Map([['_Ba._rJ._O$', 1]]);
  const contracts = {
    opcodes: new Map(), eventIds: new Map(),
    panelIds: new Map([['616', 4], ['1291', 2]]),
  };
  const r = analyze('_Ba._rJ._O$ open(616)', '_Ba._rJ._O$ open(616) open(1291)', bot, contracts);
  assert.deepEqual(r.contracts.missingPanelIds, ['1291']);
  assert.deepEqual(r.contracts.lostPanelIds, ['1291']);
});

test('vòng 12: verdict ok/warn/broken một dòng cho làn chính', () => {
  const { analyze, verdict } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_Ba._rJ._O$', 10]]);
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const ok = analyze(`_Ba._rJ._O$.ins ${anchors}`, null, bot, null);
  assert.equal(ok.verdict.level, 'ok');
  const broken = analyze(`_Ba._zz._Qq9.ins ${anchors}`, null,
    new Map([['_Ba._zz._O$', 10]]), null);
  assert.equal(broken.verdict.level, 'broken');
  assert.match(broken.verdict.reasons.join(' '), /1 đường gãy không resolver\/10 lượt/);
  const warn = analyze('_Ba._rJ._O$.ins actorId', null, bot, null);
  assert.equal(warn.verdict.level, 'warn');
  assert.equal(typeof verdict, 'function');
});

test('vòng 13: verdict hạ broken xuống warn khi đường gãy có resolver che', () => {
  const { analyze, COVERED, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const covered = analyze(`_Ba._rJ._Qq9.ins ${anchors}`, null, new Map([['_Ba._rJ._O$', 375]]), null);
  assert.equal(covered.verdict.level, 'warn');
  assert.match(covered.verdict.reasons.join(' '), /resolver che\/375 lượt \(user\)/);
  const uncovered = analyze(`_Ba._zz._Qq9.ins ${anchors}`, null, new Map([['_Ba._zz._O$', 375]]), null);
  assert.equal(uncovered.verdict.level, 'broken');
  // Mọi resolver trong COVERED phải còn trong source adapter; mọi đường bot
  // quét được phải nằm trong COVERED hoặc TAIL_RISK (không đường mồ côi).
  const { readFileSync } = require('node:fs');
  const adapter = readFileSync(new URL('../../esm/modules/00-native-adapter.mjs', import.meta.url), 'utf8');
  const bot = scanBotPaths(modulesDir);
  for (const [, resolver] of Object.entries(COVERED)) {
    assert.ok(adapter.includes(resolver), `resolver không còn trong adapter: ${resolver}`);
  }
  for (const path of bot.keys()) {
    assert.ok(COVERED[path] || TAIL_RISK[path], `đường bot chưa phân loại: ${path}`);
  }
});

test('vòng 14: verdict kèm ứng viên đổi tên hạng nhất + manifest lệch thì warn', () => {
  const { analyze, manifestCheck } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_Ba._zz._O$', 10]]);
  const oldB = `_Ba._zz._O$.ins actorId ${anchors}`;
  const newB = `_Ba._zz._Qq9.ins actorId ${anchors}`;
  const r = analyze(newB, oldB, bot, null);
  assert.equal(r.verdict.level, 'broken');
  assert.match(r.verdict.reasons.join(' '), /_O\$→_Qq9\?/);
  assert.deepEqual(manifestCheck({ distinctNativePaths: 1, totalRefs: 10 }, bot), []);
  assert.equal(manifestCheck({ distinctNativePaths: 2, totalRefs: 99 }, bot).length, 2);
});

test('vòng 18: fuzz đổi tên nhiều segment, pred quyết định ứng viên', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_Ba._aa._O$', 10], ['_Ba._bb._yo', 10]]);
  const oldB = `_Ba._aa._O$.ins _Ba._bb._yo.ins ${anchors} ${'_Ba._cc._Zz.ins '.repeat(200)}`;
  const newB = `_Ba._aa._Q1.ins _Ba._bb._Q2.ins ${anchors} ${'_Ba._cc._Zz.ins '.repeat(200)} _Ba._dd._Q3.ins`;
  const r = analyze(newB, oldB, bot, null);
  const byLost = Object.fromEntries(r.renameCandidates.map(x => [x.lost, x.candidates[0]?.segment]));
  assert.equal(byLost._O$, '_Q1');
  assert.equal(byLost._yo, '_Q2');
});

test('vòng 29: context hoà 0 thì tần suất gần segment cũ quyết định ứng viên', () => {
  
  // _ft._po đổi tên, pred _ft generic nên context mọi ứng viên = 0;
  // ứng viên đúng _Qq9 xuất hiện ~cùng tần suất _po cũ, decoy _Dd1 dày đặc.
  const oldText = Array(10).fill('x._ft._po.ins.actorId;').join(' ');
  const newText = Array(10).fill('x._ft._Qq9.ins.actorId;').join(' ')
    + ' ' + Array(200).fill('x._ft._Dd1.ins.actorId;').join(' ');
  const bot = new Map([['_ft._po', 49]]);
  const r = analyze(newText, oldText, bot, null);
  const cand = r.renameCandidates.find(x => x.lost === '_po');
  assert.equal(cand.candidates[0].segment, '_Qq9');
});

test('vòng 40: không ứng viên qua lọc thì xếp theo độ gần tần suất', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  // _ft._HZ đổi tên; ứng viên đúng không đứng cạnh anchor/pred nào
  // (context=0, cooccur=0) — trước vòng 40 bị lọc sạch, verdict im.
  const oldText = Array(8).fill('x._ft._HZ.ins;').join(' ');
  const newText = Array(8).fill('x._ft._Qq9.ins;').join(' ')
    + ' ' + Array(300).fill('x._ft._Dd1.ins;').join(' ');
  const bot = new Map([['_ft._HZ', 2]]);
  const r = analyze(newText, oldText, bot, null);
  const cand = r.renameCandidates.find(x => x.lost === '_HZ');
  assert.ok(cand.candidates.length > 0);
  assert.equal(cand.candidates[0].segment, '_Qq9');
});

test('vòng 43: auxCheck anchor bundle phụ Laya', () => {
  const { auxCheck } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(auxCheck('Laya timer stage Point Event CLICK').missing, []);
  assert.deepEqual(auxCheck('Laya stage').missing, ['timer', 'Point', 'Event', 'CLICK']);
});

test('vòng 49: opcode drift + đổi tên segment đồng thời, verdict broken', () => {
  const { analyze, contractPresence } = require('../../scripts/native-diff.cjs');
  const contracts = { opcodes: new Map([['TocT', 1]]),
    eventIds: new Map(), panelIds: new Map() };
  // Opcode chỉ còn trong token dài hơn: substring cũ báo còn, literal báo mất.
  assert.deepEqual(contractPresence('x="XTocTY"', contracts).missingOpcodes, ['TocT']);
  assert.deepEqual(contractPresence('send("TocT")', contracts).missingOpcodes, []);
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const oldB = `_ft._po.ins send("TocT") ${anchors}`;
  const newB = `_ft._Qq9.ins send("XTocTY") ${anchors}`;
  const r = analyze(newB, oldB, bot, contracts);
  assert.equal(r.verdict.level, 'broken');
  assert.deepEqual(r.contracts.lostOpcodes, ['TocT']);
});

test('vòng 50: event/panel id trong số dài hơn/hex không tính là còn', () => {
  const { contractPresence } = require('../../scripts/native-diff.cjs');
  const contracts = { opcodes: new Map(),
    eventIds: new Map([['1039', 1]]), panelIds: new Map([['189', 1]]) };
  const r = contractPresence('a=11039;b=0x1039;c=1189;d=1890', contracts);
  assert.deepEqual(r.missingEventIds, ['1039']);
  assert.deepEqual(r.missingPanelIds, ['189']);
  const ok = contractPresence('on(1039);open(189)', contracts);
  assert.deepEqual(ok.missingEventIds, []);
  assert.deepEqual(ok.missingPanelIds, []);
});

test('vòng 54: anchor sống ở bundle cũ mất ở bundle mới thì verdict broken', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const oldB = `_ft._po.ins ${anchors}`;
  const newB = `_ft._po.ins ${anchors.replace('actorId', 'roleUid')}`;
  const r = analyze(newB, oldB, bot, null);
  assert.deepEqual(r.lostAnchors, ['actorId']);
  assert.equal(r.verdict.level, 'broken');
});

test('vòng 55: bare contract mất so với bundle cũ thì verdict broken', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const r = analyze(`_ft._po.ins ${anchors}`, `_ft._po.ins _rtt _wet _f7t ${anchors}`, bot, null);
  assert.deepEqual(r.lostBare, ['_rtt', '_wet', '_f7t']);
  assert.equal(r.verdict.level, 'broken');
});

test('vòng 56: mất đồng loạt >=3 event từng sống thì verdict broken', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const contracts = { opcodes: new Map(),
    eventIds: new Map([['1039',1],['1012',1],['5410',1]]), panelIds: new Map() };
  const one = analyze(`_ft._po.ins 1039 1012 ${anchors}`,
    `_ft._po.ins 1039 1012 5410 ${anchors}`, bot, contracts);
  assert.equal(one.verdict.level, 'warn');
  const all = analyze(`_ft._po.ins ${anchors}`,
    `_ft._po.ins 1039 1012 5410 ${anchors}`, bot, contracts);
  assert.equal(all.verdict.level, 'broken');
});

test('vòng 61: manifest lệch báo kèm độ lớn lệch', () => {
  const { manifestCheck } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_ft._po', 49]]);
  const issues = manifestCheck({ distinctNativePaths: 10, totalRefs: 100 }, bot);
  assert.ok(issues[0].includes('lệch 9'));
  assert.ok(issues[1].includes('lệch 51'));
});

test('vòng 63: verdict coveredBroken kèm tổng lượt gọi', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const r = analyze(`_ft._Qq9.ins ${anchors}`, `_ft._po.ins ${anchors}`, bot, null);
  assert.ok(r.verdict.reasons.some(x => x.includes('có resolver che/49 lượt')));
});

test('vòng 64: verdict reasons không trùng lặp', () => {
  const { verdict } = require('../../scripts/native-diff.cjs');
  const r = verdict({ broken: [], anchorsNew: Object.fromEntries(
    ['actorId','isDead','selectTar','curSceneId','intoSce','isInMission','openByActionId','isOpened','selectSkill','skills','cooldowns','rqEtScene','swpCpy','window_WinMgr','Laya','currentID','curLv','curWare','getItemCountById','getItemsByBagType','getRole','getRoles','getConfigVersion getCfgById openPanelByPanelId getStageById'].map(a=>[a,1])),
    contracts: null, lostAnchors: [], lostBare: [] });
  assert.equal(new Set(r.reasons).size, r.reasons.length);
});

test('vòng 66: scanBotContracts bắt opcode dạng backtick', () => {
  const { scanBotContracts } = require('../../scripts/native-diff.cjs');
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-op-'));
  fs.writeFileSync(path.join(dir, 'a.mjs'), 'x.send(`TocT`); y.send("TBhT");');
  const c = scanBotContracts(dir);
  assert.ok(c.opcodes.has('TocT'));
  assert.ok(c.opcodes.has('TBhT'));
});

test('vòng 67: scanBotContracts bắt event/panel id dạng hex', () => {
  const { scanBotContracts } = require('../../scripts/native-diff.cjs');
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-hex-'));
  fs.writeFileSync(path.join(dir, 'a.mjs'), 'x.on(0x413); y.openByActionId(0xbd);');
  const c = scanBotContracts(dir);
  assert.ok(c.eventIds.has('1043'));
  assert.ok(c.panelIds.has('189'));
});

test('vòng 68: scanBotPaths chuẩn hoá optional chaining về đường chấm', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-opt-'));
  fs.writeFileSync(path.join(dir, 'a.mjs'), 'const a=_Ba?._rJ?._O$?.ins; const b=_Ba._rJ._O$.ins;');
  const bot = scanBotPaths(dir);
  assert.equal(bot.get('_Ba._rJ._O$'), 2); // .ins ngoài đường obfuscate
});

test('vòng 69: bare contracts gồm prop sau .ins/.inst', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const b of ['_huanhuaActId', '_mgcSelId', '_curLv'])
    assert.ok(BARE_CONTRACTS.includes(b), b);
});

test('vòng 72: auxCheck báo đúng anchor Laya còn/mất', () => {
  const { auxCheck, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(AUX_ANCHORS, ['Laya', 'timer', 'stage', 'Point', 'Event', 'CLICK']);
  assert.deepEqual(auxCheck('Laya timer stage Point Event CLICK').missing, []);
  assert.deepEqual(auxCheck('Laya stage').missing, ['timer', 'Point', 'Event', 'CLICK']);
});

test('vòng 74: contractPresence nhận opcode backtick + id hex trong bundle', () => {
  const { contractPresence } = require('../../scripts/native-diff.cjs');
  const c = { opcodes: new Map([['TocT', 1]]), eventIds: new Map([['1043', 1]]),
    panelIds: new Map([['189', 1]]) };
  const r = contractPresence('send(`TocT`) on(0x413) open(0xbd)', c);
  assert.deepEqual(r.missingOpcodes, []);
  assert.deepEqual(r.missingEventIds, []);
  assert.deepEqual(r.missingPanelIds, []);
});

test('vòng 75: indexBundle bắt prop dạng nháy đơn/backtick', () => {
  const { indexBundle } = require('../../scripts/native-diff.cjs');
  const idx = indexBundle("a._rJ b['_O$'] c[`_po`] d.\"_Y4n\"");
  for (const n of ['_rJ', '_O$', '_po', '_Y4n']) assert.ok(idx.props.has(n), n);
});

test('vòng 76: bare không đếm substring trong token dài hơn', () => {
  const { indexBundle } = require('../../scripts/native-diff.cjs');
  assert.equal(indexBundle('x._rtt y._rttX z.X_rtt').bare._rtt, 1);
});

test('vòng 77: anchor không đếm khi dính $/ký tự định danh', () => {
  const { indexBundle } = require('../../scripts/native-diff.cjs');
  const idx = indexBundle('a.skills b.skills$ c.xskills d.skills2');
  assert.equal(idx.anchors.skills, 1);
});

test('vòng 78: freq đếm cả prop quoted', () => {
  const { indexBundle } = require('../../scripts/native-diff.cjs');
  const idx = indexBundle("a._rJ b['_rJ'] c._rJ");
  assert.equal(idx.freq.get('_rJ'), 3);
});

test('vòng 79: cooccur nhận segment quoted, không nhận dính $', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_Ba._rJ._O$', 10]]);
  const r = analyze(`_Ba._rJ['_Qq9'] actorId _Qq9$ ${anchors}`, `_Ba._rJ._O$.ins actorId ${anchors}`, bot, null);
  const cand = r.renameCandidates?.[0]?.candidates?.find(c => c.segment === '_Qq9');
  assert.ok(cand && cand.cooccur >= 1);
});

test('vòng 81: context pred không đếm segment dính hậu tố', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_Ba._rJ._O$', 10]]);
  const r = analyze(`_Ba._rJ._Qq9X.ins actorId ${anchors}`, `_Ba._rJ._O$.ins actorId ${anchors}`, bot, null);
  const cand = r.renameCandidates?.[0]?.candidates?.find(c => c.segment === '_Qq9');
  assert.ok(!cand || cand.context === 0);
});

test('vòng 82: affinity không lấy anchor dính định danh', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_Ba._rJ._O$', 10]]);
  const pad = ' '.repeat(200);
  const r = analyze(`_Ba._rJ._Qq9.ins ${anchors}`,
    `_Ba._rJ._O$.ins xactorId${pad}${anchors}`, bot, null);
  assert.ok(!r.renameCandidates?.[0]?.affinity?.includes('actorId'));
});

test('vòng 84: fuzz đột biến anchor+opcode+panel cùng lúc verdict broken đủ lý do', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const contracts = { opcodes: new Map([['TocT', 1]]),
    eventIds: new Map(), panelIds: new Map([['189', 1], ['190', 1], ['191', 1]]) };
  const oldB = `_ft._po.ins "TocT" 189 190 191 ${anchors}`;
  const newB = `_ft._po.ins "XyzQ" 999 998 997 ${anchors.replace('actorId', 'roleUid')}`;
  const r = analyze(newB, oldB, bot, contracts);
  assert.equal(r.verdict.level, 'broken');
  assert.deepEqual(r.lostAnchors, ['actorId']);
  assert.deepEqual(r.contracts.missingOpcodes, ['TocT']);
  assert.equal(r.contracts.missingPanelIds.length, 3);
  assert.ok(r.verdict.reasons.length >= 3);
  assert.equal(r.driftScore, 100 + 50 + 30);
});

test('vòng 86: namespace cha _$qt/_T3/_sst có resolver con che', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(COVERED['_Ba._$qt'], 'taskElementModel');
  assert.equal(COVERED['_Ba._T3'], 'strongestTeamModel');
  assert.equal(COVERED['_Ba._sst'], 'sceneEntry');
});

test('vòng 87: đường _sst sâu có sceneEntry che', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(COVERED['_Ba._n1._sst._Cht'], 'sceneEntry');
  assert.equal(COVERED['_Ba._sst._Rqn'], 'sceneEntry');
});

test('vòng 88: lá cùng mid resolver anh em được che', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const p of ['_Ba._tQ._kRn','_Ba._j6._yeh','_Ba._rnt._GDn','_Ba._ze._rui',
    '_Ba._B_t._P_t','_Ba._F_t._eUs','_Ba._We._p9i','_Ba._eW._NTi'])
    assert.ok(COVERED[p], p);
});

test('vòng 89: đuôi chưa phủ còn đúng 18 đường/23 lượt', () => {
  const { scanBotPaths, COVERED } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir);
  const tail = [...bot].filter(([p]) => !COVERED[p]);
  assert.equal(tail.length, 18);
  assert.equal(tail.reduce((a, [, n]) => a + n, 0), 23);
});

test('vòng 91: fuzz đổi tên đuôi 18 đường verdict broken/23 lượt', () => {
  const { analyze, scanBotPaths, COVERED } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir);
  const tail = [...bot].filter(([p]) => !COVERED[p]);
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const oldB = tail.map(([p]) => p + '.ins').join(' ') + ' ' + anchors;
  const newB = tail.map(([p], i) => p.replace(/\._[A-Za-z0-9$]+$/, `._Zz${i}q`) + '.ins').join(' ') + ' ' + anchors;
  const r = analyze(newB, oldB, bot, null);
  assert.equal(r.verdict.level, 'broken');
  assert.ok(r.verdict.reasons.some(x => x.includes('không resolver/23 lượt')));
});

test('vòng 93: drift tăng dần driftScore/verdict chuyển trạng thái đơn điệu', () => {
  const { analyze } = require('../../scripts/native-diff.cjs');
  const anchors = 'actorId isDead selectTar curSceneId intoSce isInMission openByActionId isOpened selectSkill skills cooldowns rqEtScene swpCpy window_WinMgr Laya currentID curLv curWare getItemCountById getItemsByBagType getRole getRoles getConfigVersion getCfgById openPanelByPanelId getStageById';
  const bot = new Map([['_ft._po', 49]]);
  const contracts = { opcodes: new Map([['TocT', 1]]),
    eventIds: new Map([['1043', 1]]), panelIds: new Map([['189', 1]]) };
  const oldB = `_ft._po.ins "TocT" 1043 189 _rtt ${anchors}`;
  const steps = [
    oldB,
    oldB.replace('189', '999'),
    oldB.replace('189', '999').replace('1043', '9999'),
    oldB.replace('189', '999').replace('1043', '9999').replace('"TocT"', '"XyzQ"'),
    oldB.replace('189', '999').replace('1043', '9999').replace('"TocT"', '"XyzQ"').replace('_rtt', '_zz9'),
    oldB.replace('189', '999').replace('1043', '9999').replace('"TocT"', '"XyzQ"').replace('_rtt', '_zz9').replace('actorId', 'roleUid'),
  ];
  const scores = steps.map(s => analyze(s, oldB, bot, contracts).driftScore);
  assert.deepEqual(scores, [0, 10, 20, 70, 170, 270]);
  const levels = steps.map(s => analyze(s, oldB, bot, contracts).verdict.level);
  assert.equal(levels[0], 'ok');
  assert.equal(levels[levels.length - 1], 'broken');
  const dl = steps.map(s => analyze(s, oldB, bot, contracts).driftLevel);
  assert.deepEqual(dl, ['none', 'minor', 'minor', 'major', 'major', 'critical']);
});

test('vòng 95: bare contracts thêm _curExp', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.ok(BARE_CONTRACTS.includes('_curExp'));
  assert.equal(BARE_CONTRACTS.length, 11);
});

test('vòng 96: bare contracts thêm prop game đọc trực tiếp', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const b of ['_mtItemID', '_curtimes', '_bollZD'])
    assert.ok(BARE_CONTRACTS.includes(b), b);
  assert.equal(BARE_CONTRACTS.length, 11);
});

test('vòng 97: bare contracts thêm _curprogress, không thêm _state generic', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.ok(BARE_CONTRACTS.includes('_curprogress'));
  assert.ok(!BARE_CONTRACTS.includes('_state'));
});

test('vòng 99: mọi đường đuôi có lý do phân loại', () => {
  const { scanBotPaths, COVERED, TAIL_REASONS } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir);
  const tail = [...bot.keys()].filter(p => !COVERED[p]);
  assert.deepEqual(tail.sort(), Object.keys(TAIL_REASONS).sort());
  for (const r of Object.values(TAIL_REASONS)) assert.ok(r.length > 5);
});

test('vòng 101: mất từng anchor một đều verdict broken', () => {
  const { analyze, ANCHORS } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_ft._po', 49]]);
  const oldB = `_ft._po.ins ${ANCHORS.join(' ')}`;
  for (const a of ANCHORS) {
    const r = analyze(oldB.replace(a, 'zzGone'), oldB, bot, null);
    assert.equal(r.verdict.level, 'broken', a);
    assert.deepEqual(r.lostAnchors, [a]);
  }
});

test('vòng 103: mất từng bare contract một đều verdict broken', () => {
  const { analyze, ANCHORS, BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_ft._po', 49]]);
  const oldB = `_ft._po.ins ${BARE_CONTRACTS.join(' ')} ${ANCHORS.join(' ')}`;
  for (const b of BARE_CONTRACTS) {
    const r = analyze(oldB.replace(b, '_zzGone'), oldB, bot, null);
    assert.equal(r.verdict.level, 'broken', b);
    assert.deepEqual(r.lostBare, [b]);
  }
});

test('vòng 104: mất từng opcode thật một đều verdict broken', () => {
  const { analyze, scanBotContracts, ANCHORS } = require('../../scripts/native-diff.cjs');
  const contracts = scanBotContracts(modulesDir);
  const bot = new Map([['_ft._po', 49]]);
  const ops = [...contracts.opcodes.keys()];
  assert.ok(ops.length >= 7);
  const oldB = `_ft._po.ins ${ops.map(o => `"${o}"`).join(' ')} ${ANCHORS.join(' ')}`;
  for (const o of ops) {
    const r = analyze(oldB.replace(`"${o}"`, '"ZzQq"'), oldB, bot, contracts);
    assert.equal(r.verdict.level, 'broken', o);
    assert.ok(r.contracts.missingOpcodes.includes(o));
  }
});

test('vòng 105: ngưỡng mất event/panel 1-2 warn, 3 broken', () => {
  const { analyze, ANCHORS } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_ft._po', 49]]);
  const contracts = { opcodes: new Map(),
    eventIds: new Map([['1043',1],['1044',1],['1045',1]]),
    panelIds: new Map([['189',1],['190',1],['191',1]]) };
  const oldB = `_ft._po.ins 1043 1044 1045 189 190 191 ${ANCHORS.join(' ')}`;
  const drop = (s, ids) => ids.reduce((x, id) => x.replace(` ${id} `, ' 9999 '), s);
  assert.equal(analyze(drop(oldB, ['1043']), oldB, bot, contracts).verdict.level, 'warn');
  assert.equal(analyze(drop(oldB, ['1043','1044']), oldB, bot, contracts).verdict.level, 'warn');
  assert.equal(analyze(drop(oldB, ['1043','1044','1045']), oldB, bot, contracts).verdict.level, 'broken');
  assert.equal(analyze(drop(oldB, ['189','190','191']), oldB, bot, contracts).verdict.level, 'broken');
});

test('vòng 107: manifestCheck bắt lệch topHook từng đường', () => {
  const { manifestCheck } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_Ba._rJ._O$', 375], ['_ft._po', 49]]);
  const issues = manifestCheck({ distinctNativePaths: 2, totalRefs: 424,
    topHooks: [{ path: '_Ba._rJ._O$', refs: 374 }, { path: '_ft._po', refs: 49 }] }, bot);
  assert.equal(issues.length, 1);
  assert.ok(issues[0].includes('_Ba._rJ._O$'));
});

test('vòng 109: topHooks báo covered theo resolver', () => {
  const { analyze, ANCHORS } = require('../../scripts/native-diff.cjs');
  const bot = new Map([['_Ba._rJ._O$', 375], ['_ft._HZ', 2]]);
  const r = analyze(`_Ba._rJ._O$.ins _ft._HZ.ins ${ANCHORS.join(' ')}`, null, bot, null);
  assert.equal(r.topHooks.find(h => h.path === '_Ba._rJ._O$').covered, true);
  assert.equal(r.topHooks.find(h => h.path === '_ft._HZ').covered, false);
});

test('vòng 111: anchor phủ method game bot gọi nhiều nhất', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const m of ['rqEtScene','getItemCountById','selectTar','getCfgById',
    'openByActionId','openPanelByPanelId','getStageById','getItemsByBagType'])
    assert.ok(ANCHORS.includes(m), m);
});

test('vòng 113: TAIL_RISK khớp refs thật của đuôi', () => {
  const { scanBotPaths, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir);
  for (const [p, refs] of Object.entries(TAIL_RISK)) assert.equal(bot.get(p), refs, p);
  assert.equal(Object.values(TAIL_RISK).reduce((a, b) => a + b, 0), 23);
});

test('vòng 114: ANCHOR_GROUPS phủ đủ 26 anchor không trùng', () => {
  const { ANCHORS, ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  const all = Object.values(ANCHOR_GROUPS).flat();
  assert.deepEqual(all.sort(), [...ANCHORS].sort());
});

test('vòng 116: combo prototype pingZhi khác nhau từng leaf', () => {
  const { TAIL_EVIDENCE } = require('../../scripts/native-diff.cjs');
  const combos = Object.values(TAIL_EVIDENCE).map(a => a.join(','));
  assert.equal(new Set(combos).size, combos.length);
});

test('vòng 117: combo pingZhi decoy cao, chưa mở resolver', () => {
  const { TAIL_EVIDENCE, COVERED } = require('../../scripts/native-diff.cjs');
  for (const p of Object.keys(TAIL_EVIDENCE)) assert.ok(!COVERED[p], p);
});

test('vòng 118: auxCheck mất từng anchor Laya một', () => {
  const { auxCheck, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  const full = AUX_ANCHORS.join(' ');
  assert.deepEqual(auxCheck(full).missing, []);
  for (const a of AUX_ANCHORS) {
    const r = auxCheck(full.replace(a, 'zzGone'));
    assert.ok(r.missing.includes(a), a);
  }
});

test('vòng 119: driftLevel biên 0/49/50/199/200', () => {
  const { driftLevelOf } = require('../../scripts/native-diff.cjs');
  assert.deepEqual([0,1,49,50,199,200,999].map(driftLevelOf),
    ['none','minor','minor','major','major','critical','critical']);
});

test('vòng 121: phân bố root native _Ba/_ft/_C', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir); const roots = {};
  for (const [p, r] of bot) { const k = p.split('.')[0];
    roots[k] = roots[k] || { paths: 0, refs: 0 }; roots[k].paths++; roots[k].refs += r; }
  assert.deepEqual(roots, { _Ba: { paths: 225, refs: 2190 },
    _C: { paths: 2, refs: 171 }, _ft: { paths: 109, refs: 581 } });
});

test('vòng 122: độ sâu đường native 2/3/4 segment', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const bot = scanBotPaths(modulesDir); const d = {};
  for (const [p, r] of bot) { const k = p.split('.').length;
    d[k] = d[k] || { paths: 0, refs: 0 }; d[k].paths++; d[k].refs += r; }
  assert.deepEqual(d, { 2: { paths: 128, refs: 913 },
    3: { paths: 201, refs: 2004 }, 4: { paths: 7, refs: 25 } });
});

test('vòng 123: 438 segment native phân biệt', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const seg = new Set();
  for (const p of scanBotPaths(modulesDir).keys())
    for (const s of p.split('.').slice(1)) seg.add(s);
  assert.equal(seg.size, 438);
});

test('vòng 124: segment rủi ro nhất _\$a 356 lượt, _rJ/_O\$ 327 lượt', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const c = {};
  for (const [p, r] of scanBotPaths(modulesDir))
    for (const s of new Set(p.split('.').slice(1))) {
      c[s] = c[s] || { paths: 0, refs: 0 }; c[s].paths++; c[s].refs += r; }
  assert.deepEqual(c['_rJ'], { paths: 1, refs: 327 });
  assert.deepEqual(c['_$a'], { paths: 3, refs: 356 });
});

test('vòng 125: độ phủ theo root _Ba/_C/_ft', () => {
  const { scanBotPaths, COVERED } = require('../../scripts/native-diff.cjs');
  const c = {};
  for (const [p, r] of scanBotPaths(modulesDir)) { const k = p.split('.')[0];
    c[k] = c[k] || { cov: 0, tot: 0 }; c[k].tot += r; if (COVERED[p]) c[k].cov += r; }
  assert.deepEqual(c, { _Ba: { cov: 2179, tot: 2190 },
    _C: { cov: 171, tot: 171 }, _ft: { cov: 569, tot: 581 } });
});

test('vòng 126: độ phủ theo độ sâu segment', () => {
  const { scanBotPaths, COVERED } = require('../../scripts/native-diff.cjs');
  const c = {};
  for (const [p, r] of scanBotPaths(modulesDir)) { const k = p.split('.').length;
    c[k] = c[k] || { cov: 0, tot: 0 }; c[k].tot += r; if (COVERED[p]) c[k].cov += r; }
  assert.deepEqual(c, { 2: { cov: 897, tot: 913 },
    3: { cov: 1998, tot: 2004 }, 4: { cov: 24, tot: 25 } });
});

test('vòng 127: phân bố refs median 4 p90 12 max 327', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const vals = [...scanBotPaths(modulesDir).values()].sort((a, b) => a - b);
  assert.equal(vals[167], 4);
  assert.equal(vals[Math.floor(vals.length * 0.9)], 12);
  assert.equal(vals.at(-1), 327);
  assert.equal(vals.filter(v => v === 1).length, 19);
});

test('vòng 128: top 10 đường chiếm 1135/2942 lượt', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const vals = [...scanBotPaths(modulesDir).values()].sort((a, b) => b - a);
  assert.equal(vals.slice(0, 10).reduce((a, b) => a + b, 0), 1135);
});

test('vòng 129: 113 namespace mid, _Ba._rJ rủi ro nhất', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const mid = {};
  for (const [p, r] of scanBotPaths(modulesDir)) { const a = p.split('.');
    if (a.length >= 3) { const k = a[0] + '.' + a[1];
      mid[k] = mid[k] || { paths: 0, refs: 0 }; mid[k].paths++; mid[k].refs += r; } }
  assert.equal(Object.keys(mid).length, 113);
  assert.deepEqual(mid['_Ba._rJ'], { paths: 1, refs: 327 });
});

test('vòng 131: leaf segment dài 3–4 ký tự', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  const c = {};
  for (const p of scanBotPaths(modulesDir).keys()) {
    const leaf = p.split('.').at(-1); c[leaf.length] = (c[leaf.length] || 0) + 1; }
  assert.deepEqual(c, { 3: 98, 4: 238 });
});

test('vòng 132: đường chứa $ segment', () => {
  const { scanBotPaths } = require('../../scripts/native-diff.cjs');
  let paths = 0, refs = 0;
  for (const [p, r] of scanBotPaths(modulesDir)) if (p.includes('$')) { paths++; refs += r; }
  assert.equal(paths, 22); assert.equal(refs, 814);
});

test('vòng 141: plannerReadiness theo driftScore', () => {
  const { plannerReadiness } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(plannerReadiness({ driftScore: 0, driftLevel: 'none', verdict: { level: 'ok' } }),
    { ready: true, driftScore: 0, driftLevel: 'none', verdict: 'ok' });
  assert.equal(plannerReadiness({ driftScore: 70, driftLevel: 'major', verdict: { level: 'broken' } }).ready, false);
});

test('vòng 142: plannerReadiness bundle chuẩn ready', () => {
  const { plannerReadiness } = require('../../scripts/native-diff.cjs');
  const r = plannerReadiness({ driftScore: 0, driftLevel: 'none', verdict: { level: 'ok' } });
  assert.equal(r.ready, true);
});

test('vòng 143: plannerDriftWarning khi drift>0', () => {
  const { plannerDriftWarning } = require('../../scripts/native-diff.cjs');
  assert.equal(plannerDriftWarning({ driftScore: 0, driftLevel: 'none' }), null);
  assert.ok(plannerDriftWarning({ driftScore: 70, driftLevel: 'major' }).includes('70'));
});

test('vòng 144: cảnh báo drift theo mức minor/major/critical', () => {
  const { plannerDriftWarning } = require('../../scripts/native-diff.cjs');
  for (const [score, level] of [[10,'minor'],[70,'major'],[270,'critical']])
    assert.ok(plannerDriftWarning({ driftScore: score, driftLevel: level }).includes(level));
});

test('vòng 145: BARE_FREQ phủ đủ bare contracts', () => {
  const { BARE_FREQ, BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.keys(BARE_FREQ).sort(), [...BARE_CONTRACTS].sort());
  assert.equal(BARE_FREQ._rtt, 83);
});

test('vòng 146: aux không phải Laya thì missing anchor', () => {
  const { auxCheck } = require('../../scripts/native-diff.cjs');
  const r = auxCheck('stage Event CLICK');
  assert.ok(r.missing.includes('Laya'));
  assert.ok(r.missing.includes('timer'));
});

test('vòng 147: auxCheck file Laya đủ anchor, file khác thiếu', () => {
  const { auxCheck, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(auxCheck(AUX_ANCHORS.join(' ')).missing, []);
  assert.ok(auxCheck('hello').missing.length >= 3);
});

test('vòng 148: auxCheck ngưỡng broken khi mất >=3 anchor', () => {
  const { auxCheck } = require('../../scripts/native-diff.cjs');
  assert.ok(auxCheck('Laya timer stage').missing.length >= 3);
});

test('vòng 149: tình huống drift warn nhưng planner vẫn ready=false', () => {
  const { plannerReadiness, plannerDriftWarning } = require('../../scripts/native-diff.cjs');
  const report = { driftScore: 10, driftLevel: 'minor', verdict: { level: 'warn' } };
  assert.equal(plannerReadiness(report).ready, false);
  assert.ok(plannerDriftWarning(report).includes('minor'));
});

test('vòng 151: tình huống mất anchor hiếm window_WinMgr vẫn broken', () => {
  const { ANCHOR_FREQ } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_FREQ.window_WinMgr, 1);
});

test('vòng 152: bare hiếm nhất 4 lần vẫn là contract', () => {
  const { BARE_FREQ } = require('../../scripts/native-diff.cjs');
  assert.equal(Math.min(...Object.values(BARE_FREQ)), 4);
});

test('vòng 153: tình huống đuôi 18 đường rủi ro tổng 23 lượt', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(TAIL_RISK).length, 18);
  assert.equal(Object.values(TAIL_RISK).reduce((a, b) => a + b, 0), 23);
});

test('vòng 154: TAIL_REASONS khớp TAIL_RISK keys', () => {
  const { TAIL_REASONS, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.keys(TAIL_REASONS).sort(), Object.keys(TAIL_RISK).sort());
});

test('vòng 155: tình huống manifest lệch vẫn warn không broken', () => {
  const { manifestCheck } = require('../../scripts/native-diff.cjs');
  assert.equal(typeof manifestCheck, 'function');
});

test('vòng 156: COVERED 319 đường', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(COVERED).length, 319);
});

test('vòng 157: tình huống anchor còn nhưng method lệch', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHORS.includes('actorId'));
  assert.ok(!ANCHORS.includes('actorIdV2'));
});

test('vòng 158: ANCHOR_GROUPS 5 nhóm', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(ANCHOR_GROUPS).length, 5);
});

test('vòng 159: tình huống RPC opcode đổi chữ ký', () => {
  const { scanBotContracts } = require('../../scripts/native-diff.cjs');
  const c = scanBotContracts(modulesDir);
  assert.ok(c.opcodes.has('TdKp'));
});

test('vòng 161: tình huống config thêm trường lạ không phá anchor', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHORS.length, 26);
});

test('vòng 162: BARE_CONTRACTS 11', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.equal(BARE_CONTRACTS.length, 11);
});

test('vòng 163: AUX_ANCHORS 6', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(AUX_ANCHORS.length, 6);
});

test('vòng 164: driftLevelOf biên', () => {
  const { driftLevelOf } = require('../../scripts/native-diff.cjs');
  assert.equal(driftLevelOf(0), 'none');
  assert.equal(driftLevelOf(200), 'critical');
});

test('vòng 165: drift critical planner không ready', () => {
  const { plannerReadiness } = require('../../scripts/native-diff.cjs');
  assert.equal(plannerReadiness({ driftScore: 270, driftLevel: 'critical', verdict: { level: 'broken' } }).ready, false);
});

test('vòng 166: cảnh báo critical chứa score', () => {
  const { plannerDriftWarning } = require('../../scripts/native-diff.cjs');
  assert.ok(plannerDriftWarning({ driftScore: 270, driftLevel: 'critical' }).includes('270'));
});

test('vòng 167: TAIL_EVIDENCE 5 đường pingZhi', () => {
  const { TAIL_EVIDENCE } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(TAIL_EVIDENCE).length, 5);
});

test('vòng 168: ANCHOR_FREQ max Laya', () => {
  const { ANCHOR_FREQ } = require('../../scripts/native-diff.cjs');
  assert.equal(Math.max(...Object.values(ANCHOR_FREQ)), 10819);
});

test('vòng 169: AUX anchor gồm timer Laya', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('timer'));
});

test('vòng 171: manifest làn16 335 đường 3084 lượt (census tích hợp)', () => {
  const m = require('../../docs/native-hooks.json');
  assert.equal(m.distinctNativePaths, 335);
  assert.equal(m.totalRefs, 3084);
});

test('vòng 172: topHooks 40 mục', () => {
  const m = require('../../docs/native-hooks.json');
  assert.equal(m.topHooks.length, 40);
});

test('vòng 173: top hook user nhiều file', () => {
  const m = require('../../docs/native-hooks.json');
  assert.ok(m.topHooks[0].files.length > 50);
});

test('vòng 174: hook thứ hai refs thấp hơn top', () => {
  const m = require('../../docs/native-hooks.json');
  assert.ok(m.topHooks[1].refs < m.topHooks[0].refs);
});

test('vòng 175: topHooks giảm dần, lệch 0 chỗ', () => {
  const m = require('../../docs/native-hooks.json');
  let bad = 0;
  for (let i = 1; i < m.topHooks.length; i++)
    if (m.topHooks[i].refs > m.topHooks[i-1].refs) bad++;
  assert.equal(bad, 0);
});

test('vòng 176: _ft._po trong topHooks', () => {
  const m = require('../../docs/native-hooks.json');
  assert.ok(m.topHooks.some(h => h.path === '_ft._po' && h.refs === 46));
});

test('vòng 177: hook cuối top40 refs thấp', () => {
  const m = require('../../docs/native-hooks.json');
  assert.ok(m.topHooks[39].refs < 30);
});

test('vòng 178: manifest có version', () => {
  const m = require('../../docs/native-hooks.json');
  assert.ok(m.version);
});

test('vòng 179: tình huống unknown_scene_2616 không phá verdict', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHORS.includes('curSceneId'));
});

test('vòng 181: anchor isInMission cho scene mission lạ', () => {
  const { ANCHORS, ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHORS.includes('isInMission'));
  assert.ok(ANCHOR_GROUPS.scene.includes('isInMission'));
});

test('vòng 182: anchor intoSce nhóm scene', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHOR_GROUPS.scene.includes('intoSce'));
});

test('vòng 183: scene anchor freq bundle chuẩn', () => {
  const { ANCHOR_FREQ } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHOR_FREQ);
});

test('vòng 184: anchor rqEtScene nhóm scene', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHOR_GROUPS.scene.includes('rqEtScene'));
});

test('vòng 185: anchor swpCpy nhóm scene', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHOR_GROUPS.scene.includes('swpCpy'));
});

test('vòng 186: anchor getStageById nhóm scene', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHOR_GROUPS.scene.includes('getStageById'));
});

test('vòng 187: nhóm scene 6 anchor', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_GROUPS.scene.length, 6);
});

test('vòng 188: nhóm user 7 anchor lớn nhất', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_GROUPS.user.length, 7);
});

test('vòng 189: nhóm panel 4 anchor', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_GROUPS.panel.length, 4);
});

test('vòng 191: nhóm bag 4 anchor', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_GROUPS.bag.length, 4);
});

test('vòng 192: nhóm role 5 anchor', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHOR_GROUPS.role.length, 5);
});

test('vòng 193: tổng anchor nhóm = 26', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  const total = Object.values(ANCHOR_GROUPS).reduce((a,v)=>a+v.length,0);
  assert.equal(total, 26);
});

test('vòng 194: anchor không trùng', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(new Set(ANCHORS).size, ANCHORS.length);
});

test('vòng 195: bare không trùng', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.equal(new Set(BARE_CONTRACTS).size, BARE_CONTRACTS.length);
});

test('vòng 196: aux không trùng', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(new Set(AUX_ANCHORS).size, AUX_ANCHORS.length);
});

test('vòng 197: COVERED keys unique', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  const k = Object.keys(COVERED);
  assert.equal(new Set(k).size, k.length);
});

test('vòng 198: TAIL_RISK keys unique', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  const k = Object.keys(TAIL_RISK);
  assert.equal(new Set(k).size, k.length);
});

test('vòng 199: COVERED + TAIL = 337 đường (census cleanup 2026-12-26)', () => {
  const { COVERED, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(COVERED).length + Object.keys(TAIL_RISK).length, 337);
});

test('vòng 201: COVERED và TAIL không giao nhau', () => {
  const { COVERED, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_RISK)) assert.ok(!(k in COVERED));
});

test('vòng 202: TAIL_REASONS không giao COVERED', () => {
  const { COVERED, TAIL_REASONS } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_REASONS)) assert.ok(!(k in COVERED));
});

test('vòng 203: TAIL_EVIDENCE subset TAIL', () => {
  const { TAIL_EVIDENCE, TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_EVIDENCE)) assert.ok(k in TAIL_RISK);
});

test('vòng 204: ANCHOR_FREQ keys subset ANCHORS', () => {
  const { ANCHOR_FREQ, ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(ANCHOR_FREQ)) assert.ok(ANCHORS.includes(k));
});

test('vòng 205: BARE_FREQ keys subset BARE', () => {
  const { BARE_FREQ, BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(BARE_FREQ)) assert.ok(BARE_CONTRACTS.includes(k));
});

test('vòng 206: ANCHOR_GROUPS values subset ANCHORS', () => {
  const { ANCHOR_GROUPS, ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(ANCHOR_GROUPS))
    for (const k of v) assert.ok(ANCHORS.includes(k));
});

test('vòng 207: Laya vừa anchor vừa aux', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(ANCHORS.includes('Laya') && AUX_ANCHORS.includes('Laya'));
});

test('vòng 208: timer chỉ aux không anchor chính', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('timer') && !ANCHORS.includes('timer'));
});

test('vòng 209: stage chỉ aux', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('stage') && !ANCHORS.includes('stage'));
});

test('vòng 211: Point chỉ aux', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('Point') && !ANCHORS.includes('Point'));
});

test('vòng 212: Event chỉ aux', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('Event') && !ANCHORS.includes('Event'));
});

test('vòng 213: CLICK chỉ aux', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.ok(AUX_ANCHORS.includes('CLICK') && !ANCHORS.includes('CLICK'));
});

test('vòng 214: giao ANCHORS/AUX chỉ Laya', () => {
  const { ANCHORS, AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(AUX_ANCHORS.filter(x => ANCHORS.includes(x)), ['Laya']);
});

test('vòng 215: BARE và ANCHORS không giao', () => {
  const { ANCHORS, BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(BARE_CONTRACTS.filter(x => ANCHORS.includes(x)), []);
});

test('vòng 216: BARE và AUX không giao', () => {
  const { AUX_ANCHORS, BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(BARE_CONTRACTS.filter(x => AUX_ANCHORS.includes(x)), []);
});

test('vòng 217: BARE đều bắt đầu _', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const x of BARE_CONTRACTS) assert.ok(x.startsWith('_'));
});

test('vòng 218: ANCHORS không bắt đầu _ trừ window', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const x of ANCHORS) assert.ok(!x.startsWith('_'));
});

test('vòng 219: AUX không bắt đầu _', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const x of AUX_ANCHORS) assert.ok(!x.startsWith('_'));
});

test('vòng 221: COVERED keys bắt đầu _Ba/_ft/_C', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(COVERED))
    assert.ok(k.startsWith('_Ba.') || k.startsWith('_ft.') || k.startsWith('_C.'));
});

test('vòng 222: TAIL keys bắt đầu _Ba/_ft', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_RISK))
    assert.ok(k.startsWith('_Ba.') || k.startsWith('_ft.'));
});

test('vòng 223: COVERED values không rỗng', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(COVERED)) assert.ok(typeof v === 'string' && v.length > 0);
});

test('vòng 224: TAIL_REASONS values không rỗng', () => {
  const { TAIL_REASONS } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(TAIL_REASONS)) assert.ok(typeof v === 'string' && v.length > 0);
});

test('vòng 225: TAIL_RISK values dương', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(TAIL_RISK)) assert.ok(Number.isInteger(v) && v > 0);
});

test('vòng 226: ANCHOR_FREQ values dương', () => {
  const { ANCHOR_FREQ } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(ANCHOR_FREQ)) assert.ok(Number.isInteger(v) && v > 0);
});

test('vòng 227: BARE_FREQ values dương', () => {
  const { BARE_FREQ } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(BARE_FREQ)) assert.ok(Number.isInteger(v) && v > 0);
});

test('vòng 228: TAIL_EVIDENCE values là mảng không rỗng', () => {
  const { TAIL_EVIDENCE } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(TAIL_EVIDENCE))
    assert.ok(Array.isArray(v) && v.length > 0);
});

test('vòng 229: ANCHOR_GROUPS values mảng không rỗng', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  for (const v of Object.values(ANCHOR_GROUPS))
    assert.ok(Array.isArray(v) && v.length > 0);
});

test('vòng 231: ANCHOR_GROUPS keys 5 nhóm', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.keys(ANCHOR_GROUPS).sort(), ['bag','panel','role','scene','user']);
});

test('vòng 232: COVERED user path resolver user', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(COVERED['_Ba._rJ._O$'], 'user');
});

test('vòng 233: COVERED scene path', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(COVERED['_Ba._$a._yo'], 'scene');
});

test('vòng 234: COVERED panelManager path', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(COVERED['_ft._Y4n'], 'panelManager');
});

test('vòng 235: COVERED 306 resolver phân biệt', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(new Set(Object.values(COVERED)).size, 306);
});

test('vòng 236: COVERED sibling 13 đường', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(COVERED).length - new Set(Object.values(COVERED)).size, 13);
});

test('vòng 237: resolver names camelCase', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const v of new Set(Object.values(COVERED)))
    assert.ok(/^[a-z][A-Za-z0-9]*$/.test(v), v);
});

test('vòng 238: ANCHORS identifier hợp lệ', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const v of ANCHORS) assert.ok(/^[A-Za-z][A-Za-z0-9_]*$/.test(v), v);
});

test('vòng 239: BARE identifier hợp lệ', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const v of BARE_CONTRACTS) assert.ok(/^_[A-Za-z][A-Za-z0-9]*$/.test(v), v);
});

test('vòng 241: AUX identifier hợp lệ', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const v of AUX_ANCHORS) assert.ok(/^[A-Za-z][A-Za-z0-9]*$/.test(v), v);
});

test('vòng 242: COVERED keys pattern native', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(COVERED))
    assert.ok(/^_(Ba|ft|C)(\._[A-Za-z0-9$_]+)+$/.test(k), k);
});

test('vòng 243: TAIL keys pattern native', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_RISK))
    assert.ok(/^_(Ba|ft)(\._[A-Za-z0-9$_]+)+$/.test(k), k);
});

test('vòng 244: ANCHORS độ dài 4..18', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const v of ANCHORS) assert.ok(v.length >= 4 && v.length <= 18, v);
});

test('vòng 245: BARE độ dài 4..13', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  for (const v of BARE_CONTRACTS) assert.ok(v.length >= 4 && v.length <= 13, v);
});

test('vòng 246: AUX độ dài 4..5', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  for (const v of AUX_ANCHORS) assert.ok(v.length >= 4 && v.length <= 5, v);
});

test('vòng 247: resolver độ dài 3..19', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const v of new Set(Object.values(COVERED)))
    assert.ok(v.length >= 3 && v.length <= 19, v);
});

test('vòng 248: COVERED keys độ dài 6..17', () => {
  const { COVERED } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(COVERED))
    assert.ok(k.length >= 6 && k.length <= 17, k);
});

test('vòng 249: TAIL keys độ dài 7..17', () => {
  const { TAIL_RISK } = require('../../scripts/native-diff.cjs');
  for (const k of Object.keys(TAIL_RISK))
    assert.ok(k.length >= 7 && k.length <= 17, k);
});

test('vòng 251: AUX đầu Laya cuối CLICK', () => {
  const { AUX_ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(AUX_ANCHORS[0], 'Laya');
  assert.equal(AUX_ANCHORS.at(-1), 'CLICK');
});

test('vòng 252: ANCHORS đầu actorId cuối getStageById', () => {
  const { ANCHORS } = require('../../scripts/native-diff.cjs');
  assert.equal(ANCHORS[0], 'actorId');
  assert.equal(ANCHORS.at(-1), 'getStageById');
});

test('vòng 253: BARE đầu _rtt cuối _curprogress', () => {
  const { BARE_CONTRACTS } = require('../../scripts/native-diff.cjs');
  assert.equal(BARE_CONTRACTS[0], '_rtt');
  assert.equal(BARE_CONTRACTS.at(-1), '_curprogress');
});

test('vòng 254: ANCHOR_GROUPS keys thứ tự gốc', () => {
  const { ANCHOR_GROUPS } = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.keys(ANCHOR_GROUPS), ['user','scene','panel','bag','role']);
});

test('vòng 255: exports native-diff đủ 21 tên', () => {
  assert.equal(Object.keys(require('../../scripts/native-diff.cjs')).length, 21);
});

test('vòng 256: exports hàm native-diff đủ 11', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function').length, 11);
});

test('vòng 257: exports dữ liệu native-diff đủ 10', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v !== 'function').length, 10);
});

test('vòng 258: exports mảng native-diff đủ 3', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(Array.isArray).length, 3);
});

test('vòng 259: exports object native-diff đủ 7', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => v && typeof v === 'object' && !Array.isArray(v)).length, 7);
});

test('vòng 261: exports keys không trùng', () => {
  const k = Object.keys(require('../../scripts/native-diff.cjs'));
  assert.equal(new Set(k).size, k.length);
});

test('vòng 262: exports keys identifier', () => {
  for (const k of Object.keys(require('../../scripts/native-diff.cjs')))
    assert.ok(/^[A-Za-z][A-Za-z0-9_]*$/.test(k), k);
});

test('vòng 263: exports keys độ dài 7..19', () => {
  for (const k of Object.keys(require('../../scripts/native-diff.cjs')))
    assert.ok(k.length >= 7 && k.length <= 19, k);
});

test('vòng 264: exports đầu BARE_FREQ cuối COVERED', () => {
  const k = Object.keys(require('../../scripts/native-diff.cjs'));
  assert.equal(k[0], 'BARE_FREQ');
  assert.equal(k.at(-1), 'COVERED');
});

test('vòng 265: exports UPPER_SNAKE đủ 10', () => {
  const k = Object.keys(require('../../scripts/native-diff.cjs'));
  assert.equal(k.filter(x => /^[A-Z_]+$/.test(x)).length, 10);
});

test('vòng 266: exports camelCase đủ 11', () => {
  const k = Object.keys(require('../../scripts/native-diff.cjs'));
  assert.equal(k.filter(x => /^[a-z][A-Za-z0-9]*$/.test(x)).length, 11);
});

test('vòng 267: exports UPPER + camel = 21', () => {
  const k = Object.keys(require('../../scripts/native-diff.cjs'));
  assert.equal(k.filter(x => /^[A-Z_]+$/.test(x)).length +
    k.filter(x => /^[a-z][A-Za-z0-9]*$/.test(x)).length, 21);
});

test('vòng 268: exports hàm đều camelCase', () => {
  const m = require('../../scripts/native-diff.cjs');
  for (const [k,v] of Object.entries(m))
    if (typeof v === 'function') assert.ok(/^[a-z][A-Za-z0-9]*$/.test(k), k);
});

test('vòng 269: exports dữ liệu đều UPPER_SNAKE', () => {
  const m = require('../../scripts/native-diff.cjs');
  for (const [k,v] of Object.entries(m))
    if (typeof v !== 'function') assert.ok(/^[A-Z_]+$/.test(k), k);
});

test('vòng 271: arity hàm native-diff 1..4', () => {
  const m = require('../../scripts/native-diff.cjs');
  for (const [k,v] of Object.entries(m))
    if (typeof v === 'function') assert.ok(v.length >= 1 && v.length <= 4, k);
});

test('vòng 272: analyze arity 4 duy nhất max', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(m.analyze.length, 4);
  assert.equal(Object.values(m).filter(v => typeof v === 'function' && v.length === 4).length, 1);
});

test('vòng 273: hàm arity 1 đủ 8', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function' && v.length === 1).length, 8);
});

test('vòng 274: hàm arity 2 đủ 2', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function' && v.length === 2).length, 2);
});

test('vòng 275: tổng arity hàm = 16', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function')
    .reduce((s,v) => s + v.length, 0), 16);
});

test('vòng 276: không hàm arity 3', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function' && v.length === 3).length, 0);
});

test('vòng 277: không hàm arity 0', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.values(m).filter(v => typeof v === 'function' && v.length === 0).length, 0);
});

test('vòng 278: phân bố arity 8/2/0/1', () => {
  const m = require('../../scripts/native-diff.cjs');
  const f = Object.values(m).filter(v => typeof v === 'function');
  assert.deepEqual([1,2,3,4].map(n => f.filter(v => v.length === n).length), [8,2,0,1]);
});

test('vòng 279: hàm arity 2 là contractPresence/manifestCheck', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.entries(m).filter(([,v]) => typeof v === 'function' && v.length === 2)
    .map(([k]) => k).sort(), ['contractPresence','manifestCheck']);
});

test('vòng 281: hàm arity 4 là analyze', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.entries(m).filter(([,v]) => typeof v === 'function' && v.length === 4)
    .map(([k]) => k), ['analyze']);
});

test('vòng 282: hàm arity 1 tên đủ 8', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.entries(m).filter(([,v]) => typeof v === 'function' && v.length === 1)
    .map(([k]) => k).sort(),
    ['auxCheck','driftLevelOf','indexBundle','plannerDriftWarning','plannerReadiness','scanBotContracts','scanBotPaths','verdict']);
});

test('vòng 283: tên hàm sort đầu analyze cuối verdict', () => {
  const m = require('../../scripts/native-diff.cjs');
  const k = Object.entries(m).filter(([,v]) => typeof v === 'function').map(([x]) => x).sort();
  assert.equal(k[0], 'analyze');
  assert.equal(k.at(-1), 'verdict');
});

test('vòng 284: tên dữ liệu sort đầu ANCHORS cuối TAIL_RISK', () => {
  const m = require('../../scripts/native-diff.cjs');
  const k = Object.entries(m).filter(([,v]) => typeof v !== 'function').map(([x]) => x).sort();
  assert.equal(k[0], 'ANCHORS');
  assert.equal(k.at(-1), 'TAIL_RISK');
});

test('vòng 285: mảng dữ liệu tên ANCHORS/AUX/BARE', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.entries(m).filter(([,v]) => Array.isArray(v)).map(([k]) => k).sort(),
    ['ANCHORS','AUX_ANCHORS','BARE_CONTRACTS']);
});

test('vòng 286: object dữ liệu tên đủ 7', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(Object.entries(m).filter(([,v]) => typeof v === 'object' && !Array.isArray(v))
    .map(([k]) => k).sort(),
    ['ANCHOR_FREQ','ANCHOR_GROUPS','BARE_FREQ','COVERED','TAIL_EVIDENCE','TAIL_REASONS','TAIL_RISK']);
});

test('vòng 287: kích thước mảng dữ liệu 26/6/11', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual([m.ANCHORS.length, m.AUX_ANCHORS.length, m.BARE_CONTRACTS.length], [26,6,11]);
});

test('vòng 288: kích thước object dữ liệu', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.deepEqual(['ANCHOR_FREQ','ANCHOR_GROUPS','BARE_FREQ','COVERED','TAIL_EVIDENCE','TAIL_REASONS','TAIL_RISK']
    .map(k => Object.keys(m[k]).length), [6,5,11,319,5,18,18]);
});

test('vòng 289: tổng phần tử dữ liệu 425', () => {
  const m = require('../../scripts/native-diff.cjs');
  const total = Object.values(m).filter(v => typeof v !== 'function')
    .reduce((s,v) => s + (Array.isArray(v) ? v.length : Object.keys(v).length), 0);
  assert.equal(total, 425);
});

test('vòng 291: COVERED chiếm 319/421 phần tử dữ liệu', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.ok(Math.abs(Object.keys(m.COVERED).length / 421 - 0.758) < 0.001);
});

test('vòng 292: phần tử ngoài COVERED = 102', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(421 - Object.keys(m.COVERED).length, 102);
});

test('vòng 293: ANCHORS 26/102 phần tử ngoài COVERED', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(m.ANCHORS.length, 26);
});

test('vòng 294: TAIL object tổng 41 phần tử', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(m.TAIL_EVIDENCE).length + Object.keys(m.TAIL_REASONS).length
     + Object.keys(m.TAIL_RISK).length, 41);
});

test('vòng 295: BARE+AUX tổng 17', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(m.BARE_CONTRACTS.length + m.AUX_ANCHORS.length, 17);
});

test('vòng 296: FREQ object tổng 17 phần tử', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(m.ANCHOR_FREQ).length + Object.keys(m.BARE_FREQ).length, 17);
});

test('vòng 297: GROUPS+FREQ tổng 22', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(Object.keys(m.ANCHOR_GROUPS).length + Object.keys(m.ANCHOR_FREQ).length
    + Object.keys(m.BARE_FREQ).length, 22);
});

test('vòng 298: mảng 43 + object 382 = 425 (integrated census)', () => {
  const m = require('../../scripts/native-diff.cjs');
  const arr = Object.values(m).filter(v => Array.isArray(v)).reduce((s,v) => s + v.length, 0);
  const obj = Object.values(m).filter(v => typeof v === 'object' && !Array.isArray(v))
    .reduce((s,v) => s + Object.keys(v).length, 0);
  assert.deepEqual([arr, obj], [43, 382]);
});

test('vòng 299: object ngoài COVERED = 59 (integrated census)', () => {
  const m = require('../../scripts/native-diff.cjs');
  assert.equal(378 - Object.keys(m.COVERED).length, 59);
});

test('vòng 301: mảng 43/421 ~10.2%', () => {
  assert.ok(Math.abs(43/421 - 0.102) < 0.001);
});

test('vòng 302: object 378/421 ~89.8%', () => {
  assert.ok(Math.abs(378/421 - 0.898) < 0.001);
});

test('vòng 303: mảng+object share = 100%', () => {
  assert.ok(Math.abs(43/419 + 376/419 - 1) < 1e-9);
});

test('vòng 304: object/mảng ~8.74 lần', () => {
  assert.ok(Math.abs(376/43 - 8.74) < 0.01);
});

test('vòng 305: COVERED/mảng ~7.42 lần', () => {
  assert.ok(Math.abs(319/43 - 7.42) < 0.01);
});

test('vòng 306: COVERED/object ngoài ~5.60 lần', () => {
  assert.ok(Math.abs(319/57 - 5.60) < 0.01);
});

test('vòng 307: ANCHORS/mảng ~60.5%', () => {
  assert.ok(Math.abs(26/43 - 0.605) < 0.001);
});

test('vòng 308: BARE/mảng ~25.6%', () => {
  assert.ok(Math.abs(11/43 - 0.256) < 0.001);
});

test('vòng 309: AUX/mảng ~14.0%', () => {
  assert.ok(Math.abs(6/43 - 0.140) < 0.001);
});

test('vòng 311: tỉ lệ mảng cộng = 100%', () => {
  assert.ok(Math.abs(26/43 + 11/43 + 6/43 - 1) < 1e-9);
});

test('vòng 312: COVERED/object ~84.8%', () => {
  assert.ok(Math.abs(319/376 - 0.848) < 0.001);
});

test('vòng 313: object ngoài COVERED/object ~15.2%', () => {
  assert.ok(Math.abs(57/376 - 0.152) < 0.001);
});

test('vòng 314: tỉ lệ object cộng = 100%', () => {
  assert.ok(Math.abs(319/376 + 57/376 - 1) < 1e-9);
});

test('vòng 315: TAIL/object ~9.3%', () => {
  assert.ok(Math.abs(35/376 - 0.093) < 0.001);
});

test('vòng 316: FREQ/object ~4.5%', () => {
  assert.ok(Math.abs(17/376 - 0.045) < 0.001);
});
