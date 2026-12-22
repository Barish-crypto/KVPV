/* Lane 20 safety round 416 (2026-12-22): trace wairakite3Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops wairakite3Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite3Balance: 'wairakite3-secret', yugawaralite4Balance: 'yugawaralite4-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite3-secret'), s);
  assert.ok(!s.includes('yugawaralite4-secret'), s);
});
