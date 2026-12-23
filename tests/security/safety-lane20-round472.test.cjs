/* Lane 20 safety round 472 (2026-12-23): trace barrerite10Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite10Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite10Balance: 'barrerite10-secret', dachiardite10Balance: 'dachiardite10-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite10-secret'), s);
  assert.ok(!s.includes('dachiardite10-secret'), s);
});
