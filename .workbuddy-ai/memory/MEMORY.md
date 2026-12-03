# KVPV Memory
Log ngày: `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only); chi tiết `CODEBASE_AUDIT.md`. **User order**: mọi thay đổi code/build ghi **cả** log ngày và file này.

## Shortcut
- "mở 2 acc" = mở/gắn lại 2 tab game. Junction `C:\Users\admin\.kvpv-edge-link` + `9222`; `Default`=`...946`, `Profile 3`=`...941`.

## Build/runtime
- Source `esm/modules/*.mjs`; `npm run build`→FULL/ESM/MANIFEST+Edge core; `node build-android.cjs`→Android; ext loads FULL.
- Host rebuild: declare before use, `receive()` try/catch, `__safeInit`, lỗi→`KVPV_INIT_ERRORS`; không `delete window.KVPV_*`; `stop()` clear timer. Force `04`→`05`.
- Không paste 3.7MB. Hot-reload **per tab**; `maintenance.lock` giữ build. `edge-addon/core.js` sinh từ `live/core.cjs` → sửa core phải sửa `live/core.cjs` rồi build. Module có timer/global API phải `old?.stop?.('reload')` trong `initialize()`.
- Edge attach lấy URL từ `chrome.debugger.getTargets()` (`tab.url` rỗng với `activeTab`); `desiredTabs` trong `storage.local`; `GameBridge.attach()` probe `Runtime.evaluate` rồi `Runtime.enable`.
- **Inject lại = THÊM bản sao** (đo 31/28/tab) → RAM+GC+timer cũ; `hook` depth 0 không chứng minh 1 bản. addon `Page.reload` khi build đổi (#65). Kiểm: `scriptParsed` đếm bản + `getScriptSource` tìm marker — **build id vô nghĩa**.

## Strict minimal code
- Extend source có sẵn trước khi tạo mới; không wrapper/manager/factory/utility trùng, không module cho 1 hàm, không rewrite chỉ đổi style. Xóa phải chứng minh qua import/manifest/bundle. Giữ public API/thứ tự/gate. **Không test** — verify bằng build + đọc source. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.

## Policy/arbitration
- Không KNB/fee/GM/forced holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. Host 98 ON; saved `false` wins.
- **`EVENT_SCHEDULE.priority`** (#44): số **nhỏ** = quan trọng hơn. `activeAuto()`/`reservation()`/`62.manualReservation()`: **đang mở** thắng chưa mở → cùng mở thì `priority`→`end`→`key`; chưa mở theo `start`. **Không** đụng `deferInBossScope()`/`23.priority_over_event`.
- `01.safeContext()` là cổng safe-context **duy nhất** (owned→svipContext→user UI→beforeTask); 6 handler cần toggle gọi `!S.enabled||!safeContext()`. Guard mới phải dùng nó.
- `KVPV_SCENE_ENTRY_GUARD` **không** bọc `rqEtScene`, `status()` stub `installed:false`. `exit(reason)` = API thoát phó bản duy nhất: cần `isInMission`, native `checkEnterScene(0,false)===true` rồi `rqEtScene(0,1)`. `ok:true` = **đã gửi**, chưa thoát.
- Verify: `npm run build` + `npm run scenarios:check` (`failures:[]`); config→module→`KVPV_MODULE_SCENARIOS`.
- Combat lanes `player|companion|movement`; win movement trước mover/speed; `forceClaim()` chỉ cấp cứu.

## Combat/movement
- Package `applyToScope()` từ `50-companion-combat`; `ASK_GAP=50`, TH 12 basics AND 5000ms. `applySkillPackage` **chỉ** gọi `cc.configure` khi drift thuộc companion (9 key): reset `rate.windowStart`+`laneCounts` → mất van nhịp.
- Companion (#56): `selected!==preview.id` **không** phải lý do vứt lượt — `targetKind` **per-skill**: `getCfgById(10000*id+1)[15]` rồi `setTarget`. `rateAllow` **không** jitter (van thật `rate.backoffMs`).
- **Pet cadence (#77)**: pet dùng chung animation bypass với ride/than_thu, nhưng `petMinGapMs=200` (= row native 8012) áp cho **mọi** slot burst; đừng đưa pet ra khỏi điều kiện gap trong `rateAllow` (4 cast/poll). Trước đó pet kẹt ~1 cast/s do `_jh.isPlaying`, sau ~5 cast/s. Giữ selector/cooldown/range/target/budget chung; không hạ gap dưới 200 và không sửa packet.
- **TH UCB (#78/#79)**: `08.thUcbRank()` thay `damage/attempts` tĩnh ở `preferredTh` + `thRanked` **và ở auto-lock SCAN→STRICT** (`ucbBest`, vẫn gate minHits/verified/distance; `best` old giữ để A/B). prior = `damage/hit` trung bình roster × catalog multiplier × landing rate; bonus `0.7*max(mean,prior)*sqrt(log(N+2)/(n+7))`; row **đã có row &** `hits===0 && unconfirmed>=thAttemptBudget()` →score `-1` (row chưa đo vẫn được prior). Không đổi native readiness/cooldown/variety/target/RPC. **Burst config vẫn chỉ là telemetry** (`pace.burstKey=null`, `burstOrderCache` không dùng) — đừng tưởng `burst30s.enabled` tự reorder TH; UCB là đường có hiệu lực thật.
- **Sweep damage-first** (#54..62/#73): `sweepIds` đi **từ head**; `comboBasicOrder` vẫn xếp hạng damage nhưng vòng basic đọc `pace.basicCursor` để xoay qua mọi basic sẵn sàng (#73). TH: SCAN **khám phá** khi chưa row nào `hits>0`; có hit thì xếp hạng **`damage/attempts`**. `allowed()` chỉ chặn **active** khi `tianQuanThMode()`, **không** chặn basic.
- **TH hồi chiêu** (#60/#63): hàng **chủ động** = `[id,lastCastAt,durMs]`, `row[2]`=độ dài (= `skill[6]`). `row[1]` tiến khi client tự cast, **=0** khi sweep cast ⇒ cổng thật `thCooldownLeft()`+`ST.thCastAt`; đang hồi thì nhường basic (#67). Client không tính damage ⇒ cap hit server-side. Flag 64 `huixin`+256 `shens` = **cùng 1 hit**; mask cũ vứt ⇒ hụt 28%.
- **TH xếp theo `damage/lần thử`** (#62), không `/hits`: `1006` 2/17=1,09e9 vs `1005` 8/22=2,43e9 ⇒ khoá `1006` **sai**; `preferredTh` thắng slot đầu ⇒ sắp **cả** pool.
- **Đo sát thương** (#67): `candidate(id)` chỉ nhận `_rtt`/`_wet` ⇒ 36–40% event `unsupported_skill` dù đã học; `foreignDamage` **chỉ** báo cáo, ngoài bảng chọn **không thể** schedule (#67b). `zeroDamage.byId`/`unconfirmedById` cùng mốc reset (#67c/d). `dispatch.silent=0` ⇒ client không từ chối ⇒ **đừng** chỉnh nhịp gửi; TH land ~1/24, **không** cổng chung (gap 4,2s). `thAttemptBudget()`=(seen+landed)/landed cap 40 thay hằng 3 ⇒ không bỏ đói skill mạnh; `thLanded` đếm cast, **không** đếm số sát thương.- `84-basic310` + `23.basicBossTick`: `|d-310|>5` **không** return trước khối cast khi `d>315`; chỉ nhường slot khi `d<=315` hoặc `standStill()`. `isValidRange()` native là trọng tài.
- Companion (#68): `rotateGenericSkill` loại `HOLY_RELIC_SKILLS.passive+proc` (`3021/3031/3041/3051/3061`, `3022/3032`) — row proc/passive không có animation riêng, CD 0 nên trước đó tiêu cast token mà không ra damage. Giữ policy proc chỉ quan sát/tag opt-in, không ép variety 2/3. Không thu hẹp `farSupport` (policy chốt 25/11).
- TH budget (#69): `ST.thLanded` đếm **mọi** cast `1001..1008` khớp duy nhất, **không** phụ thuộc `tqFive.active()` (chỉ `cosmic.thMeasured` phụ thuộc). `thSeen` vẫn đếm mọi cast hết hạn — hai bộ đếm cùng cổng để `(seen+landed)/landed` không tụt về 3 khi flag đổi. `EXTRA-HIT-CREDIT` không tính landed cast.
- Client authority (#70): `combat()` client chỉ publish `1039` → `Tmvx(target,skill)` (file `a4ddb...js:31322,46891`); damage chỉ về từ packet server `Trts` → `1012` (`:62119-62130`). `8005` là basic cd 0/variety 0 nên client không chặn nhịp. **Không ép 100% hit từ client**; chỉ giảm cast vô hDamage. `1012` là damage event, không phải ACK lệnh — emission 100% nhưng server damage rate có thể thấp. Đừng forge `Trts`/`Tmvx`.
- Cooldown companion (#71): `rotateGenericSkill` lưu `row[2]` vào `companionCooldown.nativeDuration` và suy `lastAt=due-len` khi `row[1]` tương lai (hợp đồng giống `08.thCooldownLeft`). Id ngoài `COMPANION_CD_MS` giờ gate bằng **toàn bộ** duration native, thay vì cd=0 gửi spam; id đã tune giữ nguyên scale 0.05, bypass ride/thần thú đứng trước. Không đổi 9 field drift của package.
- Basic game (#72/#73b): `cooldownMs=0` là cooldown riêng, không phải spam tự do. Client `_wet=[8005,8001,8002,8003,8004]` (+ `8006` ở `_Let/_ket`), `_f7t` xoay `commonIndex`; thường bắt đầu index 1 (`8001..8004`, hệ số 0,45), `8005` (hệ số 1,7) chỉ ở index 0 khi `exterior[5]>0`. `8006` là nhảy cd 10s/hệ số 0,1. `8007..8009` là basic cd0/variety0/hệ số 1,0 **đã có trong `SKILL_CATALOG_DEFAULT_BASIC_ORDER` + `PLAYER_BASIC_IDS`**, nhưng actor thường không có row native ⇒ chỉ chạy khi `_rtt/_wet` hoặc form cung cấp. Catalog bot xếp 8005 đầu theo damage, không phải thứ tự native.
- Basic rotation (#73/#73b): `mapSkillSweep()` basic branch bắt đầu tại `pace.basicCursor` (modulo an toàn), mỗi cast thành công nhảy tới vị trí kế tiếp trong `orderedBasic` đã xếp hạng; fallback vẫn đi từ vị trí đó. Cursor từng là write-only ⇒ `8005` chiếm slot đầu mãi. #43 đã bỏ xoay để ưu tiên damage; giờ đảo lại **chỉ cho basic** theo yêu cầu chạy đủ skill. **Không add cứng 8006..8009**: 8007..8009 đã ở defaultBasicOrder/PLAYER_BASIC_IDS nhưng `comboReadyRows()` chỉ thấy row native, còn `sweepPick()` chỉ xin `selectSkill()` (#67b); 8006 bị gate `jumpInBasic`/`farRingJump` vì nhảy phá vòng 310 + cd 10s/hệ số 0,1. Kiểm live: `KVPV_COMBO_POLICY.status().nativeBase.basic`. Không đổi target/range/cooldown/RPC; TH cursor giữ nguyên (head khi TQ/preferredTh, SCAN vẫn xoay).
- Tower scopes (#74): LINH_LUNG/PHU_VAN từng có **2 cổng ép `[8005]`** trong `08` — `ensureTianQuanRotation()` ghi `tqFive.ids/mixed.rotation=[8005]` mỗi tick và `mapSkillSweep.thuongId` chỉ nhận 8005. Giờ cả hai dùng `SKILL_CATALOG_DEFAULT_BASIC_ORDER`; `TOWER_BASIC_SET` chỉ giữ basic player (không kéo 3601/5102/… từ `_rtt/_wet`). `8006` vẫn opt-in qua `configureTowerJump({enabled:true})`; TH `wantTh=true`, standoff 307, `applyToScope()` giữ nguyên. Build `c63942ef747b`.
- Burst 30s (#75/#76): #75 sửa cổng configure bị hardcode false; #76 theo yêu cầu user **BẬT MẶC ĐỊNH mọi map**: `burstEnabled=true`,`burstManual=true`,`burstThGapMs=1000`,`windowMs=30000`. `applyToScope` không ép tắt; tắt hẳn bằng `configure({burst:{enabled:false}})` (`manual=false`, installer không bật lại). Chỉ reorder TH native ready theo damage, không ép hit/kill server; nếu giật nâng `1500/2500`. Build `d479741b1d4a`.
- Band 300..310, TQ 306, LL/PV 307, đứng yên; radial 1500ms. `recoverFarRing()`: `moveTo` 306/307 off-band, `fastCast()` on-band, rearm 600ms. `84-basic310`/`71` claim movement trước move/boost. TQ mất target → `setTarget()` type-1 `occ===expectedOcc`; `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, key `occ/id`, release HitRun trước reselect. Eligibility `(id,occ)`. Watchdog 4s/5s.
- `KVPV_TQ_SCOPE.inside` = type-35 + `entry===current` + `curScene===35`, **không** phụ thuộc `isInMission`; latch 8s.
- TQ tự vượt chỉ ghi `m.auto`; `challenge(cfg[0])` bị `checkEnterScene` chặn khi `isInMission`. `11.stageGate` khi `isInMission && 0 quái`: **chưa đủ wave** → `waiting_stage_spawn`; **đủ wave** (`curWare>=cfg[2]`) → `stage_complete_empty` + **xoá `m.auto`**, không press (#66).
- Diệt Thổ Hào (#57): `_oet.ins.state` = `_Fft`, **chỉ** `setInfo()` (reply `GetWorldOverlordInfo`) ghi; chờ `state===1` mà không xin = kẹt cả cửa sổ → refresh 10s.
- `09-modes.frozenStageExit` (1/s): TQ + `requested` + `curWare>=cfg[2]` + 0 quái, fast 12s khi `curLv` đổi; verify 3s phải **đổi map**. **Từ chối khi `model.auto===true`** (#66) — press của `11` khoá chính đường thoát. Budget **có hồi** (#51/#52): `SLOW_MS` 180s nhả 1 slot; gửi mà **map không đổi** = nuốt → đủ 3 → `stalled`+`recover()` (relogin, **không** reload frame).

## Features/dashboard
- TQ focus OFF; ON chặn LL/PV auto-entry. Beast `23`: scene 48 (3 boss/3h+hold), 49 quests, Long Phách 60s.
- **Chiến Tuyến** (#47/#49): `vnTime().frontline` 720..745 / 1290..1320, `ldTeam` 745..750; `tientuyen` `12:00-12:25`,`21:30-22:00` (**cố ý** `:25` để dựng team trước LĐ `12:30`). `ldTeam` → `46.lanhdiaTick` dựng team **type 1/map 2164**, **không** vào map.
- **`vnTime()` một nguồn** (#48/#49): `03` sở hữu bảng cửa sổ; `04`/`01` uỷ quyền, literal chỉ là fallback **phải khớp `03`** — kể cả **slot string** của `04`. `scenarios:check` ghim `clock`.
- **Một cửa sổ = một người gửi** (#50): khi `01.ownsProgression()`, `03.redDotTick` chạy `dispatchFixedWindowV102` → `04.dispatchFixedWindowV102` **và** khối `territory`/`frontline` cuối `04.dispatch` phải `return`.
- **Thần Thú boss level per-account**: `tinhThanMainId`=actor tab đó ⇒ `mainActor===true` cả 2 tab; `...946`=900, `...941`=800 (`KVPV_BEAST_BOSS_OVERRIDE_<actor>`); quota 3 chung, 2h.
- Mốc "vừa hạ boss" theo **layer** (`bossLayer()===2`), không theo level cứng (#42). Cửa thoát kèm `!bossRespawnWindow(now).ready`.
- **Live CDP**: `_Ba`/`KVPV_*` ở **iframe** `kvpv-tjqy-center`; context `play.choingay` trả `{}` → bắt `executionContextCreated`, chọn `origin` chứa `choingay`. **Perf**: cấm quét cấu hình trong `status()`/`skip`, cấm `hierarchyFor`/`findPanel` trong `sort`; memo một lần, `vnClock` theo giây.
- `65`/`51` pending 30s → `release()`; `24`/`38`/`47` timeout.
- `dashboard/server.cjs` (:8765): `Chỉ TQ`=12, `Bật hết`=98.

## Linh Lung — TẮT mặc định
- Latch `kvpv.linhlung.off.<actorId>`: **thiếu key hoặc `'1'` = TẮT**, chỉ `'0'` = BẬT. Bật lại **chỉ khi user yêu cầu**: `KVPV_LINHLUNG_TH.start({force:true})` / `.stop()`.
- `start()` từ chối khi latch bật → `autoArm` (1s), `29`,`33`,`31` không tự vào lại. `29`/`33` chỉ nhận goal khi `enabled===true` (set `startedKey` trước → kẹt `..._already_started_no_replay`).
- Replay vô hạn: `followFloor` xoá `pending` → `nextAt=+2s` → `rqEtScene` mới. Siết `maxFloorsPerRun=1` bằng `S.entries`/`S.maxEntries` + `entry-cap`.
- **`04-engine` cài tower sau guard `__getKVPV50()?.installed`** ⇒ engine mới chỉ hiệu lực sau **reload tab** (#65 tự `Page.reload`). `KVPV_LINHLUNG922` guard 5s khi mismatch; `already_entered` skip tới khi đổi map/force.

## Scene lease / silent-failure
- Mọi nhánh giữ lease cảnh **phải** có mốc dẫn tới `finish()/release()`. `xSent=true` **không** là lần gửi cuối nếu chưa verify ACK. Chuẩn: cờ chống trùng + `now-lastSendAt>=gap` + `*_timeout`.
- `20`: `tick()` short-circuit `if(S.pending){processPending();return;}` ⇒ nhánh `!common()→release()` **không** cứu được. `48`: `restore()` no-op (guard `common()`), `S.saved` chỉ trả ở tick đầu.
- `enter()` fire-and-forget: `follow()` 45s → `finish(false,...,120000)`. `checkEnterScene` 5 điểm.
- Give-up ở `14`/`16`: **không** `release()`+`phase='WAITING'` (tick sau reserve lại → exit→fail). Giữ `EXITING`, chỉ ngừng `renew`. `63` reset `exitGaveUp` khi `S.completed!==today`.
- Thay nhánh có `return`: đọc lại **tất cả** cờ nhánh cũ set (#34 sót `F.blocking` → sai `blockingRedIds()`).
- Pending không timeout (#35/#36): `61`,`64`,`70`,`69` — clear row phải chứng minh không gửi lại: `claimed` trong `ack()` (61/64), `sent.add` lúc gửi (70/69).
- `_Sa.svrTime` là epoch **ms** nhưng có thể `0`/rác; `?? Date.now()` **không** cứu `0` → `serverMs()` (`03:2081`, `>1e12`, lệch ≤12h).
