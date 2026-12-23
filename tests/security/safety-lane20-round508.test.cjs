/* Lane 20 safety round 508 (2026-12-23): trace barrerite14Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite14Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite14Balance: 'barrerite14-secret', dachiardite14Balance: 'dachiardite14-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite14-secret'), s);
  assert.ok(!s.includes('dachiardite14-secret'), s);
});
