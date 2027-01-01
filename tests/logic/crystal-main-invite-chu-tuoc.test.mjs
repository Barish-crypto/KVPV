import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

test('03-daily-core.mjs: crystal defaults Chu Tuoc Canh, main creates/invites, clone accepts', () => {
  const src = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
  assert.match(src, /crystalDifficulty: 3, \/\/ Chu Tuoc Canh/);
  assert.match(src, /crystalMinPlayers: 2/);
  const create = src.indexOf("creSerAreRoom([6,'Tên Phòng',2702,k.difficulty");
  const invite = src.indexOf("inviUserSARoom([6,0,[Number(crystalCloneId)]])");
  assert.ok(create > 0 && invite > create, 'room creation precedes clone invitation');
  assert.match(src, /Number\(x\[4\]\)===3/);
  assert.match(src, /agrInviUSARoom\(\[6,invite\[2\],invite\[4\]\]\)/);
  assert.match(src, /crystalActorId===crystalCloneId/);
});

test('04-engine removed; crystal flow lives in 03 only', () => {
  assert.ok(!existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), '04-engine removed');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  const defs = readdirSync(new URL('../../esm/modules/', import.meta.url)).filter(f => f.endsWith('.mjs'))
    .filter(f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8').includes('crystalDifficulty'));
  assert.deepEqual(defs, ['03-daily-core.mjs'], 'crystal defaults live in 03 only');
});
