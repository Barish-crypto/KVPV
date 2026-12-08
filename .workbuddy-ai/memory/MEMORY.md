# KVPV Memory
Log ngày: `.workbuddy-ai/memory/`; audit chi tiết `CODEBASE_AUDIT.md`. **User order**: đổi code/build phải ghi cả hai.

## Shortcut/build
- **Số live:** CDP `9222`, KVPV nằm trong **iframe** `kvpv-tjqy-center.choingay.vn`. Dùng `.workbuddy-ai/output/cdp-frame-eval.cjs`; entry `KVPV_TH300.status()`, build `KVPV_V1.build.id`. Extension tự hot-reload sau `npm run build` (5–45 s; `KVPV` undefined lúc đó là bình thường).
- **`50-companion-combat.mjs` ghi đè config 08:** `applySkillPackage()` set `basicBiasEvery/basicFairEvery` mỗi drift; `0` ⇒ bias tắt ⇒ mọi ranking của 08 vô hiệu. Nay `1/12`.
- "2 acc" = junction `C:\Users\admin\.kvpv-edge-link` + `9222`; Default=`...946`, Profile3=`...941`.
- Source `esm/modules/*.mjs` → build FULL/ESM/MANIFEST+Edge (`live/core.cjs`). Verify **chỉ `npm run build`** (AGENTS.md cấm test/scenarios). `install.ps1` phải stop host giữ EXE trước csc (CS0016). `node build-android.cjs` sau build.
- `.gitignore` ignore `.workbuddy-ai/output/*`, ảnh/script OCR, `health_check_output.txt`; `.workbuddy-ai/memory/` vẫn track. Hook `post-commit` tự push ⇒ đổi tên `.disabled.dmg` trước commit.
- `moduleCatalog` extras: `01-red-dot-module.js`, `72-desktop-control.js`, `09-modes.js` (thiếu 72 ⇒ FRAME ERROR). Xoá `require.cache[desktop-controls.cjs]` mỗi lần đọc schema, nếu không host giữ payload 98 module cũ và bridge từ chối bundle 119 module. Không bootstrap mọi `initializedModules` (05 cần prerequisite).
- `72-desktop-control.tick()` bỏ qua API không có `stop()` ở cả nhánh tắt/bật. `04.recoveryGeometry()` fallback 350/360 khi chưa cài `KVPV_BOSS_RECOVERY`.

## Policy
- Extend code có sẵn; không wrapper/style/test mới; giữ API/gate. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- **Expert team tối ưu module**: `~/.workbuddy-ai/plugins/marketplaces/my-experts/plugins/module-optimizer` (lead `module-optimizer-team-lead`, members `hotpath-tuner`/`guard-auditor`/`build-verifier`, skill `module-optimization-sop`). Dùng khi user gọi "tối ưu module".
- **Mẫu tối ưu chuẩn**: cache `Intl`/`toLocaleString` theo bucket UTC (giờ/phút/giây/ngày VN; VN không DST); formatter `vi-VN` dùng chung **không** set `timeZone`. Đợt 1: 04, 03, 01, 05, 19, 60, 80, 86. `00-far-scope.status()` cache snapshot **4 ms** rồi trả copy (caller không mutate); giữ probe physical-map-first.
- **User bắt buộc: mỗi lỗi đơ phải TỰ SỬA**, không chỉ đoán/báo cáo. Watchdog hành động trong module sở hữu controller, counter phơi ra (`mapEntries`, `outsideStall.rearms`, `farWatchdog.exits`, `radialFallbacks`), bounded/cooldown, giữ gate manual/event/UI/dead. Phải nói rõ "tự sửa trong bao lâu" + điều kiện không tự sửa.
- Không KNB/fee/GM/holy; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `farSupport`; Host 98 ON. Popup 200ms; `freeInvite` ok, lạ→manual. `EVENT_SCHEDULE.priority` số nhỏ quan trọng hơn; không đụng `deferInBossScope()`/`23.priority_over_event`.
- `01.safeContext()` cổng duy nhất. `exit(reason)`=API thoát duy nhất (`isInMission`+`checkEnterScene(0,false)===true`→`rqEtScene(0,1)`; `ok:true` chỉ mới gửi). Lanes `player|companion|movement`: movement thắng trước; `forceClaim()` cấp cứu; một cửa sổ = một sender (`01`→`03`→`04`).
- `09` cache native selection dùng `selectionKnownSet` (từ `selection.rows`), `knownSet` chỉ là `_rtt/_wet`; fingerprint gồm **mọi id**. `11.tqBossProof` cache là `autoVuot._tqBossProofCache` (module không có biến `S`).
- Red-dot 141 Thám hiểm: nút "xong nhanh" khi `_Ba.__W._$J.inst.getPrigeState(1)===2` (chỉ actor chính) → `_Ba._Ab._VIt.inst.onKeyFinshAdventure(id)` cho `getAllIds()` (≤4, theo `yL`). Phụ `prige=0` ⇒ giữ luồng cũ. Gate bằng native privilege, không hardcode actor id.

