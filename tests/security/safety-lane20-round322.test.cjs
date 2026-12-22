/* Lane 20 safety round 322 (2026-12-22): trace ferriholmquistiteBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops ferriholmquistiteBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ ferriholmquistiteBalance: 'ferriholmquistite-secret', ferroholmquistiteBalance: 'ferroholmquistite-secret', note: 'ok' }));
  assert.ok(!s.includes('ferriholmquistite-secret'), s);
  assert.ok(!s.includes('ferroholmquistite-secret'), s);
});
