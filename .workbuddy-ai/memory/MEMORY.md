# KVPV Memory
Log ngày: `.workbuddy-ai/memory/`; audit chi tiết `CODEBASE_AUDIT.md`. **User order**: đổi code/build phải ghi cả hai.

## Shortcut/build
- **Số live:** CDP `9222`, KVPV nằm trong **iframe** `kvpv-tjqy-center.choingay.vn`. `.workbuddy-ai/output/cdp-frame-eval.cjs`; entry `KVPV_TH300.status()`, build `KVPV_V1.build.id`. Tự hot-reload sau `npm run build` (5–45 s; `KVPV` undefined lúc đó là bình thường).
- "2 acc" = junction `C:\Users\admin\.kvpv-edge-link` + `9222`; Default=`...946`, Profile3=`...941`.
- Source `esm/modules/*.mjs` → `npm run build` (FULL/ESM/MANIFEST+Edge `live/core.cjs`), rồi `node build-android.cjs`. Verify **chỉ build** (AGENTS.md cấm test/scenarios). `install.ps1` phải stop host giữ EXE trước csc (CS0016).
- `.gitignore` ignore `.workbuddy-ai/output/*`; `.workbuddy-ai/memory/` vẫn track. Hook `post-commit` tự push ⇒ đổi tên `.disabled.dmg` trước commit.
- `moduleCatalog` extras: `01-red-dot-module.js`, `72-desktop-control.js`, `09-modes.js` (thiếu 72 ⇒ FRAME ERROR). Xoá `require.cache[desktop-controls.cjs]` mỗi lần đọc schema. Không bootstrap mọi `initializedModules` (05 cần prerequisite).
- `72-desktop-control.tick()` bỏ qua API không có `stop()`. `04.recoveryGeometry()` fallback 350/360.

## Policy
- Extend code có sẵn; không wrapper/style/test mới; giữ API/gate. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- **Expert team tối ưu module**: `~/.workbuddy-ai/plugins/marketplaces/my-experts/plugins/module-optimizer` (skill `module-optimization-sop`). Dùng khi user gọi "tối ưu module".
- **Mẫu tối ưu chuẩn**: cache `Intl`/`toLocaleString` theo bucket UTC (VN không DST); formatter `vi-VN` dùng chung **không** set `timeZone`. `00-far-scope.status()` cache snapshot 4 ms rồi trả copy.
- **User bắt buộc: mỗi lỗi đơ phải TỰ SỬA**, không chỉ đoán/báo cáo. Watchdog hành động trong module sở hữu controller, counter phơi ra, bounded/cooldown, giữ gate manual/event/UI/dead. Nói rõ "tự sửa trong bao lâu" + điều kiện không tự sửa.
- Không KNB/fee/GM/holy; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `farSupport`; Host 98 ON. Popup 200ms. `EVENT_SCHEDULE.priority` số nhỏ quan trọng hơn; không đụng `deferInBossScope()`.
- `01.safeContext()` cổng duy nhất. `exit(reason)`=API thoát duy nhất (`ok:true` chỉ mới gửi). Lanes `player|companion|movement`: movement thắng trước; `forceClaim()` cấp cứu; một cửa sổ = một sender (`01`→`03`→`04`).
- `09` cache native selection dùng `selectionKnownSet`; fingerprint gồm **mọi id**. `11.tqBossProof` cache là `autoVuot._tqBossProofCache`.
- Red-dot 141 Thám hiểm: nút "xong nhanh" khi `_Ba.__W._$J.inst.getPrigeState(1)===2` (chỉ actor chính) → `_Ab._VIt.inst.onKeyFinshAdventure(id)` cho `getAllIds()`. Gate bằng native privilege.

