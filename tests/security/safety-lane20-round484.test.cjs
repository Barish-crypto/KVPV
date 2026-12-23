/* Lane 20 safety round 484 (2026-12-23): trace bikitaite11Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite11Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite11Balance: 'bikitaite11-secret', cowlesite11Balance: 'cowlesite11-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite11-secret'), s);
  assert.ok(!s.includes('cowlesite11-secret'), s);
});
