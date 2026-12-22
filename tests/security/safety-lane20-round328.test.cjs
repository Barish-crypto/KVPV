/* Lane 20 safety round 328 (2026-12-22): trace suenoiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops suenoiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ suenoiteBalance: 'suenoite-secret', clinosuenoiteBalance: 'clinosuenoite-secret', note: 'ok' }));
  assert.ok(!s.includes('suenoite-secret'), s);
  assert.ok(!s.includes('clinosuenoite-secret'), s);
});
