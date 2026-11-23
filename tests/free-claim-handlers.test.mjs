import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const red = read('esm/modules/01-red-dot-module.mjs');
const runnerSource = red.slice(red.indexOf('function runFreeClaim(name)'), red.indexOf("freeClaimSpecs.set('demonTower'"));

function buildRunner(overrides = {}) {
  const state = {
    enabled: true,
    claim: { pending: null, blocked: null, lastSend: 0, blocking: false, reason: 'waiting', claimed: 0 }
  };
  const specs = new Map();
  const api = { isActive: overrides.isActive || (() => true) };
  const W = { __KVPV_USER_UI_UNTIL: 0, _v: { ins: { send: () => true } } };
  const clock = { now: overrides.now || (() => 1_000_000) };
  const factory = new Function('S', 'freeClaimSpecs', 'api', 'owned', 'svipContext', '__getKVPV2', 'W', 'Date', '__captureESMFunction',
    `${runnerSource}\nreturn runFreeClaim;`);
  const run = factory(state, specs, api, () => true, () => true, () => null, W, clock, fn => fn);
  return { state, specs, run, clock, W };
}

test('free claim runner sends one narrow claim and acknowledges by state change', () => {
  const ctx = buildRunner();
  let sent = 0;
  ctx.specs.set('claim', {
    reds: [1052],
    snapshot: () => 'state:' + sent,
    state: () => ({ ready: true, key: 'level:1', snapshot: 'state:' + sent, send: () => { sent++; return true; } })
  });
  ctx.run('claim');
  assert.equal(sent, 1, 'one RPC per dispatch');
  assert.ok(ctx.state.claim.pending, 'pending lock must be set before send');
  assert.equal(ctx.state.claim.blocking, true);
  sent++;
  ctx.run('claim');
  assert.equal(sent, 2, 'no second send before ACK');
  assert.equal(ctx.state.claim.pending, null, 'state change acknowledges the claim');
  assert.equal(ctx.state.claim.claimed, 1);
  assert.equal(ctx.state.claim.reason, 'server_acknowledged_claim');
});

test('free claim ACK timeout locks the same state instead of resending forever', () => {
  let now = 1_000_000;
  const ctx = buildRunner({ now: () => now });
  let sent = 0;
  ctx.specs.set('claim', {
    reds: [875],
    snapshot: () => 'same',
    state: () => ({ ready: true, key: 'level:1', snapshot: 'same', send: () => { sent++; return true; } })
  });
  ctx.run('claim');
  assert.equal(sent, 1);
  now += 31_000;
  ctx.run('claim');
  assert.equal(ctx.state.claim.pending, null);
  assert.equal(ctx.state.claim.blocked?.before, 'same');
  assert.match(ctx.state.claim.reason, /ack_timeout_no_retry/);
  ctx.run('claim');
  assert.equal(sent, 1, 'same state must not be resent after timeout');
});

test('all verified free claim RPCs are registered without paid or ad paths', () => {
  for (const name of ['demonTower', 'login7Day', 'moneyTree', 'weeklyActivity', 'skyTower',
    'festivalTask', 'passGift', 'parkour', 'nodeReward', 'currentType']) {
    assert.ok(red.includes(`freeClaimSpecs.set('${name}'`), 'missing spec ' + name);
    assert.ok(red.includes(`${name}: { name:`), 'missing catalog label ' + name);
  }
  for (const opcode of ['TbEW', 'TqKP', 'Trwf', 'TmGG', 'TMUT', 'TuNU', 'TafP', 'TuNm',
    'Tznq', 'TXhU', 'TzbR', 'Tmee', 'Tqjm']) {
    assert.ok(red.includes(opcode), 'missing raw opcode ' + opcode);
  }
  const claimArea = red.slice(red.indexOf('const freeClaimSpecs = new Map()'), red.indexOf('const freeClaimLabels = {'));
  for (const banned of ['payRewardRun', 'showVideo', 'buy', 'Tucc', 'TBhc']) {
    assert.ok(!claimArea.includes(banned), 'paid/ad path leaked into free claims: ' + banned);
  }
  assert.ok(red.includes("[1052, { name: 'Tháp Ma – Nhận thưởng tầng'"));
  assert.ok(red.includes('for (const [id, name] of freeClaimRed)'));
});

test('client mismatches use scene-type scope, red-dot aware fusion, full award args, and silent entry check', () => {
  const crystal = read('esm/modules/84-basic310-universal.mjs');
  assert.ok(crystal.includes("Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7])===CRYSTAL_SCENE"));
  assert.ok(!crystal.includes('id===CRYSTAL_MAP&&'));
  assert.ok(read('esm/modules/01-red-dot-module.mjs').includes('getAnmlFusions?.(850)'));
  assert.ok(read('esm/modules/03-daily-core.mjs').includes('b.getAnmlFusions(850)'));
  const engine = read('esm/modules/04-engine.mjs');
  assert.ok(engine.includes('b.getAnmlFusions(850)') && engine.includes('b?.getAnmlFusions?.(850)'));
  assert.ok(engine.includes('getBuildProduceAward([id],buildRewardItems(id))'));
  assert.ok(engine.includes('checkEnterScene(2171,false)'));
  assert.ok(read('esm/modules/74-tien-ton-native-auto.mjs').includes('checkEnterScene(2171,false)'));
  const redModule = read('esm/modules/01-red-dot-module.mjs');
  assert.ok(redModule.includes('getBuildProduceAward([id], xianfuRewardItems(id))'));
  assert.ok(redModule.includes('W._ft?._Jdt?.ins?.getCfgByIdAndLv?.'));
});

test('every assigned ESM local slot is declared', () => {
  const modulesDir = path.join(root, 'esm/modules');
  for (const file of fs.readdirSync(modulesDir).filter(name => name.endsWith('.mjs'))) {
    const source = fs.readFileSync(path.join(modulesDir, file), 'utf8');
    const assigned = new Set([...source.matchAll(/__esmLocal(\d+)\s*=(?!=)/g)].map(match => match[1]));
    const declared = new Set([...source.matchAll(/let\s+__esmLocal(\d+);/g)].map(match => match[1]));
    const missing = [...assigned].filter(slot => !declared.has(slot));
    assert.deepEqual(missing, [], `${file} assigns undeclared slots: ${missing.join(', ')}`);
  }
});
