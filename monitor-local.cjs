'use strict';
const http = require('http');

const PORT = Number(process.env.PORT || 3939);
const CDP_PORT = Number(process.env.CDP_PORT || 9222);

const EVAL_EXPR = `(()=>{const W=window,s=fn=>{try{return fn();}catch(_){return null;}};const actorObj=s(()=>W._Ba?._rJ?._O$?.ins);const actor=String(actorObj?.actorId??'');if(!actor||actor==='undefined')return null;const name=String(actorObj?.name??actorObj?.roleName??'');const loaded=!!W.KVPV_V1;const scope=s(()=>W.KVPV_FAR_SCOPE?.status?.())||{};const tqFocus=s(()=>W.KVPV_TQ_FOCUS?.status?.())||{};const tq=s(()=>W.KVPV_TQ_AUTO_CONTROL?.status?.())||{};const th=s(()=>W.KVPV_TH300?.status?.(false))||{};const daily=s(()=>W.KVPV_DAILY?.quickState?.())||{};const beast=s(()=>W.KVPV_BEAST_ISLAND?.status?.())||{};const summon=s(()=>W.KVPV_SUMMON_BOSS?.status?.())||{};const rune=s(()=>W.KVPV_RUNE_BOSS?.status?.())||{};const ll=s(()=>W.KVPV_LINHLUNG_TH?.status?.())||{};const rd=s(()=>W.KVPV_RED_DOT_MODULE?.status?.())||{};const qg=s(()=>W.KVPV_QUEST_GOALS?.status?.())||{};const csb=s(()=>W.KVPV_CAST_STALL_BOT?.status?.());return {actor,name,loaded,map:String(scope.kind||'OUTSIDE')+(scope.current?' #'+scope.current:''),nightTqOnly:tqFocus.nightWindow===true,modules:[{k:'Thiên Quan',on:tq.requested===true||tq.running===true||tq.enabled===true,r:String(tq.autoVuot?.lastReason||tq.reason||'')},{k:'Combat TH300',on:W.KVPV_TH300_RUNNING===true||th.running===true,r:String(th.blockedBy||th.reason||'')},{k:'Daily (05-17h)',on:daily.running===true,r:String(daily.job||daily.reason||'')},{k:'Thần Thú Đảo',on:beast.enabled===true&&beast.reason!=='night_tq_only',r:String(beast.reason||beast.phase||'')},{k:'Boss Triệu Hồi',on:summon.enabled===true&&summon.reason!=='night_tq_only',r:String(summon.reason||'')},{k:'Boss Phù Văn',on:rune.enabled===true&&!tqFocus.blocked?.phuVan,r:String(rune.reason||'')},{k:'Linh Lung',on:ll.enabled===true&&!tqFocus.blocked?.linhLung,r:String(ll.reason||'')},{k:'Chấm Đỏ',on:rd.enabled===true&&rd.reason!=='night_tq_only',r:String(rd.reason||'')},{k:'Mục tiêu NV',on:qg.enabled===true&&qg.reason!=='night_tq_only',r:String(qg.reason||'')},{k:'Cast Stall Bot',on:!!csb&&csb.enabled!==false,r:csb?'recover:'+(csb.recoveries??0):''}]};})()`;

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 2000 }, res => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('CDP timeout')); });
  });
}

function evalInTab(wsUrl) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => { if (!settled) { settled = true; try { ws.close(); } catch (_) {} resolve(val); } };
    const timer = setTimeout(() => done(null), 2000);
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const contexts = [];
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', ev => {
      let msg; try { msg = JSON.parse(String(ev.data)); } catch (_) { return; }
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id); pending.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message || 'CDP error')); else p.res(msg.result);
      } else if (msg.method === 'Runtime.executionContextCreated' && msg.params?.context) {
        contexts.push(msg.params.context);
      }
    });
    ws.addEventListener('error', () => { clearTimeout(timer); done(null); });
    ws.addEventListener('open', async () => {
      try {
        await send('Runtime.enable');
        await new Promise(r => setTimeout(r, 150));
        for (const ctx of contexts) {
          try {
            const out = await send('Runtime.evaluate', {
              contextId: ctx.id,
              expression: EVAL_EXPR,
              returnByValue: true
            });
            if (out?.result?.value?.actor) {
              clearTimeout(timer);
              done(out.result.value);
              return;
            }
          } catch (_) {}
        }
      } catch (_) {}
      clearTimeout(timer);
      done(null);
    });
  });
}

