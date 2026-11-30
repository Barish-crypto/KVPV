# SYSTEM_INVENTORY — KVPV

> Nguồn: `esm/manifest.json` (127 module, 125 initialized), `esm/api.mjs`, `live/desktop-controls.cjs`, source `esm/modules/*.mjs`. Mọi API/global liệt kê ở đây là tên hiện hữu; **không đổi tên**.
>
> Chú thích: `—` = module không expose global API riêng nhưng vẫn có export/initialize/dashboard entry. `~80` = nhiều API, xem manifest thay vì liệt kê hết.

---

## 1. Danh sách module và global API

### 1.1 Policy / core / scope / runtime

| Module | API chính |
|---|---|
| `00-account-policy` | `KVPV_ACCOUNT_POLICY` |
| `00-boss-recovery` | `KVPV_BOSS_RECOVERY` |
| `00-boss-session` | `KVPV_BOSS_LOG` |
| `00-bot-manager` | `KVPV_BOT_MANAGER` |
| `00-combat-metrics` | `KVPV_COMBAT_METRICS` |
| `00-daily-clock` | `KVPV_DAILY_CLOCK` |
| `00-far-scope` | `KVPV_FAR_SCOPE` |
| `00-manual-entry-policy` | `KVPV_ENTRY_POLICY` |
| `00-material-reserve` | `KVPV_MATERIAL_RESERVE` |
| `00-preflight` | `KVPV_CHECK` |
| `00-skill-async-observer` | `KVPV_SKILL_ASYNC_OBSERVER` |
| `00-skill-pacing` | `KVPV_SKILL_PACING` |
| `00-spending-policy` | `KVPV_SPENDING_POLICY` |
| `00-territory-loot` | `KVPV_TERRITORY_LOOT` |
| `00-thienquan-scope` | `KVPV_TQ_SCOPE` |
| `00-tq-basic-profile` | `KVPV_TQ_BASIC_PROFILE` |
| `00-module-scenarios` | `KVPV_MODULE_SCENARIOS` |
| `02-scene` | `KVPV.core.scene` (dispatcher nội bộ); `81-tranh-ba-tu-phuong-pvp` release lease sau cast/claim-fail (P2-11); `84/71` re-arm tick riêng (P2-12) |
| `03-timeline` | — |
| `05-event-manager` | `KVPV_EVENTS13`, `KVPV_EVENTS24`, `KVPV_EVENTS25` |
| `06-range` | `KVPV_RANGE281` (API legacy) |
| `09-boss-unified` | `KVPV_BOSS_UNIFIED` |
| `32-combat-stall` | read-only status |
| `32-xa-menh-lv2-cd0` | — |
| `43-context-brain` | `KVPV_CONTEXT_BRAIN` |
| `46-team-coordinator` | `KVPV_TEAM_COORDINATOR` |
| `62-event-priority` | `KVPV_EVENT_PRIORITY` |
| `62-resume-stage` | — |
| `72-desktop-control` | `KVPV_DESKTOP_CONTROL` |
| `83-movement-observer` | `KVPV_MOVEMENT_OBSERVER` |
| `99-manual-entry` | `KVPV_MANUAL_ENTRY` |

### 1.2 Red dot / quest / task / daily

