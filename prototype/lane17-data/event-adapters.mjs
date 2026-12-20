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

import { comparePeriods, LEARNING_DOMAINS, summarizeProgress } from './progress-ledger.mjs';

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
    .filter((s) => Number.isFinite(Number(s?.at ?? Date.parse(s?.at))))
    .map((s) => ({ ...s, at: Number(s.at) || Date.parse(s.at) }))
    .sort((a, b) => a.at - b.at);
  const events = (Array.isArray(input?.events) ? input.events : [])
    .filter((e) => Number.isFinite(Number(e?.at)))
    .sort((a, b) => Number(a.at) - Number(b.at));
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
