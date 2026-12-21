/* Lane 20 safety round 118 (2026-12-21): trace nationality keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops nationality keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ nationality: 'nationality-secret', citizenship: 'citizenship-secret', note: 'ok' }));
  assert.ok(!s.includes('nationality-secret'), s);
  assert.ok(!s.includes('citizenship-secret'), s);
});
