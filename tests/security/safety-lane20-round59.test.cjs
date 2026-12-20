/* Lane 20 safety round 59 (2026-12-20): trace contact keys.
 * phone/email keys rode through scrubber.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops contact keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ phone: '0901234567', email: 'a@b.com', contact: 'zalo123', note: 'ok' }));
  assert.ok(!s.includes('0901234567'), s);
  assert.ok(!s.includes('a@b.com'), s);
  assert.ok(!s.includes('zalo123'), s);
});
