# KVPV — Execution Graph and Runtime Entry Map

> Chế độ: **READ-ONLY DEEP TRACE**. Không source file nào bị sửa. Không thêm timer/manager/log instrumentation. Không chạy runtime game-frame thật; vì vậy các nhận định về simultaneity được gán `CONFIRMED` (cơ chế source), `LIKELY`, `POSSIBLE` hoặc `NOT REPRODUCED`.

---

## 1. Runtime entry points

| Entry | File / function | Trigger | Ghi chú |
|---|---|---|---|
| Full bundle | `build.cjs:189-206` `makeBundle()` → `KVPV_V1_FULL.js` | Nạp snippet/F5 | `runtime-v1.js` prelude hoặc reload guard. |
| Extension bundle | `build.cjs:208` → `KVPV_V1_ESM.js` | Extension content script | Cùng `runtimeCode` với build id riêng. |
| Live patch | `build.cjs:179-217` `prepareUpdate` | Paste console patch | Dừng danh sách cố định rồi thay runtime block; `initialize()` chạy lại. |
| Dashboard profile | `72-desktop-control.mjs:60` `initialize()`, `:240` `tick()`, `:400` timer 1s | Host gửi profile / boot | `tick()` install/start/stop các module selectable. |
| Console/status APIs | `esm/api.mjs:4-264` getters | User/host gọi | Không tạo luồng mới, chỉ đọc global. |

Bootstrap integrity:

- `runtime-v1.js:4-125` validate actor, lock `window.__KVPV_OWN_ACTOR_ID` (`:119-120`), expose `KVPV_V1.timers` (`:121`).
- `live/runtime-bundles.cjs:72-117` `compileModuleRuntime()` sinh imports, `moduleInitializers`, `__KVPV_CONTROL_INSTALLERS`; `__kvpvSafeInit` (`:96-99`) gom lỗi vào `KVPV_INIT_ERRORS`.
- `esm/index.mjs` có `initialized` guard quanh `initializeAll()`; catalog 127 module, 125 initialized.

---

## 2. Module category and master driver

- 127 module ESM; 125 nằm `initializedModules`.
- Chỉ `04-engine.js` và `09-boss-unified.js` không nằm init list mà vẫn là selectable (`live/runtime-bundles.cjs:26-29`).
- Bootstrap/eager: 29 baseline + `01-red-dot-module.js` (`live/runtime-bundles.cjs:24-25`). `01-red-dot-module` đồng thời nằm `selectableOrder` → có thể initialize hai lần trong full profile; tự xử lý qua `old?.stop?.()` tại `01-red-dot-module.mjs:1180`. `LIKELY`, chưa reproduce.
- Master driver: `72-desktop-control.mjs:240` `tick()` (1s timer tại `:400`) → `__KVPV_CONTROL_INSTALLERS[file]()` (`:282-284`, `:300-303`), `api.start()` (`:312`), `api.stop()` (`:255`). `receive()` áp profile. Đây là nơi các module selectable được bật/tắt trong runtime.

---

## 3. Directed execution graph (CONFIRMED từ source)

```text
runtime-v1.js ──> KVPV_V1.timers + __KVPV_OWN_ACTOR_ID ──> MỌI module

build.cjs prepareUpdate ──> stop-list cố định ──> runtimeCode re-import ──> initialize() lại

72-desktop-control.tick() ──> install/start/stop ──> 98 selectable modules

02-scene.mjs ──> W.KVPV.core.scene.combat.{claim,forceClaim,withdraw,status}
   ├─> 08-range-evidence (player 80, movement 90)
   ├─> 09-combat-engine (player 70, movement 60)
   ├─> 84-basic310 (player 60, movement 50)
   ├─> 12-basic-outside (player 30)
   ├─> 71/PVP 76-81/86 (player 60-100)
   ├─> 50-companion-combat (companion 10)
   └─> 76 companion-support (companion 100)

09-modes.mjs ──> KVPV_MODE ──> 11 TQ, 17 LL, 84, 75/76/80, 90, 31-map-radar
08-range-evidence ──> KVPV_MAP_SKILL_SWEEP(_COMMIT), KVPV_PLAYER_ASK_AT/OPEN, TH300 flag
   └─> 09-combat-engine, 84, 71, 78
05-event-manager ──> KVPV_EVENTS13/24/25 ──> 62-event-priority, 04-engine
62-event-priority.hold() ──> gating cho 09-combat-engine, 31-*, PVP
04-engine ──> KVPV_V*/MAIN_SOLO/HITRUN* ──> 03-daily-core, 19, 72, watchdog
31-four-async-scans ──> 31-map-task-radar ──> controller đã tồn tại (radar không gửi RPC)
```

