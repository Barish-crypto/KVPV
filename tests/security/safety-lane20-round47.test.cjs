/* Lane 20 safety round 47 (2026-12-20): trace *Name keys.
 * guildName/teamName rode through. Drop Name-suffixed keys.
 * Wing buy senders: none. Bridge bind audited sound.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { createScrubber } = require(path.join(__dirname, '..', '..', 'bridge', 'trace.cjs'));

test('scrubber drops Name-suffixed keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ guildName: 'SecretGuild', teamName: 'SecretTeam', note: 'ok' }));
  assert.ok(!s.includes('SecretGuild'), s);
  assert.ok(!s.includes('SecretTeam'), s);
});
