/* Lane 20 safety round 102 (2026-12-21): trace employer keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops employer keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ employer: 'employer-secret', occupation: 'occupation-secret', note: 'ok' }));
  assert.ok(!s.includes('employer-secret'), s);
  assert.ok(!s.includes('occupation-secret'), s);
});
