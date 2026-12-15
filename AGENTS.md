# KVPV V1 - GitHub Extension

## Project Overview

This repository contains the source code for the KVPV V1 automation tool, designed for the game "KVPV". The tool provides automation for various aspects of gameplay including combat, boss fights, daily activities, and more.

## Singularity (current architecture)

Game client casts skills natively. The extension must **not** reintroduce skill selection, `selectSkill()` / `combat()` senders, combo/TH300/cast-stall, companion cast, or PvP cast controllers.

Combat position duty is **stand off at 310** (`09-range-keeper310.mjs` / `KVPV_RANGE_KEEP310`). Optional Singularity cast path: opt-in **`KVPV_RECURSIVE_CAST`** (`92-recursive-cast.mjs`) with recursive self-measure / self-tune (`autoTune`) — do not reintroduce TH300/combat-engine/PvP cast stacks. Keep activity modules (Daily, Thiên Quan, bosses, red-dot, quests, events) **continuously on, day and night** — night TQ-only (22–05) is opt-in only (`KVPV_TQ_FOCUS.configure({nightAuto:true})`, default off since 2475b64); monitor ON means `enabled`, temporary waits show in the reason column. Control: `npm run monitor` → `http://127.0.0.1:3939`. Rule: `.cursor/rules/singularity.mdc`.

## Repository Structure

```
KVPV_TU_DONG_GITHUB_EXTENSION/
├── src/                  # ⚠️ LEGACY SNAPSHOT — do not use for builds or changes; see src/README.md
├── esm/                  # Canonical ESM modules and runtime entry
├── edge-addon/           # Edge browser extension
├── git-sync/             # GitHub auto-sync tools
├── KVPV_V1_FULL.js       # Generated, consolidated runtime bundle
├── build.cjs             # Build script
├── package.json          # Project metadata and scripts
├── README.md             # Project documentation
└── AGENTS.md             # This file - Project Map
```

## Key Scripts

- `npm run build` - Generate FULL, ESM, MANIFEST, and the Edge addon core from the ESM source.
- `node build-android.cjs` - Regenerate the Android userscript and import ZIP from the current FULL artifact.
- `npm test` runs the forensic harness (`tests/forensic/`) plus `scenarios:check`; CI runs it on every push/PR to main. Still do not run `node live/verify.cjs` or open the game/browser unless the user explicitly asks.
- Use read-only source review and `npm run build` as the only validation. Do not open the game/browser or run live mode unless the user explicitly asks.

## Development Workflow

1. Edit canonical source files in `esm/modules/*.mjs`; update `esm/index.mjs` and `esm/manifest.json` when adding, removing, or reordering modules.
2. Optimize the edited module and its directly affected hot paths for runtime cost (see "Code Optimization" below); do not change behavior, ownership, gates, or policy.
3. `npm run build` bundles the ESM source into `KVPV_V1_FULL.js`. The extension does not run the ESM artifact.
4. The Edge addon loads KVPV Live FULL (`KVPV_V1_FULL.js`) for every character. Do not inject `KVPV_V1_ESM.js` or rebuild a per-character ESM runtime.
5. Keep `src/` as a legacy reference only (see `src/README.md`); never use it as the source for new changes or builds. Module catalog labels in `01-red-dot-module.mjs` now reference `esm/` paths.
6. After every code change, create a git commit immediately without asking. Include the build hash in the commit message when relevant. Do not push unless the user explicitly asks.

## Code Optimization (all modules)

- Apply optimization across every canonical module in `esm/modules/*.mjs`, not only the file being edited: remove dead branches, redundant lookups, repeated `status()`/`configure()` calls, and per-tick object/array/string construction in hot paths.
- Keep behavior identical: ownership, scene/map gates, cooldown/rate limits, resource protections, native RPC signatures, server ACK waits, and every user policy guard stay unchanged. Optimization must never bypass a guard (including `false && ...` cooldown/animation forcing), reintroduce removed presets/APIs, add a second sender, or change combat/dispatch arbitration.
- Prefer cheap cached booleans/numbers (for example `KVPV_TH300_RUNNING`) over building full status objects inside tight loops; cache scope/status snapshots per tick and reuse them; self-reschedule timers to idle intervals when their scope/target is absent.
- Keep `initialize()` and module load work minimal and side-effect safe under the host's fast rebuild: declare locals before use, wrap `receive()` in try/catch, use `__safeInit`, record errors in `KVPV_INIT_ERRORS`, never `delete window.KVPV_*`, and clear timers in `stop()`.
- Do not optimize by deleting bounded read-only diagnostics, stubbing scope constants, or merging controllers owned by different modules. Preserve module boundaries and manifest order.
- No test, benchmark, verify script, regression pin, or export check is required for optimization work. Review the source, rebuild with `npm run build`, and commit.

