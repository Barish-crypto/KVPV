/* Lane 20 safety round 186 (2026-12-21): trace demesne keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops demesne keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ demesne: 'demesne-secret', seigniory: 'seigniory-secret', note: 'ok' }));
  assert.ok(!s.includes('demesne-secret'), s);
  assert.ok(!s.includes('seigniory-secret'), s);
});
