import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

const forbidden = [
  ['KVPV_V127_', 'HEAL'].join(''),
  ['KVPV_V122_', 'RETURN'].join(''),
  ['V1271', 'HEALCFG'].join(''),
  ['v1271', 'Floor'].join(''),
  ['waitingFor', 'Heal'].join(''),
  ['noHeal', 'Warning'].join(''),
  ['hpRecovery', '1271'].join(''),
  ['full', 'HP'].join(''),
  ['kvpv_boss_recovery_', 'full_hp'].join(''),
  ['bossRecovery', 'FullHP'].join(''),
  ['heal', 'ConfirmMs'].join(''),
  ['noHeal', 'Ms'].join(''),
  ['minRetreat', 'Ms'].join(''),
  ['healRiseTo', 'FightPct'].join(''),
  ['resumeFight', 'Pct'].join(''),
  ['return', 'Pct'].join(''),
  ['leave', 'Pct'].join(''),
  ['hp_not_', 'ready'].join(''),
  ['Bỏ chờ hồi ', 'máu'].join(''),
  ['heal', 'Observed'].join('')
];

function productFiles() {
  const fixed = [
    'build.cjs',
    'README.md',
    'esm/api.mjs',
    'esm/index.mjs',
    'esm/manifest.json',
    'rust-core/src/lib.rs',
    'windows-app/modules.json'
  ];
  const files = [...fixed];
  for (const dir of ['esm/modules', 'src', 'live', 'config', 'windows-app']) {
    const full = path.join(root, dir);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full)) {
      if (!/\.(mjs|js|cjs|json)$/.test(name)) continue;
      files.push(path.join(dir, name).replace(/\\/g, '/'));
    }
  }
  for (const name of fs.readdirSync(root)) {
    if (/^KVPV_.*\.js$/.test(name)) files.push(name);
  }
  const android = path.join(root, 'android');
  if (fs.existsSync(android)) {
    for (const name of fs.readdirSync(android)) {
      if (/\.(js|json)$/.test(name)) files.push(`android/${name}`);
    }
  }
  return [...new Set(files)].filter(relative => fs.existsSync(path.join(root, relative)));
}

test('no HP-regeneration wait API, config or status field remains in shipped code', () => {
  const offenders = [];
  for (const relative of productFiles()) {
    const text = fs.readFileSync(path.join(root, relative), 'utf8');
    for (const token of forbidden) {
      if (text.includes(token)) offenders.push(`${relative}: ${token}`);
    }
  }
  assert.deepEqual(offenders, [], 'HP-regeneration waits must be absent from source and generated bundles');
});

test('HitRun compatibility stub never reports a heal hold', () => {
  const compat = read('esm/modules/07-th300-hitrun-compat.mjs');
  assert.match(compat, /state\.phase = 'FIGHT';/);
  assert.match(compat, /phase: 'FIGHT',\s+hpPct: null,/);
});
