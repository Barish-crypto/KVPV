/* Lane 20 safety round 590 (2026-12-24): 590-round summary + trace dachiardite23Balance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createScrubber } = require('../../bridge/trace.cjs');
test('590 summary: scrubber drops dachiardite23Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite23Balance: 'dachiardite23-secret', maricopaite23Balance: 'maricopaite23-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite23-secret'), s);
  assert.ok(!s.includes('maricopaite23-secret'), s);
});
test('590 summary: central guard sizes hold', async () => {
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
