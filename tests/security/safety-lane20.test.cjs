'use strict';
/* Lane 20 (safety/account) round 1: trace scrubber credential redaction.
 * DROP_KEYS was exact-match only, so accessToken / sessionKey / auth
 * values and URLs carrying gg_id=/token= under innocent keys (href,
 * message) were written to the trace file verbatim.
 *   node --test tests/security/safety-lane20.test.cjs
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createScrubber } = require('../../bridge/trace.cjs');

test('scrubber drops credential-shaped keys of any casing/spelling', () => {
  const { scrub } = createScrubber('a'.repeat(64));
  const out = scrub({
    accessToken: 'AT-SECRET', refresh_token: 'RT-SECRET', sessionKey: 'SK-SECRET',
    auth: 'AUTH-SECRET', Authorization: 'Bearer BEARER-SECRET',
    gg_id: '99887766', token: 'TOK-SECRET', password: 'PW-SECRET',
    keep: 'visible',
  });
  const text = JSON.stringify(out);
  for (const secret of ['AT-SECRET', 'RT-SECRET', 'SK-SECRET', 'AUTH-SECRET',
    'BEARER-SECRET', '99887766', 'TOK-SECRET', 'PW-SECRET'])
    assert.ok(!text.includes(secret), `scrubbed: ${secret}`);
  assert.equal(out.keep, 'visible');
});

test('scrubber redacts credentials embedded in strings/URLs', () => {
  const { scrub } = createScrubber('b'.repeat(64));
  const out = scrub({
    href: 'https://game.example/play?gg_id=11223344&token=URLTOK-SECRET&x=1',
    message: 'login failed for user@example.com with Bearer HDR-SECRET',
    note: 'actor moved to map 101',
  });
  const text = JSON.stringify(out);
  for (const secret of ['11223344', 'URLTOK-SECRET', 'user@example.com', 'HDR-SECRET'])
    assert.ok(!text.includes(secret), `redacted in string: ${secret}`);
  assert.equal(out.note, 'actor moved to map 101');
});