---

## 4. Execution map cho module trọng yếu

| Module | Init | Trigger chạy | Timer ownership | Event subscription | Async | Shared state / external API | Cleanup & shutdown |
|---|---|---|---|---|---|---|---|
| `02-scene.mjs` | `:215` | claim/withdraw/status, stage lease, bot role | Không tự timer | Không | Không | `W.KVPV`, `state`, dispatcher `:237`, `stageOwnership` `:252`; đọc `FAR_SCOPE`, `DAILY`, `HITRUN1` | `core.stop()` `:512-514` reset dispatcher/stage; `actorValid()` `:272` |
| `04-engine.mjs` | `:6032` | `SHARED_SCHEDULER` `:6071`, ~18 timer con, init auto-start | `KVPV_V1`/native timers; `every()` 16…2147483647ms; max 12 due/pump `:6231-6259` | `visibilitychange`/`focus` `:6387/6389`; nhiều `notify.on` | 14 async fn (`sendAndWait :31469`, `run :31505`, `smeltJob :31601`, `summonJob :31795`, `verify :32936`, `execute :32986`, …) | 125 getter, `KVPV_HITRUN*`, `KVPV_MAIN_SOLO`, native `_Ba/_C/_ft` | `cancel()` `:6305`, `stopAll()` `:32162`, actor halt `:6190-6204`; listener permanent |
| `05-event-manager.mjs` | `:316` | `start :735` / plugin register | EVENTS13/24/25 poll timers; `setTimeout` `:828/1286/1785` | `notify.on` `:1070`, `:1548`; **không có `off`** | Không | `S.sent/S.pending`, `KVPV_EVENTS13/24/25`, `UPGRADES` | `stop()` clear timer + toggle plugin; hooks giữ đến unload (comment `:1266`) |
| `08-range-evidence.mjs` | `:740` | `start('STRICT'|'SCAN')` `:3700`, scan timer `:813`, native hooks `:2404+` | `restartScanTimer` clear-before-set `:813`; stop `:3972` | `a.on(1039)` `:1274`, `off` `:1270` | Không | `ST.*`, `KVPV_TH300_RUNNING`, `KVPV_PLAYER_ASK_AT/OPEN`, `KVPV_MAP_SKILL_SWEEP` | `thStopping` reentrancy `:867-869`; `unlisten()` `:2843`; `stop()` `:3968` |
| `09-modes.mjs` | `:88` | map watcher 250ms `KVPV_V1.timers`, mode commands, watchdog | Timer do module tự cài qua `KVPV_V1.timers` | Không | Không | `KVPV_MODE`, `S.mode`, `KVPV_PLAYER_ASK_*`, `KVPV_TH300`, dispatcher watchdog `:678-695` | `stop()` `:929`; halt `:543/774`; guard `KVPV_MODE` frozen |
| `09-combat-engine.mjs` | `:55` | `schedule()` `:229` → `void tick()` `:233` | Adaptive `setInterval`, replace bằng `schedule()` | Không | `async tick()` `:236` **nhưng zero `await`** → effectively synchronous | `S.*`, `scope` snapshot `:242`, claim player 70 `:294`, movement 60 `:261`, `S.sweep` bị 08 mutate qua global | `stop()` `:384`; `old?.stop?.()` `:62`; `valid()` actor/halt `:114` |
| `09-range-keeper310.mjs` | `:48` | `start()` `:219` | 1 interval `:219` | Native `moveTo` hook | Không | `KVPV_RANGE_KEEP310`, `FAR_SCOPE`, `BOSS_TEAM` | `stop()` `:216`, `releaseHook()` `:98`; `withdraw('09-range-keeper310')` `:93` là dead call (không có claim cùng sender) |
| `11-auto-tianquan.mjs` | `:18` | boot + `72-desktop-control` start | Timer 1s `armTimer()` `:33-43`, arm ở `:164` | Không | Không | `KVPV_TQ_AUTO_CONTROL`, `MODE`, native `m.auto` | Có `stopTimer()` nhưng **không `old.stop()`** → reload có thể orphan timer |
| `17-linh-lung-th.mjs` | `:36` | boot + focus hooks + desktop control | Timer 1s `armTimer()` `:44`, arm `:89/158` | `__KVPV_TQ_FOCUS_ON_HOOKS` push `:49-59` | Không | `KVPV_LINHLUNG_TH`, `applyProfile()`, `FAR_SCOPE`, `MODE` | `stopTimer()/stopFocusHook()`; **không `old.stop()`** |
| `20-daily-trial.mjs` | `:115` | `start()` `:580`, copy hook, interval `pollMs` | `setInterval :588`; `copyTimer` 0ms `:303` | Không | Không | `KVPV_DAILY_TRIAL`, 15 deps | `stop()` `:568` clear cả 2 timer; throttle 250ms |
| `31-four-async-scans.mjs` | `:76` | `start()` `:248/262`, 4 lane interval 1500/1700/1200/1900ms | 4 timer + `lane.busy` + `generation` | Không | `scan :144`, `refreshOpportunities :221` | `KVPV_FOUR_SCANS`, `lane.pending`, `ENTRY_POLICY`, `EVENT_PRIORITY` | `stop()` `:244` clear timer + generation++; **không clear busy/pending** |
| `31-map-task-radar.mjs` | `:45` | `start()` `:125/330`, radar 1s `:129` | Radar timer + router state `R` | Không | Không | `R.key/R.route`, `FOUR_SCANS`, `MODE`, controller status | `stop()` `:119` chỉ radar; router handoff `:156-164` không stop old radar |
| `50-companion-combat.mjs` | `:89` | init/start, timer, native combat hook | `setInterval` (xem diff source) | native combat callback | Không | companion claim 10 `:651`, `KVPV_SKILL_PACKAGE`, selector `_rtt` | `stop()` `:974`; restore selector trong `catch(_){}` `:805-808` |
| `62-event-priority.mjs` | `:84` | `start()` `:438` | Timer `pollMs` | `hold()` consumed rộng rãi | Không | `KVPV_EVENT_PRIORITY.hold()`, module registry | `stop()` `:441`, `old?.stop?.()` `:93` |
| `72-desktop-control.mjs` | `:60` | timer 1s `:400`, `receive()` | 1 timer | Không | Không | `__KVPV_CONTROL_INSTALLERS`, `desired/applied/revision`, `KVPV_MODE` restart `:223-238` | `stop()` `:392`; `old?.stop?.()` `:66`; tick synchronous |
| `84-basic310-universal.mjs` | `:46` | init/start, interval tự cài | Poll interval | Không | Không | player 60 `:108`, movement 50 `:125`, `TH300_RUNNING`, `MODE` | `stop()` `:143`, `old?.stop?.()`; schedule guard có thể miss re-arm |
| PVP `75-81`, `86-dinh-cao` | `75:70`,`76:93`,`77:62`,`78:65`,`80:79`,`81:71`,`86:69` | mode/profile start | Timers riêng `75:257`,`76:384`,`77:179`,`78:312`,`80:288`,`81:220`,`86:237` | `enemy.on` ở `75` | Không/chủ yếu sync | player priority 90-100, companion support `76:138`, `chainArm` `76:376` v.v. | `stop()` riêng; phần lớn `old?.stop?.()` |

