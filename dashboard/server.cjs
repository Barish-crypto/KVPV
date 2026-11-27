'use strict';

// One-file standalone KVPV module dashboard. No extension wiring, no static
// assets. Binds 127.0.0.1 only and edits the same on-disk desktop profile.

const http = require('node:http');
const path = require('node:path');
const { moduleCatalog } = require('../live/runtime-bundles.cjs');
const { dashboardState, applyModuleToggle, applyModuleSetAll, applyModulePreset, applyModuleCategory } = require('../live/module-dashboard.cjs');

const DEFAULT_ROOT = path.resolve(__dirname, '..');
const MAX_BODY = 16 * 1024;

const PAGE = String.raw`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KVPV Modules</title>
<style>
:root{--bg:#f6f8fb;--fg:#172033;--mut:#667085;--line:#e3e8f0;--on:#0f9d58;--off:#a6adba;--acc:#2563eb;--warn:#b54708}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:13px/1.4 system-ui,"Segoe UI",sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:12px 14px 30px}
.bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:9px;padding:8px 10px;margin-bottom:8px}
h1{font-size:15px;margin:0 6px 0 0;white-space:nowrap}
.pill{font-size:11px;color:#20428a;background:#eef4ff;border:1px solid #d7e3ff;border-radius:99px;padding:2px 7px}
select,input{border:1px solid var(--line);border-radius:6px;padding:5px 7px;font:inherit;color:var(--fg);background:#fff}
select{min-width:180px}input{flex:1;min-width:170px}input[type=checkbox]{flex:none;min-width:0;padding:0;width:14px;height:14px;accent-color:var(--acc)}
.all{display:flex;align-items:center;gap:4px;color:var(--mut);font-size:12px;white-space:nowrap}
button{border:1px solid var(--line);background:#fff;color:var(--fg);border-radius:6px;padding:5px 8px;font:inherit;cursor:pointer}
button:hover:not(:disabled){border-color:var(--acc);color:var(--acc)}button:disabled{opacity:.5;cursor:default}
button.primary{background:var(--acc);border-color:var(--acc);color:#fff}button.danger{color:var(--warn)}
.sum{color:var(--mut);font-size:12px;margin:0 0 8px 2px}.sum b{color:var(--fg)}
.err{color:var(--warn);font-size:12px;min-height:16px;margin:6px 2px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:5px}
.item{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:6px 8px}
.item.off{background:#fafbfc}
.item .n{min-width:0}.item .n strong{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.item .n span{display:block;color:var(--mut);font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sw{border:0;border-radius:99px;width:38px;height:21px;padding:0;position:relative;background:var(--off);flex:none}
.sw:after{content:"";position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;background:#fff}
.sw[aria-pressed=true]{background:var(--on)}.sw[aria-pressed=true]:after{left:20px}
.empty{padding:18px;text-align:center;color:var(--mut)}
.grp{margin-top:9px}.grp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px 2px}.grp h2{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);margin:0}.grp-act{display:flex;gap:4px}.mini{padding:2px 6px;font-size:10px;line-height:1.2}
</style></head><body><div class="wrap">
<div class="bar"><h1>KVPV Modules</h1><span class="pill" id="conn">…</span><select id="actor"></select><label class="all" title="Áp dụng thay đổi cho mọi nhân vật"><input id="all" type="checkbox"> Tất acc</label><select id="cat"><option value="all">Tất cả nhóm</option></select><input id="q" type="search" placeholder="Tìm module / API…"><select id="f"><option value="all">Tất cả</option><option value="on">Bật</option><option value="off">Tắt</option></select><button id="preset" title="Bật đúng bộ tối thiểu cho Thiên Quan">Chỉ TQ</button><button id="on" class="primary">Bật hết</button><button id="off" class="danger">Tắt hết</button></div>
<div class="sum" id="sum">Đang đọc…</div><div class="err" id="err"></div><div id="list"><div class="empty">Đang tải…</div></div>
</div><script>
(function(){"use strict";
var el=function(id){return document.getElementById(id)},state=null,actor="",busy=false;
function api(p,data){var o=data===undefined?{method:"GET"}:{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)};return fetch(p,o).then(function(r){return r.json().then(function(j){if(!r.ok||!j||j.ok!==true)throw Error(j&&j.error||"server_error");return j.state})})}
function err(e){el("err").textContent=e?String(e.message||e):""}
function refresh(){return api("/api/state").then(function(next){if(!next||!Array.isArray(next.modules)||!Array.isArray(next.actors))throw Error("bad_state");state=next;actor=actor&&next.actors.some(function(a){return a.actor===actor})?actor:(next.actors[0]&&next.actors[0].actor||"");renderActors();renderCategories();render();el("conn").textContent=next.modules.length+" modules"}).catch(function(e){err(e);el("list").innerHTML='<div class="empty">Không đọc được state.</div>'})}
function renderActors(){var s=el("actor");s.replaceChildren.apply(s,state.actors.map(function(a){var o=document.createElement("option");o.value=a.actor;o.textContent=a.actor;return o}));s.value=actor}
function categories(){if(Array.isArray(state.categories)&&state.categories.length)return state.categories;var seen={},out=[];state.modules.forEach(function(x){var id=x.category||"system";if(!seen[id]){seen[id]=1;out.push({id:id,name:x.categoryName||id})}});return out}
function renderCategories(){var s=el("cat"),keep=s.value,options=[{value:"all",label:"Tất cả nhóm"}].concat(categories().map(function(c){return {value:c.id,label:c.name}}));s.replaceChildren.apply(s,options.map(function(o){var e=document.createElement("option");e.value=o.value;e.textContent=o.label;return e}));s.value=options.some(function(o){return o.value===keep})?keep:"all"}
function settings(){var a=state.actors.find(function(x){return x.actor===actor});return a?a.modules:{}}
function target(){return el("all").checked?"*":actor}
function render(){if(!state)return;el("actor").disabled=el("all").checked;var m=settings(),q=el("q").value.trim().toLowerCase(),f=el("f").value,cat=el("cat").value,rows=state.modules.filter(function(x){var enabled=m[x.file]===true,id=x.category||"system";if(cat!=="all"&&id!==cat)return false;if(f==="on"&&!enabled||f==="off"&&enabled)return false;return !q||(x.file+" "+x.label+" "+(x.categoryName||"")).toLowerCase().indexOf(q)>=0});
var totalOn=state.modules.filter(function(x){return m[x.file]===true}).length;el("sum").textContent=state.modules.length+" module · "+totalOn+" bật · "+(state.modules.length-totalOn)+" tắt";
var list=el("list");if(!rows.length){list.innerHTML='<div class="empty">Không có module phù hợp.</div>';return}
var nodes=categories().map(function(c){return {category:c,items:rows.filter(function(x){return (x.category||"system")===c.id})}}).filter(function(g){return g.items.length>0}).map(function(g){var sec=document.createElement("section");sec.className="grp";var head=document.createElement("div");head.className="grp-head";var h=document.createElement("h2");h.textContent=g.category.name+" · "+g.items.length;var act=document.createElement("div");act.className="grp-act";var b1=document.createElement("button");b1.className="mini";b1.type="button";b1.textContent="Bật";b1.disabled=busy||!target();b1.onclick=function(){setCategory(g.category.id,true)};var b2=document.createElement("button");b2.className="mini";b2.type="button";b2.textContent="Tắt";b2.disabled=busy||!target();b2.onclick=function(){setCategory(g.category.id,false)};act.append(b1,b2);head.append(h,act);var grid=document.createElement("div");grid.className="grid";g.items.forEach(function(x){var enabled=m[x.file]===true,d=document.createElement("div");d.className="item"+(enabled?"":" off");var n=document.createElement("div");n.className="n";var a=document.createElement("strong");a.textContent=x.file;var b=document.createElement("span");b.textContent=x.label;n.append(a,b);var btn=document.createElement("button");btn.className="sw";btn.type="button";btn.setAttribute("aria-pressed",String(enabled));btn.disabled=busy||!actor;btn.onclick=function(){toggle(x.file,!enabled)};d.append(n,btn);grid.append(d)});sec.append(head,grid);return sec});list.replaceChildren.apply(list,nodes)}
function apply(next){state=next;if(!state.actors.some(function(a){return a.actor===actor}))actor=state.actors[0]&&state.actors[0].actor||"";renderActors();render()}
function lock(on){busy=on;var list=el("list");list.style.pointerEvents=on?"none":"";Array.prototype.forEach.call(list.querySelectorAll("button"),function(b){b.disabled=on||!actor})}
function toggle(file,enabled){if(busy||!target())return;lock(true);err("");api("/api/toggle",{actor:target(),file:file,enabled:enabled}).then(apply).catch(err).finally(function(){lock(false)})}
function setAll(enabled){if(busy||!target())return;if(!enabled&&!window.confirm("Tắt toàn bộ module cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"?"))return;lock(true);err("");api("/api/set-all",{actor:target(),enabled:enabled}).then(apply).catch(err).finally(function(){lock(false)})}
function preset(id){if(busy||!target())return;if(!window.confirm("Chuyển sang cấu hình tối thiểu Thiên Quan cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"? Các module ngoài danh sách sẽ bị tắt."))return;lock(true);err("");api("/api/preset",{actor:target(),preset:id}).then(apply).catch(err).finally(function(){lock(false)})}
function setCategory(id,enabled){if(busy||!target())return;if(!enabled&&!window.confirm("Tắt nhóm này cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"?"))return;lock(true);err("");api("/api/category",{actor:target(),category:id,enabled:enabled}).then(apply).catch(err).finally(function(){lock(false)})}
el("actor").onchange=function(e){actor=e.target.value;render()};el("all").onchange=function(){el("actor").disabled=this.checked;render()};el("cat").onchange=render;el("q").oninput=render;el("f").onchange=render;el("preset").onclick=function(){preset("tianquan")};el("on").onclick=function(){setAll(true)};el("off").onclick=function(){setAll(false)};
refresh()})();
</script></body></html>`;

