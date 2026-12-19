import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/00-native-adapter.mjs', import.meta.url), 'utf8');
const layers = JSON.parse(readFileSync(new URL('../../docs/module-layers.json', import.meta.url), 'utf8'));
test('native adapter covers the four hot paths with shape-checked fallbacks', () => {
  for (const p of ['_Ba?._rJ?._O$?.ins','_Ba?._$a?._yo?.ins','_ft?._Y4n?.ins','window_WinMgr','_rtt','_wet','looksUser','looksScene','looksPanel'])
    assert.ok(src.includes(p), p);
  assert.ok(layers.layers['L1-core'].modules.includes('00-native-adapter.mjs'));
});
test('hot callers route through the adapter with direct-path fallback', () => {
  for (const f of ['43-context-brain','08-range-evidence','50-companion-combat','22-confirm-popups']) {
    const s = readFileSync(new URL(`../../esm/modules/${f}.mjs`, import.meta.url), 'utf8');
    assert.match(s, /KVPV_NATIVE\?\.(user|scene|panelManager)\(\)\?\?/, f);
  }
});