| Module | API chính |
|---|---|
| `01-red-dot-module` | `KVPV_RED_DOT`, `KVPV_RED_DOT_MODULE`, `KVPV_ADVENTURE` |
| `01-parallel-actions` | `KVPV_PARALLEL_ACTIONS` |
| `01-quest-priority` | `KVPV_QUEST_PRIORITY` |
| `03-daily-core` | `KVPV_DAILY`, `KVPV_RED_DOT_TASKS`, `KVPV_TD925`, `KVPV_TULA27` |
| `18-supervisors` | `KVPV_V111_COMBAT`, `KVPV_V11_STABLE` |
| `19-account-features` | `KVPV_ACCOUNT_FEATURES`, `KVPV_ASYNC928`, `KVPV_FAST927`, `KVPV_QUEST929`, `KVPV_RUNES930`, `KVPV_RUNE_INLAY931`, `KVPV_STAR_REWARD932`, `KVPV_TD925` |
| `20-daily-trial` | `KVPV_DAILY_TRIAL` |
| `21-quick-use` | `KVPV_QUICK_USE` |
| `22-confirm-popups` | `KVPV_CONFIRM_POPUPS` |
| `29-quest-goals` | `KVPV_QUEST_GOALS` |
| `30-tienvi-goals` | `KVPV_TIENVI_GOALS` |
| `31-four-async-scans` | `KVPV_FOUR_SCANS` |
| `31-map-task-radar` | `KVPV_MAP_TASK_RADAR`, `KVPV_MAP_TASK_ROUTER` |
| `31-cuu-tieu-lenh` | `KVPV_CUU_TIEU_LENH` |
| `31-skill-rewards` | `KVPV_SKILL_REWARDS` |
| `33-progress-planner` | `KVPV_PROGRESS_PLANNER` |
| `37-reborn-goals` | `KVPV_REBORN_GOALS` |
| `38-reborn-executors` | `KVPV_REBORN_EXECUTORS` |
| `44-red-navigator` | `KVPV_RED_NAVIGATOR` |
| `49-adventure` | `KVPV_ADVENTURE` |
| `52-item-trace` | `KVPV_ITEM_TRACE` |
| `55-crystal-capture` | `KVPV_CRYSTAL_CAPTURE` |
| `56-free-treasure` | `KVPV_FREE_TREASURE` (compat stub, không gửi request) |
| `57-free-daily-bag` | `KVPV_FREE_DAILY_BAG` |
| `58-idle-daily` | `KVPV_IDLE_DAILY` |
| `59-road-cadence` | `KVPV_ROAD_CADENCE` |
| `60-quiz-auto` | `KVPV_QUIZ_AUTO` |
| `61-peak-chest` | `KVPV_PEAK_CHEST` |
| `63-peak-completion` | `KVPV_PEAK_COMPLETION` |
| `64-eight-chest` | `KVPV_EIGHT_CHEST` |
| `65-marry-arena` | `KVPV_MARRY_ARENA` |
| `66-pet-travel` | `KVPV_PET_TRAVEL` |
| `67-login-streak` | `KVPV_LOGIN_STREAK` |
| `68-festival-free` | `KVPV_FESTIVAL_FREE` |
| `69-marry-rewards` | `KVPV_MARRY_REWARDS` |
| `70-four-worship` | `KVPV_FOUR_WORSHIP` |
| `72-bag-open-session` | `KVPV_BAG_OPEN_SESSION` |
| `74-tien-ton-native-auto` | `KVPV_TIEN_TON_AUTO` |
| `79-honghoang-map-ready` | `KVPV_HONG_MAP_READY` |
| `86-xianfu-tasks` | `KVPV_XIANFU_TASKS` |
| `87-crossserver-achievements` | `KVPV_CROSSSERVER_ACHIEVEMENTS` |
| `88-lilian-team-rewards` | `KVPV_LILIAN_TEAM_REWARDS` |
| `89-free-daily-sign` | `KVPV_FREE_DAILY_SIGN` |
| `91-free-tq-rewards` | `KVPV_FREE_TQ_REWARDS` |
| `99-z-pb-boss-daily` | `KVPV_PB_BOSS_DAILY` |

### 1.3 Combat / boss / far ring / PVP

