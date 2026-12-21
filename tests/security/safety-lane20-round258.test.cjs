/* Lane 20 safety round 258 (2026-12-22): trace berylBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops berylBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ berylBalance: 'beryl-secret', spinelBalance: 'spinel-secret', note: 'ok' }));
  assert.ok(!s.includes('beryl-secret'), s);
  assert.ok(!s.includes('spinel-secret'), s);
});
