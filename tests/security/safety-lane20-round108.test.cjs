/* Lane 20 safety round 108 (2026-12-21): trace biometric keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops biometric keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ biometric: 'biometric-secret', voiceprint: 'voiceprint-secret', note: 'ok' }));
  assert.ok(!s.includes('biometric-secret'), s);
  assert.ok(!s.includes('voiceprint-secret'), s);
});
