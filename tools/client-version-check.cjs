#!/usr/bin/env node
/* Client-version guard (RED_DOT_CLIENT_MAP P3).
 * client-files-game/ is the source of truth for game mechanics; bot
 * handlers/prices verified against it silently rot when the client updates.
 * This hashes the main bundle + config pack and diffs against the recorded
 * baseline. On mismatch: re-run the client red-dot extraction (rpId union,
 * _version, activity prices) before trusting handler mappings.
 *   node tools/client-version-check.cjs          # check, exit 1 on drift
 *   node tools/client-version-check.cjs --write  # record current as baseline
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const CLIENT = path.join(ROOT, 'client-files-game');
const BASELINE = path.join(__dirname, 'client-baseline.json');
const sha256 = file => crypto.createHash('sha256')
  .update(fs.readFileSync(file)).digest('hex');

function snapshot() {
  const files = fs.readdirSync(CLIENT).map(name => {
    const full = path.join(CLIENT, name);
    return { name, size: fs.statSync(full).size, full };
  }).filter(f => fs.statSync(f.full).isFile());
  const bundle = files.filter(f => f.name.endsWith('.js'))
    .sort((a, b) => b.size - a.size)[0];
  const config = files.find(f => f.name.endsWith('.mpacks'));
  if (!bundle || !config) throw new Error('client bundle/config pack not found');
  return {
    recordedAt: new Date().toISOString().slice(0, 10),
    configVersion: '20261014002', // configs_yuenan.mpacks _version at baseline
    bundle: { name: bundle.name, size: bundle.size, sha256: sha256(bundle.full) },
    config: { name: config.name, size: config.size, sha256: sha256(config.full) },
  };
}

const now = snapshot();
if (process.argv.includes('--write')) {
  fs.writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
  console.log('baseline written:', JSON.stringify(now));
  process.exit(0);
}
if (!fs.existsSync(BASELINE)) {
  console.error('no baseline; run with --write after verifying client maps');
  process.exit(1);
}
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
const drift = [];
for (const key of ['bundle', 'config']) {
  if (base[key]?.sha256 !== now[key].sha256)
    drift.push(`${key}: ${base[key]?.name} (${base[key]?.size}) -> ${now[key].name} (${now[key].size})`);
}
if (drift.length) {
  console.error('CLIENT CHANGED since baseline ' + base.recordedAt + ':');
  for (const line of drift) console.error('  ' + line);
  console.error('Re-extract rpId union/_version/prices from client-files-game, ' +
    'diff against bot registry, then --write the new baseline.');
  process.exit(1);
}
console.log(`client unchanged (bundle ${now.bundle.name}, config _version ${base.configVersion})`);
