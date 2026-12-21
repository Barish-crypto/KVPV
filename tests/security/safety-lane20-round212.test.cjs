/* Lane 20 safety round 212 (2026-12-21): trace sapphireBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops sapphireBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ sapphireBalance: 'sapphire-secret', topazBalance: 'topaz-secret', note: 'ok' }));
  assert.ok(!s.includes('sapphire-secret'), s);
  assert.ok(!s.includes('topaz-secret'), s);
});
