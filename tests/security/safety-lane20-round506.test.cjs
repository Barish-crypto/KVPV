/* Lane 20 safety round 506 (2026-12-23): trace wairakite13Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite13Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite13Balance: 'wairakite13-secret', yugawaralite14Balance: 'yugawaralite14-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite13-secret'), s);
  assert.ok(!s.includes('yugawaralite14-secret'), s);
});
