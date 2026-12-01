# KVPV — Combat Dispatcher Ownership Trace

> Chế độ: READ-ONLY. Không đổi priority, settle, TTL, context key hay caller. Kết luận chính: dispatcher là **admission gate**, không phải guard cho toàn bộ command lifecycle.

---

## 1. Cơ chế (`esm/modules/02-scene.mjs:74-162`)

| Thành phần | Dòng | Hành vi |
|---|---|---|
| `createCombatDispatcher({now,context,settleMs=250,ttlMs=1200})` | `:74-78` | Validate `ttlMs>=settleMs`. |
| `contextKey`, `lanes` | `:80-81` | State nội bộ. |
| `laneFor(name)` | `:83-87` | Tạo lane `player|companion|movement`. |
| `refreshContext()` | `:89-92` | Nếu `String(context())` đổi → `lanes.clear()`. |
| `select(lane,at)` | `:94-102` | Xóa candidate `expiresAt<=at`; sort `priority desc → firstSeen asc → sender asc`; đổi `owner/ownerSince`. |
| `claim(sender,priority,channel)` | `:104-113` | Ghi candidate `expiresAt=at+ttlMs` `:111`; trả `select()===sender && at-ownerSince>=settleMs` `:112`. Lần đầu chiếm luôn trả false do settle. |
| `forceClaim(sender,priority,channel)` | `:119-130` | Ghi candidate, yêu cầu `select()===sender`, backdate `ownerSince=at-settleMs` `:128` → bypass settle. |
| `withdraw(sender,channel)` | `:132-141` | Dùng `lanes.get()` (không `laneFor`), delete candidate, re-select; **không gate actorValid**. |
| `status()` | `:143-157` | Trả `owner`, `settlingMs`, `candidates[{sender,priority,expiresInMs}]`. |
| `reset()` | `:159` | Clear `contextKey` + lanes; only internal, called by `core.stop()` `:514`. |
| Frozen surface | `:161` | `{claim,forceClaim,withdraw,status,reset}` — **không có token/revoke/revalidate**. |

Context string `:237-251`: actorId, `currentID`, `intoSce[0]` (hai lần), `curScene`, scope `kind/current/floor`. `actorValid()` `:272-287` dùng `__KVPV_OWN_ACTOR_ID` làm authority (P0-1). `scene.combat` wrappers `:454-463` gate `claim/forceClaim` bằng `actorValid()&&opts.enabled`, nhưng `withdraw/status` thì không.

---

## 2. Caller inventory

| File:line | Sender | Priority / lane | Ghi chú |
|---|---|---|---|
| `08-range-evidence.mjs:2631,2659,2690,2736` | `08-range-evidence` | 80 / player | Sau claim → `selectSkill()` → `combat(id)` `:2636/2664/2698/2741`. Không withdraw. |
| `08-range-evidence.mjs:3785,3811` | `08-far-ring-recovery` | 90 / movement | withdraw sau move `:3811`. |
| `08-range-evidence.mjs:3909,3915`, `:3925,3935` | `08-centre-tap[-exit]` | 90 / movement | withdraw sau move. |
| `09-combat-engine.mjs:261` | `09-combat-engine` | 60 / movement | Không withdraw. |
| `09-combat-engine.mjs:294` | `09-combat-engine` | 70 / player | Claim → validate dài → `combat.combat` `:343/:374`. |
| `09-modes.mjs:678-695` | watchdog | force 80 / player | `:692` withdraw rows, `:694` forceClaim; P0-2 bỏ qua owner priority>=80 còn sống. |
| `09-range-keeper310.mjs:93` | `09-range-keeper310` | withdraw-only | **Dead call**: không có claim cùng sender trong `esm/`. |
| `12-basic-outside.mjs:860`, `23-beast-island.mjs:887`, `85-le-hoi-khu-thu-boss.mjs:78` | tương ứng | 30/85/85 player | Không withdraw. |
| `50-companion-combat.mjs:651` | `50-companion-combat` | 10 / companion | → `selectSkill :773` → `combat.combat :783`. |
| `71-kiem-khieu-basic.mjs:222,237` | `71-kiem-khieu-basic` | 60 movement / 100 player | Không withdraw. |
| `76-trutien-pvp.mjs:138,358` | `76-trutien-pvp-support` / `76-trutien-pvp` | 100 companion / 100 player | Không withdraw. |
| `77:148`, `78:255`, `80:251`, `81:163`, `86:214` | PVP/CAO | 90-100 player | `81:147` có withdraw sớm; các sender còn lại không. |
| `84-basic310-universal.mjs:108,125` | `84-basic310-universal` | 60 player / 50 movement | Không withdraw. |

---

## 3. Findings

### D-01 — Dispatcher protects admission only — `CONFIRMED`