## Strict Minimal Code Policy (mandatory)

- Before creating any file, module, class, function, wrapper, manager, factory, adapter, registry, or layer: prove the capability does not already exist, cannot live in an existing module, and cannot reuse existing code. Prefer extending or fixing existing source over adding new source.
- Never create a wrapper that only forwards one call, a manager that only calls another manager, a factory with one implementation, an adapter without a real compatibility need, a utility duplicating existing code, a module holding a single function that belongs in an existing module, or redundant config/registry entries.
- Do not split code into more modules unless responsibilities are genuinely different. Do not merge policy-owned controllers just because their code looks similar. Do not rewrite the system for style-only changes.
- Deletion requires proof: check static imports, `esm/index.mjs` fan-out, manifest schema/bootstrap, runtime registration, dynamic imports, event listeners, reflection, and generated bundle inclusion. A missing static call is not proof of dead code.
- `CODEBASE_AUDIT.md` and `OPTIMIZATION_REPORT.md` are user-requested audit artifacts and are allowed; do not add other ad-hoc report/diagnostic files.
- Validation is `npm test` (forensic + logic/security + scenarios) plus `npm run build`; keep tests green.

## Commit discipline

- Code changes, generated bundle rebuilds, and project-instruction updates must be committed in the same turn in which they are made. Do not include test results in commit messages.
- Never leave a code change uncommitted waiting for a later request. The user explicitly required this on 2026-11-24 after a rollback became impossible because focus changes were never committed.
- Do not push to GitHub unless the user asks.

## Bot team operating model

- Apply the "specialized bots + manager bot" rule here: one narrow owner per job, a manager that coordinates and enforces load limits. Do not hand one bot the whole combat + dashboard + build + docs workload; it will start dropping tasks.
- Runtime manager is `esm/modules/00-bot-manager.mjs` (`KVPV_BOT_MANAGER`), booted first. Specialists self-register with `register({id,role,owns,capacity,minIntervalMs,handle})`; work is requested with `delegate(role,{kind})`; `finish(taskId,result)` closes deferred work; `status()` is bounded and read-only.
- Registered specialists: `far-scope` (scope-detection), `combat-dispatch` (dispatch.status), `team-coordinator` (team.status). Add a role in the module that owns that job; never add game behavior inside the manager.
- The manager must not call `combat()`, `selectSkill()`, `moveTo()`, RPCs, pick targets, hold a combat lane, bypass `scene.combat.claim()`, or create timers. It only routes, applies capacity/interval limits, expires stale tasks, and reports status.
- Thiên Quan tự vượt (Abigail, 2026-12-16, both accounts stopped): native auto setter only challenges when written at `curWare===cfg[2]`, so `11-auto-tianquan` maintains/re-arms the flag in a live wave and rewrites it once per level|wave at equality; complete+empty holds auto through a 10s grace for the server curLv setter. Module 11 ON self-heals a stale tuVuot lock; `62-resume-stage.stop()` must never lock Tự Vượt; absent profile `stageAuto` means allowed (`stageAuto!==false`); 03/04 observe and the 04 night pause must not clear native auto inside a far ring / while TQ requested. Blind/no-cast exit clock accumulates before policy gates and may exit despite `model.auto` after its window.
- Far-ring movement circular wait (Abigail live 2026-12-16, module ON but actor stood still close to boss): 08 re-arms the ring-recovery window every tick while its own move is gated (HitRun phase/movement claim/cast band) and the orbit used to skip whenever the window was armed, so nobody issued the radial waypoint. Orbit now only grants an armed window 700ms grace while off-band, then falls through to hard standoff (`ringWaitRecoveries`); keeper310 self-issues the exact-goal radial waypoint after 1.2s off ring (d<hold-2 or d>hold+5, no centre tap) as `ring_self_recovery_*` with `moveDiag.offBandMs/ringSelfMoves`.
- WSAD movement binding removed entirely (Abigail, 2026-12-16, "tắt luôn gán phím WSAD"): no KeyW/KeyA/KeyS/KeyD handler in `08-range-evidence`, no keeper310 manual-move bypass, and the top-page key bridge (`live/core.cjs` -> `edge-addon/core.js`) forwards only Digit1-5/KeyQ skill keys. Far-ring movement is autonomous (orbit standoff + keeper self-recovery + 08 ring recovery) and must never depend on a held key; do not re-add keyboard steering.
- Module priority tiers (Abigail, 2026-12-15): every module is in exactly one tier in `00-bot-manager.mjs` (`MODULE_TIERS`, unknown files fail safe to P3) — P1 safety/timed-events/combat/movement, P2 daily/red-dot/boss progression, P3 background rewards/upgrades/scans — so enabling all modules cannot conflict. Shared resources (`scene`, `ui`, ...) are leased via `KVPV_BOT_MANAGER.acquire/release/canRun`: higher tier preempts, same tier is first-come until expiry, lower tier yields with reason `waiting_priority_tier<N>_<file>`; no timers, lazy expiry. `72-desktop-control` starts P1->P3 and stops P3->P1; manual profile off always wins and tiers never start a module or re-enable the seven no-touch systems. `62-event-priority` holds the P1 `scene` lease while its event hold is active and red-dot dispatch yields to it. Combat lanes stay with `KVPV.core.scene.combat.claim()` — tier leases arbitrate progression/scene ownership only, never cast selection. Monitor (`monitor-local.cjs` + extension popup via `live/core.cjs` moduleMonitor) groups modules P1/P2/P3 with on/total counts, current lease holders, human-readable `Chờ P<N> · <file> đang giữ quyền` waiting reasons, running build id, `TẮT TAY` for manual profile-off, and the seven-system no-touch lock line; an old tab build without tiers shows a need-F5 note instead of empty groups.
- Development workflow: the assistant acts as manager bot, dispatches scoped read-only audits to combat / dashboard-config / build-and-optimization specialists, then synthesizes before editing. Keep each specialist brief narrow and self-contained; implementation, build, and commit stay centralized in the manager turn. No build-test role and no test/verify step.

