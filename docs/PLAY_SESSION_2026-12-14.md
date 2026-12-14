# Supervised play session — 2026-12-14 (smoothness pass)

First supervised session (owner logged in herself; nothing spent: no KNB,
no epic tickets). The activities already existed in code; this pass only
smoothed timing/guards in place. No character/account identifiers here.

## Observed live

- Red dot ≠ free: Thần Binh red dot was a material upgrade. Ambiguous
  figures (e.g. 500/3000, fee vs reward unclear) must block, not guess.
- Dense icons: Túi clicks repeatedly opened Dung Luyện, which auto-selects
  gear (incl. high-tier and thần thú items). Never auto-confirm it.
- Đấu Tiên Duyên free attempt confirmed only via an explicit "Chi tiêu 0".
- Tiên Tôn Đấu Ký only 19:30–19:45; Ghép grey outside the window.
- Trấn Yêu Tháp: quick-match auto-team, auto-climb, victory Đồng ý,
  attempts 1/1→0/1, chest chain via Dùng nhanh popups.
- Con Đường Thí Luyện: chapter card → Tạo đội → Bắt đầu ngay per Động;
  locked Động ("1 ngày sau mở") stops the run; first-clear rewards wait
  behind per-row Nhận buttons in the chapter list.
- Thần Thú Đảo / Vô Hạn Thần Thú: personal instance, unlimited free
  challenges, auto-challenge clears 3 bosses, loot auto to bag, respawn
  countdown ~3h ("Đã tạo mới" = alive).
- Lễ Hội Pháo Hoa: do not light until the final reward is chosen.

## Landed from this session

- `22-confirm-popups`: Dung Luyện quick-fusion is never auto-confirmed
  (`fusion_manual_only`); positive "Chi tiêu N" blocks, explicit
  "Chi tiêu 0" is the only free confirm; skipped popups are cached by
  panel/generation/content instead of re-normalized every 200ms poll.
- `74-tien-ton-native-auto`: adaptive poll — 250ms inside 19:30–19:45,
  up to 30s outside, waking at the window start; VN clock cached 900ms.
  ~86,400 ticks/day → ~6,400; in-window detection ~500ms → ~125ms avg.
- `23-beast-island`: boss death-confirm 5s→2s, unseen-boss grace
  10s→6s, exit retry 15s→8s; the 16ms combat tick now runs at 50ms and
  only while a boss is actually active (main tick 500ms in-fight, 1s idle).
- Tests: `tests/logic/smoothness-session.test.mjs` (4 tests).