---

## 5. Modules có thể chạy đồng thời

**CONFIRMED:**

- Khác lane: `player`, `companion`, `movement` là độc lập. `09-combat-engine` (player 70 + movement 60), `50-companion-combat` (companion 10), `76-support` (companion 100) có thể cùng hoạt động.
- Cùng lane: timer vẫn chạy ở tất cả sender, nhưng chỉ winner cao nhất được quyền gửi; loser ghi reason `combat_dispatch_wait`. Đây là **arbitration**, không phải serialization của toàn bộ tick.
- `72-desktop-control.tick()` chạy cùng lúc với mọi controller timer; tick của nó đồng bộ nên không chen async, nhưng có thể install/stop trong lúc controller đang có state cũ.
- `04-engine.SHARED_SCHEDULER` pump chạy cùng lúc với mọi V1 timer; pump là synchronous batch (tối đa 12 callback) và không await callback.

**LIKELY / POSSIBLE:**

- Old/new instance sau live patch: `11-auto-tianquan`, `17-linh-lung-th`, `31-map-task-radar`, `00-skill-async-observer`, `43-context-brain` có thể cùng giữ timer vì thiếu `old.stop()` trong init path. `LIKELY`.
- `01-red-dot-module` double-init (bootstrap + selectable) nhưng có `old.stop()` → `NOT REPRODUCED` như duplicate source.
- Duplicate ACK/command do old controller closure vẫn subscribe native hook: `POSSIBLE`, chưa có trace.

