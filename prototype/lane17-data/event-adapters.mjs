// Lane 17 — adapter sự cố/chạm tay từ nguồn có sẵn sang event của sổ
// đo tiến bộ. Hàm thuần, chỉ đọc object trạng thái của module chủ,
// không sửa module chủ, không nối runtime.
//
// Nguồn đã kiểm chứng trong repo base 341c0a17:
//   93-freeze-heal status().history[] {at,state,idleMs,map,action,
//     actions[{api,ok}],result} — action soft|scene|recover|
//     unknown-idle-exit|skip; trigger() tay ghi state 'manual'.
//   02-scene noTouchState.spendHalt {currency,before,after,drop,at}
//     — halt toàn bộ automation, chờ người xem.
//   live/update-approval: .kvpv-live/pending-update.json chờ duyệt,
//     quarantine chờ người xử lý (làn 13 ops).
// Nguyên tắc đếm như freeze-heal: chỉ tính tự hồi phục khi API chủ
// sở hữu thật sự nhận (ok===true / result 'sent'); còn lại là chưa
// rõ, không tự phong là đã khỏi.

import { auditLedgerInput, comparePeriods, LEARNING_DOMAINS, redactDeep, summarizeProgress } from './progress-ledger.mjs';

function text(value, max = 80) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function eventsFromFreezeHeal(status) {
  const history = Array.isArray(status?.history) ? status.history : [];
  const events = [];
  for (const item of history) {
    const at = Number(item?.at);
    if (!Number.isFinite(at) || at <= 0) continue;
    const action = text(item.action || item.state || 'heal');
    const actions = Array.isArray(item.actions) ? item.actions : [];
    const ownerAccepted = actions.some((a) => a?.ok === true)
      || item.result === 'sent'
      || item.result?.ok === true
      || item.scene?.ok === true;
    const manual = item.state === 'manual';
    if (manual) {
      events.push({ at, kind: 'human_touch', module: '93-freeze-heal', reason: text(item.reason || 'manual_trigger') });
    }
    events.push({
      at,
      kind: 'incident',
      module: '93-freeze-heal',
      reason: action === 'skip' ? `skip:${text(item.reason || 'owner')}` : `${text(item.state || action)}:${action}`,
      recoveredBy: ownerAccepted ? (manual ? 'human' : 'auto') : 'unresolved',
      durationMs: Number.isFinite(Number(item.idleMs)) ? Number(item.idleMs) : null,
    });
  }
  return events;
}

export function eventsFromSpendHalt(spendHalt) {
  if (!spendHalt || typeof spendHalt !== 'object') return [];
  const at = Number(spendHalt.at) || Date.now();
  // Halt chờ người xem xét: incident chưa rõ, CHƯA tính chạm tay —
  // chạm tay chỉ đếm khi người thật sự phải hành động/xử lý xong.
  return [{
    at,
    kind: 'incident',
    module: '02-scene',
    reason: `spend_halt_${text(spendHalt.currency || 'unknown')}`,
    recoveredBy: 'unresolved',
    durationMs: null,
  }];
}

export function eventsFromOpsState({ pendingUpdate, quarantine, at } = {}) {
  const events = [];
  const stamp = Number(at) || Date.now();
  if (pendingUpdate) {
    events.push({
      at: Number(pendingUpdate.at) || stamp,
      kind: 'human_touch',
      module: 'ops-update',
      reason: 'approve_update_pending',
    });
  }
  if (quarantine) {
    events.push({
      at: Number(quarantine.at) || stamp,
      kind: 'incident',
      module: 'ops-update',
      reason: 'update_quarantined',
      recoveredBy: 'unresolved',
      durationMs: null,
    });
  }
  return events;
}

// History/status được đọc lặp lại mỗi kỳ sẽ trùng event; khử trùng
// theo (at, kind, module, reason) trước khi đưa vào sổ.
export function dedupeEvents(events) {
  const seen = new Set();
  const out = [];
  for (const event of Array.isArray(events) ? events : []) {
    const key = [event?.at, event?.kind, event?.module, event?.reason].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(event);
  }
  return out.sort((a, b) => Number(a.at) - Number(b.at));
}

// Shadow feed cho làn 14: áp đúng cổng của sổ (confirmed server +
// reward + arm + domain allowlist) và báo cáo sẽ gửi gì, gửi cho ai.
// observeFn tuỳ chọn (test/shadow); không có thì chỉ trả danh sách,
// không chạm runtime làn 14.
export function shadowLearningFeed(events, observeFn = null) {
  const wouldObserve = [];
  const skipped = { unconfirmed: 0, outOfDomain: 0, missingArmOrReward: 0 };
  for (const event of Array.isArray(events) ? events : []) {
    if (event?.kind !== 'decision') continue;
    if (!LEARNING_DOMAINS.has(event.domain)) { skipped.outOfDomain += 1; continue; }
    if (event.outcome?.confirmed !== true) { skipped.unconfirmed += 1; continue; }
    const reward = Number(event.outcome?.reward);
    if (!event.arm || !Number.isFinite(reward)) { skipped.missingArmOrReward += 1; continue; }
    const row = {
      domain: event.domain,
      context: text(event.context || 'default'),
      arm: String(event.arm),
      reward,
      confirmed: true,
      at: Number(event.at) || Date.now(),
    };
    wouldObserve.push(row);
    if (typeof observeFn === 'function') observeFn(row);
  }
  return { wouldObserve, skipped };
}

// Cảnh báo hồi quy theo build: [{build, summary}] xếp cũ -> mới,
// so từng cặp kề nhau, gắn nhãn build vào cảnh báo.
export function regressionByBuild(entries) {
  const list = Array.isArray(entries) ? entries.filter((e) => e?.summary) : [];
  const out = [];
  for (let i = 1; i < list.length; i += 1) {
    const { alerts, notes } = comparePeriods(list[i].summary, list[i - 1].summary);
    out.push({
      fromBuild: text(list[i - 1].build || 'unknown'),
      toBuild: text(list[i].build || 'unknown'),
      alerts,
      notes,
    });
  }
  return out;
}

// Chết/hồi sinh từ chuỗi mẫu isDead (notify 5062 phía client).
// Chết = incident mở; hồi sinh đóng incident với duration thật và
// recoveredBy theo reviveBy của mẫu hồi sinh ('human' nếu người bấm,
// mặc định 'auto' khi game/bot tự hồi). Còn chết ở cuối chuỗi =
// unresolved, không tự phong đã khỏi.
export function eventsFromLifeSignals(samples) {
  const list = (Array.isArray(samples) ? samples : [])
    .filter((s) => Number.isFinite(Number(s?.at)))
    .sort((a, b) => Number(a.at) - Number(b.at));
  const events = [];
  let deathAt = null;
  for (const sample of list) {
    const at = Number(sample.at);
    if (sample.isDead === true && deathAt === null) deathAt = at;
    if (sample.isDead === false && deathAt !== null) {
      events.push({
        at: deathAt, kind: 'incident', module: 'life',
        reason: 'character_dead',
        recoveredBy: sample.reviveBy === 'human' ? 'human' : 'auto',
        durationMs: at - deathAt,
      });
      if (sample.reviveBy === 'human') {
        events.push({ at, kind: 'human_touch', module: 'life', reason: 'manual_revive' });
      }
      deathAt = null;
    }
  }
  if (deathAt !== null) {
    events.push({
      at: deathAt, kind: 'incident', module: 'life',
      reason: 'character_dead', recoveredBy: 'unresolved', durationMs: null,
    });
  }
  return events;
}

// Mất/khôi phục kết nối từ chuỗi mẫu readyState (1=OPEN, 3=CLOSED).
// Chỉ tính incident khi đã từng OPEN rồi CLOSED (login-phase không
// tính, khớp net-watch làn 9); nối lại đóng incident, reconnectBy
// 'human' thì thêm human_touch.
export function eventsFromConnectivity(samples) {
  const list = (Array.isArray(samples) ? samples : [])
    .filter((s) => Number.isFinite(Number(s?.at)))
    .sort((a, b) => Number(a.at) - Number(b.at));
  const events = [];
  let wasOpen = false;
  let closedAt = null;
  for (const sample of list) {
    const at = Number(sample.at);
    const state = Number(sample.readyState);
    if (state === 1) {
      if (closedAt !== null) {
        events.push({
          at: closedAt, kind: 'incident', module: 'net',
          reason: 'disconnect',
          recoveredBy: sample.reconnectBy === 'human' ? 'human' : 'auto',
          durationMs: at - closedAt,
        });
        if (sample.reconnectBy === 'human') {
          events.push({ at, kind: 'human_touch', module: 'net', reason: 'manual_reconnect' });
        }
        closedAt = null;
      }
      wasOpen = true;
    } else if (state === 3 && wasOpen && closedAt === null) {
      closedAt = at;
    }
  }
  if (closedAt !== null) {
    events.push({
      at: closedAt, kind: 'incident', module: 'net',
      reason: 'disconnect', recoveredBy: 'unresolved', durationMs: null,
    });
  }
  return events;
}

// Reload tab/extension: người reload = human_touch; bot tự reload để
// cứu kẹt = incident tự hồi phục; không rõ ai = incident unresolved
// (không đoán là tự khỏi, không đổ cho người).
export function eventsFromReloads(reloads) {
  const events = [];
  for (const reload of Array.isArray(reloads) ? reloads : []) {
    const at = Number(reload?.at);
    if (!Number.isFinite(at) || at <= 0) continue;
    const reason = text(reload.reason || 'reload');
    if (reload.by === 'human') {
      events.push({ at, kind: 'human_touch', module: 'ops-reload', reason });
    } else if (reload.by === 'bot') {
      events.push({
        at, kind: 'incident', module: 'ops-reload', reason,
        recoveredBy: 'auto',
        durationMs: Number.isFinite(Number(reload.durationMs)) ? Number(reload.durationMs) : null,
      });
    } else {
      events.push({
        at, kind: 'incident', module: 'ops-reload', reason,
        recoveredBy: 'unresolved', durationMs: null,
      });
    }
  }
  return events;
}

// Báo cáo ngày/tuần ngắn: báo cáo kỳ hiện tại + chỉ nêu thay đổi
// đáng chú ý (hồi quy so kỳ trước, cảnh báo dữ liệu). Không có gì
// đáng chú ý thì nói ổn định một dòng, không bịa nội dung.
export function buildDigestReport({ current, previous = null, label = 'Kỳ này' } = {}) {
  if (!current) return `${label}: chưa có dữ liệu.`;
  const lines = [`# ${label}`];
  const p = current.progress ?? {};
  const bits = [];
  if (p.level?.delta !== null && p.level?.delta !== undefined) bits.push(`cấp ${p.level.from}→${p.level.to}`);
  if (p.power?.delta !== null && p.power?.delta !== undefined) bits.push(`lực chiến ${p.power.delta >= 0 ? '+' : ''}${p.power.delta} (${p.power.pct ?? 'chưa rõ'}%)`);
  if (p.exp?.gained !== null && p.exp?.gained !== undefined) bits.push(`EXP +${p.exp.gained}`);
  lines.push(bits.length ? `- Tiến bộ: ${bits.join(' · ')}` : '- Tiến bộ: chưa rõ (thiếu snapshot).');
  lines.push(`- Tự chủ: tự hồi phục ${current.recovery?.autoRatePct ?? 'chưa rõ'}% (${current.recovery?.incidents ?? 0} sự cố) · người chạm ${current.human?.touches ?? 0} lần (${current.human?.perDay ?? 'chưa rõ'}/ngày)`);
  const notable = [];
  if (previous) notable.push(...comparePeriods(current, previous).alerts);
  notable.push(...(current.warnings ?? []));
  if (notable.length) {
    lines.push('- Đáng chú ý:');
    for (const item of notable) lines.push(`  - ${item}`);
  } else {
    lines.push('- Đáng chú ý: không có hồi quy/cảnh báo, ổn định.');
  }
  return lines.join('\n');
}

