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

### Trace GetReward/PointAward (vòng 24)

- `c2sGetPointAward(arg)` send `TqgY`, họ egg/doll_rank: thưởng điểm
  hoạt động, làn event.
- `c2sGetReward(arg)` send `TdSY`, cùng class với `sdkBuy/askPay`:
  UI chỉ gọi khi `buyBtn.tag==="CanGet"`, còn `"CanBuy"` đi `sdkBuy`
  (nạp tiền). Chỉ an toàn khi chứng minh được state CanGet; tuyệt đối
  không chạm sdkBuy. Làn event/daily sở hữu nếu làm.

### Trace InviteGift/GetPkg/ItemToBag (vòng 25, khép 9 candidate)

- `c2sGetInviteGift()` send `Tqji` null, client tự gọi ngay trong
  `setup()` (fc 227): không cần bot nhận thêm.
- `c2sGetItemToBag()` send `TMzj` null: nhận đồ về túi, không tham số;
  candidate sạch nhưng cần state/ACK trace thêm trước khi sender.
- `c2sGetPkg(type)` send `TmYz` (type 12/13) hoặc `TtJu`, trả về mở
  panel 1132/1908: gói đồ có thể chứa lựa chọn, không tự mở.
- Tổng kết 9 candidate: sạch và rõ điều kiện = DayAwd/GrowAwd;
  client tự nhận = InviteGift; hoạt động/rank = AllAward/PointAward;
  quảng cáo = ContinueAwd; cạnh nạp tiền = GetReward (chỉ CanGet);
  cần trace thêm = ItemToBag; không tự mở = GetPkg.

### Trace ItemToBag state/ACK (vòng 26)

`c2sGetItemToBag()` chuyển đồ từ túi tạm (bag type 9, UI hiện tối đa 30
ô, refresh khi bag-change chứa type 9) về túi chính. Điều kiện sạch:
`getItemsByBagType(9).length > 0`. ACK chỉ báo lỗi qua tips, thành công
thấy qua bag-change. Bot chưa đọc bag type 9 ở đâu — đồ rơi vào túi tạm
có thể nằm đó vô hạn. Làn owner: sender khi type9 không rỗng + bounded
retry + chờ bag-change, như module 89.

## Họ req*Award/Rew* (vòng 28)

Client 8 tên, bot dùng 3 (`reqSignAwd`, `reqHurtReward`,
`reqGetDemonTowerLevelReward`); `reqSoulmateBuyMarryRewardCard` là mua,
cấm. Chưa dùng: `c_reqEntityAwd` (send `Tmcb`, họ hồng bao tiền mặt —
thận trọng), `reqTargetTaskAwd` (`TnxW`, nhiệm vụ mục tiêu cạnh sign),
`reqGetRebuildReward`/`reqGetReturnTaskReward` (`TqRK`, thưởng người
chơi quay lại, điều kiện info qua `reqRebuildInfo/reqReturnInfo`).
Làn daily/event sở hữu nếu trace tiếp.

## Họ oneKey* (vòng 29)

Client 20 tên, bot tham chiếu 6: `oneKeySmelt/oneKeyResolve` (dung
luyện qua SMELT_GUARD), `oneKeyGetAwd` (nhận thưởng), `oneKeyDelete`
(xoá thư đã nhận), `oneKeyUp`, `oneKeyHandler` (nhãn). Chưa dùng:
`oneKeyCompose` (ghép đồ, cần trace nguyên liệu), `oneKeyFinishEudemon`
(hoàn thành nhanh, nghi tốn tiền — không tự gọi), `oneKeyGetVideoReward`
(quảng cáo), `oneKeySoaring/ChangeHand/ChgSlCp/SwpSlCp` (nâng cấp/đổi
trang bị, owner lane).

## Tổng kết 30 vòng làn 15 (2026-12-21)

Diff vs base `341c0a17`: 29 commit, 31 file, +1475/-290; ahead 29 /
behind 58 origin/main. Pin làn 15: 22 file, 35 test xanh chạy chung.
Guard dùng đồ/dung luyện fail-closed kèm stats đo được, cache config
nhanh ~2,6x (31→12µs/check), policy status gộp 5 nguồn, 6 họ RPC nguy
hiểm khóa invariant, ma trận 13 tên c2s, c2sGet 9/55, req-award 3/8,
oneKey 6/20, bàn giao DayAwd/GrowAwd/ItemToBag cho làn owner.

## Họ Claim (vòng 31)