async function pollCharacters() {
  try {
    const targets = await fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pages = (Array.isArray(targets) ? targets : []).filter(t => t.type === 'page' && t.webSocketDebuggerUrl);
    const results = await Promise.all(pages.map(async p => {
      const info = await evalInTab(p.webSocketDebuggerUrl);
      return info ? { title: p.title || '', url: p.url || '', ...info } : null;
    }));
    return { ok: true, cdpPort: CDP_PORT, at: Date.now(), rows: results.filter(Boolean) };
  } catch (e) {
    return { ok: false, cdpPort: CDP_PORT, at: Date.now(), error: `Không kết nối được Edge CDP cổng ${CDP_PORT} (${e.message})`, rows: [] };
  }
}

const HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>KVPV Module Monitor (Local)</title>
<style>
body{margin:0;padding:20px;font:14px/1.5 system-ui,sans-serif;background:#0f172a;color:#e2e8f0}
h1{margin:0 0 6px;font-size:20px}
.sub{color:#94a3b8;font-size:13px;margin-bottom:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:14px}
.card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px 14px}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:650}
.map{font-size:12px;color:#7dd3fc;font-weight:500}
table{width:100%;border-collapse:collapse;font-size:13px}
td{padding:4px 6px;border-top:1px solid #334155}
.pill{display:inline-block;padding:1px 8px;border-radius:99px;font-size:11px;font-weight:700}
.on{background:#14532d;color:#86efac}
.off{background:#4c1d24;color:#fda4af}
.reason{color:#94a3b8;font-size:12px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.err{background:#3b1d24;border:1px solid #7f1d1d;color:#fecaca;padding:12px;border-radius:8px}
</style></head><body>
<h1>Bảng theo dõi module theo nhân vật (Local)</h1>
<div id="meta" class="sub">Đang kết nối…</div>
<div id="root" class="grid"></div>
<script>
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function refresh(){
  try{
    const r=await fetch('/api/status').then(x=>x.json());
    const t=new Date(r.at||Date.now()).toLocaleTimeString('vi-VN');
    document.getElementById('meta').textContent='Cập nhật: '+t+' · CDP cổng '+r.cdpPort+' · Nhân vật: '+(r.rows?.length||0);
    const root=document.getElementById('root');
    if(!r.ok){root.innerHTML='<div class="err">'+esc(r.error)+'</div>';return;}
    if(!r.rows.length){root.innerHTML='<div class="sub">Chưa tìm thấy tab nhân vật KVPV nào trên Edge CDP.</div>';return;}
    root.innerHTML=r.rows.map(c=>{
      const title=(c.name?c.name+' · ':'')+'ID '+c.actor;
      const badge=c.loaded===false?' · CHƯA NẠP KVPV':(c.nightTqOnly?' · Đêm TQ':'');
      const rows=(c.modules||[]).map(m=>'<tr><td>'+esc(m.k)+'</td><td><span class="pill '+(m.on?'on':'off')+'">'+(m.on?'BẬT':'TẮT')+'</span></td><td class="reason" title="'+esc(m.r)+'">'+esc(m.r||'—')+'</td></tr>').join('');
      return '<div class="card"><div class="head"><span>'+esc(title)+'</span><span class="map">'+esc(c.map+badge)+'</span></div><table>'+rows+'</table></div>';
    }).join('');
  }catch(e){document.getElementById('meta').textContent='Lỗi: '+e.message;}
}
refresh();setInterval(refresh,2000);
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  if (req.url === '/api/status') {
    const data = await pollCharacters();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(HTML);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[KVPV Monitor] http://127.0.0.1:${PORT} (CDP port ${CDP_PORT})`);
});
