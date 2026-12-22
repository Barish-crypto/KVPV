/* Lane 20 safety round 364 (2026-12-22): trace minnesotaiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops minnesotaiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ minnesotaiteBalance: 'minnesotaite-secret', greenaliteBalance: 'greenalite-secret', note: 'ok' }));
  assert.ok(!s.includes('minnesotaite-secret'), s);
  assert.ok(!s.includes('greenalite-secret'), s);
});