## Red-Dot Automation: Current Refactor Direction

- The dedicated red-dot source of truth is `esm/modules/01-red-dot-module.mjs`. It owns red-dot catalog mappings, active-ID detection, direct red-dot handlers, pending/ACK state, and the red-dot priority gate. `esm/modules/44-red-navigator.mjs` owns UI navigation and parent/child routes. `esm/modules/01-parallel-actions.mjs` is not the place to add new red-dot feature handlers.
- For each feature the user points out, trace the UI hierarchy and exact red-dot ID in the checked-in devtool source before coding. Verify the model, config lookup, item/material requirements, level gates, native RPC signature, and server acknowledgement path; do not infer an ID from a nearby feature.
- Move the requested handler into `esm/modules/01-red-dot-module.mjs`, register it against its verified red-dot ID, and ensure it only runs while that ID is active. Keep per-feature pending, timeout/no-retry, cooldown, safe-scene, user-UI, and popup guards consistent with existing direct handlers.
- After moving a handler, remove or disable only that feature's old registration/handler in its former module so it cannot run twice. Keep unrelated functions in the former module intact. The user may request broader cleanup of old modules later; do not delete whole modules during an individual migration.
- Preserve the verified native RPC and its argument format, server acknowledgement behavior, context gates, rate limits, and material protections. Do not mark an item automatic unless an actual handler exists. Update the red-dot status/catalog route to name the central handler.
- Confirmed Soul/Phụ Hồn red-dot mappings: `27` Thần Binh, `33` Linh Dực, `148` Thời Trang, `155` Linh Tí, and `646` Phi Phong. Keep `646` mapped to Phi Phong; it is not Thần Binh. These are separate from automatic level-up.
- Other confirmed migrated actions: `20` Tiên Thể, `167` Tiên Đơn, and `63` Rã Phù Văn. Keep their model and RPC mappings documented in the red-dot module when changing them.
- User-authorized Ma Thần actions: `657` Huyết Mạch uses `_Ba._u3._ern.ins.SpiritEquipBloodLineage()` only with a valid next level and at least one required item; `656` Phệ Hồn waits for server-synced Hồn Lực and an eligible native red-dot state before `_Ba._u3._ern.ins.SpiritEquipOneKeySoulEatingUP()`. Wait for server state acknowledgement and do not invent a separate claim RPC (none is present in the inspected client network methods).
- User-authorized Ma Thần Nộ on every map: for an eligible type-1 Boss, require the active actor, an owned form, and full free rage; yield to manual operation and event priority, send native `Transforming()` once per charge, and never spend KNB. `KVPV_TQ_MA_THAN` owns type-1 Boss requests and `KVPV_TRANSFORM10` must defer to it there; other target categories remain with the general transform module. While transformed, allow only skills from the current native form model through the native selector, cooldown, and range checks; keep the 310 ring in Linh Lung, Phù Văn, and Thiên Quan, and let each other map's existing controller retain its native range policy.
- HARD POLICY (Abigail, 2026-12-15): never touch Thần Binh, Thời Trang, Linh Dực, Linh Tí, Phi Phong, bồi dưỡng Linh Thú, bồi dưỡng Ngự Thú — upgrade, illusion, soul, rank/refine/formation alike. Their red dots are catalog-only (`levelUpOff` in `01-red-dot-module.mjs` drops handlers; controls cannot re-enable); 04-engine quest feed executors and appearance-auto stay off. This supersedes earlier authorized Linh Thú/Ngự Thú red-dot actions.
- User-authorized Pháp Thuật → Tuyệt Học quick-up: red dot `19`, native `_Ba._Jtt._unt.ins.addSkillLevelOfAll()` (`TdKP`). Require an active red dot, character level gate, a skill below `maxlv`, and enough `90530001` currency for the native configured skill cost; wait for server skill-state acknowledgement before another request.
- User-authorized Pháp Bảo quick-up: red dot `14`; native `TXio [0]`, only when the game reports an eligible Pháp Bảo that is already activated, below max level, and has enough configured fragments. Wait for server state acknowledgement before another request.
- SVIP free rewards use red dot `325` in the central module: claim one eligible tier reward at a time, then the daily reward through native `getSvipAward(level)` / `getSvipDayAward()`; never purchase or top up. Keep it in the red-dot dispatcher and wait for server state acknowledgement.
- Daily free Treasure uses red dots `260` Trang Bị/type `0`, `261` Pháp Bảo/type `4`, `262` Phù Văn/type `3`, `263` Đỉnh Cao/type `1`, `264` Tinh Thạch/type `2`, `265` Tiên Duyên/type `9`, `266` Thánh Tôn/type `10`, `267` Quái Bàn/type `11`, and `680` Thánh Trang/type `15`. In `esm/modules/01-red-dot-module.mjs`, only call native `c_sendXunBao(0, true, false, type, false)` when that exact red dot is active, the feature is open, and `isFirst(type) === true`; wait for `xbRep` and `isFirst` server acknowledgement. Never consume keys, currency, or 100-draw rewards. `esm/modules/56-free-treasure.mjs` is a compatibility stub and must not send requests.
- User-authorized Biến Thân automation is mapped to `234` level-up, `230`-`233` Ảo Hóa, and `235` skill upgrade/activation. User-authorized Lôi Đình level-up is red dot `238`, using `ThunderEquipUpgrade(id, pos)` only after the native material and prerequisite checks; `239` Lôi Đình rank-up remains disabled. Keep these handlers in `esm/modules/01-red-dot-module.mjs`, verify material/condition gates, and wait for server state to change.
- Keep the extension runtime behavior in scope. The user said `windows-app` is not needed for this work; do not modify it.
- Preserve the user's upgrade policy: automatic *level-up* is off unless explicitly requested. Keep automatic level-up/breeding/illusion/soul disabled for Divine Weapon, Fashion, Wings, Ling Ti, Cloak, Mount/Ngự Thú, and Spirit Beast/Linh Thú (hard policy above). The user explicitly authorized Biến Thân level-up, Ảo Hóa, skill upgrade/activation, and Lôi Đình level-up through the red-dot handler; Lôi Đình rank-up remains off.
- When `01-quest-priority.mjs` temporarily pauses side work for a verified level-up quest, leave the user's `enableVinhDu` and `enableDaoTri` settings intact so their existing time-window scheduler can preempt quest farming; continue pausing untimed side work and restore saved settings normally. For overlapping eligible events, choose the earliest closing deadline; never overwrite an active event job before its existing ACK/completion path finishes. Manual-only event reservations must remain reminders (never auto-enter) and use the same earliest-closing order.
- Builds and tests are expected after source changes (`npm test` must stay green). Do not open the game/browser or run live mode unless the user explicitly asks.

