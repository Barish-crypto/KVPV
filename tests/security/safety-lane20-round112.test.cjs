/* Lane 20 safety round 112 (2026-12-21): trace pregnancy keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops pregnancy keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ pregnancy: 'pregnancy-secret', disability: 'disability-secret', note: 'ok' }));
  assert.ok(!s.includes('pregnancy-secret'), s);
  assert.ok(!s.includes('disability-secret'), s);
});
