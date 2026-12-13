# KVPV — Trạng thái runtime đang bật (chi tiết)

Được `MEMORY.md` trỏ tới. Cập nhật khi bật/tắt policy hoặc đổi con số mặc định.

## KVPV_FREEZE_HEAL (`93-freeze-heal.js`, dashboard nhóm "Hệ thống & hỗ trợ")
Watchdog đơ cast/treo map mọi map. 25 s ⇒ `CAST_STALL_BOT.trigger()` + `resetChain`; 90 s ⇒ map thường `SCENE_ENTRY_GUARD.reenter()` (throttle 180 s), phó bản `exit()`→6 s→`recover()` (02 throttle 10 phút). Vòng xa chỉ soft-heal. Không tự cast/move.

## KVPV_SKILL_HOTKEY (cuối `08`)
- **Bàn phím TẮT mặc định** (`keyEnabled=false`, gồm cả cầu `postMessage __kvpvKey`). Trigger chính thức là API `press('Digit1'..'Digit5'|'KeyQ')` / `cast(id)` → `skillGate` → `runSkillCast` (lane `manual` 100 ms → `mapSkillSweepCommit` → `KVPV_SKILL_CAST_VERIFY.cast`).
- **`gapMs=1`** (trần 1 cast/ms, floor `configure` = 1) — nhịp thật do native cooldown/range gate quyết định.
- `configure({keys:true})` bật lại phím không cần F5. WASD vẫn gate theo `enabled` (không phải `keyEnabled`).
- Monitor (3939) có thanh chiêu **1-5 + Q** gọi đúng `press()` qua `/api/skill`.
- Nút **TỰ** / dòng `Tự tung chiêu` (`skillauto`) = `configure({auto:true})`: timer 10 ms, **10 lần/tick** (Q trước, rồi xoay basic; `autoAttempts` 1..30), **không lưu qua F5**.
- Dòng `Chỉ Tuyệt Học (test)` (`thonly`) = `configure({thOnly:true})`: rỗng hoá `orderedBasic` sau mọi filter ⇒ sweep chỉ còn TH. `pinSkill` (1001..1008) khoá đúng 1 skill; `streamsOn`/`streams` (**1..20, default 20**)/`streamGapMs` mở N timer tự hẹn lại gọi `castSkill(pin)` liên tục, có watchdog `streamWatchdog` (1 s) re-arm nếu cả chuỗi chết. Không bypass cooldown/range/target/ACK.

## Rate / cooldown
- `CAST_RATE_LIMIT = 1e29`, tắt bằng `KVPV_MAX_CASTS_PER_SEC=14`.
- `forceThCooldownZero()` **mặc định BẬT** (lệnh 2026-12-13; gate `KVPV_TH_COOLDOWN_ZERO===false` mới tắt được). Chỉ zero row TH 1001-1008 (`row[1]`,`row[2]`,`ST.thCastAt`); server vẫn giữ cooldown riêng. **Theo dõi `thRejectHeld`**: lần bật 2026-12-10 nó làm reject 35→39 trong 5 s (acc ...941) vì che timer thật của client. Chụp `row[2]→ST.thRealDur` chạy vô điều kiện.
- `KVPV_TH_REJECT_BACKOFF_MS = 0` (tắt hẳn backoff tự chế).
- Cooldown TH thật: 1001=7000, 1002=10000, 1003=13000, 1004=15000, 1005=17000, 1006=24000, 1007=30000, 1008=20000 ⇒ 0,5703 ult/s; TH = 11,8–32,4 B/attempt vs basic 8001 = 7,51.
- Xoay skill: `hitRotate` **TẮT**; Tháp xoay bằng `comboPolicy.cadence` = `P.tuyetHoc.weave` = 1 (2 cổng: `08:2824`, `08:4322`; fallback `||2` cố ý). `cadence=1` biến `return -1` thành "đứng im tới hết cooldown" ⇒ đã vá `thReject()` trong nhánh sweep.
- Ask gap: `KVPV_ASK_GAP_MS = 10`, `KVPV_FAR_ASK_GAP_MS = 10`, `comboPolicy.burstThGapMs = 10`, `CFG.basicAskMs = 10`, `CFG.tqThPaceMs = 1`.

## Skill
`kvpv-principal-engineering-orchestrator` (manager) + 15 chuyên gia. Output `scripts/*-scan.cjs` là **candidate**, phải xác nhận trong source (scan từng báo sai "missing stop() with timers" cho 6 module thực ra đều có clear).
