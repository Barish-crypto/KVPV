import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const source = read('esm/modules/19-account-features.mjs');
const planSource = source.slice(source.indexOf('function plan(s=snapshot()){'), source.indexOf('__esmLocal221=plan;'));

// The escort planner is an inner function, so it is lifted with `new Function`
// and given only the state it reads. That keeps the x2 gate testable without
// booting the whole account-features bundle.
function buildPlan(overrides = {}) {
  const S = { running: true, pending: null, blocked: null, lastAction: 0, sentStart: 0, sentClaim: 0, sentAssist: 0 };
  const C = {
    enabled: true, autoStart: true, autoClaim: true, onlyDouble: true,
    minActionGapMs: 1200, maxActionsPerSession: 10
  };
  const W = { __KVPV_UNIVERSAL_HALTED: false };
  const factory = new Function('actor', 'MAIN', 'S', 'C', 'W', 'now', 'legacyPending', 'assistTarget', 'snapshot',
    `${planSource}\nreturn plan;`);
  const plan = factory(
    overrides.actor || (() => 'MAIN1'),
    'MAIN1',
    S,
    overrides.C || C,
    W,
    overrides.now || (() => 100000),
    overrides.legacyPending || (() => false),
    overrides.assistTarget || (() => null),
    overrides.snapshot || (() => ({}))
  );
  return { plan, S, C };
}

function escortSnapshot(patch = {}) {
  return { modelReady: true, apiReady: true, state: 0, left: 3, used: 0, max: 3, fairy: 5, isDouble: true, signature: '0|0|5|0', ...patch };
}

test('fairy escort only spends an attempt inside the x2 window', () => {
  const { plan } = buildPlan();
  const withoutDouble = plan(escortSnapshot({ isDouble: false }));
  assert.equal(withoutDouble.action, 'wait', 'no x2 means no escort attempt is spent');
  assert.equal(withoutDouble.reason, 'Dang cho Ho Tong x2');

  const withDouble = plan(escortSnapshot({ isDouble: true }));
  assert.equal(withDouble.action, 'start');
  assert.equal(withDouble.ready, true);
});

test('escort x2 gate is on by default and reads server-owned flags only', () => {
  assert.match(source, /const C=\{enabled:true,autoStart:true,autoClaim:true,onlyDouble:true,/,
    'onlyDouble must default to true so attempts wait for x2');
  assert.ok(!/onlyDouble:false/.test(source), 'no default may disable the x2 gate');
  // The flag must come from the server model or the scene state, never from a
  // guessed clock window that could spend attempts outside the real event.
  assert.match(source, /const isDouble=doubleRaw===true\|\|doubleRaw===1\|\|doubleRaw==='1'\|\|sceneDouble;/);
  assert.match(source, /getCpSceneStateByType\?\.\(23\)\?\.\[2\]\)===2/);
  // The claim path must stay independent of x2: rewards are collected whenever
  // the server reports state 2.
  const { plan } = buildPlan();
  const claim = plan(escortSnapshot({ state: 2, isDouble: false }));
  assert.equal(claim.action, 'claim', 'claiming the reward never waits for x2');
});
