import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'git-sync/auto-pull.cjs'), 'utf8');

test('git sync separates local-ahead from real divergence', () => {
  assert.ok(
    source.includes("git(['rev-list','--left-right','--count','HEAD...@{u}'])"),
    'sync must count ahead/behind instead of using the inverted ancestor check'
  );
  assert.ok(source.includes('Number.isFinite(ahead)'), 'bad counts must not be treated as divergence');
  assert.ok(
    source.includes("if(ahead>0&&behind===0){writeStatus('local_ahead'"),
    'local-ahead must get its own status'
  );
  assert.ok(
    source.includes("if(ahead>0&&behind>0){writeStatus('diverged'"),
    'only both-sided drift is divergence'
  );
  assert.ok(
    source.includes("if(head===remote){writeStatus('up_to_date'"),
    'equal refs must stay up_to_date'
  );
});

test('git sync stays read-only toward GitHub', () => {
  assert.ok(!source.includes("git(['push'"), 'sync must never push');
  assert.ok(!source.includes("'push',"), 'sync must never call a push helper');
  assert.ok(source.includes("git(['merge','--ff-only','--quiet','@{u}']"), 'fast-forward is still the only update path');
});
