/* Lane 20 safety round 134 (2026-12-21): trace hometown keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops hometown keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hometown: 'hometown-secret', birthplace: 'birthplace-secret', note: 'ok' }));
  assert.ok(!s.includes('hometown-secret'), s);
  assert.ok(!s.includes('birthplace-secret'), s);
});
