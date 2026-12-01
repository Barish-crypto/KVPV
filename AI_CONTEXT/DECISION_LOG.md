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

## D-58 — Ngự thú 200ms, không được burst bỏ gap

- **Quyết định:** Đặt `rideMinGapMs=200` ở runtime và mọi preset; trong `rateAllow()`, đường burst (`gap=0`) chỉ áp khi `key!=='ride'`. Các lane khác vẫn 10ms và burst bình thường; mọi bypass ride/Thần Thú, far-ring hold, cap 120/s giữ nguyên.
- **Lý do:** user "chỉnh lại ngự thú 200ms". Bản chỉ đổi gap (`35de23786c6c`) vẫn chạy ~15/s vì `followBurst()` truyền `burst=true` cho cast thứ 2+, làm gap=0 — phải chặn riêng cho ride thì 200ms mới có tác dụng.
- **Alternative bị loại:** hạ `castsPerPoll` chung — ảnh hưởng mọi companion; tắt `rideNoCooldown` — đổi policy khác ngoài yêu cầu; bỏ burst globally — chậm cả pet/fuwa/thần thú.
- **Trạng thái:** CONFIRMED build `113d8c3b5cfd`; live gaps `[10,200]`, flags vẫn true, `healthy=true`, stack sạch; ride +8/5s acc `941`, +21/5s acc `946` (~4,2/s, khớp trần 5/s).
- **Rủi ro:** DPS giảm đáng kể so với ~62/s trước; rollback revert commit này về `79c8c40635c4`.

## D-57 — Phúc Oa giữ vòng ngoài trên map far-ring

- **Quyết định:** Trong `approachTarget()` của `50-companion-combat.mjs`, nếu `farRingScope()` thì trả `far_ring_hold`, reset `approachSince` và không gọi `moveTo` cho pet/fuwa. Map thường giữ approach cũ; farSupport vẫn cho cast từ ring.
- **Lý do:** policy của module đã nói pet/fuwa không được đi vào boss ở TQ/LL/PV, nhưng code vẫn move tới `stopDistance=30`, rồi follower kéo ra vòng 310 → lặp. Đây đúng triệu chứng user báo "tự di chuyển liên tục ra vào".
- **Alternative bị loại:** chỉ tăng `minGapMs` approach — làm chậm dao động chứ không dừng; đổi `castDistance`/`stopDistance` — vẫn đưa fuwa vào boss; tắt farSupport — mất cast.
- **Trạng thái:** CONFIRMED source build `79c8c40635c4`, FULL bundle chứa `far_ring_hold`; live build nạp và `healthy=true` nhưng cả 2 tab đang `2101/OUTSIDE` nên chưa verify hành vi. Rollback revert commit này.
- **Kỳ vọng verify:** trong Thiên Quan, `approachReason.fuwa='far_ring_hold'` và `approachMoves.fuwa` không tăng; nếu vẫn di chuyển thì nguồn move không phải module này.

## D-56 — Hạ nhịp 1ms về 10ms, giữ bypass

- **Quyết định:** Đổi mọi thời gian nhịp từ `1ms` sang `10ms`: `KVPV_ASK_GAP_MS`, `KVPV_FAR_ASK_GAP_MS`, TH base/tower, và toàn bộ companion `minGapMs`. Giữ `basicStreak=1`, cap 120/s, 16 cast/poll, `rideNoCooldown`, animation bypass cho ride/Thần Thú, pose `factor=1`.
- **Lý do:** user "chỉnh lại 10ms" — yêu cầu chỉnh thời gian, không yêu cầu revert policy/bypass. 10ms vẫn nhanh hơn profile 20/12 trước đó nhưng giảm tải so với 1ms.
- **Alternative bị loại:** revert hẳn về `0c8183c9677a` (mất bypass ride/Thần Thú và clone 12 → người dùng không yêu cầu); giữ 1ms (đi ngược lệnh); đổi `basicStreak` (không phải thời gian).
- **Trạng thái:** CONFIRMED build `28361b336fa1`; live `ask=10/10`, TH `[10,1,10]`, gaps `[10,10,10,10]`, flags `[true,true,true]`, `healthy=true`, stack sạch. Acc `946` HP giảm 282,22B/10s cùng boss — vẫn damage thật.
- **Rủi ro:** thấp hơn 1ms nhưng vẫn profile tải cao; rollback revert commit này về `981d2d73f5fb` nếu muốn lại 1ms.

## D-55 — Ngự thú casting ở 1ms

