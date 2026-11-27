'use strict';
// Generates the ESM runtime module from config/module-scenarios.json.
// The JSON file is the single source of truth for module scenario contracts.

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const configPath = path.join(root, 'config', 'module-scenarios.json');
const outputPath = path.join(root, 'esm', 'modules', '00-module-scenarios.mjs');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

if (config.version !== 1 || !config.defaults || !Array.isArray(config.modules) || !Array.isArray(config.scenarios))
  throw Error('Invalid module scenario config');

const globals = config.modules.map(module => String(module.global || ''));
if (globals.some(name => !/^KVPV_[A-Z0-9_]+$/.test(name)) || new Set(globals).size !== globals.length)
  throw Error('Duplicate or invalid KVPV global in module scenario config');

const body = `/* GENERATED from config/module-scenarios.json — do not edit by hand. */
'use strict';
const SCENARIOS=${JSON.stringify(config,null,2)};
export function initialize(){
  const W=window;
  if(!W.KVPV_MODULE_SCENARIOS)W.KVPV_MODULE_SCENARIOS=Object.freeze(SCENARIOS);
}
export const api=Object.freeze({get KVPV_MODULE_SCENARIOS(){return globalThis.KVPV_MODULE_SCENARIOS;}});
`;
fs.writeFileSync(outputPath, body);
process.stdout.write(`Generated ${path.relative(root, outputPath)} from config/module-scenarios.json (${config.modules.length} modules, ${config.scenarios.length} scenarios)\n`);
