/* Lane 20 safety round 98 (2026-12-21): trace vehicle keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops vehicle keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ vehicle: 'vehicle-secret', plate: 'plate-secret', note: 'ok' }));
  assert.ok(!s.includes('vehicle-secret'), s);
  assert.ok(!s.includes('plate-secret'), s);
});
