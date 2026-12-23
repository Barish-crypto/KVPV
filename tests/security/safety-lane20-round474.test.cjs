/* Lane 20 safety round 474 (2026-12-23): trace maricopaite10Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite10Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite10Balance: 'maricopaite10-secret', bikitaite10Balance: 'bikitaite10-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite10-secret'), s);
  assert.ok(!s.includes('bikitaite10-secret'), s);
});
