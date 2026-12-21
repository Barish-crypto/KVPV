/* Lane 20 safety round 278 (2026-12-22): trace anorthiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops anorthiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ anorthiteBalance: 'anorthite-secret', bytowniteBalance: 'bytownite-secret', note: 'ok' }));
  assert.ok(!s.includes('anorthite-secret'), s);
  assert.ok(!s.includes('bytownite-secret'), s);
});
