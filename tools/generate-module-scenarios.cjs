'use strict';
// Generates the ESM runtime module from config/module-scenarios.json.
// The JSON file is the single source of truth for module scenario contracts.

const fs = require('node:fs');
const path = require('node:path');

function generate(root = path.resolve(__dirname, '..')) {
  const configPath = path.join(root, 'config', 'module-scenarios.json');
  const outputPath = path.join(root, 'esm', 'modules', '00-module-scenarios.mjs');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  if (config.version !== 1 || !config.defaults || !Array.isArray(config.modules) || !Array.isArray(config.scenarios))
    throw Error('Invalid module scenario config');

  const globals = config.modules.map(module => String(module.global || ''));
  if (globals.some(name => !/^KVPV_[A-Z0-9_]+$/.test(name)) || new Set(globals).size !== globals.length)
    throw Error('Duplicate or invalid KVPV global in module scenario config');

  // Compact JSON: the config file stays the readable source of truth, the
  // generated module is bundle payload, so pretty-printing it only costs
  // bytes and parse time in every tab.
  const body = `/* GENERATED from config/module-scenarios.json — do not edit by hand. */
function deepFreeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const key in value)deepFreeze(value[key]);
    Object.freeze(value);
  }
  return value;
}
// Frozen once at load; initialize() only publishes it. Hot-reload re-evaluates
// this module, so the new contract still replaces a stale one without F5.
const SCENARIOS=deepFreeze(${JSON.stringify(config)});
export function initialize(){window.KVPV_MODULE_SCENARIOS=SCENARIOS;}
export const api=Object.freeze({get KVPV_MODULE_SCENARIOS(){return globalThis.KVPV_MODULE_SCENARIOS;}});
export {getKVPV_MODULE_SCENARIOS} from '../api.mjs';
`;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, body);
  return { config, outputPath, modules: config.modules.length, scenarios: config.scenarios.length };
}

module.exports = { generate };

if (require.main === module) {
  const result = generate();
  process.stdout.write(`Generated ${path.relative(path.resolve(__dirname, '..'), result.outputPath)} from config/module-scenarios.json (${result.modules} modules, ${result.scenarios} scenarios)\n`);
}