// Mốc đầu ngày game: reset 05:00 giờ server (getDayNum1 phía client
// dùng mốc 5h). tzOffsetMinutes mặc định +420 (UTC+7, giờ VN/server);
// truyền khác nếu server đổi múi giờ. Trả epoch ms của 05:00 thuộc
// ngày game chứa thời điểm at.
export function gameDayStart(at, { tzOffsetMinutes = 420, resetHour = 5 } = {}) {
  const shifted = new Date(Number(at) + tzOffsetMinutes * 60000);
  let start = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate(), resetHour)
    - tzOffsetMinutes * 60000;
  if (Number(at) < start) start -= 86400000;
  return start;
}

function dayKey(startAt, tzOffsetMinutes) {
  const d = new Date(startAt + tzOffsetMinutes * 60000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

// Cắt dữ liệu thô nhiều ngày thành từng ngày game và tóm tắt mỗi
// ngày. Snapshot cuối của ngày trước được mang sang làm mốc mở đầu
// ngày sau (opening) để delta ngày không mất đoạn qua nửa đêm/reset;
// event thuộc ngày nào tính ngày đó. Tiến hoá đo được so vòng 4:
// digest trước đây cần người tự cắt kỳ, nay một lời gọi ra chuỗi
// ngày + summary từng ngày.
export function bucketByGameDay(input, { tzOffsetMinutes = 420, resetHour = 5, now = Date.now() } = {}) {
  const snapshots = (Array.isArray(input?.snapshots) ? input.snapshots : [])
    .map((s) => ({ ...s, at: Number(s?.at) || Date.parse(s?.at) }))
    .filter((s) => Number.isFinite(s.at))
    .sort((a, b) => a.at - b.at);
  const events = (Array.isArray(input?.events) ? input.events : [])
    .map((e) => ({ ...e, at: Number(e?.at) || Date.parse(e?.at) }))
    .filter((e) => Number.isFinite(e.at))
    .sort((a, b) => a.at - b.at);
  const starts = new Map();
  const ensure = (at) => {
    const start = gameDayStart(at, { tzOffsetMinutes, resetHour });
    if (!starts.has(start)) starts.set(start, { startAt: start, snapshots: [], events: [] });
    return starts.get(start);
  };
  for (const snap of snapshots) ensure(snap.at).snapshots.push(snap);
  for (const event of events) ensure(Number(event.at)).events.push(event);
  const buckets = [...starts.values()].sort((a, b) => a.startAt - b.startAt);
  let opening = null;
  return buckets.map((bucket) => {
    const daySnapshots = opening && bucket.snapshots[0]?.at !== opening.at
      ? [opening, ...bucket.snapshots]
      : bucket.snapshots;
    const summary = summarizeProgress(
      { snapshots: daySnapshots, events: bucket.events },
      { now: Math.min(now, bucket.startAt + 86400000), periodStart: bucket.startAt, periodEnd: bucket.startAt + 86400000 },
    );
    if (bucket.snapshots.length) opening = bucket.snapshots[bucket.snapshots.length - 1];
    return {
      day: dayKey(bucket.startAt, tzOffsetMinutes),
      startAt: bucket.startAt,
      endAt: bucket.startAt + 86400000,
      snapshotCount: bucket.snapshots.length,
      onlineHours: summary.human.onlineHours,
      eventCount: bucket.events.length,
      // Event đúng mốc reset thuộc ngày mới; đếm riêng để audit biên.
      boundaryEventCount: bucket.events.filter((e) => Number(e.at) === bucket.startAt).length,
      // Hai acc lệch clock ngược chiều quanh reset: mẫu sát biên
      // ±10 phút có thể thuộc ngày kia — gắn cờ, không kết luận cứng.
      nearBoundaryCount: [...bucket.snapshots, ...bucket.events]
        .filter((x) => Math.abs(Number(x.at) - bucket.startAt) <= 10 * 60000
          || Math.abs(Number(x.at) - (bucket.startAt + 86400000)) <= 10 * 60000).length,
      summary,
    };
  });
}

// Digest xu hướng nhiều ngày: mỗi ngày một dòng (tiến bộ + tự chủ),
// ngày cuối kèm cảnh báo hồi quy so ngày trước. Dữ liệu thô vào,
// báo cáo ra — không cần cắt kỳ tay.
export function buildTrendDigest(input, options = {}) {
  const buckets = bucketByGameDay(input, options);
  if (!buckets.length) return 'Chưa có dữ liệu theo ngày game.';
  const lines = ['# Xu hướng theo ngày game (reset 05:00)'];
  buckets.forEach((bucket, index) => {
    const s = bucket.summary;
    const power = s.progress?.power?.delta;
    const exp = s.progress?.exp?.gained;
    lines.push(
      `- ${bucket.day}: lực chiến ${power === null || power === undefined ? 'chưa rõ' : (power >= 0 ? '+' : '') + power}`
      + ` · EXP ${exp === null || exp === undefined ? 'chưa rõ' : '+' + exp}`
      + ` · tự hồi phục ${s.recovery?.autoRatePct ?? 'chưa rõ'}%`
      + ` · người chạm ${s.human?.touches ?? 0}`,
    );
    if (index > 0) {
      for (const alert of comparePeriods(s, buckets[index - 1].summary).alerts) {
        lines.push(`  - ⚠ ${alert}`);
      }
    }
  });
  return lines.join('\n');
}

// Pipeline một lời gọi (vòng 7): dữ liệu thô -> redact -> audit chất
// lượng -> cắt ngày game -> xu hướng + digest ngày cuối + cổng học
// làn 14 (shadow). Hơn vòng 6 đo được: trước cần 3 lời gọi tay
// (auditLedgerInput + bucketByGameDay/buildTrendDigest +
// shadowLearningFeed) và tự ghép kết quả; nay 1 lời gọi ra cả gói,
// kèm text báo cáo sẵn sàng gửi. Dữ liệu bẩn không bị giấu: audit
// issues nằm ngay đầu báo cáo.
export function reportFromRaw(input, options = {}) {
  const clean = redactDeep(input ?? {});
  const audit = auditLedgerInput(clean, options);
  const buckets = bucketByGameDay(clean, options);
  const trend = buildTrendDigest(clean, options);
  const latest = buckets[buckets.length - 1] ?? null;
  const previous = buckets[buckets.length - 2] ?? null;
  const digest = latest
    ? buildDigestReport({ current: latest.summary, previous: previous?.summary ?? null, label: `Ngày game ${latest.day}` })
    : 'Chưa có dữ liệu theo ngày game.';
  const learning = shadowLearningFeed(clean.events ?? []);
  const lines = [];
  if (!audit.ok) {
    lines.push('⚠ Chất lượng dữ liệu:');
    for (const issue of audit.issues) lines.push(`  - ${issue}`);
  }
  lines.push(trend, '', digest, '',
    `Nhật ký quyết định: xuất shadow cho làn 14 ${learning.wouldObserve.length} dòng`
    + ` (bỏ: chưa xác nhận ${learning.skipped.unconfirmed}, ngoài domain ${learning.skipped.outOfDomain}, thiếu arm/reward ${learning.skipped.missingArmOrReward}).`);
  return {
    ok: audit.ok,
    audit,
    buckets,
    trend,
    digest,
    learning,
    report: lines.join('\n'),
  };
}


// Gom mọi nguồn trạng thái thật thành một lời gọi (vòng 8): trước
// đây người gọi phải tự chạy 6 adapter (freeze-heal, spend-halt,
// ops, life, net, reload) + dedupe + reportFromRaw = 8 bước tay;
// nay truyền object sources, nhận báo cáo đầy đủ. Nguồn nào lỗi/
// thiếu thì ghi sourceErrors và đi tiếp với nguồn còn lại — một
// module chủ hỏng không được làm sập cả báo cáo.
export function collectAndReport(sources = {}, options = {}) {
  const validation = validateIntegrationInput(sources);
  const collected = {};
  const sourceErrors = [];
  const run = (name, fn) => {
    try {
      const events = fn() ?? [];
      collected[name] = events.length;
      return events;
    } catch (error) {
      collected[name] = 0;
      sourceErrors.push(`${name}: ${text(error?.message ?? error)}`);
      return [];
    }
  };
  const events = dedupeEvents([
    ...(Array.isArray(sources.events) ? sources.events : []),
    ...(Array.isArray(sources.decisions) ? sources.decisions : []),
    ...run('freezeHeal', () => (sources.freezeHeal ? eventsFromFreezeHeal(sources.freezeHeal) : [])),
    ...run('spendHalt', () => eventsFromSpendHalt(sources.spendHalt)),
    ...run('ops', () => eventsFromOpsState(sources.ops ?? {})),
    ...run('life', () => eventsFromLifeSignals(sources.lifeSamples)),
    ...run('net', () => eventsFromConnectivity(sources.netSamples)),
    ...run('reloads', () => eventsFromReloads(sources.reloads)),
  ]);
  const result = reportFromRaw(
    { snapshots: sources.snapshots ?? [], events },
    options,
  );
  const coverage = coverageScore({
    snapshots: sources.snapshots ?? [], events, collected, sourceErrors,
    now: options.now ?? Date.now(),
  });
  const header = [
    `Độ phủ dữ liệu: ${coverage.score}/100 (${coverage.grade})`
    + (coverage.missing.length ? ` — thiếu: ${coverage.missing.join('; ')}` : ''),
    ...(validation.errors.length ? [`⚠ Đầu vào sai schema: ${validation.errors.join('; ')}`] : []),
    ...(validation.warnings.length ? [`Lưu ý đầu vào: ${validation.warnings.join('; ')}`] : []),
    `Nguồn đã gom: ${Object.entries(collected).map(([k, v]) => `${k}=${v}`).join(' · ')}`
    + ` · tổng event sau khử trùng ${events.length}.`,
    ...(sourceErrors.length ? [`⚠ Nguồn lỗi (báo cáo thiếu phần này): ${sourceErrors.join('; ')}`] : []),
  ].join('\n');
  const lastDay = result.buckets?.[result.buckets.length - 1]?.day;
  const csv = buildDailyCsv(result.buckets, {
    coverageByDay: lastDay ? { [lastDay]: coverage.score } : {},
  });
  return { ...result, validation, coverage, csv, collected, sourceErrors, events, report: `${header}\n${result.report}` };
}

// Gói bàn giao tích hợp (vòng 9): schema + ví dụ chạy thật để làn
// tích hợp nối runtime mà không phải đọc lại toàn bộ prototype.
// Ví dụ được sinh bằng chính collectAndReport nên không lệch code;
// pin test chạy lại ví dụ và đối chiếu số đếm.
export const INTEGRATION_VERSION = 91;

export function buildIntegrationPack() {
  const t = Date.parse('2026-12-20T20:00:00+07:00');
  const exampleInput = {
    snapshots: [
      { at: t - 86400000, level: 967, exp: 0, expNeed: 500000, power: 125000000, baseFight: 100000000, pkFight: 25000000, resources: { copper: 8000000, ingot: 1200, xj: 340 }, lag: { probeDriftEmaMs: 12, driftEmaMs: 20 }, build: 'example' },
      { at: t, level: 968, exp: 50000, expNeed: 520000, power: 138500000, baseFight: 110000000, pkFight: 28500000, resources: { copper: 11200000, ingot: 1250, xj: 372 }, lag: { probeDriftEmaMs: 18, driftEmaMs: 26 }, build: 'example' },
    ],
    freezeHeal: { history: [{ at: t - 3600000, state: 'cast_frozen', idleMs: 45000, action: 'soft', actions: [{ api: 'cast-stall', ok: true }] }] },
    spendHalt: null,
    ops: { pendingUpdate: null, quarantine: null },
    lifeSamples: [{ at: t - 7200000, isDead: true }, { at: t - 7140000, isDead: false }],
    netSamples: [{ at: t - 5400000, readyState: 1 }, { at: t - 5340000, readyState: 3 }, { at: t - 5280000, readyState: 1 }],
    reloads: [{ at: t - 600000, by: 'human', reason: 'f5_tab' }],
    decisions: [{ at: t - 300000, kind: 'decision', domain: 'skill', context: 'boss', arm: '1001', outcome: { confirmed: true, reward: 152000 } }],
  };
  const exampleOutput = collectAndReport(exampleInput, { now: t + 3600000, maxGapHours: 48 });
  return {
    version: INTEGRATION_VERSION,
    lane: '17-data-report',
    entry: {
      module: 'prototype/lane17-data/event-adapters.mjs',
      fn: 'collectAndReport(sources, options)',
      cli: 'node prototype/lane17-data/event-adapters.mjs <file.json>',
      also: ['reportFromRaw(input, options)', 'snapshotFromNative({user, fightModel, governor, at, build, expNeed})'],
    },
    sources: {
      snapshots: '[{at(epoch|ISO), level, exp, expNeed, eraLevel, eraNum, power|fight, baseFight, pkFight, resources{copper,ingot,xj,zq,ttHonor,money9024}, lag{probeDriftEmaMs,driftEmaMs,frameGapEmaMs}, map, build}] — snapshotFromNative sinh đúng dạng này từ native',
      events: '[{at, kind: incident|human_touch|decision, module, reason, recoveredBy: auto|human|unresolved, durationMs}]',
      decisions: 'event kind=decision {domain, context, arm, outcome:{confirmed, reward}} — chỉ confirmed+domain allowlist mới xuất làn 14',
      freezeHeal: 'KVPV_FREEZE_HEAL.status() nguyên object (đọc history[])',
      spendHalt: '02-scene noTouchState.spendHalt {currency,before,after,drop,at} hoặc null',
      ops: '{pendingUpdate, quarantine} từ live/update-approval, null nếu không có',
      lifeSamples: '[{at, isDead, reviveBy?}] chuỗi mẫu notify 5062',
      netSamples: '[{at, readyState, reconnectBy?}] 1=OPEN 3=CLOSED',
      reloads: '[{at, by: human|bot|unknown, reason, durationMs?}]',
    },
    options: {
      now: 'epoch ms mốc báo cáo (mặc định Date.now())',
      maxGapHours: 'ngưỡng audit đứt mẫu (mặc định 6)',
      tzOffsetMinutes: 'múi giờ server cho ngày game (mặc định 420 = UTC+7)',
      resetHour: 'giờ reset ngày game (mặc định 5)',
    },
    output: {
      ok: 'audit dữ liệu sạch hay không',
      audit: '{ok, issues[], snapshots, events}',
      buckets: '[{day, startAt, endAt, snapshotCount, eventCount, summary}] theo ngày game',
      trend: 'text xu hướng nhiều ngày',
      digest: 'text digest ngày game cuối',
      learning: '{wouldObserve[], skipped{unconfirmed,outOfDomain,missingArmOrReward}} — shadow, chưa gọi KVPV_LEARNING',
      validation: '{ok, errors[], warnings[]} kiểm schema đầu vào trước pipeline',
      coverage: '{score 0-100, grade, missing[], parts} độ phủ/mức tin cậy dữ liệu',
      csv: 'bảng CSV một dòng mỗi ngày game, dán vào Sheets/Excel',
      collected: '{freezeHeal,spendHalt,ops,life,net,reloads} số event từng nguồn',
      sourceErrors: 'nguồn hỏng (báo cáo vẫn chạy với nguồn còn lại)',
      events: 'event đã khử trùng, sắp theo thời gian',
      report: 'text báo cáo đầy đủ sẵn sàng gửi',
    },
    api: {
      collect: 'collectAndReport(sources, options) — gom 6 nguồn + validation/coverage/csv/report',
      validate: 'validateIntegrationInput(sources) — kiểm schema trước pipeline',
      coverage: 'coverageScore({snapshots, events, collected, sourceErrors, now}) — độ phủ 0-100',
      dailyCsv: 'buildDailyCsv(buckets) / mergeDailyCsv(old, new) — sổ ngày tích luỹ',
      trend: 'summarizeDailyCsv(csv) — trung vị 7 ngày + cảnh báo tụt',
      forecast: 'forecastMilestones({csv, snapshot, powerTarget}) — ETA cấp/lực chiến + tin cậy',
      brief: 'buildWeeklyBrief({csv, snapshot, powerTarget}) — báo cáo tuần một trang',
      briefJson: 'buildBriefJson(...) — brief JSON v1 máy đọc',
      anomaly: 'findAnomalyDays(csv) — ngày lệch >3.5 MAD',
      streaks: 'detectStreaks(csv) — chuỗi ngày xấu liên tiếp',
      health: 'healthScore(csv) / healthDelta(csv) — điểm sức khoẻ + so tuần trước',
      adaptive: 'suggestThresholds(csv) + brief adaptiveThresholds — ngưỡng theo MAD sổ',
      byMap: 'progressByMap(snapshots) — EXP/giờ + lực chiến theo map (curSceneId)',
      survival: 'summary.survival {minHpPct, deadSnapshots} — curHp/maxHp/isDead',
      online: 'human.perOnlineHour + recovery.incidentsPerOnlineHour — giờ online ước kẹp 2h/đoạn',
      era: 'progress.era.deltaPoints — mã hoá eraLevel*100+eraNum, notify 5060',
      vip: 'summary.vip + cảnh báo tăng VIP (curSvipLv, đo-only)',
      guild: 'summary.guild.contriPerDay — cống hiến bang/ngày',
      spendWarning: 'KNB/Tiên Ngọc giảm sinh cảnh báo rà soát',
      context: 'summary.context.occ — nghề _Y$[1]',
      attrs: 'attrDeltas — thuộc tính config-driven bounded 32',
      items: 'itemDeltas + top 5 vật phẩm đổi nhiều nhất',
      ranks: 'rankDeltas — leo/tụt hạng theo module bounded 16',
      attendance: 'attendanceRate(csv) — chuyên cần từ độ phủ sổ',
      planner: 'plannerScorecard/plannerVerdict/plannerByDomain + plannerSamplesFromDecisions — cổng live planner làn 21 (mẫu confirmed, suy giảm tuổi 14d, MAE+EWMA, EV/giờ)',
      scenarios: 'confidence + cảnh báo tình huống v68-313 + liveDebt + context 7 lớp + quiz: trộn acc, trùng mốc/lệch giá trị, tương lai, biên reset, đảo thứ tự, power/level jump, EXP drop, tài nguyên/HP/lag âm-vượt',
      principle: 'KHÔNG CHẤP KIẾN (Abigail 2026-12-21): ngưỡng/trọng số/schema là giả thuyết đo được; bằng chứng live/test mâu thuẫn thì sửa cơ chế.',
    },
    boundaries: [
      'Chỉ đọc, hàm thuần offline; chưa nối runtime, chưa thu snapshot trong tab (cần phê duyệt riêng).',
      'Không hồi sinh report pipeline/diagnostics writer cũ (AGENTS.md).',
      'Redact id/token mọi độ sâu trước khi báo cáo; không đọc actorId/roleName.',
      'Thiếu dữ liệu = chưa rõ (null), không đoán; incident thiếu kết quả = unresolved.',
      'Governor đo-only; không guard chặn; không tiêu KNB/Tiên Ngọc.',
    ],
    example: {
      input: exampleInput,
      collected: exampleOutput.collected,
      eventCount: exampleOutput.events.length,
      learningExported: exampleOutput.learning.wouldObserve.length,
      report: exampleOutput.report,
    },
  };
}


// Validator đầu vào tích hợp (vòng 10): báo trường sai kiểu/thiếu/
// lạ TRƯỚC khi pipeline chạy, để nối sai là biết ngay thay vì báo
// cáo rỗng lặng lẽ. errors = chắc chắn mất dữ liệu; warnings = lạ
// nhưng pipeline vẫn chạy (trường thừa, domain ngoài allowlist...).
const KNOWN_SOURCES = new Set([
  'snapshots', 'events', 'decisions', 'freezeHeal', 'spendHalt',
  'ops', 'lifeSamples', 'netSamples', 'reloads',
]);

export function validateIntegrationInput(sources) {
  const errors = [];
  const warnings = [];
  if (!sources || typeof sources !== 'object' || Array.isArray(sources)) {
    return { ok: false, errors: ['sources phải là object {snapshots, events, ...}.'], warnings };
  }
  for (const key of Object.keys(sources)) {
    if (!KNOWN_SOURCES.has(key)) warnings.push(`Trường lạ "${key}" — pipeline sẽ bỏ qua (sai chính tả?).`);
  }
  const isTime = (v) => Number.isFinite(Number(v)) && Number(v) > 0 || Number.isFinite(Date.parse(v));
  // Getter của module chủ có thể ném lỗi — validator không được sập.
  const safe = (key) => { try { return sources[key]; } catch (_) { return undefined; } };
  const checkArray = (name, itemCheck) => {
    const value = safe(name);
    if (value === undefined || value === null) return;
    if (!Array.isArray(value)) { errors.push(`${name} phải là mảng, đang là ${typeof value}.`); return; }
    value.forEach((item, i) => itemCheck(item, i));
  };
  checkArray('snapshots', (s, i) => {
    if (!s || typeof s !== 'object') { errors.push(`snapshots[${i}] phải là object.`); return; }
    if (!isTime(s.at)) errors.push(`snapshots[${i}].at thiếu/không đọc được thời gian.`);
    for (const field of ['level', 'exp', 'power', 'fight', 'baseFight', 'pkFight']) {
      if (s[field] !== undefined && !Number.isFinite(Number(s[field]))) {
        errors.push(`snapshots[${i}].${field} phải là số.`);
      }
    }
    if (s.resources !== undefined && (typeof s.resources !== 'object' || s.resources === null)) {
      errors.push(`snapshots[${i}].resources phải là object {copper, ingot, ...}.`);
    }
  });
  const checkEvent = (name) => (e, i) => {
    if (!e || typeof e !== 'object') { errors.push(`${name}[${i}] phải là object.`); return; }
    if (!isTime(e.at)) errors.push(`${name}[${i}].at thiếu/không đọc được thời gian.`);
    if (e.kind !== undefined && !['incident', 'human_touch', 'decision'].includes(e.kind)) {
      warnings.push(`${name}[${i}].kind "${e.kind}" lạ — chỉ incident|human_touch|decision được đếm.`);
    }
    if (e.recoveredBy !== undefined && !['auto', 'human', 'unresolved'].includes(e.recoveredBy)) {
      errors.push(`${name}[${i}].recoveredBy phải là auto|human|unresolved.`);
    }
  };
  checkArray('events', checkEvent('events'));
  checkArray('decisions', (e, i) => {
    checkEvent('decisions')(e, i);
    if (e?.domain !== undefined && !LEARNING_DOMAINS.has(e.domain)) {
      warnings.push(`decisions[${i}].domain "${e.domain}" ngoài allowlist làn 14 — sẽ không xuất học.`);
    }
    if (e?.outcome?.confirmed === true && !e.arm) {
      warnings.push(`decisions[${i}] confirmed nhưng thiếu arm — không xuất học được.`);
    }
  });
  const freezeHeal = safe('freezeHeal');
  if (freezeHeal !== undefined && freezeHeal !== null) {
    if (typeof freezeHeal !== 'object' || !Array.isArray(freezeHeal.history)) {
      errors.push('freezeHeal phải là KVPV_FREEZE_HEAL.status() có history[] — đang thiếu history.');
    }
  }
  const spendHalt = safe('spendHalt');
  if (spendHalt !== undefined && spendHalt !== null) {
    if (typeof spendHalt !== 'object' || !spendHalt.currency) {
      errors.push('spendHalt phải là {currency, before, after, drop, at} hoặc null.');
    }
  }
  const ops = safe('ops');
  if (ops !== undefined && ops !== null && typeof ops !== 'object') {
    errors.push('ops phải là {pendingUpdate, quarantine}.');
  }
  checkArray('lifeSamples', (s, i) => {
    if (!isTime(s?.at) || typeof s?.isDead !== 'boolean') {
      errors.push(`lifeSamples[${i}] phải là {at, isDead:boolean}.`);
    }
  });
  checkArray('netSamples', (s, i) => {
    if (!isTime(s?.at) || ![0, 1, 2, 3].includes(Number(s?.readyState))) {
      errors.push(`netSamples[${i}] phải là {at, readyState:0..3}.`);
    }
  });
  checkArray('reloads', (r, i) => {
    if (!isTime(r?.at)) errors.push(`reloads[${i}].at thiếu/không đọc được thời gian.`);
    if (r?.by !== undefined && !['human', 'bot', 'unknown'].includes(r.by)) {
      warnings.push(`reloads[${i}].by "${r.by}" lạ — sẽ tính unresolved.`);
    }
  });
  return { ok: errors.length === 0, errors, warnings };
}


// Độ phủ dữ liệu (vòng 11): báo cáo tự nói mức tin cậy thay vì để
// người đọc coi mọi con số như nhau. Chấm 5 thành phần có trọng số:
// snapshot (số mẫu + trường lõi), event có kết quả, decision
// confirmed, nguồn trạng thái có mặt, độ tươi mẫu cuối. Thiếu gì
// liệt kê rõ trong missing — điểm thấp phải chỉ ra cách nâng.
export function coverageScore({ snapshots = [], events = [], collected = {}, sourceErrors = [], now = Date.now() } = {}) {
  const missing = [];
  const snaps = Array.isArray(snapshots) ? snapshots : [];
  const evs = Array.isArray(events) ? events : [];
  // Snapshot 40đ: >=2 mẫu 15, trường lõi level/exp/power/resources/lag mỗi trường 5.
  let snapScore = 0;
  if (snaps.length >= 2) snapScore += 15;
  else missing.push(snaps.length === 1 ? 'chỉ 1 snapshot (cần >=2 để đo delta)' : 'không có snapshot');
  const hasField = (fn) => snaps.some(fn);
  // Tình huống client mới thiếu field: null/rỗng không phải số 0 —
  // Number(null)===0 từng làm coverage chấm oan field vắng mặt.
  const hasNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
  const fields = [
    ['level', (x) => hasNum(x?.level)],
    ['exp', (x) => hasNum(x?.exp)],
    ['power', (x) => hasNum(x?.power ?? x?.fight)],
    ['resources', (x) => x?.resources && Object.keys(x.resources).length > 0],
    ['lag', (x) => x?.lag && Object.keys(x.lag).length > 0],
  ];
  for (const [name, fn] of fields) {
    if (hasField(fn)) snapScore += 5;
    else missing.push(`snapshot thiếu trường ${name}`);
  }
  // Event 20đ: tỉ lệ incident có kết quả auto/human.
  const incidents = evs.filter((e) => e?.kind === 'incident');
  const resolved = incidents.filter((e) => ['auto', 'human'].includes(e.recoveredBy));
  const eventScore = incidents.length ? Math.round(20 * resolved.length / incidents.length) : 0;
  if (!incidents.length) missing.push('không có incident nào (chưa đo được tự hồi phục)');
  else if (resolved.length < incidents.length) missing.push(`${incidents.length - resolved.length} incident chưa rõ kết quả`);
  // Decision 15đ: tỉ lệ confirmed xuất học được.
  const decisions = evs.filter((e) => e?.kind === 'decision');
  const confirmed = decisions.filter((e) => e.outcome?.confirmed === true && e.arm && LEARNING_DOMAINS.has(e.domain));
  const decisionScore = decisions.length ? Math.round(15 * confirmed.length / decisions.length) : 0;
  if (!decisions.length) missing.push('không có decision (làn 14 không có gì để học)');
  // Nguồn 15đ: 6 adapter có mặt trong collected, trừ nguồn lỗi.
  const sourceKeys = ['freezeHeal', 'spendHalt', 'ops', 'life', 'net', 'reloads'];
  const present = sourceKeys.filter((k) => k in collected);
  const sourceScore = Math.max(0, Math.round(15 * present.length / sourceKeys.length) - sourceErrors.length * 3);
  if (present.length < sourceKeys.length) missing.push(`thiếu nguồn: ${sourceKeys.filter((k) => !present.includes(k)).join(', ')}`);
  if (sourceErrors.length) missing.push(`${sourceErrors.length} nguồn lỗi khi gom`);
  // Độ tươi 10đ: mẫu cuối trong 15 phút = 10, trong 2 giờ = 5.
  const lastAt = snaps.reduce((m, x) => Math.max(m, Number(x?.at) || Date.parse(x?.at) || 0), 0);
  const ageMin = lastAt ? (now - lastAt) / 60000 : Infinity;
  const freshScore = ageMin <= 15 ? 10 : ageMin <= 120 ? 5 : 0;
  if (freshScore < 10) missing.push(lastAt ? `snapshot cuối cũ ${Math.round(ageMin)} phút` : 'không rõ độ tươi snapshot');
  const score = snapScore + eventScore + decisionScore + sourceScore + freshScore;
  const grade = score >= 85 ? 'cao' : score >= 60 ? 'khá' : score >= 35 ? 'thấp' : 'rất thấp';
  return {
    score, grade, missing,
    parts: { snapshots: snapScore, events: eventScore, decisions: decisionScore, sources: sourceScore, freshness: freshScore },
  };
}


// Xuất bảng một dòng mỗi ngày game (vòng 12): dán thẳng vào
// Sheets/Excel theo dõi dài hạn. Số chưa rõ để ô trống — không
// điền 0 giả làm hỏng biểu đồ. delimiter '\t' cho dán trực tiếp,
// ',' cho file CSV.
export const DAILY_CSV_COLUMNS = [
  'day', 'level_from', 'level_to', 'power_from', 'power_to',
  'power_delta', 'exp_gained', 'exp_per_hour', 'incidents',
  'auto_rate_pct', 'human_touches', 'decisions_exported',
  'snapshots', 'events', 'coverage',
];

export function buildDailyCsv(buckets = [], { delimiter = ',', coverageByDay = {} } = {}) {
  const cell = (value) => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    return /["\n]/.test(str) || str.includes(delimiter)
      ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = [DAILY_CSV_COLUMNS.join(delimiter)];
  for (const bucket of Array.isArray(buckets) ? buckets : []) {
    const summary = bucket?.summary ?? {};
    const progress = summary.progress ?? {};
    const values = {
      day: bucket?.day ?? '',
      level_from: progress.level?.from,
      level_to: progress.level?.to,
      power_from: progress.power?.from,
      power_to: progress.power?.to,
      power_delta: progress.power?.delta,
      exp_gained: progress.exp?.gained,
      exp_per_hour: progress.exp?.perHour,
      incidents: summary.recovery?.incidents,
      auto_rate_pct: summary.recovery?.autoRatePct,
      human_touches: summary.human?.touches,
      decisions_exported: summary.decisions?.exportedForLearning,
      snapshots: bucket?.snapshotCount,
      events: bucket?.eventCount,
      coverage: coverageByDay[bucket?.day],
    };
    rows.push(DAILY_CSV_COLUMNS.map((col) => cell(values[col])).join(delimiter));
  }
  return rows.join('\n');
}


// Hợp nhất bảng theo ngày qua các lần chạy (vòng 13): khử trùng
// theo ngày, dòng mới thắng, cột cũ thiếu/thừa/đảo thứ tự đều map
// theo tên cột về chuẩn DAILY_CSV_COLUMNS. Dòng không có ngày hợp
// lệ bị loại và đếm trong dropped — không âm thầm giữ rác.
function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text ?? '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

// Helper dùng chung (vòng 30, buông xả trùng lặp): parse sổ ngày,
// số ô, trung vị — một định nghĩa duy nhất cho mọi hàm CSV.
function parseDailyRecords(csv, delimiter = ',') {
  const rows = parseCsvRows(csv, delimiter);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  const byDay = new Map();
  for (const cells of rows.slice(1)) {
    const record = Object.fromEntries(header.map((name, i) => [name, cells[i] ?? '']));
    const day = String(record.day ?? '').trim();
    const parsedDay = Date.parse(`${day}T00:00:00Z`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(parsedDay)
      && new Date(parsedDay).toISOString().slice(0, 10) === day) byDay.set(day, record);
  }
  return [...byDay.values()].sort((a, b) => String(a.day).localeCompare(String(b.day)));
}

function csvNum(record, col) {
  const v = record?.[col];
  return v !== '' && v !== undefined && v !== null && Number.isFinite(Number(v)) ? Number(v) : null;
}

function medianOf(values) {
  const clean = values.filter((v) => v !== null && v !== undefined && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (!clean.length) return null;
  const mid = Math.floor(clean.length / 2);
  return clean.length % 2 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
}

export function mergeDailyCsv(oldCsv, newCsv, { delimiter = ',' } = {}) {
  const byDay = new Map();
  let dropped = 0;
  const ingest = (text, isNew) => {
    const rows = parseCsvRows(text, delimiter);
    if (!rows.length) return { added: 0, replaced: 0 };
    const header = rows[0].map((h) => h.trim());
    let added = 0;
    let replaced = 0;
    for (const cells of rows.slice(1)) {
      const record = {};
      header.forEach((name, i) => { record[name] = cells[i] ?? ''; });
      const day = String(record.day ?? '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { dropped += 1; continue; }
      if (byDay.has(day)) replaced += isNew ? 1 : 0;
      else added += isNew ? 1 : 0;
      byDay.set(day, DAILY_CSV_COLUMNS.map((col) => record[col] ?? ''));
    }
    return { added, replaced };
  };
  ingest(oldCsv, false);
  const keptBefore = byDay.size;
  const { added, replaced } = ingest(newCsv, true);
  const days = [...byDay.keys()].sort();
  const escape = (value) => (/["\n]/.test(value) || value.includes(delimiter)
    ? `"${value.replace(/"/g, '""')}"` : value);
  const csv = [
    DAILY_CSV_COLUMNS.join(delimiter),
    ...days.map((day) => byDay.get(day).map(escape).join(delimiter)),
  ].join('\n');
  return { csv, days: days.length, added, replaced, kept: keptBefore - replaced, dropped };
}


// Đọc ngược sổ CSV tích luỹ thành xu hướng (vòng 14): trung vị
// cửa sổ ngày gần nhất (mặc định 7) cho EXP/giờ, lực chiến/ngày,
// chạm tay/ngày, tự hồi phục, coverage; ngày cuối tụt so với trung
// vị thì cảnh báo. Trung vị kháng ngày bất thường tốt hơn trung
// bình; ô trống bị loại khỏi mẫu, không tính 0.
export const DEFAULT_TREND_THRESHOLDS = {
  dropPct: 0.2, autoRateDropPoints: 10, touchesAboveMedian: 2, coverageMin: 60,
};

export function summarizeDailyCsv(csv, { windowDays = 7, delimiter = ',', thresholds = DEFAULT_TREND_THRESHOLDS, now = Date.now() } = {}) {
  const th = { ...DEFAULT_TREND_THRESHOLDS, ...thresholds };
  const rows = parseCsvRows(csv, delimiter);
  if (rows.length < 2) {
    return { days: 0, medians: {}, latest: null, warnings: ['Sổ CSV chưa có dòng ngày nào.'], text: 'Sổ CSV trống — chưa có xu hướng.' };
  }
  const records = parseDailyRecords(csv, delimiter);
  const window = records.slice(-Math.max(1, windowDays));
  const numOf = (r, col) => {
    const v = Number(r[col]);
    if (r[col] === '' || r[col] === undefined || !Number.isFinite(v)) return null;
    // EXP/giờ, chạm tay, coverage, auto-rate âm là lỗi ghi.
    if (col !== 'power_delta' && v < 0) return null;
    if ((col === 'coverage' || col === 'auto_rate_pct') && v > 100) return null;
    return v;
  };
  const median = (values) => {
    const sorted = values.filter((v) => v !== null).sort((a, b) => a - b);
    if (!sorted.length) return null;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const metrics = {
    expPerHour: 'exp_per_hour',
    powerDeltaPerDay: 'power_delta',
    humanTouchesPerDay: 'human_touches',
    autoRatePct: 'auto_rate_pct',
    coverage: 'coverage',
  };
  const medians = {};
  for (const [name, col] of Object.entries(metrics)) {
    medians[name] = median(window.map((r) => numOf(r, col)));
  }
  const latestRow = records[records.length - 1];
  const latest = { day: latestRow.day };
  for (const [name, col] of Object.entries(metrics)) latest[name] = numOf(latestRow, col);
  const warnings = [];
  const todayKey = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
  if (latest.day > todayKey) {
    warnings.push(`Sổ có ngày tương lai ${latest.day} (hôm nay ${todayKey}) — lệch đồng hồ/ghi nhầm, xu hướng đọc kèm cảnh báo.`);
  }
  const dropWarn = (name, label, pct) => {
    if (latest[name] !== null && medians[name] > 0 && latest[name] < medians[name] * (1 - pct)) {
      warnings.push(`${label} ngày ${latest.day} tụt ${Math.round((1 - latest[name] / medians[name]) * 100)}% so với trung vị ${window.length} ngày.`);
    }
  };
  dropWarn('expPerHour', 'EXP/giờ', th.dropPct);
  dropWarn('powerDeltaPerDay', 'Lực chiến/ngày', th.dropPct);
  if (latest.autoRatePct !== null && medians.autoRatePct !== null
    && latest.autoRatePct <= medians.autoRatePct - th.autoRateDropPoints) {
    warnings.push(`Tự hồi phục ngày ${latest.day} ${latest.autoRatePct}% thấp hơn trung vị ${medians.autoRatePct}% >=${th.autoRateDropPoints} điểm.`);
  }
  if (latest.humanTouchesPerDay !== null && medians.humanTouchesPerDay !== null
    && latest.humanTouchesPerDay >= medians.humanTouchesPerDay + th.touchesAboveMedian) {
    warnings.push(`Chạm tay ngày ${latest.day} ${latest.humanTouchesPerDay} lần, cao hơn trung vị ${medians.humanTouchesPerDay} >=${th.touchesAboveMedian}.`);
  }
  if (latest.coverage !== null && latest.coverage < th.coverageMin) {
    warnings.push(`Coverage ngày ${latest.day} chỉ ${latest.coverage}/100 — số liệu ngày này kém tin cậy.`);
  }
  const fmt = (v) => (v === null ? 'chưa rõ' : Math.round(v * 10) / 10);
  const text = [
    `Xu hướng ${window.length} ngày gần nhất (sổ ${records.length} ngày, tới ${latest.day}):`,
    `· Trung vị EXP/giờ ${fmt(medians.expPerHour)} · lực chiến/ngày ${fmt(medians.powerDeltaPerDay)} · chạm tay/ngày ${fmt(medians.humanTouchesPerDay)} · tự hồi phục ${fmt(medians.autoRatePct)}% · coverage ${fmt(medians.coverage)}/100.`,
    ...(warnings.length ? warnings.map((w) => `⚠ ${w}`) : ['Không có tụt đáng kể so với trung vị.']),
  ].join('\n');
  return { days: records.length, windowDays: window.length, medians, latest, warnings, text };
}


// Dự báo mốc (vòng 15): từ trung vị EXP/giờ + lực chiến/ngày của
// sổ CSV và snapshot hiện tại, ước tính giờ lên cấp kế và ngày đạt
// mốc lực chiến. Khoảng tin cậy lấy tứ phân vị tốc độ trong cửa sổ
// (p25 chậm / p75 nhanh) nới thêm khi coverage thấp — dự báo phải
// nói rõ độ chắc, thiếu dữ liệu thì trả chưa rõ thay vì bịa ngày.
export function forecastMilestones({ csv = '', snapshot = null, powerTarget = null, now = Date.now(), windowDays = 7, delimiter = ',' } = {}) {
  const summary = summarizeDailyCsv(csv, { windowDays, delimiter });
  const rows = parseCsvRows(csv, delimiter);
  const header = rows[0]?.map((h) => h.trim()) ?? [];
  const records = rows.slice(1)
    .map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r.day ?? '').trim()))
    .sort((a, b) => String(a.day).localeCompare(String(b.day)))
    .slice(-Math.max(1, windowDays));
  const series = (col) => records
    .map((r) => (r[col] !== '' && r[col] !== undefined && Number.isFinite(Number(r[col])) ? Number(r[col]) : null))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);
  const quantile = (sorted, q) => {
    if (!sorted.length) return null;
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sorted[base + 1] !== undefined
      ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  };
  const coverage = summary.medians.coverage;
  const confidence = summary.days >= 5 && coverage >= 85 ? 'cao'
    : summary.days >= 3 && coverage >= 60 ? 'khá' : 'thấp';
  const widen = confidence === 'cao' ? 1 : confidence === 'khá' ? 1.25 : 1.6;
  const etaRange = (remaining, rawRates, unitMs) => {
    const rates = rawRates.filter((rate) => rate > 0);
    const median = quantile(rates, 0.5);
    if (remaining === null || remaining <= 0 || !median || median <= 0) return null;
    const slow = quantile(rates, 0.25) || median;
    const fast = quantile(rates, 0.75) || median;
    const midUnits = remaining / median;
    return {
      medianUnits: Math.round(midUnits * 10) / 10,
      lowUnits: Math.round((remaining / (fast * widen)) * 10) / 10,
      highUnits: Math.round((remaining / (slow / widen)) * 10) / 10,
      etaAt: new Date(now + midUnits * unitMs).toISOString(),
      etaEarliest: new Date(now + (remaining / (fast * widen)) * unitMs).toISOString(),
      etaLatest: new Date(now + (remaining / (slow / widen)) * unitMs).toISOString(),
    };
  };
  const expRemaining = snapshot && Number.isFinite(Number(snapshot.expNeed)) && Number.isFinite(Number(snapshot.exp))
    ? Number(snapshot.expNeed) - Number(snapshot.exp) : null;
  const nextLevel = expRemaining !== null && expRemaining > 0
    ? etaRange(expRemaining, series('exp_per_hour'), 3600000) : null;
  const powerNow = snapshot ? Number(snapshot.power ?? snapshot.fight) : NaN;
  const powerRemaining = powerTarget !== null && Number.isFinite(powerNow)
    ? Number(powerTarget) - powerNow : null;
  const powerGoal = powerRemaining !== null && powerRemaining > 0
    ? etaRange(powerRemaining, series('power_delta'), 86400000) : null;
  const lines = [`Dự báo (trung vị ${summary.windowDays ?? 0} ngày, tin cậy ${confidence}):`];
  if (nextLevel) {
    lines.push(`· Lên cấp ${(Number(snapshot.level) || 0) + 1}: còn ${expRemaining} EXP, khoảng ${nextLevel.lowUnits}–${nextLevel.highUnits} giờ (trung vị ${nextLevel.medianUnits} giờ, ETA ${nextLevel.etaAt.slice(0, 16).replace('T', ' ')} UTC).`);
  } else lines.push('· Lên cấp kế: chưa rõ (thiếu expNeed/EXP hiện tại hoặc tốc độ EXP).');
  if (powerTarget !== null) {
    lines.push(powerGoal
      ? `· Mốc lực chiến ${powerTarget}: còn ${powerRemaining}, khoảng ${powerGoal.lowUnits}–${powerGoal.highUnits} ngày (trung vị ${powerGoal.medianUnits} ngày, ETA ${powerGoal.etaAt.slice(0, 10)}).`
      : powerRemaining !== null && powerRemaining <= 0
        ? `· Mốc lực chiến ${powerTarget}: đã đạt (hiện ${powerNow}).`
        : '· Mốc lực chiến: chưa rõ (thiếu lực chiến hiện tại/tốc độ tăng).');
  }
  return { confidence, coverage, days: summary.days, nextLevel, powerGoal, expRemaining, powerRemaining, text: lines.join('\n') };
}


// Báo cáo tuần một trang (vòng 16): ghép xu hướng trung vị +
// cảnh báo + dự báo + độ phủ thành bản ngắn gửi Abigail, một lời
// gọi thay vì ghép 3 hàm. Đầu brief là verdict một dòng.
export function normalizeLiveDebt(liveDebt = []) {
  const rank = { local: 0, integrated: 1, pushed: 2, 'live-verified': 3 };
  const byLabel = new Map();
  for (const item of (Array.isArray(liveDebt) ? liveDebt : []).slice(0, 100)) {
    const rawLabel = item && typeof item === 'object' ? item.label : item;
    const label = typeof rawLabel === 'string' ? rawLabel.trim().slice(0, 200) : '';
    if (!label) continue;
    const status = item && typeof item === 'object' && item.status in rank ? item.status : 'local';
    const since = item && typeof item === 'object' && typeof item.since === 'string' && Number.isFinite(Date.parse(item.since))
      ? new Date(Date.parse(item.since)).toISOString() : null;
    const prev = byLabel.get(label);
    if (!prev || rank[status] > rank[prev.status]) byLabel.set(label, { label, status, since });
  }
  return [...byLabel.values()]
    .sort((a, b) => (Date.parse(a.since ?? '9999-01-01') - Date.parse(b.since ?? '9999-01-01')))
    .slice(0, 20);
}

export function buildWeeklyBrief({ csv = '', snapshot = null, powerTarget = null, now = Date.now(), delimiter = ',', weights, thresholds, anomalyThreshold, adaptiveThresholds = false, liveDebt = [] } = {}) {
  const debt = normalizeLiveDebt(liveDebt);
  const effectiveThresholds = thresholds ?? (adaptiveThresholds ? suggestThresholds(csv, { delimiter }) : undefined);
  const trend = summarizeDailyCsv(csv, { windowDays: 7, delimiter, thresholds: effectiveThresholds });
  const forecast = forecastMilestones({ csv, snapshot, powerTarget, now, delimiter });
  const health = healthScore(csv, { delimiter, weights });
  const delta = healthDelta(csv, { delimiter });
  const anomaly = findAnomalyDays(csv, { delimiter, threshold: anomalyThreshold });
  const streaks = detectStreaks(csv, { delimiter });
  const attendance = attendanceRate(csv, { delimiter });
  const openDebt = debt.filter((d) => d.status !== 'live-verified').length;
  const overdueDebt = debt.filter((d) => d.status !== 'live-verified' && d.since
    && now - Date.parse(d.since) >= 24 * 3600000).length;
  const verdict = trend.days === 0
    ? 'Chưa có dữ liệu sổ ngày — chưa báo cáo được.'
    : trend.warnings.length
      ? `Có ${trend.warnings.length} cảnh báo tụt trong ${trend.windowDays} ngày gần nhất.`
      : openDebt
        ? `Số liệu ${trend.windowDays} ngày không tụt, nhưng còn ${openDebt} nợ chưa kiểm chứng live${overdueDebt ? ` (${overdueDebt} quá hạn)` : ''} — chưa gọi là ổn.`
        : `Ổn định ${trend.windowDays} ngày gần nhất, không tụt đáng kể.`;
  const text = [
    `📊 Báo cáo tuần KVPV (sổ ${trend.days} ngày, tới ${trend.latest?.day ?? 'chưa rõ'})`,
    `${health.text} ${verdict}`,
    delta.delta !== null ? delta.text : '',
    trend.text.split('\n').slice(1).join('\n'),
    anomaly.anomalies.length ? anomaly.text : '',
    streaks.text,
    attendance.ratePct !== null
      ? `Chuyên cần: ${attendance.daysPresent}/${attendance.spanDays} ngày (${attendance.ratePct}%), chuỗi hiện tại ${attendance.currentStreak} ngày.`
      : '',
    forecast.text,
    debt.length ? `Nợ kiểm chứng live (${debt.length}): ${debt.map((d) => {
      const ageH = d.since ? Math.max(0, Math.round((now - Date.parse(d.since)) / 360000) / 10) : null;
      return `${d.label} [${d.status}${ageH !== null ? `, ${ageH}h${ageH >= 24 && d.status !== 'live-verified' ? ' QUÁ HẠN' : ''}` : ''}]`;
    }).join('; ')}` : '',
  ].filter(Boolean).join('\n');
  const liveDebtSummary = { local: 0, integrated: 0, pushed: 0, 'live-verified': 0, oldestOpenHours: null, overdue: 0 };
  for (const item of debt) {
    liveDebtSummary[item.status] += 1;
    if (item.status !== 'live-verified' && item.since) {
      const ageH = Math.max(0, Math.round((now - Date.parse(item.since)) / 360000) / 10);
      liveDebtSummary.oldestOpenHours = Math.max(liveDebtSummary.oldestOpenHours ?? 0, ageH);
      if (ageH >= 24) liveDebtSummary.overdue += 1;
    }
  }
  return { verdict, health, healthDelta: delta, trend, anomaly, streaks, attendance, forecast, liveDebt: debt, liveDebtSummary, text };
}


// Ngày bất thường (vòng 17): điểm lệch theo MAD (median absolute
// deviation) cho từng chỉ số trong sổ — ngày nào lệch >3.5 MAD so
// trung vị bị gắn cờ kèm chỉ số gây lệch, để soi nguyên nhân (lag,
// kẹt, event lớn) thay vì đoán. MAD=0 (chuỗi phẳng) thì dùng
// ngưỡng tương đối 30% trung vị.
export function findAnomalyDays(csv, { delimiter = ',', threshold = 3.5 } = {}) {
  const rows = parseCsvRows(csv, delimiter);
  if (rows.length < 4) return { anomalies: [], text: 'Sổ dưới 3 ngày — chưa đủ mẫu gắn cờ bất thường.' };
  const header = rows[0].map((h) => h.trim());
  const records = rows.slice(1)
    .map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r.day ?? '').trim()))
    .sort((a, b) => String(a.day).localeCompare(String(b.day)));
  const metrics = {
    exp_per_hour: 'EXP/giờ', power_delta: 'lực chiến/ngày',
    human_touches: 'chạm tay', auto_rate_pct: 'tự hồi phục %',
  };
  const medianOf = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const stats = {};
  for (const col of Object.keys(metrics)) {
    const values = records
      .map((r) => (r[col] !== '' && Number.isFinite(Number(r[col])) ? Number(r[col]) : null))
      .filter((v) => v !== null);
    if (values.length < 3) continue;
    const med = medianOf(values);
    const mad = medianOf(values.map((v) => Math.abs(v - med)));
    stats[col] = { med, mad };
  }
  const anomalies = [];
  for (const record of records) {
    const flags = [];
    for (const [col, label] of Object.entries(metrics)) {
      const stat = stats[col];
      if (!stat || record[col] === '' || !Number.isFinite(Number(record[col]))) continue;
      const value = Number(record[col]);
      const deviation = stat.mad > 0
        ? Math.abs(value - stat.med) / stat.mad
        : (stat.med !== 0 && Math.abs(value - stat.med) > Math.abs(stat.med) * 0.3 ? Infinity : 0);
      if (deviation > threshold) {
        flags.push({ metric: col, label, value, median: stat.med, deviation: deviation === Infinity ? 'flat-series' : Math.round(deviation * 10) / 10 });
      }
    }
    if (flags.length) anomalies.push({ day: record.day, flags });
  }
  const text = anomalies.length
    ? anomalies.map((a) => `⚠ ${a.day}: ${a.flags.map((f) => `${f.label}=${f.value} (trung vị ${f.median})`).join('; ')}`).join('\n')
    : 'Không có ngày bất thường trong sổ.';
  return { anomalies, text };
}


