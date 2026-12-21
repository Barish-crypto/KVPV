/* Lane 20 safety round 96 (2026-12-21): trace tax keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops tax keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ tax: 'tax-secret', taxId: 'taxid-secret', note: 'ok' }));
  assert.ok(!s.includes('tax-secret'), s);
  assert.ok(!s.includes('taxid-secret'), s);
});
