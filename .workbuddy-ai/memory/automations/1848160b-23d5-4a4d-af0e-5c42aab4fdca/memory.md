# Night TQ profile — execution log

## 2026-12-06 02:40 (GMT+7)
- Ran `node scripts/night-tq-profile.cjs --night`; exit 0.
- One game tab found on CDP 9222: actor `10228867268946`.
- Backup saved to `.workbuddy-ai/output/night-tq-profile-10228867268946.json`.
- Applied night profile: `ok=true`, `reason=desktop_applied`, 19 modules disabled, `stageAuto=true`.
- No browser opened, no tab reload, no source profile edited.

## 2026-12-06 03:31 (GMT+7) — user asked "chạy lại"
- Reran `--night`; both tabs now present: `...941` and `...946`.
- Both applied `ok=true`, `reason=desktop_applied`, 19 modules disabled, `stageAuto=true`.
- Protected the existing `...946` original backup from overwrite during rerun; both backup files still hold the original profile (19 modules enabled). No temp files left.

## 2026-12-07 02:21 (GMT+7)
- Ran `--night`; both tabs on CDP 9222 (`...941`, `...946`), exit 0.
- `...941`: ok=true, reason=`waiting_user_or_revive`, 19 modules disabled, stageAuto=true (applied hash still original → handoff queued).
- `...946`: ok=true, reason=`desktop_applied`, 19 modules disabled, stageAuto=true (applied == requested).
- Backups in `.workbuddy-ai/output/` still contain the original desktop profile (98 modules enabled) for both actors. No browser opened, no reload, no source profile edited.

## 2026-12-08 14:14 (GMT+7)
- Ran `--night`; both tabs found (`...941`, `...946`), exit 0. 19 modules flagged off, stageAuto=true in the requested profile.
- JSON showed `ok=true` but `reason=desktop_apply_error`, `applied=""` for both actors: the night profile was NOT applied.
- Read-only CDP status identified the cause for both: `install 74-tien-ton-native-auto.js: ReferenceError: kvpvVnSecondParts is not defined` (localVN/probe/status4/stop chain).
- Backups re-saved to `.workbuddy-ai/output/` with 98 enabled modules (desktop original). No browser opened, no reload, no source profile edited.
