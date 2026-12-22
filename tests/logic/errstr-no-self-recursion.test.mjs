import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no self-recursive helper in any module (live errStr overflow 2026-12-22)', () => {
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.doesNotMatch(src, /function ([A-Za-z_$][\w$]*)\([^)]*\)\{return \1\(/, f);
  }
});
