// Lane 17 (dữ liệu/báo cáo) — sổ đo tiến bộ KVPV, CHỈ ĐỌC.
//
// Mục tiêu: trả lời bằng số, không bằng cảm giác — cấp/EXP/lực chiến/
// tài nguyên tăng bao nhiêu, lag nặng cỡ nào, bot tự hồi phục được bao
// nhiêu phần trăm sự cố, và người phải chạm tay mấy lần. Kèm nhật ký
// quyết định (decision journal) xuất đúng định dạng làn 14
// (KVPV_LEARNING.observe) học được: CHỈ kết quả server xác nhận
// (confirmed===true) mới được xuất; chưa xác nhận giữ riêng để đếm,
// không bao giờ lẫn vào dữ liệu học.
//
// Prototype hàm thuần + CLI, chưa nối runtime: đầu vào là JSON
// { snapshots: [...], events: [...] } (schema ở docs/lane17-data.md).
// Thiếu dữ liệu thì báo "chưa rõ" (null), không đoán, không nội suy
// qua đoạn mất mẫu. Không guard chặn, không điều khiển module nào.
//
// Nguồn native đã kiểm chứng trên client Abigail gửi (2026-12-20):
//   cấp/EXP      _Ba._rJ._O$.ins.level / .exp — mảng gốc playerBaseAttr
//                _Y$: [0]roleName [1]occ [2]eraLevel [3]eraNum [4]level
//                [5]exp [6]ingot [7]money9024 [8]copper [9]zq
//                [10]contri [11]ttHonor (getter trong bundle, vòng 2)
//   lực chiến    _Ba._qo._Ro.ins.fight; server đẩy updFight([fight,
//                baseFight, pkFight]) rồi notify 5054, fightOld = giá
//                trị trước. getFightNumByType KHÔNG phải breakdown —
//                nó tra config 56001/56002 cho toast "+lực chiến".
//   tài nguyên   user.copper / user.ingot / getMoneyById(id):
//                90140001 ingot (KNB), 90240001, 90330001 copper,
//                90430001 = chính EXP (_Y$[5]), 90530001 zq,
//                92340001 ttHonor, 94150001 Tiên Ngọc (curXjNum)
//   sự kiện đổi  _Sa.notify: 5046 level, 5047 exp, 5048 contri,
//                5049 money, 5051 zq, 5053 ttHonor, 5054 fight,
//                5060 era, 5061 hp, 5062 dead, 5063 maxHp, 5645 xj
//                -> bộ thu tương lai lấy mẫu theo sự kiện, khỏi poll.
//   mốc ngày     reset 05:00 giờ server (getDayNum1 dùng mốc 5h;
//                _Sa.svrTime là giờ server, openDay/creRoleDay có sẵn)
//   lag          __KVPV_PERF_GOVERNOR {probeDriftEmaMs, driftEmaMs,
//                frameGapEmaMs, level} (93-freeze-heal, đo-only)
//   hồi phục     KVPV_FREEZE_HEAL.status() {castHeals, mapHeals,
//                exitHeals, recoverHeals, history[]}

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const LEDGER_VERSION = 1;
// Domain làn 14 cho phép học (00-learning DOMAINS). Ngoài danh sách
// này nhật ký vẫn ghi để báo cáo, nhưng không xuất cho làn 14.
export const LEARNING_DOMAINS = new Set([
  'skill', 'companion', 'position', 'daily-order', 'event', 'strategy',
]);

// id tiền tệ client (getMoneyById switch trong bundle) -> khóa sổ.
// 90430001 cố ý không có: nó trả _Y$[5] tức EXP, đã đo riêng.
export const MONEY_IDS = Object.freeze({
  ingot: 90140001, // KNB / Nguyên Bảo — chỉ đo, không bao giờ tiêu
  money9024: 90240001,
  copper: 90330001,
  zq: 90530001,
  ttHonor: 92340001,
  xj: 94150001, // Tiên Ngọc (curXjNum)
});

// Sự kiện notify client báo số liệu đổi — bộ thu snapshot tương lai
// đăng ký các id này thay vì poll. Chỉ đọc, không chặn, không sửa.
export const NOTIFY_TRIGGERS = Object.freeze({
  5046: 'level', 5047: 'exp', 5048: 'contri', 5049: 'money',
  5051: 'zq', 5053: 'ttHonor', 5054: 'fight', 5060: 'era',
  5061: 'hp', 5062: 'dead', 5063: 'maxHp', 5645: 'xj',
});

// Adapter thuần: object giống native (user model, fight model,
// governor) -> snapshot của sổ. Chưa nối runtime; khi bộ thu được
// duyệt, nó chỉ việc truyền đúng ba object này vào. Trường thiếu
// thành null/chưa rõ, không đoán. Không đọc actorId/roleName.
export function snapshotFromNative({ user, fightModel, governor, at, build, expNeed } = {}) {
  const resources = {};
  for (const [key, id] of Object.entries(MONEY_IDS)) {
    let value = null;
    try {
      value = typeof user?.getMoneyById === 'function' ? num(user.getMoneyById(id)) : num(user?.[key]);
      // Client wrapper (2026-12-21): getMoneyById null/<=0 thì rơi
      // xuống getItemCountById — một số tiền tệ nằm dạng vật phẩm.
      if ((value === null || value <= 0) && typeof user?.getItemCountById === 'function') {
        const itemCount = num(user.getItemCountById(id));
        if (itemCount !== null && itemCount > 0) value = itemCount;
      }
    } catch (_) { value = null; }
    if (value !== null && value >= 0) resources[key] = value;
  }
  return normalizeSnapshot({
    at: at ?? Date.now(),
    level: user?.level,
    exp: user?.exp,
    expNeed,
    eraLevel: user?.eraLevel,
    eraNum: user?.eraNum,
    power: fightModel?.fight,
    baseFight: fightModel?.baseFight,
    pkFight: fightModel?.pkFight,
    fightOld: fightModel?.fightOld,
    hp: user?.curHp ?? user?.hp,
    maxHp: user?.maxHp,
    isDead: user?.isDead,
    vipLevel: user?.vipLevel ?? user?.curSvipLv,
    contri: user?.contri,
    occ: user?.occ,
    attrs: user?.attrs,
    items: user?.items,
    ranks: user?.ranks,
    serverId: user?.serverId ?? user?.zoneId,
    mailPending: user?.mailPending ?? user?.hasEml,
    systems: user?.systems,
    bagFull: user?.bagFull ?? user?.isFull,
    resources,
    lag: governor ?? {},
    build,
  });
}

const SECRET_KEY = /(token|password|passwd|secret|account_?id|distinct_?id|device_?id|session|cookie|auth)/i;
const ID_KEY = /^(actor|actor_?id|user_?id|role_?id|id)$/i;

function parseTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

function num(value) {
  // Number(null)===0 và Number('')===0 — thiếu dữ liệu không được
  // thành số 0 thật (getMoneyById trả null cho id không có).
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function cleanText(value, max = 120) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function maskId(id) {
  const text = cleanText(id, 64);
  if (!text) return '';
  return text.length <= 3 ? '***' : `***${text.slice(-3)}`;
}

// Che định danh/bí mật ở mọi độ sâu trước khi báo cáo/xuất file.
// Log live Abigail gửi từng chứa account_id + token trong text SDK —
// sổ này không được nhân bản chúng đi bất cứ đâu.
export function redactDeep(value, depth = 0) {
  // Quá sâu: cắt hẳn, không trả raw — bí mật lồng sâu hơn trần vẫn
  // không được lọt ra báo cáo (vòng 8 bắt ca biên này).
  if (depth > 8) return '[truncated]';
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, depth + 1));
  const out = {};
  for (const [key, v] of Object.entries(value)) {
    if (SECRET_KEY.test(key)) out[key] = '[redacted]';
    else if (ID_KEY.test(key) && (typeof v === 'string' || typeof v === 'number')) out[key] = maskId(v);
    else out[key] = redactDeep(v, depth + 1);
  }
  return out;
}

export function normalizeSnapshot(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const resources = {};
  const negativeResources = [];
  if (s.resources && typeof s.resources === 'object') {
    for (const [key, v] of Object.entries(s.resources)) {
      const n = num(v);
      if (n !== null && n >= 0) resources[cleanText(key, 40)] = n;
      else if (n !== null && n < 0) negativeResources.push(cleanText(key, 40));
    }
  }
  const ranks = {};
  if (s.ranks && typeof s.ranks === 'object') {
    for (const [k, v] of Object.entries(s.ranks).slice(0, 16)) {
      const n = num(v);
      if (n !== null && n > 0) ranks[cleanText(k, 40)] = n;
    }
  }
  const lag = s.lag && typeof s.lag === 'object' ? s.lag : {};
  return {
    at: parseTime(s.at ?? s.generatedAt),
    level: num(s.level),
    exp: num(s.exp),
    // EXP cần để lên cấp kế tiếp TẠI cấp của snapshot này (cfg getExp).
    // Thiếu thì đoạn qua cấp báo chưa rõ, không đoán.
    expNeed: num(s.expNeed),
    eraLevel: num(s.eraLevel),
    eraNum: num(s.eraNum),
    power: num(s.power ?? s.fight),
    baseFight: num(s.baseFight),
    pkFight: num(s.pkFight),
    fightOld: num(s.fightOld),
    hp: num(s.hp ?? s.curHp),
    maxHp: num(s.maxHp),
    isDead: typeof s.isDead === 'boolean' ? s.isDead : null,
    vipLevel: num(s.vipLevel ?? s.curSvipLv),
    contri: num(s.contri),
    occ: num(s.occ),
    serverId: num(s.serverId ?? s.zoneId),
    mailPending: typeof (s.mailPending ?? s.hasEml) === 'boolean' ? (s.mailPending ?? s.hasEml) : null,
    bagFull: typeof (s.bagFull ?? s.isFull) === 'boolean' ? (s.bagFull ?? s.isFull) : null,
    systems: (() => {
      const out = {};
      if (s.systems && typeof s.systems === 'object') {
        for (const [k, v] of Object.entries(s.systems).slice(0, 32)) {
          const n = num(v);
          if (n !== null && n >= 0) out[cleanText(k, 40)] = n;
        }
      }
      return out;
    })(),
    attrs: (() => {
      const out = {};
      if (s.attrs && typeof s.attrs === 'object') {
        for (const [k, v] of Object.entries(s.attrs).slice(0, 32)) {
          const n = num(v);
          if (n !== null) out[cleanText(k, 40)] = n;
        }
      }
      return out;
    })(),
    items: (() => {
      const out = {};
      if (s.items && typeof s.items === 'object') {
        for (const [k, v] of Object.entries(s.items).slice(0, 64)) {
          const n = num(v);
          if (n !== null && n >= 0) out[cleanText(k, 40)] = n;
        }
      }
      return out;
    })(),
    resources,
    negativeResources,
    ranks,
    lag: (() => {
      // Lag âm là lỗi đọc: loại khỏi mẫu, giữ dấu để cảnh báo.
      const clean = (v) => { const n = num(v); return n !== null && n >= 0 ? n : null; };
      const raw = [lag.probeDriftMs ?? lag.probeDriftEmaMs, lag.driftMs ?? lag.driftEmaMs, lag.frameGapMs ?? lag.frameGapEmaMs];
      return {
        probeDriftMs: clean(raw[0]),
        driftMs: clean(raw[1]),
        frameGapMs: clean(raw[2]),
        governorLevel: num(lag.governorLevel ?? lag.level),
        negativeLag: raw.some((v) => { const n = num(v); return n !== null && n < 0; }),
      };
    })(),
    map: num(s.map ?? s.sceneId ?? s.curSceneId),
    build: cleanText(s.build, 32),
  };
}