## Combat
- `1039`→`Tmvx` là lệnh; damage chỉ từ `Trts`→`1012`, không ACK. Không forge/ép hit. `candidate()` chỉ nhận `_rtt/_wet`; `foreignDamage` chỉ báo cáo.
- Basic cd0≠spam; `8006` cd10s opt-in, `8007..8009` cần row native. TH300 giữ far-ring, BASIC10 nhận map còn lại.
- TH: budget `(seen+landed)/landed` cap 40. `thUcbRank()`→auto-lock; 0 hit+unconfirmed≥budget→-1.
- Companion: bỏ holy proc/passive; gate `row[2]`; drift 9 key. Pet bypass `_jh` gap 200. Skill UCB: EWMA+prior+bonus .35 sau ≥2 cast; pet `8012`.
- Band 300..310 (LL/PV 305); TQ scope type-35+entry/curScene, latch 8s; reselect ≤1/s `(id,occ)`. Centre tap TQ/LL/PV 8/12ms, stall 60ms.
- **Mục tiêu = damage/lượt cast** (không phải /ms, không phải /hit trúng). Mỗi cast chiếm 1 ask slot; cooldown chỉ quyết định ready pool; rate chỉ tie-break.
- **`CFG.basicNativeOrder=true` ⇒ BYPASS `comboBasicOrder`**, chỉ promote skill damage cao nhất lên slot đầu (slot `dominant` 5/6). Xếp hạng toàn phần cần `false`.
- **Bandit basic `BASIC_UCB{explore:.35,pseudoHits:4}`**: `mean` shrink về prior `unit*catalogDamage(id)`. `apexDamage/apexRobustDamage` gate bằng **`luoFeng.enabled`**, KHÔNG `luoFengActive()`.
- **Bẫy lặp lại: `tqFive?.active()`** đã giết 2 tính năng ngoài Tháp (`thGap.measured`, `luoFeng` robust). Gặp gate này kiểm tra ngay.
- **Né KHÔNG bypass được** (config `命中`/`闪避`; `必中`=0, `无视闪避`=0). Boss `[专注]` `220032`: +40% né/3s cd 20s ⇒ chỉ ~6 điểm (uptime 15%); nền 13–24% là chênh chỉ số. Đừng làm "thấy né thì giữ chiêu" (né ~3,3/s ⇒ khoá chiêu vĩnh viễn).
- **Metric phải trả giá cho né:** `onHit` ghi `dodges` (chỉ row đã có hoặc id trong `ST.basicPool`, vì `isBasic` khớp cả pet 8012); `comboBasicOrder` dùng `attempts=hits+dodges`; `dominant` nhân tỉ lệ trúng.
- **`d=0` làm đơ controller** (đã sửa 2 lần, 2 nhánh khác nhau): ring path dùng `(a-b)/max(d,1)` ⇒ hướng `(0,0)` ⇒ `moveTo` đứng yên ⇒ `radialFallbacks`. Nhánh **non-ring (Tru Tiên/any-map)** trước đây không có back-off nào: `isValidRange()` false khi dưới tầm tối thiểu, mà chase chỉ chạy khi `d>goal+5` ⇒ đứng im vĩnh viễn. Nay `d<goal*0.5` ⇒ lùi ra standoff, counter `approachFallbacks`.
- **`tqCastBand` bị `outside()` cắt nửa trên:** `outside` = 300..310.001 nên vành ±8 quanh 310 thực chất 302..310. Nới thì nới **ở cổng cast**, không nới `tqCastBand`.
- **`positionCastBypassMs` gần như không bắn:** cần `positioningSince` đủ 2500 ms liên tục. Đọc counter `positionCastBypass`, đừng tin "đã có bypass".
- **`dominant` deadlock:** prior `unit*catalogDamage` ⇒ skill hệ số cao nhất đứng đầu UCB dù 0 hit; guard `hits>=2` chặn promote ⇒ `topMean=0` ⇒ round-robin vĩnh viễn. Sửa `ranked.find(id=>hits>=2)??null`.
- **Counter 0 chưa chắc là bug:** đọc `lastReason`/`modeStatus` trước (acc `53b37981` chạy `trutien_hitrun_wait`, `combatRunning=false`).
- **`bossClientRange` 280 = tầm boss** (`getCfgById(occ)[3]`); `clientRangeLimit` 320 là tầm cast của mình; vành 300–310 là standoff cố ý.
- **`basicSlotSat.regime`**: `cooldowns` (avgPoolSize<1,25) ⇒ chỉnh nhịp cast; `slots` (choicePct≥50) ⇒ xếp hạng là đòn đúng. Tín hiệu waste là `orderedBasic.length`.
- **`thGap.measured` phải sống qua target:** chỉ xoá khi `measuredOwner !== actorId`. `castAttempts`=lượt hỏi, `confirmedPairs`=cặp khớp duy nhất; `report().hitDiagnostics` có lý do loại (`auxiliary_flags` marker `80120000` = pet 8012).
- **Giao slot TH↔basic theo giá trị:** `sweep` bật khi TH `>= 1,5×` basic đầu bảng; TH bị native từ chối → thử basic đầu bảng, không `return -1`. Đếm `askChain.thValuePromotions`/`sweepFellBack`.
- **Damage = throughput × damage/cast.** `status().basicLatency`: `meanCastGapMs − minCastGapMs` = overhead thật; `gapHoldMs` = hold rút lui 2,5s của 8006 (GIỮ `GAP_SKILL_RETREAT`, chỉ giảm tần suất); `chainHoldMs` = strict chain gate chặn nhầm.
- **TH trong tháp không confirm vì ult bị cắt ngang:** 86 cast hết hạn / 5 event, cả 5 xử lý **đúng** ⇒ kế toán 08 đúng, server không resolve. Nhánh `tqFive.active()` của `_f7t` chạy **trước** map sweep nên `thAnimGuardMs` không áp cho tháp. Guard 400ms → 5,8%→17,9% nhưng **lỗ ròng** (TH ≈ 0,84e9/lượt vs basic `8005` ≈ 5,12e9) ⇒ đã revert. Đọc `hitDiagnostics.thRecent` (ring riêng 1001..1008, có `verdict`) vì `recent` 16 entry bị pet `8012` chiếm. **Đừng so bằng `tuyetHocCalibration.rows[].damagePerAttempt`** — phồng với ult 2 số damage.
- **`castAttempts` đứng yên là dấu hiệu ĐẦU TIÊN phải đọc**, trước cả `thHitGap`.
- **Stall của ring recovery phải đo theo vị trí NHÂN VẬT**, không theo waypoint (waypoint radial tính lại mỗi tick ⇒ `stalled` vĩnh viễn false ⇒ góc hồi phục 0°). Nay `ringRecoveryFrom={ax,ay}`; `recoverCast()` dùng `FAR_RING_SCOPES`.
- `_C._Ba.instance.getRoles()` trả **object thường** ⇒ `Object.values()`; `raw.forEach` ném lỗi. `getRole(id)` **không** tìm được actor ⇒ lọc theo `type===4` trong danh sách values.
- **`lastExitReason:'target_select_cap'` là bẫy đọc số**: `observeFarCastWatchdog` (09:1024) ghi đè cùng biến với đường exit thật.

