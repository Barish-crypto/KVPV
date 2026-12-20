import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { analyze, scanBotPaths } = require('../../scripts/native-diff.cjs');
const modulesDir = new URL('../../esm/modules/', import.meta.url).pathname;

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

test('native-diff: quét bot thật khớp manifest 334 đường / 3131 lượt', () => {
  const bot = scanBotPaths(modulesDir);
  assert.equal(bot.size, 334);
  assert.equal([...bot.values()].reduce((a, b) => a + b, 0), 3131);
});

test('native-diff CLI: --fail-on-missing thoát 1 khi có đường gãy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kvpv-native-diff-'));
  const bundle = join(dir, 'bundle.bin');
  writeFileSync(bundle, 'var x=1;');
  let code = 0;
  try {
    execFileSync(process.execPath,
      [new URL('../../scripts/native-diff.cjs', import.meta.url).pathname, bundle, '--fail-on-missing'],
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
