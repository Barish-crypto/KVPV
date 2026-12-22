/* Lane 20 safety round 362 (2026-12-22): trace stilpnomelaneBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops stilpnomelaneBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ stilpnomelaneBalance: 'stilpnomelane-secret', riebeckiteBalance: 'riebeckite-secret', note: 'ok' }));
  assert.ok(!s.includes('stilpnomelane-secret'), s);
  assert.ok(!s.includes('riebeckite-secret'), s);
});
