/* Lane 20 safety round 598 (2026-12-24): trace barrerite24Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barrerite24Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barrerite24Balance: 'barrerite24-secret', dachiardite24Balance: 'dachiardite24-secret', note: 'ok' }));
  assert.ok(!s.includes('barrerite24-secret'), s);
  assert.ok(!s.includes('dachiardite24-secret'), s);
});
