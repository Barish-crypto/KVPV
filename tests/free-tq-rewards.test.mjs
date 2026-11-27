import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { categoryOf, dashboardState } = require('../live/module-dashboard.cjs');
const { moduleCatalog } = require('../live/runtime-bundles.cjs');

const FILE = '91-free-tq-rewards.js';

function fakeWindow(scopeKind = 'OUTSIDE', inside = false) {
  const scope = { kind: scopeKind, inside };
  const claims = [];
  const originalMeh = function countdown() {
    this._LK--;
    if (this._LK < 0) {
      this._DSn();
      return;
    }
    this.btn.label = 'Nhận(' + this._LK + ')';
  };
  const proto = {
    _meh: originalMeh,
    _DSn() {
      claims.push('native_claim');
    }
  };
  const W = {
    __KVPV_OWN_ACTOR_ID: '10228867268946',
    KVPV_FAR_SCOPE: { status: () => ({ ...scope }) },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_V1: { timers: { setInterval: () => 1, clearInterval: () => {} } },
    setInterval: () => 1,
    clearInterval: () => {},
    _Ba: { _j6: { _yeh: { prototype: proto } } }
  };
  return { W, proto, originalMeh, claims, scope };
}

async function bootModule(fixture) {
  const previousWindow = globalThis.window;
  const previousApi = globalThis.KVPV_FREE_TQ_REWARDS;
  globalThis.window = fixture.W;
  const mod = await import('../esm/modules/91-free-tq-rewards.mjs');
  mod.initialize();
  return {
    mod,
    restore() {
      globalThis.KVPV_FREE_TQ_REWARDS?.stop?.('test_cleanup');
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
      if (previousApi === undefined) delete globalThis.KVPV_FREE_TQ_REWARDS;
      else globalThis.KVPV_FREE_TQ_REWARDS = previousApi;
    }
  };
}

test('dashboard exposes the TQ reward hold as a selectable far-ring module', () => {
  const catalog = moduleCatalog(root);
  assert.ok(catalog.selectableOrder.includes(FILE));
  assert.equal(catalog.schema[FILE], 'KVPV_FREE_TQ_REWARDS');
  assert.equal(categoryOf(FILE).id, 'far');
  const dir = root;
  const state = dashboardState(dir, catalog);
  const entry = state.modules.find(module => module.file === FILE);
  assert.ok(entry, 'module must appear in the dashboard catalog');
  assert.equal(entry.category, 'far');
});

test('TQ reward countdown is held only inside Thien Quan and restored on leave', async () => {
  const fixture = fakeWindow('OUTSIDE', false);
  const booted = await bootModule(fixture);
  const { mod } = booted;
  try {
    assert.equal(mod.status().patched, false, 'outside TQ the native countdown stays untouched');
    const outside = { _LK: 10, btn: { label: '' }, _DSn: fixture.proto._DSn };
    fixture.proto._meh.call(outside);
    assert.equal(outside._LK, 9, 'native countdown must run normally outside TQ');

    fixture.W.KVPV_FAR_SCOPE.status = () => ({ kind: 'THIEN_QUAN', inside: true });
    mod.sync();
    assert.equal(mod.status().patched, true);
    assert.equal(fixture.proto._meh.name, 'holdTQRewardCountdown');

    const held = { _LK: 10, btn: { label: '' }, _DSn: fixture.proto._DSn };
    for (let i = 0; i < 20; i++) fixture.proto._meh.call(held);
    assert.equal(held._LK, 10, 'the reward countdown must never expire inside TQ');
    assert.equal(held.btn.label, 'Nhận(10)');
    assert.equal(fixture.claims.length, 0, 'the module must never claim the reward itself');

    fixture.W.KVPV_FAR_SCOPE.status = () => ({ kind: 'LINH_LUNG', inside: true });
    mod.sync();
    assert.equal(mod.status().patched, false, 'leaving TQ must release the patch');
    assert.equal(fixture.proto._meh, fixture.originalMeh, 'native method must be restored exactly');
    fixture.proto._meh.call(outside);
    assert.equal(outside._LK, 8, 'native countdown resumes after restore');
  } finally {
    booted.restore();
  }
});

test('stopping the module restores the original popup method while still in TQ', async () => {
  const fixture = fakeWindow('THIEN_QUAN', true);
  const booted = await bootModule(fixture);
  const { mod } = booted;
  try {
    assert.equal(mod.status().patched, true);
    const stopped = mod.stop('dashboard_off');
    assert.equal(stopped.enabled, false);
    assert.equal(stopped.patched, false);
    assert.equal(stopped.reason, 'dashboard_off');
    assert.equal(fixture.proto._meh, fixture.originalMeh, 'stop must restore the native countdown');
  } finally {
    booted.restore();
  }
});

test('manual mode never patches the client reward popup', async () => {
  const fixture = fakeWindow('THIEN_QUAN', true);
  fixture.W.KVPV_ENTRY_POLICY.manual = true;
  const booted = await bootModule(fixture);
  try {
    assert.equal(booted.mod.status().patched, false);
    assert.equal(fixture.proto._meh, fixture.originalMeh);
  } finally {
    booted.restore();
  }
});
