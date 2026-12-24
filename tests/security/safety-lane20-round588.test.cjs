/* Lane 20 safety round 588 (2026-12-24): trace yugawaralite23Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops yugawaralite23Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite23Balance: 'yugawaralite23-secret', barrerite23Balance: 'barrerite23-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite23-secret'), s);
  assert.ok(!s.includes('barrerite23-secret'), s);
});
