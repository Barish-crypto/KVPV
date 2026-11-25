import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/00-territory-loot.mjs';

test('territory loot bosses are killed fully instead of left at 11 percent', () => {
  const source = readFileSync(new URL('../esm/modules/00-territory-loot.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('let cutoff=0,'), 'default cutoff must be zero');
  assert.ok(source.includes('setCutoff(value=0)'), 'setCutoff default must match the full-kill policy');

  const keys = ['window', 'KVPV_DAILY', 'KVPV_TERRITORY_LOOT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const boss = {
    property: {
      get: key => key === 'type' ? 1 : key === 'name' ? 'Thần Binh' : key === 'occ' ? 777 :
        key === 'hp' ? [5, 100] : null
    }
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345' } } },
      _$a: { _yo: { ins: { intoSce: [2164] } } },
      _zLt: { _VLt: { ins: { getBsList: () => [777] } } }
    }
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_DAILY: { configurable: true, writable: true, value: { quickState: () => ({ job: 'lanhdia' }) } },
    KVPV_TERRITORY_LOOT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const loot = window.KVPV_TERRITORY_LOOT;
    assert.equal(loot.status().cutoffHPPercent, 0);
    assert.equal(loot.lootKind('Thần Binh'), 'weapon');
    assert.equal(loot.shouldBlock(boss), false, 'a boss at 5% must still be attacked');

    boss.property.get = key => key === 'type' ? 1 : key === 'name' ? 'Thần Binh' : key === 'occ' ? 777 :
      key === 'hp' ? [0, 100] : null;
    assert.equal(loot.shouldBlock(boss), true, 'only a zero-HP boss is skipped');
    assert.equal(loot.setCutoff(11), 11, 'manual override remains available');
    loot.setCutoff(0);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
