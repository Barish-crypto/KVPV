/* Lane 20 safety round 116 (2026-12-21): trace marital keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops marital keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ marital: 'marital-secret', spouse: 'spouse-secret', note: 'ok' }));
  assert.ok(!s.includes('marital-secret'), s);
  assert.ok(!s.includes('spouse-secret'), s);
});
