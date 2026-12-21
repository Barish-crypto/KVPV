/* Lane 20 safety round 204 (2026-12-21): trace goldBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops goldBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ goldBalance: 'gold-secret', silverBalance: 'silver-secret', note: 'ok' }));
  assert.ok(!s.includes('gold-secret'), s);
  assert.ok(!s.includes('silver-secret'), s);
});