| Module | API chính |
|---|---|
| `04-engine` | ~80 API (`KVPV_V8`, `KVPV_V9`, `KVPV_HITRUN1`, `KVPV_UPGRADES`, `KVPV_HEALTH34`, ...). Xem `esm/manifest.json` entry `04-engine.js` |
| `07-tuyet-hoc` | — |
| `07-th300-hitrun-compat` | `KVPV_HITRUN1`, `KVPV_HITRUN_AUTO` |
| `08-range-evidence` | `KVPV_TH300`, `KVPV_TQ_BASIC_PROFILE`, `KVPV_TQ_SINGLE_STRONGEST_TH`; P1-6 fixed: guard `mover.running()` tại `:3785`/`:3907` trước radial/centre waypoint |
| `09-modes` | `KVPV_MODE` |
| `09-combat-engine` | `KVPV_COMBAT_ENGINE` |
| `09-range-keeper310` | `KVPV_RANGE_KEEP310` |
| `09-tq-ma-than` | `KVPV_TQ_MA_THAN` |
| `10-experimental-boost` | `KVPV_EXPERIMENTAL_BOOST` |
| `11-auto-tianquan` | `KVPV_TQ_AUTO_CONTROL`, `KVPV_TQ_POSITION_ONLY`, `KVPV_TQ_SINGLE_STRONGEST_TH` |
| `12-basic-outside` | `KVPV_BASIC10` |
| `13-transform-skills` | `KVPV_TRANSFORM10` |
| `14-eight-floor` | `KVPV_EIGHT_FLOOR` |
| `15-honor-targets` | `KVPV_HONOR_TARGET` |
| `16-phu-van-th` | — (dùng chung TH300 config) |
| `16-strongest-team` | `KVPV_STRONGEST_TEAM` |
| `17-linh-lung-th` | `KVPV_LINHLUNG_TH` |
| `23-beast-island` | `KVPV_BEAST_ISLAND` |
| `24-summon-boss` | `KVPV_SUMMON_BOSS` |
| `25-rune-boss` | `KVPV_RUNE_BOSS` |
| `26-fabao-fast` | `KVPV_FABAO_FAST` |
| `27-craft-low` | `KVPV_CRAFT_LOW` |
| `28-appearance-auto` | `KVPV_APPEARANCE_AUTO` |
| `34-co-bao-native` | `KVPV_CO_BAO_NATIVE` |
| `34-fabao-treasure` | `KVPV_FABAO_TREASURE`, `KVPV_TREASURE_AUTO` |
| `35-equipment-treasure` | `KVPV_EQUIPMENT_TREASURE` |
| `40-soul-stone-fast` | `KVPV_SOUL_STONE_FAST` |
| `41-season-rewards` | `KVPV_SEASON_REWARDS` |
| `42-world-eye` | `KVPV_WORLD_EYE` |
| `45-monster-plate` | `KVPV_MONSTER_PLATE` |
| `47-boss-team` | `KVPV_BOSS_TEAM` |
| `48-guild-boss` | `KVPV_GUILD_BOSS` |
| `50-companion-combat` | `KVPV_COMPANION_COMBAT` |
| `51-demon-king-recovery` | `KVPV_DEMON_KING_RECOVERY` |
| `71-kiem-khieu-basic` | `KVPV_KIEM_KHIEU_BASIC` |
| `71-kiem-khieu` | `KVPV_KIEM_KHIEU` |
| `73-frame-click` | — |
| `75-pvp-luofeng` | observe-only unless `start({autoDodge:true})` |
| `76-trutien-pvp` | — |
| `77-strongest-team-pvp` | — |
| `78-tula-pvp` | — |
| `79-mathan-rage` | `KVPV_MATHAN_RAGE` |
| `80-diet-tho-hao-auto` | `KVPV_DIET_THO_HAO_AUTO` |
| `80-tienma-quyetchien-pvp` | — |
| `81-tranh-ba-tu-phuong-pvp` | — |
| `82-move-visual99` | `KVPV_MOVE_VISUAL99` |
| `84-basic310-universal` | `KVPV_BASIC310_UNIVERSAL` |
| `85-le-hoi-khu-thu-boss` | — |
| `86-dinh-cao-basic-combo` | — |
| `86-tien-duyen-dai-chien` | `KVPV_TIEN_DUYEN_DAI_CHIEN` |
| `90-self-invincibility` | `KVPV_SELF_INVINCIBILITY` |

> Module list đối chiếu trực tiếp với `esm/manifest.json.modules`; API lấy từ field `apis` của mỗi entry. `04-engine` có quá nhiều API nên chỉ liệt kê đại diện — không được thêm/bớt API khi sửa.

---

## 2. Global API surface