function json(res, status, value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store'
  });
  res.end(body);
}

async function body(req) {
  const length = Number(req.headers['content-length'] || 0);
  if (!Number.isFinite(length) || length < 0 || length > MAX_BODY) throw Error('Request too large');
  const parts = [];
  let total = 0;
  for await (const part of req) {
    total += part.length;
    if (total > MAX_BODY) throw Error('Request too large');
    parts.push(part);
  }
  if (!total) return {};
  const parsed = JSON.parse(Buffer.concat(parts).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('Invalid request body');
  return parsed;
}

function createDashboardServer(options = {}) {
  const root = options.root || DEFAULT_ROOT;
  const catalog = options.catalog || moduleCatalog(DEFAULT_ROOT);
  const state = () => dashboardState(root, catalog);

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && url.pathname === '/api/state') return json(res, 200, { ok: true, state: state() });
      if (req.method === 'POST') {
        const input = await body(req);
        if (url.pathname === '/api/toggle') return json(res, 200, { ok: true, state: applyModuleToggle(root, input.actor, input.file, input.enabled, catalog) });
        if (url.pathname === '/api/set-all') return json(res, 200, { ok: true, state: applyModuleSetAll(root, input.actor, input.enabled, catalog) });
        if (url.pathname === '/api/preset') return json(res, 200, { ok: true, state: applyModulePreset(root, input.actor, input.preset, catalog) });
        if (url.pathname === '/api/category') return json(res, 200, { ok: true, state: applyModuleCategory(root, input.actor, input.category, input.enabled, catalog) });
      }
      if (req.method === 'GET' && ['/', '/index.html'].includes(url.pathname)) {
        const bytes = Buffer.from(PAGE, 'utf8');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': bytes.length, 'cache-control': 'no-store' });
        return res.end(bytes);
      }
      return json(res, 404, { ok: false, error: 'Not found' });
    } catch (error) {
      return json(res, 400, { ok: false, error: String(error?.message || error) });
    }
  });
}

function start() {
  const port = Number(process.argv[2] || process.env.KVPV_DASHBOARD_PORT || 8765);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid dashboard port');
  createDashboardServer().listen(port, '127.0.0.1', () => {
    console.log('KVPV dashboard: http://127.0.0.1:' + port);
  });
}

if (require.main === module) start();

module.exports = { createDashboardServer, start };
