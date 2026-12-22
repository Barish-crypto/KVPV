/* Lane 20 safety round 296 (2026-12-22): trace hornblendeBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops hornblendeBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ hornblendeBalance: 'hornblende-secret', glaucophaneBalance: 'glaucophane-secret', note: 'ok' }));
  assert.ok(!s.includes('hornblende-secret'), s);
  assert.ok(!s.includes('glaucophane-secret'), s);
});
