/* Lane 20 safety round 408 (2026-12-22): trace yugawaralite3Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite3Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite3Balance: 'yugawaralite3-secret', barrerite3Balance: 'barrerite3-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite3-secret'), s);
  assert.ok(!s.includes('barrerite3-secret'), s);
});
