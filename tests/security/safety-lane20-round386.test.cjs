/* Lane 20 safety round 386 (2026-12-22): trace harmotomeBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops harmotomeBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ harmotomeBalance: 'harmotome-secret', phillipsiteBalance: 'phillipsite-secret', note: 'ok' }));
  assert.ok(!s.includes('harmotome-secret'), s);
  assert.ok(!s.includes('phillipsite-secret'), s);
});