- **Quyết định:** Trong `follow()`, gate `_jh.isPlaying` được bỏ cho cả `key==='ride'`. Thêm `rideNoCooldown` (mặc định bật trong package) để `cooldownWaitMs()` trả 0 cho `MOUNT_SKILL_IDS`; vẫn giữ native cooldown (đặc biệt illusion 30s), pose `factor=1`, server cooldown/target/range.
- **Lý do:** user "ngự thú cũng phải 1ms". Đo trước ride chỉ ~1/s do pose native + client gate `0.05×cd`≈65ms; cap 120/s vô dụng nếu các gate này còn.
- **Alternative bị loại:** hạ `companionCooldown.scale` chung — ảnh hưởng pet/FAST ngoài yêu cầu; tắt `KVPV_COMBAT_VISUAL` — rủi ro route cast ở `08/71/76/81`; bỏ native cooldown illusion — không được đụng native/server gate.
- **Trạng thái:** CONFIRMED build `981d2d73f5fb`; live `rideNoCooldown=true`, `rideAnimationBypass=true`, `healthy=true`, stack sạch. Ride +460 (~23/s) acc `941`, +1239 (~62/s) acc `946` trong 20s; soak 30s acc `941` +1616, acc `946` alive dù CDP timeout transient. Chưa soak dài.
- **Rủi ro:** tải gửi rất cao trên acc chính; nếu disconnect, revert về `15ad5f807fee` hoặc tắt riêng `rideNoCooldown` bằng console `KVPV_COMPANION_COMBAT.configure({rideNoCooldown:false})`.

## D-54 — Thần Thú casting ở 1ms dù pose native

- **Quyết định:** Trong `follow()` của `50-companion-combat.mjs`, gate `combat._jh.isPlaying===true` chỉ áp khi `key!=='than_thu'`; Thần Thú được cast skill native-ready tiếp theo ngay cả khi pose trước còn chạy. Giữ `factor=1`, `unlimited=false`, client cooldown `0.05×cd`, server cooldown/target/range.
- **Lý do:** user chọn "1ms luôn" sau khi thấy Thần Thú chỉ ~1/s (acc `941`) và 0/10s (acc `946`). Nguyên nhân là animation native làm `_jh.isPlaying` true liên tục; cap 120/s vô dụng nếu gate này chặn. Đây là cách duy nhất giữ tốc độ pose native mà vẫn tăng cast.
- **Alternative bị loại:** tăng `factor` pose companion — user muốn native; tắt hẳn `KVPV_COMBAT_VISUAL.enabled()` — module `08/71/76/81` cần enabled() để route cast; bỏ `no_ready_native_skill`/server cooldown — không được phép đụng native/server gate.
- **Trạng thái:** CONFIRMED build `15ad5f807fee`; live `thanThuAnimationBypass=true`, `healthy=true`, stack guard sạch. Thần thú +19/+15 lượt/10s; soak 30s +61/+48, actorAlive=true. `no_ready_native_skill` vẫn xuất hiện do cooldown native 30-60s — không phải lỗi client.
- **Rủi ro:** pose có thể chồng/cắt nhau; nếu thấy visual lạ hoặc stack error, revert commit này về `b01d4ca3288a`.

## D-53 — Thử profile 1ms, giữ animation native

- **Quyết định:** `KVPV_ASK_GAP_MS=KVPV_FAR_ASK_GAP_MS=1`; TH base và tower `1ms/1 basic`; companion mọi role/map `maxPerSec=120`, `minGapMs=1`, `castsPerPoll=16`, thần thú `120/s` gap `1ms`. `KVPV_COMBAT_VISUAL` chạy `factor=1`, `unlimited=false`, `governor=false` — pose pet/FAST native, player vốn native.
- **Lý do:** user muốn "tất cả 1ms thử xem sao" với điều kiện giữ animation native. `unlimited:false` tự map `factor=99` nên phải truyền explicit `factor:1`. Giữ `enabled:true` vì `08-range-evidence`/`71`/`76`/`81` dùng `KVPV_COMBAT_VISUAL.enabled()` để route cast; tắt hook có thể gây đệ quy.
- **Alternative bị loại:** override runtime rồi không build — gói tự re-apply mỗi 2s sẽ ghi đè; hạ TH base nhưng giữ drift hardcode `800/3` — `healthy=false` giả và apply lặp; tắt hẳn visual hook — rủi ro cast routing; đưa ask về 8ms — đi ngược yêu cầu thử 1ms.
- **Trạng thái:** CONFIRMED source build `b01d4ca3288a`; rebuild FULL/ESM/MANIFEST/Edge/Android. Live cả 2 tab đúng config, `healthy=true`, guard inject lại; soak 30s actorAlive=true, không disconnect. Companion vẫn ~1/s do `native_companion_cooldown`, player acc chính ~45/s/10s. Chưa A/B DPS, chưa soak dài.
- **Rủi ro:** 1ms là vùng từng gây disconnect; đây là profile thử nghiệm, không phải 24/7. Nếu disconnect, revert về `0c8183c9677a`; nếu chỉ hạ tải, tăng ask trước, đừng đụng native cooldown/animation.

