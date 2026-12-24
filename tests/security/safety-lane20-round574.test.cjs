/* Lane 20 safety round 574 (2026-12-24): trace bikitaite21Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite21Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite21Balance: 'bikitaite21-secret', cowlesite21Balance: 'cowlesite21-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite21-secret'), s);
  assert.ok(!s.includes('cowlesite21-secret'), s);
});
