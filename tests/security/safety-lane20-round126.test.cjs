/* Lane 20 safety round 126 (2026-12-21): trace blood keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops blood keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bloodtype: 'bloodtype-secret', allergy: 'allergy-secret', note: 'ok' }));
  assert.ok(!s.includes('bloodtype-secret'), s);
  assert.ok(!s.includes('allergy-secret'), s);
});
