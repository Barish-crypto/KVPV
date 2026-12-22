'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const moduleRuntimeStart = '/*__KVPV_MODULE_RUNTIME_START__*/';
const moduleRuntimeEnd = '/*__KVPV_MODULE_RUNTIME_END__*/';
const bundleCache = new Map();

function moduleCatalog(root) {
  const esmDir = path.join(root, 'esm');
  const manifest = JSON.parse(fs.readFileSync(path.join(esmDir, 'manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
  // The native host is a long-running process and require() pins this module
  // forever. Its schema comes from dashboard JSON files that can change while
  // the host stays alive, so a cached copy made the payload advertise 98 old
  // modules while the freshly built FULL contained 119. The bridge then saw a
  // module-set mismatch and never injected the repaired bundle. Re-read it.
  const controlsPath = path.join(root, 'live', 'desktop-controls.cjs');
  delete require.cache[require.resolve(controlsPath)];
  const schema = require(controlsPath).moduleSchema;
  const moduleNames = new Set(manifest.modules.map(module => module.name));
  const selectable = Object.keys(schema);
  if (selectable.some(name => !moduleNames.has(name))) throw new Error('Control schema contains a module outside the ESM catalog.');

  const initialized = manifest.initializedModules;
  const initializedSet = new Set(initialized);
  const baseline = initialized.filter(name => !Object.hasOwn(schema, name));
  // Control plane plus the two foundation APIs the built-in profile needs
  // before tick() reaches 04-engine / 09-boss-unified. Keep them selectable.
  const bootstrapExtras = new Set([
    '01-red-dot-module.js', '72-desktop-control.js', '09-modes.js'
  ]);
  const bootstrap = initialized.filter(name =>
    !Object.hasOwn(schema, name) || bootstrapExtras.has(name));
  const selectableOrder = [
    ...initialized.filter(name => Object.hasOwn(schema, name)),
    ...manifest.modules.map(module => module.name).filter(name => Object.hasOwn(schema, name) && !initializedSet.has(name))
  ];
  return { esmDir, schema, moduleNames, baseline, bootstrap, selectableOrder };
}

function normalizeModuleSet(root, requested, catalog = moduleCatalog(root)) {
  if (!Array.isArray(requested) || requested.length > 128 ||
      requested.some(name => typeof name !== 'string')) throw new Error('Invalid runtime module selection.');
  const { schema, selectableOrder } = catalog;
  const selected = new Set(requested);
  if ([...selected].some(name => !Object.hasOwn(schema, name))) throw new Error('Runtime selection contains a non-controllable module.');
  return selectableOrder.filter(name => selected.has(name));
}

// esbuild prints one statement per line, which pushed KVPV_V1_FULL.js past
// 86k lines. Full minification would fix the count but destroy console stack
// traces (two giant lines). Instead join only at boundaries that already end a
// statement/branch. Keeping identifiers and syntax untouched preserves both
// behaviour and readable function names; the bundler still parses the result.
const COMPACT_MAX_LINE = 95;
const SAFE_JOIN_END = /[;{}:,]$/;
const UNSAFE_JOIN_START = /^(\/\/|\/\*|\*|\)|\]|\(|\[|\.|\?\.|\+\+|--|=>|\+|-|\/|`)/;

function compactRuntime(code) {
  const out = [];
  let current = '';
  for (const line of code.split('\n')) {
    if (!current) { current = line; continue; }
    const left = current.trimEnd(), right = line.trimStart();
    const safe = left && right &&
      !left.includes('//') && !left.includes('/*') && !left.includes('*/') &&
      ((left.match(/`/g) || []).length % 2) === 0 &&
      SAFE_JOIN_END.test(left) && !UNSAFE_JOIN_START.test(right);
    if (safe && current.length + 1 + right.length <= COMPACT_MAX_LINE) {
      current = left + ' ' + right;
    } else {
      out.push(current);
      current = line;
    }
  }
  if (current) out.push(current);
  return out.join('\n');
}

