/* Lane 20 safety round 248 (2026-12-22): trace chalcedonyBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops chalcedonyBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ chalcedonyBalance: 'chalcedony-secret', carnelianBalance: 'carnelian-secret', note: 'ok' }));
  assert.ok(!s.includes('chalcedony-secret'), s);
  assert.ok(!s.includes('carnelian-secret'), s);
});
