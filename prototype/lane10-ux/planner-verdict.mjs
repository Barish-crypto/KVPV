// Lane 10 vòng 56 — thẻ verdict planner (làn 21) cho Abigail.
// Dịch shadowPlan {verdict, evDelta, maeMinutes, effectiveSamples,
// maeSamples} thành một dòng quyết định: chưa đủ mẫu thì nói rõ
// thiếu bao nhiêu, không hứa bật live khi chưa verify.
export function plannerVerdictLine(plan = {}) {
  const p = plan && typeof plan === 'object' ? plan : {};
  const eff = Number(p.effectiveSamples) || 0;
  const maeN = Number(p.maeSamples) || 0;
  const mae = Number(p.maeMinutes);
  const delta = Number(p.evDelta);
  if (p.verdict === 'ready_to_discuss_live') {
    const streak = Number(p.readyStreak) || 0;
    return `Planner sẵn sàng bàn bật live: EV +${delta}, sai số ${mae} phút, ${eff} mẫu hiệu dụng${streak ? `, đạt cổng ${streak} phút liên tiếp` : ''}.`;
  }
  if (p.verdict === 'investigate') {
    return `Planner cần điều tra: EV ${delta}, sai số ${Number.isFinite(mae) ? mae : '?'} phút — chưa bật live.`;
  }
  if (p.verdict === 'collecting' || eff < 20 || maeN < 10) {
    return `Planner đang học (shadow): còn thiếu ${Math.max(0, 20 - eff)} mẫu hiệu dụng, ${Math.max(0, 10 - maeN)} mẫu sai số.`;
  }
  const lb = Number(p.readyWilsonLow);
  const evAvg = Number(p.evDeltaEwma);
  const extra = [Number.isFinite(lb) ? `độ tin ready ${(lb * 100).toFixed(0)}%` : '', Number.isFinite(evAvg) ? `EV trung bình ${evAvg}` : ''].filter(Boolean).join(', ');
  return `Planner giữ shadow: chưa đủ điều kiện bật live${extra ? ` (${extra})` : ''}.`;
}
