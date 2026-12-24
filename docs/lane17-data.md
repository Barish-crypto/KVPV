# Làn 17 — Dữ liệu/báo cáo: sổ đo tiến bộ

Mục tiêu: đo tiến bộ bằng số — cấp, EXP, lực chiến, tài nguyên, lag,
tỉ lệ tự hồi phục, số lần người phải chạm tay — và ghi nhật ký quyết
định để làn 14 (tự học) học từ kết quả thật. Báo cáo ngắn, thiếu dữ
liệu thì ghi "chưa rõ", không đoán.

## Ranh giới (đọc trước khi tích hợp)

- Đây là **hàm thuần offline + CLI đọc JSON** (`prototype/lane17-data/`),
  chưa nối runtime. Report pipeline/diagnostics writer cũ đã bị gỡ theo
  AGENTS.md và **không được hồi sinh** qua làn này: không ghi file chẩn
  đoán từ tab game, không dashboard relay, không lịch sử không trần.
  Muốn nối runtime phải có quyết định riêng của Abigail/làn chính,
  với trần bộ nhớ + actor-scoped + chỉ đọc như các status hiện có.
- Không trùng việc đã có: báo cáo ngày của làn 10
  (`prototype/lane10-ux/daily-report.mjs`) trả lời "việc gì xong/còn/
  kẹt hôm nay"; sổ này trả lời "tiến bộ bao nhiêu qua một kỳ, bot tự
  hồi phục tốt cỡ nào, người chạm mấy lần" và xuất dữ liệu học.
  `00-combat-metrics` đo một trận đánh; `93-freeze-heal` đo lag/hồi
  phục tại chỗ — sổ này chỉ tổng hợp số của chúng qua thời gian.
- Không guard chặn, không điều khiển module, governor vẫn đo-only.

## Nguồn số liệu (kiểm chứng trên client Abigail gửi 2026-12-20)

| Chỉ số | Đường native / global | Ghi chú |
|---|---|---|
| Cấp, EXP, kỷ nguyên | `_Ba._rJ._O$.ins.level` / `.exp` / `.eraLevel` / `.eraNum` | mảng gốc `playerBaseAttr` `_Y$`: [0]roleName [1]occ [2]eraLevel [3]eraNum [4]level [5]exp [6]ingot [7]money9024 [8]copper [9]zq [10]contri [11]ttHonor |
| EXP cần lên cấp | `_ft.__Z.ins.getExp(level)` | thiếu thì đoạn qua cấp = chưa rõ |
| Lực chiến | `_Ba._qo._Ro.ins.fight` (+ `baseFight`, `pkFight`, `fightOld`) | server đẩy `updFight([fight, baseFight, pkFight])` rồi notify 5054; client render `numPower` từ `fight`. `getFightNumByType` chỉ tra config 56001/56002 cho toast, không phải breakdown |
| Đồng (copper) | `user.copper` = `getMoneyById(90330001)` | `_Y$[8]` |
| KNB (ingot) | `user.ingot` = `getMoneyById(90140001)` | `_Y$[6]`; chỉ đo, không bao giờ tiêu |
| Tiên Ngọc | `getMoneyById(94150001)` (`curXjNum`) | spend watchdog 02-scene cùng id |
| Tài nguyên khác | `getMoneyById`: 90240001 `_Y$[7]`, 90430001 = chính EXP `_Y$[5]` (không đo như tiền), 90530001 `zq` `_Y$[9]`, 92340001 `ttHonor` `_Y$[11]` | switch trong client bundle |
| Lag | `__KVPV_PERF_GOVERNOR` {probeDriftEmaMs, driftEmaMs, frameGapEmaMs, level} | 93-freeze-heal, đo-only từ 2026-12-19 |
| Hồi phục | `KVPV_FREEZE_HEAL.status()` {castHeals, mapHeals, exitHeals, recoverHeals, history[]} | đếm heal được API chủ sở hữu nhận, không đếm heal hụt |
| Sự kiện đổi số | `_Sa.notify` 5046 level, 5047 exp, 5048 contri, 5049 money, 5051 zq, 5053 ttHonor, 5054 fight, 5060 era, 5061 hp, 5062 dead, 5063 maxHp, 5645 xj | bộ thu tương lai lấy mẫu theo sự kiện (`NOTIFY_TRIGGERS`), khỏi poll |
| Mốc ngày/giờ server | `_Sa.svrTime`, reset 05:00 (`getDayNum1` dùng mốc 5h), `openDay`/`creRoleDay` | kỳ báo cáo cắt theo 05:00 giờ server, không theo giờ máy |

