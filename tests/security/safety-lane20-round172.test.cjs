/* Lane 20 safety round 172 (2026-12-21): trace shire keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops shire keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ shire: 'shire-secret', hundred: 'hundred-secret', note: 'ok' }));
  assert.ok(!s.includes('shire-secret'), s);
  assert.ok(!s.includes('hundred-secret'), s);
});
