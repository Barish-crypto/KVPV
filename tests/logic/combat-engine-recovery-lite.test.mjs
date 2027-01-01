import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
test('09 tick recovery probe lite, no dead keeper phase check', () => {
  const s = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
  // Recovery probe owner removed (r=null); the skill-package running
  // probe still goes through statusLite, never a full status() call.
  assert.ok(s.includes('const recoveryStatus=()=>{const r=null;return r?.statusLite?.()??r?.status?.(false);};'));
  assert.ok(s.includes('(p?.statusLite?.()??p?.status?.(false))?.running===true'));
  assert.ok(!s.includes("__getKVPV7()?.status?.()?.phase==='RETREAT'"));
});
test('keeper recovery probe lite', () => {
  const s = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
  assert.ok(s.includes('W.KVPV_SKILL_PACKAGE_PLAYER?.statusLite?.()??W.KVPV_SKILL_PACKAGE_PLAYER?.status?.()'));
  assert.ok(s.includes('function statusLite(){'));
});
test('far-scope/parallel probes lite', () => {
  assert.ok(readFileSync(new URL('../../esm/modules/00-far-scope.mjs', import.meta.url), 'utf8').includes('statusLite'));
  assert.ok(readFileSync(new URL('../../esm/modules/01-parallel-actions.mjs', import.meta.url), 'utf8').includes('statusLite'));
});
test('V866/MODE probes lite', () => {
  // 04-engine (soloFallbackReason producer) removed; 01 still reads the
  // director's soloIdleReason optionally, and no module produces it now.
  assert.ok(!existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), '04-engine removed');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  assert.ok(readFileSync(new URL('../../esm/modules/01-quest-priority.mjs', import.meta.url), 'utf8')
    .includes('director?.soloIdleReason'), '01 consumes soloIdleReason via lite director probe');
  const mods = readdirSync(new URL('../../esm/modules/', import.meta.url)).filter(f => f.endsWith('.mjs'));
  assert.ok(!mods.some(f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8')
    .includes('soloFallbackReason')), 'soloFallbackReason producer removed with 04');
  assert.ok(readFileSync(new URL('../../esm/modules/02-scene.mjs', import.meta.url), 'utf8').includes('pendingTianQuanMode'));
});