## Combat
- `1039`→`Tmvx` là lệnh; damage chỉ từ `Trts`→`1012`, không ACK. Không forge/ép hit. `candidate()` chỉ nhận `_rtt/_wet`; `foreignDamage` chỉ báo cáo.
- Basic cd0≠spam; `8006` cd10s opt-in, `8007..8009` cần row native. Sweep bắt đầu `pace.basicCursor`; LL/PV dùng player order. TH300 giữ far-ring, BASIC10 nhận map còn lại.
- TH: budget `(seen+landed)/landed` cap 40; `thLanded` đếm `1001..1008`. `thUcbRank()`→`preferredTh/thRanked`+auto-lock; 0 hit+unconfirmed≥budget→-1. Burst 30s/1s.
- Companion: bỏ holy proc/passive; gate `row[2]`; drift 9 key. Pet bypass `_jh` gap 200. `ADAPTIVE_GAP_KEYS` ngoài drift; `adaptiveLanes:false`=preset. Skill UCB: EWMA+prior+bonus .35 sau ≥2 cast; pet `8012`; `skillUcb:false` tắt.
- Band 300..310 (LL/PV 305); TQ scope type-35+entry/curScene, latch 8s; reselect ≤1/s `(id,occ)`. Centre tap TQ/LL/PV 8/12ms, stall 60ms.
- **Mục tiêu = damage/lượt cast** (không phải /ms, không phải /hit trúng). Mỗi cast chiếm 1 ask slot; cooldown chỉ quyết định ready pool; rate chỉ tie-break.
- **`CFG.basicNativeOrder=true` ⇒ BYPASS `comboBasicOrder`**, chỉ promote skill damage cao nhất lên slot đầu (slot `dominant` chiếm 5/6); không evidence ⇒ y nguyên native. Xếp hạng toàn phần cần `false`.
- **Bandit basic `BASIC_UCB{explore:.35,pseudoHits:4}`**: `mean` shrink về prior `unit*catalogDamage(id)` + bonus giảm dần; mirror `thUcbRank`. `luoFeng.enabled=true`, `apexDamage/apexRobustDamage` gate bằng **`luoFeng.enabled`** (KHÔNG `luoFengActive()` — hàm đó cần `cosmicActive()`→`tqFive.active()`, tức chỉ Tháp).
- **Bẫy lặp lại: `tqFive?.active()`** đã giết 2 tính năng ngoài Tháp (`thGap.measured`, `luoFeng` robust stats). Gặp gate này kiểm tra ngay.
- **Né là so chỉ số, KHÔNG bypass được** (tra `configs_yuenan.mpacks` = ZIP chứa `res` 28MB, text UTF-8 đọc được): vũ khí `命中`, mũ `闪避`. **`必中`=0, `无视闪避`=0**, không chiêu nào giảm né boss. Boss passive `[专注]` id `220032`: +40% né/3s, cd 20s ⇒ chỉ ~6 điểm né (uptime 15%); nền 13–24% là chênh chỉ số. Đừng làm heuristic "thấy né thì giữ chiêu" (né ~3,3 lần/s refresh window ⇒ khoá chiêu vĩnh viễn).
- **Metric cũ không trả giá cho né:** `measured.hits` chỉ đếm damage dương. Nay `onHit` ghi `dodges` (chỉ row đã có hoặc id trong `ST.basicPool`, vì `isBasic` khớp cả pet 8012), `comboBasicOrder` dùng `attempts=hits+dodges`, `dominant` nhân tỉ lệ trúng.
- **`d=0` làm đơ controller:** `recoverFarRing()` dùng `(a-b)/max(d,1)`; boss đứng trên nhân vật ⇒ hướng `(0,0)` ⇒ `moveTo` = đứng yên ⇒ arm lại mỗi tick. Đã thêm hướng dự phòng + `radialFallbacks`. `blockedBy.positioning` 698→0, `distance_0_goal_310` 116→0.
- **`tqCastBand` bị `outside()` cắt nửa trên:** `outside` = 300..310.001 nên vành ±8 quanh 310 thực chất 302..310. Muốn nới thì nới **ở cổng cast**, không nới `tqCastBand` toàn cục.
- **`positionCastBypassMs` gần như không bắn:** cần `positioningSince` đủ 2500 ms liên tục, reset mỗi lần `positioning` chập chờn. Đọc counter `positionCastBypass`, đừng tin "đã có bypass".
- **`dominant` deadlock:** prior = `unit*catalogDamage` ⇒ skill hệ số cao nhất đứng đầu UCB dù 0 hit; nhánh native lấy `ranked[0]`+guard `hits>=2` ⇒ không promote ⇒ `topMean=0` ⇒ round-robin vĩnh viễn. Sửa `ranked.find(id=>hits>=2)??null`.
- **Counter 0 chưa chắc là bug:** đọc `lastReason`/`modeStatus` trước (acc `53b37981` chạy `trutien_hitrun_wait`, `combatRunning=false`).
- **`bossClientRange` 280 = tầm boss** (`getCfgById(occ)[3]`); `clientRangeLimit` 320 là tầm cast của mình; vành 300–310 là standoff cố ý.
- **`basicSlotSat.regime`** quyết định hướng tối ưu: `cooldowns` (avgPoolSize<1,25) ⇒ xếp hạng vô nghĩa, chỉnh nhịp cast; `slots` (choicePct≥50) ⇒ xếp hạng là đòn đúng. `ready ≡ cast+reject` nên waste kiểu đó luôn 0 — tín hiệu là `orderedBasic.length`.
- **`thGap.measured` phải sống qua target:** `start()` gọi mỗi ải/target ⇒ chỉ xoá khi `measuredOwner !== actorId`. `castAttempts`=lượt hỏi, `confirmedPairs`=cặp khớp duy nhất; `report().hitDiagnostics` có lý do loại (`auxiliary_flags` marker `80120000` = pet 8012, loại đúng).
- **Giao slot TH↔basic theo giá trị:** `sweep` bật khi TH đo được `>= 1,5×` basic đầu bảng (`thSlotValue` vs `basicSlotValue`, cùng đơn vị vì cùng event `1012`). Fallback: TH bị native từ chối → thử basic đầu bảng, không `return -1`. Đếm `askChain.thValuePromotions`/`sweepFellBack`.
- **Damage = throughput × damage/cast.** `status().basicLatency`: `meanCastGapMs − minCastGapMs` = overhead thật (`minCastGapMs` = sàn animation); `gapHoldMs` = hold rút lui 2,5s của 8006 (user yêu cầu GIỮ `GAP_SKILL_RETREAT`, chỉ giảm tần suất); `chainHoldMs` = strict chain gate chặn nhầm.
- **TH trong tháp gần như không confirm:** `thHitGap` 86 cast hết hạn / 5 event tới. 5 event đều xử lý **đúng** (2 accepted, 3 dodge `nonpositive_damage`), **không** event nào bị band/matcher loại, không có `no_matching_pending_cast` ⇒ **kế toán 08 đúng, server không resolve cast**. Nguyên nhân: nhánh `tqFive.active()` của `_f7t` chạy **trước** map sweep nên `thAnimGuardMs` không áp cho tháp ⇒ basic cắt ngang ult. Áp guard 400ms → 5,8%→17,9% (xác nhận) nhưng **lỗ ròng** nên đã revert: TH ≈ 0,84e9/lượt vs basic `8005` ≈ 5,12e9/lượt. Đọc bằng `hitDiagnostics.thRecent` (ring riêng, chỉ marker 1001..1008, có `verdict`) vì `recent` 16 entry bị pet `8012` chiếm hết. **Đừng so bằng `tuyetHocCalibration.rows[].damagePerAttempt`** — phồng với ult 2 số damage (1001/1004/1008).
- **`castAttempts` đứng yên là dấu hiệu đầu tiên phải đọc**, trước cả `thHitGap`: "TH confirm thấp" từng thực chất là **không cast được gì** (kẹt ring recovery 219s).
- **Stall của ring recovery phải đo theo vị trí NHÂN VẬT**, không theo waypoint: waypoint radial tính lại từ boss mỗi tick ⇒ toạ độ gần như không khớp ⇒ nhánh `else` coi là "external mover change" ⇒ `stalled` vĩnh viễn false ⇒ `ringRecoveryRetries` kẹt 0 ⇒ `recoverAngle` luôn 0°. Nay dùng `ringRecoveryFrom={ax,ay}`. `recoverCast()` phải dùng `FAR_RING_SCOPES` (đừng chỉ LINH_LUNG/PHU_VAN). Build `024f4db1d01a`.
- `_C._Ba.instance.getRoles()` trả **object thường** (không Map/Array) ⇒ `Object.values()`; `raw.forEach` sẽ ném lỗi.
- **`lastExitReason:'target_select_cap'` là bẫy đọc số**: `observeFarCastWatchdog` (09:1024) ghi đè cùng biến với đường exit thật.


