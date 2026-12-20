/* Lane 20 safety round 27 (2026-12-20): trace scrubber pass 3.
 * JWTs and URL userinfo passwords rode through innocent strings.
 * Star-board one-key audited: item-count checked, left open.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

test('scrubber redacts JWT and URL userinfo', () => {
  const { createScrubber } = require(path.join(__dirname, '../../bridge/trace.cjs'));
  const { scrub } = createScrubber('test-secret');
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturepart';
  const out1 = scrub({ note: `auth ${jwt} ok` });
  assert.ok(!out1.note.includes('eyJ'), out1.note);
  const out2 = scrub({ note: 'https://user:s3cretpass@example.com/game' });
  assert.ok(!out2.note.includes('s3cretpass'), out2.note);
});
