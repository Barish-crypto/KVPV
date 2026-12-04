# KVPV Memory
Log ngày `.workbuddy-ai/memory/YYYY-MM-DD.md`; chi tiết `CODEBASE_AUDIT.md`. **User order**: mọi đổi code/build ghi log ngày + file này.

## Shortcut/build
- "mở 2 acc" = junction `C:\Users\admin\.kvpv-edge-link` + `9222`; `Default`=...946, `Profile 3`=...941.
- Source `esm/modules/*.mjs`; build → FULL/ESM/MANIFEST+Edge core. Verify `npm run build` + `npm run scenarios:check` (`failures:[]`).
- Hot-reload per tab; inject = thêm bản sao → reload tab. Edge attach lấy URL từ `getTargets()`.

## Policy
- Extend code có sẵn; không wrapper/style/test mới; giữ API/thứ tự/gate.
- Không KNB/fee/GM/holy proc; `allowKNB=false`. Giữ `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`,`farSupport`; Host 98 ON, saved `false` wins. Popup Đồng ý 200ms; `freeInvite` ok, `paidText`/callback lạ → manual.
- `EVENT_SCHEDULE.priority`: số nhỏ quan trọng hơn; đang mở thắng chưa mở, cùng mở `priority→end→key`. Không đụng `deferInBossScope()`/`23.priority_over_event`.
- `01.safeContext()` là cổng safe-context duy nhất. `KVPV_SCENE_ENTRY_GUARD` không bọc `rqEtScene`; `exit(reason)` = API thoát phó bản duy nhất (`isInMission` + `checkEnterScene(0,false)===true` → `rqEtScene(0,1)`; `ok:true` chỉ mới gửi).
- Lanes `player|companion|movement`: movement thắng trước; `forceClaim()` cấp cứu. Một cửa sổ = một người gửi (`01`→`03`→`04`).

## Combat
- `1039`→`Tmvx` là lệnh; damage chỉ từ `Trts`→`1012` (không phải ACK). Không forge/ép hit. `candidate()` chỉ nhận `_rtt/_wet`; `foreignDamage` chỉ báo cáo.
- Basic cd0 ≠ spam; `8006` nhảy cd10s opt-in, `8007..8009` cần row native. Sweep bắt đầu ở `pace.basicCursor`; LL/PV dùng player order (bỏ ép `[8005]`).
- TH: budget `(seen+landed)/landed` cap 40; `thLanded` đếm mọi cast `1001..1008`. `thUcbRank()` cho `preferredTh/thRanked` + auto-lock (`ucbBest`, `best` A/B); 0 hit+unconfirmed≥budget → -1, chưa đo có prior. Burst 30s/1s telemetry.
- Companion: bỏ holy proc/passive; gate `row[2]`; drift chỉ 9 key. Pet bypass `_jh` nhưng gap 200. `ADAPTIVE_GAP_KEYS` ngoài drift; `adaptiveLanes:false` trả preset. Skill UCB: damage/skillId → EWMA+prior+bonus .35 sau ≥2 cast; ride/than_thú/fuwa/generic, pet `8012`; `skillUcb:false` tắt. Không đổi selector/target/cooldown/RPC.
- Band 300..310 (LL/PV goal 305), radial 1500ms; TQ scope type-35 + entry/curScene, latch 8s; reselect ≤1/s theo `(id,occ)`. Centre tap TQ/LL/PV IN 8ms/OUT 12ms/stall 60ms, probe 1/wave; status `TH300.centreTapMs`.

## Scene/features
- Lease cần `finish()/release()`; pending 30s→release; map không đổi = nuốt, 3→relogin; `serverMs()` lọc `_Sa.svrTime`. TQ focus OFF chặn LL/PV.
- `stageGate`: đủ wave+0 quái → xoá `m.auto`; exit cần `model.auto===false`. Kẹt TQ 30s cho no-boss/rỗng/no-cast; `bossProof` chặn target lạ, LL/PV 60s; verify/cap/recover; status `farWatchdog.exitAfterMs/blindMs`.
- Linh Lung TẮT mặc định (latch thiếu/`'1'`=off); bật chỉ khi user yêu cầu; `maxFloorsPerRun=1`; reload tab sau cài tower.
