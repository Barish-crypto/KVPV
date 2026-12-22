/* Lane 20 safety round 314 (2026-12-22): trace sadanagaiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops sadanagaiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ sadanagaiteBalance: 'sadanagaite-secret', taramiteBalance: 'taramite-secret', note: 'ok' }));
  assert.ok(!s.includes('sadanagaite-secret'), s);
  assert.ok(!s.includes('taramite-secret'), s);
});
