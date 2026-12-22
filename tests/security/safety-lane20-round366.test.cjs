/* Lane 20 safety round 366 (2026-12-22): trace neleniteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops neleniteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ neleniteBalance: 'nelenite-secret', caryopiliteBalance: 'caryopilite-secret', note: 'ok' }));
  assert.ok(!s.includes('nelenite-secret'), s);
  assert.ok(!s.includes('caryopilite-secret'), s);
});
