/* Lane 20 safety round 444 (2026-12-23): trace yugawaralite7Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite7Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite7Balance: 'yugawaralite7-secret', barrerite7Balance: 'barrerite7-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite7-secret'), s);
  assert.ok(!s.includes('barrerite7-secret'), s);
});
