# KVPV Memory
Log ngày `.workbuddy-ai/memory/`; chi tiết `CODEBASE_AUDIT.md`. **User order**: đổi code/build ghi cả hai.

## Shortcut/build
- **Đọc số live:** CDP `9222`, KVPV nằm trong **iframe** `kvpv-tjqy-center.choingay.vn`. Dùng `.workbuddy-ai/output/cdp-frame-eval.cjs`; entry **`KVPV_TH300.status()`** (module 08), build hash `KVPV_V1.build.id`. Extension **tự hot-reload** sau `npm run build` (context id đổi, trễ 5–10s, lúc đó `KVPV` undefined là bình thường).
- **`50-companion-combat.mjs` ghi đè config của 08:** `SKILL_PACKAGE.basicBiasEvery/basicFairEvery` → `applySkillPackage()` set vào `KVPV_TH300` mỗi drift. Đặt 0 ⇒ bias tắt ⇒ round-robin thuần, mọi ranking của 08 vô hiệu. Đã đổi sang `1/12` (đảo lệnh 2026-12-07, build `724aa03ddfee`). Sửa config 08 mà quên chỗ này là công cốc.
- "mở 2 acc" = junction `C:\Users\admin\.kvpv-edge-link` + `9222`; Default=...946, Profile3=...941.
- Source `esm/modules/*.mjs` → build FULL/ESM/MANIFEST+Edge (core `live/core.cjs`); verify **`npm run build` only** (AGENTS.md hiện cấm test/scenarios). `install.ps1` stop host giữ EXE trước csc (CS0016). `node build-android.cjs` sau build để khớp userscript/ZIP.
- `.gitignore` ignore `.workbuddy-ai/output/*`, ảnh/script OCR, `health_check_output.txt`; riêng `.workbuddy-ai/memory/` vẫn track.
- Hot-reload/tab; inject=thêm bản sao→reload. Edge attach từ `getTargets()`; init try/catch + `KVPV_INIT_ERRORS`.
- `moduleCatalog` bootstrap extras: `01-red-dot-module.js`, `72-desktop-control.js`, `09-modes.js` (FULL gọi `receive()` ngay sau bootstrap; thiếu 72 ⇒ FRAME ERROR). Vẫn xoá `require.cache[desktop-controls.cjs]` mỗi lần đọc schema: native host chạy dài nếu không sẽ giữ payload 98 module cũ, bridge từ chối inject bundle 119 module. Không bootstrap mọi `initializedModules` (05-event-manager cần prerequisite riêng).
- `04-engine.recoveryGeometry()` fallback 350/360 khi `KVPV_BOSS_RECOVERY` chưa cài; guard `MAIN_SOLO/V881 installed` no-op im lặng vì tick gọi installer lần hai.
- `72-desktop-control.tick()` bỏ qua API không có `stop()` ở **cả** nhánh tắt và bật; `19-account-features.js` có `KVPV_ACCOUNT_FEATURES` stateless. Chỉ global thiếu mới vào `pendingModules`/installer.

