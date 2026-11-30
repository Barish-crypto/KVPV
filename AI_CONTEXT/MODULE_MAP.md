# MODULE_MAP — KVPV

> Bản đồ **quan hệ** giữa module, không phải danh sách API đầy đủ. Danh sách 127 module/API nằm ở [SYSTEM_INVENTORY.md](./SYSTEM_INVENTORY.md); luồng dữ liệu chi tiết ở [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md).
>
> Mọi cạnh dưới đây có source path/line; evidence tags theo [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md).

---

## 1. Cạnh nền tảng

```text
build.cjs:179-217 ──prepareUpdate + runtime──> live/runtime-bundles.cjs:85/102
  -> __kvpvSafeInit(bootstrap)               -> 43-context-brain, 00-*, 02-scene, ...
  -> KVPV_DESKTOP_CONTROL.receive            -> 72-desktop-control.mjs:181-317
       -> install() chỉ khi API thiếu        -> selectable modules (11/17/31/00, ...)
```

- Bootstrap/selectable split: **CONFIRMED** — `manifest.json:4-112`, `live/runtime-bundles.cjs:24-29/85/102`, `72-desktop-control.mjs:280-288`.
- Hệ quả: `43` re-init timer mới (`43:323/128`); `11/17/31/00` giữ instance cũ qua patch.

---

## 2. Cạnh policy → controller

| Policy module | Consumer edge | Class |
|---|---|---|
| `00-spending-policy`, `00-account-policy` | `allowKNB=false` theo nhiều controller; `AGENTS.md:89-91` | CONFIRMED |
| `00-manual-entry-policy` (`KVPV_ENTRY_POLICY.manual`) | `11-auto-tianquan.mjs:61`, `31-map-radar` gate | CONFIRMED |
| `62-event-priority` (`hold/canStageNow`) | `11:60`, `43:122`, `31:203-220`, `09-modes:689/703` | CONFIRMED |
| `00-far-scope` | `02-scene:240`, `09-combat:242`, `08:817`, `00-skill-pacing` stillScopes | CONFIRMED |

---

## 3. Cạnh scene/dispatcher

```text
02-scene.mjs:74-162  createCombatDispatcher
  <- claim/forceClaim/withdraw/status từ:
       08-range-evidence (80 player, 90 movement)
       09-combat-engine (60 movement, 70 player)
       09-modes watchdog (force 80 player)
       12-basic-outside (30), 23-beast-island (85), 50-companion (10)
       71 (60/100), 76 (100), 77/78/80/81 (100), 84 (60/50), 85/86 (85-90)
  -> 09-combat-engine:343/374 native combat.combat (sau revalidate)
  -> 50-companion-combat:783 native combat.combat
```

- Dispatcher không gửi command; frozen surface `02-scene.mjs:161`.
- `actorValid()` immutable owner lock `02-scene.mjs:272-287` (commit `8cc83fb`).
- Watchdog `09-modes:679-695` withdraw owner <80 rồi forceClaim, guard `priority>=80` `:687-688` (commit `0a1f8a7`).
- Dead edge: `09-range-keeper310.mjs:93` withdraw không có claim tương ứng.

---

## 4. Cạnh mode / far ring / target

```text
09-modes.syncMap :413-525
  -> stopOwners :429/447/460/483 -> TH300 / MODE / boss owners
  -> start :494/518
  -> syncTowerBoss / syncTianQuanBoss / watchdog :523
  -> 02-scene.refreshContext :89-92 (lanes.clear)

09-modes.reacquireFarTarget :554/582  -> selectTar(1,-1)
  caller :296/297/362/363/703
  gate 1000ms :566, key :571/700-702

08-range-evidence ST.targetKey :2850/3276/3291 = (id,occ,scene)
  <-> 09-modes watchdog key = (kind,current,floor,occ,id,counter) :700-702
```

**Class:** multi-caller target selection CONFIRMED; key divergence CONFIRMED; stale damage POSSIBLE (vì `09-combat:273` setTarget không restore, nhưng recheck `:314/341`).

---

## 5. Cạnh skill pipeline

```text
esm/data/skill-catalog.generated.mjs -> SKILL_CATALOG_API -> 08 / 09 / 00-skill-observer
00-skill-pacing (pace)  ─┐
00-skill-async-observer ─┼─> 09-combat-engine (sender player) -> native combat()
50-companion-combat ─────┘    (companion lane riêng)
08-range-evidence MAP_SKILL_SWEEP(_COMMIT) :2223-2224 <-> 09-combat.sweep :338-340
```

- Không gộp observer/pacing/sender: 3 trách nhiệm khác nhau (`KVPV_ARCHITECTURE_AUDIT.md:59`).
- `selectSkill()`/`_f7t()` có side effect; preview read-only (`AGENTS.md:100/106`).
- Một package skill: `50-companion-combat.applyToScope :1152-1178`, re-assert từ `09-modes:624` / `08:3777`.

