/* Lane 20 safety round 372 (2026-12-22): trace scoleciteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops scoleciteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ scoleciteBalance: 'scolecite-secret', thomsoniteBalance: 'thomsonite-secret', note: 'ok' }));
  assert.ok(!s.includes('scolecite-secret'), s);
  assert.ok(!s.includes('thomsonite-secret'), s);
});
