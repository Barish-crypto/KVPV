/* Lane 20 safety round 462 (2026-12-23): trace yugawaralite9Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite9Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite9Balance: 'yugawaralite9-secret', barrerite9Balance: 'barrerite9-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite9-secret'), s);
  assert.ok(!s.includes('barrerite9-secret'), s);
});
