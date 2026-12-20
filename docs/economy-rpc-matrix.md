# Ma trận RPC kinh tế (làn 15, vòng 18-19)

Toàn bot dùng đúng 13 tên RPC `c2s*`, khóa bởi
`tests/logic/economy-lane15-round18.test.mjs`. Tên RPC mới ở bất kỳ làn
nào làm test đỏ để rà kinh tế trước tích hợp.

| Họ | RPC | Cổng |
|---|---|---|
| Nhận thưởng (7) | c2sGetAward, c2sGetExpPkg, c2sGetFirstAward, c2sGetPoint, c2sGetStageAward, c2sGetTaskAward, c2sGetDirectBuyReward (nhãn nhận gói đã mua) | claim state sẵn, không mở choice-box |
| Info (2) | c2sGetBranchAndBossInfo, c2sGetInfo | đọc |
| Qua guard (2) | c2sOneKeyFusion, c2sUseBagItem | KVPV_SMELT_GUARD / KVPV_ITEM_USE_GUARD |
| Khác (2) | c2sName (đăng ký), c2sWearEquip (mặc đồ) | owner lane |

Họ đã khóa vắng mặt hoàn toàn (vòng 14-17): buy (`c2sBuy`), spend-shaped
(shop/auction/pay/recharge), gacha/mở hộp (5 RPC client), phá huỷ vật
phẩm (sell/decompose/drop/discard). Cấm tiêu KNB/tiền thật:
`KVPV_SPENDING_POLICY.allowKNB=false`, `status()` gộp 5 nguồn stats.

Pin làn 15: 18 file, 31 test, xanh khi chạy chung một lượt (vòng 19).

## Họ c2sGet* của client (vòng 20)

Client có 55 tên `c2sGet*`, bot dùng 9 (7 nhận + 2 info). Candidate
thưởng miễn phí chưa dùng tên c2s — có thể đã qua wrapper minified
(điểm danh qua `reqSignAwd` ở 89), cần làn owner xác nhận trước khi thêm
sender: `c2sGetSignAwd`, `c2sGetDayAwd`, `c2sGetContinueAwd`,
`c2sGetGrowAwd`, `c2sGetAllAward`, `c2sGetReward`, `c2sGetPointAward`,
`c2sGetInviteGift`, `c2sGetPkg`, `c2sGetItemToBag`. Họ nạp tiền
(`*Pay*`, `*Invest*`, `*Buy*`) không bao giờ tự nhận khi chưa nạp.

### Đối chiếu candidate (vòng 21)

Chỉ `SignAwd` có đường nhận trong bot (`reqSignAwd`, module 89 + handler
01). Chín candidate còn lại (`DayAwd`, `ContinueAwd`, `GrowAwd`,
`AllAward`, `GetReward`, `PointAward`, `InviteGift`, `GetPkg`,
`ItemToBag`) không xuất hiện ở bất kỳ module nào — thưởng miễn phí có
thể đang bỏ sót, nhưng tham số/state chưa rõ nên làn 15 không tự thêm
sender mù; đề nghị làn event/daily (7/3) trace handler client rồi nhận.

### Trace GetDayAwd/GetGrowAwd (vòng 22, bàn giao làn daily/event)

Cùng class RPC với `c2sGetSignAwd` (send `TXqn`, null):
- `c2sGetDayAwd()` không tham số, send `TtLa` null. Điều kiện UI:
  `btnGetDay.tag = model.dayState`; chỉ nhận khi `dayState==1`
  (0 chưa đủ điều kiện, 2 đã nhận). Chấm đỏ 982 sáng khi
  `regState==1 || dayState==1`.
- `c2sGetGrowAwd(level)` send `TWYn [level]`; `growState(level)`:
  2 đã nhận (level trong danh sách đã nhận), 0 chưa đủ cấp, 1 nhận được.
  Chấm đỏ 983 sáng khi bất kỳ level nào state 1.
- Model giữ `regState/dayState/dayEra` + danh sách grow đã nhận, cập nhật
  qua `updInfo`, notify 5243/5244. Namespace RPC `_Nss._fvn.ins`,
  model `_Nss._uvn.ins` (tên minified theo bản client này).
- Bot chưa có handler 982/983 trong free-claim list của 01. Đây là
  thưởng đăng nhập/grow miễn phí, không tốn KNB; làn owner thêm sender
  theo đúng điều kiện state==1 + ACK/bounded retry như module 89.

### Trace ContinueAwd/AllAward (vòng 23)

- `c2sGetContinueAwd(arg)` send `TaxW`, nằm trong class video-ads
  (`showVideoAds`, `oneKeyGetVideoReward`): thưởng xem quảng cáo,
  **loại khỏi candidate tự nhận** — không giả lập xem ads.
- `c2sGetAllAward(actType, id)` send `TWvY`, họ `card_rank` cùng
  `c2sGetSelfAward/GetAllScore/GetSelfScore`: thưởng xếp hạng hoạt
  động, làn event sở hữu; state qua `updAllGotAward`.