// Chuỗi ngày xấu liên tiếp (vòng 18): một ngày tụt là nhiễu, ba
// ngày liên tiếp là hệ thống. Đếm streak kết thúc ở ngày cuối sổ:
// EXP/giờ dưới 80% trung vị, có chạm tay, tự hồi phục <100%.
export function detectStreaks(csv, { delimiter = ',' } = {}) {
  const rows = parseCsvRows(csv, delimiter);
  if (rows.length < 2) return { streaks: {}, warnings: [], text: 'Sổ trống — chưa có chuỗi ngày.' };
  const header = rows[0].map((h) => h.trim());
  const records = rows.slice(1)
    .map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r.day ?? '').trim()))
    .sort((a, b) => String(a.day).localeCompare(String(b.day)));
  const numOf = (r, col) => (r[col] !== '' && r[col] !== undefined && Number.isFinite(Number(r[col])) ? Number(r[col]) : null);
  const expValues = records.map((r) => numOf(r, 'exp_per_hour')).filter((v) => v !== null).sort((a, b) => a - b);
  const expMedian = expValues.length
    ? expValues[Math.floor(expValues.length / 2)] : null;
  const streak = (predicate) => {
    let count = 0;
    for (let i = records.length - 1; i >= 0; i -= 1) {
      if (!predicate(records[i])) break;
      count += 1;
    }
    return count;
  };
  const streaks = {
    lowExp: expMedian ? streak((r) => { const v = numOf(r, 'exp_per_hour'); return v !== null && v < expMedian * 0.8; }) : 0,
    humanTouch: streak((r) => (numOf(r, 'human_touches') ?? 0) > 0),
    imperfectRecovery: streak((r) => { const v = numOf(r, 'auto_rate_pct'); return v !== null && v < 100; }),
    clean: streak((r) => (numOf(r, 'human_touches') ?? 0) === 0
      && (numOf(r, 'auto_rate_pct') === null || numOf(r, 'auto_rate_pct') === 100)),
  };
  const warnings = [];
  if (streaks.lowExp >= 3) warnings.push(`EXP/giờ dưới 80% trung vị ${streaks.lowExp} ngày liên tiếp — kiểm tra train/event chiếm giờ.`);
  if (streaks.humanTouch >= 3) warnings.push(`Có chạm tay ${streaks.humanTouch} ngày liên tiếp — tự chủ đang giảm.`);
  if (streaks.imperfectRecovery >= 3) warnings.push(`Tự hồi phục chưa trọn ${streaks.imperfectRecovery} ngày liên tiếp — soi incident unresolved.`);
  const text = [
    `Chuỗi ngày tới ${records[records.length - 1].day}: EXP thấp ${streaks.lowExp} · chạm tay ${streaks.humanTouch} · hồi phục chưa trọn ${streaks.imperfectRecovery} · sạch ${streaks.clean}.`,
    ...(warnings.length ? warnings.map((w) => `⚠ ${w}`) : []),
  ].join('\n');
  return { streaks, warnings, text };
}