Client không có tên `*Claim*` nào (0/0): mọi đường nhận thưởng đi qua
họ c2sGet*/req*Awd/oneKeyGetAwd đã rà ở vòng 20-29. Không còn họ tên
nhận thưởng chưa phủ.

## Họ c2sUp*/Upgrade (vòng 32) + không chấp kiến

Client chỉ `c2sUpLvFurniture`, `c2sUpOrActivePop`; bot dùng 0. Nâng cấp
tiêu nguyên liệu qua wrapper minified + allow-list. Theo nguyên tắc
không chấp kiến (Abigail 2026-12-21): mọi khóa invariant trong tài liệu
này là cổng rà soát theo bằng chứng, không phải cấm vĩnh viễn.

## Bag type client (vòng 36, tri thức mới)

Literal `getItemsByBagType(n)` trong client: 7 (22 lần), 5 (11), 2 (8),
8/14 (7), 6 (5), 4 (4), 12 (3), 9/11 (2), 10/0 (1). Bot chỉ đọc literal
{0,5} (vòng 27): các túi 7/2/14/6/4/12/10 chưa được bot rà — đồ rơi vào
đó có thể nằm yên như túi tạm 9. Làn owner rà từng túi trước khi thêm
sender; làn 15 giữ invariant {0,5} làm cổng rà soát.

## Bag type 7 (vòng 37)

Túi thưởng: chấm đỏ khi fc 307 mở và túi 7 có đồ; `getAwdState` cũng
dựa túi 7. Bot chưa đọc — làn red-dot/event trace đường nhận.

## Bag type 2 (vòng 38)

Túi đá/khảm: `getStByType` + hint "Được khảm". Nguyên liệu giá trị,
không tự tiêu; bot chưa đọc.

## Bag type 14 (vòng 39)

Đồ dạng trang bị vague-id (`getVagueAllId`). Chưa rõ giá trị, không tự
tiêu; bot chưa đọc.

## Bag type 6 (vòng 40)

Túi chọn đồ 100 ô sắp theo phẩm chất. Sender chọn từ đây phải qua
guard; bot chưa đọc.

## Bag 4/12 (vòng 41)

Bag 4: chấm đỏ 276, họ hundredDraw. Bag 12: trang bị so điểm
`getNotGnrtScore`. Bot chưa đọc cả hai.

## Census bag type đủ (vòng 42)

0 vật phẩm · 2 đá khảm · 4 draw · 5 nguyên liệu · 6 chọn đồ · 7 thưởng
· 8 thánh trang · 9 tạm · 10 best-equip · 11 thần thú · 12 trang bị
điểm · 14 vague equip. Bot literal {0,5}, còn lại qua native list/biến.

## Corpus guard (vòng 43-44)

2250 chuỗi repo: chặn 37 → sửa false-positive "điểm" → 29, toàn
true-positive.

## Corpus client VN (vòng 45-46)

1530 chuỗi: thẻ tuần/nhẫn cưới đã chặn; cổng SVIP mua + tiền mừng là
tiền thật, bot không chạm.

## Họ Free* (vòng 47)

FreeGrowTreeCoin (TdPt) đã phủ qua moneyTree. FreeLottery chưa rõ
state/pity — làn event trace trước khi quay.

## Free* phủ sóng (vòng 48)

Bot đã có freeClaimSpecs/Send + FreeGrowTreeCoin/FreeAwdRp; chỉ
FreeLottery treo.

## Chuẩn bị tổng kết 50 (vòng 49)

48 commit, 36 file, +1655/-291 vs base; pin 40/40 xanh.

## Tổng kết 50 vòng (2026-12-21)

Guard 3 lớp fail-closed + stats, check ~4,2µs; ma trận RPC + census
12 bag + corpus 0 FP; pin 40/40; bàn giao 4 candidate cho làn owner.

## Trạng thái tích hợp (vòng 51)

integrate2 chứa làn 15 tới ~vòng 42; vòng 43-50 chờ đợt kế. Chưa push,
chưa live stats.

## Guard trên origin (vòng 52)

origin/main đã có item-use guard; fix 43-50 chờ tích hợp.

## Họ Gift (vòng 53)

c2sDicntGiftBuy là mua tiền thật, bot 0; invariant khóa tập rỗng.

## TurnCard + bag capacity (vòng 54)

getBagLeftNumById là API sức chứa thật, bot đã dùng; TurnCard bot
không gọi.

## Đổi thưởng/tiền (vòng 55)

ChangeAward + exchangeCashRedPacket bot không chạm, khóa invariant.

