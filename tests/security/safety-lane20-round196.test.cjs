/* Lane 20 safety round 196 (2026-12-21): trace treasure keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops treasure keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hoard: 'treasure-secret', bullion: 'bullion-secret', note: 'ok' }));
  assert.ok(!s.includes('treasure-secret'), s);
  assert.ok(!s.includes('bullion-secret'), s);
});
