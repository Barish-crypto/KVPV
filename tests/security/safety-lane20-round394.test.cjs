/* Lane 20 safety round 394 (2026-12-22): trace bikitaiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaiteBalance: 'bikitaite-secret', barreriteBalance: 'barrerite-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite-secret'), s);
  assert.ok(!s.includes('barrerite-secret'), s);
});
