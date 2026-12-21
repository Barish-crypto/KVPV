/* Lane 20 safety round 218 (2026-12-21): trace peridotBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops peridotBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ peridotBalance: 'peridot-secret', aquamarineBalance: 'aquamarine-secret', note: 'ok' }));
  assert.ok(!s.includes('peridot-secret'), s);
  assert.ok(!s.includes('aquamarine-secret'), s);
});