Analytics SDK (ThinkingData/GTM/VNG) **không** phải nguồn: đó là
telemetry của nhà phát hành ở top page, log của nó từng chứa
account_id/token — sổ này redact mọi khóa id/bí mật ở mọi độ sâu
trước khi báo cáo/xuất, và không bao giờ chép log SDK vào dữ liệu.

## Schema đầu vào

```jsonc
{
  "snapshots": [{
    "at": "ISO hoặc epoch ms", "level": 967, "exp": 120000,
    "expNeed": 500000,              // EXP cần để lên cấp kế, tại cấp này
    "power": 125000000,             // _qo._Ro.ins.fight
    "resources": { "copper": 0, "ingot": 0, "xj": 0 },
    "lag": { "probeDriftEmaMs": 12, "driftEmaMs": 20 },
    "map": 0, "build": "abc123"
  }],
  "events": [
    { "at": "...", "kind": "incident", "module": "93-freeze-heal",
      "reason": "cast_frozen", "recoveredBy": "auto|human|unresolved",
      "durationMs": 45000 },
    { "at": "...", "kind": "human_touch", "reason": "reload_tab" },
    { "at": "...", "kind": "decision", "module": "08-range-evidence",
      "domain": "skill", "context": "boss", "arm": "1001",
      "reason": "ucb_pick", "expected": "...",
      "outcome": { "confirmed": true, "reward": 152000,
                   "result": "server_damage_confirmed" } }
  ]
}
```

Quy tắc đo:

- EXP qua đúng 1 cấp tính được khi biết `expNeed` của cấp trước;
  nhảy >1 cấp/thiếu need/EXP tụt = đoạn chưa rõ, tổng EXP là cận dưới
  và báo cáo ghi rõ số đoạn chưa rõ.
- Tài nguyên chỉ tính delta khi có mẫu ở cả đầu và cuối kỳ; khóa
  thiếu một đầu báo delta chưa rõ, không bịa 0.
- Lag: trung bình/p95/max + % mẫu vượt ngưỡng (probe 35ms, drift
  80ms — mốc 93 từng coi là xấu, giữ làm mốc báo cáo, không chặn).
- Tỉ lệ tự hồi phục = incident `recoveredBy:"auto"` / tổng incident;
  incident không ghi kết quả tính là chưa rõ, không tính là tự khỏi.
- Người chạm tay đếm từ event `human_touch` (reload, F5, duyệt update,
  bấm tay cứu kẹt...). Baseline toàn tự động nghĩa là con số này phải
  tiến về 0; mỗi lần chạm cần `reason` để làn chủ sửa cơ chế.
- Nhật ký quyết định xuất cho làn 14 **chỉ** khi
  `outcome.confirmed===true`, có `reward` số, có `arm`, và domain nằm
  trong allowlist của làn 14 (`skill|companion|position|daily-order|
  event|strategy`). Chưa xác nhận/ngoài domain đếm riêng, không xuất.
  Định dạng xuất khớp `KVPV_LEARNING.observe({domain, context, arm,
  reward, confirmed:true, at})`.

`snapshotFromNative({user, fightModel, governor, at, build, expNeed})`
là adapter thuần từ object giống native sang snapshot của sổ (không
đọc actorId/roleName); `comparePeriods(kỳNày, kỳTrước)` cảnh báo hồi
quy: tự hồi phục tụt ≥10 điểm %, người chạm/ngày tăng, EXP/giờ hoặc
lực chiến/giờ tụt ≥20%, lag p95 tăng ≥50% — chỉ khi cả hai kỳ có số.

## Chạy

```bash
node prototype/lane17-data/progress-ledger.mjs --demo
node prototype/lane17-data/progress-ledger.mjs ledger.json
node prototype/lane17-data/progress-ledger.mjs ledger.json --json
node prototype/lane17-data/progress-ledger.mjs ledger.json --learning-export
node --test tests/logic/data-progress-ledger.test.mjs
```

## Hàng đợi vòng sau

1. Bộ thu snapshot chỉ-đọc (nếu Abigail duyệt nối runtime): mẫu thưa
   (5–15 phút) từ các đường ở bảng trên, trần cứng số mẫu, actor-scoped,
   không timer nhanh, không ghi file từ tab.
