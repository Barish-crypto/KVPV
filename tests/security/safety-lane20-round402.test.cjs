/* Lane 20 safety round 402 (2026-12-22): trace maricopaite2Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite2Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite2Balance: 'maricopaite2-secret', bikitaite2Balance: 'bikitaite2-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite2-secret'), s);
  assert.ok(!s.includes('bikitaite2-secret'), s);
});
