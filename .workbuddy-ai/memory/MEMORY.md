# KVPV Memory (index)
Log: `.workbuddy-ai/memory/YYYY-MM-DD.md`; audit: `CODEBASE_AUDIT.md`. **Order**: đổi code/build ghi cả hai.
Chi tiết: `ARCHITECTURE-NOTES.md` (build/shortcut/policy/tối ưu) · `COMBAT-NOTES.md` (combat/scene/counter).

## Luật cứng (đọc trước mọi việc)
- Verify **chỉ** `npm run build` (+ `node build-android.cjs` khi đổi artifact). Không test/scenario/verify; không thêm script `test`.
- Sửa `esm/modules/*.mjs` rồi build; **không** sửa tay `KVPV_V1_FULL.js`/`KVPV_V1_ESM.js`/`MANIFEST.json`/patch/android.
- `build.cjs` tự chặn lệch manifest/index/scenario/control-schema/cargo ⇒ sửa nguyên nhân, đừng né.
- Không wrapper/style/test mới; chỉ 2 báo cáo `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- Giữ: `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, một cửa sổ = một sender (`01`→`03`→`04`), lane `player|companion|movement`.
- **Mỗi lỗi đơ phải TỰ SỬA** (watchdog trong module sở hữu controller, bounded/cooldown, giữ gate manual/event/UI/dead) + nói rõ tự sửa trong bao lâu.
- Commit ngay trong cùng lượt (kèm build hash), không push.
- **Counter 0 / `castAttempts` đứng yên ⇒ đọc `lastReason`/`modeStatus` TRƯỚC** rồi mới đoán tiếp.
- Bẫy lặp: gate `tqFive?.active()` đã giết 2 tính năng ngoài Tháp — gặp là kiểm tra ngay.

## Live
CDP `9222`, KVPV trong **iframe** `kvpv-tjqy-center.choingay.vn`, `.workbuddy-ai/output/cdp-frame-eval.cjs`; `KVPV_TH300.status()`, `KVPV_V1.build.id`; hot-reload 5–45 s (`KVPV` undefined lúc đó là bình thường). "2 acc" = junction `C:\Users\admin\.kvpv-edge-link`; Default `...946`, Profile3 `...941`.

## Skill user-level (11, cross-link, cùng luật "không test/không bịa")
`kvpv-software-architecture` (cấu trúc, roadmap) · `kvpv-code-review` (phát hiện + verdict) · `kvpv-root-cause` (triệu chứng → fix tối thiểu) · `kvpv-js-node` (ngôn ngữ/runtime) · `kvpv-algorithms` (**chọn** thuật toán + replay quyết định) · `kvpv-perf` (**làm rẻ** thuật toán đã chọn: alloc/GC/tick/cache) · `kvpv-state` (field nào là state, transition, bất biến, recovery) · `kvpv-ext` (`edge-addon/`: MV3, CDP, injection, native channel) · `kvpv-event` (lifecycle sự kiện: calendar → hold → pending → entry ACK → cancel) · `kvpv-concurrency` (1 thread, 3 lease primitive, settle, claim/withdraw, cross-tab void) · `kvpv-performance` (**đo**: instrument sẵn có, CDP profiler, regression giữa build — không sửa). Mỗi skill có `scripts/*-scan.cjs` read-only; số liệu trong `references/` đo tại 2026-12-08 — **số dòng trôi sau mỗi build, phải mở file xác nhận lại**.

**State: `reason` là LOG không phải state** (`T.reason` 154 giá trị / 0 check), `blocking` là derived flag (reset đầu mỗi tick). Máy thật là object-or-null: `T.pending` / `T.blocked`. Không có state FSM nào được persist.

**Event: KHÔNG có EventEmitter/bus** (0 `.emit/.dispatch/.trigger`). "Sự kiện" = hoạt động có cửa giờ trong `EVENT_SCHEDULE` (`03-daily-core:2026`, 30 mục / 32 cửa). Chuỗi: `hold()` (query, không phải lock) → `S.pending` (reservation duy nhất, chỉ `yieldStage` ghi) → `enterOpening()` (ACK = **đổi cảnh native**, không phải return của `rqEtScene`) → `cancel(reason)` (13 nhãn, một writer). 25 gate site / 15 module (18 `hold` + 6 `canStageNow` + 1 `MOVE_ATTACK.hold`). `hold()` gọi 1 s/lần, cache 150 ms. `05-event-manager` khoá **trước khi gửi** với `noAckLockMs = 90 phút` — dài hơn cửa 30 phút của `diet_tho_hao` ⇒ 1 lần mất ACK là mất cả cửa. Bẫy: `cancel()` xoá `S.pending` mà **không** trả `m.auto`, và `resumeIfSafe()` bị gate bởi `S.pending` ⇒ pause mồ côi, còn `reason` lại báo `stage_can_resume_when_idle`.

**Concurrency: 1 THREAD** (0 Worker / 0 Atomics / 0 SharedArrayBuffer). Chỉ 7 module dùng `await` (62 site), 1 `Promise.allSettled`, **0 `storage` listener**. Ba primitive ở `02-scene`, ba tài nguyên khác nhau: (1) **scene lease** `state.lease` một holder, 4 owner (`combat|stage|daily`), TTL 4000 ms, độc quyền nhờ `conflict(who)` chứ **không** nhờ so owner; (2) **combat dispatcher** 4 lane (`player|companion|movement|manual`), TTL 1200 ms + `settleMs` 250, thứ tự priority→firstSeen→sender, `forceClaim` bỏ settle (7 site); (3) **stage ownership** keyed lease 1–60 s, re-entrant theo owner. `claim()` là **heartbeat** (23 site) không phải lock một lần ⇒ claim ≫ withdraw (8) là **bình thường, không phải leak**; bỏ claim thì lane tự free sau 1200 ms. `yieldStageForCombat()` (`02-scene:424`) **luôn return false** — dead guard, không phải bug hành vi. `bounded(task,3000)` ở `edge-addon` là `Promise.race`, **không cancel**. Hai tab cùng actor = hai bundle độc lập, không loại trừ lẫn nhau.

**Extension: KHÔNG có content script** (0 `content_scripts`, 0 `host_permissions`) — điều khiển trang bằng `chrome.debugger` (CDP), dữ liệu qua native messaging. 3 `setInterval` top-level chết cùng service worker; hồi sinh bằng `chrome.alarms` 0.5 phút. `activeTab` khai báo nhưng 0 chỗ dùng.

**Perf đo: KHÔNG có profiler/bench harness** (và cấm thêm script `test`/`bench`). Đo bằng thứ đã có: `KVPV_COMBAT_METRICS` (matchedDps / attackWindowContributionDps / rolling10s + bucket dead-time `recovery|dodge|kite|positioning|native_cooldown|skill_readiness|hidden`), `19-account-features status().lanes[*].lagMaxMs`, counters trên `status()`. **1205 `Date.now()` vs 2 `performance.now()`** ⇒ mọi duration nội bộ là wall-clock, có thể âm khi clock step; `lagMaxMs` bị `Math.max(0,…)` che nên chỉ **under-report**. `edge-addon` đã attach 3 session `Target.attachToTarget` nhưng **0** `Profiler/Performance/HeapProfiler` ⇒ profile CPU/heap đi qua session sẵn có, **không** thêm file vào repo. Growth bounded theo quy ước: 531 `.push(` vs 530 bound pattern.