---

## 6. Cạnh movement / range

```text
08:3785 forceClaim movement -> 3797 moveTo -> 3811 withdraw (native move 1800-2200ms :3824)
09-combat-engine:261 claim movement -> applyMove :262
84-basic310:125 claim movement -> mover.moveTo :130
71:222 claim movement -> applyMove :223
09-range-keeper310 guardApproach :103 / guardEntryMove wrapper :147
09-modes guardEntryMove :158 / moveTo wrapper :247
```

**Xung đột:** lane reclaim sớm CONFIRMED; trace 12/56 moveTo conflict → guard `08:3785`/`:3907` đã áp; 8 conflict còn lại lane `null`/`09-combat-engine` là native path; speed boost sau mất lane vẫn POSSIBLE nhưng không phát lệnh move.

---

## 7. Cạnh radar / task / async scans

```text
31-map-task-radar:50 old.stop + handoff
  -> runGeneric :265-280 -> no_verified_executor :278
  -> dispatch :287-322 -> R.key=key :316 -> same-key skip :299-300
  -> calls 31-four-async-scans.refreshOpportunities :275-276

31-four-async-scans:144-193 scan(key)
  -> adapter.inspect :164 / confirm :171 / execute :188
  -> stop :244-245 generation++ (busy/pending không clear)
  -> _handoff :258-261 -> radar/other generation
```

---

## 8. Cạnh event listeners

| Event | Subscribers | Class |
|---|---|---|
| Native `1039` cast | `08:1274`, `50:848`, `00-skill-async-observer:385` | CONFIRMED stack; guard nội module `50:590/601` |
| Native `1012` damage | `71:110`, `00-skill-async-observer:515` | CONFIRMED shared channel |
| `V.register` / notify | `05-event-manager:334/860/1092/1336/1548/1676` | hooks giữ đến unload `:1265` |
| `visibilitychange/focus` | `04-engine:6383-6391`, guard `:6063-6069` | CONFIRMED permanent, không duplicate |

---

## 9. Module_map cho task đang chờ

| Task | Module chạm | Cạnh bị ảnh hưởng | Ghi chú |
|---|---|---|---|
| P0-1 | `04-engine` | sendWithAck/ACK path; item controller | Không đụng dispatcher |
| P0-2 | `08-range-evidence` → `71`, `84` | TH300 flag edge | Một writer, hai reader |
| P0-3 | `43-context-brain` → `09-modes`/stage | bootstrap re-init edge | `stopAutoPve` có thể gọi `tuVuotStop` |
| P1-4 | `31-map-radar` → `31-four-scans` | dispatch/key latch | Radar read-only |
| P1-5 | `11`, `17` → `00-far-scope`, `09-modes` | init/hook edge | Không đổi stop-list |
| P1-6 | `08:3785/3907` → own `moveTo` | movement lane | DONE: runtime guard trước waypoint; `d91538504d1a`, harness 44/44 |
| P2-8 | `02-scene:110/125` → mọi claimant | arbitration | DONE: prune trước `previous`; `c2d471eac11e` |
| P2-9 | `02-scene:112/127` → mọi claimant | arbitration | DONE: xoá candidate mới thua; `c00bc6266d16` |
| P2-11 | `81:163/188/206` → `02-scene.withdraw` | dispatch lease | DONE: withdraw claim-fail + sau cast; `b6dcf04a47a7` |
| P2-12 | `84:92`, `71:210` → own `setInterval` | timer re-arm | DONE: tách guard null timer/pollMs; `d2c7d98b934e` |
| P3-13 | `16:50`, `17:60`, `25:135` → `00-far-scope:347` | focus hook identity | DONE: dedupe trước push; `e5ee67a17322` |
| BUG-11/12 | `04-engine:31469-31501`, `:6244/6271` → native `notify` / scheduler | ACK + callback contract | Evidence-only: `ACK-SCOPE-STATIC`, `SCHEDULER-SYNC-STATIC`; không đổi build |

---

## 10. Quy tắc thêm module/cạnh

1. Cập nhật `esm/manifest.json` + `esm/index.mjs` theo thứ tự manifest trước khi build.
2. Cập nhật `SYSTEM_INVENTORY.md` (API/global) và file này (cạnh/quan hệ).
3. Không tạo module/factory/manager mới nếu chưa có proof theo [DEVELOPMENT_RULES.md](./DEVELOPMENT_RULES.md).
4. Không merge module stub chỉ vì nhỏ; mỗi module giữ global + dashboard toggle + export.
5. Mọi cạnh mới phải có caller:line → callee:line và evidence class.