// Điểm sức khoẻ bot (vòng 20): một con số 0-100 tổng hợp tự hồi
// phục 30 + chạm tay 25 + ổn định EXP 20 + coverage 15 + không
// chuỗi xấu 10, từ trung vị/streak sổ CSV. Brief tuần in điểm này
// ở verdict để liếc một giây biết tuần tốt hay xấu.
export const DEFAULT_HEALTH_WEIGHTS = { recovery: 30, touches: 25, expStability: 20, coverage: 15, streaks: 10 };

export function healthScore(csv, { delimiter = ',', weights = DEFAULT_HEALTH_WEIGHTS } = {}) {
  const w = { ...DEFAULT_HEALTH_WEIGHTS, ...weights };
  const totalWeight = Object.values(w).reduce((a, b) => a + b, 0) || 100;
  const trend = summarizeDailyCsv(csv, { windowDays: 7, delimiter });
  if (!trend.days) return { score: null, grade: 'chưa rõ', parts: {}, text: 'Sức khoẻ bot: chưa rõ (sổ trống).' };
  const streaks = detectStreaks(csv, { delimiter }).streaks;
  const m = trend.medians;
  const recovery = m.autoRatePct === null ? w.recovery / 2 : w.recovery * m.autoRatePct / 100;
  const touches = m.humanTouchesPerDay === null ? w.touches / 2
    : Math.max(0, w.touches - m.humanTouchesPerDay * (w.touches / 3));
  const expStability = trend.latest.expPerHour !== null && m.expPerHour > 0
    ? w.expStability * Math.min(1, trend.latest.expPerHour / m.expPerHour) : w.expStability / 2;
  const coverage = m.coverage === null ? w.coverage / 2 : w.coverage * m.coverage / 100;
  const streakPenalty = Math.min(w.streaks,
    (streaks.lowExp >= 3 ? w.streaks * 0.4 : 0) + (streaks.humanTouch >= 3 ? w.streaks * 0.3 : 0)
    + (streaks.imperfectRecovery >= 3 ? w.streaks * 0.3 : 0));
  const rawParts = { recovery, touches, expStability, coverage, streaks: w.streaks - streakPenalty };
  const parts = Object.fromEntries(Object.entries(rawParts)
    .map(([k, v]) => [k, Math.round(v * 100 / totalWeight)]));
  const score = Math.round(Object.values(rawParts).reduce((a, b) => a + b, 0) * 100 / totalWeight);
  const grade = score >= 85 ? 'tốt' : score >= 65 ? 'khá' : score >= 45 ? 'yếu' : 'xấu';
  return { score, grade, parts, text: `Sức khoẻ bot: ${score}/100 (${grade}).` };
}


