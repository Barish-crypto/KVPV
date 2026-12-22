/* Lane 20 safety round 404 (2026-12-22): trace cowlesite2Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite2Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite2Balance: 'cowlesite2-secret', levyne2Balance: 'levyne2-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite2-secret'), s);
  assert.ok(!s.includes('levyne2-secret'), s);
});