## D-52 — Tăng nhịp cast cả player + companion, mọi map

- **Quyết định:** `KVPV_ASK_GAP_MS=20` mọi map, `KVPV_FAR_ASK_GAP_MS=12` trên TQ/LL/PV; companion main `22/s, 4/poll` map thường và `26/s, 5/poll` far-ring, thần thú `8/10`; clone-safe nâng nhưng vẫn thấp hơn main (`12/s, 2/poll`, thần thú `4`). Giữ nguyên TH base `800/3`, tower `500/2`, sàn disconnect 8ms, mọi gate cooldown/range/target/RPC/dispatch/event.
- **Lý do:** user chọn "cả hai acc / cả hai lớp" sau khi được cho thấy acc phụ bị cap `5/s` (~1.4/s thực tế) và acc chính player ~27/s nhưng companion bị chờ lane. Không hạ TH base vì drift check hardcode `800/3`; không đụng 8ms vì đây là trần disconnect lịch sử.
- **Alternative bị loại:** đưa clone lên ngang main — từng gây disconnect ở acc phụ; bỏ `combat_dispatch_wait` / force-claim cho companion — vượt arbitration; hạ ask về 8ms — disconnect floor; đổi TH base — bắt sửa drift plumbing ngoài phạm vi.
- **Trạng thái:** CONFIRMED source build `0c8183c9677a`; rebuild FULL/ESM/MANIFEST/Edge/Android. Live cả 2 tab nạp build, `ask=20/far=12`, `cc=12/26`, `healthy=true`; đo 10s player +372/+375, companion +108/+13 (acc chính vẫn kẹt `native_companion_cooldown`). Không A/B DPS.
- **Rủi ro:** tải RPC tăng trên mọi map, đặc biệt clone; nếu disconnect hạ clone `12→8` hoặc ask `20→30/far 12→20` trước. Rollback revert commit này về `0b6396bbda66`.

## D-51 — Nhanh riêng cho 3 map far-ring

- **Quyết định:** Tách profile: `KVPV_ASK_GAP_MS=50` cho map thường, `KVPV_FAR_ASK_GAP_MS=20` cho Thiên Quan/Linh Lung/Phù Văn; TH base `800/3` nhưng `thTower` `500/2` áp cho cả 3 far scope (đổi `thParams()` sang `FAST_TH_SCOPES` vì `NO_ENTRY_ARC_SCOPES` trước đây chỉ có 2 tower map); companion main `22/s + 4/poll` chỉ khi `farRingScope()`, map khác `18/3`, clone vẫn `5/1/2`.
- **Lý do:** user chấp nhận profile thận trọng cho 24/7 nhưng yêu cầu 3 map far-ring vẫn cast nhanh. Đây là nơi actor đứng yên, đã có A/B acc clone `+10.8%` với profile nhanh, nên tải RPC tăng chỉ khi đang farm boss.
- **Giữ nguyên:** event/verify/re-entry/package fixes; native cooldown/animation/server gate; không wrap native method; `TRU_TIEN` vẫn basic-only.
- **Trạng thái:** CONFIRMED source build `0b6396bbda66`, commit `2d0d16d`. Live acc `946` đang map thường `2152`: `ask=50/far=20/gap=800/streak=3/tower=500-2/cc=18/3`, `drift=0`, `KVPV_INIT_ERRORS={}`, 0 exception/5s. Chưa đứng trong far map để đo `cc=22/4`, nhưng `effectivePackage()` và `packageScopeCheck()` đã được xác nhận bằng source + config nạp.
- **Rủi ro:** tải RPC tăng khi vào 3 map boss; nếu disconnect thì hạ far ask về 30 hoặc companion về 18/3 riêng far. Rollback về D-50.

## D-50 — Profile 24/7 thận trọng