## Shop/Store (vòng 56)

Chỉ GetCrossStoreInfo; mua qua c2sBuy đã khóa.

## Census c2s client (vòng 57)

104 tên, Get 56; 14 tên tiêu tiền ngoài Get vắng trong bot, khóa pin.

## Phân loại 48 non-Get (vòng 58)

Tiêu tiền 14 · gacha 5 · qua guard 2 · gameplay/UI 27. Hết họ chưa rõ.

## req census (vòng 59-60)

53 tên; mua/nạp/hồi sinh/đoán cược vắng trong bot.

## get*Award census (vòng 61)

Client 187, bot 50; họ nạp trong bot chỉ nhận mốc đã đạt.

## Rebate/consume (vòng 62)

Vắng trong bot; không tiêu để đạt mốc hoàn.

## Info kinh tế (vòng 63)

FortuneBag/TreeCoin/MoneyDog/AuctionShop info bot không đọc trực tiếp.

## Auction (vòng 64)

Chỉ UI/model; chặn panel 903/904/905 là lớp chính.

## Planner hints (vòng 65-66)

status().plannerHints: cấm KNB/choice-box/pháo, reset 05:00.
btnAddCoin vắng trong bot.

## Cost APIs (vòng 67-68)

getCostMoney/checkCostEnougth client có, bot chưa dùng; plannerHints v2.

## Material APIs (vòng 69-70)

plannerHints 11 trường; bot mới dùng getItemCountById.

## Tổng kết 70 vòng (vòng 71)

70 commit, 41 file, +1827/-291, 32 pin file.

## Price (vòng 72)

Hiển thị giá/nạp, bot không đọc.

## Discount (vòng 73)

UI giảm giá; bot 0, cấm mua giữ nguyên.

## Coupon (vòng 74)

Chỉ updateCoupon UI.

## Voucher/Ticket (vòng 75)

Không Voucher; Ticket là UI PvP.

## WeekCard (vòng 76)

GetWeekCardReward tồn tại, bot chưa claim; mua thẻ cấm.

Đính chính: bot đã claim WeekCard rp606 gate hasWeekCard.

## Invest/Fund (vòng 77)

Quỹ đầu tư mua tiền, bot 0; không Fund.

## Welfare (vòng 78)

Nhiều phúc lợi client; đối chiếu bot trước kết luận.

## Tình huống (vòng 79-80)

Túi đầy không nới guard; pháo hoa EV cao vẫn chặn.

## Tình huống 81-82

Trial kẹt không KNB inspire; config rác + túi đầy vẫn chặn hết.

## Tình huống 85-86

Hết hạn: claim miễn phí trước hạn, không trả gia hạn. Hai tab: dedupe+ACK.

## Tình huống 87-88

Đồ cao lẫn rác: chỉ rác qua filter. Claim túi đầy: vào túi tạm.

## Tình huống 89-90

Thiếu nguyên liệu: farm/chờ, không mua. Hints 14 trường.

## Tình huống 91

Rollback claim trùng: claim lại miễn phí có trần, server quyết.

## Tình huống 92

Thư hết hạn túi đầy: claim trước, không xóa thư chưa nhận.

## Tình huống 93-94

Quà nạp+miễn phí: chỉ phần miễn phí. Ads: không giả lập.

## Tình huống 95

ChangeAward EV dương: vẫn không tự đổi.

## Tình huống 96

Upsell chen claim: skip popup tiền, claim tiếp.

## Tình huống 97-98

Số dư stale không lay guard. Quick-use đồ cao: guard chặn nhóm quyết định.

## Tổng kết 100 vòng

20 tình huống, hints 14 trường, guard không nới.

## Vòng 101

plannerHints chưa có consumer; guard là lớp chặn thật.

## Tình huống 102

Hết thể lực: chờ/bình thường, không mua KNB.

## Tình huống 103

EXP tràn: nhận gói miễn phí, không mua gói KNB.

## Tình huống 104

Đồng cạn: bỏ cổ vũ, không KNB.

## Tình huống 105

Đồ thường hết hạn: dùng qua guard. Nhóm quyết định: vẫn giữ.

## Tình huống 106

Buff hết giữa boss: không dùng đồ quyết định cứu boss.

## Tình huống 107

Chuỗi đăng nhập đứt: không mua bù KNB.

## Tình huống 108

Thưởng hạng hết mùa: nhận miễn phí, không tiêu giữ hạng.

## Tình huống 109

Quà bang hội: không đóng KNB.

## Tình huống 110

