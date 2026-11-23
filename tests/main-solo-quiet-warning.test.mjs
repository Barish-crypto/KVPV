import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/04-engine.mjs'), 'utf8');

test('deferred Auto Daily restart stays in history but stops logging to console', () => {
  assert.match(source, /S\.lastWarning\.set\(key,t\);push\('warning',detail\);/);
  assert.match(source, /if\(key!=='not-running'\)console\.warn\('\[MAIN SOLO\]',detail\);/);
  assert.match(source, /once\('not-running','Auto Daily stopped; restart deferred until idle\/common scene'\);/);
  assert.ok(source.includes('restarted only in an idle/common scene'), 'reason must stay documented near the silence');
});
