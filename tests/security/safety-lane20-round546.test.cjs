/* Lane 20 safety round 546 (2026-12-24): trace maricopaite18Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops maricopaite18Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ maricopaite18Balance: 'maricopaite18-secret', bikitaite18Balance: 'bikitaite18-secret', note: 'ok' }));
  assert.ok(!s.includes('maricopaite18-secret'), s);
  assert.ok(!s.includes('bikitaite18-secret'), s);
});
