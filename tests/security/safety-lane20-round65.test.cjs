/* Lane 20 safety round 65 (2026-12-20): trace device keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops device keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ deviceId: 'dev-secret-1', distinct_id: 'dist-secret', note: 'ok' }));
  assert.ok(!s.includes('dev-secret-1'), s);
  assert.ok(!s.includes('dist-secret'), s);
});