## Runtime Diagnostics and Recovery

- `esm/modules/32-combat-stall.mjs` provides a read-only combat snapshot through status APIs. The dashboard, report pipeline, diagnostics writer, party relay, and `39-executor-report.mjs` were removed and must not be reintroduced.
- `combatStall.progress` compares repeated target-HP samples. An unchanged target can only be reported as a low-confidence possible stall after at least four samples and 60 seconds; this is not proof of a freeze.
- Diagnostics may report evidence and a suggested next check, but must not issue game commands, trigger recovery, or modify source automatically. Keep any existing recovery allowlisted and explicit.
- Preserve diagnostic privacy and bounds: expose only bounded, actor-scoped status through globals/console; do not add diagnostics files, reports, arbitrary paths, commands, or unbounded history.
- Combat skill observation across maps may record the actor's native `1039` cast signal, map, and bounded skill history. It must not replace or reorder native skill selection, modify cooldowns, or become a competing sender; PvP and map-specific controllers retain ownership.
- In the checked-in client, `selectSkill()` advances the chosen skill row's next-ready timestamp. Before calling it, combat code must read-only preview the native selector result and skip the call if that result is disallowed or near its cooldown boundary. Report that candidate separately from `lastNativeSelectedSkill`, which is reserved for an actual selector call. Call it at most once per attempted attack, only after target/range/cooldown and priority checks, then immediately pass that exact result to native `combat()` without an intervening async boundary.

