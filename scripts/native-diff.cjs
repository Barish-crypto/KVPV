#!/usr/bin/env node
/* Làn 16 KVPV — diff bundle client game với hook native của bot.
 *
 * Mục đích: khi game update (đổi tên biến obfuscate / cấu trúc namespace),
 * biết ngay đường native nào của bot gãy, gãy bao nhiêu lượt gọi, và anchor
 * đọc được nào còn sống để adapter bám vào — thay vì chờ bot chết live.
 *
 * Dùng:
 *   node scripts/native-diff.cjs <bundleMoi> [bundleCu] [--json] [--fail-on-missing]
 *
 * - Quét esm/modules/*.mjs lấy mọi đường native (_Ba|_C|_ft|_v|_j).*
 *   (cùng regex với pin test native-hooks-manifest).
 * - Đường "gãy" = có segment không còn xuất hiện trong bundle mới dưới dạng
 *   property (.seg), chuỗi ("seg") hay định danh. Segment còn xuất hiện ở
 *   chỗ khác không chứng minh đường còn đúng — chỉ là sàng lọc lớp đầu;
 *   lớp hai là shape-check runtime trong 00-native-adapter.
 * - Có bundle cũ: báo segment bot dùng bị mất / segment obfuscate mới xuất
 *   hiện (ứng viên đổi tên, CHƯA chứng minh — phải đối chiếu anchor/prototype).
 * - Anchor: tên đọc được (actorId, curSceneId, openByActionId...) sống qua
 *   các vòng obfuscate; mất anchor = đổi cấu trúc thật, không chỉ đổi tên.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ANCHORS = ['actorId', 'isDead', 'selectTar', 'curSceneId', 'intoSce',
  'isInMission', 'openByActionId', 'isOpened', 'selectSkill', 'skills',
  'cooldowns', 'rqEtScene', 'swpCpy', 'window_WinMgr', 'Laya',
  // Anchor của các đường nóng kế tiếp (đo bundle client 2026-12-20):
  // _C._Mn._Cn.currentID, _Ba._Co._Mo.ins.curLv/curWare,
  // _Ba._Ic._aQ.ins.getItemCountById, _C._Ba.instance.getRole/getRoles.
  'currentID', 'curLv', 'curWare', 'getItemCountById', 'getItemsByBagType',
  'getRole', 'getRoles', 'getConfigVersion'];
// Contract segment trần: không có root namespace nên quét đường không thấy,
// nhưng bot chạm trực tiếp (selector _rtt/_wet, selector nội bộ _f7t).
const BARE_CONTRACTS = ['_rtt', '_wet', '_f7t'];
const OBFUSCATED = /^_[A-Za-z0-9$]{1,5}$/;

function scanBotPaths(modulesDir) {
  const counts = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\b(_Ba|_C|_ft|_v|_j)((?:\??\._[A-Za-z0-9_$]+)+)/g)) {
      const p = m[1] + m[2].replaceAll('?.', '.');
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
  }
  return counts;
}

// Contract opcode/event-id: bot gửi trực tiếp 7 opcode literal và nghe
// 16 event id số (đo 2026-12-20); phần còn lại đi qua method native.
// Opcode mất khỏi bundle = đường gửi gãy thật; event id mất = listener
// không bao giờ nổ. Cả hai ổn định hơn tên obfuscate nhưng vẫn phải diff.
function scanBotContracts(modulesDir) {
  const opcodes = new Map(), eventIds = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\.send\(\s*["']([A-Za-z0-9]{4})["']/g))
      opcodes.set(m[1], (opcodes.get(m[1]) ?? 0) + 1);
    for (const m of src.matchAll(/\.(?:on|off|event)\(\s*([0-9]{4})\b/g))
      eventIds.set(m[1], (eventIds.get(m[1]) ?? 0) + 1);
  }
  const panelIds = new Map();
  for (const name of fs.readdirSync(modulesDir).filter(n => n.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(modulesDir, name), 'utf8');
    for (const m of src.matchAll(/\.(?:open|openByActionId|isOpened|close|getPanelById)\(\s*([0-9]{2,4})\b/g))
      panelIds.set(m[1], (panelIds.get(m[1]) ?? 0) + 1);
  }
  return { opcodes, eventIds, panelIds };
}

function contractPresence(text, contracts) {
  const missingOpcodes = [...contracts.opcodes.keys()].filter(o => !text.includes(o));
  const presentEvents = new Set();
  if (contracts.eventIds.size) {
    const re = new RegExp(`\\b(${[...contracts.eventIds.keys()].join('|')})\\b`, 'g');
    for (const m of text.matchAll(re)) presentEvents.add(m[1]);
  }
  const missingEventIds = [...contracts.eventIds.keys()].filter(e => !presentEvents.has(e));
  const presentPanels = new Set();
  if (contracts.panelIds?.size) {
    const re = new RegExp(`\\b(${[...contracts.panelIds.keys()].join('|')})\\b`, 'g');
    for (const m of text.matchAll(re)) presentPanels.add(m[1]);
  }
  const missingPanelIds = [...(contracts.panelIds?.keys() ?? [])].filter(e => !presentPanels.has(e));
  return { missingOpcodes, missingEventIds, missingPanelIds };
}

function indexBundle(text) {
  const props = new Set();
  const freq = new Map();
  for (const m of text.matchAll(/\.([A-Za-z_$][\w$]*)/g)) {
    props.add(m[1]);
    freq.set(m[1], (freq.get(m[1]) ?? 0) + 1);
  }
  for (const m of text.matchAll(/"([A-Za-z_$][\w$]*)"/g)) props.add(m[1]);
  for (const m of text.matchAll(/\[["']([A-Za-z_$][\w$]*)["']\]/g)) props.add(m[1]);
  // Root namespace đứng đầu biểu thức, không có dấu chấm trước.
  for (const m of text.matchAll(/\b(_Ba|_C|_ft|_v|_j)\b/g)) props.add(m[1]);
  const anchors = Object.fromEntries(ANCHORS.map(a => [a, 0]));
  for (const m of text.matchAll(new RegExp(`\\b(${ANCHORS.join('|')})\\b`, 'g')))
    anchors[m[1]]++;
  const bare = {};
  for (const b of BARE_CONTRACTS)
    bare[b] = (text.match(new RegExp(`\\${b}\\b`, 'g')) || []).length;
  return { props, freq, anchors, bare, bytes: Buffer.byteLength(text) };
}

function analyze(newText, oldText, botPaths, contracts) {
  const nw = indexBundle(newText);
  const broken = [];
  let totalRefs = 0;
  for (const [p, refs] of botPaths) {
    totalRefs += refs;
    const missing = p.split('.').filter(s => !nw.props.has(s));
    if (missing.length) broken.push({ path: p, refs, missing });
  }
  broken.sort((a, b) => b.refs - a.refs);
  const top = [...botPaths].sort((a, b) => b[1] - a[1]).slice(0, 40)
    .map(([p, refs]) => ({ path: p, refs, literalInNew: newText.includes(p) }));
  const report = {
    botPaths: botPaths.size,
    botRefs: totalRefs,
    newBytes: nw.bytes,
    brokenPaths: broken.length,
    brokenRefs: broken.reduce((a, b) => a + b.refs, 0),
    broken,
    anchorsNew: nw.anchors,
    bareNew: nw.bare,
    topHooks: top,
  };
  if (contracts) {
    const now = contractPresence(newText, contracts);
    report.contracts = {
      opcodes: contracts.opcodes.size, eventIds: contracts.eventIds.size,
      panelIds: contracts.panelIds?.size ?? 0,
      missingOpcodes: now.missingOpcodes, missingEventIds: now.missingEventIds,
      missingPanelIds: now.missingPanelIds,
    };
    if (oldText != null) {
      const before = contractPresence(oldText, contracts);
      report.contracts.lostOpcodes = now.missingOpcodes.filter(o => !before.missingOpcodes.includes(o));
      report.contracts.lostEventIds = now.missingEventIds.filter(e => !before.missingEventIds.includes(e));
      report.contracts.lostPanelIds = now.missingPanelIds.filter(e => !before.missingPanelIds.includes(e));
    }
  }
  if (oldText != null) {
    const old = indexBundle(oldText);
    const segRefs = new Map();
    for (const [p, refs] of botPaths)
      for (const s of p.split('.')) segRefs.set(s, (segRefs.get(s) ?? 0) + refs);
    report.oldBytes = old.bytes;
    report.lostBotSegments = [...segRefs]
      .filter(([s]) => old.props.has(s) && !nw.props.has(s))
      .map(([segment, refs]) => ({ segment, refs }))
      .sort((a, b) => b.refs - a.refs);
    report.gainedObfuscated = [...nw.props]
      .filter(s => !old.props.has(s) && OBFUSCATED.test(s))
      .map(s => ({ segment: s, freq: nw.freq.get(s) ?? 0 }))
      .sort((a, b) => b.freq - a.freq).slice(0, 30);
    report.anchorsOld = old.anchors;
    report.lostAnchors = ANCHORS.filter(a => old.anchors[a] > 0 && nw.anchors[a] === 0);
    report.bareOld = old.bare;
    report.lostBare = BARE_CONTRACTS.filter(b => old.bare[b] > 0 && nw.bare[b] === 0);
    // Chứng minh ứng viên đổi tên bằng ngữ cảnh cấu trúc + anchor:
    // segment mới thật sự thay segment cũ sẽ đứng cùng vị trí trong đường
    // (segment trước/sau như cũ, vd _rJ._Qq9.ins thay _rJ._O$.ins) và
    // cạnh anchor đọc được mà segment cũ từng đứng cạnh trong bundle cũ.
    // Decoy tần suất cao ở chỗ khác thua cả hai tiêu chí.
    if (report.lostBotSegments.length && report.gainedObfuscated.length) {
      const esc = t => t.replace(/[$]/g, '\\$');
      const count = (text, re) => (text.match(re) || []).length;
      const anchorWindows = (text, anchors) => {
        const windows = [];
        for (const a of anchors) {
          let i = -1, n = 0;
          while ((i = text.indexOf(a, i + 1)) >= 0 && n < 100) {
            windows.push(text.slice(Math.max(0, i - 160), i + 160));
            n++;
          }
        }
        return windows.join('\n');
      };
      report.renameCandidates = report.lostBotSegments.map(l => {
        // Anchor từng đứng cạnh segment cũ trong bundle cũ.
        const oldHay = anchorWindows(oldText, [l.segment]);
        const affinity = ANCHORS.filter(a => oldHay.includes(a));
        const newHay = anchorWindows(newText, affinity.length ? affinity : ANCHORS);
        // Segment trước/sau segment cũ trong đường bot + bundle cũ.
        const preds = new Set(), succs = new Set(['ins', 'inst', 'instance']);
        for (const [path] of botPaths) {
          const parts = path.split('.'), at = parts.indexOf(l.segment);
          if (at > 0) preds.add(parts[at - 1]);
          if (at >= 0 && at < parts.length - 1) succs.add(parts[at + 1]);
        }
        const candidates = report.gainedObfuscated.map(g => {
          let context = 0;
          for (const pre of preds)
            context += 3 * count(newText, new RegExp(`\\.${esc(pre)}\\.${esc(g.segment)}\\b`, 'g'));
          for (const suc of succs)
            context += count(newText, new RegExp(`\\.${esc(g.segment)}\\.${esc(suc)}\\b`, 'g'));
          return {
            segment: g.segment, freq: g.freq, context,
            cooccur: count(newHay, new RegExp(`\\${esc(g.segment)}\\b`, 'g')),
          };
        }).filter(g => g.context > 0 || g.cooccur > 0)
          .sort((x, y) => y.context - x.context || y.cooccur - x.cooccur || y.freq - x.freq)
          .slice(0, 5);
        return { lost: l.segment, refs: l.refs, affinity, candidates };
      });
    }
  }
  return report;
}

function main(argv) {
  const args = argv.filter(a => !a.startsWith('--'));
  const json = argv.includes('--json');
  const failOnMissing = argv.includes('--fail-on-missing');
  if (!args[0]) {
    console.error('Dùng: node scripts/native-diff.cjs <bundleMoi> [bundleCu] [--json] [--fail-on-missing]');
    return 2;
  }
  const modulesDir = path.join(__dirname, '..', 'esm', 'modules');
  const botPaths = scanBotPaths(modulesDir);
  const newText = fs.readFileSync(args[0], 'utf8');
  const oldText = args[1] ? fs.readFileSync(args[1], 'utf8') : null;
  const report = analyze(newText, oldText, botPaths, scanBotContracts(modulesDir));
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Bot: ${report.botPaths} đường native, ${report.botRefs} lượt gọi. Bundle mới ${report.newBytes} byte.`);
    console.log(`Gãy (segment biến mất): ${report.brokenPaths} đường / ${report.brokenRefs} lượt gọi.`);
    for (const b of report.broken.slice(0, 30))
      console.log(`  ${b.refs}\t${b.path}\tmất: ${b.missing.join(',')}`);
    if (report.contracts)
      console.log(`Contract opcode/event: ${report.contracts.opcodes} opcode, ${report.contracts.eventIds} event id; ` +
        `mất opcode [${report.contracts.missingOpcodes.join(',')}] event [${report.contracts.missingEventIds.join(',')}] panel [${report.contracts.missingPanelIds.join(',')}]`);
    const deadAnchors = ANCHORS.filter(a => report.anchorsNew[a] === 0);
    console.log(`Anchor đọc được còn sống: ${ANCHORS.length - deadAnchors.length}/${ANCHORS.length}` +
      (deadAnchors.length ? ` — mất: ${deadAnchors.join(', ')}` : ''));
    if (report.lostBotSegments) {
      console.log(`Segment bot dùng bị mất so với bundle cũ: ${report.lostBotSegments.length}`);
      for (const s of report.lostBotSegments.slice(0, 30))
        console.log(`  ${s.refs}\t${s.segment}`);
      console.log('Ứng viên đổi tên (segment obfuscate mới, chưa chứng minh): ' +
        report.gainedObfuscated.slice(0, 15).map(g => `${g.segment}(${g.freq})`).join(' '));
      if (report.lostAnchors.length)
        console.log(`Anchor mất hẳn (đổi cấu trúc thật): ${report.lostAnchors.join(', ')}`);
      if (report.lostBare?.length)
        console.log(`Contract segment trần mất: ${report.lostBare.join(', ')} (adapter che _rtt bằng accessor skills)`);
      for (const r of report.renameCandidates ?? [])
        console.log(`Ứng viên thay ${r.lost} (${r.refs} lượt) theo đồng xuất hiện anchor: ` +
          r.candidates.map(c => `${c.segment}(ngữ cảnh ${c.context}, đồng ${c.cooccur}, tần ${c.freq})`).join(' '));
    }
  }
  return failOnMissing && (report.brokenPaths > 0 || report.contracts?.missingOpcodes.length) ? 1 : 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { scanBotPaths, scanBotContracts, contractPresence, indexBundle, analyze, ANCHORS, BARE_CONTRACTS };
