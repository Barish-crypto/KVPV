/* Lane 20 safety round 516 (2026-12-23): trace yugawaralite15Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite15Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite15Balance: 'yugawaralite15-secret', barrerite15Balance: 'barrerite15-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite15-secret'), s);
  assert.ok(!s.includes('barrerite15-secret'), s);
});
