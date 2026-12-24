/* Lane 20 safety round 592 (2026-12-24): trace bikitaite23Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite23Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite23Balance: 'bikitaite23-secret', cowlesite23Balance: 'cowlesite23-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite23-secret'), s);
  assert.ok(!s.includes('cowlesite23-secret'), s);
});
