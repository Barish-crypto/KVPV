/* Lane 20 safety round 498 (2026-12-23): trace yugawaralite13Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite13Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite13Balance: 'yugawaralite13-secret', barrerite13Balance: 'barrerite13-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite13-secret'), s);
  assert.ok(!s.includes('barrerite13-secret'), s);
});
