/* Lane 20 safety round 578 (2026-12-24): trace wairakite21Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite21Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite21Balance: 'wairakite21-secret', yugawaralite22Balance: 'yugawaralite22-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite21-secret'), s);
  assert.ok(!s.includes('yugawaralite22-secret'), s);
});
