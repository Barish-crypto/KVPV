/* Lane 20 safety round 144 (2026-12-21): trace hamlet keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops hamlet keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hamlet: 'hamlet-secret', village: 'village-secret', note: 'ok' }));
  assert.ok(!s.includes('hamlet-secret'), s);
  assert.ok(!s.includes('village-secret'), s);
});
