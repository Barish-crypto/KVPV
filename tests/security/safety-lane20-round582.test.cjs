/* Lane 20 safety round 582 (2026-12-24): trace maricopaite22Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite22Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite22Balance: 'maricopaite22-secret', bikitaite22Balance: 'bikitaite22-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite22-secret'), s);
  assert.ok(!s.includes('bikitaite22-secret'), s);
});
