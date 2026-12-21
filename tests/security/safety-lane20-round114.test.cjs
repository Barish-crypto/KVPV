/* Lane 20 safety round 114 (2026-12-21): trace veteran keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops veteran keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ veteran: 'veteran-secret', military: 'military-secret', note: 'ok' }));
  assert.ok(!s.includes('veteran-secret'), s);
  assert.ok(!s.includes('military-secret'), s);
});
