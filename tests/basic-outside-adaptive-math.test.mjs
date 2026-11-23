import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateRecentDamage, rankAdaptiveSkills } from '../esm/modules/12-basic-outside.mjs';

test('adaptive damage estimate favors recent matched hits and bounds its window', () => {
  assert.equal(estimateRecentDamage([], 350), 350);
  assert.equal(estimateRecentDamage([1000, 1000, 100], 700), 1000 - 900 * (2 / 13));
  assert.equal(estimateRecentDamage([9999, ...Array(12).fill(100)], 900), 100);
});

test('adaptive ranking uses confirmed damage and keeps native order as fallback', () => {
  const rows = [[8001, 1], [8005, 1], [8002, 1]];
  const fallback = (a, b) => Number(a[0]) - Number(b[0]);
  const skills = new Map([
    [8001, { hits: 3, damage: 900, recent: [300, 300, 300] }],
    [8005, { hits: 3, damage: 300, recent: [100, 100, 100] }],
    [8002, { hits: 1, damage: 1000, recent: [1000] }]
  ]);
  assert.deepEqual(rankAdaptiveSkills(rows, skills, fallback).map(row => row[0]), [8001, 8005, 8002]);
  assert.deepEqual(rankAdaptiveSkills(rows, skills, fallback, true).map(row => row[0]), [8002, 8001, 8005]);
  assert.deepEqual(rankAdaptiveSkills(rows, new Map(), fallback).map(row => row[0]), [8001, 8002, 8005]);
});
