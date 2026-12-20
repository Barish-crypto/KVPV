/* Lane 20 safety round 87 (2026-12-21): trace biometric keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops biometric keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ fingerprint: 'finger-secret', faceId: 'face-secret', note: 'ok' }));
  assert.ok(!s.includes('finger-secret'), s);
  assert.ok(!s.includes('face-secret'), s);
});