---

## 6. Phụ lục A — Static lifecycle index (tất cả 127 module)

Bảng dưới là first-line static scan (`init` = dòng `export function initialize`, `S/T` = dòng đầu tiên có `setInterval`/`setTimeout`, `N±` = notify.on/off, `A` = số async function, `O` = old.stop pattern). Một số timer được gọi qua wrapper (`schedule()`, `KVPV_V1.timers`) nên cột timer có thể `-` dù module có loop; xem bảng trọng yếu ở mục 4.

```text
module|init|start|stop|setI|setT|notifyOn|notifyOff|listener|async|oldStop
00-account-policy|31|-|-|-|-|-|-|-|0|0
00-boss-recovery|16|-|-|-|-|-|-|-|0|0
00-boss-session|52|-|-|-|-|-|-|-|0|0
00-bot-manager|185|-|173|-|-|-|-|-|0|0
00-combat-metrics|97|-|-|-|-|-|-|-|0|0
00-daily-clock|20|-|-|-|-|-|-|-|0|0
00-far-scope|64|-|-|-|-|-|-|-|0|0
00-manual-entry-policy|8|-|-|-|-|-|-|-|0|0
00-material-reserve|33|72|66|-|-|-|-|-|0|1
00-module-scenarios|519|-|-|-|-|-|-|-|0|0
00-preflight|30|-|-|-|-|-|-|-|0|0
00-skill-async-observer|39|585|582|-|-|-|-|-|1|1
00-skill-pacing|44|-|-|-|-|-|-|-|0|0
00-spending-policy|16|-|-|-|-|-|-|-|0|0
00-territory-loot|62|-|-|-|-|-|-|-|0|0
00-thienquan-scope|17|-|-|-|-|-|-|-|0|0
00-tq-basic-profile|43|-|-|-|-|-|-|-|0|0
01-parallel-actions|112|426|417|-|-|-|-|-|0|1
01-quest-priority|53|157|154|-|-|-|-|-|0|1
01-red-dot-module|1151|5720|5707|-|-|1766|-|-|0|1
02-scene|215|-|-|-|-|-|-|-|0|0
03-daily-core|672|-|4713|683|-|1339|1345|-|0|0
03-timeline|66|-|-|-|-|-|-|-|0|0
04-engine|6032|13884|13914|30530|21793|7743|7753|6387|14|0
05-event-manager|316|735|762|-|828|1070|-|-|0|0
06-range|39|-|257|-|-|-|-|-|0|0
07-th300-hitrun-compat|25|63|71|-|-|-|-|-|0|0
07-tuyet-hoc|66|437|457|-|-|-|-|-|0|0
08-range-evidence|740|3700|3968|-|-|-|-|-|0|0
09-boss-unified|28|77|59|95|-|-|-|-|0|1
09-combat-engine|55|389|384|-|-|-|-|-|1|1
09-modes|88|968|929|-|-|-|-|-|0|0
09-range-keeper310|48|219|216|219|-|-|-|-|0|1
09-tq-ma-than|30|141|129|144|-|-|-|-|0|1
10-experimental-boost|47|210|202|-|-|-|-|-|0|0
11-auto-tianquan|18|-|-|-|-|-|-|-|0|0
12-basic-outside|195|895|885|-|414|-|-|-|0|0
13-transform-skills|74|-|-|-|-|-|-|-|0|1
14-eight-floor|52|288|282|-|-|-|-|-|0|1
15-honor-targets|43|197|189|-|-|197|-|-|0|0
16-phu-van-th|14|-|-|-|-|-|-|-|0|0
16-strongest-team|56|303|295|-|-|-|-|-|0|1
17-linh-lung-th|36|-|-|-|-|-|-|-|0|0
18-supervisors|119|546|526|-|-|-|-|554|0|0
19-account-features|510|715|1078|794|554|3408|-|553|2|0
20-daily-trial|115|580|568|-|-|-|-|-|0|1
21-quick-use|49|186|174|-|-|-|-|-|0|1
22-confirm-popups|68|300|294|-|-|-|-|-|0|1
23-beast-island|165|1052|1030|-|-|1020|1026|-|0|0
24-summon-boss|65|270|262|-|-|-|-|-|0|1
25-rune-boss|46|114|108|-|-|-|-|-|0|1
26-fabao-fast|62|221|217|-|-|-|-|-|0|1
27-craft-low|43|150|138|-|-|-|-|-|0|1
28-appearance-auto|261|694|669|-|-|-|-|-|0|1
29-quest-goals|66|328|320|-|-|-|-|-|0|1
30-tienvi-goals|47|147|143|-|-|-|-|-|0|1
31-cuu-tieu-lenh|33|80|77|-|-|-|-|-|0|1
31-four-async-scans|76|248|244|-|-|-|-|-|2|1
31-map-task-radar|45|125|119|129|-|-|-|-|0|1
31-skill-rewards|54|136|130|-|-|-|-|-|0|1
32-combat-stall|37|-|-|-|-|-|-|-|0|0
32-xa-menh-lv2-cd0|19|-|-|-|-|-|-|-|0|0
33-progress-planner|65|-|293|-|-|-|-|-|0|1
34-co-bao-native|52|-|99|-|-|-|-|-|0|1
34-fabao-treasure|100|-|300|-|-|-|-|-|0|1
35-equipment-treasure|52|-|177|-|-|-|-|-|0|0
37-reborn-goals|68|-|211|-|-|-|-|-|0|1
38-reborn-executors|110|-|381|-|-|-|-|-|0|1
40-soul-stone-fast|41|-|179|-|-|-|-|-|0|1
41-season-rewards|35|-|105|-|-|-|-|-|0|1
42-world-eye|40|-|265|-|-|263|267|-|0|0
43-context-brain|20|-|-|-|-|-|-|-|0|0
44-red-navigator|56|-|196|-|-|-|-|-|0|1
45-monster-plate|38|-|98|-|-|-|-|-|0|1
46-team-coordinator|182|-|531|-|-|-|-|-|0|1
47-boss-team|71|-|272|-|-|-|-|-|0|1
48-guild-boss|58|-|177|-|-|-|-|-|0|1
49-adventure|29|-|-|-|-|-|-|-|0|0
50-companion-combat|89|-|974|-|-|-|-|-|0|1
51-demon-king-recovery|25|-|93|-|-|-|-|-|0|1
52-item-trace|37|-|97|-|-|-|-|-|0|1
55-crystal-capture|45|-|71|-|-|-|-|-|0|0
56-free-treasure|13|-|-|-|-|-|-|-|0|1
57-free-daily-bag|42|-|122|-|-|-|-|-|0|1
58-idle-daily|22|-|-|-|-|-|-|-|0|0
59-road-cadence|112|266|270|-|-|-|-|-|0|1
60-quiz-auto|160|-|441|-|324|-|-|385|7|1
61-peak-chest|39|-|105|-|-|75|-|-|0|1
62-event-priority|84|438|441|-|-|-|-|172|0|1
62-resume-stage|14|23|48|-|-|-|-|-|0|0
63-peak-completion|29|-|77|-|-|-|-|-|0|1
64-eight-chest|41|-|109|-|-|79|-|-|0|1
65-marry-arena|45|-|118|-|-|-|-|-|0|1
66-pet-travel|47|-|111|-|-|-|-|-|0|1
67-login-streak|35|-|82|-|-|-|-|-|0|1
68-festival-free|56|-|148|-|-|-|-|-|0|1
69-marry-rewards|31|-|75|-|-|-|-|-|0|1
70-four-worship|33|-|67|-|-|-|-|-|0|1
71-kiem-khieu-basic|61|-|265|-|-|-|-|-|0|1
71-kiem-khieu|49|-|157|-|-|-|-|-|0|1
72-bag-open-session|29|-|123|131|-|-|-|-|0|0
72-desktop-control|60|-|392|-|-|-|-|-|0|1
73-frame-click|23|193|208|-|-|-|-|-|0|0
74-tien-ton-native-auto|46|151|148|-|-|-|-|-|0|1
75-pvp-luofeng|70|257|266|-|-|-|-|-|0|0
76-trutien-pvp|93|384|288|-|-|-|-|-|0|0
77-strongest-team-pvp|62|179|186|-|-|-|-|-|0|1
78-tula-pvp|65|312|315|-|-|-|-|-|0|1
79-honghoang-map-ready|34|68|65|-|-|-|-|-|0|1
79-mathan-rage|32|203|195|205|48|81|77|-|1|0
80-diet-tho-hao-auto|39|86|83|-|-|-|-|-|0|1
80-tienma-quyetchien-pvp|79|288|282|-|-|-|-|-|0|1
81-tranh-ba-tu-phuong-pvp|71|220|225|-|-|-|-|-|0|1
82-move-visual99|32|-|85|-|-|-|-|-|0|1
83-movement-observer|38|-|84|-|-|-|-|-|0|1
84-basic310-universal|46|-|143|-|-|-|-|-|0|1
85-le-hoi-khu-thu-boss|42|107|104|-|-|-|-|-|0|0
86-dinh-cao-basic-combo|69|237|241|-|-|-|-|-|0|1
86-tien-duyen-dai-chien|75|188|191|-|-|-|-|-|0|1
86-xianfu-tasks|51|162|166|-|-|-|-|-|0|1
87-crossserver-achievements|46|119|123|-|-|-|-|-|0|1
88-lilian-team-rewards|65|155|159|-|-|-|-|-|0|1
89-free-daily-sign|45|96|99|-|-|-|-|-|0|1
90-self-invincibility|128|236|230|-|-|-|-|-|0|0
91-free-tq-rewards|196|132|141|-|-|-|-|-|0|0
99-manual-entry|20|-|-|-|-|-|-|-|0|0
99-z-pb-boss-daily|16|-|-|-|-|-|-|-|0|0
```

---

## 7. Kiểm soát đồng thời hiện có

- Dispatcher: 3 lane, priority, settle 250ms, TTL 1200ms, context clear (`02-scene.mjs:89-92`).
- `S.busy`/`lane.busy` guards.
- `generation` token trong `31-four-async-scans`, `04-engine` loop controller/AbortController, epoch/generation trong `19-account-features`.
- `actorValid()` và `__KVPV_UNIVERSAL_HALTED`.

Không có global execution lock duy nhất; hệ thống là **multi-loop + arbitration**, không phải single-threaded queue. Điều này là nguồn gốc của nhiều finding trong các báo cáo còn lại.
