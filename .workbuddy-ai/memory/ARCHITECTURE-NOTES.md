# KVPV — Build, shortcut, policy (chi tiết)

## Build
- Source `esm/modules/*.mjs` → `npm run build` (FULL/ESM/MANIFEST + Edge `live/core.cjs`), rồi `node build-android.cjs`.
- `build.cjs` chặn: `.mjs` lệch manifest, import/init order lệch, `00-module-scenarios.mjs` cũ (chạy `node tools/generate-module-scenarios.cjs`), control module ngoài manifest, cargo wasm fail.
- `moduleCatalog` extras: `01-red-dot-module.js`, `72-desktop-control.js`, `09-modes.js` (thiếu 72 ⇒ FRAME ERROR). Xoá `require.cache[desktop-controls.cjs]` mỗi lần đọc schema.
- `install.ps1` phải stop host giữ EXE trước csc (CS0016).
- `.gitignore` bỏ `.workbuddy-ai/output/*`, giữ `.workbuddy-ai/memory/`. Hook `post-commit` tự push ⇒ đổi tên `.disabled.dmg` trước commit.
- Profile đêm: 22:00 `node scripts/night-tq-profile.cjs --night` (lưu profile gốc vào `.workbuddy-ai/output/`), 05:00 `--restore`. Giữ `01-red-dot-module.js`, `99-manual-entry.js`, `03-daily-core.js`, `09/11/12/72` để TQ không gãy.

## Policy / quy ước
- Extend code có sẵn; không wrapper/style/test mới; giữ API/gate. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Expert "tối ưu module": `~/.workbuddy-ai/plugins/marketplaces/my-experts/plugins/module-optimizer` (skill `module-optimization-sop`).
- Mẫu tối ưu chuẩn: cache `Intl`/`toLocaleString` theo bucket UTC (VN không DST); formatter `vi-VN` dùng chung **không** set `timeZone`; `00-far-scope.status()` cache snapshot 4 ms rồi trả copy.
- Không KNB/fee/GM/holy. Host 98 ON; popup 200 ms; `EVENT_SCHEDULE.priority` số nhỏ quan trọng hơn; không đụng `deferInBossScope()`.
- `01.safeContext()` cổng duy nhất. `exit(reason)` = API thoát duy nhất (`ok:true` chỉ mới gửi). `forceClaim()` cấp cứu.
- `09` cache native selection dùng `selectionKnownSet`, fingerprint gồm **mọi id**. `11.tqBossProof` cache = `autoVuot._tqBossProofCache`.
- Red-dot 141 Thám hiểm: "xong nhanh" khi `_Ba.__W._$J.inst.getPrigeState(1)===2` (chỉ actor chính) → `_Ab._VIt.inst.onKeyFinshAdventure(id)` cho `getAllIds()`; gate native privilege.

## Dụng cụ đo (untracked, `.workbuddy-ai/output/`)
- `cdp-frame-eval.cjs` — eval mọi execution context; grep đúng `ctx N` (ctx chết trả `null`).
- `tq-timeline.cjs` — 180 mẫu @1 s: histogram `lastReason`, `castAttempts`/s, role type-1 sống. **Chuẩn để biết có damage hay không.**
- `combat-probe.cjs` — role + `property.get(type/occ/hp/position)`, so `actor.pos` vs `mob.pos` ⇒ bắt `d=0`.
- `tq-auto-trace.cjs` — in mỗi lần state đổi: `auto`,`ware`,`alive`,`inm`,`common`,`tqAuto.reason`,`ce/cr/pr/me/dc`.
- `th-ring.cjs` / `th-why.cjs` / `th-watch.cjs` — TH confirm, histogram lý do, log chuyển trạng thái.