## Scene/features
- Lease `finish()/release()`; pending 30s→release; map giữ=nuốt, 3→relogin; `serverMs()` lọc `_Sa.svrTime`. TQ focus OFF chặn LL/PV.
- `stageGate`: đủ wave+0 quái→xoá `m.auto`; exit cần `auto===false`. Kẹt TQ 30s no-boss/rỗng/no-cast; `bossProof` chặn target lạ, LL/PV 60s. Acc phụ: 1 exit nuốt+30s→`recoverFrozenStage()` 1 lần/stageKey (10m).
- TQ: `11` chỉ press auto khi `stageBossMatches`; clear auto khi no-boss; evidence persist sessionStorage/actor; `selectTar` cap 3; probe key gồm wave.
- Linh Lung TẮT mặc định (latch thiếu/`'1'`=off); `maxFloorsPerRun=1`; reload tab sau cài tower.
- Profile đêm: 22:00 `node scripts/night-tq-profile.cjs --night` lưu profile gốc vào `.workbuddy-ai/output/` rồi tắt event/PvP/daily/red-dot, giữ nền+TQ tự vượt; 05:00 `--restore`. Giữ `01-red-dot-module.js`, `99-manual-entry.js`, `03-daily-core.js`, `09/11/12/72` để TQ không gãy.