Mỗi caller nhận boolean rồi thực thi native command mà không re-check dispatcher:

```text
08:2631 claim → 2632 selectSkill → 2636 combat(id)
09-combat-engine:294 claim → 314-341 revalidate → 343/374 combat.combat
84:108 claim → 115/139 cast
50:651 claim → 773 selectSkill → 783 combat.combat
76:138 claim → 152 cc.combat
```

Không có token/handle/revoke. Với `08:3811/3915/3935` withdraw chỉ bọc quanh `moveTo` đồng bộ. Kết luận: **whole-lifecycle protection không tồn tại**. An toàn hiện tại dựa trên claim→command block ngắn, không có `await`, và priority ordering.

### D-02 — Context change clears lanes, nhưng command đã admit vẫn chạy — `CONFIRMED` mechanism / `NOT REPRODUCED` failure

`refreshContext()` `:89-92` chạy trong `claim/forceClaim/withdraw/status`. Actor/map/scope đổi → clear lanes. Caller giữ `true` từ trước vẫn tiếp tục cast (D-01). Key-source consistency: dispatcher dùng `__getKVPV4` = `getKVPV_FAR_SCOPE` (`02-scene.mjs:19/240`); `09-combat-engine` dùng `__getKVPV5` cũng là `getKVPV_FAR_SCOPE` (`:6/:242`). **Không có inconsistent context key** tìm thấy.

### D-03 — Validation asymmetry — `CONFIRMED`

`claim/forceClaim` gate `actorValid()&&opts.enabled` `:456/459`; `withdraw/status` không `:461/462`. Sau halt, không claim được nhưng vẫn mutable/read lanes. Không có evidence claim state bị dùng để cast sau halt.

### D-04 — Concurrent forceClaim / firstSeen stale — `LIKELY`

- `forceClaim` backdate `ownerSince` `:128` → steal tức thì từ priority thấp hơn và làm mọi `claim()` sau của cùng sender pass settle.
- Watchdog `09-modes:687-688` bảo vệ owner `priority>=80` còn TTL; P0-2 đã sửa hành vi cũ.
- Ba forceClaim movement priority 90 trong `08` (`:3785/3909/3925`) tie-break bằng `firstSeen`; nested centre-tap có thể trả `centre_tap_dispatch_wait` `:3910`, **POSSIBLE**, không sai lệnh.
- `firstSeen` lấy từ candidate **trước khi `select()` prune** (`:110` trước `:111/112`, prune ở `:95-96`), nên sender vắng quá 1.2s có thể reclaim với `firstSeen` cũ và vượt sender cùng priority đang claim liên tục. Code path `CONFIRMED`; impact `LIKELY`.

### D-05 — Withdrawal defects — `CONFIRMED dead call`, `LIKELY starvation`

- `09-range-keeper310.mjs:93` withdraw sender không tồn tại → `withdraw` trả false tại `02-scene:137`. Benign nhưng gây hiểu nhầm.
- Hầu hết caller không withdraw; candidate sống đến TTL 1200ms `:111`. Với tie priority 100 theo `firstSeen`, sender cũ có thể starve sender mới ~1.2s. `LIKELY`.

### D-06 — Expired claim dùng lại / command sau mất ownership — `POSSIBLE`, `NOT REPRODUCED`

TTL chỉ ảnh hưởng `select()` tương lai `:95-96`; không revoke command đã gửi. Tuy nhiên không có `await` trong claim→cast, nên expiry không xảy ra giữa hai bước đó. Native hook có thể re-enter sync, nhưng chưa có trace.

---

## 4. Trả lời câu hỏi yêu cầu

- **Claims surviving invalid contexts?** Không: lanes bị clear khi context key đổi. `POSSIBLE` chỉ cho lease/stage ownership (không phải dispatcher).
- **Stale ownership?** Candidate có TTL; stale `firstSeen` có thể tái sử dụng (D-04). Owner không bị revoke giữa admit và command (D-01).
- **Concurrent forceClaim?** Có nhiều caller 90/100; arbitration deterministic; nested có thể fail nhưng không gửi nhầm lệnh đã chứng minh.
- **Incorrect withdrawal?** Có dead call `09-range-keeper310`; thiếu withdraw ở hầu hết caller.
- **Expired claims still used?** Không trong cùng synchronous cast; `POSSIBLE` với hook re-enter.
- **Commands after ownership lost?** Cơ chế cho phép (D-01), chưa reproduce.
- **Inconsistent context keys?** Không tìm thấy; cả dispatcher và combat engine cùng đọc `KVPV_FAR_SCOPE`.

**Verdict cuối:** dispatcher bảo vệ **admission**, không bảo vệ lifecycle. Không nên sửa semantics trong forensic phase; nếu authorization sau này, ưu tiên caller-side revalidation tối thiểu thay vì thêm token manager.
