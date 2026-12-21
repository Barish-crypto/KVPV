/* Lane 20 safety round 268 (2026-12-22): trace gypsumBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops gypsumBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ gypsumBalance: 'gypsum-secret', seleniteBalance: 'selenite-secret', note: 'ok' }));
  assert.ok(!s.includes('gypsum-secret'), s);
  assert.ok(!s.includes('selenite-secret'), s);
});