2. Nối event incident/human_touch từ nguồn có sẵn: freeze-heal history,
   ops pending/quarantine (làn 13), spend halt (02-scene) — mỗi nguồn
   một adapter nhỏ, không sửa module chủ.
3. So sánh kỳ/kỳ (ngày này vs ngày trước, build này vs build trước)
   và cảnh báo hồi quy: autoRate tụt, human touches tăng, EXP/giờ tụt.
4. Xuất nhật ký quyết định tự động sang làn 14 khi cả hai cùng có mặt
   trong runtime (hiện xuất JSON thủ công qua CLI).

## Adapter sự cố/chạm tay (vòng 3)

`prototype/lane17-data/event-adapters.mjs` — hàm thuần đọc trạng thái
module chủ, không sửa module chủ:

- `eventsFromFreezeHeal(status)`: history 93 → incident; chỉ tính
  `auto` khi API chủ nhận (`ok===true`/`result:'sent'`), `skip`/bị
  từ chối = `unresolved`; `state:'manual'` thêm `human_touch` và
  incident tính `human`.
- `eventsFromSpendHalt(spendHalt)` (02-scene): incident
  `spend_halt_<currency>` unresolved; chưa tính chạm tay vì người
  chưa hành động.
- `eventsFromOpsState({pendingUpdate, quarantine})`: pending duyệt
  update = `human_touch`, quarantine = incident unresolved.
- `dedupeEvents`: khử trùng khi đọc history lặp lại mỗi kỳ.
- `shadowLearningFeed(events, observeFn?)`: cổng làn 14 ở mức
  shadow — báo sẽ gửi gì/bỏ gì, chỉ gọi `observeFn` khi được truyền.
- `regressionByBuild([{build, summary}])`: cảnh báo hồi quy gắn
  nhãn cặp build kề nhau.

## Adapter vòng 4 + báo cáo digest

- `eventsFromLifeSignals(samples)`: chuỗi mẫu `isDead` → incident
  `character_dead`, hồi sinh đóng với duration thật (`reviveBy:'human'`
  thêm human_touch), còn chết cuối chuỗi = unresolved.
- `eventsFromConnectivity(samples)`: mẫu `readyState`, chỉ OPEN→CLOSED
  mới tính disconnect (login-phase không tính, khớp net-watch làn 9),
  nối lại đóng incident.
- `eventsFromReloads(reloads)`: người reload = human_touch, bot tự
  reload cứu kẹt = incident auto, không rõ ai = unresolved.
- `buildDigestReport({current, previous, label})`: báo cáo ngày/tuần
  ngắn — tiến bộ + tự chủ + chỉ thay đổi đáng chú ý (hồi quy/cảnh
  báo); ổn định thì nói một dòng.

## Kiểm chất lượng dữ liệu (vòng 5)

`auditLedgerInput(input, {maxGapHours})`: báo snapshot trùng thời
gian, đứt mẫu dài, build đổi giữa kỳ, lực chiến tụt >20%, cấp giảm
(đổi nhân vật?), event thiếu kind/thời gian, incident thiếu
`recoveredBy`, decision confirmed thiếu `arm`. Chỉ báo, không tự
sửa/loại dữ liệu.

## Cắt ngày game + xu hướng (vòng 6)

`gameDayStart(at)` cắt mốc 05:00 giờ server (UTC+7 mặc định).
`bucketByGameDay(input)` gom snapshot/event thô nhiều ngày thành
từng ngày game, mang snapshot cuối ngày trước làm mốc mở đầu ngày
sau để delta không mất đoạn qua reset, và tóm tắt từng ngày.
`buildTrendDigest(input)` in mỗi ngày một dòng + cảnh báo hồi quy
so ngày trước. Hơn vòng 4 ở chỗ đo được: digest cũ cần người tự
cắt kỳ và tự truyền current/previous; nay dữ liệu thô nhiều ngày
vào một lời gọi ra chuỗi ngày + xu hướng.

## Pipeline một lời gọi (vòng 7)

