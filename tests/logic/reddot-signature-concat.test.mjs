import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('red-dot probe signatures are concat strings, not JSON', () => {
  assert.match(src, /const signature = type\+'\|'\+level/);
  assert.ok(src.includes("sigRows += id+':'+level+','"));
  assert.doesNotMatch(src, /JSON\.stringify\(sigRows\)/);
  assert.doesNotMatch(src, /sigRows\.push/);
});
test('expedition/treasure signatures are concat too', () => {
  assert.ok(src.includes("task.id+':'+task.state+':'+task.progress"));
  assert.ok(src.includes("first+'|'+m.getValue?.(type)"));
});
test('xianfu/handbook/task/xianwei signatures are concat', () => {
  assert.ok(src.includes("ids.map(id => id+':'+xianfuBuild(id))"));
  assert.doesNotMatch(src, /JSON\.stringify\(\[rows\.map/);
});
