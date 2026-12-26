import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('09 tick recovery probe lite, no dead keeper phase check', () => {
  const s = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
  assert.ok(s.includes('const r=__getKVPV6();return r?.statusLite?.()'));
  assert.ok(!s.includes("__getKVPV7()?.status?.()?.phase==='RETREAT'"));
});
test('keeper recovery probe lite', () => {
  const s = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
  assert.ok(s.includes('__getKVPV4()?.statusLite?.()'));
});
test('far-scope/parallel probes lite', () => {
  assert.ok(readFileSync(new URL('../../esm/modules/00-far-scope.mjs', import.meta.url), 'utf8').includes('statusLite'));
  assert.ok(readFileSync(new URL('../../esm/modules/01-parallel-actions.mjs', import.meta.url), 'utf8').includes('statusLite'));
});
test('V866/MODE probes lite', () => {
  assert.ok(readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8').includes('soloIdleReason:S.soloFallbackReason'));
  assert.ok(readFileSync(new URL('../../esm/modules/02-scene.mjs', import.meta.url), 'utf8').includes('pendingTianQuanMode'));
});
