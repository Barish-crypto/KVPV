# DECISION_LOG — KVPV

> Quyết định kỹ thuật đã được xác nhận bởi source/commit/user. Mỗi entry có bằng chứng. Không ghi quyết định tương lai như đã thực hiện.

---

## D-01 — ESM là nguồn sự thật, không phải `src/` hay bundle

- **Quyết định:** Mọi sửa ở `esm/modules/*.mjs`; rebuild FULL/ESM/Android từ `build.cjs`; không hand-edit bundle.
- **Lý do:** `AGENTS.md:29-36`, `AGENTS.md:117-121`; `build.cjs:189-217` sinh artifact. `src/` là legacy snapshot.
- **Trạng thái:** CONFIRMED, đang áp dụng.

## D-02 — Không có test suite; validation = build + source review

- **Quyết định:** Không thêm script `test`, không chạy verify/regression pin/export check/live mode. Harness forensic nằm riêng `tests/forensic/`, không phải suite dự án.
- **Lý do:** user order; `package.json:5-11` không có `test`; `AGENTS.md:22-27`, `AGENTS.md:91`.
- **Trạng thái:** CONFIRMED.

## D-03 — Strict minimal code policy

- **Quyết định:** Không tạo wrapper/manager/factory/adapter/registry/module mới khi chưa chứng minh không thể nằm ở code hiện có; deletion cần proof 7 lớp.
- **Lý do:** `AGENTS.md:47-55`; user order 2026-11-30.
- **Trạng thái:** CONFIRMED.

## D-04 — Commit ngay sau source change

- **Quyết định:** Mỗi source/build/project-instruction change commit trong cùng turn; message nêu build hash; không push.
- **Lý do:** user rule 2026-11-24; `AGENTS.md:56-60`.
- **Trạng thái:** CONFIRMED.

## D-05 — Dispatcher là admission gate, không phải lifecycle guard

- **Quyết định:** Giữ frozen surface `{claim,forceClaim,withdraw,status,reset}`; không thêm token/revoke/generation. Sửa caller-side nếu có async gap thật.
- **Lý do:** `02-scene.mjs:74-162`; mọi path claim→command synchronous; `KVPV_DISPATCHER_TRACE.md`, `KVPV_CROSS_MODULE_FINDINGS.md`.
- **Alternative bị loại:** token manager — vi phạm D-03 và không có bằng chứng runtime.
- **Trạng thái:** CONFIRMED mechanism; UNKNOWN runtime occurrence.

## D-06 — Actor validity lấy immutable owner lock

- **Quyết định:** `02-scene.mjs::actorValid()` dùng `W.__KVPV_OWN_ACTOR_ID` thay vì boot-time `initialActor`.
- **Lý do:** actor divergence khi relogin; commit `8cc83fb`, rebuild `23775f2b454d`.
- **Trạng thái:** CONFIRMED đã áp dụng.

## D-07 — Watchdog giữ owner priority>=80

- **Quyết định:** `09-modes.mjs:687-688` skip clear/forceClaim khi player lane có owner live `priority>=80`.
- **Lý do:** watchdog từng strip priority-100 PVP sender; commit `0a1f8a7`, rebuild `7a54b6e4fb8e`.
- **Trạng thái:** CONFIRMED đã áp dụng. Không mở rộng guard tới mọi owner khi chưa có evidence.

## D-08 — 11/17 tự track timer/hook, nhưng init vẫn chưa gọi old.stop()

- **Quyết định:** Giữ `stopTimer/stopFocusHook` trong API stop; `start()` arm lại; **không** coi đây là live-patch orphan fix.
- **Lý do:** commit `8e0046c`, rebuild `c83119a48f56`; live patch selectable module không re-init (`72-desktop-control.mjs:280-288`), nên timer cũ không bị nhân đôi bởi patch thường.
- **Alternative bị loại:** thêm 4 module vào `build.cjs` stop-list — sẽ dừng automation đang chạy.
- **Trạng thái:** CONFIRMED source; duplicate chỉ LIKELY nếu `initialize()` lặp.

