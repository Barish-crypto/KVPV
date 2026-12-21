/* Lane 20 safety round 162 (2026-12-21): trace colony keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops colony keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ colony: 'colony-secret', protectorate: 'protectorate-secret', note: 'ok' }));
  assert.ok(!s.includes('colony-secret'), s);
  assert.ok(!s.includes('protectorate-secret'), s);
});
