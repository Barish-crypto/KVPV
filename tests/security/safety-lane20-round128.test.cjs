/* Lane 20 safety round 128 (2026-12-21): trace children keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops children keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ children: 'children-secret', dependent: 'dependent-secret', note: 'ok' }));
  assert.ok(!s.includes('children-secret'), s);
  assert.ok(!s.includes('dependent-secret'), s);
});
