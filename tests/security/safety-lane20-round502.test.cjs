/* Lane 20 safety round 502 (2026-12-23): trace bikitaite13Balance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops bikitaite13Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ bikitaite13Balance: 'bikitaite13-secret', cowlesite13Balance: 'cowlesite13-secret', note: 'ok' }));
  assert.ok(!s.includes('bikitaite13-secret'), s);
  assert.ok(!s.includes('cowlesite13-secret'), s);
});
