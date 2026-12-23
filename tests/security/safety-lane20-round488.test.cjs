/* Lane 20 safety round 488 (2026-12-23): trace wairakite11Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite11Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite11Balance: 'wairakite11-secret', yugawaralite12Balance: 'yugawaralite12-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite11-secret'), s);
  assert.ok(!s.includes('yugawaralite12-secret'), s);
});
