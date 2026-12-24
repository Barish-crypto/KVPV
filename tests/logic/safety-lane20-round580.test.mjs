/* Lane 20 safety round 580 (2026-12-24): 580-round summary + trace barrerite22Balance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createScrubber } = require('../../bridge/trace.cjs');
test('580 summary: scrubber drops barrerite22Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite22Balance: 'barrerite22-secret', dachiardite22Balance: 'dachiardite22-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite22-secret'), s);
  assert.ok(!s.includes('dachiardite22-secret'), s);
});
test('580 summary: central guard sizes hold', async () => {
  globalThis.window = globalThis;
  const m = await import('../../esm/modules/02-scene.mjs');
  m.initialize?.();
  try {
    const st = globalThis.KVPV_NO_TOUCH_SCENE?.status?.();
    assert.ok(st, 'status missing');
    assert.equal(st.guardSizes?.purchase, 56);
    assert.equal(st.guardSizes?.destructive, 65);
    assert.equal(st.guardSizes?.auction, 3);
  } finally {
    if (globalThis.__KVPV_NO_TOUCH_TIMER) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  }
});
