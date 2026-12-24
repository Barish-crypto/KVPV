/* Lane 20 safety round 586 (2026-12-24): trace epidesmine22Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine22Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine22Balance: 'epidesmine22-secret', wairakite22Balance: 'wairakite22-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine22-secret'), s);
  assert.ok(!s.includes('wairakite22-secret'), s);
});
