/* Lane 20 safety round 466 (2026-12-23): trace bikitaite9Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite9Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite9Balance: 'bikitaite9-secret', cowlesite9Balance: 'cowlesite9-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite9-secret'), s);
  assert.ok(!s.includes('cowlesite9-secret'), s);
});
