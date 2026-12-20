/* Lane 20 safety round 41 (2026-12-20): trace scrubber pass 4.
 * IPv4 addresses leaked in trace strings. VIP senders audited:
 * claims/info only, c2sSetHideSvip already blocked round 19.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber redacts IPv4', () => {
  const { scrub } = createScrubber('test-secret');
  const out = JSON.stringify(scrub({ note: 'connect 203.0.113.7:8080 ok' }));
  assert.ok(!out.includes('203.0.113.7'), out);
  assert.ok(out.includes('<ip>'), out);
});