## D-09 — Radar/observer orphan-loop claim bị loại

- **Quyết định:** Không sửa `31-map-task-radar` / `00-skill-async-observer` theo hướng "thêm old.stop()".
- **Lý do:** source hiện tại đã có `old?.stop?.()` tại `31:50`, `00:44-45`; báo cáo scheduler cũ đã lỗi thời.
- **Trạng thái:** REJECTED old finding.

## D-10 — Thứ tự sửa: lifecycle trước dispatcher

- **Quyết định:** P0 lifecycle/shared state (`04-engine`, `08-range-evidence`, `43-context-brain`) → P1 radar/init guard → P2 dispatcher arbitration → P3 hook dedupe.
- **Lý do:** lifecycle có đường source chứng minh được và affected scope rộng hơn; dispatcher dù reproduce được nhưng không có runtime command-after-loss.
- **Trạng thái:** CONFIRMED plan, CHỜ PHÊ DUYỆT.

## D-11 — Không clear `lane.busy` trong stop()

- **Quyết định:** Giữ `31-four-async-scans.stop():244-245` không clear busy/pending.
- **Lý do:** `finally:193` của callback cũ sẽ clear busy của instance mới nếu stop clear sớm; pending là guard chống replay (`31:185`).
- **Trạng thái:** CONFIRMED rationale.

## D-12 — Forensics gốc được giữ lại nhưng không coi là truth cuối cùng

- **Quyết định:** Dùng 4 báo cáo gốc làm danh sách cần kiểm tra; mọi claim phải đối chiếu source hiện tại; gắn evidence tag.
- **Lý do:** nhiều line/claim đã drift hoặc bị đảo ngược (D-09).
- **Trạng thái:** CONFIRMED, đang áp dụng trong AI_CONTEXT.

## D-13 — Migration bổ sung 4 tài liệu, không tạo trùng lặp

- **Quyết định:** Giữ 10 file AI_CONTEXT hiện có; chỉ tạo `FILE_INDEX.md`, `TEST_REGISTRY.md`, `MODULE_MAP.md`, `RISK_REGISTER.md` sau khi xác nhận MISSING. Không xoá/di chuyển/ghi đè nội dung đúng.
- **Lý do:** user rule 2026-11-30 migration; inventory xác nhận 4 file chưa tồn tại; 10 file cũ đã có nội dung và commit `72acec8`.
- **Trạng thái:** CONFIRMED docs-only, không đổi source.

## D-14 — Protocol 5 bước trước mỗi phiên, HANDOFF là checkpoint

- **Quyết định:** Mọi phiên mới đọc `MASTER_CONTEXT.md` → `DEVELOPMENT_RULES.md` → `CURRENT_STATE.md` → `HANDOFF.md` → `TASK_QUEUE.md`; mọi phiên kết thúc cập nhật HANDOFF; nếu ngắt giữa chừng ghi checkpoint rõ phần chưa làm.
- **Lý do:** user rule bước 5; tránh agent mới bỏ sót trạng thái chờ phê duyệt.
- **Trạng thái:** CONFIRMED, đã ghi vào `MASTER_CONTEXT.md`, `DEVELOPMENT_RULES.md`, `HANDOFF.md`.

## D-15 — P0-3 dừng autoPve cũ trong `initialize()`

- **Quyết định:** Trước khi closure mới của `43-context-brain` được tạo, gọi `old.stopAutoPve()` nếu `KVPV_CONTEXT_BRAIN` cũ tồn tại; catch ghi `KVPV_INIT_ERRORS['43-context-brain.js:oldStop']`.
- **Lý do:** bootstrap re-init có đường source tạo timer thứ hai (`43:323/128`); guard là một dòng, không scheduler/manager mới.
- **Alternative bị loại:** thêm `KVPV_CONTEXT_BRAIN` vào stop-list `build.cjs` — rộng hơn và không xử lý trường hợp `initialize()` lặp ngoài patch.
- **Trạng thái:** CONFIRMED đã áp dụng (build `df16f5a5e42d`); rủi ro PvE tắt một nhịp được ghi trong BUG-03.