- `esm/api.mjs:4-264` định nghĩa getter `getKVPV_*`; module import qua alias `__getKVPV0..N` trong mỗi file. Không tự xoá getter dù hiện tại chưa có consumer nội bộ (`CODEBASE_AUDIT.md:59`, `KVPV_ARCHITECTURE_AUDIT.md:68`).
- `W.KVPV_V1` là runtime facade (timers, diagnostics) tồn tại trước module runtime; `build.cjs:181` chặn live patch nếu thiếu.
- `W.__KVPV_OWN_ACTOR_ID` immutable tại bootstrap (`build.cjs:195`); `02-scene.mjs:272-287` dùng làm authority.
- `W.KVPV_MODE`, `W.KVPV_TH300`, `W.KVPV_FAR_SCOPE`, `W.KVPV_SKILL_PACING`, `W.KVPV_EVENTS13/24/25`, `W.KVPV_DESKTOP_CONTROL` là contract globals.
- Không được `delete window.KVPV_*` — host rebuild ~150ms và API cũ được giữ có chủ đích.

---

## 3. Shared state (theo forensic hiện tại)

| State | Owner/writer | Reader | Class |
|---|---|---|---|
| Dispatcher `lanes` | `02-scene.mjs:81`, mutations `:104-141`, reset `:159` | mọi caller qua `status()` | CONFIRMED: prune trước `previous` (P2-8) + xoá candidate mới thua (P2-9); 14 sender không withdraw, candidate thắng sống tới TTL |
| `state.lease` / `stageOwnership` | `02-scene.mjs:233/252-253`, TTL 4s/15s | `71:222/237`, `09-combat:491-500` | CONFIRMED TTL-only |
| `KVPV_TH300_RUNNING` | `08:3703/3972` (1 writer) | `71:231`, `84:80` | CONFIRMED stale-on-failed-start |
| `KVPV_PLAYER_ASK_AT/_OPEN` | `08:1638/2182/2206/2739`, `09-combat:364/367`, `09-modes:676`, `71:246`, `78:220` | skill pacing modules | CONFIRMED multi-writer, **có chủ đích** |
| `R.key` radar | `31-map-radar:316` | `:282/299-300/327` | CONFIRMED stale latch |
| `lane.busy` / `lane.pending` | `31-four-async-scans:88-89/149/173/186/193` | `:146/169-175/258-261` | CONFIRMED mechanism |
| `chain.pending` | `00-skill-async-observer:66/325-328/350`, `08:2220` | `:290/303/315/331/411` | CONFIRMED bounded (token + 500ms) |
| `ST.busy` | `04-engine:32292/32992/33034` | `:32990/33076/33188/33246` | CONFIRMED structural stuck |
| `__KVPV_TQ_FOCUS_ON_HOOKS` | `16:49-50`, `17:51-59/60`, `25:133-135` | `00-far-scope:347`, `17:63` | P3-13: identity dedupe trước push; duplicate runtime vẫn UNKNOWN |
| `S.sweep` | `09-combat:101`, mutate qua `MAP_SKILL_SWEEP(_COMMIT) :338-340` ← `08:2212-2221` | `:338/340` | POSSIBLE stale fields |
| `native combat.target` | game component; `09-combat:273` setTarget | `09:270/309/314/341`, `07:353/359`, `08`, `04-engine:34175` | CONFIRMED shared write; POSSIBLE stale damage |

---

## 4. Scheduler inventory

