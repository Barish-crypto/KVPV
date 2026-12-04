#!/bin/bash
# KVPV V1 Smoke Test - run from project root
# Usage: ./smoke-test.sh

set -e

echo "=== KVPV V1 Smoke Test ==="
echo ""

# 1. Build verification
echo "1. Building..."
npm run build

echo ""
echo "2. Verifying artifacts..."
[ -f KVPV_V1_FULL.js ] && echo "   ✓ KVPV_V1_FULL.js" || { echo "   ✗ KVPV_V1_FULL.js MISSING"; exit 1; }
[ -f KVPV_V1_ESM.js ] && echo "   ✓ KVPV_V1_ESM.js" || { echo "   ✗ KVPV_V1_ESM.js MISSING"; exit 1; }
[ -f KVPV_SCAN_LIVE_PATCH.js ] && echo "   ✓ KVPV_SCAN_LIVE_PATCH.js" || { echo "   ✗ KVPV_SCAN_LIVE_PATCH.js MISSING"; exit 1; }
[ -f MANIFEST.json ] && echo "   ✓ MANIFEST.json" || { echo "   ✗ MANIFEST.json MISSING"; exit 1; }
[ -f edge-addon/core.js ] && echo "   ✓ edge-addon/core.js" || { echo "   ✗ edge-addon/core.js MISSING"; exit 1; }
[ -f android/KVPV_ANDROID.user.js ] && echo "   ✓ android/KVPV_ANDROID.user.js" || { echo "   ✗ android/KVPV_ANDROID.user.js MISSING"; exit 1; }
[ -f android/KVPV_ANDROID.zip ] && echo "   ✓ android/KVPV_ANDROID.zip" || { echo "   ✗ android/KVPV_ANDROID.zip MISSING"; exit 1; }

# 3. Syntax check
echo ""
echo "3. Syntax check..."
node --check KVPV_V1_FULL.js
node --check KVPV_V1_ESM.js
node --check KVPV_SCAN_LIVE_PATCH.js
node --check android/KVPV_ANDROID.user.js
echo "   ✓ All bundles syntax OK"

# 4. Manifest validation
echo ""
echo "4. Manifest validation..."
node -e "
const m = JSON.parse(require('fs').readFileSync('MANIFEST.json', 'utf8'));
console.log('   Build ID:', m.buildId);
console.log('   Extension Build ID:', m.extension.buildId);
console.log('   Modules:', m.modules.length);
console.log('   Live Modules:', m.liveModules.length);
console.log('   Embedded Modules:', m.embeddedModules.length);
console.log('   Rust WASM:', m.rustCore.sha256.slice(0,12));
console.log('   FULL SHA256:', m.sha256.slice(0,16));
console.log('   ESM SHA256:', m.extension.sha256.slice(0,16));
"

# 5. Control schema validation
echo ""
echo "5. Control schema validation..."
node -e "
const schema = require('./windows-app/control-schema.json');
const manifest = JSON.parse(require('fs').readFileSync('esm/manifest.json', 'utf8'));

const schemaModules = Object.keys(schema);
const manifestModules = manifest.modules
  .filter(mod => mod.apis && mod.apis.length > 0)
  .map(mod => mod.name);

const missing = manifestModules.filter(name => !schemaModules.includes(name));
const extra = schemaModules.filter(name => !manifestModules.includes(name));

console.log('   Modules in schema:', schemaModules.length);
console.log('   Modules in manifest (with API):', manifestModules.length);

if (missing.length > 0) {
  console.log('   ⚠ Missing in schema (' + missing.length + '):');
  missing.forEach(name => console.log('      - ' + name));
} else {
  console.log('   ✓ All manifest modules present in schema');
}

if (extra.length > 0) {
  console.log('   ⚠ Extra in schema (' + extra.length + '):');
  extra.forEach(name => console.log('      - ' + name));
}
"

# 6. Git hook check
echo ""
echo "6. Git hook check..."
if [ -x .git/hooks/post-commit ]; then
  echo "   ✓ post-commit hook installed"
else
  echo "   ✗ post-commit hook MISSING or not executable"
  echo "   Run: chmod +x .git/hooks/post-commit"
fi

# 7. Scheduled tasks info
echo ""
echo "7. Scheduled tasks (managed via Claude desktop app):"
echo "   - daily-diagnostics-cleanup (03:05 daily)"
echo "   - weekly-git-sync-verify (Mon 09:08)"
echo "   - hourly-health-check (every hour :06)"
echo "   - dashboard-alert-check (every 5 min)"

# 8. Native host check
echo ""
echo "8. Native host scripts check..."
[ -f edge-addon/native/host.cjs ] && echo "   ✓ edge-addon/native/host.cjs" || echo "   ✗ edge-addon/native/host.cjs MISSING"
[ -f edge-addon/native/protocol.cjs ] && echo "   ✓ edge-addon/native/protocol.cjs" || echo "   ✗ edge-addon/native/protocol.cjs MISSING"

# 9. Rust WASM check
echo ""
echo "9. Rust WASM check..."
if [ -f rust-core/target/wasm32-unknown-unknown/release/kvpv_rust_core.wasm ]; then
  SIZE=$(stat -c%s rust-core/target/wasm32-unknown-unknown/release/kvpv_rust_core.wasm 2>/dev/null || stat -f%z rust-core/target/wasm32-unknown-unknown/release/kvpv_rust_core.wasm 2>/dev/null)
  echo "   ✓ WASM binary exists (${SIZE} bytes)"
else
  echo "   ⚠ WASM binary not found (run 'npm run build' to compile)"
fi

echo ""
echo "=== Smoke Test PASSED ==="
echo ""
echo "Next steps:"
echo "  1. Push to GitHub: git push origin main"
echo "  2. Watch GitHub Actions: https://github.com/<owner>/<repo>/actions"
echo "  3. On Windows: run CAI_GITHUB_AUTO_SYNC.bat (once)"
echo "  4. Open Edge/Chrome: load edge-addon/, bật 'Bật đồng bộ tab này'"
echo "  5. Open dashboard: npm run dashboard → http://127.0.0.1:4177"
echo ""
echo "Console commands after injection:"
echo "  KVPV_MODE.status(false)"
echo "  KVPV_COMBAT_ENGINE.status()"
echo "  KVPV_FAR_SCOPE.status()"
echo "  KVPV_MOVE_ATTACK.status()"
echo "  KVPV_MATHAN_RAGE.status()"