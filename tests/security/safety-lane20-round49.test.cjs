/* Lane 20 safety round 49 (2026-12-20): gitignore secrets.
 * *.pem/*.key/credentials* not ignored. Card/dice senders
 * audited: already blocked round 2.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('gitignore covers key material', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', '..', '.gitignore'), 'utf8');
  for (const pat of ['*.pem', '*.key', 'credentials*', '*.p12']) {
    assert.ok(s.split('\n').includes(pat), pat);
  }
});
