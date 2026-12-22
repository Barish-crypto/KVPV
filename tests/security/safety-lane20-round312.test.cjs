/* Lane 20 safety round 312 (2026-12-22): trace barkevikiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops barkevikiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ barkevikiteBalance: 'barkevikite-secret', lamproboliteBalance: 'lamprobolite-secret', note: 'ok' }));
  assert.ok(!s.includes('barkevikite-secret'), s);
  assert.ok(!s.includes('lamprobolite-secret'), s);
});
