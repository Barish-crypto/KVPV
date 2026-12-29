import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const file of ['03-daily-core.mjs', '04-engine.mjs']) {
  const src = readFileSync(new URL(`../../esm/modules/${file}`, import.meta.url), 'utf8');
  const t = file === '04-engine.mjs' ? test.skip : test;
  t(`${file}: crystal defaults Chu Tuoc Canh, main creates/invites, clone accepts`, () => {
    assert.match(src, /crystalDifficulty: 3, \/\/ Chu Tuoc Canh/);
    assert.match(src, /crystalMinPlayers: 2/);
    const create = src.indexOf("creSerAreRoom([6,'Tên Phòng',2702,k.difficulty");
    const invite = src.indexOf("inviUserSARoom([6,0,[Number(crystalCloneId)]])");
    assert.ok(create > 0 && invite > create, 'room creation precedes clone invitation');
    assert.match(src, /Number\(x\[4\]\)===3/);
    assert.match(src, /agrInviUSARoom\(\[6,invite\[2\],invite\[4\]\]\)/);
    assert.match(src, /crystalActorId===crystalCloneId/);
  });
}
