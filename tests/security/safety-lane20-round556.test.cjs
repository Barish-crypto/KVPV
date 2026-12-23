/* Lane 20 safety round 556 (2026-12-24): trace bikitaite19Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite19Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite19Balance: 'bikitaite19-secret', cowlesite19Balance: 'cowlesite19-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite19-secret'), s);
  assert.ok(!s.includes('cowlesite19-secret'), s);
});
