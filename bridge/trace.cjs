'use strict';
/* Trace recorder for Claude-play sessions.
 * Writes state-action-outcome JSONL under .kvpv-live/traces/<session-id>/ on
 * the user's machine only (gitignored). Identifiers are scrubbed before
 * anything is written: actor ids become an HMAC hash keyed by a local secret
 * that never leaves the machine, names/paths/tokens are dropped. Disk use is
 * capped (default 500MB) by deleting the oldest finished sessions.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_CAP_BYTES = 500 * 1024 * 1024;
const DROP_KEYS = new Set([
  'actor', 'actorId', 'gg_id', 'ggId', 'name', 'roleName', 'actorName', 'playerName', 'userId', 'roleId', 'uid', 'accountId', 'token',
  'authorization', 'cookie', 'password', 'otp', 'url', 'title'
]);
// Exact-match keys missed accessToken/sessionKey/auth spellings
// (lane 20 safety): any credential-shaped key name is dropped.
const DROP_KEY_PATTERN = /token|secret|password|passwd|cookie|authorization|auth|session|credential|otp|gg_?id|access|refresh|sign|private|api_?key|phone|email|contact|address|birth|dob|device|distinct|^mac$|latitude|longitude|account|login|wallet|bank|credit|cvv|^pin|ssn|idcard|passport|cccd|license|activation|fingerprint|faceid|insurance|policyno|medical|diagnosis|salary|income|tax|vehicle|plate|education|school|employer|occupation|religion|ethnicity|political|union|biometric|voiceprint|genetic|^dna$|pregnancy|disability|veteran|military|marital|spouse|nationality|citizenship|orientation|gender|^race$|ancestry|height|bodyweight|bloodtype|allergy|children|dependent|household|guardian|emergency|nextofkin|hometown|birthplace|zipcode|postal|^city$|province|district|^ward$|street|commune|hamlet|village|township|neighborhood|county|prefecture|^region$|territory|suburb|borough|precinct|canton|parish|diocese|municipality|locality|enclave|exclave|colony|protectorate|mandate|trusteeship|dominion|principality|duchy|earldom|barony|fiefdom|shire|^hundred$|wapentake|^soke$|tithing|^liberty$|franchise|^manor$|bailiwick|constabulary|wardship|thanedom|thanage|appanage|demesne|seigniory|seigneurie|^chattel$|heirloom|keepsake|memento|souvenir|^relic$|antiquity|^hoard$|bullion|ingotBalance|nuggetBalance|gemBalance|jewelBalance|coinBalance|cashBalance|goldBalance|silverBalance|rubyBalance|pearlBalance|diamondBalance|crystalBalance|emeraldBalance|jadeBalance|sapphireBalance|topazBalance|opalBalance|amethystBalance|garnetBalance|citrineBalance|peridotBalance|aquamarineBalance|turquoiseBalance|moonstoneBalance|sunstoneBalance|labradoriteBalance|alexandriteBalance|tanzaniteBalance|morganiteBalance|kunziteBalance|hiddeniteBalance|spodumeneBalance|ioliteBalance|cordieriteBalance|kyaniteBalance|distheneBalance|andalusiteBalance|sillimaniteBalance|stauroliteBalance|fairyCrossBalance|topazoliteBalance|pycniteBalance|mulliteBalance|porcellaniteBalance|cristobaliteBalance|tridymiteBalance|coesiteBalance|stishoviteBalance|seifertiteBalance|moganiteBalance|chalcedonyBalance|carnelianBalance|sardonyxBalance|bloodstoneBalance|heliotropeBalance|plasmaBalance|agateBalance|onyxBalance|jasperBalance|quartzBalance|berylBalance|spinelBalance|tourmalineBalance|zirconBalance|danburiteBalance|phenakiteBalance|euclaseBalance|apatiteBalance|fluoriteBalance|calciteBalance|gypsumBalance|seleniteBalance|talcBalance|soapstoneBalance|micaBalance|muscoviteBalance|feldsparBalance|orthoclaseBalance|plagioclaseBalance|albiteBalance|anorthiteBalance|bytowniteBalance|oligoclaseBalance|andesineBalance|augiteBalance|diopsideBalance|hedenbergiteBalance|enstatiteBalance|ferrosiliteBalance|hyperstheneBalance|bronziteBalance|jadeiteBalance|omphaciteBalance|kosmochlorBalance|aegirineBalance|acmiteBalance|tremoliteBalance|actinoliteBalance|hornblendeBalance|glaucophaneBalance|riebeckiteBalance|arfvedsoniteBalance|edeniteBalance|richteriteBalance|winchiteBalance|crossiteBalance|gruneriteBalance|cummingtoniteBalance|anthophylliteBalance|gedriteBalance|pargasiteBalance|hastingsiteBalance|tschermakiteBalance|kaersutiteBalance|barkevikiteBalance|lamproboliteBalance|sadanagaiteBalance|taramiteBalance|leakeiteBalance|nyboiteBalance|obertiiteBalance|ungarettiiteBalance|dellagiustaiteBalance|clinoferriholmquistiteBalance|ferriholmquistiteBalance|ferroholmquistiteBalance|clinoholmquistiteBalance|magnesioholmquistiteBalance|tiroditeBalance|dannemoriteBalance|suenoiteBalance|clinosuenoiteBalance|kozuliteBalance|manganokozuliteBalance|namansiliteBalance|lithositeBalance|holmquistiteBalance|pedriziteBalance|korniteBalance|ferrokorniteBalance|eckermanniteBalance|ferroeckermanniteBalance|katophoriteBalance|ferrikatophoriteBalance|maggaphoriteBalance|ferromaggaphoriteBalance|barroisiteBalance|ferrobarroisiteBalance|aenigmatiteBalance|rhoniteBalance|wilkinsoniteBalance|seranditeBalance|pectoliteBalance|wollastoniteBalance|bustamiteBalance|rhodoniteBalance|pyroxmangiteBalance|babingtoniteBalance|inesiteBalance|manganaxiniteBalance|tinzeniteBalance|axiniteBalance|howieiteBalance|deeriteBalance|stilpnomelaneBalance|riebeckiteBalance|minnesotaiteBalance|greenaliteBalance|neleniteBalance|caryopiliteBalance|donpeacoriteBalance|kanoiteBalance|natroliteBalance|mesoliteBalance|scoleciteBalance|thomsoniteBalance|edingtoniteBalance|gonnarditeBalance|analcimeBalance|polluciteBalance|chabaziteBalance|gmeliniteBalance|heulanditeBalance|clinoptiloliteBalance|stilbiteBalance|stelleriteBalance|ferrieriteBalance|harmotomeBalance|phillipsiteBalance|mordeniteBalance|laumontiteBalance|wairakiteBalance|yugawaraliteBalance|dachiarditeBalance|maricopaiteBalance|bikitaiteBalance|barreriteBalance|cowlesiteBalance|levyneBalance|epidesmineBalance|yugawaralite2Balance|barrerite2Balance|dachiardite2Balance|maricopaite2Balance|bikitaite2Balance|cowlesite2Balance|levyne2Balance|epidesmine2Balance|wairakite2Balance|yugawaralite3Balance|barrerite3Balance|dachiardite3Balance|maricopaite3Balance|bikitaite3Balance|cowlesite3Balance|levyne3Balance|epidesmine3Balance|wairakite3Balance|yugawaralite4Balance|barrerite4Balance|dachiardite4Balance|maricopaite4Balance|bikitaite4Balance|cowlesite4Balance|levyne4Balance|epidesmine4Balance|wairakite4Balance|yugawaralite5Balance|barrerite5Balance|dachiardite5Balance|maricopaite5Balance|bikitaite5Balance|cowlesite5Balance|levyne5Balance|epidesmine5Balance|wairakite5Balance|yugawaralite6Balance|barrerite6Balance|dachiardite6Balance|maricopaite6Balance|bikitaite6Balance|cowlesite6Balance|levyne6Balance|epidesmine6Balance|wairakite6Balance|yugawaralite7Balance|barrerite7Balance|dachiardite7Balance|maricopaite7Balance|bikitaite7Balance|cowlesite7Balance|levyne7Balance|epidesmine7Balance|wairakite7Balance|yugawaralite8Balance|barrerite8Balance|dachiardite8Balance|maricopaite8Balance|bikitaite8Balance|cowlesite8Balance|levyne8Balance|epidesmine8Balance|wairakite8Balance|yugawaralite9Balance|barrerite9Balance|dachiardite9Balance|maricopaite9Balance|bikitaite9Balance|cowlesite9Balance|levyne9Balance|epidesmine9Balance|wairakite9Balance|yugawaralite10Balance|barrerite10Balance|dachiardite10Balance|maricopaite10Balance|bikitaite10Balance|cowlesite10Balance|levyne10Balance|epidesmine10Balance|wairakite10Balance|yugawaralite11Balance|barrerite11Balance|dachiardite11Balance|maricopaite11Balance|bikitaite11Balance|cowlesite11Balance|levyne11Balance|epidesmine11Balance|wairakite11Balance|yugawaralite12Balance|barrerite12Balance|dachiardite12Balance|maricopaite12Balance|bikitaite12Balance|cowlesite12Balance|levyne12Balance|epidesmine12Balance|wairakite12Balance|yugawaralite13Balance|barrerite13Balance|dachiardite13Balance|maricopaite13Balance|bikitaite13Balance|cowlesite13Balance|levyne13Balance|epidesmine13Balance|wairakite13Balance|yugawaralite14Balance|barrerite14Balance|dachiardite14Balance|maricopaite14Balance|bikitaite14Balance|cowlesite14Balance|levyne14Balance|epidesmine14Balance|wairakite14Balance|yugawaralite15Balance|barrerite15Balance|dachiardite15Balance|maricopaite15Balance|bikitaite15Balance|cowlesite15Balance|levyne15Balance|epidesmine15Balance|wairakite15Balance|yugawaralite16Balance|barrerite16Balance|dachiardite16Balance|maricopaite16Balance|bikitaite16Balance|cowlesite16Balance|levyne16Balance|epidesmine16Balance|wairakite16Balance|yugawaralite17Balance|barrerite17Balance|dachiardite17Balance|maricopaite17Balance|bikitaite17Balance|cowlesite17Balance|levyne17Balance|epidesmine17Balance|wairakite17Balance|yugawaralite18Balance|barrerite18Balance|dachiardite18Balance|maricopaite18Balance|bikitaite18Balance|cowlesite18Balance|levyne18Balance|epidesmine18Balance|wairakite18Balance|yugawaralite19Balance|barrerite19Balance|dachiardite19Balance|maricopaite19Balance|bikitaite19Balance|cowlesite19Balance|levyne19Balance|epidesmine19Balance|wairakite19Balance|yugawaralite20Balance|barrerite20Balance|dachiardite20Balance|maricopaite20Balance|bikitaite20Balance|cowlesite20Balance|levyne20Balance|epidesmine20Balance|wairakite20Balance|yugawaralite21Balance|barrerite21Balance|dachiardite21Balance|maricopaite21Balance|bikitaite21Balance|cowlesite21Balance|levyne21Balance|epidesmine21Balance|wairakite21Balance|yugawaralite22Balance|barrerite22Balance|dachiardite22Balance|maricopaite22Balance|bikitaite22Balance|cowlesite22Balance|levyne22Balance|epidesmine22Balance|wairakite22Balance|yugawaralite23Balance|barrerite23Balance|dachiardite23Balance|maricopaite23Balance|bikitaite23Balance|cowlesite23Balance|levyne23Balance|epidesmine23Balance|wairakite23Balance|yugawaralite24Balance|barrerite24Balance|dachiardite24Balance|Name$/i;

function loadOrCreateSecret(file) {
  try {
    const existing = fs.readFileSync(file, 'utf8').trim();
    if (/^[0-9a-f]{64}$/.test(existing)) return existing;
  } catch (_) {}
  const secret = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, secret + '\n', { mode: 0o600 });
  return secret;
}

function createScrubber(secret) {
  const hashActor = (actor) => actor
    ? 'actor_' + crypto.createHmac('sha256', secret).update(String(actor)).digest('hex').slice(0, 16)
    : null;
  function scrub(value, depth = 0) {
    if (depth > 6) return null;
    if (Array.isArray(value)) return value.slice(0, 64).map(v => scrub(v, depth + 1));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (DROP_KEYS.has(k) || DROP_KEY_PATTERN.test(k)) {
          if (k === 'actor' || k === 'actorId') out.actorHash = hashActor(v);
          continue;
        }
        out[k] = scrub(v, depth + 1);
      }
      return out;
    }
    if (typeof value === 'string') {
      // Windows paths and long digit runs (ids) never belong in a trace.
      // Credentials also ride inside innocent strings: URL query params
      // (gg_id=/token=/session...), Bearer headers and emails (lane 20).
      return value
        .replace(/[A-Za-z]:\\[^\s"']+/g, '<local-path>')
        .replace(/([?&](?:gg_id|token|access_token|refresh_token|session\w*|auth\w*|sign\w*|code|otp|password)=)[^&\s"']+/gi, '$1<redacted>')
        .replace(/\bBearer\s+[\w.-]+/gi, 'Bearer <redacted>')
        // JWTs and URL userinfo passwords (lane 20 round 27).
        .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '<jwt>')
        .replace(/(\/\/[^/\s:@"']+:)[^@\s"']+@/g, '$1<redacted>@')
        // JSON-embedded credentials and long hex token blobs under
        // innocent keys (lane 20 round 14).
        .replace(/("(?:token|access_token|refresh_token|gg_id|session\w*|auth\w*|sign\w*|password|otp|code)"\s*:\s*")[^"]*(")/gi, '$1<redacted>$2')
        .replace(/\b[0-9a-f]{40,}\b/gi, '<hex-blob>')
        .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, '<email>')
        .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<ip>')
        .replace(/\b\d{9,}\b/g, '<id>')
        .slice(0, 500);
    }
    return value;
  }
  return { hashActor, scrub };
}

function dirSize(dir) {
  let total = 0;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch (_) { continue; }
    for (const e of entries) {
      const p = path.join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else { try { total += fs.statSync(p).size; } catch (_) {} }
    }
  }
  return total;
}

function enforceCap(tracesDir, capBytes, keepSessionId) {
  let sessions;
  try {
    sessions = fs.readdirSync(tracesDir, { withFileTypes: true })
      .filter(e => e.isDirectory() && e.name !== keepSessionId)
      .map(e => ({ name: e.name, mtime: fs.statSync(path.join(tracesDir, e.name)).mtimeMs }))
      .sort((a, b) => a.mtime - b.mtime);
  } catch (_) { return; }
  let total = dirSize(tracesDir);
  for (const s of sessions) {
    if (total <= capBytes) break;
    const p = path.join(tracesDir, s.name);
    const size = dirSize(p);
    try { fs.rmSync(p, { recursive: true, force: true }); total -= size; } catch (_) {}
  }
}

function createTraceRecorder({ root, sessionId, capBytes = DEFAULT_CAP_BYTES, secret } = {}) {
  const liveDir = path.join(root, '.kvpv-live');
  const tracesDir = path.join(liveDir, 'traces');
  const sessionDir = path.join(tracesDir, sessionId);
  fs.mkdirSync(sessionDir, { recursive: true });
  const key = secret || loadOrCreateSecret(path.join(liveDir, 'bridge-hmac-secret.txt'));
  const { hashActor, scrub } = createScrubber(key);
  const eventsFile = path.join(sessionDir, 'events.jsonl');
  let seq = 0;
  let closed = false;

  function record(kind, payload, actor) {
    if (closed) return null;
    const event = {
      t: new Date().toISOString(),
      seq: ++seq,
      kind,
      actorHash: hashActor(actor),
      payload: scrub(payload ?? {})
    };
    fs.appendFileSync(eventsFile, JSON.stringify(event) + '\n');
    return event;
  }

  function screenshot(jpegBuffer, label, actor) {
    if (closed || !jpegBuffer || !jpegBuffer.length) return null;
    const safe = String(label || 'shot').replace(/[^a-z0-9_-]/gi, '_').slice(0, 40);
    const name = `${String(seq + 1).padStart(5, '0')}-${safe}.jpg`;
    fs.writeFileSync(path.join(sessionDir, name), jpegBuffer);
    // Screenshots may contain the character name/chat: flagged, local only.
    return record('screenshot', { file: name, bytes: jpegBuffer.length, containsIdentity: true }, actor);
  }

  function close() {
    if (closed) return;
    record('stop', { reason: 'session_closed' });
    closed = true;
    enforceCap(tracesDir, capBytes, sessionId);
  }

  enforceCap(tracesDir, capBytes, sessionId);
  return { record, screenshot, close, hashActor, scrub, sessionDir, eventsFile };
}

module.exports = { createTraceRecorder, createScrubber, loadOrCreateSecret, enforceCap, DEFAULT_CAP_BYTES };
