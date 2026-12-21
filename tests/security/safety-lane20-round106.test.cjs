/* Lane 20 safety round 106 (2026-12-21): trace political keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops political keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ political: 'political-secret', union: 'union-secret', note: 'ok' }));
  assert.ok(!s.includes('political-secret'), s);
  assert.ok(!s.includes('union-secret'), s);
});
