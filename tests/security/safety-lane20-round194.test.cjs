/* Lane 20 safety round 194 (2026-12-21): trace relic keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops relic keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ relic: 'relic-secret', antiquity: 'artifact-secret', note: 'ok' }));
  assert.ok(!s.includes('relic-secret'), s);
  assert.ok(!s.includes('artifact-secret'), s);
});