## Scene/features
- Lease `finish()/release()`; pending 30s→release; map giữ=nuốt, 3→relogin. TQ focus OFF chặn LL/PV.
- `stageGate`: đủ wave+0 quái→xoá `m.auto`; exit cần `auto===false`. Kẹt TQ 30s no-boss/rỗng/no-cast; LL/PV 60s. Acc phụ: 1 exit nuốt+30s→`recoverFrozenStage()` 1 lần/stageKey (10m).
- **TQ `isInMission=false` cả khi wave ĐANG SỐNG** (đo: 14 quái, ware 1/3, cast 12/s). Nhánh "mất stage" của `11` phải đòi **instance rỗng** (`monsters.length===0`), nếu không nó re-enter (`mapEntries`+1, `challenge`+1 mỗi 10s) và xin `tq_common_scene_exit` **giữa wave** (`commonExits` 10→11 khi còn 8 quái). `stage.monsters` là **sống**, khớp số role type-1 (kiểm 4 lần).
- `frozenStageExit` (09) bỏ qua khi `isInMission!==true` ⇒ client này không bao giờ dùng đường đó trong wave sống; đường thoát thật là `11` common-scene + `09` khi `isInMission===true && alive===0`.
- TQ: `11` chỉ press auto khi `stageBossMatches`; `selectTar` cap 3; probe key gồm wave.
- Linh Lung TẮT mặc định; `maxFloorsPerRun=1`; reload tab sau cài tower.
- Profile đêm: 22:00 `node scripts/night-tq-profile.cjs --night` (lưu profile gốc vào `.workbuddy-ai/output/`), 05:00 `--restore`. Giữ `01-red-dot-module.js`, `99-manual-entry.js`, `03-daily-core.js`, `09/11/12/72` để TQ không gãy.

## Dụng cụ đo (untracked, trong `.workbuddy-ai/output/`)
- `cdp-frame-eval.cjs` — eval trong mọi execution context; grep đúng `ctx N` (nhiều ctx chết trả `null`).
- `tq-timeline.cjs` — 180 mẫu @1s: histogram `lastReason`, `castAttempts`/s, số role type-1 sống. **Công cụ chuẩn để biết có damage hay không.**
- `combat-probe.cjs` — liệt kê role + `property.get(type/occ/hp/position)`, so `actor.pos` vs `mob.pos` ⇒ bắt `d=0`.
- `tq-auto-trace.cjs` — in mỗi lần state đổi: `auto`, `ware`, `alive`, `inm`, `common`, `tqAuto.reason`, `ce/cr/pr/me/dc`.
- `th-ring.cjs` / `th-why.cjs` / `th-watch.cjs` — TH confirm, histogram lý do, log chuyển trạng thái.
