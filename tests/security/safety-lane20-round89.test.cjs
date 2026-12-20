/* Lane 20 safety round 89 (2026-12-21): trace insurance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops insurance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ insurance: 'insurance-secret', policyNo: 'policy-secret', note: 'ok' }));
  assert.ok(!s.includes('insurance-secret'), s);
  assert.ok(!s.includes('policy-secret'), s);
});
