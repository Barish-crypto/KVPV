/* Lane 20 safety round 452 (2026-12-23): trace wairakite7Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite7Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite7Balance: 'wairakite7-secret', yugawaralite8Balance: 'yugawaralite8-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite7-secret'), s);
  assert.ok(!s.includes('yugawaralite8-secret'), s);
});