## Combat Controllers and Ownership

- Keep combat changes in the canonical modules: `09-combat-engine.mjs` owns unified boss combat, `12-basic-outside.mjs` owns outside-map/Road basic combat, `50-companion-combat.mjs` owns companion attacks, `75-pvp-luofeng.mjs` owns Lạc Phong observation/optional dodge, and `84-basic310-universal.mjs` owns the 310-distance and Crystal-map basic controller. Trace startup order and call sites before moving behavior between them.
- Use `KVPV.core.scene.combat.claim()` as the shared dispatch arbiter. Respect its player/companion lanes and priority/settle result; a controller that does not own its lane must not select or cast. Keep target acquisition, movement, and combat-send ownership with their existing controllers; avoid duplicate senders and overlapping hooks.
- The checked-in native selector's `selectSkill()` delegates to `_f7t()`. `_f7t()` can advance a ready row's next-ready timestamp and mutate the selector cursor, so neither method is a read-only preview. Preview by reading the selector state without invoking either; continue scanning past cooling rows so a later ready row is not delayed, then validate the exact candidate against policy and cooldown-boundary rules.
- For companion attacks, preview the selected companion's own native selector state, then set the intended target and pass native target/range/cooldown and ownership checks before calling `selectSkill()` once. If the returned skill differs from the preview, do not cast it. Otherwise pass that exact result immediately to the same companion's native `combat()` in the same synchronous attempt; do not insert an async boundary or invent cooldowns/RPCs.
- Keep Basic310's general-map standoff policy and Crystal-map range policy distinct. Crystal map `2992` / scene type `35` keeps native range and no standoff, and uses the same skill thường plus Tuyệt Học sweep as every other PvE map. Keep controller priority and target/context checks ahead of any selector mutation.
- The user confirms basics `8001–8005` are the continuous skill thường on every in-game PvE map the existing controller already owns. Cast ready native `8001–8005` rows without an extra component-animation wait. Keep native jump/sprint `8006` out of the automatic combo roster by default (`jumpInBasic:false`); it arms the 2.5s ring-return hold and reads as a freeze after one full cycle. Opt in with `KVPV_COMBO_POLICY.configure({jumpInBasic:true})` and only offer it when its native row is ready; far-ring bosses still require `farRingJump:true`. Sweep every learned Tuyệt Học `1001–1008` without waiting for that skill's native cooldown. Send up to five ready skill thường candidates per ask, and keep the basic-first policy before each Tuyệt Học ask. Give the selector a copy of the Tuyệt Học row so the real cooldown timestamp is not rewritten. Measure the next ask from the previous send and do not ask sooner than the shared 10 ms ask gap; the combat loop may wake sooner so the send lands on that deadline. After a real jump/sprint cast, PvE combos must not ask for another skill until the actor is back on the 310 ring; standing in melee after that skill lets the boss kill the character. Leave variety 2 and 3 skills alone because native `combat()` opens a panel for them. Stage-4100 basic-solo remains an explicit opt-in. PvP controllers keep their own ownership. Readiness for skill thường is the native skill-row timestamp. For a non-basic native selector boundary, the combat engine may estimate the time remaining, apply a bounded EWMA of observed timer overshoot, and use a bounded, progressively shorter poll interval; this is scheduling only, not a readiness override. Companion fallback scanning may adapt between 1 and 8 ms near a native readiness boundary, while its player-cast event path remains immediate. Preserve the native selector readiness rows, target/range checks, and combat ownership. Skill thường still uses its real ready row. Tuyệt Học does not wait for `combat.isCooldown()` and must not rewrite the real cooldown row. PvP controllers keep their own ownership and target rules but use the same native jump `8006` roster. The shared sweep defaults to `source:'native'`: the runtime `_rtt`/`_wet` order is the fallback roster, verified damage may only reorder within that native membership, and `8006` stays last; `configure({source:'custom'})` restores the configured `basicOrder`/`thOrder` fallback for A/B comparison. Apply this on every map: PvE controllers go through the shared sweep; PvP controllers keep their own ownership and native `_f7t(pool)` selection but must use `KVPV_COMBO_POLICY.fallbackOrder()` and call `captureRows(selector)` so the dashboard follows the active map.
- Outside-map adaptive ranking may use only directly matched, actor- and target-scoped damage samples. Rank by an EWMA over at most 12 recent matched hits (`alpha=2/13`), falling back to lifetime mean; keep its minimum-hit and exploration gates, and never treat an unmatched cast as a miss.
- `12-basic-outside.mjs`'s cooldown/animation forcing remains hard-disabled (`false && ...`). Basic-priority mode does not authorize bypassing native cooldown or forcing animation state; do not remove that guard as a cleanup or performance optimization.
- The opt-in Holy Relic proc tag is the only bounded exception to the 310 standoff: both the combat ring and `09-range-keeper310.mjs` consume the same `KVPV_COMBO_POLICY.holyProcTagGoal(current)`. It must stay disabled by default, end after one real native cast via `holyProcTagCast()`, and hand the actor back to the 310 keeper. Never synthesize or directly cast variety-2 proc rows such as `3022/3032`.
- Lạc Phong PvP remains observe-only unless `start({autoDodge:true})` is explicitly selected. Only use verified PvP opponents and event context; pause under HongHoang/other owners, keep any dodge bounded to native movement, and never turn observed remote skill signals into attack sends or assume they are reliably replicated.
- Keep `75-pvp-luofeng.mjs` separate from PvE combat ownership. PvP controllers and map-specific combat retain ownership; changes must not take over native target selection, reorder the player's skill rotation, or add a competing combat sender.
- Direct PvP cast callers must use `KVPV_SKILL_CAST_VERIFY.cast/track` and `chainArm()` before dispatch, so strict chain cannot be bypassed by a controller that skips the shared sweep. Never arm a token for a skill that will not be tracked by the same cast.

