/* Lane 20 safety round 72 (2026-12-20): trace account keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops account keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ account: 'acc-secret', login: 'login-secret', note: 'ok' }));
  assert.ok(!s.includes('acc-secret'), s);
  assert.ok(!s.includes('login-secret'), s);
});