export function normalizeEvent(raw) {
  const e = raw && typeof raw === 'object' ? raw : {};
  const outcome = e.outcome && typeof e.outcome === 'object' ? e.outcome : {};
  return {
    at: parseTime(e.at),
    kind: cleanText(e.kind, 40) || 'unknown',
    module: cleanText(e.module, 64),
    reason: cleanText(e.reason, 120),
    // incident: { recoveredBy: 'auto'|'human'|'unresolved', durationMs }
    recoveredBy: ['auto', 'human', 'unresolved'].includes(e.recoveredBy) ? e.recoveredBy : null,
    durationMs: num(e.durationMs),
    // decision journal
    domain: cleanText(e.domain, 40),
    context: cleanText(e.context, 80) || 'default',
    arm: cleanText(e.arm, 80),
    expected: cleanText(e.expected, 200),
    outcome: {
      confirmed: outcome.confirmed === true,
      reward: num(outcome.reward),
      rewardInvalid: outcome.reward !== undefined && outcome.reward !== null && num(outcome.reward) === null,
      result: cleanText(outcome.result, 120),
    },
    humanTouch: e.humanTouch === true || e.kind === 'human_touch',
  };
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

function lagStats(values, thresholdMs) {
  const clean = values.filter((v) => v !== null && v >= 0).sort((a, b) => a - b);
  if (!clean.length) return null;
  const mean = clean.reduce((s, v) => s + v, 0) / clean.length;
  return {
    samples: clean.length,
    meanMs: Math.round(mean * 10) / 10,
    p95Ms: Math.round(percentile(clean, 95) * 10) / 10,
    maxMs: Math.round(clean[clean.length - 1] * 10) / 10,
    overThresholdPct: Math.round((clean.filter((v) => v > thresholdMs).length / clean.length) * 1000) / 10,
    thresholdMs,
  };
}

// EXP kiếm được giữa hai snapshot. Cùng cấp: hiệu số. Lên đúng 1 cấp
// và biết expNeed của cấp trước: (need - expTrước) + expSau. Còn lại
// (nhảy >1 cấp, thiếu need, EXP tụt bất thường) = chưa rõ.
function expSegment(a, b) {
  if (a.level === null || b.level === null || a.exp === null || b.exp === null) return null;
  if (b.level === a.level) return b.exp >= a.exp ? b.exp - a.exp : null;
  if (b.level === a.level + 1 && a.expNeed !== null && a.expNeed > a.exp) {
    return (a.expNeed - a.exp) + b.exp;
  }
  return null;
}

export function summarizeProgress(input = {}, options = {}) {
  const rawSnapshots = Array.isArray(input.snapshots) ? input.snapshots : [];
  const rawEvents = Array.isArray(input.events) ? input.events : [];
  // Tình huống hai tab/múi giờ gửi trùng một mốc (ISO +07:00 và Z
  // cùng instant): giữ bản cuối, đếm trùng để cảnh báo, không nhân
  // đôi đoạn EXP/online.
  // Tình huống snapshot/event đến không thứ tự (event muộn):
  // sort trước khi tính delta, đếm số lần đảo để audit nguồn.
  const countOutOfOrder = (rows) => {
    let inversions = 0; let maxAt = -Infinity;
    for (const row of rows) {
      const at = parseTime(row?.at);
      if (at === null) continue;
      if (at < maxAt) inversions += 1;
      else maxAt = at;
    }
    return inversions;
  };
  const outOfOrder = countOutOfOrder(rawSnapshots) + countOutOfOrder(rawEvents);
  const deduped = new Map();
  let duplicateSnapshots = 0;
  const duplicateConflicts = [];
  for (const snap of rawSnapshots.map(normalizeSnapshot).filter((x) => x.at !== null)) {
    const prev = deduped.get(snap.at);
    if (prev) {
      duplicateSnapshots += 1;
      // Hai tab lệch giá trị cùng mốc: giữ bản cuối nhưng phải nêu
      // field lệch, không dedupe âm thầm như trùng hệt.
      for (const field of ['level', 'exp', 'power']) {
        if (prev[field] !== null && snap[field] !== null && prev[field] !== snap[field]) {
          duplicateConflicts.push(`${field} ${prev[field]}≠${snap[field]}`);
        }
      }
    }
    deduped.set(snap.at, snap);
  }
  const snapshots = [...deduped.values()].sort((a, b) => a.at - b.at);
  const normalizedEvents = rawEvents.map(normalizeEvent)
    .filter((e) => e.at !== null).sort((a, b) => a.at - b.at);
  // Incident/human_touch trùng hai nguồn: giữ một, không thổi tỉ lệ.
  const seenEvents = new Set();
  let duplicateEvents = 0;
  const events = normalizedEvents.filter((e) => {
    if (e.kind === 'decision') return true;
    const key = `${e.at}|${e.kind}|${e.module}|${e.reason}`;
    if (seenEvents.has(key)) { duplicateEvents += 1; return false; }
    seenEvents.add(key);
    return true;
  });
  const nowMs = parseTime(options.now) ?? Date.now();

  const first = snapshots[0] ?? null;
  const last = snapshots[snapshots.length - 1] ?? null;
  // Event ngoài kỳ snapshot không tính vào tỉ lệ kỳ này.
  let outsidePeriodEvents = 0;
  const periodStart = parseTime(options.periodStart) ?? first?.at;
  const periodEnd = parseTime(options.periodEnd) ?? last?.at;
  const periodEvents = first && last && snapshots.length >= 2
    ? events.filter((e) => {
      const inside = e.at >= periodStart && e.at < periodEnd + (options.periodEnd ? 0 : 1);
      if (!inside) outsidePeriodEvents += 1;
      return inside;
    })
    : events;
  const spanMs = first && last && last.at > first.at ? last.at - first.at : null;
  const spanHours = spanMs ? spanMs / 3600000 : null;
  const perHour = (delta) => (delta !== null && spanHours ? Math.round((delta / spanHours) * 10) / 10 : null);

  // Cấp / EXP
  let expGained = null;
  let expUnknownSegments = 0;
  if (snapshots.length >= 2) {
    expGained = 0;
    for (let i = 1; i < snapshots.length; i++) {
      const seg = expSegment(snapshots[i - 1], snapshots[i]);
      if (seg === null) expUnknownSegments += 1;
      else expGained += seg;
    }
    if (expUnknownSegments === snapshots.length - 1) expGained = null;
  }
  const levelDelta = first && last && first.level !== null && last.level !== null
    ? last.level - first.level : null;

  // Lực chiến
  const powerDelta = first && last && first.power !== null && last.power !== null
    ? last.power - first.power : null;
  const powerPct = powerDelta !== null && first.power > 0
    ? Math.round((powerDelta / first.power) * 10000) / 100 : null;

  // Tài nguyên: chỉ khóa có ở cả đầu và cuối mới tính delta; khóa
  // xuất hiện/biến mất giữa chừng liệt kê riêng, không bịa số 0.
  const resourceKeys = new Set();
  for (const s of snapshots) for (const k of Object.keys(s.resources)) resourceKeys.add(k);
  const resources = {};
  for (const key of [...resourceKeys].sort()) {
    const a = first?.resources[key];
    const b = last?.resources[key];
    if (a === undefined || b === undefined) {
      resources[key] = { from: a ?? null, to: b ?? null, delta: null, perHour: null, note: 'thiếu mẫu đầu/cuối' };
    } else {
      resources[key] = { from: a, to: b, delta: b - a, perHour: perHour(b - a) };
    }
  }

  // Lag (governor đo-only; ngưỡng probe 35ms = ngưỡng 93-freeze-heal
  // từng dùng để coi là xấu, giữ làm mốc báo cáo chứ không chặn gì)
  const lag = {
    probeDrift: lagStats(snapshots.map((s) => s.lag.probeDriftMs), 35),
    drift: lagStats(snapshots.map((s) => s.lag.driftMs), 80),
    frameGap: lagStats(snapshots.map((s) => s.lag.frameGapMs), 100),
  };

  // Sự cố / tự hồi phục / người chạm tay
  const incidents = periodEvents.filter((e) => e.kind === 'incident');
  const recoveredAuto = incidents.filter((e) => e.recoveredBy === 'auto').length;
  const recoveredHuman = incidents.filter((e) => e.recoveredBy === 'human').length;
  const unresolved = incidents.filter((e) => e.recoveredBy !== 'auto' && e.recoveredBy !== 'human').length;
  const recoveryDurations = incidents
    .filter((e) => e.recoveredBy === 'auto' && e.durationMs !== null && e.durationMs >= 0)
    .map((e) => e.durationMs);
  const byReason = {};
  for (const e of incidents) {
    const key = e.reason || e.module || 'unknown';
    byReason[key] = (byReason[key] ?? 0) + 1;
  }
  const humanTouches = periodEvents.filter((e) => e.humanTouch).length;
  const touchReasons = {};
  for (const e of periodEvents.filter((x) => x.humanTouch)) {
    const key = e.reason || e.module || 'unknown';
    touchReasons[key] = (touchReasons[key] ?? 0) + 1;
  }

  // Nhật ký quyết định -> dữ liệu học làn 14
  const decisions = periodEvents.filter((e) => e.kind === 'decision');
  const learningExport = [];
  const seenDecisions = new Set();
  let duplicateDecisions = 0;
  let unconfirmedDecisions = 0;
  let outOfDomainDecisions = 0;
  for (const d of decisions) {
    if (!d.outcome.confirmed || d.outcome.reward === null || !d.arm) {
      unconfirmedDecisions += 1;
      continue;
    }
    if (!LEARNING_DOMAINS.has(d.domain)) {
      outOfDomainDecisions += 1;
      continue;
    }
    const decisionKey = `${d.at}|${d.domain}|${d.context}|${d.arm}`;
    if (seenDecisions.has(decisionKey)) { duplicateDecisions += 1; continue; }
    seenDecisions.add(decisionKey);
    learningExport.push({
      domain: d.domain, context: d.context, arm: d.arm,
      reward: d.outcome.reward, confirmed: true, at: d.at,
    });
  }

  const warnings = [];
  if (!snapshots.length) warnings.push('Chưa có snapshot nào — mọi chỉ số tiến bộ đều chưa rõ.');
  else if (snapshots.length === 1) warnings.push('Chỉ có 1 snapshot — chưa tính được delta, cần mẫu thứ hai.');
  if (last && nowMs - last.at > 15 * 60000) {
    warnings.push(`Snapshot cuối đã cũ ${Math.round((nowMs - last.at) / 60000)} phút.`);
  }
  if (expUnknownSegments > 0) {
    warnings.push(`${expUnknownSegments} đoạn EXP chưa rõ (qua cấp thiếu expNeed hoặc mẫu đứt) — EXP tổng là cận dưới.`);
  }
  if (first && last && first.build && last.build && first.build !== last.build) {
    warnings.push(`Build đổi giữa kỳ (${first.build} → ${last.build}) — delta trộn hai bản bot.`);
  }
  if (unresolved > 0) warnings.push(`${unresolved} sự cố chưa ghi kết quả hồi phục.`);
  // Tình huống 2 acc lệch nhau trộn sổ: đổi server/nghề giữa kỳ
  // làm delta mất nghĩa so sánh — cảnh báo rõ thay vì báo số đẹp.
  if (first && last && first.serverId !== null && last.serverId !== null && first.serverId !== last.serverId) {
    warnings.push(`Server đổi ${first.serverId} → ${last.serverId} trong kỳ — delta/rank có thể trộn 2 acc/cụm, đừng so trực tiếp.`);
  }
  if (first && last && first.occ !== null && last.occ !== null && first.occ !== last.occ) {
    warnings.push(`Nghề đổi ${first.occ} → ${last.occ} trong kỳ — EXP/lực chiến có thể không cùng hệ so sánh.`);
  }
  // Tình huống đồng hồ tab lệch: snapshot tương lai >5 phút so now
  // làm span/ETA sai — cảnh báo, không tự sửa giờ.
  if (last && last.at > nowMs + 5 * 60000) {
    warnings.push(`Snapshot cuối ở tương lai ${Math.round((last.at - nowMs) / 60000)} phút — đồng hồ tab/server lệch, span/ETA có thể sai.`);
  }
  // Tình huống lực chiến nhảy bất thường một đoạn >50%: có thể đổi
  // acc/trang bị lớn/lỗi đọc — cảnh báo rà soát, không loại mẫu.
  for (let i = 1; i < snapshots.length; i += 1) {
    const a = snapshots[i - 1].power; const b = snapshots[i].power;
    if (a !== null && b !== null && a > 0 && Math.abs(b - a) / a > 0.5) {
      warnings.push(`Lực chiến nhảy bất thường ${a} → ${b} trong một đoạn (>50%) — rà soát đổi acc/trang bị/lỗi đọc.`);
      break;
    }
  }
  for (let i = 1; i < snapshots.length; i += 1) {
    const a = snapshots[i - 1].level; const b = snapshots[i].level;
    if (a !== null && b !== null && Math.abs(b - a) > 5) {
      warnings.push(`Cấp nhảy bất thường ${a} → ${b} trong một đoạn — rà soát đổi acc/lỗi đọc/EXP nhảy cấp.`);
      break;
    }
  }
  for (let i = 1; i < snapshots.length; i += 1) {
    const a = snapshots[i - 1]; const b = snapshots[i];
    if (a.level !== null && a.level === b.level && a.exp !== null && b.exp !== null && b.exp < a.exp) {
      warnings.push(`EXP tụt trong cùng cấp ${a.level}: ${a.exp} → ${b.exp} — đoạn này không tính âm, tổng EXP là cận dưới.`);
      break;
    }
  }
  const negativeResources = snapshots.flatMap((snap) => snap.negativeResources ?? []);
  if (negativeResources.length) {
    warnings.push(`Tài nguyên âm (${[...new Set(negativeResources)].slice(0, 6).join(', ')}) — lỗi đọc/dữ liệu, delta tài nguyên đó không tin được.`);
  }
  if (snapshots.some((x) => x.hp !== null && x.maxHp !== null && x.maxHp > 0 && x.hp > x.maxHp)) {
    warnings.push('HP vượt maxHp trong snapshot — lỗi đọc/buff tạm, HP% đã kẹp 100.');
  }
  if (snapshots.some((x) => x.lag?.negativeLag)) {
    warnings.push('Lag âm trong snapshot — lỗi đọc, mẫu lag âm đã loại khỏi thống kê.');
  }
  if (periodEvents.some((e) => e.durationMs !== null && e.durationMs < 0)) {
    warnings.push('durationMs âm trong event — lỗi đồng hồ/dữ liệu, đã loại khỏi thời gian hồi phục TB.');
  }
  const invalidRewards = decisions.filter((d) => d.outcome.rewardInvalid).length;
  if (invalidRewards > 0) {
    warnings.push(`${invalidRewards} decision reward không phải số hữu hạn (NaN/Infinity/chuỗi) — không xuất học.`);
  }
  if (duplicateDecisions > 0) {
    warnings.push(`${duplicateDecisions} decision trùng (cùng mốc/domain/context/arm) — chỉ xuất học một lần.`);
  }
  if (duplicateEvents > 0) {
    warnings.push(`${duplicateEvents} event trùng hai nguồn — chỉ tính một lần.`);
  }
  if (outsidePeriodEvents > 0) {
    warnings.push(`${outsidePeriodEvents} event ngoài kỳ snapshot — không tính vào tỉ lệ kỳ này.`);
  }
  let maxSnapshotGapHours = 0;
  for (let i = 1; i < snapshots.length; i += 1) {
    maxSnapshotGapHours = Math.max(maxSnapshotGapHours, (snapshots[i].at - snapshots[i - 1].at) / 3600000);
  }
  if (maxSnapshotGapHours > 12) {
    warnings.push(`Đứt mẫu snapshot ${Math.round(maxSnapshotGapHours * 10) / 10} giờ — tốc độ/giờ kỳ này độ tin thấp.`);
  }
  if (outOfOrder > 0) {
    warnings.push(`Có ${outOfOrder} mẫu/event đến không thứ tự thời gian — đã sort trước khi tính delta.`);
  }
  if (duplicateSnapshots > 0) {
    warnings.push(`Có ${duplicateSnapshots} snapshot trùng mốc thời gian (hai tab/múi giờ) — đã giữ bản cuối.${duplicateConflicts.length ? ` Lệch giá trị: ${duplicateConflicts.slice(0, 6).join(', ')}.` : ''}`);
  }
  if (last && last.bagFull === true) {
    warnings.push('Túi đầy ở cuối kỳ — thưởng/nhặt đồ có thể đang bị chặn, cần dọn túi/dung luyện trước khi farm tiếp.');
  }
  if (last && last.mailPending === true) {
    warnings.push('Cuối kỳ còn thư chưa nhận (hasEml) — thưởng thụ động đang nằm trong hộp thư.');
  }
  for (const key of ['ingot', 'xj']) {
    const r = resources[key];
    if (r && r.delta !== null && r.delta < 0) {
      warnings.push(`${key === 'ingot' ? 'KNB/Nguyên Bảo' : 'Tiên Ngọc'} giảm ${Math.abs(r.delta)} trong kỳ — rà soát chi tiêu (chỉ đo, không tự tiêu).`);
    }
  }
  if (first && last && first.vipLevel !== null && last.vipLevel !== null && last.vipLevel > first.vipLevel) {
    warnings.push(`VIP tăng ${first.vipLevel} → ${last.vipLevel} trong kỳ — kiểm tra có nạp/tiêu ngoài kế hoạch không (chỉ đo, không tự tiêu).`);
  }

  let onlineHoursRaw = 0;
  for (let i = 0; i + 1 < snapshots.length; i += 1) {
    onlineHoursRaw += Math.min(2, Math.max(0, (snapshots[i + 1].at - snapshots[i].at) / 3600000));
  }
  const onlineHours = snapshots.length > 1 ? Math.round(onlineHoursRaw * 100) / 100 : null;

  return {
    version: LEDGER_VERSION,
    generatedAt: new Date(nowMs).toISOString(),
    period: first && last ? {
      from: new Date(first.at).toISOString(),
      to: new Date(last.at).toISOString(),
      spanHours: spanHours ? Math.round(spanHours * 100) / 100 : null,
      snapshots: snapshots.length,
    } : null,
    progress: {
      level: { from: first?.level ?? null, to: last?.level ?? null, delta: levelDelta },
      exp: { gained: expGained, perHour: perHour(expGained), unknownSegments: expUnknownSegments },
      power: {
        from: first?.power ?? null, to: last?.power ?? null,
        delta: powerDelta, pct: powerPct, perHour: perHour(powerDelta),
        // updFight([fight, baseFight, pkFight]): tách phần nền/PK để
        // biết lực chiến tăng từ đâu, khi cả hai đầu kỳ đều có mẫu.
        baseDelta: first && last && first.baseFight !== null && last.baseFight !== null
          ? last.baseFight - first.baseFight : null,
        pkDelta: first && last && first.pkFight !== null && last.pkFight !== null
          ? last.pkFight - first.pkFight : null,
        // fightOld (client 2026-12-21): mốc lực chiến trước đợt tăng
        // gần nhất, client dùng so fight>fightOld để bật toast tăng
        // lực. Delta này là đợt tăng gần nhất, không phải cả kỳ.
        lastJump: last && last.power !== null && last.fightOld !== null
          ? last.power - last.fightOld : null,
      },
      era: {
        from: first && first.eraLevel !== null ? `${first.eraLevel}.${first.eraNum ?? 0}` : null,
        to: last && last.eraLevel !== null ? `${last.eraLevel}.${last.eraNum ?? 0}` : null,
        // Client mã hoá kỷ nguyên một số nguyên: eraLevel=floor(v/100),
        // eraNum=v%100, notify 5060 khi đổi. Delta điểm = hiệu v.
        deltaPoints: first && last && first.eraLevel !== null && last.eraLevel !== null
          ? (last.eraLevel * 100 + (last.eraNum ?? 0)) - (first.eraLevel * 100 + (first.eraNum ?? 0))
          : null,
      },
      resources,
    },
    lag,
    byMap: progressByMap(snapshots),
    systemDeltas: (() => {
      const out = {};
      if (first && last) {
        for (const key of Object.keys(last.systems ?? {})) {
          if (first.systems && first.systems[key] !== undefined) out[key] = last.systems[key] - first.systems[key];
        }
      }
      return out;
    })(),
    bag: {
      fullSnapshots: snapshots.filter((x) => x.bagFull === true).length,
      fullAtEnd: last?.bagFull === true,
    },
    mail: {
      pendingSnapshots: snapshots.filter((x) => x.mailPending === true).length,
      pendingAtEnd: last?.mailPending ?? null,
    },
    rankDeltas: (() => {
      const out = {};
      if (first && last) {
        for (const key of Object.keys(last.ranks ?? {})) {
          if (first.ranks && first.ranks[key] !== undefined) {
            // Hạng nhỏ hơn = tốt hơn; delta âm là leo hạng.
            out[key] = last.ranks[key] - first.ranks[key];
          }
        }
      }
      return out;
    })(),
    itemDeltas: (() => {
      const out = {};
      if (first && last) {
        const keys = new Set([...Object.keys(first.items ?? {}), ...Object.keys(last.items ?? {})]);
        for (const key of keys) {
          out[key] = (last.items?.[key] ?? 0) - (first.items?.[key] ?? 0);
        }
      }
      return out;
    })(),
    attrDeltas: (() => {
      const out = {};
      if (first && last) {
        for (const key of Object.keys(last.attrs ?? {})) {
          if (first.attrs && first.attrs[key] !== undefined) {
            out[key] = last.attrs[key] - first.attrs[key];
          }
        }
      }
      return out;
    })(),
    context: {
      occ: last?.occ ?? first?.occ ?? null,
      occChanged: Boolean(first && last && first.occ !== null && last.occ !== null && first.occ !== last.occ),
      serverId: last?.serverId ?? first?.serverId ?? null,
      serverChanged: Boolean(first && last && first.serverId !== null && last.serverId !== null && first.serverId !== last.serverId),
    },
    guild: {
      contriFrom: first?.contri ?? null,
      contriTo: last?.contri ?? null,
      contriDelta: first && last && first.contri !== null && last.contri !== null
        ? last.contri - first.contri : null,
      contriPerDay: first && last && first.contri !== null && last.contri !== null && spanHours
        ? Math.round(((last.contri - first.contri) / (spanHours / 24)) * 10) / 10 : null,
    },
    vip: {
      from: first?.vipLevel ?? null,
      to: last?.vipLevel ?? null,
      delta: first && last && first.vipLevel !== null && last.vipLevel !== null
        ? last.vipLevel - first.vipLevel : null,
    },
    survival: {
      minHpPct: (() => {
        const pcts = snapshots
          .filter((x) => x.hp !== null && x.maxHp !== null && x.maxHp > 0)
          .map((x) => Math.min(100, Math.max(0, Math.round(x.hp / x.maxHp * 1000) / 10)));
        return pcts.length ? Math.min(...pcts) : null;
      })(),
      deadSnapshots: snapshots.filter((x) => x.isDead === true).length,
      hpSamples: snapshots.filter((x) => x.hp !== null && x.maxHp !== null && x.maxHp > 0).length,
    },
    recovery: {
      incidents: incidents.length,
      recoveredAuto,
      recoveredHuman,
      unresolved,
      autoRatePct: incidents.length
        ? Math.round((recoveredAuto / incidents.length) * 1000) / 10 : null,
      meanAutoRecoveryMs: recoveryDurations.length
        ? Math.round(recoveryDurations.reduce((s, v) => s + v, 0) / recoveryDurations.length) : null,
      incidentsPerOnlineHour: onlineHours
        ? Math.round((incidents.length / onlineHours) * 100) / 100 : null,
      byReason,
    },
    human: {
      touches: humanTouches,
      perDay: spanHours ? Math.round((humanTouches / (spanHours / 24)) * 10) / 10 : null,
      // Giờ online ước từ độ phủ snapshot: đoạn kề nhau tính tối đa
      // 2 giờ (quá đó coi như offline giữa chừng). Client không có
      // onlineTime phiên thật — đó là analytics retention 1/2/3 giờ.
      onlineHours,
      perOnlineHour: onlineHours ? Math.round((humanTouches / onlineHours) * 100) / 100 : null,
      byReason: touchReasons,
    },
    decisions: {
      total: decisions.length,
      exportedForLearning: learningExport.length,
      unconfirmed: unconfirmedDecisions,
      outOfDomain: outOfDomainDecisions,
    },
    learningExport,
    warnings,
    // Dữ liệu thiếu một phần vẫn kết luận được nhưng phải gắn độ tin:
    // cảnh báo dữ liệu (trùng/lệch/tương lai/không thứ tự) hạ độ tin.
    confidence: (() => {
      const dataWarnings = warnings.filter((w) => /trùng|lệch|tương lai|không thứ tự|Server đổi|Nghề đổi|chưa rõ|cũ|Đứt mẫu|ngoài kỳ|âm|vượt maxHp|bất thường|tụt trong/.test(w)).length;
      if (!first || !last || snapshots.length < 2) return { level: 'thấp', dataWarnings };
      if (dataWarnings === 0) return { level: 'cao', dataWarnings };
      return { level: dataWarnings <= 2 ? 'khá' : 'thấp', dataWarnings };
    })(),
  };
}

// So kỳ này với kỳ trước (cùng độ dài càng tốt) -> cảnh báo hồi quy.
// Chỉ cảnh báo khi cả hai kỳ đều có số; thiếu số thì im lặng kèm
// ghi chú, không suy diễn. Ngưỡng: tỉ lệ tự hồi phục tụt >=10 điểm %,
// người chạm/ngày tăng, EXP/giờ hoặc lực chiến/giờ tụt >=20%,
// lag p95 tăng >=50%.
// Tiến bộ theo map (vòng 36): đoạn giữa hai snapshot kề nhau tính
// cho map của snapshot đầu đoạn. EXP chỉ tính đoạn cùng cấp và
// không tụt (qua cấp cần expNeed, để sổ chính lo); lực chiến là
// hiệu trực tiếp. Map chưa rõ gom vào khóa 'unknown'.
export function progressByMap(snapshots = []) {
  const sorted = snapshots.map(normalizeSnapshot)
    .filter((x) => x.at !== null)
    .sort((a, b) => a.at - b.at);
  const byMap = {};
  for (let i = 0; i + 1 < sorted.length; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    const key = a.map === null ? 'unknown' : String(a.map);
    const entry = byMap[key] ?? (byMap[key] = {
      map: a.map, segments: 0, hours: 0, expGained: 0, expSegments: 0, powerDelta: 0,
    });
    entry.segments += 1;
    entry.hours += Math.max(0, (b.at - a.at) / 3600000);
    if (a.level !== null && a.level === b.level && a.exp !== null && b.exp !== null && b.exp >= a.exp) {
      entry.expGained += b.exp - a.exp;
      entry.expSegments += 1;
    }
    if (a.power !== null && b.power !== null) entry.powerDelta += b.power - a.power;
  }
  for (const entry of Object.values(byMap)) {
    entry.hours = Math.round(entry.hours * 100) / 100;
    entry.expPerHour = entry.hours > 0 && entry.expSegments
      ? Math.round(entry.expGained / entry.hours) : null;
  }
  return byMap;
}

export function comparePeriods(current, previous) {
  const alerts = [];
  const notes = [];
  const check = (label, cur, prev, isRegression, describe) => {
    if (cur === null || cur === undefined || prev === null || prev === undefined) {
      notes.push(`${label}: chưa đủ số hai kỳ để so.`);
      return;
    }
    if (isRegression(cur, prev)) alerts.push(describe(cur, prev));
  };
  check('tỉ lệ tự hồi phục', current?.recovery?.autoRatePct, previous?.recovery?.autoRatePct,
    (c, p) => p - c >= 10,
    (c, p) => `Tỉ lệ tự hồi phục tụt ${p}% → ${c}%.`);
  check('người chạm tay/ngày', current?.human?.perDay, previous?.human?.perDay,
    (c, p) => c > p,
    (c, p) => `Người chạm tay tăng ${p}/ngày → ${c}/ngày.`);
  check('EXP/giờ', current?.progress?.exp?.perHour, previous?.progress?.exp?.perHour,
    (c, p) => p > 0 && c <= p * 0.8,
    (c, p) => `EXP/giờ tụt ${fmt(p)} → ${fmt(c)}.`);
  check('lực chiến/giờ', current?.progress?.power?.perHour, previous?.progress?.power?.perHour,
    (c, p) => p > 0 && c <= p * 0.8,
    (c, p) => `Lực chiến/giờ tụt ${fmt(p)} → ${fmt(c)}.`);
  check('lag p95', current?.lag?.probeDrift?.p95Ms, previous?.lag?.probeDrift?.p95Ms,
    (c, p) => p > 0 && c >= p * 1.5,
    (c, p) => `Lag probe p95 tăng ${p}ms → ${c}ms.`);
  return { alerts, notes };
}

function fmt(value) {
  if (value === null || value === undefined) return 'chưa rõ';
  return Number(value).toLocaleString('vi-VN');
}

function signed(value) {
  if (value === null || value === undefined) return 'chưa rõ';
  return `${value > 0 ? '+' : ''}${fmt(value)}`;
}

export function buildShortReport(summary) {
  const p = summary.progress;
  const r = summary.recovery;
  const lines = ['# Báo cáo tiến bộ KVPV (làn 17)'];
  if (summary.confidence && summary.confidence.level !== 'cao') {
    lines.push(`Độ tin dữ liệu: ${summary.confidence.level} (${summary.confidence.dataWarnings} cảnh báo dữ liệu) — số dưới đây đọc kèm cảnh báo.`);
  }
  if (summary.period) {
    lines.push(`Kỳ: ${summary.period.from} → ${summary.period.to}` +
      (summary.period.spanHours !== null ? ` (${summary.period.spanHours} giờ, ${summary.period.snapshots} snapshot)` : ''));
  } else {
    lines.push('Kỳ: chưa có snapshot.');
  }
  if (summary.context && summary.context.occ !== null) {
    lines.push(`- Nghề (occ): ${summary.context.occ}${summary.context.occChanged ? ' (đổi trong kỳ)' : ''}`);
  }
  lines.push(
    `- Cấp: ${fmt(p.level.from)} → ${fmt(p.level.to)} (${signed(p.level.delta)}), ` +
    `EXP +${fmt(p.exp.gained)}${p.exp.perHour !== null ? ` (${fmt(p.exp.perHour)}/giờ)` : ''}` +
    (p.exp.unknownSegments ? `, ${p.exp.unknownSegments} đoạn chưa rõ` : ''),
    `- Lực chiến: ${fmt(p.power.from)} → ${fmt(p.power.to)} (${signed(p.power.delta)}` +
    `${p.power.pct !== null ? `, ${signed(p.power.pct)}%` : ''})` +
    (p.power.lastJump !== null && p.power.lastJump !== undefined
      ? ` · đợt tăng gần nhất ${signed(p.power.lastJump)}` : ''),
  );
  if (p.era.from !== null || p.era.to !== null) {
    lines.push(`- Kỷ nguyên: ${p.era.from ?? 'chưa rõ'} → ${p.era.to ?? 'chưa rõ'}` +
      (p.era.deltaPoints !== null ? ` (${signed(p.era.deltaPoints)} điểm)` : ''));
  }
  if (summary.guild && summary.guild.contriDelta !== null) {
    lines.push(`- Cống hiến bang: ${fmt(summary.guild.contriFrom)} → ${fmt(summary.guild.contriTo)} (${signed(summary.guild.contriDelta)}` +
      (summary.guild.contriPerDay !== null ? `, ${fmt(summary.guild.contriPerDay)}/ngày` : '') + ')');
  }
  const systemMoves = Object.entries(summary.systemDeltas ?? {}).filter(([, d]) => d !== 0);
  if (systemMoves.length) {
    lines.push(`- Hệ thống tăng cấp: ${systemMoves.map(([k, d]) => `${k} ${signed(d)}`).join(', ')}`);
  }
  const rankMoves = Object.entries(summary.rankDeltas ?? {}).filter(([, d]) => d !== 0);
  if (rankMoves.length) {
    lines.push(`- Xếp hạng: ${rankMoves.map(([k, d]) => `${k} ${d < 0 ? `leo ${-d}` : `tụt ${d}`}`).join(', ')}`);
  }
  const itemGains = Object.entries(summary.itemDeltas ?? {})
    .filter(([, d]) => d !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 5);
  if (itemGains.length) {
    lines.push(`- Vật phẩm đổi nhiều nhất: ${itemGains.map(([k, d]) => `${k} ${signed(d)}`).join(', ')}`);
  }
  const resourceLines = Object.entries(p.resources)
    .map(([key, v]) => `${key} ${signed(v.delta)}`);
  lines.push(`- Tài nguyên: ${resourceLines.length ? resourceLines.join(' · ') : 'chưa rõ'}`);
  const probe = summary.lag.probeDrift;
  lines.push(probe
    ? `- Lag (probe drift): trung bình ${probe.meanMs}ms · p95 ${probe.p95Ms}ms · max ${probe.maxMs}ms · ${probe.overThresholdPct}% mẫu >${probe.thresholdMs}ms`
    : '- Lag: chưa rõ (chưa có mẫu governor)');
  const mapEntries = Object.values(summary.byMap ?? {})
    .filter((e) => e.map !== null && e.expPerHour !== null)
    .sort((a, b) => b.expPerHour - a.expPerHour);
  if (mapEntries.length) {
    lines.push(`- Map hiệu quả nhất: ${mapEntries[0].map} (${fmt(mapEntries[0].expPerHour)} EXP/giờ, ${mapEntries[0].hours} giờ mẫu)` +
      (mapEntries.length > 1 ? ` · kém nhất ${mapEntries[mapEntries.length - 1].map} (${fmt(mapEntries[mapEntries.length - 1].expPerHour)} EXP/giờ)` : ''));
  }
  if (summary.survival && summary.survival.hpSamples) {
    lines.push(`- Sinh tồn: HP thấp nhất ${summary.survival.minHpPct}% · snapshot lúc chết ${summary.survival.deadSnapshots}/${summary.survival.hpSamples} mẫu HP`);
  }
  lines.push(r.incidents
    ? `- Sự cố: ${r.incidents} · tự hồi phục ${r.recoveredAuto} (${r.autoRatePct}%) · người cứu ${r.recoveredHuman} · chưa rõ ${r.unresolved}` +
      (r.meanAutoRecoveryMs !== null ? ` · hồi phục TB ${Math.round(r.meanAutoRecoveryMs / 1000)}s` : '') +
      (r.incidentsPerOnlineHour !== null && r.incidentsPerOnlineHour !== undefined
        ? ` · ${r.incidentsPerOnlineHour} sự cố/giờ online` : '')
    : '- Sự cố: 0 ghi nhận trong kỳ');
  lines.push(`- Người chạm tay: ${summary.human.touches} lần` +
    (summary.human.perDay !== null ? ` (${summary.human.perDay}/ngày)` : '') +
    (summary.human.perOnlineHour !== null && summary.human.perOnlineHour !== undefined
      ? ` · ${summary.human.perOnlineHour}/giờ online (ước ${summary.human.onlineHours} giờ)` : ''));
  lines.push(`- Quyết định: ${summary.decisions.total} · xuất cho làn 14 học ${summary.decisions.exportedForLearning}` +
    ` · chưa xác nhận ${summary.decisions.unconfirmed} · ngoài domain học ${summary.decisions.outOfDomain}`);
  if (summary.warnings.length) {
    lines.push('', 'Cần chú ý:');
    for (const w of summary.warnings) lines.push(`- ${w}`);
  }
  return `${lines.join('\n')}\n`;
}

export function demoInput(nowMs = Date.now()) {
  const hour = 3600000;
  const at = (h) => new Date(nowMs - (24 - h) * hour).toISOString();
  return {
    snapshots: [
      {
        at: at(0), level: 967, exp: 120000, expNeed: 500000, power: 125000000,
        resources: { copper: 8000000, ingot: 1200, xj: 340 },
        lag: { probeDriftEmaMs: 12, driftEmaMs: 20 }, build: 'demo00000001',
      },
      {
        at: at(12), level: 967, exp: 420000, expNeed: 500000, power: 131000000,
        resources: { copper: 9500000, ingot: 1250, xj: 355 },
        lag: { probeDriftEmaMs: 48, driftEmaMs: 90 }, build: 'demo00000001',
      },
      {
        at: at(24), level: 968, exp: 60000, expNeed: 520000, power: 138500000,
        resources: { copper: 11200000, ingot: 1250, xj: 372 },
        lag: { probeDriftEmaMs: 18, driftEmaMs: 30 }, build: 'demo00000001',
      },
    ],
    events: [
      { at: at(3), kind: 'incident', module: '93-freeze-heal', reason: 'cast_frozen', recoveredBy: 'auto', durationMs: 45000 },
      {
        at: at(6), kind: 'decision', module: '08-range-evidence', domain: 'skill',
        context: 'boss', arm: '1001', reason: 'ucb_pick',
        outcome: { confirmed: true, reward: 152000, result: 'server_damage_confirmed' },
      },
      {
        at: at(7), kind: 'decision', module: '03-daily-core', domain: 'daily-order',
        context: 'default', arm: 'quiz', reason: 'plan_day',
        outcome: { confirmed: false, reward: 90, result: 'chưa có ACK' },
      },
      { at: at(9), kind: 'incident', module: '93-freeze-heal', reason: 'map_frozen', recoveredBy: 'auto', durationMs: 180000 },
      { at: at(15), kind: 'incident', module: '02-scene', reason: 'actor_not_recognized', recoveredBy: 'human', durationMs: 600000 },
      { at: at(15), kind: 'human_touch', reason: 'reload_tab' },
    ],
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const input = argv.includes('--demo') || !file
    ? demoInput()
    : JSON.parse(readFileSync(file, 'utf8'));
  const summary = summarizeProgress(redactDeep(input));
  if (argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } else if (argv.includes('--learning-export')) {
    process.stdout.write(`${JSON.stringify(summary.learningExport, null, 2)}\n`);
  } else {
    process.stdout.write(buildShortReport(summary));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}

// Kiểm chất lượng dữ liệu đầu vào trước khi tin báo cáo: mẫu trùng
// thời gian, đứt quãng dài, đổi build/actor giữa kỳ, event thiếu
// trường, lực chiến tụt bất thường. Chỉ báo vấn đề, không tự sửa
// hay loại dữ liệu — người/làn chủ quyết định.
export function auditLedgerInput(input, { maxGapHours = 6 } = {}) {
  const issues = [];
  const snapshots = (Array.isArray(input?.snapshots) ? input.snapshots : [])
    .map(normalizeSnapshot)
    .filter((s) => s.at !== null)
    .sort((a, b) => a.at - b.at);
  const seenAt = new Set();
  for (const snap of snapshots) {
    if (seenAt.has(snap.at)) issues.push(`Snapshot trùng thời gian ${new Date(snap.at).toISOString()}.`);
    seenAt.add(snap.at);
  }
  for (let i = 1; i < snapshots.length; i += 1) {
    const gapHours = (snapshots[i].at - snapshots[i - 1].at) / 3600000;
    if (gapHours > maxGapHours) {
      issues.push(`Đứt mẫu ${Math.round(gapHours * 10) / 10} giờ giữa hai snapshot — delta kỳ này kém tin cậy.`);
    }
    const prev = snapshots[i - 1];
    const cur = snapshots[i];
    if (prev.build && cur.build && prev.build !== cur.build) {
      issues.push(`Build đổi giữa kỳ (${prev.build} → ${cur.build}) — nên cắt kỳ theo build.`);
    }
    if (prev.power && cur.power && cur.power < prev.power * 0.8) {
      issues.push(`Lực chiến tụt >20% giữa hai snapshot (${prev.power} → ${cur.power}) — kiểm tra đổi nhân vật/dữ liệu lỗi.`);
    }
    if (prev.level !== null && cur.level !== null && cur.level < prev.level) {
      issues.push(`Cấp giảm ${prev.level} → ${cur.level} — có thể đổi nhân vật.`);
    }
  }
  const events = Array.isArray(input?.events) ? input.events : [];
  events.forEach((event, index) => {
    if (!event?.kind) issues.push(`Event #${index} thiếu kind.`);
    if (parseTime(event?.at) === null) issues.push(`Event #${index} thiếu/không đọc được thời gian.`);
    if (event?.kind === 'incident' && !event.recoveredBy) {
      issues.push(`Incident #${index} (${event.reason || 'không reason'}) thiếu recoveredBy — sẽ tính chưa rõ.`);
    }
    if (event?.kind === 'decision' && event.outcome?.confirmed === true && !event.arm) {
      issues.push(`Decision #${index} đã confirmed nhưng thiếu arm — không xuất được cho làn 14.`);
    }
  });
  return { ok: issues.length === 0, issues, snapshots: snapshots.length, events: events.length };
}
