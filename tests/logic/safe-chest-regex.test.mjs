import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
test('chest regex helper takes patterns as arguments, never reads closure C', () => {
  assert.match(src, /function kvpvChestRegexes\(namePattern,excludePattern\)/);
  assert.match(src, /kvpvChestRegexes\(C\.namePattern,C\.excludePattern\)/);
  const helper = src.slice(src.indexOf('function kvpvChestRegexes'), src.indexOf('function safeChestCandidates'));
  assert.doesNotMatch(helper, /C\.(namePattern|excludePattern)/);
});
test('configured patterns allow gift chests and block optional boxes', () => {
  const namePattern = src.match(/namePattern:'([^']+)'/)?.[1];
  const excludePattern = src.match(/excludePattern:'([^']+)'/)?.[1];
  assert.ok(namePattern && excludePattern, 'patterns found in source');
  const allow = new RegExp(namePattern, 'iu'), exclude = new RegExp(excludePattern, 'iu');
  assert.ok(allow.test('Rương Pháp Thuật') && !exclude.test('Rương Pháp Thuật'));
  assert.ok(exclude.test('Hộp quà tùy chọn'));
});