// Brief dạng máy đọc (vòng 21): cùng nội dung brief tuần nhưng
// JSON phẳng cho dashboard/làn khác tiêu thụ, version hoá để đổi
// schema không vỡ consumer. Chỉ số chưa rõ là null.
export function buildBriefJson({ csv = '', snapshot = null, powerTarget = null, now = Date.now(), delimiter = ',', weights, thresholds, anomalyThreshold, adaptiveThresholds, plannerSamples = null, liveDebt = [], context = null } = {}) {
  const brief = buildWeeklyBrief({ csv, snapshot, powerTarget, now, delimiter, weights, thresholds, anomalyThreshold, adaptiveThresholds, liveDebt });
  return {
    version: 1,
    generatedAt: new Date(now).toISOString(),
    health: brief.health.score === null ? null
      : { score: brief.health.score, grade: brief.health.grade, parts: brief.health.parts },
    verdict: brief.verdict,
    healthDelta: brief.healthDelta.delta === null ? null : {
      delta: brief.healthDelta.delta,
      previousScore: brief.healthDelta.previous.score,
      partDeltas: brief.healthDelta.partDeltas,
      driver: brief.healthDelta.driver,
    },
    days: brief.trend.days,
    latestDay: brief.trend.latest?.day ?? null,
    medians: brief.trend.medians,
    latest: brief.trend.latest,
    warnings: brief.trend.warnings,
    anomalies: brief.anomaly.anomalies,
    streaks: brief.streaks.streaks,
    attendance: brief.attendance,
    planner: plannerSamples ? plannerScorecard(plannerSamples) : null,
    liveDebt: brief.liveDebt,
    liveDebtSummary: brief.liveDebtSummary,
    context: context ? contextSnapshot(context) : null,
    forecast: {
      confidence: brief.forecast.confidence,
      nextLevel: brief.forecast.nextLevel,
      powerGoal: brief.forecast.powerGoal,
    },
  };
}


