/* Lane 20 safety round 564 (2026-12-24): trace maricopaite20Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite20Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite20Balance: 'maricopaite20-secret', bikitaite20Balance: 'bikitaite20-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite20-secret'), s);
  assert.ok(!s.includes('bikitaite20-secret'), s);
});
