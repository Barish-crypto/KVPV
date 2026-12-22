/* Lane 20 safety round 336 (2026-12-22): trace korniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops korniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ korniteBalance: 'kornite-secret', ferrokorniteBalance: 'ferrokornite-secret', note: 'ok' }));
  assert.ok(!s.includes('kornite-secret'), s);
  assert.ok(!s.includes('ferrokornite-secret'), s);
});
