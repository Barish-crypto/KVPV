'use strict';

// Nightly TQ-only desktop profile. Run with --night at 22:00 and --restore
// at 05:00. Reads/writes the full saved profile through the already installed
// KVPV_DESKTOP_CONTROL so no editor/native host profile is touched.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const CDP = process.env.KVPV_CDP || 'http://127.0.0.1:9222';

// Never trust webSocketDebuggerUrl from /json/list blindly (port squatting).
function isLocalCdpWs(u){try{const x=new URL(u);const port=Number(new URL(CDP).port||9222);
  return x.protocol==='ws:'&&(x.hostname==='127.0.0.1'||x.hostname==='localhost')&&Number(x.port)===port&&x.pathname.startsWith('/devtools/page/');}catch(_){return false;}}
const { gameURL } = require('../live/core.cjs');
const ARG = process.argv[2];
const MODE = ARG === '--restore' ? 'restore' : ARG === '--plan' ? 'plan' : 'night';
const OUT = path.resolve(__dirname, '..', '.workbuddy-ai', 'output');

// Event / PvP / daily reward / red-dot navigation only. Core, TQ, movement,
// companion and desktop-control modules stay on so tự vượt keeps running.
const OFF_MODULES = [
  '05-event-manager.js', '62-event-priority.js', '24-summon-boss.js',
  '25-rune-boss.js', '85-le-hoi-khu-thu-boss.js', '86-xianfu-tasks.js',
  '89-free-daily-sign.js', '57-free-daily-bag.js', '99-z-pb-boss-daily.js',
  '20-daily-trial.js', '58-idle-daily.js', '31-map-task-radar.js',
  '29-quest-goals.js', '44-red-navigator.js',
  '75-pvp-luofeng.js', '76-trutien-pvp.js', '77-strongest-team-pvp.js',
  '78-tula-pvp.js', '80-tienma-quyetchien-pvp.js', '81-tranh-ba-tu-phuong-pvp.js'
];

let seq = 0;
function open(ws) {
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
}
function evaluate(ws, expression, contextId) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error('CDP evaluate timeout')); }, 10000);
    const onMessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      cleanup();
      if (message.error) return reject(new Error(message.error.message || 'CDP error'));
      if (message.result?.exceptionDetails) {
        const detail = message.result.exceptionDetails;
        return reject(new Error(detail.exception?.description || detail.text || 'evaluate exception'));
      }
      resolve(message.result?.result?.value);
    };
    function cleanup() { clearTimeout(timer); ws.removeEventListener('message', onMessage); }
    ws.addEventListener('message', onMessage);
    const params = { expression, returnByValue: true };
    if (Number.isInteger(contextId)) params.contextId = contextId;
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params }));
  });
}
async function gameContexts(ws) {
  const contexts = [];
  const onMessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.executionContextCreated') contexts.push(message.params.context);
  };
  ws.addEventListener('message', onMessage);
  ws.send(JSON.stringify({ id: ++seq, method: 'Runtime.enable', params: {} }));
  await new Promise(resolve => setTimeout(resolve, 1800));
  ws.removeEventListener('message', onMessage);
  const found = [];
  for (const context of contexts) {
    try {
      const raw = await evaluate(ws,
        'JSON.stringify({actor:String(window.__KVPV_OWN_ACTOR_ID||""),control:!!window.KVPV_DESKTOP_CONTROL})',
        context.id);
      const info = JSON.parse(raw || '{}');
      if (info.actor && info.control) found.push({ contextId: context.id, actor: info.actor });
    } catch (_) {}
  }
  return found;
}
function revision(profile) {
  const body = { ...profile };
  delete body.revision;
  return crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 32);
}
function nightProfile(desired) {
  const profile = JSON.parse(JSON.stringify(desired));
  const modules = { ...(profile.modules || {}) };
  const changed = [];
  for (const key of OFF_MODULES) {
    if (Object.prototype.hasOwnProperty.call(modules, key) && modules[key] === true) {
      modules[key] = false;
      changed.push(key);
    }
  }
  profile.modules = modules;
  if (profile.redDots && typeof profile.redDots === 'object') {
    profile.redDots = { groups: {}, ids: {} };
  }
  profile.stageAuto = true;
  profile.revision = revision(profile);
  return { profile, changed };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const targets = (await (await fetch(CDP + '/json/list')).json())
    .filter(target => target.type === 'page' && gameURL(target.url) && isLocalCdpWs(target.webSocketDebuggerUrl));
  if (!targets.length) throw new Error('no game tab on ' + CDP);
  const results = [];
  for (const target of targets) {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await open(ws);
    try {
      for (const game of await gameContexts(ws)) {
        const raw = await evaluate(ws,
          'JSON.stringify(window.KVPV_DESKTOP_CONTROL._handoff().desired||null)', game.contextId);
        const desired = JSON.parse(raw || 'null');
        if (!desired || String(desired.actor) !== game.actor) continue;
        const file = path.join(OUT, 'night-tq-profile-' + game.actor + '.json');
        if (MODE === 'plan') {
          const built = nightProfile(desired);
          results.push({ actor: game.actor, mode: 'plan', revision: built.profile.revision,
            changed: built.changed, stageAuto: true, redDots: built.profile.redDots });
          continue;
        }
        let payload, changed = [];
        if (MODE === 'night') {
          fs.writeFileSync(file, JSON.stringify(desired, null, 2));
          const built = nightProfile(desired);
          payload = built.profile; changed = built.changed;
        } else {
          if (!fs.existsSync(file)) { results.push({ actor: game.actor, skipped: 'no_saved_profile' }); continue; }
          payload = JSON.parse(fs.readFileSync(file, 'utf8'));
        }
        const applied = await evaluate(ws,
          'JSON.stringify((()=>{const p=' + JSON.stringify(payload) +
          ';const ok=window.KVPV_DESKTOP_CONTROL.receive([p]);const s=window.KVPV_DESKTOP_CONTROL.status();' +
          'return {ok,reason:s.reason,applied:s.applied,requested:s.requested,stageAuto:s.stageAuto};})())',
          game.contextId);
        results.push({ actor: game.actor, mode: MODE, changed, applied: JSON.parse(applied || '{}') });
      }
    } finally { ws.close(); }
  }
  console.log(JSON.stringify(results, null, 2));
  if (!results.length) process.exitCode = 1;
}
main().catch(error => { console.error(String(error?.stack || error)); process.exitCode = 1; });
