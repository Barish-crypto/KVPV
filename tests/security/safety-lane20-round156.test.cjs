/* Lane 20 safety round 156 (2026-12-21): trace parish keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops parish keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ parish: 'parish-secret', diocese: 'diocese-secret', note: 'ok' }));
  assert.ok(!s.includes('parish-secret'), s);
  assert.ok(!s.includes('diocese-secret'), s);
});