- **Quyết định:** Hạ 3 knob tải về mức đã chạy ổn trước đó: `KVPV_ASK_GAP_MS=50`, `KVPV_FAR_ASK_GAP_MS=30`; `KVPV_TH_POLICY` base/tower `800ms/3 basic`; companion main `18/s`, `3 cast/poll`, thần thú `6/s`. Clone-safe vẫn `5/1/2`.
- **Lý do:** sau audit, source/build sạch và live 10s không exception, nhưng profile tải cao (`20ms` toàn map, `22/s`, `500/2`) chưa có soak 24h và nhiều fix event chưa gặp lại cửa sổ. User duyệt chuyển profile thận trọng để treo 24/7.
- **Giữ lại:** mọi fix event/far-ring casting, Tiên Tôn matchmaking watchdog, Tiên Duyên package không wrap native, Hồng Hoang re-entry, damage attribution/supersede, all-map `applyToScope`. Không revert logic nào.
- **Trạng thái:** CONFIRMED source build `c0cb3b2313d1`, commit `bd67a30`. Live acc `946`: `ask=50/far=30/gap=800/streak=3/ccMax=18/tempo=3`, `appliedScopeKey=2152/OUTSIDE`, `drift=0`, `KVPV_INIT_ERRORS={}`, 0 exception trong 5s.
- **Rủi ro:** DPS thấp hơn profile aggressive; nếu muốn tăng lại sau một chu kỳ event ổn định thì bật từng knob một. Rollback về `20/20 + 500/2 + 22/4`.

## D-49 — Watchdog vào lại Hồng Hoang khi bị đẩy ra giữa event

- **Quyết định:** Trong `followHong()` của cả `03-daily-core` và `04-engine`, nếu job `honghoang` mà `!h.isInside` nhưng đang ở common scene, event còn mở, chưa đầy lượt, không team/mission/blocked thì gửi lại `rqEtScene(h.map)`, tối đa `2` lần/lượt, tối thiểu `3s` giữa hai lần, reset `step='entering'` và `j.at`. Quá giới hạn thì giữ hành vi cũ `finish(false, ...)`.
- **Lý do:** live acc chính vào map `2181` (`sceneType=17`) nhưng user thấy bị out; `KVPV.actions.history()` không có `hong-exit`, chỉ có `hong-enter` (acc phụ 2 lần lúc 20:45:02 và 20:45:17) và counter tăng. Nghĩa là có lần rời scene không do lệnh exit có chủ đích của bot. Watchdog giúp tự vào lại thay vì bỏ lượt.
- **Alternative bị loại:** retry vô hạn — risk spam RPC/kẹt event; bỏ hẳn `finish(false)` — có thể giữ job treo ngoài event; disable event-priority — không liên quan vì không có `hong-exit` mới.
- **Trạng thái:** CONFIRMED source build `d1c82e6d0480`, commit `56be115`. Live lúc đo trước fix: acc chính `10/20`, acc phụ `16/20`, `step=collecting`; sau nạp build event đã đóng (`job=rảnh`, map 2021/2997) nên chưa kích hoạt được watchdog. Kỳ event sau cần thấy `hong-enter` mới khi bị đẩy ra và không vượt 2 lần/lượt.
- **Rủi ro:** nếu native/server liên tục đẩy, tối đa 2 lần rồi vẫn finish; không đổi cooldown/range/target/kNB. Rollback revert `56be115`.

## D-48 — Áp dụng full skill package trên mọi map

- **Quyết định:** Trong `50-companion-combat.mjs`, `packageScopeCheck()` chạy từ `sync()` và gọi `applyToScope(kind, goalFor(kind))` mỗi khi key `map/kind` đổi. Status có `appliedScopeKey`. `applySkillPackage()` vẫn chạy định kỳ qua `packageAutoCheck()`.
- **Lý do:** `applyToScope()` trước đây chỉ được gọi bởi module 11/16/17 (Thiên Quan/Linh Lung/Phù Văn); các map khác và map event chỉ nhận nửa gói (companion/tuyệt học) chứ không có profile basic/TH của TH300. User yêu cầu áp dụng "tất cả map kể cả map event".
- **Giữ nguyên:** `allowTuyetHoc=false` cho `TRU_TIEN`, goal 305 cho tower/310 cho map khác, `farSupport`/clone-safe/native cooldown/RPC không đổi. Không wrap native method nên không lặp lỗi `_h._mvt`.
- **Trạng thái:** CONFIRMED source build `1a804432521e`, commit `80a77b4`. Live acc `946`: `scopeKey=2994/OUTSIDE`, build mới, `drift=0`, `lastError=''`. Chưa có A/B DPS trên từng map, nhưng cấu hình package được xác nhận đã apply theo map.
- **Rủi ro:** re-apply khi đổi map có thể reset cursor basic; chỉ xảy ra đúng lúc map đổi và `applyToScope()` đã có guard giữ profile zero-wait. Rollback bỏ `packageScopeCheck()`.

## D-47 — Bỏ hook native trong Tiên Duyên để hết `_h._mvt`