## Bundle and Source Consistency

- `esm/index.mjs` and `esm/manifest.json` define the ESM module catalog and initialization order; update both when adding or moving a module. `initializedModules` is grouped by startup priority: safety/policy, core/map, red-dot/tasks, combat, daily/rewards, utilities, then PvP. Keep the entry initializer calls in exact manifest order.
- Do not hand-edit generated FULL, patch, or extension bundles; rebuild them from ESM sources with `npm run build` after source changes. No separate hash-verification step.
- Avoid unrelated cleanup or changes, especially to `windows-app`, game assets, sync configuration, or existing user modifications.

## GitHub Integration

The project includes a `git-sync/` directory for automatically syncing code from GitHub to Windows. This is configured once and allows automated updates. The sync process involves:

1. Setting up a private GitHub repository with the source code
2. Running `CAI_GITHUB_AUTO_SYNC.bat` to configure automatic sync
3. Pushing changes to the GitHub repository to trigger automatic download and update on Windows

This setup enables automated updates where code changes pushed to GitHub are automatically pulled to Windows within approximately 60 seconds, with Native Host performing checks and updates to the game.

## Key Features

- **Combat Automation**: Fully automated boss fighting using native skills
- **Daily Activities**: Automation for daily quests, events and activities
- **Boss Fighting**: Specific automation for different types of boss encounters
- **Tian Quan (Heavenly Warrior)**: Special automation for Tian Quan battles
- **Eight Floor Event**: Automation for the 8-floor event
- **Honor Target**: Automation for Honor Target events