## D-16 — P1-4 chỉ latch radar key khi có executor

- **Quyết định:** Trong `31-map-task-radar.mjs:316`, gán `R.key` chỉ khi `result.action` không phải `none`/`error`; vẫn cập nhật `R.lastAt/R.route`.
- **Lý do:** `no_verified_executor` từng bị ghi nhầm thành `already_entered`; đây là một guard tại đúng chỗ, không thêm retry/timer.
- **Trạng thái:** CONFIRMED đã áp dụng (build `bbc9190a85a0`).

## D-17 — P1-5 guard `old.stop()` cho 11/17

- **Quyết định:** Trước IIFE của `11-auto-tianquan` và `17-linh-lung-th`, stop instance API cũ nếu tồn tại; catch ghi `KVPV_INIT_ERRORS` theo từng module.
- **Lý do:** `initialize()` lặp có đường source arm timer/hook mới mà không dừng cũ; guard một dòng tại init là minimal, không đụng `build.cjs` stop-list.
- **Trạng thái:** CONFIRMED đã áp dụng (build `51b9ebda73b0`); live patch vẫn giữ instance cũ theo thiết kế, guard chỉ có tác dụng khi installer chạy lại.

## D-32 — Public đầy đủ API điều khiển cho `37-reborn-goals`

- **Quyết định:** Thêm `start()` nội bộ có chặn timer trùng và public `start/stop/sync/inspect/levelGoal/status` trên `W.KVPV_REBORN_GOALS`; thay khởi tạo cuối file bằng `start()`.
- **Lý do:** `72-desktop-control.mjs` coi module là chưa sẵn nếu API thiếu `stop()`; profile vì thế kẹt ở `waiting_module_api` dù luồng module vẫn chạy.
- **Alternative bị loại:** xoá module khỏi profile/schema — mất tính năng đang có; chỉ thêm `stop` mà thiếu `start` — desktop control restart sẽ không chạy lại được; tạo wrapper riêng — vi phạm minimal policy.
- **Trạng thái:** CONFIRMED source build `a03a506de639`; harness 45/45. Live verify UNKNOWN. Không đụng `allowKNB:false` hay logic nhiệm vụ.

## D-35 — Đẩy ra ngoài khi đứng quá sát trong cast band

- **Quyết định:** Giữ `TQ_CAST_BAND=8` (đã từng sửa kẹt TH300) nhưng thêm nudge radial ra `goal` khi `goal-d>4` trong nhánh `standing_still`; cast vẫn diễn ra cùng lượt.
- **Lý do:** live cho thấy `d=303.58` với goal `310` vẫn thỏa cast band, nên actor đứng yên và trông như áp sát. Thu hẹp band về 5 từng gây kẹt ở `d=304`; bắt actor về đúng 310 trước khi cast cũng từng làm mất lượt đánh.
- **Alternative bị loại:** đổi goal TQ xuống 305 — làm lệch profile/standstill guard và không sửa bản chất band; hạ cast band — tái phát lỗi kẹt cũ; Ngừng cast cho đến khi về goal — giảm DPS.
- **Rủi ro:** thêm một `moveTo` mỗi 1500ms tối đa, có claim movement + `mover.running()` gate; nếu native path blocked thì cooldown ngăn spam. Không đổi cooldown/range/target/RPC/profile.
- **Trạng thái:** CONFIRMED source build `44a4ea995cd7`; live UNKNOWN (game rời TQ trước khi đo).

## D-34 — Giữ calibration TH300 qua đổi wave bằng aggregate theo scene

