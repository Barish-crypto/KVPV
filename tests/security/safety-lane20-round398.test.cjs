/* Lane 20 safety round 398 (2026-12-22): trace thomsonite2Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops thomsonite2Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmineBalance: 'epidesmine-secret', yugawaralite2Balance: 'yugawaralite2-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine-secret'), s);
  assert.ok(!s.includes('yugawaralite2-secret'), s);
});
