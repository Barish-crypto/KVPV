/* Lane 20 safety round 81 (2026-12-20): trace ssn keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops ssn keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ ssn: 'ssn-secret', idCard: 'idcard-secret', note: 'ok' }));
  assert.ok(!s.includes('ssn-secret'), s);
  assert.ok(!s.includes('idcard-secret'), s);
});