`reportFromRaw(input, options)` trong `event-adapters.mjs`: redact →
audit → cắt ngày game → xu hướng + digest ngày cuối + cổng học làn
14 shadow, trả `{ok, audit, buckets, trend, digest, learning,
report}`. CLI: `node prototype/lane17-data/event-adapters.mjs
<file.json>` in thẳng báo cáo. Hơn vòng 6: 3 lời gọi tay + tự ghép
kết quả → 1 lời gọi; dữ liệu bẩn hiện ngay đầu báo cáo.

## Gom nguồn một lời gọi (vòng 8)

`collectAndReport(sources, options)`: nhận `{snapshots, events,
decisions, freezeHeal, spendHalt, ops, lifeSamples, netSamples,
reloads}` (mọi trường tuỳ chọn), chạy 6 adapter + dedupe +
`reportFromRaw`, trả báo cáo kèm `collected` (số event từng nguồn)
và `sourceErrors` (nguồn hỏng không làm sập báo cáo). Hơn vòng 7:
8 bước tay → 1. Cùng vòng sửa `redactDeep`: quá trần độ sâu thì
cắt `[truncated]`, không trả raw (bí mật lồng sâu từng lọt).

## Gói bàn giao tích hợp (vòng 9)

`docs/lane17-integration.json` (sinh bằng
`node prototype/lane17-data/event-adapters.mjs --integration-pack`):
schema mọi nguồn/options/output, ranh giới, và ví dụ input/output
chạy thật từ `collectAndReport`. Pin test chạy lại ví dụ và đối
chiếu file trên đĩa với pack sinh từ code — doc lệch code là đỏ.

## Validator đầu vào (vòng 10)

`validateIntegrationInput(sources)` → `{ok, errors[], warnings[]}`:
sai kiểu/thiếu trường bắt buộc là error (snapshot thiếu `at`, power
không phải số, `recoveredBy` ngoài enum, freezeHeal thiếu
`history[]`, life/net sample sai dạng...), trường lạ/domain ngoài
allowlist là warning. `collectAndReport` chạy validator trước và
đưa lỗi lên đầu báo cáo + trường `validation` trong output. Getter
module chủ ném lỗi không làm validator sập.

## Độ phủ dữ liệu (vòng 11)

`coverageScore({snapshots, events, collected, sourceErrors, now})`
→ `{score 0–100, grade, missing[], parts}`: snapshot 40 (số mẫu +
5 trường lõi), incident có kết quả 20, decision confirmed 15,
nguồn có mặt 15, độ tươi mẫu cuối 10. `collectAndReport` in điểm
+ phần thiếu ngay đầu báo cáo và trả trường `coverage`.

## Bảng CSV theo ngày (vòng 12)

`buildDailyCsv(buckets, {delimiter, coverageByDay})`: header +
một dòng mỗi ngày game, 15 cột (day, level/power đầu-cuối-delta,
exp gained/giờ, incidents, auto_rate_pct, human_touches,
decisions_exported, snapshots, events, coverage). Số chưa rõ để
ô trống. `collectAndReport` trả sẵn trường `csv` (coverage gắn
ngày cuối); delimiter `\t` để dán thẳng vào Sheets.

## Hợp nhất bảng theo ngày (vòng 13)

`mergeDailyCsv(oldCsv, newCsv, {delimiter})` →
`{csv, days, added, replaced, kept, dropped}`: khử trùng theo
ngày (dòng mới thắng), map cột theo tên (bảng cũ thiếu/thừa/đảo
cột vẫn nối được), sắp xếp ngày tăng dần, dòng ngày không hợp lệ
bị loại và đếm `dropped`. Hợp nhất idempotent.

## Xu hướng từ sổ CSV (vòng 14)

`summarizeDailyCsv(csv, {windowDays=7})` → `{days, medians,
latest, warnings, text}`: trung vị cửa sổ gần nhất cho EXP/giờ,
lực chiến/ngày, chạm tay/ngày, tự hồi phục, coverage (ô trống
loại khỏi mẫu). Cảnh báo khi ngày cuối: EXP/giờ hoặc lực chiến
tụt >=20% so trung vị, tự hồi phục thấp hơn >=10 điểm, chạm tay
cao hơn >=2, coverage <60.

## Dự báo mốc (vòng 15)

`forecastMilestones({csv, snapshot, powerTarget, now})`: giờ lên
cấp kế từ EXP còn lại / tốc độ EXP trung vị cửa sổ, ngày đạt mốc
lực chiến từ delta/ngày trung vị. Khoảng ETA theo tứ phân vị tốc
độ p25–p75, nới x1.25/x1.6 khi tin cậy khá/thấp (tin cậy theo số
ngày sổ + coverage trung vị). Thiếu dữ liệu trả chưa rõ.

