/* Lane 20 safety round 85 (2026-12-20): trace license keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops license keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ licenseKey: 'license-secret', activationKey: 'activation-secret', note: 'ok' }));
  assert.ok(!s.includes('license-secret'), s);
  assert.ok(!s.includes('activation-secret'), s);
});