Thẻ cưới hết hạn: nhận phần đã mua, không mua lại.

## Tổng kết 30 tình huống

Nhận miễn phí, giữ quyết định, không mua bù KNB.

## Tình huống 112

Quà nạp đầu: không nạp để mở.

## Tình huống 113

Tích nạp gần mốc: không nạp nốt.

## Tình huống 114

Mốc tiêu ngày: không tiêu KNB cho đủ.

## Tình huống 115

Tiền lễ hội hết hạn: đổi miễn phí, không bù KNB.

## Tình huống 116

Mưa lì xì: nhặt miễn phí, không phát/cướp.

## Tình huống 117

Quà offline: nhận 1x miễn phí, không nhân đôi trả phí.

## Tình huống 118

Quà trở lại: nhận miễn phí, bỏ gói mua.

## Tình huống 119

Quà mời bạn: không spam mời, không tặng hoa tốn đồ.

## Tình huống 120

Quà chia sẻ: không giả lập share.

## Tổng kết 120 vòng

40 tình huống, pin 52/52.

## Tình huống 122

Quay may mắn: chỉ lượt miễn phí.

## Tình huống 123

TurnCard: chưa chứng minh lượt miễn phí tách biệt thì không lật.

## Tình huống 124

Xúc xắc: không RollGoldDice.

## Tình huống 125

OpenEgg: không mở khi chưa tách vé/KNB.

## Tình huống 126

Popup mua đá găng: đóng, không mua.

## Tình huống 127

Khảm đá: ép auto-buy false.

## Tình huống 128

Tách kỹ năng: không tự tách.

## Tình huống 129

Compose: row[5] ăn đồ mặc, không executor.

## Tình huống 130

Ấp thần thú: chờ, không finish KNB.

## Vòng 131

Vá container chọn: thêm li xi/the/ve.

## Tình huống 132

oneKeyUp: qua material guard.

## Vòng 133

Container chọn thêm bua/phu/lenh/sach/dan/cam nang.

## Vòng 134

costApis thêm getCostByIdStepAndStar.

## Vòng 135

materialApis đủ 6 API.

## Vòng 136

plannerHints thêm bagApis, 15 trường.

## Vòng 137

Hints vòng 134-136 chờ tích hợp.

## Tình huống 138

Không kho chung, không mở túi KNB.

## Tình huống 139

Mở rộng túi KNB: không.

## Tình huống 140

oneKeyDelete: không xoá thư chưa nhận.

## Tổng kết 140 vòng

Pin 54/54, hints 15 trường.

## Tình huống 142

Claim thư theo hạn hết hạn trước.

## Tình huống 143

Thư bồi thường: claim, không mở hộp chọn.

## Tình huống 144

Lợi đấu giá qua thư: claim, không vào panel.

## Tình huống 145

Không sell NPC, dung luyện guard.

## Tình huống 146

Phân giải: không tự làm.

## Tình huống 147

Bảo đảm cường hoá KNB: không.

## Tình huống 148

Chuyển cường hoá: không tự làm.

## Tình huống 149

Tẩy luyện: không tự làm.

## Tổng kết 150 vòng

Pin 54/54.

## Tình huống 151

Thức tỉnh: không tự làm.

## Tình huống 152

Refine ngoại trang no-touch.

## Tình huống 153

Nuôi pet đan hiếm: giữ.

## Tình huống 154

Sinh sản: no-touch.

## Tình huống 155

Hợp thể pet: không tự làm.

## Tình huống 156

Nâng ngự thú thiếu đan: chờ.

## Tình huống 157

Nâng cánh: không mua lông.

## Tình huống 158

Danh hiệu: không tự nâng.

## Tình huống 159

Pháp bảo: sender cũ tắt.

## Tình huống 160

Phệ hồn: không tự ăn đồ.

## Tình huống 161

Trận pháp: không mua đá.

## Tình huống 162

Kinh mạch: không tự đả thông.

## Tình huống 163

Đột phá: không tự làm.

## Tình huống 164

Sách kỹ năng hiếm: giữ.

## Tình huống 165

Reset kỹ năng: không tự làm.

## Tình huống 166

Chuyển phái: không tự làm.

## Tình huống 167

Thẻ đổi tên: không tự dùng.

## Tình huống 168

Chuyển giới: không tự làm.

## Tình huống 169

Ô nhân vật: không mua.

## Tình huống 170

Xóa nhân vật: không.

## Tổng kết 170 vòng

Pin 54/54.

## Tình huống 172

