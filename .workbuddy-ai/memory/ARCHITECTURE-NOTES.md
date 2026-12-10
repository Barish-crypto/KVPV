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

## Codebase facts (đo 2026-12-08 — số dòng trôi sau mỗi build, mở file xác nhận lại)
- **State**: `reason` là LOG không phải state (`T.reason` 154 giá trị / 0 check); `blocking` là derived flag reset đầu mỗi tick. Máy thật object-or-null: `T.pending` / `T.blocked`. Không persist FSM nào.
- **Event**: KHÔNG có EventEmitter/bus (0 `.emit/.dispatch/.trigger`). "Sự kiện" = cửa giờ trong `EVENT_SCHEDULE` (`03-daily-core:2026`, 30 mục/32 cửa). Chuỗi `hold()` (query, cache 150 ms) → `S.pending` (chỉ `yieldStage` ghi) → `enterOpening()` (ACK = đổi cảnh native) → `cancel(reason)` (13 nhãn). 25 gate site/15 module (18 `hold` + 6 `canStageNow` + 1 `MOVE_ATTACK.hold`). `05-event-manager` khoá **trước khi gửi** `noAckLockMs=90 phút` > cửa 30 phút `diet_tho_hao` ⇒ mất ACK = mất cả cửa.
- **Concurrency**: 1 THREAD (0 Worker/Atomics/SAB); 7 module `await` (62 site), 1 `allSettled`, 0 storage listener. 3 primitive ở `02-scene`: (1) scene lease `state.lease` TTL 4000 ms, 4 owner `combat|stage|daily`, độc quyền nhờ `conflict(who)` **không** nhờ so owner; (2) combat dispatcher 4 lane TTL 1200 ms + `settleMs 250`, `forceClaim` bỏ settle (7 site); (3) stage ownership keyed lease 1–60 s re-entrant. `claim()` = heartbeat (23 site) ≫ withdraw (8) là bình thường. `yieldStageForCombat()` (`02-scene:424`) **luôn false** = dead guard. `bounded()` ở `edge-addon` là `Promise.race`, **không cancel**. 2 tab cùng actor = 2 bundle độc lập.
- **Extension**: KHÔNG content script (0 `content_scripts`, 0 `host_permissions`) — điều khiển bằng `chrome.debugger` (CDP), dữ liệu qua native messaging. 3 `setInterval` top-level chết cùng SW; hồi sinh bằng `chrome.alarms` 0.5 phút. `activeTab` khai nhưng 0 dùng.
- **Perf**: KHÔNG profiler/bench harness (cấm thêm script test/bench). Đo bằng `KVPV_COMBAT_METRICS` (matchedDps/attackWindowContributionDps/rolling10s + bucket dead-time `recovery|dodge|kite|positioning|native_cooldown|skill_readiness|hidden`), `19.status().lanes[*].lagMaxMs`, counters `status()`. **1205 `Date.now()` vs 2 `performance.now()`** ⇒ duration là wall-clock, âm được khi clock step; `lagMaxMs` bị `max(0,…)` che nên chỉ under-report. 531 `.push(` / 530 bound pattern.
- **Security**: chuỗi tin cậy 5 hop `page→bundle→CDP→native host→GitHub`. `gameURL()` (`core.js:1`) hostname bằng đúng `play.choingay.vn` + path `^/1046(?:\/|$)` nhưng cho cả `http:` (P3); `host.cjs:45` check `argv[2]==="chrome-extension://"+id+"/"`; `git-autoupdate.cjs` pin remote regex + `merge --ff-only` + build trong worktree tạm, **không** verify chữ ký (P2); bundle 0 sink (0 eval/Function/innerHTML-write/`__proto__`), 0 runtime dep. Handler `message` duy nhất `08:2905` có `ev.source!==W.parent` ⇒ không phải lỗi.
- **Verify**: 4 lớp, chỉ GATE nằm trong workflow. GATE = `build.cjs` (20 gate + 3 `throw Error` ghi vào bundle ném lúc runtime) chạy mỗi build. SCENARIO `tools/module-scenarios.cjs` 32/127 module — **KHÔNG chạy**. LIVE `live/verify.cjs` — **KHÔNG chạy**. MANUAL đọc `status()` (119/127 module có status, 97 export `*_status`). `scenarios:generate` bắt buộc khi đổi module (`build.cjs:120`). "Build xanh" chỉ chứng minh cấu trúc.
- **Refactor**: không có module graph; coupling qua 261 getter `api.mjs` + `globalThis` trần (1704 string-keyed / 1068 dotted / 157 cả hai). `04-engine` 46.773 dòng = 45,3%, 88 API, 84 API chỉ nó cung cấp. 78 nhóm thân hàm trùng = 33.082 ký tự dư (30.129 là `03`↔`04`), 199 hàm cùng tên khác thân. 8 API >1 chủ ⇒ provider sau thắng ⇒ sửa = đổi hành vi, cần user duyệt. 2 getter chết thật: `KVPV_BUFF_INSPECT`, `KVPV_TOWER_SKILLS`. Shim sinh tự động (841 trampoline, 805 alias, 6501 `__esmLocal`, 208 re-export, 147 `__captureESM*`) **không phải nợ** — dedupe tay phá biên + fail gate.
- **Release**: "release" = build + commit, KHÔNG deploy. 0 tag / 1487 commit; `version` literal `"1.0.0"`. buildId = sha256(path+`\0`+bytes+`\0`, sort)+wasm, 12 hex, phủ cả `build.cjs`; ESM id riêng. 3 artifact byte-identical (FULL = THIEN_QUAN = PB_BOSS_DAILY). **Atomicity FAIL**: `build-edge-addon.cjs` chạy sau atomic commit (`:245`) và `finally` xoá `.bak` khi thành công ⇒ recovery = git. **Determinism FAIL**: esbuild caret + `rust-toolchain channel="stable"`. `runtime-behaviour` luôn BLOCKED. `live/project.cjs` verify sha256 lúc load. `.git/hooks/post-commit` **tự push cả branch và tags** ⇒ không được nói "tôi không push"; tạo tag = publish.

## Dụng cụ đo (untracked, `.workbuddy-ai/output/`)
- `cdp-frame-eval.cjs` — eval mọi execution context; grep đúng `ctx N` (ctx chết trả `null`).
- `tq-timeline.cjs` — 180 mẫu @1 s: histogram `lastReason`, `castAttempts`/s, role type-1 sống. **Chuẩn để biết có damage hay không.**
- `combat-probe.cjs` — role + `property.get(type/occ/hp/position)`, so `actor.pos` vs `mob.pos` ⇒ bắt `d=0`.
- `tq-auto-trace.cjs` — in mỗi lần state đổi: `auto`,`ware`,`alive`,`inm`,`common`,`tqAuto.reason`,`ce/cr/pr/me/dc`.
- `th-ring.cjs` / `th-why.cjs` / `th-watch.cjs` — TH confirm, histogram lý do, log chuyển trạng thái.
