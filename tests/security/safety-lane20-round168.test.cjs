/* Lane 20 safety round 168 (2026-12-21): trace duchy keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops duchy keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ duchy: 'duchy-secret', earldom: 'earldom-secret', note: 'ok' }));
  assert.ok(!s.includes('duchy-secret'), s);
  assert.ok(!s.includes('earldom-secret'), s);
});
