/* Lane 20 safety round 528 (2026-12-23): trace maricopaite16Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite16Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite16Balance: 'maricopaite16-secret', bikitaite16Balance: 'bikitaite16-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite16-secret'), s);
  assert.ok(!s.includes('bikitaite16-secret'), s);
});
