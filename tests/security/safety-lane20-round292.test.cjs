/* Lane 20 safety round 292 (2026-12-22): trace aegirineBalance keys. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));
test('scrubber drops aegirineBalance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ aegirineBalance: 'aegirine-secret', acmiteBalance: 'acmite-secret', note: 'ok' }));
  assert.ok(!s.includes('aegirine-secret'), s);
  assert.ok(!s.includes('acmite-secret'), s);
});