## Báo cáo tuần + ngày bất thường (vòng 16–17)

`buildWeeklyBrief({csv, snapshot, powerTarget})`: verdict một
dòng + xu hướng trung vị/cảnh báo + dự báo mốc, một lời gọi.
`findAnomalyDays(csv)`: gắn cờ ngày lệch >3.5 MAD theo từng chỉ
số (chuỗi phẳng MAD=0 dùng ngưỡng tương đối 30%).
`detectStreaks(csv)` (vòng 18): chuỗi ngày xấu liên tiếp tới ngày
cuối sổ (EXP thấp/chạm tay/hồi phục chưa trọn/sạch), >=3 ngày
cảnh báo hệ thống.
Vòng 19–20: brief tuần gồm anomaly+streaks; `healthScore` điểm
sức khoẻ 0–100 (hồi phục 30/chạm tay 25/ổn định EXP 20/coverage
15/chuỗi xấu 10) in ở verdict brief.
Vòng 21: `buildBriefJson` brief tuần dạng JSON version 1 cho
dashboard/làn khác, null cho chưa rõ.
Vòng 22–23: `healthDelta` so sức khoẻ hai cửa sổ 7 ngày kề nhau
+ nguyên nhân chính, đưa vào brief tuần và brief JSON.
Vòng 24–25: gói tích hợp v2 catalog toàn bộ API + nguyên tắc
KHÔNG CHẤP KIẾN (Abigail 2026-12-21); trọng số healthScore
cấu hình được (`weights`, chuẩn hoá về 100) — giả thuyết đo được.
Vòng 26–27: ngưỡng xu hướng cấu hình được (`thresholds`), brief/
JSON nhận `weights`+`thresholds`+`anomalyThreshold` từ caller.
Vòng 28–29: `suggestThresholds` ngưỡng tụt thích nghi theo MAD
của sổ; brief `adaptiveThresholds:true`. Tri thức client mới:
không có offlineExp/expRate/expBonus/doubleExp/worldLevel;
`maxLevel` là độ dài fightLevelConfig (lính/hợp nhất), không
phải trần cấp người chơi — đừng dùng làm mốc dự báo cấp.
Vòng 30–31: helper CSV dùng chung (parseDailyRecords/csvNum/
medianOf); snapshot bắt `fightOld` → `power.lastJump` đợt tăng
lực gần nhất. Nguyên tắc vận hành Phật Pháp ghi vào skill.
Tri thức client: fightNum 67 lượt, baseFight 2, pkFight 3,
fightOld 3 (so fight>fightOld bật toast tăng lực), updFightBuyState
là lucky-draw không liên quan lực chiến.
Vòng 32–33: lastJump vào báo cáo ngắn; snapshot tài nguyên rơi
xuống getItemCountById như wrapper client. Điểm áp dụng nguyên
tắc vận hành ghi vào skill.
Vòng 34–35: era deltaPoints (mã hoá level*100+num, notify 5060);
sinh tồn minHpPct/deadSnapshots (curHp/maxHp/isDead, notify
5061/5062/5063).
Vòng 36–37: `progressByMap` gán đoạn cho map đầu đoạn, báo cáo
nêu map EXP/giờ tốt/kém nhất. curScene là loại scene, curSceneId
notify 5023 mới là id map.
Vòng 38–39: chạm tay + sự cố chuẩn hoá theo giờ online ước
(đoạn snapshot kẹp 2 giờ). onlineTime client là analytics
retention, không phải phiên; creTime/openDay/svrTime cho tuổi
nhân vật/ngày mở server.
Vòng 40–41: gói tích hợp v3 (17 mục catalog); VIP đo-only
(curSvipLv), tăng VIP cảnh báo rà soát chi tiêu.
Vòng 42–43: cống hiến bang contri/ngày; KNB/Tiên Ngọc giảm cảnh
báo rà soát chi tiêu. _Y$[8]=copper [9]=zq [10]=contri
[11]=ttHonor, notify 5051/5048/5053.
Vòng 44–45: occ ngữ cảnh; attrs bounded (32 khóa số) + delta.
occ _Y$[1]; thuộc tính config-driven theo id, không trường cố định.
Vòng 46–47: items bounded 64 + delta xuất/hiện/mất; báo cáo top
5 vật phẩm đổi nhiều nhất. getItemCountById 627 lượt, bagNumTxt
"Đã có:"; bagCount/itemCount 0.
Vòng 48–49: ranks bounded 16 + delta (âm=leo), báo cáo leo/tụt.
myRank 234, ranks[] theo module server đẩy.
Vòng 50–51: pack v4 (24 mục); serverId/zoneId ngữ cảnh.
serverId 38, zoneId 4, crossServer 13 lượt client.
Vòng 52–53: mailPending từ hasEml (notify 5088), cảnh báo thư
chưa nhận cuối kỳ. unreadMail/mailNum/mailList 0 lượt.
Vòng 54–55: attendanceRate từ độ phủ sổ + dòng chuyên cần brief.
Client: signDay/loginDay 0, checkDayTimer 4 + notify 5854.
Vòng 56–57: plannerScorecard cổng live (>=20 mẫu hiệu dụng,
>=10 sai số, MAE<=5p, EV>0) + mẫu từ decision confirmed.
Lệnh Abigail 2026-12-21: planner làn 21 shadow->live.
Vòng 58–59: cổng planner vào brief JSON + pack (26 mục); mẫu
hiệu dụng suy giảm tuổi nửa đời 14 ngày như làn 21.
Vòng 60–61: MAE EWMA α=0.35 vào cổng planner; plannerVerdict
một dòng. Client không có activityScore/activeScore.
Vòng 62–63: plannerByDomain + verdict nêu domain yếu nhất.
Client stamina/vigor 0, energy 15 (không phải thể lực đo được).
Vòng 64–65: EV/giờ planner; pack v5. Client titleId/curTitle 0.
Vòng 66–67: systems bounded 32 + delta + dòng báo cáo.
Client mountLevel/rideLevel/zuoqi 0 lượt.
Vòng 68–69 tình huống: boss khiên outlier arm; trộn 2 acc
server/occ đổi cảnh báo. Lệnh Abigail 2026-12-21 tự đặt tình huống.
Vòng 70–71 tình huống: túi đầy cuối kỳ cảnh báo; event chồng
nhau plannerOverlaps đếm cặp + phút chồng.
Client bagFull/fullBag 0, isFull 12 lượt.
Vòng 72–73 tình huống: incidentCategories popup/túi/chết/mạng/map;
snapshot trùng instant hai múi giờ dedupe + cảnh báo.
Client popupBlock/showPopup 0 lượt.
Vòng 74–75 tình huống: coverage null/rỗng không tính field;
unknownSnapshotFields liệt kê field số mới của client.
Vòng 76–77 tình huống: trùng mốc lệch giá trị nêu field;
snapshot tương lai >5p cảnh báo lệch đồng hồ.
Vòng 78–79 tình huống: event đúng 05:00 ngày mới + boundary count;
mẫu sát biên reset ±10p gắn cờ nearBoundaryCount.
Vòng 80–81 tình huống: mẫu/event không thứ tự audit + sort;
summary.confidence cao/khá/thấp theo cảnh báo dữ liệu.
Vòng 82–83 tình huống: độ tin nêu đầu báo cáo khi không cao;
lực chiến nhảy >50% một đoạn cảnh báo rà soát.
Vòng 84–85 tình huống: phiên qua reset onlineHours tách ngày;
cấp nhảy >5 một đoạn cảnh báo.
Vòng 86–87 tình huống: EXP tụt cùng cấp không tính âm;
tài nguyên âm cảnh báo lỗi đọc.
Vòng 88–89 tình huống: HP>maxHp kẹp 100 + cảnh báo;
lag âm loại khỏi mẫu + cảnh báo.
Vòng 90–91: gói tích hợp v6 catalog tình huống;
durationMs âm loại khỏi TB + cảnh báo.
Vòng 92–93 tình huống: reward NaN/Infinity không xuất học
(reward âm hợp lệ); decision trùng chỉ xuất một lần.
Vòng 94–95 tình huống: incident/human_touch trùng hai nguồn
chỉ tính một lần trong summarizeProgress.
Vòng 96–97 tình huống: event ngoài kỳ loại khỏi tỉ lệ
(bucket truyền biên ngày); đứt mẫu >12h cảnh báo.
Vòng 98–99 tình huống: 1/0 snapshot nhiều event — tỉ lệ
tính được, delta chưa rõ, confidence thấp.
Vòng 100–101: pack v7; CSV ngày tương lai cảnh báo lệch đồng hồ.
Vòng 102–103 tình huống: CSV trùng ngày dòng cuối thắng;
ngày lịch không hợp lệ bị loại.
Vòng 104–105 tình huống: CSV metric âm / phần trăm >100
loại khỏi trung vị (power_delta âm vẫn hợp lệ).
Vòng 106–107 tình huống: forecast expNeed âm ETA chưa rõ;
mốc lực đã đạt nói rõ đã đạt.
Vòng 108–109 tình huống: forecast tốc độ 0/âm loại khỏi ETA,
khoảng ETA không đảo ngược.
Vòng 110–111: pack v8; brief sổ trống không còn undefined.
Vòng 112–113 tình huống: brief JSON sổ trống null sạch;
liveDebt phơi nợ kiểm chứng live, trần 20 mục.
Vòng 114–115 tình huống: liveDebt vào brief text kèm trạng thái
local/integrated/pushed/live-verified + đếm theo trạng thái.
Vòng 116–117 tình huống: verdict không gọi ổn khi còn nợ live;
liveDebt trùng label giữ trạng thái cao nhất.
Vòng 118–119: pack v9; liveDebt giữ mốc since để đo tuổi nợ.
Vòng 120–121 tình huống: tuổi nợ live trong brief text;
oldestOpenHours trong summary.
Vòng 122–123 tình huống: since tương lai tuổi kẹp 0;
liveDebt sắp nợ cũ nhất trước.
Vòng 124–125 tình huống: nợ live >=24h gắn QUÁ HẠN + đếm overdue.
Vòng 126–127: verdict nêu nợ quá hạn; pack v10.
Vòng 128–129 context 7 lớp (Abigail 15:16 VN): contextSnapshot/
contextReport + brief JSON context, báo thiếu từng trường.
Vòng 130–131: remainingWork rỗng=hết việc, thiếu=chưa rõ;
context capturedAt/age/stale.
Vòng 132–133: context buildMismatch; beforeReset qua reset 05:00.
Vòng 134–135: pack v11; context trust/trustReasons.
Vòng 136–137: trust cao khi đủ+tươi; quizBankReport nợ auto-save.
Vòng 138–139: file quiz ít hơn bank vẫn nợ; gap đếm thiếu.
Vòng 140–141: remainingWork dedupe + sắp rank.
Vòng 142–143: attemptsLeft 0 loại; pack v12.
Vòng 144–145: attempts âm loại; rank thiếu xếp cuối.
Vòng 146–147: label trim/loại khoảng trắng + dedupe sau trim.
Vòng 148–149: pack v13; context getter hỏng không sập báo cáo.
Vòng 150–151: pack v14; getter lồng hỏng không sập.
Vòng 152–153: work getter an toàn; noTouch chỉ chuỗi sạch.
Vòng 154–155: pack v15; mapType/lease trim, trắng là thiếu.
Vòng 156–157: reason/build trắng là chưa rõ.
Vòng 158–159: pack v16; capturedAt trắng độ tươi chưa rõ.
Vòng 160–161: capturedAt tương lai age 0; pack v17.
Vòng 162–163: biên stale 60s; stale trust thấp kèm lý do.
Vòng 164–165: pack v18; qua reset trust thấp kèm lý do.
Vòng 166–167: build lệch/thiếu trường trust thấp kèm lý do.
Vòng 168–169: pack v19; completeness một phần 28%.
Vòng 170–171: completeness 0 khi trống; pack v20.
Vòng 172–173: contextReport nêu completeness + danh sách thiếu.
Vòng 174–175: pack v21; report stale nêu tuổi giây.
Vòng 176–177: report hết việc đã biết; pack v22.
Vòng 178–179: report tươi; pack v23.
Vòng 180–181: pack v24; report đủ 100% không thiếu.
Vòng 182–183: report số việc; pack v25.
Vòng 184–185: report tươi chưa rõ; pack v26.
Vòng 186–187: quiz gap 0; pack v27.
Vòng 188–189: quiz file thừa gap 0; pack v28.
Vòng 190–191: pack v29; quiz 0 chưa nối vẫn nợ.
Vòng 192–193: pack v30; quiz confirmed âm là chưa rõ.
Vòng 194–195: pack v31; quiz fileCount âm chưa rõ.
Vòng 196–197: pack v32; fileConnected lạ chưa rõ.
Vòng 198–199: pack v33; quiz số chuỗi chưa rõ.
Vòng 200–201: pack v34; quiz NaN/Infinity chưa rõ.
Vòng 202–203: pack v35; status nợ lạ hạ local.
Vòng 204–205: pack v36; liveDebt trim label.
Vòng 206–207: pack v37; label nợ trắng bị loại.
Vòng 208–209: pack v38; liveDebt lạ rỗng.
Vòng 210–211: pack v39; liveDebt trần 20.
Vòng 212–213: pack v40; label nợ cắt 200.
Vòng 214–215: pack v41; since sai null.
Vòng 216–217: pack v42; rank âm chưa rõ xếp cuối.
Vòng 218–219: pack v43; rank chuỗi chưa rõ.
Vòng 220–221: pack v44; attempts chuỗi chưa rõ giữ việc.
Vòng 222–223: pack v45; attempts NaN chưa rõ.
Vòng 224–225: pack v46; reason object null.
Vòng 226–227: pack v47; reason dài bounded 120.
Vòng 228–229: pack v48; label dài bounded 120.
Vòng 230–231: pack v49; remaining bounded 64.
Vòng 232–233: pack v50; noTouch bounded 16.
Vòng 234–235: pack v51; noTouch dài bounded 64.
Vòng 236–237: pack v52; mapType dài bounded 64.
Vòng 238–239: pack v53; lease dài bounded 64.
Vòng 240–241: pack v54; build dài bounded 32.
Vòng 242–243: pack v55; party online chuỗi/số chưa rõ.
Vòng 244–245: pack v56; spendHalt chuỗi chưa rõ.
Vòng 246–247: pack v57; learning chuỗi chưa rõ.
Vòng 248–249: pack v58; character chuỗi chưa rõ.
Vòng 250–251: pack v59; time chuỗi chưa rõ.
Vòng 252–253: pack v60; mapId chuỗi chưa rõ.
Vòng 254–255: pack v61; hpPct chuỗi chưa rõ.
Vòng 256–257: pack v62; bagFree chuỗi chưa rõ.
Vòng 258–259: pack v63; knb chuỗi chưa rõ.
Vòng 260–261: pack v64; nextEventAt chuỗi chưa rõ.
Vòng 262–263: pack v65; capturedAt chuỗi độ tươi chưa rõ.
Vòng 264–265: pack v66; build số chưa rõ.
Vòng 266–267: pack v67; mapType số chưa rõ.
Vòng 268–269: pack v68; lease số chưa rõ.
Vòng 270–271: pack v69; reason số chưa rõ.
Vòng 272–273: pack v70; label số bị loại.
Vòng 274–275: pack v71; noTouch số bị loại.
Vòng 276–277: pack v72; liveDebt label số bị loại (sửa thật).
Vòng 278–279: pack v73; liveDebt số trần bị loại.
Vòng 280–281: pack v74; liveDebt since số chưa rõ (sửa thật).
Vòng 282–283: pack v75; liveDebt since boolean chưa rõ.
Vòng 284–285: pack v76; liveDebt status số hạ local.
Vòng 286–287: pack v77; liveDebt status boolean hạ local.
Vòng 288–289: pack v78; quiz fileConnected số chưa backedUp.
Vòng 290–291: pack v79; quiz confirmed boolean chưa rõ.
Vòng 292–293: pack v80; quiz fileCount boolean chưa rõ.
Vòng 294–295: pack v81; character level boolean thiếu.
Vòng 296–297: pack v82; mapId boolean thiếu.
Vòng 298–299: pack v83; serverTime boolean thiếu.
Vòng 300–301: pack v84; learning confirmed boolean thiếu.
Vòng 302–303: pack v85; rank boolean xếp cuối.
Vòng 304–305: pack v86; attemptsLeft boolean giữ việc.
Vòng 306–307: pack v87; capturedAt boolean chưa rõ độ tươi.
Vòng 308–309: pack v88; build boolean chưa rõ.
Vòng 310–311: pack v89; mapType boolean thiếu.
Vòng 312–313: pack v90; lease boolean thiếu.
Vòng 314–315: pack v91; reason boolean null.
