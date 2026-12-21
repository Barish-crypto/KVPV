/* Lane 20 safety round 206 (2026-12-21): trace rubyBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops rubyBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ rubyBalance: 'ruby-secret', pearlBalance: 'pearl-secret', note: 'ok' }));
  assert.ok(!s.includes('ruby-secret'), s);
  assert.ok(!s.includes('pearl-secret'), s);
});
