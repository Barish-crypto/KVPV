/* Lane 20 safety round 166 (2026-12-21): trace dominion keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops dominion keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dominion: 'dominion-secret', principality: 'principality-secret', note: 'ok' }));
  assert.ok(!s.includes('dominion-secret'), s);
  assert.ok(!s.includes('principality-secret'), s);
});