| Owner | Mechanism | Cleanup | Class |
|---|---|---|---|
| `runtime-v1.js:56-114` | `KVPV_V1.timers` interval/timeout registry | clear by id; registry không reset trên live patch | CONFIRMED growth nếu orphan |
| `04-engine.mjs:6071-6381` | unified scheduler `every()`, 1 native alarm, `waking`, max 12 callbacks/pump | `cancel():6305-6312`, actor change clear slots `:6192-6194` | CONFIRMED sound; `SCHEDULER-SYNC-STATIC`: mọi callback đăng ký hiện đều sync |
| `09-combat-engine.mjs:229-239` | adaptive `pollInterval()`, `void tick()` | clear-before-set, `stop():384-386` | CONFIRMED no overlap (0 await) |
| `31-four-async-scans.mjs:244-254` | 4 interval 1200/1500/1700/1900ms + generation | stop generation++, clear timers; busy/pending không clear | CONFIRMED |
| `31-map-task-radar.mjs:119-130` | 1s radar timer | stop clear; router không giữ timer | CONFIRMED |
| `43-context-brain.mjs:115-152/323` | 1s autoPve timer, tự arm ở init | stopAutoPve clear; **no old.stop in init** | CONFIRMED duplicate after bootstrap re-init |
| `11-auto-tianquan.mjs:33-43/164` | 1s timer, arm at init | stopTimer in API stop, no old.stop in init | LIKELY duplicate if init lặp |
| `17-linh-lung-th.mjs:47-48/158` | 1s timer + focus hook | stopTimer/stopFocusHook in API stop | LIKELY duplicate if init lặp |
| `72-desktop-control.mjs:240-400` | 1s tick, synchronous | old.stop `:64`, stop `:392` | CONFIRMED no overlap |
| `05-event-manager.mjs:1252-1268` | poll timer | clear interval; hooks cố ý giữ | CONFIRMED callback-after-stop |
| `84-basic310.mjs:92`, `71:210` | adaptive self-reschedule 16/100ms | `if(S.timer===null||S.pollMs===ms)return` | LIKELY missed re-arm |
| `requestAnimationFrame` | không có trong `esm/modules/*.mjs` | — | CONFIRMED zero matches |

---

## 5. Event listeners

- `08-range-evidence.mjs:1274` actor `1039` cast event; remove `:1270`; owner stamp `__KVPV_HOOK_OWNER` `:2448`.
- `50-companion-combat.mjs:848` `1039` subscriber → `onPlayerCast :588-604` → `followBurst :815` → `combat :783`.
- `00-skill-async-observer.mjs:385` `1039` subscriber thứ 3; `:515` `1012` damage event; `71:110` `1012` subscriber.
- `05-event-manager.mjs:334/860/1092/1336/1548/1676` `V.register`/`notify.on`; global events `KVPV_EVENTS13/24/25`.
- `04-engine.mjs:6383-6391` `visibilitychange`/`focus` listener permanent; guard installed `:6063-6069`.
- `19-account-features.mjs:3406-3416` attach/detach event `5464` (event code, không phải line number).

**REJECTED**: duplicate `notify.on` chưa được chứng minh; hook giữ đến unload là thiết kế (`05:1265`).

---

## 6. Dispatcher inventory

- Frozen surface `{claim,forceClaim,withdraw,status,reset}` tại `02-scene.mjs:161`; **không có token/revoke/revalidate**.
- Context key gồm actor, `currentID`, `intoSce[0]`, `curScene`, scope kind/current/floor `02-scene.mjs:237-251`.
- Priority observed: 10 companion (`50:651`), 30 (`12:860`), 50 movement (`84:125`), 60 (`09-combat:261/294`, `71:222`, `84:108`), 70 player (`09-combat:294`), 80 (`08` cast sites, watchdog `09-modes:694`), 85 (`23:887`, `85:78`), 90 (`08` movement recovery, `86:214/223`), 100 (`71:237`, `76`, `77`, `78`, `80`, `81`).
- Cleanup: 3 movement senders `08` có `finally withdraw`; `81` partial; `09-range-keeper310:93` dead withdraw; 14 sender TTL-only.

---

## 7. Dependencies quan trọng

- Build: `esbuild@^0.28.2` (`package.json:13`), `live/runtime-bundles.cjs` dùng esbuild bundle runtime.
- Runtime: game objects `_Ba`, `_C`, `_ft`, `W.KVPV_V1`, native `notify`, `rqEtScene`, `combat()`, `_f7t`.
- Dashboard schema: `live/desktop-controls.cjs::moduleSchema` quyết định module selectable/bootstrap.
- Scenario schema: `config/module-scenarios.json` → `tools/generate-module-scenarios.cjs` → `00-module-scenarios.mjs` → `tools/module-scenarios.cjs`; config byte-exact check tại `build.cjs:117-120`.
- Rust core: `rust-core/`, ABI/sha trong `MANIFEST.json`; không sửa trong tác vụ docs này.
- Generated artifacts: `KVPV_V1_FULL.js`, `KVPV_V1_ESM.js`, `MANIFEST.json`, `edge-addon/*`, `android/*` — rebuild, không hand-edit.