- **Quyết định:** Thêm `thCalibrationWave` trong `08-range-evidence.mjs`, map theo `scene()` có TTL 10 phút, chỉ dùng cho `tuyetHocCalibration()` và `preferredTh`. Lock không reset khi target/occ đổi trong cùng map; reset khi đổi map. Mọi ngưỡng (`minHitsPerSkill=2`, `maxUnconfirmedPerSkill=3`, `minCastConfirmations=2`) và proof per-occ giữ nguyên.
- **Lý do:** live CDP cho thấy boss đổi wave mỗi vài giây, xoá stats/occ mới nên `complete=false`, `best=null` dù hàng trăm cast. Giữ aggregate là sửa đúng root cause mà không nới `verified` cho 1 hit hay đổi range proof.
- **Alternative bị loại:** hạ `minCastConfirmations` xuống 1 — làm range proof yếu đi toàn module; copy stats/proofs sang occ mới — ghi đè semantics của `verified()`/`supportedDistance()`, ảnh hưởng STRICT và gate khác; chờ game ổn định — không kiểm soát được.
- **Trạng thái:** CONFIRMED source builds `9d96c61d5e05`, `0110695d0fc8`; live xác nhận `attempts/unconfirmed` cộng dồn qua wave, nhưng `locked=true` chưa quan sát được vì game ra `outside_tianquan_native_combat`. Không đổi cooldown/range/target/RPC/profile.

## D-33 — Ưu tiên skill TH300 đã lock trong `fastCast()` sweep

- **Quyết định:** Khi calibration đã lock (`ST.mode==='STRICT'`, `thCalibration.autoLocked`, `skillId>0`) và vẫn ở scope TH300, `mapSkillSweep()` đưa skill đó lên đầu danh sách quét và mỗi lượt thử bắt đầu từ nó. Các skill native-ready khác vẫn nằm sau làm fallback; `pace.cursor` được giữ ở 0 chỉ trong trạng thái lock.
- **Lý do:** D-31 chỉ sửa `selectSkill()`/hook gate, nhưng `fastCast()` là sender chính ở far ring và gọi `W.KVPV_MAP_SKILL_SWEEP()` trực tiếp (`08:2694`). Không có bước ưu tiên này thì skill mạnh nhất chỉ chiếm 1/8 lượt TH, không phải "nhiều sát thương nhất".
- **Alternative bị loại:** Giới hạn cứng `sweepIds=[locked]` — khi skill đang cooldown sẽ bỏ trống lượt cast vì `pace.weave` vẫn bật; đổi `defaultThOrder` theo multiplier catalog — đã có sẵn và D-30 đã loại; thêm helper/ranking registry mới — vi phạm minimal policy; bỏ cơ chế calibration để luôn cast `1008` — không phản ánh damage thực tế đã đo.
- **Rủi ro:** Khi skill lock chưa native-ready, fallback vẫn có thể cast skill yếu hơn (hành vi cũ), nên DPS không giảm vì idle. STRICT ở hook `selectSkill()` vẫn giữ gate cũ. Không đụng cooldown/range/target/RPC/profile.
- **Trạng thái:** ban đầu CONFIRMED source build `6020668d8fdb`; live CDP sau đó cho thấy `locked=false` vì BUG-17, nên quyết định mở rộng ở build `6c7ea99a0efa`: `preferredTh` = skill lock nếu có, ngược lại là skill có mean damage confirmed cao nhất (`hits>=1`) trên target hiện tại. Vẫn giữ fallback và mọi gate native. Rollback = bỏ `preferredTh`, trả `sweepIds=thIds` và `start=pace.cursor`.
- **Bổ sung lý do:** 226 cast/15s nhưng chỉ 2 hit và boss đổi wave 3 lần; chờ calibration `complete` là chờ vô hạn trong điều kiện thực tế. Dùng damage đã confirm dù chỉ 1 hit vẫn tốt hơn thứ tự catalog tĩnh, và không làm giảm ngưỡng `verified` dùng cho STRICT/range proof.

## D-31 — Bật auto-lock skill TH300 theo sát thương đã xác nhận

