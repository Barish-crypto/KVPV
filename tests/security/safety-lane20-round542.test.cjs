/* Lane 20 safety round 542 (2026-12-23): trace wairakite17Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite17Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite17Balance: 'wairakite17-secret', yugawaralite18Balance: 'yugawaralite18-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite17-secret'), s);
  assert.ok(!s.includes('yugawaralite18-secret'), s);
});
