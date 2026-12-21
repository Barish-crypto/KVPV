/* Lane 20 safety round 148 (2026-12-21): trace county keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops county keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ county: 'county-secret', prefecture: 'prefecture-secret', note: 'ok' }));
  assert.ok(!s.includes('county-secret'), s);
  assert.ok(!s.includes('prefecture-secret'), s);
});