function compileModuleRuntime(root, requested = [], catalog = moduleCatalog(root)) {
  const { esmDir, baseline, bootstrap, selectableOrder } = catalog;
  const defaultFullProfile = requested === null;
  const selectedModules = defaultFullProfile
    ? selectableOrder
    : normalizeModuleSet(root, requested, catalog);
  const included = [...baseline, ...selectableOrder];
  const names = new Map(included.map((file, index) => [file, `__initialize${index}`]));
  const imports = included.map(file =>
    `import {initialize as ${names.get(file)}} from ${JSON.stringify('./modules/' + file.replace(/\.js$/, '.mjs'))};`
  );
  const initializers = included.map(file => `${JSON.stringify(file)}:${names.get(file)}`).join(',');
  const installOrder = selectableOrder.map(file => `${JSON.stringify(file)}:${names.get(file)}`).join(',');
  const initializeBootstrap = bootstrap.map(file => `__kvpvSafeInit(${JSON.stringify(file)},${names.get(file)});`).join('\n');
  const initializeDefaultProfile = defaultFullProfile
    ? `if(typeof window.KVPV_DESKTOP_CONTROL?.receive!=='function')throw Error('Built-in full profile API unavailable');if(!window.KVPV_DESKTOP_CONTROL.receive([{actor:String(window.__KVPV_OWN_ACTOR_ID??''),revision:${JSON.stringify(crypto.createHash('sha256').update(JSON.stringify(selectableOrder)).digest('hex').slice(0, 32))},modules:${JSON.stringify(Object.fromEntries(selectableOrder.map(file => [file, selectedModules.includes(file)])))} }]))throw Error('Built-in full profile rejected');`
    : '';
  const source = [
    ...imports,
    `const moduleInitializers=Object.freeze({${initializers}});`,
    // One module throwing during boot must not abort the rest of the chain.
    // An unguarded throw left every later module uninitialised, so its
    // window.KVPV_* global was simply missing ("KVPV_X is not defined") with no
    // clue at the call site. Failures are collected on window.KVPV_INIT_ERRORS.
    'const __kvpvInitErrors={};' +
      'function __kvpvSafeInit(name,fn){try{fn();}catch(e){__kvpvInitErrors[name]=String(e?.message??e);' +
      'try{console.warn("[KVPV INIT] "+name+" lỗi: "+__kvpvInitErrors[name]);}catch(_){}}}' +
      'try{window.KVPV_INIT_ERRORS=__kvpvInitErrors;}catch(_){}',
    `window.__KVPV_RUNTIME_MODULE_SET=Object.freeze(${JSON.stringify(selectableOrder)});`,
    `window.__KVPV_CONTROL_INSTALLERS=Object.freeze({${installOrder}});`,
    initializeBootstrap,
    initializeDefaultProfile,
    // receive() already ticks; a second sync() here was a duplicate full tick in the inject evaluate.
    'export {moduleInitializers};'
  ].join('\n');
  const output = esbuild.buildSync({
    stdin: { contents: source, resolveDir: esmDir, sourcefile: 'runtime-profile.mjs' },
    bundle: true,
    format: 'iife',
    globalName: '__KVPV_RUNTIME_ENTRY',
    platform: 'browser',
    target: 'chrome125',
    write: false
  });
  if (output.errors?.length) throw new Error(output.errors.map(error => error.text).join('\n'));
  return { code: compactRuntime(output.outputFiles[0].text), modules: selectableOrder, moduleSet: JSON.stringify(selectableOrder) };
}

function replaceRuntime(baseFull, code) {
  const start = baseFull.indexOf(moduleRuntimeStart);
  const end = baseFull.indexOf(moduleRuntimeEnd, start + moduleRuntimeStart.length);
  if (start < 0 || end < 0 || baseFull.indexOf(moduleRuntimeStart, start + 1) >= 0 ||
      baseFull.indexOf(moduleRuntimeEnd, end + 1) >= 0) throw new Error('Base runtime module markers are missing or ambiguous.');
  return baseFull.slice(0, start + moduleRuntimeStart.length) + '\n' + code + '\n' +
    baseFull.slice(end);
}

function profileRuntime(root, base, requested) {
  const catalog = moduleCatalog(root);
  normalizeModuleSet(root, requested, catalog);
  const { selectableOrder } = catalog;
  const moduleSet = JSON.stringify(selectableOrder);
  const cacheKey = `${base.build}:${moduleSet}`;
  const cached = bundleCache.get(cacheKey);
  if (cached) return cached;

  const built = compileModuleRuntime(root, requested, catalog);
  const full = replaceRuntime(base.full, built.code);
  const build = crypto.createHash('sha256')
    .update(cacheKey)
    .update('\0')
    .update(full)
    .digest('hex')
    .slice(0, 12);
  const result = { ...base, build, full, modules: built.modules, moduleSet: built.moduleSet };
  bundleCache.set(cacheKey, result);
  if (bundleCache.size > 32) bundleCache.delete(bundleCache.keys().next().value);
  return result;
}

function modulesForProfile(profile) {
  const settings = profile?.modules;
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return [];
  return Object.entries(settings).filter(([, enabled]) => enabled === true).map(([file]) => file);
}

function createProfileResolver(root, base, profiles) {
  const byActor = new Map((Array.isArray(profiles) ? profiles : []).map(profile => [String(profile.actor), profile]));
  return actor => profileRuntime(root, base, modulesForProfile(byActor.get(String(actor))));
}

module.exports = {
  moduleCatalog,
  moduleRuntimeStart,
  moduleRuntimeEnd,
  normalizeModuleSet,
  compileModuleRuntime,
  profileRuntime,
  modulesForProfile,
  createProfileResolver
};
