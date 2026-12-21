/* Lane 20 safety round 214 (2026-12-21): trace opalBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops opalBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ opalBalance: 'opal-secret', amethystBalance: 'amethyst-secret', note: 'ok' }));
  assert.ok(!s.includes('opal-secret'), s);
  assert.ok(!s.includes('amethyst-secret'), s);
});
