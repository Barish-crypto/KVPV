/* Lane 20 safety round 434 (2026-12-23): trace wairakite5Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite5Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite5Balance: 'wairakite5-secret', yugawaralite6Balance: 'yugawaralite6-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite5-secret'), s);
  assert.ok(!s.includes('yugawaralite6-secret'), s);
});
