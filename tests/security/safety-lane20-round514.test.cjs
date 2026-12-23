/* Lane 20 safety round 514 (2026-12-23): trace epidesmine14Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops epidesmine14Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ epidesmine14Balance: 'epidesmine14-secret', wairakite14Balance: 'wairakite14-secret', note: 'ok' }));
  assert.ok(!s.includes('epidesmine14-secret'), s);
  assert.ok(!s.includes('wairakite14-secret'), s);
});