- **Quyết định:** `86-tien-duyen-dai-chien.mjs` không wrap `_f7t`/`combat` nữa. `castPackage()` chạy từ timer 250ms, hỏi shared sweep bằng selector thật, commit rồi gọi `KVPV_SKILL_CAST_VERIFY.cast()`. `marryBattle` giữ nguyên luồng rương/auto-attack native.
- **Lý do:** sau D-46, CDP ghi `Uncaught TypeError: _h._mvt is not a function` tại `_f.combat` với stack `sweepPick → guardedNative → wrapper → trackCast → combat`. Nguyên nhân: `installMain8001()` được gọi mỗi `reconcile()`, wrapper selector bị bọc chồng nên native picker quay lại chính hook, gọi `combat()` với đối số của selector.
- **Alternative bị loại:** giữ hook nhưng detect wrapper cũ — dễ vỡ khi module khác cũng wrap; bỏ sweep hoàn toàn — trái yêu cầu mở package; disable marryBattle — mất rương/reward. Timer riêng không đụng method native nào nên hết đệ quy.
- **Trạng thái:** CONFIRMED source build `b0f603d0c442`, commit `6b6bd6f` (sau `485fade`/`34364323d055`). Live 6s sau nạp: `mvtExceptions=0`, `td.error=''`; event đã đóng (`map=2992`, `event_entry_retry_limit`) nên chưa đo `packageCasts` trên boss. Kỳ sau cần xác nhận package cast và rương vẫn nguyên.
- **Rủi ro:** thêm cast song song với native auto; đã có fallback/commit và native cooldown vẫn giữ. Rollback revert `6b6bd6f` (và cả `485fade`).

## D-46 — Mở shared skill package trong Tiên Duyên boss 2812 cho cả 2 acc

- **Quyết định:** Giữ `KVPV.marryBattle` làm chủ rương/auto-attack native, nhưng trong `86-tien-duyen-dai-chien.mjs` bỏ filter cứng `8001`; mỗi lượt native attack đi qua `KVPV_MAP_SKILL_SWEEP(_COMMIT)` của package. `mainBoss()` chấp nhận mọi role đã gán (`role()!=='none'`) nên cả 2 acc dùng được. Sweep không có skill thì fallback đúng lệnh native ban đầu, không để event idle.
- **Lý do:** live `reason=main_boss_8001`, `filtered=2927/6826`, `skillCalls=282/730`; `marryBattle.nativeOnly=true`, scene 2812 bị team-boss/chest giữ; `KVPV_SKILL_PACKAGE` có apply nhưng không có đường vào main. User muốn "mở gói skill cho cả 2".
- **Hai lỗi phát hiện khi verify:** hook đầu truyền `combat.combat` làm native picker → sweep trả `-1`; sửa sang `selector._f7t`. Sau đó vẫn fallback vì các controller khác cập nhật `KVPV_PLAYER_ASK_AT` mỗi 20ms, nên lượt native ~1.3s luôn nằm trong ask-gap; cấp một slot ask riêng rồi restore timestamp ngay.
- **Trạng thái:** CONFIRMED source builds `fa3cbacce08b`, `add921abd019`, `f9113cb19548`; commits `686d1c4`, `a8d214b`, `69d79a4`. Không live verify trọn vẹn: bản giữa chỉ có `packageCasts +1` trên acc `946`, bản cuối nạp xong event đã đóng (cả 2 về map 2021). Kỳ sau cần thấy `packageCasts` tăng trên cả 2, `fallback` giảm, reward/rương vẫn nguyên.
- **Rủi ro:** thay đổi skill gốc trong event có thể ảnh hưởng tốc độ dọn boss/chest; fallback native giữ an toàn tối thiểu. Rollback revert 3 commit.

## D-45 — Tranh thủ cast trong giờ event trên 3 map far-ring

- **Quyết định:** Giữ event entry đúng giờ mở, nhưng trong giai đoạn **upcoming** (lead 5 phút) không cắt combat đang chạy trên Thiên Quan/Linh Lung/Phù Văn: `62-event-priority.mjs` defer hold, `02-scene.mjs` cho phép `acquire('combat','hitrun')` khi `farScope.inside===true`. Thêm watchdog centre-tap: `mover.running()` mà không tiến triển quá 1.2s thì `stop()` để không chặn `fastCast()`.
- **Lý do:** live acc `946` `reason=yield_to_vinh_du`, `stageEnabled=false`; acc `941` `event_deferred_uninterruptible_boss` nhưng kẹt `centre_tap_native_move_in_flight`, `fast=0`. Ngoài ra HitRun bị `Scene busy: upcoming event vinh_du` từ scene arbiter → `running=false`, TH300 không có combat owner. Cả 3 lớp gate cùng làm mất cast trong giờ event.
- **Alternative bị loại:** tắt hẳn `KVPV_EVENT_PRIORITY` — bỏ sót event đúng giờ; đưa TQ vào `BOSS_DEFER_KINDS` vĩnh viễn — cũng bỏ event khi đang boss; bỏ centre-tap hoàn toàn — mất cơ chế detect boss mới/probe; chỉ giảm lead timeline — ảnh hưởng mọi task khác.
- **Trạng thái:** CONFIRMED source builds `02898053b686`, `344252a5e5c0`; commits `6b15c1c`, `4bdda5b`. Chưa live verify: sau khi nạp build event đã đóng và cả 2 acc `OUTSIDE`. Kỳ vọng kỳ sau: upcoming event không còn làm HitRun `OFF`, `fastCasts` tăng, event vẫn vào lúc mở; centre-tap không đứng ở `native_move_in_flight` quá 1.2s.
- **Rủi ro:** event entry có thể bị chậm vài giây nếu actor đang trong boss và không thoát kịp; chấp nhận theo yêu cầu "vẫn phải tranh thủ cho cast". Rollback revert 2 commit.

