/* Lane 20 safety round 304 (2026-12-22): trace gruneriteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops gruneriteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ gruneriteBalance: 'grunerite-secret', cummingtoniteBalance: 'cummingtonite-secret', note: 'ok' }));
  assert.ok(!s.includes('grunerite-secret'), s);
  assert.ok(!s.includes('cummingtonite-secret'), s);
});
