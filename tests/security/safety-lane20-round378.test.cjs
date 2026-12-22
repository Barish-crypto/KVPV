/* Lane 20 safety round 378 (2026-12-22): trace chabaziteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops chabaziteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ chabaziteBalance: 'chabazite-secret', gmeliniteBalance: 'gmelinite-secret', note: 'ok' }));
  assert.ok(!s.includes('chabazite-secret'), s);
  assert.ok(!s.includes('gmelinite-secret'), s);
});