## D-44 — Watchdog cho ghép Tiên Tôn bị kẹt ở matState=1

- **Quyết định:** Trong `74-tien-ton-native-auto.mjs`, nếu auto gốc đang bật (`atMatch=true`) nhưng `matState=1` liên tục >=20s, gọi `_U4i()` hai lần (tắt/bật auto) rồi `_G4i()` (`rqBeginMatch`) để gửi lại lệnh ghép. Giới hạn 3 lần/lượt, cooldown 20s, reset theo key ngày/lượt; chỉ chạy sau các gate giờ mở, lượt, common map, daily job, combat, user UI, reservation.
- **Lý do:** live CDP cho thấy acc `941` ở trạng thái `native_matching_in_progress` với `autoNative=true`, `ownedAuto=false`, `queueAttempts=0`; module chỉ chờ nên không gửi lệnh mới. User xác nhận tắt/bật tay thì vài giây có đối thủ. Inspect native: `_U4i()` toggle `atMatch`, `_G4i()` gọi `rqBeginMatch()` — đúng thao tác tay.
- **Alternative bị loại:** gọi `_G4i()` liên tục khi `matState=1` — có thể spam server; auto toggle ngay lần đầu — có thể cắt một lượt ghép đang tiến triển; bỏ qua gate — rủi ro cướp cảnh/daily job.
- **Trạng thái:** CONFIRMED source build `dff0f918c2dd`, commit `2758a8e`. Không live-test được vì sau khi nạp event đã `daily_or_event_disabled` và `challengeLeft=0` cả 2 acc. Khi mở lại phiên sau, kỳ vọng `matchRestarts` tăng nếu ghép kẹt >20s và vào trận nhanh hơn.
- **Rủi ro:** tự động toggle auto dù auto có thể do user bật thủ công — nhưng trạng thái cuối vẫn `atMatch=true`, tối đa 3 lần/lượt. Rollback về early-return `native_matching_in_progress`.

## D-43 — A/B runtime giữ cấu hình hiện tại

- **Quyết định:** Giữ A (`TH 500/2`, ask `20/20`, companion main `22/s` + `4/poll`, clone `5/s` + `1/poll`). Không đổi source/build sau A/B.
- **Phương pháp:** CDP Runtime.evaluate trên cùng 2 tab, 4 chu kỳ A→B→A→B, mỗi phase warmup 1.8s + 12s sample 250ms. A = cấu hình hiện tại; B = `800/3`, ask `50/30`, companion main `18/3`; clone companion giữ nguyên. Chỉ tính HP loss khi `lastBossKey` không đổi trong cặp sample.
- **Kết quả:** acc `941` (clone, TQ): A dps `6.44B/s` vs B `5.81B/s` → **+10.8%**, cả 4 window đủ 11.8s. Acc `946` (main) đang **LINH_LUNG tháp**, không phải TQ: A `62.9B/s` vs B `72.4B/s` (−13.2%) nhưng 2 window B chỉ `6.3s`/`9.5s` do đổi wave/boss tháp → **không kết luận được**.
- **Kết luận:** bằng chứng chắc chỉ có trên acc `941`, ủng hộ giữ A. Cần lặp A/B khi acc chính có boss ổn định trước khi khẳng định trên main. Đã restore cấu hình A và verify `ask=20/far=20/gap=500/streak=2/ccMain=22/4/ccClone=5/1`.

## D-42 — Siết TH policy 500ms/2 basic

