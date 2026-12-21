/* Lane 20 safety round 122 (2026-12-21): trace race keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops race keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ race: 'race-secret', ancestry: 'ancestry-secret', note: 'ok' }));
  assert.ok(!s.includes('race-secret'), s);
  assert.ok(!s.includes('ancestry-secret'), s);
});