## Policy
- Extend code có sẵn; không wrapper/style/test mới; giữ API/gate. Chỉ 2 báo cáo: `CODEBASE_AUDIT.md`, `OPTIMIZATION_REPORT.md`.
- **Expert team tối ưu module**: `~/.workbuddy-ai/plugins/marketplaces/my-experts/plugins/module-optimizer` (lead `module-optimizer-team-lead`, members `hotpath-tuner`/`guard-auditor`/`build-verifier`, skill `module-optimization-sop`). Dùng khi user gọi "tối ưu module".
- **Mẫu tối ưu đã chuẩn hoá**: cache kết quả `Intl`/`toLocaleString` theo bucket UTC (giờ/phút/giây/ngày VN, VN không DST nên chính xác tuyệt đối); formatter `vi-VN` dùng chung **không** set `timeZone` để giữ hành vi `toLocaleString` theo TZ máy. Đợt 1: 04-engine, 03-daily-core, 01-red-dot, 05-event-manager, 19-account-features, 60-quiz-auto, 80-diet-tho-hao-auto, 86-xianfu-tasks.
- **User bắt buộc: mỗi lỗi đơ phải TỰ SỬA, không chỉ đoán/báo cáo.** Watchdog phải hành động trong module đang sở hữu controller, có counter phơi ra (`mapEntries`, `outsideStall.rearms`, `farWatchdog.exits`...), bounded/cooldown, và vẫn giữ gate manual/event/UI/dead. Khi sửa xong phải nói rõ "tự sửa trong bao lâu" và điều kiện không tự sửa.
- Không KNB/fee/GM/holy; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`,`farSupport`; Host 98 ON. Popup 200ms; `freeInvite` ok, lạ→manual.
- `EVENT_SCHEDULE.priority`: số nhỏ hơn quan trọng hơn; cùng mở `priority→end→key`. Không đụng `deferInBossScope()`/`23.priority_over_event`.
- `01.safeContext()` cổng duy nhất. `KVPV_SCENE_ENTRY_GUARD` không bọc `rqEtScene`; `exit(reason)`=API thoát duy nhất (`isInMission`+`checkEnterScene(0,false)===true`→`rqEtScene(0,1)`; `ok:true` chỉ mới gửi).
- Lanes `player|companion|movement`: movement thắng trước; `forceClaim()` cấp cứu; một cửa sổ = một sender (`01`→`03`→`04`).
- `09` cache native selection phải dùng `selectionKnownSet` (từ `selection.rows`), `knownSet` chỉ là `_rtt/_wet`; fingerprint gồm **mọi id**. `11.tqBossProof` cache là `autoVuot._tqBossProofCache` — module không có biến `S`.
- Red-dot 141 Thám hiểm: nút "xong nhanh" hiện khi `_Ba.__W._$J.inst.getPrigeState(1)===2` (chỉ actor chính `...946`); gọi `_Ba._Ab._VIt.inst.onKeyFinshAdventure(id)` → `TWDF` cho `getAllIds()` (≤4, theo `yL`). Phụ `...941` `prige=0` ⇒ giữ luồng claim/mini/accept/explore cũ. Gate bằng native privilege, không hardcode actor id.
- `00-far-scope.status()` cache snapshot **4 ms** rồi trả bản copy; caller không được mutate cache. `tower`/`status4` từng chiếm 2–3% CPU profile trong TQ, sau cache xuống ~0,4%. Giữ nguyên thứ tự probe physical-map-first.
- `03`/`04` dùng `kvpvViClockText()` cache theo giây cho mọi `toLocaleString('vi-VN')` trong status; `tuLaStatus` từng ~1,2% CPU vì dựng `Intl` mỗi call.

## Combat
- `1039`→`Tmvx` là lệnh; damage chỉ từ `Trts`→`1012`, không ACK. Không forge/ép hit. `candidate()` chỉ nhận `_rtt/_wet`; `foreignDamage` chỉ báo cáo.
- Basic cd0≠spam; `8006` nhảy cd10s opt-in, `8007..8009` cần row native. Sweep bắt đầu `pace.basicCursor`; LL/PV dùng player order. Gói sweep mọi map: TH300 giữ far-ring, BASIC10 nhận map còn lại (bỏ whitelist common/AFK; giữ event/boss/UI handoff).
- TH: budget `(seen+landed)/landed` cap 40; `thLanded` đếm `1001..1008`. `thUcbRank()`→`preferredTh/thRanked`+auto-lock; 0 hit+unconfirmed≥budget→-1; Burst 30s/1s mặc định.
- Companion: bỏ holy proc/passive; gate `row[2]`; drift 9 key. Pet bypass `_jh` gap 200. `ADAPTIVE_GAP_KEYS` ngoài drift; `adaptiveLanes:false`=preset. Skill UCB: EWMA+prior+bonus .35 sau ≥2 cast; pet `8012`; `skillUcb:false` tắt.
- Band 300..310 (LL/PV 305); TQ scope type-35+entry/curScene, latch 8s; reselect ≤1/s `(id,occ)`. Centre tap TQ/LL/PV 8/12ms, stall 60ms; status `TH300.centreTapMs`.
- **Xếp hạng basic = damage/cast, KHÔNG phải damage/ms.** Mỗi cast chiếm 1 ask slot; cooldown chỉ quyết định có trong ready pool. Rate chỉ là tie-break. `thGap.measured` trước đây gate `tqFive?.active()` ⇒ map thường rỗng ⇒ `dominant` luôn false ⇒ round-robin tĩnh (không xếp hạng). Đã bỏ gate (build `1f02fc8acec8`). `dominant` bỏ ngưỡng 1.8× (dưới 1.8× cũ rơi về round-robin đều).
- **`CFG.basicNativeOrder` mặc định `true` ⇒ BYPASS `comboBasicOrder`.** Nhánh native giờ chỉ promote skill damage cao nhất lên **slot đầu** (slot `dominant` chiếm 5/6); không evidence ⇒ y nguyên native. Muốn xếp hạng toàn phần phải `basicNativeOrder:false` (lệnh user 2026-12-07 đang `true`). Build `159f61fb7e2d`.
- **Basic dùng bandit `BASIC_UCB{explore:.35,pseudoHits:4}`** = `mean` shrink về prior `unit*catalogDamage(id)` + bonus UCB giảm dần; mirror `thUcbRank`. Không evidence ⇒ về thứ tự tĩnh. `luoFeng.enabled` nay `true` và `apexDamage/apexRobustDamage` gate bằng **`luoFeng.enabled`** (KHÔNG phải `luoFengActive()` — hàm đó cần `cosmicActive()`→`tqFive.active()`, tức chỉ Tháp). `luoFengActive()` giữ nguyên cho observer Tháp. `basicFairEvery` 6→12. Build `ee702f0aa66a`.
- **Bẫy lặp lại: `tqFive?.active()`** đã làm chết 2 tính năng (`thGap.measured`, `luoFeng` robust stats) ngoài Tháp. Gặp gate này phải kiểm tra ngay có phải chỉ dành cho Tháp không.
- **`status().basicSlotSat.regime`** quyết định hướng tối ưu damage tiếp theo: `cooldowns` (avgPoolSize<1,25) ⇒ xếp hạng vô nghĩa, phải chỉnh nhịp cast; `slots` (choicePct≥50) ⇒ xếp hạng là đòn đúng. Đừng xây công tắc metric trước khi đọc số này. `ready ≡ cast+reject` nên tỉ lệ waste kiểu đó luôn = 0 — tín hiệu là `orderedBasic.length`. Build `a0366e54f9c4`.
- **Giao slot TH↔basic theo giá trị:** `sweep` bật thêm khi TH sẵn sàng đo được `>= 1,5×` basic đầu bảng (`thSlotValue` vs `basicSlotValue`, cùng đơn vị vì cùng event `1012`). Trước đó weave chỉ cho TH 1 slot mỗi `cadence`=8 basic. Fallback: TH bị native từ chối thì thử lại basic đầu bảng, không `return -1` mất slot. Đếm `askChain.thValuePromotions`/`sweepFellBack`. Build `1df6bb9ceef6`.
- **Damage = throughput × damage/cast.** Đã tối ưu vế 2; vế 1 đo bằng `status().basicLatency`: `meanCastGapMs − minCastGapMs` = overhead thật (`minCastGapMs` là sàn animation); `gapHoldMs` = hold rút lui 2,5s của 8006 (user yêu cầu GIỮ `GAP_SKILL_RETREAT` ⇒ chỉ giảm tần suất, không tắt); `chainHoldMs` = strict chain gate chặn nhầm. Build `0ee49207a035`.

## Scene/features
- Lease `finish()/release()`; pending 30s→release; map giữ=nuốt, 3→relogin; `serverMs()` lọc `_Sa.svrTime`. TQ focus OFF chặn LL/PV.
- `stageGate`: đủ wave+0 quái→xoá `m.auto`; exit cần `auto===false`. Kẹt TQ 30s no-boss/rỗng/no-cast; `bossProof` chặn target lạ, LL/PV 60s. Acc phụ: 1 exit nuốt+30s→`recoverFrozenStage()` 1 lần/stageKey (10m); wave mới xoá key.
- TQ: `11` chỉ press auto khi `stageBossMatches`; clear auto khi no-boss; evidence persist sessionStorage/actor; `selectTar` cap 3; probe key gồm wave.
- Linh Lung TẮT mặc định (latch thiếu/`'1'`=off); bật khi user yêu cầu; `maxFloorsPerRun=1`; reload tab sau cài tower.
- Profile đêm: 22:00 `node scripts/night-tq-profile.cjs --night` lưu profile gốc vào `.workbuddy-ai/output/` rồi tắt event/PvP/daily/red-dot, giữ nền+TQ tự vượt; 05:00 `--restore`. 2 automation đã đăng ký. Giữ `01-red-dot-module.js`, `99-manual-entry.js`, `03-daily-core.js`, `09/11/12/72` để TQ không gãy.
