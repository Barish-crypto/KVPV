/* Lane 20 safety round 216 (2026-12-21): trace garnetBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops garnetBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ garnetBalance: 'garnet-secret', citrineBalance: 'citrine-secret', note: 'ok' }));
  assert.ok(!s.includes('garnet-secret'), s);
  assert.ok(!s.includes('citrine-secret'), s);
});