## Important Notes

- `KVPV_ASK_GAP_MS` defaults to 100 ms (clamp 1..5000) for visible continuous casting; send-rate safety now comes from the reduced companion budget (main 12/s, clone 5/s). Console can override live, e.g. `window.KVPV_ASK_GAP_MS=2000` for a slower cadence or `=8` for the old fastest one. `08-range-evidence` tries up to 5 ready basic candidates per ask; non-skill idle/utility polls stay on a one-second floor
- Far-ring tower profiles `16-phu-van-th.mjs`, `17-linh-lung-th.mjs` and `11-auto-tianquan.mjs` share the Phu Van-style TH300 config: scan 1 ms, basic animation 99, interleaved 310, burst off. Only the owner/gating differs (Linh Lung climber, Tian Quan desktop control)
- The Phu Van-style TH300 config is the DEFAULT in `08-range-evidence.mjs` for every in-game map: scan 1 ms, basic animation 99, `mixed.enabled=true` (interleaved), Tuyet Hoc allowed via `tqFive.setTuyetHoc(true)`, mpack extras on, basic-only off, burst off. The tower modules only re-apply the same setters; five-basics profile activation stays gated to the three tower scopes by `tqFive.active()`
- All three tower modules (11/16/17) now apply the identical preset: `setTianQuanFiveBasics(true,0)`, mpack extras on, Tuyet Hoc on, animation 99, scan 1, interleaved 310, `setBurst(false)`. Only 11 wraps it in start() because it owns the desktop-control lifecycle; 16/17 apply at load. Profile activation remains gated by the three tower scopes
- Only one combo exists: the catalog/interleaved Phu Van default. Removed alternate preset setters (`setTianQuanFourBasics`, `setTianQuanThreeBasics`, `setBasicOnly`, `setPrimaryBasic`, `setBasicHitQuota`, `setBasicRotation`, `setSkillPriority`) and the `damage_first` selection branch from `08-range-evidence.mjs`; do not reintroduce them
- Only `11-auto-tianquan.mjs`, `16-phu-van-th.mjs` and `17-linh-lung-th.mjs` may name those three maps. Other modules use concatenated scope constants and neutral stubs; do not reintroduce literal map branches elsewhere
- Far-ring detection still needs those scope kinds at runtime: `00-far-scope.status()` returns concatenated `TOWER_KIND/RUNE_KIND/STAGE_KIND`, and `00-skill-pacing` keeps `stillScopes=[...FAR_RING_SCOPES]`. The Linh Lung kind comes from the physical map/floor, not `KVPV_LINHLUNG_TH.enabled`, so TQ focus pause must never hide the scope. Never stub them to `[]`/false/null — that silently kills the 310 standoff without any runtime error
- `KVPV_TQ_FOCUS` is OFF by default; it was only a temporary single-map experiment toggle. Leaving `enabled:true` in the source silently blocks Linh Lung auto-arm (`17`) and Phù Văn `rqEtScene(2201)` (`25`) on every fresh tab for both main and clone. Re-enable only with `KVPV_TQ_FOCUS.configure({enabled:true})`; restore all three with `configure({enabled:false})`.
- All three far-ring scopes stand still on the 310 ring and keep casting; `00-skill-pacing` re-anchors to 310 whenever a still scope is dragged outside the ±8 band, before the `still_scope` short-circuit. The range keeper yields to the live orbit timer, so that early re-anchor is what prevents a permanent freeze outside the cast band
- Module `11-auto-tianquan.js` now exposes `KVPV_TQ_AUTO_CONTROL.start/stop` through call wrappers, manifest and generated ESM index. Without that lifecycle API, forcing the module on only installed the control object and never started Tian Quan; `72-desktop-control` needs the API to call start when the module toggle is on
- `setTianQuanIdleFill()` must keep a complete return object. A stripped trailing comma once swallowed every later declaration inside the function, so `W.KVPV_TH300=api` never ran and towers stood at 310 with zero casts. Keep `KVPV_TH300.start/status` present after `initialize()` by source review; do not add a regression pin
- Poll timers never outrun `KVPV_ASK_GAP_MS`: `08-range-evidence` schedules `max(scanMs, askGap())` and re-arms when the visual governor changes the gap; `12-basic-outside` clamps rapidPoll to `castGap()`. The configured `scanMs:1` is kept for the shared Phu Van profile, but the actual timer floor follows the 100 ms ask gap (or its console override)
- Controllers `84-basic310-universal` and `71-kiem-khieu-basic` now self-reschedule: 16ms only while their own scope/target is live, 100ms when idle or yielded. `status().pollMs` reports the actual interval
- `KVPV_SKILL_PACING` exposes a light `lastAction()` accessor so TH300's 10ms tick records metrics without building the full pacer status object. Any new `__esmLocalN` binding must be declared before use; the previous edit briefly introduced `__esmLocal4b is not defined`
- `09-combat-engine` self-starts but now polls at 100ms in definitely-idle states (armed/dead/waiting_actor/native components/yield/non-monster/honghoang pause). Active combat keeps 1-4ms and target/cooldown waits stay 10ms
- `82-move-visual99` caches `excludedState` once per 1s tick; its per-frame wrapper no longer builds `KVPV_TRANH_BA_TU_PHUONG.status()`. Default factor stays 9999; `configure({factor})` can lower visual-only speed without touching world coordinates
- Visual governor reacts on the first high sample (>=55 scaled effect tweens/s) but caps ask-gap throttling at 40ms and decays after 4 low samples, so FPS smoothing cannot stall attack cadence. `KVPV_COMBAT_VISUAL` stays unlimited 1e9 by default. Map watcher (`KVPV_MODE.syncMap`) polls every 250ms, not 75ms
- TH300 publishes `W.KVPV_TH300_RUNNING` on start/stop so sibling controllers (`84-basic310-universal`, `71-kiem-khieu-basic`) can yield with one boolean read instead of building `KVPV_TH300.status(false)` every 16 ms
- The literal-map strip also removed local definitions that were still referenced: `active()` (`00-tq-basic-profile`), `expected` (`06-range`), `tower` (`08`), `tianQuanRing`/`tqNoHeal` (`09-modes`), `supported` (`37-reborn-goals`), `tqInside` (`62-event-priority`). All are back with concatenated scope strings; keep them when editing these files
- `09-modes.js`: both `syncTowerBoss()` and `syncTianQuanBoss()` must declare `const scope=__getKVPV2()?.status?.()` before using `scope.kind/current`. Both declarations were stripped at once and caused `scope is not defined` whenever a tower map was entered
- After removing combo presets, keep `esm/manifest.json` `localFunctions` in sync; stale entries for deleted setters are harmless at runtime, so keep them in sync by source review and do not add a manifest export check
- Legacy `KVPV_TH300_RESTORE` and `KVPV_TQ_BASIC_FORCE` were removed with their files and manifest entries. Do not reintroduce their activate/force paths: they override the shared far-ring config with basic-only, TH-off and client speed 1
- `KVPV_COMBAT_VISUAL` defaults to unlimited speed with the finite 1e9 engine cap for combat effect tweens, but the character's own `attack*`, `skill_*` and `技能攻击` actions are excluded and play at native speed so the model does not snap/freeze between casts. Use `configure({unlimited:false})` from the console to cap effects at 99. The visual governor samples every 100 ms and widens the shared ask gap under effect pressure; `auto-daily-main` stays on the one-second floor.
- The shared PvE sweep never arms `strictChain`: it resets the chain for every auto cast so Tuyệt Học also fires continuously. Direct PvP callers still use `KVPV_SKILL_CAST_VERIFY.chainArm()` before dispatch
- The system uses native game client features for combat instead of external skill selection
- Focus emulation, `KVPV_FOCUS922`, and focus timers were removed; do not reintroduce CDP focus spoofing or focus monitoring
- The system does not consume KNB (KVN Battle Points) automatically
- After a bundle change, F5 the game tab to load the new bundle; reload the extension only when `live/core.cjs` or generated addon core changed
- On every extension reload or native-host reconnect, the host emits a profile with every selectable `.mjs` module forced on. Saved desktop-control toggles no longer disable modules; each module's own context gates still apply
- The system is designed to work with Edge browser extensions