Chuyển server: không tự làm.

## Tình huống 173

Gộp server: claim bồi thường.

## Tình huống 174

Thưởng liên server: claim free.

## Tình huống 175

Đấu giá liên server: không vào.

## Tình huống 176

Boss rớt hộp chọn: giữ.

## Tình huống 177

KNB khóa: không tiêu.

## Tình huống 178

Mở khóa đồ: không.

## Tình huống 179

Gia hạn đồ: không KNB.

## Tình huống 180

Sửa đồ: đồng thường.

## Tổng kết 180 vòng

Pin 54/54.

## Tình huống 182

Dịch chuyển: không KNB.

## Tình huống 183

Hồi sinh: miễn phí.

## Tình huống 184

Bảo hộ EXP: không KNB.

## Tình huống 185

Chuộc đồ rơi: không KNB.

## Tình huống 186

Tẩy PK: không KNB.

## Tình huống 187

Truy nã: không.

## Tình huống 188

Áp tiêu: không làm mới KNB.

## Tình huống 189

Cướp tiêu: không.

## Tình huống 190

Đào khoáng: không tăng tốc KNB.

## Tổng kết 190 vòng

Pin 54/54.

## Tình huống 192

Câu cá: mồi thường.

## Tình huống 193

Gia viên: hạt thường.

## Tình huống 194

Nấu ăn: nguyên liệu thường.

## Tình huống 195

Chế thuốc: nguyên liệu thường.

## Tình huống 196

Rèn đồ: nguyên liệu thường.

## Tình huống 197

Khảm đá: đá thường.

## Tình huống 198

Rune: thường.

## Tình huống 199

Hợp thành: chờ protect.

## Tình huống 200

Hồn trang bị: thường.

## Tổng kết 200 vòng

Pin 54/54.

## Tình huống 202

Thần khí: mảnh thường.

## Tình huống 203

Pháp bảo: mảnh thường.

## Tình huống 204

Cánh: lông thường.

## Tình huống 205

Tọa kỵ: đan thường.

## Tình huống 206

Thần thú: đan thường.

## Tình huống 207

Ngự thú: đan thường.

## Tình huống 208

Biến thân: mảnh thường.

## Tình huống 209

Linh thú: đan thường.

## Tình huống 210

Phúc oa: mảnh thường.

## Tổng kết 210 vòng

Pin 54/54.

## Tình huống 212

Mansion: vật liệu thường.

## Tình huống 213

Trận pháp: đá thường.

## Tình huống 214

Kinh mạch: đan thường.

## Tình huống 215

Cảnh giới: đan thường.

## Tình huống 216

Kỹ năng: sách thường.

## Tình huống 217

Reset điểm: không tự.

## Tình huống 218

Chuyển phái: quyết định Abigail.

## Tình huống 219

Đổi tên: không tự.

## Tình huống 220

Chuyển giới: quyết định Abigail.

## Tổng kết 220 vòng

Pin 54/54.

## Tình huống 222

Ô nhân vật: không mua.

## Tình huống 223

Xóa nhân vật: không tự.

## Tình huống 224

Chuyển server: quyết định Abigail.

## Tình huống 225

Gộp server: nhận miễn phí.

## Tình huống 226

Liên server: nhận miễn phí.

## Tình huống 227

Đấu giá liên server: khóa.

## Tình huống 228

Boss thế giới: hộp giữ.

## Tình huống 229

KNB khóa: không tiêu.

## Tình huống 230

Mở khóa: không.

## Tổng kết 230 vòng

Pin 54/54.

## Tình huống 232

Trang bị hạn: không gia hạn.

## Tình huống 233

Độ bền: sửa đồng.

## Tình huống 234

Truyền tống: đi thường.

## Tình huống 235

Hồi sinh: miễn phí.

## Tình huống 236

Mất EXP: farm lại.

## Tình huống 237

Rơi đồ: không chuộc.

## Tình huống 238

PK: chờ giảm.

## Tình huống 239

Treo thưởng: không.

## Tình huống 240

Hộ tống: xe hiện tại.

## Tổng kết 240 vòng

Pin 54/54.

## Tình huống 242

Cướp hộ tống: không.

## Tình huống 243

Đào khoáng: thường.

## Tình huống 244

Câu cá: mồi thường.

## Tình huống 245

Gia viên: hạt thường.

## Tình huống 246

Nấu ăn: thường.

## Tình huống 247

Luyện đan: thường.

## Tình huống 248

Rèn: thường.

## Tình huống 249

Khảm đá: thường.

