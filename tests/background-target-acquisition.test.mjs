import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('default-map target acquisition runs in background tabs', () => {
  // The old gate `W.document?.hidden!==true` made the module stop acquiring
  // new monsters as soon as the game tab lost focus.
  assert.ok(!source.includes('W.document?.hidden!==true&&Date.now()-S.lastNormalMapSearch'),
    'hidden-tab gate must be gone from normal-map target search');
  assert.ok(source.includes('!(W.document?.hidden===true&&__getKVPV0()?.config?.pauseWhenHidden===true)&&\n         Date.now()-S.lastNormalMapSearch>=800'),
    'target search must only be suppressed by the explicit pauseWhenHidden policy');
});

test('road force path respects pauseWhenHidden instead of unconditional hidden gate', () => {
  assert.ok(!source.includes("if(W.document?.hidden===true||W._Ba?._rJ?._O$?.ins?.isDead===true){\n        release();S.reason='road_paused';return;}"));
  assert.ok(source.includes("(W.document?.hidden===true&&__getKVPV0()?.config?.pauseWhenHidden===true))"));
});

test('manual UI and death gates remain intact', () => {
  assert.ok(source.includes('Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)'));
  assert.ok(source.includes("W._Ba?._rJ?._O$?.ins?.isDead===true"));
  assert.ok(source.includes('__getKVPV3()?.priority?.()'));
});

test('pauseWhenHidden default stays false in account policy', () => {
  const policy = fs.readFileSync(path.join(root, 'esm/modules/00-account-policy.mjs'), 'utf8');
  assert.ok(policy.includes('config={pauseWhenHidden:false,backgroundTickMs:1,unfocusedTickMs:1}'));
});
