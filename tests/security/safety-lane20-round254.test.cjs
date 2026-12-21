/* Lane 20 safety round 254 (2026-12-22): trace agateBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops agateBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ agateBalance: 'agate-secret', onyxBalance: 'onyx-secret', note: 'ok' }));
  assert.ok(!s.includes('agate-secret'), s);
  assert.ok(!s.includes('onyx-secret'), s);
});
