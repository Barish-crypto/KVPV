/* Lane 20 safety round 570 (2026-12-24): 570-round summary + trace yugawaralite21Balance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createScrubber } = require('../../bridge/trace.cjs');
test('570 summary: scrubber drops yugawaralite21Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite21Balance: 'yugawaralite21-secret', barrerite21Balance: 'barrerite21-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite21-secret'), s);
  assert.ok(!s.includes('barrerite21-secret'), s);
});
test('570 summary: central guard sizes hold', async () => {
  globalThis.window = globalThis;
  const m = await import('../../esm/modules/02-scene.mjs');
  m.initialize?.();
  try {
    const st = globalThis.KVPV_NO_TOUCH_SCENE?.status?.();
    assert.ok(st, 'status missing');
    assert.equal(st.guardSizes?.purchase, 54);
    assert.equal(st.guardSizes?.destructive, 65);
    assert.equal(st.guardSizes?.auction, 3);
  } finally {
    if (globalThis.__KVPV_NO_TOUCH_TIMER) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  }
});
