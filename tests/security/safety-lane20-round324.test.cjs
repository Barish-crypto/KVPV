/* Lane 20 safety round 324 (2026-12-22): trace clinoholmquistiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops clinoholmquistiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ clinoholmquistiteBalance: 'clinoholmquistite-secret', magnesioholmquistiteBalance: 'magnesioholmquistite-secret', note: 'ok' }));
  assert.ok(!s.includes('clinoholmquistite-secret'), s);
  assert.ok(!s.includes('magnesioholmquistite-secret'), s);
});
