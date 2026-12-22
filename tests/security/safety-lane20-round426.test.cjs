/* Lane 20 safety round 426 (2026-12-23): trace yugawaralite5Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite5Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite5Balance: 'yugawaralite5-secret', barrerite5Balance: 'barrerite5-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite5-secret'), s);
  assert.ok(!s.includes('barrerite5-secret'), s);
});
