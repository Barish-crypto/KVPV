/* Lane 20 safety round 164 (2026-12-21): trace mandate keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops mandate keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ mandate: 'mandate-secret', trusteeship: 'trusteeship-secret', note: 'ok' }));
  assert.ok(!s.includes('mandate-secret'), s);
  assert.ok(!s.includes('trusteeship-secret'), s);
});
