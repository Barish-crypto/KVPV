/* Lane 20 safety round 448 (2026-12-23): trace bikitaite7Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite7Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite7Balance: 'bikitaite7-secret', cowlesite7Balance: 'cowlesite7-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite7-secret'), s);
  assert.ok(!s.includes('cowlesite7-secret'), s);
});
