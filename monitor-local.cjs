'use strict';
const http = require('http');

const PORT = Number(process.env.PORT || 3939);
const CDP_PORT = Number(process.env.CDP_PORT || 9222);

const EVAL_EXPR = `(()=>{
  const W=window,s=fn=>{try{return fn();}catch(_){return null;}};
  const actorObj=s(()=>W._Ba?._rJ?._O$?.ins);
  const actor=String(actorObj?.actorId??'');
  if(!actor||actor==='undefined')return null;
  const name=String(actorObj?.name??actorObj?.roleName??'');
  const loaded=!!W.KVPV_V1;
  const scope=s(()=>W.KVPV_FAR_SCOPE?.status?.())||{};
  const tqFocus=s(()=>W.KVPV_TQ_FOCUS?.status?.())||{};
  const labels={
    KVPV_TQ_AUTO_CONTROL:'Thiên Quan',
    KVPV_TH300:'Combat TH300',
    KVPV_DAILY:'Daily (05-17h)',
    KVPV_BEAST_ISLAND:'Thần Thú Đảo',
    KVPV_SUMMON_BOSS:'Boss Triệu Hồi',
    KVPV_RUNE_BOSS:'Boss Phù Văn',
    KVPV_LINHLUNG_TH:'Linh Lung Tháp',
    KVPV_PHUVAN_TH:'Phù Văn TH',
    KVPV_RED_DOT_MODULE:'Chấm Đỏ',
    KVPV_QUEST_GOALS:'Mục tiêu NV',
    KVPV_PROGRESS_PLANNER:'Farm nguyên liệu',
    KVPV_CAST_STALL_BOT:'Cast Stall Bot',
    KVPV_COMBAT_ENGINE:'Combat Engine',
    KVPV_RANGE_KEEP310:'Giữ vòng 310',
    KVPV_EVENT_PRIORITY:'Ưu tiên sự kiện',
    KVPV_QUEST_PRIORITY:'Ưu tiên nhiệm vụ'
  };
  const pinned=Object.keys(labels);
  const allKeys=loaded?Object.keys(W).filter(k=>/^KVPV_[A-Z0-9_]+$/.test(k)&&W[k]&&typeof W[k]==='object'):[];
  const ordered=[...pinned.filter(k=>allKeys.includes(k)),...allKeys.filter(k=>!pinned.includes(k)).sort()];
  const modules=[];
  if(loaded&&W.KVPV_TQ_FOCUS){
    modules.push({id:'nightauto',k:'Đêm chỉ TQ (22-05h)',g:'KVPV_TQ_FOCUS',on:tqFocus.nightAuto===true,r:tqFocus.nightWindow===true?'đang trong giờ đêm':'ngoài giờ đêm',canToggle:true,pinned:true});
  }
  for(const k of ordered){
    const api=W[k];
    const hasStart=typeof api.start==='function',hasStop=typeof api.stop==='function';
    const st=typeof api.status==='function'?s(()=>api.status(false)):(typeof api.quickState==='function'?s(()=>api.quickState()):null);
    if(!hasStart&&!hasStop&&!st)continue;
    let on=false;
    if(k==='KVPV_TH300')on=W.KVPV_TH300_RUNNING===true||st?.running===true;
    else if(k==='KVPV_TQ_AUTO_CONTROL')on=st?.requested===true||st?.running===true||st?.enabled===true;
    else if(k==='KVPV_DAILY')on=st?.running===true;
    else if(st&&typeof st==='object')on=st.running===true||st.enabled===true||st.active===true||st.on===true;
    const reason=st&&typeof st==='object'?String(st.reason||st.lastReason||st.blockedBy||st.phase||st.job||st.mode||''):'';
    modules.push({id:k,k:labels[k]||k.replace(/^KVPV_/,''),g:k,on,r:reason,canToggle:hasStart&&hasStop,pinned:Boolean(labels[k])});
  }
  return {actor,name,loaded,total:modules.length,map:String(scope.kind||'OUTSIDE')+(scope.current?' #'+scope.current:''),nightTqOnly:tqFocus.nightWindow===true,modules};
})()`;