- **Quyết định:** `KVPV_TH_POLICY` base + tower `800ms/3 basic → 500ms/2 basic`; package drift cập nhật. Vẫn basic-first, native cooldown/animation/server là gate cuối.
- **Lý do:** sau D-41, acc `941` TQ vẫn có `skipTh +12/11s` dù `thCasts +11`, và acc chính companion đã chạm cap. TH skills có multiplier cao hơn basic nên giảm gap/streak tiếp là cách tăng damage mà không tăng RPC companion.
- **Alternative bị loại:** bỏ TH policy — trái yêu cầu basic-first cũ; tăng companion cap thêm nữa — rủi ro disconnect; đổi cooldown/animation — policy cấm.
- **Trạng thái:** CONFIRMED source build `ae11bfd22fe3`, commit `56f9c68`. Live cả 2 tab `gap=500/streak=2`, 10s `fastCasts +300/+349`, `thCasts +13/+14`. Chưa có A/B cùng boss nên không khẳng định DPS tăng; `skipTh` vẫn tăng nhưng native cooldown là gate cuối.
- **Rủi ro:** TH được offer thường xuyên hơn; rollback về 800/3 nếu server từ chối hoặc DPS giảm.

## D-41 — Nâng cap companion chính lên 22/s

- **Quyết định:** `SKILL_PACKAGE` và runtime companion chính: `maxPerSec/pet/fuwa/ride 18→22`, `castsPerPoll 3→4`, `thanThuMaxPerSec 6→8`. `CLONE_SAFE` giữ `5/s`, `1 cast/poll`, thần thú `2/s`.
- **Lý do:** sau D-39/D-40, nút thắt đo được là budget companion acc chính: 10s có `pet12+fuwa5+ride1=18/18`, reason `safe_rate_wait`, `backoff=0`. Tăng cap không đụng cooldown/animation/target.
- **Alternative bị loại:** nâng clone budget — từng gây rớt acc phụ; bỏ global cap — vi phạm ghi chú disconnect lịch sử; chỉ tăng castsPerPoll mà không tăng cap — vẫn kẹt ở 18/s.
- **Trạng thái:** CONFIRMED source build `a7bbb297cea0`, commit `587cca0`. Live acc chính `220 casts/10s = 21.9/s`, `window=22`, reason vẫn `safe_rate_wait` (đúng cap mới); clone `5/s`. Không đổi ask gap/TH policy/cooldown/range/target/RPC.
- **Rủi ro:** tải RPC companion +22%; nếu disconnect revert về 18/3/6.

## D-40 — Supersede pending cùng skill/target đã có bằng chứng emission

- **Quyết định:** Khi `expectCast()` tạo token mới, đánh dấu `canceled/superseded` các token cùng `id` + `targetKey` đã **có 1039 emission proof** (`confirmed=true`), chưa xử lý damage (`serverHandled=false`) và cũ hơn `100ms`. Thêm counter `superseded`. Không đổi TTL, cooldown, cast, target hay marker.
- **Lý do:** ambiguous chủ yếu là basic `8001-8005` cast lại sau ~160ms nhưng TTL `1500ms` giữ 4-6 pending cùng skill/target. Bản đầu (`9c9a09e735ba`) loại `prev.confirmed` nên `supersededDelta=0`; sửa để chỉ supersede token đã chứng minh emission → emission accuracy giữ 100%.
- **Alternative bị loại:** bật strict chain toàn cục — giảm tần suất cast, trái yêu cầu trước; hạ TTL xuống ~100ms — mất damage trễ và tăng `unexpected`; giữ nguyên và chỉ attribute — vẫn có damage map nhiễm nhiều token.
- **Trạng thái:** CONFIRMED source build `83f08da5e3f3`, commit `2de656f` (sau `895a968`). Live 10s: `superseded +25/+291`, `emissionAccuracyPct=100` cả 2 acc; không có cửa sổ server damage đủ lớn để khẳng định ambiguous giảm. Không đổi số cast.
- **Rủi ro:** damage của cast cũ có thể bị gán cho cast mới cùng skill/target — đã chấp nhận cho telemetry/damage map; không ảnh hưởng server hay hit thật.

## D-39 — Gán damage ambiguous cho pending cũ nhất

- **Quyết định:** Trong `onServerDamage()`, khi nhiều pending cùng skill/target khớp một marker 1012, gán hit cho pending cũ nhất (`matches[0]`), đánh dấu các pending còn lại `serverAmbiguous`, tăng counter `serverAttributedAmbiguous`, vẫn gọi `KVPV_MOVE_ATTACK.recordDamage()`. Không đổi cast, hit, target, marker hay cooldown.
- **Lý do:** đo live `emissionAccuracyPct=100`, `mismatch=0` → không phải chọn nhầm skill. Nhưng `serverAmbiguous=214` (acc `941`) và `68` (acc `946`) khiến damage bị vứt hoàn toàn, `serverDamageRatePct` chỉ 2.99%/0.6% và damage map không học được gì. Cùng skill + cùng target nên gán cho pending cũ nhất là xử lý hợp lý cho telemetry.
- **Alternative bị loại:** bật strict chain cho mọi cast — tăng chính xác nhưng giảm tần suất, trái yêu cầu "cast nhiều hơn"; thu hẹp pending TTL — có thể mất damage trễ; chỉ đếm ambiguous mà vẫn bỏ hit — tiếp tục mất tín hiệu.
- **Trạng thái:** CONFIRMED source build `2833e498cd36`, commit `b72a314`. Live `attributedDelta === ambigDelta` (`4/4`, `14/14`) trong 10s; `serverConfirmed +11/+16`. Chưa có A/B DPS cùng boss.

