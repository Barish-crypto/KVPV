# Night TQ profile restore (05:00)

- 2026-12-06 05:00 GMT+7: ran `node scripts/night-tq-profile.cjs --restore`. Saved profiles for both actors existed; CDP 9222 had both game tabs. Actor ...941 `ok:true`, `reason:waiting_user_or_revive` (applied revision still older than requested). Actor ...946 `ok:true`, `reason:desktop_applied`, applied revision matched requested. No browser/tab reload, no new profile created.