function buildToggleExpr(actor, modId, enable) {
  const a = JSON.stringify(String(actor));
  const id = JSON.stringify(String(modId));
  const on = enable ? 'true' : 'false';
  return `(()=>{const W=window;const cur=String(W._Ba?._rJ?._O$?.ins?.actorId??'');if(cur!==${a})return null;if(!W.KVPV_V1)return {ok:false,error:'Chưa nạp KVPV_V1 trong tab này'};const id=${id},on=${on};if(id==='nightauto'){if(!W.KVPV_TQ_FOCUS?.configure)return {ok:false,error:'Thiếu KVPV_TQ_FOCUS'};W.KVPV_TQ_FOCUS.configure({nightAuto:on});return {ok:true};}if(!/^KVPV_[A-Z0-9_]+$/.test(id))return {ok:false,error:'Module không hợp lệ'};const api=W[id];if(!api)return {ok:false,error:'Không thấy '+id};const fn=on?api.start:api.stop;if(typeof fn!=='function')return {ok:false,error:'Thiếu hàm '+(on?'start':'stop')+' cho '+id};try{fn.call(api);return {ok:true};}catch(e){return {ok:false,error:String(e?.message||e)};}})()`;
}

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

function evalExprInTab(wsUrl, expression) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => { if (!settled) { settled = true; try { ws.close(); } catch (_) {} resolve(val); } };
    const timer = setTimeout(() => done(null), 2500);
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
              expression,
              returnByValue: true
            });
            if (out?.result?.value) {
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
      const info = await evalExprInTab(p.webSocketDebuggerUrl, EVAL_EXPR);
      return info ? { title: p.title || '', url: p.url || '', ...info } : null;
    }));
    return { ok: true, cdpPort: CDP_PORT, at: Date.now(), rows: results.filter(Boolean) };
  } catch (e) {
    return { ok: false, cdpPort: CDP_PORT, at: Date.now(), error: `Không kết nối được Edge CDP cổng ${CDP_PORT} (${e.message})`, rows: [] };
  }
}

async function toggleModule(actor, modId, enable) {
  if (modId !== 'nightauto' && !/^KVPV_[A-Z0-9_]+$/.test(String(modId))) {
    return { ok: false, error: 'Module không hợp lệ' };
  }
  try {
    const targets = await fetchJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pages = (Array.isArray(targets) ? targets : []).filter(t => t.type === 'page' && t.webSocketDebuggerUrl);
    const expr = buildToggleExpr(actor, modId, enable);
    for (const p of pages) {
      const res = await evalExprInTab(p.webSocketDebuggerUrl, expr);
      if (res) return res;
    }
    return { ok: false, error: 'Không tìm thấy tab của nhân vật ' + actor };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 4096) req.destroy(new Error('Body too large')); });
    req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>KVPV Module Dashboard (Local)</title>
