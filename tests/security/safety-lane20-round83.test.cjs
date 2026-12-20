/* Lane 20 safety round 83 (2026-12-20): trace passport keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops passport keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ passport: 'passport-secret', cccd: 'cccd-secret', note: 'ok' }));
  assert.ok(!s.includes('passport-secret'), s);
  assert.ok(!s.includes('cccd-secret'), s);
});
