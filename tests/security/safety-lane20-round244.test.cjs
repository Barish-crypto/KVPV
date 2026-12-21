/* Lane 20 safety round 244 (2026-12-22): trace coesiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops coesiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ coesiteBalance: 'coesite-secret', stishoviteBalance: 'stishovite-secret', note: 'ok' }));
  assert.ok(!s.includes('coesite-secret'), s);
  assert.ok(!s.includes('stishovite-secret'), s);
});
