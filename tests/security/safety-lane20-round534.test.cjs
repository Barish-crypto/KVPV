/* Lane 20 safety round 534 (2026-12-23): trace yugawaralite17Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite17Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite17Balance: 'yugawaralite17-secret', barrerite17Balance: 'barrerite17-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite17-secret'), s);
  assert.ok(!s.includes('barrerite17-secret'), s);
});
