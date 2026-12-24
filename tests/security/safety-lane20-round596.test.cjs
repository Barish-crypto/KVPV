/* Lane 20 safety round 596 (2026-12-24): trace wairakite23Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite23Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite23Balance: 'wairakite23-secret', yugawaralite24Balance: 'yugawaralite24-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite23-secret'), s);
  assert.ok(!s.includes('yugawaralite24-secret'), s);
});
