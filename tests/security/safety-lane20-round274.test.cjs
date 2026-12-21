/* Lane 20 safety round 274 (2026-12-22): trace feldsparBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops feldsparBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ feldsparBalance: 'feldspar-secret', orthoclaseBalance: 'orthoclase-secret', note: 'ok' }));
  assert.ok(!s.includes('feldspar-secret'), s);
  assert.ok(!s.includes('orthoclase-secret'), s);
});
