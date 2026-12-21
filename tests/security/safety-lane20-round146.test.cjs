/* Lane 20 safety round 146 (2026-12-21): trace township keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops township keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ township: 'township-secret', neighborhood: 'neighborhood-secret', note: 'ok' }));
  assert.ok(!s.includes('township-secret'), s);
  assert.ok(!s.includes('neighborhood-secret'), s);
});
