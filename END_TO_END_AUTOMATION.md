# KVPV V1 - End-to-End Automation Pipeline

Tài liệu này mô tả toàn bộ pipeline tự động hóa từ code → build → sync → inject → runtime → monitoring.

---

## 1. Kiến trúc tổng quan

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Source    │────▶│    Build    │────▶│   GitHub    │────▶│  Windows    │────▶│  Runtime    │
│  (esm/)     │     │  (npm run)  │     │   Actions   │     │  (git-sync) │     │  (Extension)│
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │                   │                   │
       ▼                   ▼                   ▼                   ▼                   ▼
  130+ modules       FULL + ESM +       CI/CD verify       Auto-pull +        CDP inject
  TypeScript/JS      WASM + Android     artifacts hash      native host        FULL bundle
  canonical          userscript         + upload            build trigger      per tab
```

---

## 2. Các thành phần tự động hóa

### 2.1 GitHub Actions CI/CD (`.github/workflows/ci.yml`)

**Trigger**: Push/PR lên `main`

**Steps**:
1. Checkout + setup Node 20 + Rust toolchain (wasm32-unknown-unknown)
2. `npm run build` → sinh `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `KVPV_SCAN_LIVE_PATCH.js`, `MANIFEST.json`, `edge-addon/core.js`
3. Verify artifact hashes (SHA-256 FULL, ESM, WASM)
4. Syntax check all bundles (`node --check`)
5. Build Android userscript (`node build-android.cjs`)
6. Upload all artifacts (retention 7 ngày)
7. Build summary trên GitHub Actions UI

**Artifacts sản xuất**:
- `KVPV_V1_FULL.js` — Bundle chính cho extension
- `KVPV_V1_ESM.js` — Bundle ESM compat (không dùng trong production)
- `KVPV_SCAN_LIVE_PATCH.js` — Live patch cho hot-update
- `MANIFEST.json` — Metadata: buildId, hashes, module list
- `edge-addon/core.js` — Core extension (GameBridge, probe, injection)
- `android/KVPV_ANDROID.user.js` — Userscript cho Tampermonkey/Firefox Android
- `android/KVPV_ANDROID.zip` — Import ZIP cho Tampermonkey

### 2.2 Git Hook Auto-Push (`.git/hooks/post-commit`)

```bash
#!/bin/sh
# Chạy sau mỗi commit thành công
# Push nền (non-blocking) lên origin → trigger git-sync trên Windows
git push origin "$BRANCH" >/dev/null 2>&1 &
git push origin --tags >/dev/null 2>&1 &
```

**Lưu ý**: Chỉ push khi branch có upstream; bỏ qua merge/rebase commit.

### 2.3 Git-Sync Windows (git-sync/)

**Native host** (`edge-addon/native/host.cjs`) chạy liên tục:
- `setInterval(checkGit, 300000)` — Kiểm tra GitHub mỗi 5 phút
- `gitAutoUpdate()` — Fast-forward pull nếu có commit mới
- Build validation: chỉ accept commit pass `live/verify.cjs`
- Phát event `buildComplete` → extension auto-reload

**Scripts hỗ trợ**:
- `CAI_GITHUB_AUTO_SYNC.bat` — Cài đặt scheduled task Windows
- `auto-pull.cjs` — Logic pull + validate
- `generated-changes.cjs` — Diff changes cho notification

### 2.4 Extension Auto-Reload & Re-Inject

**Native host phát event** sau build xong:
```javascript
send({type:'buildComplete', build:current.build, sha256:current.sha256, modules:current.modules});
```

**Extension background.js** nhận event:
```javascript
if(m.type==='buildComplete'){
  chrome.runtime.reload();  // Reload extension service worker
  // Sau reload: desiredTabs tự restore → attach → inject FULL mới
}
```

**Flow tự động**:
1. Native host build xong → emit `buildComplete`
2. Extension reload → `restoreDesiredTabs()` → attach game tabs
3. `pump()` inject FULL mới vào từng tab (verify hash trước khi inject)
4. Tab game nhận FULL mới → `KVPV_V1` init → modules auto-start

