/* Lane 20 safety round 524 (2026-12-23): trace wairakite15Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite15Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite15Balance: 'wairakite15-secret', yugawaralite16Balance: 'yugawaralite16-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite15-secret'), s);
  assert.ok(!s.includes('yugawaralite16-secret'), s);
});
