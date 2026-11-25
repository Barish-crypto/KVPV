import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize as initPacing } from '../esm/modules/00-skill-pacing.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function installGlobals() {
  const w = { setInterval() { return {}; }, clearInterval() {}, setTimeout, clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    KVPV_SKILL_CATALOG: { isActive: id => Number(id) === 1008, isBasic: id => Number(id) >= 8001 && Number(id) <= 8005 } };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  return w;
}

test('rare-TH policy needs both a basic streak and a wall-clock gap', () => {
  const w = installGlobals();
  initPacing();
  const policy = w.KVPV_TH_POLICY;
  const status = policy.status();
  assert.equal(status.enabled, true);
  assert.equal(status.minGapMs, 3000);
  assert.equal(status.basicStreak, 8);

  const realNow = Date.now;
  let clock = 1000000;
  Date.now = () => clock;
  try {
    policy.record(1008); // anchor lastThAt to this clock
    assert.equal(policy.allow(), false, 'fresh session must not open with TH');
    for (let i = 0; i < 7; i++) policy.record(8001 + (i % 5));
    assert.equal(policy.allow(), false, '7 basics are not enough');
    policy.record(8005);
    assert.equal(policy.allow(), false, 'streak alone is not enough while 3s gap is open');
    clock += 3000;
    assert.equal(policy.allow(), true);
    policy.record(1008);
    assert.equal(policy.status().thCasts, 2);
    assert.equal(policy.status().basicSinceTh, 0);
    clock += 3000;
    assert.equal(policy.allow(), false, 'gap alone is not enough after a TH');
  } finally {
    Date.now = realNow;
  }
});

test('tower maps open Tuyệt Học faster without changing the base policy', () => {
  const w = installGlobals();
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG' }) };
  initPacing();
  const policy = w.KVPV_TH_POLICY;
  const status = policy.status();
  assert.equal(status.minGapMs, 1200);
  assert.equal(status.basicStreak, 4);
  assert.equal(status.baseMinGapMs, 3000, 'other maps must keep the 3s gap');
  assert.equal(status.baseBasicStreak, 8, 'other maps must keep the 8-basic streak');
  assert.deepEqual(status.tower, { minGapMs: 1200, basicStreak: 4 });
  const tuned = policy.configure({ tower: { minGapMs: 1000, basicStreak: 3 } });
  assert.equal(tuned.minGapMs, 1000);
  assert.equal(tuned.basicStreak, 3);
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'OUTSIDE' }) };
  assert.equal(policy.status().minGapMs, 3000);
});

test('policy is configurable and can be turned off for the old behaviour', () => {
  const w = installGlobals();
  initPacing();
  const policy = w.KVPV_TH_POLICY;
  assert.throws(() => policy.configure({ minGapMs: -1 }), /minGapMs/);
  assert.throws(() => policy.configure({ basicStreak: 0 }), /basicStreak/);
  assert.equal(policy.configure({ enabled: false }).allowed, true);
  assert.equal(policy.allow(), true);
  policy.record(8001);
  const reset = policy.configure({ enabled: true, minGapMs: 0, basicStreak: 1 });
  assert.equal(reset.minGapMs, 0);
  assert.equal(reset.basicStreak, 1);
  assert.equal(reset.allowed, true);
});

test('every combat controller honours the shared rare-TH gate', () => {
  const observer = read('esm/modules/00-skill-async-observer.mjs');
  assert.match(observer, /KVPV_TH_POLICY\?\.record\?\.\(Number\(skillId\)\)/);
  const sweep = read('esm/modules/08-range-evidence.mjs');
  assert.match(sweep, /cadence:8/);
  // Burst does not get a free pass any more: inside a burst window the house rule
  // is replaced by the wall-clock burstThGapMs floor, never by "no gap at all".
  assert.match(sweep, /thAllowed=burstActive\?burstThReady:\(!thPolicy\|\|thPolicy\.allow\?\.\(now\)===true\)/);
  assert.match(sweep, /const burstThReady=!burstActive\|\|now-Number\(burstState\.lastThAt\|\|0\)>=comboPolicy\.burstThGapMs;/);
  assert.match(sweep, /KVPV_TH_POLICY\?\.record\?\.\(Number\(id\)\)/);
  for (const file of [
    'esm/modules/77-strongest-team-pvp.mjs',
    'esm/modules/78-tula-pvp.mjs',
    'esm/modules/80-tienma-quyetchien-pvp.mjs',
    'esm/modules/81-tranh-ba-tu-phuong-pvp.mjs'
  ]) {
    const source = read(file);
    assert.match(source, /KVPV_TH_POLICY\?\.allow/, `${file} must gate TH`);
    assert.match(source, /basic\.length\?basic:th/, `${file} must prefer basics when TH is withheld`);
  }
});
