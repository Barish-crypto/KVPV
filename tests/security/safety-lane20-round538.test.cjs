/* Lane 20 safety round 538 (2026-12-23): trace bikitaite17Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite17Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite17Balance: 'bikitaite17-secret', cowlesite17Balance: 'cowlesite17-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite17-secret'), s);
  assert.ok(!s.includes('cowlesite17-secret'), s);
});
