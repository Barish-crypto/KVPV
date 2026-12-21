/* Lane 20 safety round 184 (2026-12-21): trace thanage keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops thanage keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ thanage: 'thanage-secret', appanage: 'appanage-secret', note: 'ok' }));
  assert.ok(!s.includes('thanage-secret'), s);
  assert.ok(!s.includes('appanage-secret'), s);
});