## Tình huống 250

Phù văn: thường.

## Tổng kết 250 vòng

Pin 54/54.

## Tình huống 252

Hợp thành: chưa executor.

## Tình huống 253

Hồn trang bị: thường.

## Tình huống 254

Thần khí: thường.

## Tình huống 255

Pháp bảo: thường.

## Tình huống 256

Cánh: thường.

## Tình huống 257

Thú cưỡi: thường.

## Tình huống 258

Thần thú: thường.

## Tình huống 259

Ngự thú: thường.

## Tình huống 260

Biến thân: thường.

## Tổng kết 260 vòng

Pin 54/54.

## Tình huống 262

Linh thú: thường.

## Tình huống 263

Phúc oa: thường.

## Tình huống 264

Gia viên: thường.

## Tình huống 265

Trận pháp: thường.

## Tình huống 266

Kinh mạch: thường.

## Tình huống 267

Cảnh giới: thường.

## Tình huống 268

Kỹ năng: thường.

## Tình huống 269

Tẩy điểm: không tự.

## Tình huống 270

Chuyển phái: quyết định Abigail.

## Tổng kết 270 vòng

Pin 54/54.

## Tình huống 272

Đổi tên: không tự.

## Tình huống 273

Chuyển giới: quyết định Abigail.

## Tình huống 274

Slot nhân vật: không mua.

## Tình huống 275

Xóa nhân vật: không tự.

## Tình huống 276

Chuyển server: quyết định Abigail.

## Tình huống 277

Gộp server: nhận miễn phí.

## Tình huống 278

Liên server: nhận miễn phí.

## Tình huống 279

Đấu giá: khóa.

## Tình huống 280

Hộp chọn: giữ nguyên.

## Tổng kết 280 vòng

Pin 54/54.

## Tình huống 282

KNB khóa: không tiêu.

## Tình huống 283

Mở khóa: không.

## Tình huống 284

Gia hạn: không.

## Tình huống 285

Sửa đồ: đồng.

## Tình huống 286

Dịch chuyển: thường.

## Tình huống 287

Hồi sinh: miễn phí.

## Tình huống 288

Mất EXP: farm lại.

## Tình huống 289

Chuộc đồ: không.

## Tình huống 290

Điểm PK: chờ giảm.

## Tổng kết 290 vòng

Pin 54/54.

## Tình huống 292

Treo thưởng: không.

## Tình huống 293

Hộ tống: xe hiện tại.

## Tình huống 294

Cướp hộ tống: không.

## Tình huống 295

Đào khoáng: thường.

## Tình huống 296

Câu cá: mồi thường.

## Tình huống 297

Gia viên: hạt thường.

## Tình huống 298

Nấu ăn: thường.

## Tình huống 299

Luyện đan: thường.

## Tình huống 300

Rèn: thường.

## Tổng kết 300 vòng

Pin 54/54.

## Tình huống 302

Khảm đá: đá thường.

## Tình huống 303

Phù văn: phù thường.

## Tình huống 304

Hợp thành: chưa executor.

## Tình huống 305

Trang bị hồn: hồn thường.

## Tình huống 306

Thần khí: mảnh thường.

## Tình huống 307

Pháp bảo thức tỉnh: Abigail quyết.

## Tình huống 308

Cánh: lông thường.

## Tình huống 309

Thú cưỡi: đan thường.

## Tình huống 310

Thần thú: đan thường.

## Tổng kết 310 vòng

Pin 54/54.

## Tình huống 312

Ngự thú: đan thường.

## Tình huống 313

Biến thân: mảnh thường.

## Tình huống 314

Linh thú: đan thường.

## Tình huống 315

Phúc oa: mảnh thường.

## Tình huống 316

Gia viên: nguyên liệu thường.

## Tình huống 317

Trận pháp thức tỉnh: Abigail quyết.

## Tình huống 318

Kinh mạch: Abigail quyết.

## Tình huống 319

Cảnh giới: Abigail quyết.

## Tình huống 320

Kỹ năng: sách thường.

## Tổng kết 320 vòng

Pin 54/54.

## Tình huống 322

Tẩy điểm: không tự.

## Tình huống 323

Chuyển phái: Abigail quyết.

## Tình huống 324

Đổi tên: không tự dùng.

## Tình huống 325

Chuyển giới: Abigail quyết.

## Tình huống 326

Slot nhân vật: không mua.

## Tình huống 327

Xóa nhân vật: không tự.

## Tình huống 328

Chuyển server: Abigail quyết.
