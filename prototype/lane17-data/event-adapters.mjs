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
      { now: Math.min(now, bucket.startAt + 86400000) },
    );
    if (bucket.snapshots.length) opening = bucket.snapshots[bucket.snapshots.length - 1];
    return {
      day: dayKey(bucket.startAt, tzOffsetMinutes),
      startAt: bucket.startAt,
      endAt: bucket.startAt + 86400000,
      snapshotCount: bucket.snapshots.length,
      eventCount: bucket.events.length,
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
  const header = [
    `Nguồn đã gom: ${Object.entries(collected).map(([k, v]) => `${k}=${v}`).join(' · ')}`
    + ` · tổng event sau khử trùng ${events.length}.`,
    ...(sourceErrors.length ? [`⚠ Nguồn lỗi (báo cáo thiếu phần này): ${sourceErrors.join('; ')}`] : []),
  ].join('\n');
  return { ...result, collected, sourceErrors, events, report: `${header}\n${result.report}` };
}

// Gói bàn giao tích hợp (vòng 9): schema + ví dụ chạy thật để làn
// tích hợp nối runtime mà không phải đọc lại toàn bộ prototype.
// Ví dụ được sinh bằng chính collectAndReport nên không lệch code;
// pin test chạy lại ví dụ và đối chiếu số đếm.
export const INTEGRATION_VERSION = 1;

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
      collected: '{freezeHeal,spendHalt,ops,life,net,reloads} số event từng nguồn',
      sourceErrors: 'nguồn hỏng (báo cáo vẫn chạy với nguồn còn lại)',
      events: 'event đã khử trùng, sắp theo thời gian',
      report: 'text báo cáo đầy đủ sẵn sàng gửi',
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
