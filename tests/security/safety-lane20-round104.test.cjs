/* Lane 20 safety round 104 (2026-12-21): trace religion keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops religion keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ religion: 'religion-secret', ethnicity: 'ethnicity-secret', note: 'ok' }));
  assert.ok(!s.includes('religion-secret'), s);
  assert.ok(!s.includes('ethnicity-secret'), s);
});
