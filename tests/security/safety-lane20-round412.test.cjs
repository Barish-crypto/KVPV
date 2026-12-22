/* Lane 20 safety round 412 (2026-12-22): trace bikitaite3Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite3Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite3Balance: 'bikitaite3-secret', cowlesite3Balance: 'cowlesite3-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite3-secret'), s);
  assert.ok(!s.includes('cowlesite3-secret'), s);
});
