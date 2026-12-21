/* Lane 20 safety round 174 (2026-12-21): trace wapentake keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wapentake keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wapentake: 'wapentake-secret', soke: 'soke-secret', note: 'ok' }));
  assert.ok(!s.includes('wapentake-secret'), s);
  assert.ok(!s.includes('soke-secret'), s);
});
