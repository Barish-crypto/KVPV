/* Lane 20 safety round 48 (2026-12-20): trace *Id keys.
 * userId/roleId/uid rode through. Drop identity Id keys.
 * Gem/rune buy senders: none.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops Id keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ userId: 'u123', roleId: 'r456', uid: 'x789', mapId: 2201, note: 'ok' }));
  assert.ok(!s.includes('u123'), s);
  assert.ok(!s.includes('r456'), s);
  assert.ok(!s.includes('x789'), s);
});
