/* Lane 20 safety round 152 (2026-12-21): trace suburb keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops suburb keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ suburb: 'suburb-secret', borough: 'borough-secret', note: 'ok' }));
  assert.ok(!s.includes('suburb-secret'), s);
  assert.ok(!s.includes('borough-secret'), s);
});
