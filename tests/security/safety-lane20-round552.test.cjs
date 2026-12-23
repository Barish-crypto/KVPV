/* Lane 20 safety round 552 (2026-12-24): trace yugawaralite19Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite19Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite19Balance: 'yugawaralite19-secret', barrerite19Balance: 'barrerite19-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite19-secret'), s);
  assert.ok(!s.includes('barrerite19-secret'), s);
});
