/* Lane 20 safety round 298 (2026-12-22): trace riebeckiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops riebeckiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ riebeckiteBalance: 'riebeckite-secret', arfvedsoniteBalance: 'arfvedsonite-secret', note: 'ok' }));
  assert.ok(!s.includes('riebeckite-secret'), s);
  assert.ok(!s.includes('arfvedsonite-secret'), s);
});