- **Quyết định:** `KVPV_TQ_SINGLE_STRONGEST_TH=true` và `thCalibration.minHitsPerSkill=2`, bằng `CFG.minCastConfirmations=2`.
- **Lý do:** sau BUG-14, runtime đã có `castAttempts/confirmedPairs` thật và `cosmic.strongestTH=1007`, nhưng `best=null` vì toggle tắt và ngưỡng 3 hit. Với 2 hit được xác nhận, skill đã đạt `verified=true` và có `verifiedDistance>=300`, đủ để so sánh damage trung bình.
- **Alternative bị loại:** giữ ngưỡng 3 — chậm lock và vẫn bỏ sót skill đã verified; lock theo catalog multiplier — đã có sẵn thứ tự `1008→1001`, nhưng không phản ánh damage thực tế; lock theo hit đơn — `1005` có 1 hit cao nhưng chưa đủ tin cậy.
- **Rủi ro:** STRICT chỉ cast skill được lock; nếu boss/wave đổi, calibration reset và SCAN lại (`08:2859`). Không đổi cooldown/range/RPC.
- **Trạng thái:** CONFIRMED source build `9a26d3c11a73`; harness 45/45. Live verify UNKNOWN vì tab đang reload.

## D-30 — Ghi cast proof cho sweep skill để tối ưu sát thương

- **Quyết định:** Khi `KVPV_SKILL_SWEEP_CAST===true`, vẫn tạo pending cast record tối thiểu trước khi `invokeNative()`: `expire()`, `stats().attempts++`, mark same-id pending là `ambiguousTH`, đưa vào `ST.casts` với `occ/targetId/scene/distance`, rồi `metrics.cast()`. Giữ nguyên cờ sweep để bỏ qua các gate không liên quan.
- **Lý do:** TH300 SCAN cast hàng nghìn lần nhưng `onHit()` không tìm được cast để đối chiếu → calibration 0 hit, adaptive pacing không có sample. Thứ tự skill đã là damage-descending (`1008→1001`), nên không cần đổi thứ tự; chỉ cần confirmation hoạt động.
- **Alternative bị loại:** đổi `defaultThOrder` — đã đúng; bật burst30s — thêm gap 1500ms, giảm DPS; tạo helper/registry mới — vi phạm minimal policy; đọc HP delta trực tiếp để giả damage — không phân biệt được skill.
- **Trạng thái:** CONFIRMED source build `9e2c0dd69847`; harness 45/45 PASS. Live verify UNKNOWN vì tab dừng ở màn chọn server; rollback = bỏ khối ghi record trong nhánh sweep.

## D-29 — Chỉ nới safe-context cho lò luyện đơn Tiên Phủ

- **Quyết định:** `svipContext()` nhận cờ `allowCommonMission`; `runXianfu(78)` truyền `true`, còn `runXianfuTasks`, 76/77 và 85-88 giữ nguyên. Khi `isInMission=true`, chỉ cho phép nếu `isCommonScene===true`, `curSceSwitchState===3` và không có combat owner.
- **Lý do:** CDP cho thấy red 78 active, lò rảnh, energy đủ nhưng cờ mission stale chặn RPC; furnace chỉ gọi `getBuildProduceAward`/`makeItem`, không mở UI hay vào phó bản.
- **Alternative bị loại:** bỏ hoàn toàn `isInMission` cho mọi Tiên Phủ — có thể tác vụ trong lúc chuyển scene; đổi handler 84 — ngoài phạm vi và không cần; reload game để xóa cờ — không phải lỗi source.
- **Trạng thái:** CONFIRMED source/build `55705b6362d7`; harness 45/45 PASS. Live verify UNKNOWN vì tab đang khởi động lại; rollback bằng cách gọi `svipContext()` không đối số trong `runXianfu`.

## D-28 — Đồng bộ goal tháp giữa scope và standstill guard

