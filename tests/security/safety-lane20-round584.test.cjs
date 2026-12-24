/* Lane 20 safety round 584 (2026-12-24): trace cowlesite22Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops cowlesite22Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ cowlesite22Balance: 'cowlesite22-secret', levyne22Balance: 'levyne22-secret', note: 'ok' }));
  assert.ok(!s.includes('cowlesite22-secret'), s);
  assert.ok(!s.includes('levyne22-secret'), s);
});
