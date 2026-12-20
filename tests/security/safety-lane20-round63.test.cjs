/* Lane 20 safety round 63 (2026-12-20): trace birth keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops birth keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ birthday: '2000-01-01', dob: '1999-02-02', note: 'ok' }));
  assert.ok(!s.includes('2000-01-01'), s);
  assert.ok(!s.includes('1999-02-02'), s);
});