- **Quyết định:** `00-far-scope.goalFor(kind)` trả `FAR_STANDOFF_GOAL-5` (305) cho `LINH_LUNG`/`PHU_VAN`; `09-modes:205` gọi `goalFor?.(scope?.kind)` thay vì không đối số. Goal 310 giữ nguyên cho Thiên Quan/đường thường.
- **Lý do:** TH300 đã đặt goal tháp 305 để có margin native range, nhưng `09-modes` vẫn kỳ vọng 310 nên standstill guard từ chối mọi waypoint 305; actor kẹt `d=351.27`, `validRange=false`, fastCasts đứng im.
- **Alternative bị loại:** hạ `clientRangeLimit` hoặc đổi band 300..310 — đổi policy range; ép moveTo tới 310 — collision/native loop; focus emulation — không sửa được guard.
- **Trạng thái:** CONFIRMED build `903dd302ce5d`, harness 45/45 với `TOWER-GOAL-STATIC`; watcher CDP 5p xác nhận `d→304`, `validRange=true`, fastCasts tăng, HP giảm thật. Rollback: trả `goalFor` về 310 mọi scope và `09-modes` về `goalFor()`.

## D-27 — Mở kẹt TH300 bằng cast band có chừng mực

- **Quyết định:** `TQ_CAST_BAND 5→8`, positioning guard chỉ áp trong band, bỏ radial `native_move_in_flight` guard (giữ centre-tap). Không đổi goal 310 hay band 300..310.
- **Lý do:** Snapshot CDP cho thấy acc `941` bị kẹt ở `d=304` với goal `310`, waypoint `11506` không tới được do collision/native loop; acc `946` ở `d≈316`. Cả 2 có target và skill sẵn nhưng không vào `tqCastBand`.
- **Alternative bị loại:** giữ band 5 và ép moveTo tới 310 — thất bại do collision; chặn toàn bộ native moveTo — phá game; hạ goal — đổi policy range.
- **Trạng thái:** CONFIRMED build `75450bebe143`, harness 44/44, CDP verify HP boss giảm thật trên cả 2 acc. Rollback: trả band về 5, khôi phục 2 guard.

## D-26 — P1-6 mở lại từ runtime trace, fix bằng guard tại chỗ

- **Quyết định:** Không thêm lease/timer. Thêm `if(r.m?.running?.()===true)` trước `forceClaim`/`moveTo` trong `recoverFarRing` (`:3785`) và `centreTapTick` (`:3907`, trừ `forceExit`), trả về `native_move_in_flight` để tick/watchdog thử lại.
- **Lý do:** Trace `.kvpv-live/diagnostics/runtime-trace-20261130-0943.json` ghi 12/56 moveTo conflict; 4 lần do `08-centre-tap` với `mover.running()===true`, bác bỏ kết luận trước đó rằng `stop()` đủ. Guard tại chỗ là sửa nhỏ nhất; 8 conflict còn lại có lane `null`/`09-combat-engine` và args thập phân → native path.
- **Alternative bị loại:** giữ movement lease 1800-2200ms với renew timer — thay đổi arbitration/speed boost; bỏ qua conflict — đã có bằng chứng runtime.
- **Trạng thái:** CONFIRMED đã áp (build `d91538504d1a`); harness 44/44 PASS với `P1-6-RUNTIME-GUARD-STATIC`. Context flapping 9 lần/257s và ACK 6365 vẫn là phát hiện phụ, chưa patch. Guard radial tại `:3785` sau đó đã bị revert ở D-27 vì chặn recovery; chỉ còn guard centre-tap.

## D-25 — BUG-11/12 giữ latent, bổ sung evidence nguồn

- **Quyết định:** Không đổi `sendAndWait` và không await scheduler callback; thêm `ACK-SCOPE-STATIC` và `SCHEDULER-SYNC-STATIC` vào harness để khóa phạm vi rủi ro.
- **Lý do:** `sendAndWait` đã có owner riêng, `done` guard, cleanup, listener trước send và chỉ 2 event code (`5081`/`6365`); vẫn thiếu payload correlation nên giữ POSSIBLE. Scheduler hiện chỉ đăng ký callback sync, nên thiếu `await` đang INERT.
- **Alternative bị loại:** thêm correlation layer/async scheduler rework — thay đổi native ACK/scheduler contract khi chưa có trace, vi phạm minimal policy.
- **Trạng thái:** CONFIRMED source; harness 43/43 PASS, build không đổi `e5ee67a17322`. Mở lại khi có trace ACK lạ hoặc callback async thật.

