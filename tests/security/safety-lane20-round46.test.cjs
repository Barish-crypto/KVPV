/* Lane 20 safety round 46 (2026-12-20): trace name hashing.
 * actorName/playerName rode through scrubber raw. Hash like
 * actor. Fashion buy senders: none.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber hashes player names', () => {
  const { scrub } = createScrubber('test-secret');
  const out = scrub({ actorName: 'SecretName', playerName: 'OtherName', note: 'ok' });
  const s = JSON.stringify(out);
  assert.ok(!s.includes('SecretName'), s);
  assert.ok(!s.includes('OtherName'), s);
});