<style>
body{margin:0;padding:18px;font:14px/1.45 system-ui,sans-serif;background:#0f172a;color:#e2e8f0}
h1{margin:0 0 6px;font-size:20px}
.sub{color:#94a3b8;font-size:13px;margin-bottom:12px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:center}
.bar input{background:#1e293b;border:1px solid #334155;color:#f8fafc;padding:6px 10px;border-radius:7px;min-width:220px;font-size:13px}
.fbtn{background:#1e293b;border:1px solid #334155;color:#cbd5e1;padding:6px 10px;border-radius:7px;cursor:pointer;font-size:12px}
.fbtn.active{background:#2563eb;border-color:#3b82f6;color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(460px,1fr));gap:14px}
.card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:12px 14px}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:650;gap:8px}
.map{font-size:12px;color:#7dd3fc;font-weight:500}
.scroll{max-height:72vh;overflow-y:auto}
table{width:100%;border-collapse:collapse;font-size:12.5px}
td{padding:4px 6px;border-top:1px solid #334155}
.pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11px;font-weight:700;border:0}
.on{background:#14532d;color:#86efac}
.off{background:#4c1d24;color:#fda4af}
button.pill{cursor:pointer}
button.pill:hover{filter:brightness(1.2)}
button.pill:disabled{opacity:.5;cursor:wait}
.reason{color:#94a3b8;font-size:11.5px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.err{background:#3b1d24;border:1px solid #7f1d1d;color:#fecaca;padding:12px;border-radius:8px}
.toast{position:fixed;right:18px;bottom:18px;background:#1e293b;border:1px solid #475569;color:#f8fafc;padding:8px 14px;border-radius:8px;font-size:13px;display:none}
</style></head><body>
<h1>Bảng theo dõi &amp; bật/tắt toàn bộ module theo nhân vật (Local)</h1>
<div id="meta" class="sub">Đang kết nối…</div>
<div class="bar">
  <input id="q" placeholder="Tìm tên module (vd: BOSS, DAILY, TQ, PVP)..." oninput="render()">
  <button class="fbtn active" data-f="all" onclick="setFilter('all',this)">Tất cả</button>
  <button class="fbtn" data-f="toggle" onclick="setFilter('toggle',this)">Có nút bật/tắt</button>
  <button class="fbtn" data-f="on" onclick="setFilter('on',this)">Đang BẬT</button>
  <button class="fbtn" data-f="off" onclick="setFilter('off',this)">Đang TẮT</button>
</div>
<div id="root" class="grid"></div>
<div id="toast" class="toast"></div>
<script>
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastData=null,filterMode='all',toastTimer=null;
function showToast(msg){const el=document.getElementById('toast');el.textContent=msg;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.style.display='none';},2500);}
function setFilter(f,btn){filterMode=f;document.querySelectorAll('.fbtn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');render();}
async function toggleMod(btn,actor,id,nextOn){
  btn.disabled=true;
  try{
    const r=await fetch('/api/toggle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({actor,id,enable:nextOn})}).then(x=>x.json());
    if(!r.ok)showToast('Lỗi: '+(r.error||'không rõ'));
    else showToast((nextOn?'Đã BẬT ':'Đã TẮT ')+id+' (ID '+actor+')');
    await refresh();
  }catch(e){showToast('Lỗi: '+e.message);}
  finally{btn.disabled=false;}
}
function render(){
  const r=lastData;if(!r)return;
  const root=document.getElementById('root');
  if(!r.ok){root.innerHTML='<div class="err">'+esc(r.error)+'</div>';return;}
  if(!r.rows.length){root.innerHTML='<div class="sub">Chưa tìm thấy tab nhân vật KVPV nào trên Edge CDP.</div>';return;}
  const q=(document.getElementById('q').value||'').trim().toLowerCase();
  root.innerHTML=r.rows.map(c=>{
    const title=(c.name?c.name+' · ':'')+'ID '+c.actor;
    const badge=c.loaded===false?' · CHƯA NẠP KVPV':(' · '+(c.total||0)+' module'+(c.nightTqOnly?' · Đêm TQ':''));
    const list=(c.modules||[]).filter(m=>{
      if(filterMode==='toggle'&&!m.canToggle)return false;
      if(filterMode==='on'&&!m.on)return false;
      if(filterMode==='off'&&m.on)return false;
      if(q&&!(m.k+' '+m.g+' '+m.r).toLowerCase().includes(q))return false;
      return true;
    });
    const rows=list.map(m=>{
      const ctrl=!m.canToggle?'<span class="pill '+(m.on?'on':'off')+'">'+(m.on?'BẬT':'TẮT')+'</span>':'<button class="pill '+(m.on?'on':'off')+'" onclick="toggleMod(this,\\''+esc(c.actor)+'\\',\\''+esc(m.id)+'\\','+(!m.on)+')">'+(m.on?'BẬT':'TẮT')+'</button>';
      return '<tr><td title="'+esc(m.g)+'">'+esc(m.k)+'</td><td>'+ctrl+'</td><td class="reason" title="'+esc(m.r)+'">'+esc(m.r||'—')+'</td></tr>';
    }).join('');
    return '<div class="card"><div class="head"><span>'+esc(title)+'</span><span class="map">'+esc(c.map+badge)+'</span></div><div class="scroll"><table>'+(rows||'<tr><td class="reason">Không có module phù hợp bộ lọc.</td></tr>')+'</table></div></div>';
  }).join('');
}
async function refresh(){
  try{
    lastData=await fetch('/api/status').then(x=>x.json());
    const t=new Date(lastData.at||Date.now()).toLocaleTimeString('vi-VN');
    document.getElementById('meta').textContent='Cập nhật: '+t+' · CDP cổng '+lastData.cdpPort+' · Nhân vật: '+(lastData.rows?.length||0)+' · Bấm vào nút BẬT/TẮT để đổi trạng thái';
    render();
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
  if (req.url === '/api/toggle' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const out = await toggleModule(body.actor, body.id, Boolean(body.enable));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(HTML);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[KVPV Monitor] http://127.0.0.1:${PORT} (CDP port ${CDP_PORT})`);
});