## D-24 — P1-6 REJECTED: lane reclaim không phải moveTo conflict

- **Quyết định:** Không giữ movement lane sau `moveTo` của `08`; không thêm timer/lease state. Ghi P1-6 là rủi ro đã được bù bởi guard hiện có.
- **Lý do:** `D-07` chỉ chứng minh `84` có thể thắng lane lúc 500ms; nhưng `84:128` và `23:895` kiểm tra `mover.running?.()!==true`, `71`/`09-combat` chỉ đổi speed, `08:3798/3915/3933` gọi `r.m.stop?.()` trước moveTo, và `09-modes:180-220` chặn inward waypoint khi standstill. Không có bằng chứng guard bị vượt qua.
- **Alternative bị loại:** thêm lease 1800-2200ms + renew timer — thay đổi arbitration/speed boost mà không có runtime trace, vi phạm minimal policy.
- **Trạng thái:** CONFIRMED source; harness `D-07` clarified + `MOVE-RUNNING-GUARD-STATIC`, 41/41 PASS. Không rebuild (không đổi production source). Nếu trace game sau này cho thấy moveTo vẫn chồng, mở lại task với evidence.

## D-23 — P3-13 dedupe focus hook theo identity

- **Quyết định:** Trước khi push vào `W.__KVPV_TQ_FOCUS_ON_HOOKS`, `16`/`17`/`25` kiểm tra `hooks.indexOf(hook)<0`; `25` gán arrow vào `focusHook` để có identity ổn định trong cùng closure.
- **Lý do:** re-init/push lặp có thể làm `00-far-scope` gọi cùng một profile hook nhiều lần (`BUG-09`); guard một dòng, không registry/timer mới.
- **Alternative bị loại:** dedupe theo `hook.name` hoặc xoá hook cũ theo tên — có thể xoá nhầm hook của module khác; thay đổi unload contract.
- **Trạng thái:** CONFIRMED đã áp dụng (build `e5ee67a17322`); `HOOK-DEDUPE-STATIC` + `T-06` control, harness 40/40 PASS. Duplicate runtime vẫn UNKNOWN; closure mới sau re-init vẫn có identity mới.

## D-22 — P2-12 tách guard re-arm của `scheduleTick()`

- **Quyết định:** `84:92` và `71:210` dùng hai nhánh: `S.timer===null` → arm ngay (cập nhật `pollMs`); `S.pollMs===ms` → no-op chỉ khi timer còn sống; nhánh đổi pollMs vẫn clear/re-arm như cũ.
- **Lý do:** điều kiện gộp cũ không arm lại nếu timer bị huỷ mà `pollMs` vẫn bằng `ms`, làm module im lặng (`BUG-10`).
- **Alternative bị loại:** bỏ hoàn toàn guard `pollMs===ms` — sẽ clear/re-arm mọi tick, tăng chi phí và có thể trượt chu kỳ poll.
- **Trạng thái:** CONFIRMED đã áp dụng (build `d2c7d98b934e`); `REARM-STATIC` + harness 39/39 PASS. Runtime occurrence vẫn chưa đo.

## D-21 — P2-11 giải phóng lease của 81 sau claim-fail/cast

- **Quyết định:** Thêm `releaseDispatch()` vào nhánh claim thất bại, nhánh transform cast và sau `finally` của cast thường trong `81-tranh-ba-tu-phuong-pvp.tick()`; không đổi `_f7t()`, `combat()`, `PLAYER_ASK_*` hay chainArm gate.
- **Lý do:** sender 100 giữ candidate tới TTL dù không cast, làm nghẽn lane (`BUG-06`); withdraw sau native command vẫn giữ nguyên thứ tự claim→command synchronous.
- **Alternative bị loại:** withdraw trước cast — có thể trao lane trong lúc lệnh native chưa gửi; thêm token/revoke — vi phạm frozen surface.
- **Trạng thái:** CONFIRMED đã áp dụng (build `b6dcf04a47a7`); harness `P2-11-STATIC` + `D-01/D-05` control, 38/38 PASS. Runtime starvation vẫn chưa đo.