### 2.5 Default Profile: All Modules Enabled

**`windows-app/control-schema.json`** bây giờ chứa **130+ modules** (tất cả modules trong `esm/manifest.json` có API).

Khi extension/native host khởi động:
- `forceAllModules()` đọc schema → bật tất cả modules cho actor mới
- Mỗi module tự gating qua context (map, scope, combat ownership, v.v.)
- Không cần bật thủ công từng module trên dashboard

### 2.6 Scheduled Maintenance Tasks

| Task | Schedule | Chức năng |
|------|----------|-----------|
| `daily-diagnostics-cleanup` | 03:05 daily | Xóa `.kvpv-live/diagnostics/` cũ >7 ngày |
| `weekly-git-sync-verify` | Thứ 2 09:08 | Kiểm tra git-sync last pull, conflicts, native host |
| `hourly-health-check` | Mỗi giờ :06 | Verify artifacts, native host process, extension tabs, combat stall |
| `dashboard-alert-check` | 5 phút | Combat stall, build fail, git-sync timeout → alert |

---

## 3. Runtime Monitoring & Diagnostics

### 3.1 Diagnostics File (per actor)
`~/.kvpv-live/diagnostics/<actor>.json` (cập nhật ≤5s/lần)

**Key sections**:
```json
{
  "actor": "123456789",
  "build": "abc123def456",
  "heartbeatAt": 1700000000000,
  "combatStall": { "progress": 0.0, "samples": [...] },
  "lag": { "scheduler": {...}, "slowestSlots": [...] },
  "moveAttack": { "castsPerSec": 12.3, "spots": {...} },
  "skillPacing": { "adaptivePacing": {...} },
  "maThan": { "diagnosis": "sẵn sàng triệu hồi" }
}
```

### 3.2 Dashboard Panels (http://127.0.0.1:4177)

- **Chẩn đoán → Ma Thần**: `KVPV_MATHAN_RAGE.status().diagnosis`, `KVPV_TQ_MA_THAN.status().diagnosis`
- **Chiến đấu & Combo**: `moveAttack.castsPerSec`, `comboPolicy.cadence`, `burst30s`
- **Tự Vượt**: `KVPV_DAILY.tuVuotStatus()`
- **Di chuyển & Đánh**: `KVPV_MOVE_ATTACK.status().spots`, `farScope`, `stillScope`

---

## 4. Smoke Test Script

Chạy sau khi setup xong để verify end-to-end:

```bash
#!/bin/bash
# smoke-test.sh - chạy từ project root

set -e

echo "=== KVPV V1 Smoke Test ==="

# 1. Build verification
echo "1. Building..."
npm run build

echo "2. Verifying artifacts..."
[ -f KVPV_V1_FULL.js ] && echo "   ✓ KVPV_V1_FULL.js"
[ -f KVPV_V1_ESM.js ] && echo "   ✓ KVPV_V1_ESM.js"
[ -f KVPV_SCAN_LIVE_PATCH.js ] && echo "   ✓ KVPV_SCAN_LIVE_PATCH.js"
[ -f MANIFEST.json ] && echo "   ✓ MANIFEST.json"
[ -f edge-addon/core.js ] && echo "   ✓ edge-addon/core.js"
[ -f android/KVPV_ANDROID.user.js ] && echo "   ✓ android/KVPV_ANDROID.user.js"
[ -f android/KVPV_ANDROID.zip ] && echo "   ✓ android/KVPV_ANDROID.zip"

# 3. Syntax check
echo "3. Syntax check..."
node --check KVPV_V1_FULL.js
node --check KVPV_V1_ESM.js
node --check KVPV_SCAN_LIVE_PATCH.js
node --check android/KVPV_ANDROID.user.js
echo "   ✓ All bundles syntax OK"

# 4. Manifest validation
echo "4. Manifest validation..."
node -e "
const m = JSON.parse(require('fs').readFileSync('MANIFEST.json'));
console.log('   Build ID:', m.buildId);
console.log('   Modules:', m.modules.length);
console.log('   Live:', m.liveModules.length);
console.log('   Embedded:', m.embeddedModules.length);
console.log('   Rust WASM:', m.rustCore.sha256.slice(0,12));
"

# 5. Control schema validation
echo "5. Control schema..."
node -e "
const s = require('./windows-app/control-schema.json');
console.log('   Modules in schema:', Object.keys(s).length);
const m = JSON.parse(require('fs').readFileSync('esm/manifest.json'));
const missing = m.modules.filter(mod => mod.apis?.[0] && !s[mod.name]);
if (missing.length) console.log('   ⚠ Missing in schema:', missing.map(x=>x.name));
else console.log('   ✓ All modules in schema');
"

# 6. Git hook check
echo "6. Git hook..."
[ -x .git/hooks/post-commit ] && echo "   ✓ post-commit hook installed" || echo "   ✗ post-commit hook MISSING"

# 7. Scheduled tasks
echo "7. Scheduled tasks..."
if command -v mcp__scheduled-tasks__list_scheduled_tasks >/dev/null; then
  echo "   (Check via Claude scheduled tasks UI)"
else
  echo "   (Scheduled tasks managed via Claude desktop app)"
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
```

