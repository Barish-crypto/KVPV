/* Lane 20 safety round 208 (2026-12-21): trace diamondBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops diamondBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ diamondBalance: 'diamond-secret', crystalBalance: 'crystal-secret', note: 'ok' }));
  assert.ok(!s.includes('diamond-secret'), s);
  assert.ok(!s.includes('crystal-secret'), s);
});