## D-20 — P2-9 chỉ xoá candidate mới thua verdict

- **Quyết định:** Trong `claim()/forceClaim()`, lưu `const won=select(lane,at)===sender;`; xoá candidate chỉ khi `!won&&!previous`. Candidate đã thắng nhưng đang chờ settle vẫn được giữ; `forceClaim` vẫn đặt `ownerSince=at-settleMs`.
- **Lý do:** failed claim từng để lại candidate làm nghẽn lane tới TTL (`D-05`); xoá mọi candidate thua sẽ phá settle của newcomer (`D-01`), nên guard phải kèm `!previous`.
- **Alternative bị loại:** xoá candidate trong `withdraw()`/caller — vượt phạm vi dispatcher và không phân biệt candidate mới/cũ.
- **Trạng thái:** CONFIRMED đã áp dụng (build `c00bc6266d16`); harness `D-02/D-05` inverted + `DISPATCH-CLAIM-CLEANUP-STATIC`, 37/37 PASS.

## D-19 — P2-8 prune candidate trước khi đọc `previous`

- **Quyết định:** Trong `claim()` và `forceClaim()` của `02-scene.mjs`, gọi `select(lane,at)` ngay sau `laneFor(channel)` rồi mới đọc `previous`; giữ nguyên sort, settle 250ms, TTL 1200ms, priority và frozen surface.
- **Lý do:** expired candidate từng tái dùng `firstSeen` cũ và thắng sender đang sống (`D-02`); `select()` đã có sẵn bước prune, không tạo helper hay đổi arbitration semantics.
- **Alternative bị loại:** xoá candidate trong `catch`/caller — vượt phạm vi và có thể replay lệnh thật.
- **Trạng thái:** CONFIRMED đã áp dụng (build `c2d471eac11e`); harness `D-02` inverted + `DISPATCH-PRUNE-STATIC`, 36/36 PASS. Runtime occurrence vẫn UNKNOWN.

## D-18 — P2-10 xoá withdraw chết của keeper

- **Quyết định:** Xoá `withdrawDispatch()` và 10 call sites trong `09-range-keeper310.mjs`; không thay đổi logic keeper/dispatcher khác.
- **Lý do:** module header khai "Không gọi claim()" và grep toàn `esm/` không tìm sender `09-range-keeper310` trong `claim/forceClaim`; lời gọi luôn trả `false` (`D-06`).
- **Trạng thái:** CONFIRMED đã áp dụng (build `6f18ccb9b508`); không giải quyết starvation của 14 sender còn lại.

---

## Các phương án đã bị loại (tóm tắt)

| Phương án | Lý do loại |
|---|---|
| Tạo `KVPV_TH300_SCAN` global mới | Global không tồn tại; thật là mode string + operation + flag (`KVPV_ARCHITECTURE_AUDIT.md:18-28`) |
| Gộp validator host/browser | Hai lớp validate độc lập có chủ đích (`KVPV_ARCHITECTURE_AUDIT.md:53`) |
| Gộp skill observer/pacing/sender | Ba trách nhiệm khác nhau (`KVPV_ARCHITECTURE_AUDIT.md:59`) |
| Xoá module stub nhỏ | Mỗi module giữ global + dashboard toggle + export (`CODEBASE_AUDIT.md:43`) |
| Reintroduce preset setters đã xoá | User đã xác nhận một combo duy nhất (`AGENTS.md:148`, `:165`) |
| CDP focus spoofing / focus timers | Đã bị xoá; cấm reintroduce (`AGENTS.md:169`) |
| Sửa `windows-app` | User nói không cần (`AGENTS.md:88`) |
