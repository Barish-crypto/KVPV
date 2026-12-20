'use strict';
/* Lane 20 safety round 14 (2026-12-20): trace scrubber round 2.
 * Key pattern missed access/refresh/sign/private/api-key spellings;
 * string redaction missed JSON-embedded credentials and long
 * hex/base64 token blobs under innocent keys.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createScrubber } = require('../../bridge/trace.cjs');

test('scrubber drops access/refresh/sign/private/api-key keys', () => {
  const { scrub } = createScrubber('c'.repeat(64));
  const out = scrub({
    access: 'ACC-SECRET', refresh: 'REF-SECRET', sign: 'SIGN-SECRET',
    signature: 'SIG-SECRET', privateKey: 'PK-SECRET', apiKey: 'API-SECRET',
    apikey: 'API2-SECRET', keep: 'visible',
  });
  const text = JSON.stringify(out);
  for (const secret of ['ACC-SECRET', 'REF-SECRET', 'SIGN-SECRET', 'SIG-SECRET',
    'PK-SECRET', 'API-SECRET', 'API2-SECRET'])
    assert.ok(!text.includes(secret), `scrubbed: ${secret}`);
  assert.equal(out.keep, 'visible');
});

test('scrubber redacts JSON credentials and token blobs in strings', () => {
  const { scrub } = createScrubber('d'.repeat(64));
  const out = scrub({
    payload: '{"token":"JSONTOK-SECRET","gg_id":"12345678","map":101}',
    blob: 'session value ' + 'ab12cd34'.repeat(6) + ' end',
    note: 'actor moved to map 101',
  });
  const text = JSON.stringify(out);
  assert.ok(!text.includes('JSONTOK-SECRET'), 'json token redacted');
  assert.ok(!text.includes('12345678'), 'json gg_id redacted');
  assert.ok(!text.includes('ab12cd34'.repeat(6)), 'hex blob redacted');
  assert.equal(out.note, 'actor moved to map 101');
});
