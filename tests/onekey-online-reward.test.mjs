import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const s = fs.readFileSync(path.join(root, 'esm/modules/01-red-dot-module.mjs'), 'utf8');
const fn = s.slice(s.indexOf('function runOnlineReward()'), s.indexOf('__esmLocal204 = runOnlineReward'));

test('online reward uses native one-key when the client enables it', () => {
  assert.ok(fn.includes('_rJ?._O$?.ins?.isOpenOneKey === true'));
  assert.ok(fn.includes('_Ba?._s6t?._ULh?.ins?.oneKeyGetAwd'), 'native class is _ULh, not _f6t');
  assert.ok(fn.includes('oneKeyGetAwd();'));
  assert.ok(fn.includes("W._v.ins.send('TBhT', [state.id]);"), 'single-claim fallback must remain');
  assert.ok(fn.includes('T.pending.all = true'));
});

test('one-key ACK checks every reward row, single-claim keeps per-id check', () => {
  assert.ok(fn.includes('p.all') && fn.includes('rows.length > 0 && rows.every'));
  assert.ok(fn.includes('rows.find(x => Number(x?.[0]) === p.id)'));
  assert.ok(fn.includes('Number(row[1]) !== 1'));
});

test('client one-key path is TbTF with isOpenOneKey from _Ba._rJ._O$', () => {
  const client = fs.readFileSync(path.join(root, 'client-files-game/a4ddb0f4-29b4-400f-af34-22c955bda0de.js'), 'utf8');
  const i = client.indexOf('TbTF');
  assert.ok(i > 0 && client.slice(i - 60, i + 20).includes('oneKeyGetAwd'), 'TbTF must be sent by oneKeyGetAwd');
  assert.ok(client.includes('_e = _ULh.prototype'));
  assert.ok(client.includes('isOpenOneKey ?'), 'client must gate one-key behind isOpenOneKey');
});