// So sức khoẻ tuần này với tuần trước (vòng 22): cắt sổ thành hai
// cửa sổ 7 ngày kề nhau, chấm healthScore từng cửa sổ, delta từng
// thành phần và nguyên nhân chính (thành phần đổi nhiều nhất).
export function healthDelta(csv, { delimiter = ',' } = {}) {
  const rows = parseCsvRows(csv, delimiter);
  if (rows.length < 3) {
    return { current: null, previous: null, delta: null, partDeltas: {}, driver: null, text: 'Sổ dưới 2 ngày — chưa so được tuần.' };
  }
  const header = rows[0];
  const dayIdx = header.findIndex((h) => h.trim() === 'day');
  const records = rows.slice(1)
    .filter((cells) => /^\d{4}-\d{2}-\d{2}$/.test(String(cells[dayIdx] ?? '').trim()))
    .sort((a, b) => String(a[dayIdx]).localeCompare(String(b[dayIdx])));
  const toCsv = (slice) => [header, ...slice]
    .map((cells) => cells.map((c) => (/["\n]/.test(c) || c.includes(delimiter) ? `"${c.replace(/"/g, '""')}"` : c)).join(delimiter))
    .join('\n');
  const currentRows = records.slice(-7);
  const previousRows = records.slice(-14, -7);
  const current = healthScore(toCsv(currentRows), { delimiter });
  if (!previousRows.length) {
    return { current, previous: null, delta: null, partDeltas: {}, driver: null, text: `Sức khoẻ tuần này ${current.score}/100 — chưa có tuần trước để so.` };
  }
  const previous = healthScore(toCsv(previousRows), { delimiter });
  const labels = { recovery: 'tự hồi phục', touches: 'chạm tay', expStability: 'ổn định EXP', coverage: 'coverage', streaks: 'chuỗi xấu' };
  const partDeltas = {};
  for (const key of Object.keys(labels)) {
    partDeltas[key] = (current.parts[key] ?? 0) - (previous.parts[key] ?? 0);
  }
  const driverKey = Object.entries(partDeltas)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const delta = current.score - previous.score;
  const driver = driverKey && driverKey[1] !== 0
    ? { part: driverKey[0], label: labels[driverKey[0]], delta: driverKey[1] } : null;
  const sign = (v) => (v > 0 ? `+${v}` : `${v}`);
  const text = `Sức khoẻ ${previous.score} → ${current.score} (${sign(delta)}) so tuần trước`
    + (driver ? `, nguyên nhân chính: ${driver.label} ${sign(driver.delta)}.` : ', không thành phần nào đổi.');
  return { current, previous, delta, partDeltas, driver, text };
}


// Ngưỡng thích nghi từ chính dữ liệu (vòng 28, không chấp kiến +
// vô thường): độ biến động thật của chuỗi quyết định ngưỡng cảnh
// báo, thay vì số cố định. dropPct = k * MAD/trung vị của
// EXP/giờ, kẹp [min, max]; chuỗi phẳng/thiếu mẫu quay về mặc định.
export function suggestThresholds(csv, { delimiter = ',', k = 3, min = 0.05, max = 0.5 } = {}) {
  const values = parseDailyRecords(csv, delimiter)
    .map((r) => csvNum(r, 'exp_per_hour'))
    .filter((v) => v !== null && v > 0);
  if (values.length < 4) {
    return { ...DEFAULT_TREND_THRESHOLDS, basis: 'default', samples: values.length };
  }
  const med = medianOf(values);
  const mad = medianOf(values.map((v) => Math.abs(v - med)));
  const relMad = med > 0 ? mad / med : 0;
  const dropPct = Math.min(max, Math.max(min, k * relMad));
  return {
    ...DEFAULT_TREND_THRESHOLDS,
    dropPct: Math.round(dropPct * 1000) / 1000,
    basis: relMad === 0 ? 'flat-clamped-min' : 'mad',
    samples: values.length,
    medianExpPerHour: med,
    relMad: Math.round(relMad * 1000) / 1000,
  };
}


// Chuyên cần từ sổ CSV: ngày có mẫu / tổng ngày trong khoảng sổ,
// chuỗi ngày có mặt liên tiếp dài nhất + hiện tại. Client không có
// signDay/loginDay sẵn (checkDayTimer + notify 5854 là cơ chế điểm
// danh), nên đo từ độ phủ sổ là trung thực nhất.
export function attendanceRate(csv, { delimiter = ',' } = {}) {
  const records = parseDailyRecords(csv, delimiter);
  if (!records.length) return { daysPresent: 0, spanDays: 0, ratePct: null, longestStreak: 0, currentStreak: 0, missingDays: [] };
  const present = new Set(records.map((r) => r.day));
  const start = Date.parse(`${records[0].day}T00:00:00Z`);
  const end = Date.parse(`${records[records.length - 1].day}T00:00:00Z`);
  const spanDays = Math.round((end - start) / 86400000) + 1;
  const missingDays = [];
  let longestStreak = 0; let streak = 0;
  for (let i = 0; i < spanDays; i += 1) {
    const day = new Date(start + i * 86400000).toISOString().slice(0, 10);
    if (present.has(day)) { streak += 1; longestStreak = Math.max(longestStreak, streak); }
    else { missingDays.push(day); streak = 0; }
  }
  return {
    daysPresent: present.size,
    spanDays,
    ratePct: Math.round((present.size / spanDays) * 1000) / 10,
    longestStreak,
    currentStreak: streak,
    missingDays: missingDays.slice(0, 31),
  };
}


// Bảng điểm planner (lệnh Abigail 2026-12-21: bật planner làn 21
// live): đo kế hoạch vs thực tế từ mẫu kết quả server/console —
// mẫu hiệu dụng, sai số thời lượng MAE (phút), EV đúng hạn, tỉ lệ
// hoàn thành. Cổng live: >=20 mẫu hiệu dụng, >=10 mẫu sai số,
// MAE <=5 phút, EV dương. Chỉ đo, không ra lệnh xếp việc.
export function plannerScorecard(samples = [], { now = Date.now(), halfLifeDays = 14 } = {}) {
  const rows = (Array.isArray(samples) ? samples : []).filter((x) => x && typeof x === 'object');
  const effective = rows.filter((x) => x.confirmed === true);
  const errors = effective
    .map((x) => {
      const planned = Number(x.plannedMinutes); const actual = Number(x.actualMinutes);
      return Number.isFinite(planned) && Number.isFinite(actual) ? Math.abs(actual - planned) : null;
    })
    .filter((v) => v !== null);
  const maeMinutes = errors.length
    ? Math.round((errors.reduce((a, b) => a + b, 0) / errors.length) * 10) / 10 : null;
  // MAE EWMA α=0.35 như làn 21/3: mẫu gần nặng hơn, cổng xét cả
  // MAE thường lẫn EWMA để sai số gần đây xấu không bị trung bình che.
  const maeEwmaMinutes = errors.length
    ? Math.round(errors.reduce((acc, e, i) => (i === 0 ? e : acc + 0.35 * (e - acc)), 0) * 100) / 100 : null;
  const evOnTime = effective.reduce((sum, x) => sum + (x.onTime === true && Number.isFinite(Number(x.ev)) ? Number(x.ev) : 0), 0);
  const completed = effective.filter((x) => x.completed === true).length;
  const gate = {
    effectiveSamples: effective.length,
    errorSamples: errors.length,
    maeMinutes,
    maeEwmaMinutes,
    evOnTime,
    completionRatePct: effective.length ? Math.round((completed / effective.length) * 1000) / 10 : null,
    evPerHour: (() => {
      const minutes = effective.reduce((sum, x) => sum + (Number.isFinite(Number(x.actualMinutes)) && x.actualMinutes !== undefined ? Number(x.actualMinutes) : 0), 0);
      return minutes > 0 ? Math.round((evOnTime / (minutes / 60)) * 10) / 10 : null;
    })(),
  };
  // Mẫu cũ mất giá trị: trọng số 0.5^(tuổiNgày/14) như làn 21 —
  // cổng xét mẫu hiệu dụng đã suy giảm, không thổi phồng mẫu cũ.
  gate.weightedEffective = Math.round(effective.reduce((sum, x) => {
    const at = Number(x.at);
    if (!Number.isFinite(at)) return sum + 1;
    const ageDays = Math.max(0, (now - at) / 86400000);
    return sum + Math.pow(0.5, ageDays / halfLifeDays);
  }, 0) * 100) / 100;
  gate.liveReady = gate.weightedEffective >= 20 && gate.errorSamples >= 10
    && maeMinutes !== null && maeMinutes <= 5 && maeEwmaMinutes !== null && maeEwmaMinutes <= 5 && evOnTime > 0;
  gate.missing = [
    gate.weightedEffective < 20 ? `thiếu ${Math.ceil(20 - gate.weightedEffective)} mẫu hiệu dụng (đã suy giảm tuổi)` : '',
    gate.errorSamples < 10 ? `thiếu ${10 - gate.errorSamples} mẫu sai số` : '',
    maeMinutes === null || maeMinutes > 5 ? `MAE ${maeMinutes ?? 'chưa rõ'} > 5 phút` : '',
    maeEwmaMinutes === null || maeEwmaMinutes > 5 ? `MAE EWMA ${maeEwmaMinutes ?? 'chưa rõ'} > 5 phút` : '',
    evOnTime <= 0 ? 'EV đúng hạn chưa dương' : '',
  ].filter(Boolean);
  return gate;
}


// Mẫu planner từ nhật ký quyết định: chỉ outcome server-confirmed
// mới thành mẫu hiệu dụng; planned/actual/ev/onTime lấy từ
// context/outcome nếu có số thật, thiếu thì để trống cho cổng tự
// tính thiếu — không bịa mẫu.
export function plannerSamplesFromDecisions(events = []) {
  return (Array.isArray(events) ? events : [])
    .filter((e) => e && e.kind === 'decision')
    .map((e) => ({
      confirmed: e.outcome?.confirmed === true,
      plannedMinutes: Number.isFinite(Number(e.context?.plannedMinutes)) && e.context?.plannedMinutes !== undefined
        ? Number(e.context.plannedMinutes) : undefined,
      actualMinutes: Number.isFinite(Number(e.outcome?.actualMinutes)) && e.outcome?.actualMinutes !== undefined
        ? Number(e.outcome.actualMinutes) : undefined,
      ev: Number.isFinite(Number(e.outcome?.reward)) && e.outcome?.reward !== undefined
        ? Number(e.outcome.reward) : undefined,
      onTime: e.outcome?.onTime === true,
      completed: e.outcome?.completed === true || e.outcome?.result === 'completed',
      at: Number.isFinite(Number(e.at)) && e.at !== undefined ? Number(e.at) : undefined,
      arm: e.arm ?? null,
      domain: e.domain ?? null,
    }));
}


// Verdict planner một dòng cho báo cáo/làn chính: sẵn sàng live hay
// còn thiếu gì, kèm số đo chính. Không thổi phồng.
export function plannerVerdict(samples = [], options = {}) {
  const card = plannerScorecard(samples, options);
  const head = card.liveReady ? 'Planner sẵn sàng live' : 'Planner chưa qua cổng live';
  const detail = `mẫu hiệu dụng ${card.weightedEffective}/20, sai số ${card.errorSamples}/10, `
    + `MAE ${card.maeMinutes ?? 'chưa rõ'}p (EWMA ${card.maeEwmaMinutes ?? 'chưa rõ'}p), EV đúng hạn ${card.evOnTime}`;
  const byDomain = plannerByDomain(samples, options);
  const weakest = Object.entries(byDomain)
    .filter(([, d]) => d.maeEwmaMinutes !== null)
    .sort((a, b) => b[1].maeEwmaMinutes - a[1].maeEwmaMinutes)[0];
  const hint = weakest && weakest[1].maeEwmaMinutes > 5
    ? ` Domain yếu nhất: ${weakest[0]} (MAE EWMA ${weakest[1].maeEwmaMinutes}p).` : '';
  return {
    ...card,
    byDomain,
    weakestDomain: weakest ? weakest[0] : null,
    text: (card.liveReady ? `${head}: ${detail}.` : `${head}: ${detail}; còn thiếu: ${card.missing.join('; ')}.`) + hint,
  };
}


// Bảng điểm planner theo domain: domain nào đang kéo MAE/EV xuống
// để bộ não biết học thêm ở đâu, thay vì một số tổng che hết.
export function plannerByDomain(samples = [], options = {}) {
  const groups = {};
  for (const sample of (Array.isArray(samples) ? samples : [])) {
    const key = sample?.domain || 'unknown';
    (groups[key] ??= []).push(sample);
  }
  const out = {};
  for (const [domain, rows] of Object.entries(groups)) {
    const card = plannerScorecard(rows, options);
    out[domain] = {
      effectiveSamples: card.effectiveSamples,
      weightedEffective: card.weightedEffective,
      maeMinutes: card.maeMinutes,
      maeEwmaMinutes: card.maeEwmaMinutes,
      evOnTime: card.evOnTime,
      completionRatePct: card.completionRatePct,
    };
  }
  return out;
}


// Tình huống lạ (Abigail 2026-12-21): boss pha khiên làm một arm
// kéo dài gấp nhiều lần kế hoạch — MAE tổng xấu nhưng không biết
// arm nào. plannerOutliers chỉ mặt arm có sai số >3× trung vị
// (và >5 phút) để học riêng, không loại mẫu khỏi cổng.
export function plannerOutliers(samples = []) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((x) => x && x.confirmed === true
      && Number.isFinite(Number(x.plannedMinutes)) && x.plannedMinutes !== undefined
      && Number.isFinite(Number(x.actualMinutes)) && x.actualMinutes !== undefined)
    .map((x) => ({ ...x, errorMinutes: Math.abs(Number(x.actualMinutes) - Number(x.plannedMinutes)) }));
  if (!rows.length) return { medianError: null, outliers: [] };
  const medianError = medianOf(rows.map((r) => r.errorMinutes));
  const threshold = Math.max(5, medianError * 3);
  return {
    medianError,
    threshold,
    outliers: rows.filter((r) => r.errorMinutes > threshold)
      .map((r) => ({
        arm: r.arm ?? null, domain: r.domain ?? null,
        plannedMinutes: Number(r.plannedMinutes), actualMinutes: Number(r.actualMinutes),
        errorMinutes: r.errorMinutes,
      }))
      .sort((a, b) => b.errorMinutes - a.errorMinutes),
  };
}


// Tình huống event chồng nhau: hai mẫu planner chồng cửa sổ thời
// gian (at + actualMinutes) nghĩa là bot không thể làm cả hai —
// EV cộng dồn sẽ thổi phồng. Đếm cặp chồng để cổng/báo cáo biết.
export function plannerOverlaps(samples = []) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((x) => x && x.confirmed === true && Number.isFinite(Number(x.at)) && x.at !== undefined
      && Number.isFinite(Number(x.actualMinutes)) && x.actualMinutes !== undefined)
    .map((x) => ({ arm: x.arm ?? null, start: Number(x.at), end: Number(x.at) + Number(x.actualMinutes) * 60000 }))
    .sort((a, b) => a.start - b.start);
  const pairs = [];
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length && rows[j].start < rows[i].end; j += 1) {
      pairs.push({ a: rows[i].arm, b: rows[j].arm, overlapMinutes: Math.round((rows[i].end - rows[j].start) / 6000) / 10 });
    }
  }
  return { pairs, count: pairs.length };
}


// Tình huống popup lạ chặn daily: incident reason tự do làm báo cáo
// không tách được popup/túi/chết/mất mạng/kẹt map. Phân loại reason
// về nhóm cố định để xu hướng nguyên nhân đọc được.
export function incidentCategories(events = []) {
  const rules = [
    ['popup', /popup|modal|dialog|confirm/i],
    ['bag', /bag|inventory|full/i],
    ['dead', /dead|death|revive/i],
    ['disconnect', /disconnect|reconnect|offline|network/i],
    ['map', /map|scene|stuck|freeze|stall/i],
    ['spend', /spend|halt/i],
  ];
  const out = {};
  for (const event of (Array.isArray(events) ? events : [])) {
    if (!event || event.kind !== 'incident') continue;
    const reason = String(event.reason ?? '');
    const category = rules.find(([, re]) => re.test(reason))?.[0] ?? 'other';
    out[category] = (out[category] ?? 0) + 1;
  }
  return out;
}


// Tình huống client thêm field mới chưa biết: liệt kê field số lạ
// xuất hiện trong snapshot để làn học tiếp, không âm thầm bỏ qua.
const KNOWN_SNAPSHOT_FIELDS = new Set([
  'at', 'level', 'exp', 'expNeed', 'power', 'fight', 'baseFight', 'pkFight', 'fightOld',
  'eraLevel', 'eraNum', 'resources', 'lag', 'build', 'map', 'sceneId', 'curSceneId',
  'hp', 'maxHp', 'isDead', 'occ', 'serverId', 'zoneId', 'vipLevel', 'curSvipLv',
  'contri', 'attrs', 'items', 'ranks', 'systems', 'mailPending', 'hasEml', 'bagFull', 'isFull',
]);
export function unknownSnapshotFields(snapshots = []) {
  const counts = {};
  for (const snap of (Array.isArray(snapshots) ? snapshots : [])) {
    if (!snap || typeof snap !== 'object') continue;
    for (const [key, value] of Object.entries(snap)) {
      if (KNOWN_SNAPSHOT_FIELDS.has(key)) continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return Object.entries(counts).map(([field, count]) => ({ field, count }))
    .sort((a, b) => b.count - a.count || a.field.localeCompare(b.field)).slice(0, 32);
}

// Context 7 lớp dùng chung planner+panel (Abigail 2026-12-22 15:16 VN):
// nhân vật/map/thời gian/việc còn lại/acc phụ/rủi ro/học. Chỉ chuẩn hoá+đo
// thiếu, không ra lệnh xếp việc (làn 21 xếp), không bịa giá trị thiếu.
export const CONTEXT_LAYERS = ['character', 'map', 'time', 'remainingWork', 'party', 'risk', 'learning'];
const CONTEXT_FIELDS = {
  character: ['level', 'power', 'hpPct', 'bagFree', 'knb'],
  map: ['mapId', 'mapType', 'lease'],
  time: ['serverTime', 'nextResetAt', 'nextEventAt'],
  remainingWork: ['items'],
  party: ['mainOnline', 'altOnline'],
  risk: ['spendHalt', 'noTouch'],
  learning: ['confirmed', 'failed'],
};
function ctxNum(v) { return typeof v === 'number' && Number.isFinite(v) ? v : null; }
export function contextSnapshot(input = {}, { now = Date.now(), staleMs = 60000, expectedBuild = null } = {}) {
  const raw = input && typeof input === 'object' ? input : {};
  const safe = (obj, key) => { try { return obj?.[key]; } catch { return undefined; } };
  const src = { capturedAt: safe(raw, 'capturedAt'), build: safe(raw, 'build') };
  const character = safe(raw, 'character') ?? {};
  const map = safe(raw, 'map') ?? {};
  const time = safe(raw, 'time') ?? {};
  const rawWork = safe(raw, 'remainingWork');
  const work = Array.isArray(rawWork) ? rawWork.slice(0, 64) : null;
  const party = safe(raw, 'party') ?? {};
  const risk = safe(raw, 'risk') ?? {};
  const learning = safe(raw, 'learning') ?? {};
  const snapshot = {
    character: { level: ctxNum(safe(character, 'level')), power: ctxNum(safe(character, 'power')),
      hpPct: ctxNum(safe(character, 'hpPct')), bagFree: ctxNum(safe(character, 'bagFree')), knb: ctxNum(safe(character, 'knb')) },
    map: { mapId: ctxNum(safe(map, 'mapId') ?? safe(map, 'curSceneId')), mapType: typeof safe(map, 'mapType') === 'string' && safe(map, 'mapType').trim() ? safe(map, 'mapType').trim().slice(0, 64) : null,
      lease: typeof safe(map, 'lease') === 'string' && safe(map, 'lease').trim() ? safe(map, 'lease').trim().slice(0, 64) : null },
    time: { serverTime: ctxNum(safe(time, 'serverTime')), nextResetAt: ctxNum(safe(time, 'nextResetAt')), nextEventAt: ctxNum(safe(time, 'nextEventAt')) },
    remainingWork: work === null ? null : [...new Map(work.map((w) => ({
      label: typeof safe(w, 'label') === 'string' ? safe(w, 'label').trim().slice(0, 120) : '', rank: (() => { const r = ctxNum(safe(w, 'rank')); return r !== null && r >= 0 ? r : null; })(),
      attemptsLeft: ctxNum(safe(w, 'attemptsLeft')), reason: typeof safe(w, 'reason') === 'string' && safe(w, 'reason').trim() ? safe(w, 'reason').trim().slice(0, 120) : null,
    })).filter((w) => w.label && !(w.attemptsLeft !== null && w.attemptsLeft <= 0)).map((w) => [w.label, w])).values()].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)),
    party: { mainOnline: typeof safe(party, 'mainOnline') === 'boolean' ? safe(party, 'mainOnline') : null,
      altOnline: typeof safe(party, 'altOnline') === 'boolean' ? safe(party, 'altOnline') : null },
    risk: { spendHalt: typeof safe(risk, 'spendHalt') === 'boolean' ? safe(risk, 'spendHalt') : null,
      noTouch: Array.isArray(safe(risk, 'noTouch')) ? safe(risk, 'noTouch').slice(0, 16).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 64)) : null },
    learning: { confirmed: ctxNum(safe(learning, 'confirmed')), failed: ctxNum(safe(learning, 'failed')) },
  };
  const missing = [];
  for (const layer of CONTEXT_LAYERS) {
    for (const field of CONTEXT_FIELDS[layer]) {
      const value = field === 'items' ? snapshot.remainingWork : snapshot[layer]?.[field];
      if (value === null || value === undefined) missing.push(`${layer}.${field}`);
    }
  }
  const total = Object.values(CONTEXT_FIELDS).flat().length;
  const capturedAt = ctxNum(src.capturedAt);
  const ageMs = capturedAt === null ? null : Math.max(0, now - capturedAt);
  const result = { snapshot, missing, completenessPct: Math.round(((total - missing.length) / total) * 100),
    capturedAt, ageMs, stale: ageMs === null ? null : ageMs > staleMs,
    build: typeof src.build === 'string' && src.build.trim() ? src.build.trim().slice(0, 32) : null,
    buildMismatch: expectedBuild && typeof src.build === 'string' && src.build.trim() ? src.build.trim() !== expectedBuild : null,
    beforeReset: capturedAt === null ? null : gameDayStart(capturedAt) !== gameDayStart(now) };
  const reasons = [];
  if (result.stale) reasons.push('stale');
  if (result.buildMismatch) reasons.push('build-mismatch');
  if (result.beforeReset) reasons.push('before-reset');
  if (missing.length) reasons.push('missing');
  result.trust = reasons.length ? 'thấp' : 'cao';
  result.trustReasons = reasons;
  return result;
}
export function contextReport(input = {}) {
  const { snapshot, missing, completenessPct, stale, ageMs } = contextSnapshot(input);
  const work = snapshot.remainingWork;
  const lines = [
    `Context ${completenessPct}% đủ (${missing.length} thiếu)`,
    work === null ? 'Việc còn lại: chưa rõ (thiếu remainingWork)' : work.length === 0 ? 'Việc còn lại: hết việc (rỗng, đã biết)' : `Việc còn lại: ${work.length}`,
    missing.length ? `Thiếu: ${missing.join(', ')}` : 'Không thiếu context.',
    stale === null ? 'Độ tươi: chưa rõ (thiếu capturedAt)' : stale ? `Độ tươi: CŨ ${Math.round(ageMs / 1000)}s` : 'Độ tươi: mới',
  ];
  return lines.join('\n');
}

// Quiz bank: chỉ đáp án server-confirmed mới tính; chưa nối file
// auto-save là nợ live, không coi là đã sao lưu.
export function quizBankReport({ confirmed = null, fileConnected = null, fileCount = null } = {}) {
  const cRaw = ctxNum(confirmed);
  const fcRaw = ctxNum(fileCount);
  const c = cRaw !== null && cRaw >= 0 ? cRaw : null;
  const fc = fcRaw !== null && fcRaw >= 0 ? fcRaw : null;
  const debt = fileConnected === true && fc !== null && c !== null && fc >= c ? null
    : { label: 'quiz bank auto-save file', status: 'local' };
  return { confirmed: c, fileConnected: typeof fileConnected === 'boolean' ? fileConnected : null,
    fileCount: fc, gap: c !== null && fc !== null ? Math.max(0, c - fc) : null, backedUp: debt === null, liveDebt: debt };
}

// CLI: node prototype/lane17-data/event-adapters.mjs <file.json>
// Đọc JSON {snapshots, events} và in báo cáo pipeline đầy đủ.
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const file = process.argv[2];
  if (file === '--integration-pack') {
    console.log(JSON.stringify(buildIntegrationPack(), null, 2));
  } else if (file) {
    const { readFileSync } = await import('node:fs');
    const input = JSON.parse(readFileSync(file, 'utf8'));
    console.log(reportFromRaw(input).report);
  }
}