## D-38 — Siết TH policy còn 800ms/3 basic

- **Quyết định:** `KVPV_TH_POLICY` base và tower cùng đổi `minGapMs 1500→800`, `basicStreak 4→3`; package drift của `50-companion-combat` cập nhật số mới. Vẫn basic-first, không force cast.
- **Lý do:** sau D-36/D-37, gate lớn nhất đo được là TH policy: acc `941` trong TQ 10s có `skippedTh 127→134` nhưng chỉ `2` TH cast, `allowed=false` vì chưa đủ 1500ms dù đã có 24 basic. Giảm gap/streak để TH được offer thường xuyên hơn mà native cooldown/server vẫn quyết.
- **Alternative bị loại:** bỏ hoàn toàn TH policy — trái ý user "chủ yếu đánh thường" và tải RPC; đổi cooldown/animation — policy cấm; tăng add-on mà không đo gate — đã làm ở D-36/D-37.
- **Trạng thái:** CONFIRMED source build `dac9e0c8a819`, commit `ce188a3`. Live cả 2 tab `gap=800/streak=3`; acc `941` `skipped +1/10s` so với `+7/10s` trước, `thCasts +2`. Không khẳng định DPS tăng do cửa sổ có đổi boss.
- **Rủi ro:** TH casts thường xuyên hơn; rollback về `1500/4` nếu server từ chối hoặc DPS đi xuống.

## D-37 — Ask gap 20ms trên mọi map

- **Quyết định:** `window.KVPV_ASK_GAP_MS` 50→20ms; `KVPV_FAR_ASK_GAP_MS` giữ 20ms. Companion main 18/s + 3 cast/poll và clone-safe 5/s + 1 cast/poll giữ nguyên từ D-36.
- **Lý do:** user muốn tần suất cast mới áp dụng "toàn map", không chỉ Thiên Quan/Linh Lung/Phù Văn. Các map ngoài far ring trước đây vẫn bị cap ~20 ask/s do 50ms.
- **Alternative bị loại:** đặt 8ms — chạm sàn disconnect lịch sử; đặt riêng từng map — thêm config/registry không cần thiết; đổi cooldown/animation — vi phạm policy.
- **Rủi ro:** tăng tải RPC ~2.5x trên map thường; nếu disconnect tăng revert về 50ms. Native cooldown/animation/server vẫn là gate cuối.
- **Trạng thái:** CONFIRMED source build `50aa8d92ad75`, commit `87e64a3`. Live cả 2 tab `ask=20, far=20`; acc `941` ở `LINH_LUNG`, acc `946` `OUTSIDE`, companion budget không đổi.

## D-36 — Nới tần suất ask/cast cho nhân vật và companion chính

- **Quyết định:** `KVPV_FAR_ASK_GAP_MS` 30→20ms (vẫn >=8ms sàn disconnect); companion chính `rate.maxPerSec/pet/fuwa/ride` 12→18, `tempo.castsPerPoll` 2→3, `thanThuMaxPerSec` 4→6. Clone-safe giữ nguyên 5/s, 1 cast/poll, thần thú 2/s.
- **Lý do:** user yêu cầu cast nhiều hơn cho cả pet lẫn nhân vật chính. 30ms/12-only là budget an toàn cũ, không còn là giới hạn cần thiết khi native cooldown/server vẫn là gate cuối. Sàn 8ms và backoff khi kết quả false vẫn giữ.
- **Alternative bị loại:** far gap 8ms — sát sàn disconnect lịch sử; tăng cả clone budget — từng gây rớt acc phụ theo ghi chú `CLONE_SAFE`; chỉnh cooldown/animation — bị policy cấm và đổi gameplay.
- **Trạng thái:** CONFIRMED source build `d00717f8522f`, commit `07f0cce`. Live acc `941` trong TQ: `fastCasts +225/10.1s = 22.4/s` (trước đó ~15/s), companion clone `+50/10s = 5/s` đúng cap; acc `946` ngoài TQ nên chỉ 1.2/s do không target, không phải budget. Không đổi cooldown/range/target/RPC/profile.
- **Rủi ro:** tăng tải RPC ~50% ở far ring; nếu có disconnect phải revert ngay về 30/12/2/4. Không halogen/proc/KNB.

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
