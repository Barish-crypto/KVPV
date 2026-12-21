/* Lane 20 safety round 132 (2026-12-21): trace emergency keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops emergency keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ emergency: 'emergency-secret', nextofkin: 'nextofkin-secret', note: 'ok' }));
  assert.ok(!s.includes('emergency-secret'), s);
  assert.ok(!s.includes('nextofkin-secret'), s);
});