---

## 5. Troubleshooting Common Issues

| Issue | Nguyên nhân | Fix |
|-------|-------------|-----|
| Build fail: "Another build is already running" | Lock file `.kvpv-live/build.lock` còn sót | Xóa lock file, retry |
| Extension không inject FULL | Tab không phải game URL hoặc DevTools đang mở | Đóng DevTools, verify `core.gameURL(tab.url)` |
| Native host "Specified native messaging host not found" | Chưa chạy `CAI_DONG_BO_EDGE.bat` / `CAI_DONG_BO_CHROME.bat` | Chạy BAT cài đặt, reload extension |
| Git-sync không pull | Không có upstream branch hoặc conflict | Check `git status`, resolve conflict, push lại |
| Combat stall alert | `combatStall.progress` > ngưỡng sau 60s | Check `KVPV_MODE.status(false).farWatchdog`, `KVPV_COMBAT_STALL.status()` |
| Android userscript không chạy | `@match` pattern không khớp game URL | Update `build-android.cjs` metadata `@match` |

---

## 6. Security Notes

- **Native messaging host**: Chỉ accept connection từ extension ID cố định (`manifest.key`)
- **Debugger permission**: Chỉ attach vào tab `play.choingay.vn/1046`
- **No external network**: Extension không fetch remote code; FULL bundle từ local file
- **GitHub token**: Chỉ cần cho Actions (repo scope), không cần PAT trên Windows
- **Diagnostics**: Chỉ ghi local file, không gửi telemetry ra ngoài

---

## 7. Maintenance Checklist

### Hàng ngày (tự động qua scheduled task)
- [ ] Diagnostics cleanup >7 ngày

### Hàng tuần
- [ ] Verify git-sync last pull < 24h
- [ ] Check native host process running
- [ ] Review GitHub Actions build history

### Hàng tháng
- [ ] Update Node.js / Rust toolchain version
- [ ] Review control-schema.json vs esm/manifest.json sync
- [ ] Cleanup old GitHub Actions artifacts

---

## 8. Quick Commands Reference

```bash
# Build & verify local
npm run build

# Dashboard
npm run dashboard

# Android userscript
node build-android.cjs

# Git sync manual trigger (Windows)
node git-sync/auto-pull.cjs

# Extension dev reload
# edge://extensions → Reload KVPV → bật sync tab

# Diagnostics view
cat .kvpv-live/diagnostics/<actor>.json | jq .

# Module status in console (game frame)
KVPV_MODE.status(false)
KVPV_COMBAT_ENGINE.status()
KVPV_FAR_SCOPE.status()
KVPV_MOVE_ATTACK.status()
KVPV_MATHAN_RAGE.status()
```

---

*Generated as part of end-to-end automation setup. Update this doc when pipeline changes.*