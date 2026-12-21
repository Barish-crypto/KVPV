/* Lane 20 safety round 256 (2026-12-22): trace jasperBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops jasperBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ jasperBalance: 'jasper-secret', quartzBalance: 'quartz-secret', note: 'ok' }));
  assert.ok(!s.includes('jasper-secret'), s);
  assert.ok(!s.includes('quartz-secret'), s);
});
