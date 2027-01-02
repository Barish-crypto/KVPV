'use strict';

// One-file standalone KVPV module dashboard. No extension wiring, no static
// assets. Binds 127.0.0.1 only and edits the same on-disk desktop profile.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { moduleCatalog } = require('../live/runtime-bundles.cjs');
const { dashboardState, applyModuleToggle, applyModuleSetAll, applyModulePreset, applyModuleCategory, applyModuleCopy } = require('../live/module-dashboard.cjs');
const dashboardHistory = require('../live/dashboard-history.cjs');
const scenarioDashboard = require('../live/scenario-dashboard.cjs');
const { createLocalGuard } = require('../live/local-http-guard.cjs');

const DEFAULT_ROOT = path.resolve(__dirname, '..');
const MAX_BODY = 16 * 1024;

// Tier-3 contract from cluster A (live/dashboard-v2.cjs): timeline(status),
// dailyReport(status), dailyReportText(status), redact(value). Optional at
// runtime — every use is validated and falls back to data this server
// already owns (profile history, ops snapshot, build, module state).
function loadDashboardV2() {
  try {
    const mod = require('../live/dashboard-v2.cjs');
    return mod && typeof mod === 'object' ? mod : null;
  } catch (_) { return null; }
}

// Search folding shared verbatim with the page script (embedded via
// toString below) so UI filtering and server tests run the same code.
// Keep both functions self-contained: no closure references, no template
// literals.
function foldVi(value) {
  return String(value == null ? '' : value).toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function filterModules(modules, settings, filter) {
  var f = filter || {}, q = foldVi(f.q || '').trim(), terms = q ? q.split(/\s+/) : [];
  return (Array.isArray(modules) ? modules : []).filter(function (x) {
    var enabled = !!(settings && settings[x.file] === true), id = x.category || 'system';
    if (f.cat && f.cat !== 'all' && id !== f.cat) return false;
    if (f.f === 'on' && !enabled) return false;
    if (f.f === 'off' && enabled) return false;
    if (!terms.length) return true;
    var hay = foldVi(x.file + ' ' + (x.label || '') + ' ' + id + ' ' + (x.categoryName || '') + ' ' + (x.group || ''));
    return terms.every(function (term) { return hay.indexOf(term) >= 0; });
  });
}

const PAGE = String.raw`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KVPV Modules</title>
<style>
:root{color-scheme:light;--bg:#f6f8fb;--fg:#172033;--mut:#667085;--line:#e3e8f0;--card:#fff;--card-off:#fafbfc;--on:#0f9d58;--off:#a6adba;--acc:#2563eb;--warn:#b54708;--pill-bg:#eef4ff;--pill-fg:#20428a;--pill-bd:#d7e3ff}
body.dark{color-scheme:dark;--bg:#0b1120;--fg:#e2e8f0;--mut:#94a3b8;--line:#24324d;--card:#111a2e;--card-off:#0f172a;--on:#10b981;--off:#475569;--acc:#3b82f6;--warn:#fbbf24;--pill-bg:#17223a;--pill-fg:#93c5fd;--pill-bd:#1e3a5f}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:13px/1.4 system-ui,"Segoe UI",sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:12px 14px 30px}
.bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 10px;margin-bottom:8px}
h1{font-size:15px;margin:0 6px 0 0;white-space:nowrap}
.pill{font-size:11px;color:var(--pill-fg);background:var(--pill-bg);border:1px solid var(--pill-bd);border-radius:99px;padding:2px 7px}
select,input{border:1px solid var(--line);border-radius:6px;padding:5px 7px;font:inherit;color:var(--fg);background:var(--card)}
select{min-width:180px}input{flex:1;min-width:170px}input[type=checkbox]{flex:none;min-width:0;padding:0;width:14px;height:14px;accent-color:var(--acc)}
.all{display:flex;align-items:center;gap:4px;color:var(--mut);font-size:12px;white-space:nowrap}
button{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:6px;padding:5px 8px;font:inherit;cursor:pointer}
button:hover:not(:disabled){border-color:var(--acc);color:var(--acc)}button:disabled{opacity:.5;cursor:default}
button.primary{background:var(--acc);border-color:var(--acc);color:#fff}button.danger{color:var(--warn)}
.sum{color:var(--mut);font-size:12px;margin:0 0 8px 2px}.sum b{color:var(--fg)}
.err{color:var(--warn);font-size:12px;min-height:16px;margin:6px 2px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:5px}
.item{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:6px 8px}
.item.off{background:var(--card-off)}
.item .n{min-width:0}.item .n strong{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.item .n span{display:block;color:var(--mut);font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sw{border:0;border-radius:99px;width:38px;height:21px;padding:0;position:relative;background:var(--off);flex:none}
.sw:after{content:"";position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;background:#fff}
.sw[aria-pressed=true]{background:var(--on)}.sw[aria-pressed=true]:after{left:20px}
.empty{padding:18px;text-align:center;color:var(--mut)}
.grp{margin-top:9px}.grp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px 2px}.grp h2{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);margin:0}.grp-act{display:flex;gap:4px}.mini{padding:2px 6px;font-size:10px;line-height:1.2}
.scn{margin-top:12px;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 10px}
.scn-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px}.scn-head h2{font-size:12px;margin:0 4px 0 0}.scn-sum{color:var(--mut);font-size:11px;margin-right:auto}.scn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:4px}
.scn-item{display:flex;align-items:center;gap:7px;border:1px solid var(--line);border-radius:6px;padding:5px 7px}.scn-item .n{min-width:0;flex:1}.scn-item .n strong{display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.scn-item .n span{display:block;color:var(--mut);font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tag{font-size:10px;color:#475467;background:#f2f4f7;border-radius:99px;padding:1px 6px;white-space:nowrap}.tag.on{color:#067647;background:#ecfdf3}.tag.warn{color:#b54708;background:#fffaeb}.scn-note{color:var(--mut);font-size:10px;margin-top:5px;min-height:13px}
.tools{margin-top:-4px}.cmp-item{display:flex;align-items:center;gap:7px;border:1px solid var(--line);border-radius:6px;padding:4px 7px}.cmp-item .n{min-width:0;flex:1}.cmp-item .n strong{display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cmp-item .n span{display:block;color:var(--mut);font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.note{color:var(--mut);font-size:10px;white-space:nowrap}
.bar.main{position:sticky;top:6px;z-index:20;box-shadow:0 2px 10px rgba(15,32,51,.08)}
.pill.ok{color:#067647;background:#ecfdf3;border-color:#abefc6}.pill.warn{color:#b54708;background:#fffaeb;border-color:#fedf89}.pill.bad{color:#b42318;background:#fef3f2;border-color:#fecdca}
body.dark .pill.ok{color:#6ee7b7;background:#0d2b22;border-color:#1d4d3c}body.dark .pill.warn{color:#fcd34d;background:#2b230d;border-color:#4d3d1d}body.dark .pill.bad{color:#fca5a5;background:#2b1210;border-color:#4d1d1d}
.grp-head h2{cursor:pointer;user-select:none}.grp-head h2:before{content:"▾ ";color:var(--acc)}.grp.collapsed .grid,.grp.collapsed .scn-grid{display:none}.grp.collapsed .grp-head h2:before{content:"▸ "}
#toasts{position:fixed;right:12px;bottom:12px;display:flex;flex-direction:column;gap:6px;z-index:50;max-width:340px}
.toast{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--acc);border-radius:7px;padding:8px 11px;font-size:12px;box-shadow:0 4px 14px rgba(15,32,51,.14);animation:tin .18s ease-out}
.toast.bad{border-left-color:#b42318}.toast.good{border-left-color:var(--on)}
@keyframes tin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
table.tl{border-collapse:collapse;width:100%;min-width:520px;font-size:12px}
table.tl th,table.tl td{border-bottom:1px solid var(--line);padding:5px 7px;text-align:left;vertical-align:top}
table.tl th{color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.04em}
.tl-kind{white-space:nowrap}
@media (max-width:900px){.grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.scn-grid{grid-template-columns:1fr}}
@media (max-width:640px){
.wrap{padding:8px 8px 24px}
.bar.main{position:static}
.bar{flex-direction:column;align-items:stretch}
.bar h1{white-space:normal}
.bar select,.bar input,.bar button,.scn-head select,.scn-head input,.scn-head button{min-width:0;width:100%;min-height:42px;font-size:14px}
.bar .all{min-height:42px}
.grid{grid-template-columns:1fr}
.item{padding:9px 10px}.item .n strong{font-size:13px}
.sw{width:46px;height:27px}.sw:after{width:19px;height:19px;top:4px;left:4px}.sw[aria-pressed=true]:after{left:23px}
.scn-head{flex-direction:column;align-items:stretch}
.grp-head{flex-wrap:wrap}.grp-act button{min-height:36px;padding:6px 12px}
#toasts{left:8px;right:8px;max-width:none}
}
</style></head><body><div class="wrap">
<div class="bar main"><h1>KVPV Modules</h1><span class="pill" id="conn">…</span><span class="pill" id="build" title="Build FULL / ESM từ MANIFEST.json">build …</span><span class="pill" id="ops" title="Trạng thái ops của native host">ops…</span><select id="actor"></select><label class="all" title="Áp dụng thay đổi cho mọi nhân vật"><input id="all" type="checkbox"> Tất acc</label><select id="cat"><option value="all">Tất cả nhóm</option></select><input id="q" type="search" placeholder="Tìm theo tên file / nhãn / nhóm (phím /)…"><select id="f" title="Lọc theo trạng thái bật/tắt"><option value="all">Tất cả</option><option value="on">Chỉ bật</option><option value="off">Chỉ tắt</option></select><button id="clearFilter" type="button" title="Xóa tìm kiếm và mọi bộ lọc">Xóa lọc</button><select id="sort" title="Sắp xếp module trong nhóm"><option value="cat">Thứ tự gốc</option><option value="on">Bật trước</option><option value="az">Tên A→Z</option></select><button id="refreshNow" title="Làm mới ngay (phím r · tự động mỗi 60 giây)">Làm mới</button><button id="themeBtn" type="button" title="Đổi giao diện Sáng / Tối">Tối</button><button id="preset" title="Bật đúng bộ tối thiểu cho Thiên Quan">Chỉ TQ</button><button id="on" class="primary">Bật hết</button><button id="off" class="danger" title="Tắt tất cả module đã chọn cho nhân vật (hoặc tất cả acc)">Tắt tất cả</button></div>
<div class="bar tools"><span class="pill" id="histSum">…</span><span class="note" id="histNote"></span><button id="undo" class="mini" type="button" title="Hoàn tác thao tác profile gần nhất">Hoàn tác</button><button id="saveGood" class="mini" type="button" title="Lưu cấu hình module + scopeLock hiện tại làm bản tốt">Lưu bản tốt</button><button id="restoreGood" class="mini danger" type="button" title="Khôi phục bản tốt đã lưu">Dùng bản tốt</button></div>
<section class="scn" id="presetBox"><div class="scn-head"><h2>Preset theo nhân vật</h2><span class="scn-sum" id="presetSum">Áp cho nhân vật đang chọn (hoặc Tất acc nếu đang tick).</span><select id="presetPick" title="Preset sẵn có"><option value="tianquan">Chỉ Thiên Quan (tối thiểu)</option><option value="all_off">Tắt tất cả module</option></select><button id="presetApply" class="mini primary" type="button">Áp preset</button><input id="goodName" type="text" maxlength="80" placeholder="Tên bản tốt (vd: cấu hình farm tối)"><button id="saveGoodNamed" class="mini" type="button" title="Lưu cấu hình hiện tại thành bản tốt có tên">Lưu bản tốt có tên</button></div><div class="scn-note">Giới hạn lưu trữ: chưa lưu được nhiều preset đặt tên riêng cho từng nhân vật — kho history chỉ có một “bản tốt” chung cho mọi actor (lưu mới sẽ ghi đè bản tốt cũ) và bỏ qua trường lạ, còn profile nhân vật bị giới hạn 32 KB nên nhét preset vào đó không an toàn. Dùng preset sẵn có ở trên, “Lưu bản tốt có tên” / “Dùng bản tốt”, hoặc Copy A → B ở mục So sánh actor.</div></section>
<section class="scn" id="reportBox"><div class="scn-head"><h2>Báo cáo ngày</h2><span class="scn-sum" id="reportSum">Gom từ build, ops, actor/module bật-tắt và lịch sử thao tác thật trên máy này.</span><button id="reportJson" class="mini primary" type="button">Tải báo cáo JSON</button><button id="reportText" class="mini" type="button">Tải báo cáo text</button></div></section>
<section class="scn" id="timelineBox"><div class="scn-head"><h2>Việc trong ngày</h2><span class="scn-sum" id="timelineSum">Đang đọc…</span></div><div id="timelineList"><div class="empty">Đang tải…</div></div><div class="scn-note">Chỉ hiện sự kiện có thật trong lịch sử thao tác profile và snapshot ops của hôm nay; không có dữ liệu thì để trống, không suy đoán việc trong game.</div></section>
<div class="sum" id="sum">Đang đọc…</div><div class="err" id="err"></div><div id="list"><div class="empty">Đang tải…</div></div>
<section class="scn" id="cmp"><div class="scn-head"><h2>So sánh actor</h2><span class="scn-sum" id="cmpSum">Đang đọc…</span><select id="cmpA"></select><select id="cmpB"></select><button id="cmpCopy" class="mini primary" type="button">Copy A → B</button></div><div id="cmpList"><div class="empty">Đang tải…</div></div><div class="scn-note">Chỉ copy module + scopeLock; role, combo, red dot và khoảng cách của từng actor giữ nguyên.</div></section>
<section class="scn" id="scn"><div class="scn-head"><h2>Kịch bản module</h2><span class="scn-sum" id="scnSum">Đang đọc…</span><label class="all" title="Cho phép vào map khác khi đang ở map thường"><input id="scnBypass" type="checkbox"> Map thường được đổi</label><select id="scnKind"><option value="all">Mọi loại</option></select><input id="scnQ" type="search" placeholder="Tìm global / file…"><button id="scnCheck" class="mini" type="button">Chạy check</button><button id="scnBuild" class="mini primary" type="button">Build & áp dụng</button></div><div id="scnList"><div class="empty">Đang tải…</div></div><div class="scn-note" id="scnNote">Sửa config chỉ lưu + sinh module; bản đang chạy giữ nguyên. Bấm Build & áp dụng khi sẵn sàng, rồi reload extension.</div></section>
<div id="toasts"></div></div><script>
(function(){"use strict";
var el=function(id){return document.getElementById(id)},state=null,actor="",busy=false,scnBusy=false,collapsed={};
var TOKEN="__KVPV_LOCAL_TOKEN__";
${foldVi.toString()}
${filterModules.toString()}
function raw(p,data){var o=data===undefined?{method:"GET"}:{method:"POST",headers:{"content-type":"application/json","x-kvpv-token":TOKEN},body:JSON.stringify(data)};return fetch(p,o).then(function(r){return r.json().then(function(j){if(!r.ok||!j||j.ok!==true)throw Error(j&&j.error||"server_error");return j})})}
function api(p,data){return raw(p,data).then(function(j){return j.state})}
function err(e,quiet){var m=e?String(e.message||e):"";el("err").textContent=m;if(m&&!quiet)toast(m,"bad")}
function toast(msg,kind){var box=el("toasts");if(!box)return;var t=document.createElement("div");t.className="toast"+(kind?" "+kind:"");t.textContent=String(msg||"");box.append(t);setTimeout(function(){t.remove()},4500)}
function renderOps(){var p=el("ops"),o=state&&state.build&&state.build.ops;if(!p)return;if(!o){p.className="pill";p.textContent="ops: chưa có";p.title="Máy này chưa có ops-status.json — native host chưa chạy lần nào trên máy.";return}
var h=o.health||{level:"warn",line:"không đọc được health"};
p.className="pill "+(h.level==="ok"?"ok":h.level==="bad"?"bad":"warn");
p.textContent="ops "+(h.level==="ok"?"ổn":h.level==="bad"?"lỗi":"cảnh báo");
var lines=["Health: "+h.line,"Auto-update: "+(o.autoOptIn===true?"bật":o.autoOptIn===false?"TẮT (kill-switch)":"chưa rõ")];if(o.extensionStamp)lines.push("Extension: "+String(o.extensionStamp).slice(0,12));if(o.lastGitCheck&&(o.lastGitCheck.status||o.lastGitCheck.at))lines.push("Git check: "+(o.lastGitCheck.status||"")+(o.lastGitCheck.at?" · "+new Date(o.lastGitCheck.at).toLocaleString("vi-VN"):""));if(o.spawnError)lines.push("Spawn lỗi: "+o.spawnError);
if(o.planner){var d=o.plannerDecision;lines.push("Planner: "+(d&&d.enable?"LIVE":"shadow"+(d&&d.reasons&&d.reasons.length?" ("+d.reasons[0]+")":"")))}
if(o.at)lines.push("Snapshot: "+new Date(o.at).toLocaleString("vi-VN")+(Number.isFinite(o.ageMs)?" (cách đây "+(o.ageMs<0?"từ tương lai — đồng hồ lệch":o.ageMs<90000?Math.round(o.ageMs/1000)+"s":Math.round(o.ageMs/60000)+" phút")+")":""));
p.title=lines.join("\n")}
function renderBuild(){var box=el("build"),b=state&&state.build;if(!box||!b)return;var full=String(b.buildId||""),ext=String(b.extensionBuildId||"");box.textContent="đĩa full "+(full?full.slice(0,12):"—")+(ext?" · ext "+ext.slice(0,12):"")+(b.pending?" · ⏳ chờ duyệt "+b.pending:"")+(b.failed?" · ⛔ quarantine "+b.failed.sha:"");box.title="Build TRÊN ĐĨA (MANIFEST), chưa chắc là build đang chạy trong tab — xem popup extension.\nFULL build: "+(full||"—")+"\nESM build: "+(ext||"—")+"\n"+(b.file||"")+(b.pending?"\nChờ phê duyệt commit "+b.pending+" — chạy DUYET_CAP_NHAT.bat":"")+(b.failed?"\nCommit "+b.failed.sha+" fail/quarantine: "+b.failed.reason:"")}
function renderHistory(){var h=state&&state.history,sum=el("histSum"),undo=el("undo"),good=el("restoreGood");if(sum)sum.textContent=h?(h.entries?h.entries+" bước undo · gần nhất: "+(h.lastLabel||"—"):"chưa có undo")+(h.good?" · bản tốt: "+(h.good.label||"bản tốt"):""):"…";if(undo)undo.disabled=busy||!h||!h.canUndo;if(good)good.disabled=busy||!h||!h.good}
function renderTimeline(){var sum=el("timelineSum"),list=el("timelineList");if(!sum||!list)return;var tl=state&&state.timeline,events=tl&&Array.isArray(tl.events)?tl.events:[];sum.textContent=events.length?events.length+" việc hôm nay"+(tl.source==="dashboard-v2"?" (dashboard-v2)":" (lịch sử profile + ops)"):"chưa có";if(!events.length){list.innerHTML='<div class="empty">Chưa có việc nào được ghi hôm nay.</div>';return}var wrap=document.createElement("div");wrap.className="tbl-wrap";var table=document.createElement("table");table.className="tl";var head=document.createElement("tr");["Giờ","Loại","Việc"].forEach(function(t){var th=document.createElement("th");th.textContent=t;head.append(th)});table.append(head);events.forEach(function(ev){var tr=document.createElement("tr");var tdAt=document.createElement("td");var when=ev.at?new Date(ev.at):null;tdAt.textContent=when&&!isNaN(when)?when.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit",second:"2-digit"}):"—";var tdKind=document.createElement("td");tdKind.className="tl-kind";tdKind.textContent=ev.kindLabel||ev.kind||"việc";var tdLabel=document.createElement("td");tdLabel.textContent=ev.label||"—";tr.append(tdAt,tdKind,tdLabel);table.append(tr)});wrap.append(table);list.replaceChildren(wrap)}
function historyAction(url,data,message,confirmText){if(busy)return;if(confirmText&&!window.confirm(confirmText))return;lock(true);err("");api(url,data).then(function(s){apply(s);if(message)toast(message,"good")}).catch(err).finally(function(){lock(false);var note=el("histNote");if(note)note.textContent=message||""})}
function renderCompare(){var box=el("cmp"),sum=el("cmpSum"),list=el("cmpList"),a=el("cmpA"),b=el("cmpB"),copy=el("cmpCopy");if(!box||!sum||!list||!a||!b)return;var ids=state.actors.map(function(x){return x.actor});function fill(sel,keep,fallback){sel.replaceChildren.apply(sel,ids.map(function(id){var o=document.createElement("option");o.value=id;o.textContent=id;return o}));sel.value=ids.indexOf(keep)>=0?keep:(fallback||ids[0]||"");return sel.value}var av=fill(a,a.value),bv=fill(b,b.value===av?ids.find(function(id){return id!==av}):b.value);if(copy){copy.disabled=busy||!av||!bv||av===bv;copy.textContent="Copy "+av+" → "+bv;copy.onclick=function(){historyAction("/api/copy-profile",{from:av,to:bv},"Đã copy module + scopeLock từ "+av+" sang "+bv+".","Copy cấu hình từ "+av+" sang "+bv+"? Các thiết lập riêng của "+bv+" giữ nguyên.")}}if(av===bv){sum.textContent="Chọn hai actor khác nhau";list.innerHTML='<div class="empty">Chọn hai nhân vật khác nhau để so sánh.</div>';return}var pa=state.actors.find(function(x){return x.actor===av}),pb=state.actors.find(function(x){return x.actor===bv});if(!pa||!pb)return;var diffs=state.modules.filter(function(x){return (pa.modules[x.file]===true)!==(pb.modules[x.file]===true)});var scopeDiff=pa.scopeLock!==pb.scopeLock;sum.textContent=diffs.length+" module khác"+(scopeDiff?" · scopeLock "+pa.scopeLock+" → "+pb.scopeLock:"");if(!diffs.length&&!scopeDiff){list.innerHTML='<div class="empty">Hai profile giống nhau.</div>';return}var nodes=diffs.map(function(x){var d=document.createElement("div");d.className="cmp-item";var n=document.createElement("div");n.className="n";var s=document.createElement("strong");s.textContent=x.file;var t=document.createElement("span");t.textContent=x.label+" · "+(pa.modules[x.file]?"bật":"tắt")+" → "+(pb.modules[x.file]?"bật":"tắt");n.append(s,t);var tag=document.createElement("span");tag.className="tag "+(pa.modules[x.file]?"on":"warn");tag.textContent=pa.modules[x.file]?"chỉ A":"chỉ B";d.append(n,tag);return d});list.replaceChildren.apply(list,nodes)}
function refresh(){return api("/api/state").then(function(next){if(!next||!Array.isArray(next.modules)||!Array.isArray(next.actors))throw Error("bad_state");state=next;actor=actor&&next.actors.some(function(a){return a.actor===actor})?actor:(next.actors[0]&&next.actors[0].actor||"");renderActors();renderCategories();renderBuild();renderOps();renderHistory();renderTimeline();render();renderCompare();renderScenarios();el("conn").textContent=next.modules.length+" modules · "+new Date().toLocaleTimeString("vi-VN")}).catch(function(e){err(e,true);el("list").innerHTML='<div class="empty">Không đọc được state.</div>'})}
function renderActors(){var s=el("actor");s.replaceChildren.apply(s,state.actors.map(function(a){var o=document.createElement("option");o.value=a.actor;o.textContent=a.actor;return o}));s.value=actor}
function categories(){if(Array.isArray(state.categories)&&state.categories.length)return state.categories;var seen={},out=[];state.modules.forEach(function(x){var id=x.category||"system";if(!seen[id]){seen[id]=1;out.push({id:id,name:x.categoryName||id})}});return out}
function renderCategories(){var s=el("cat"),keep=s.value,options=[{value:"all",label:"Tất cả nhóm"}].concat(categories().map(function(c){return {value:c.id,label:c.name}}));s.replaceChildren.apply(s,options.map(function(o){var e=document.createElement("option");e.value=o.value;e.textContent=o.label;return e}));s.value=options.some(function(o){return o.value===keep})?keep:"all"}
function settings(){var a=state.actors.find(function(x){return x.actor===actor});return a?a.modules:{}}
function target(){return el("all").checked?"*":actor}
function render(){if(!state)return;el("actor").disabled=el("all").checked;var m=settings(),rows=filterModules(state.modules,m,{q:el("q").value,f:el("f").value,cat:el("cat").value});
var sortMode=el("sort").value;if(sortMode==="on")rows.sort(function(a,b){var xa=m[a.file]===true?0:1,xb=m[b.file]===true?0:1;return xa-xb||a.file.localeCompare(b.file)});else if(sortMode==="az")rows.sort(function(a,b){return a.file.localeCompare(b.file)});
var totalOn=state.modules.filter(function(x){return m[x.file]===true}).length,shownOn=rows.filter(function(x){return m[x.file]===true}).length,filtering=rows.length!==state.modules.length;el("sum").textContent=(filtering?"Hiển thị "+rows.length+"/"+state.modules.length+" module ("+shownOn+" bật · "+(rows.length-shownOn)+" tắt trong kết quả lọc) · tổng ":"")+state.modules.length+" module · "+totalOn+" bật · "+(state.modules.length-totalOn)+" tắt";
var list=el("list");if(!rows.length){list.innerHTML='<div class="empty">Không có module phù hợp.</div>';return}
var nodes=categories().map(function(c){return {category:c,items:rows.filter(function(x){return (x.category||"system")===c.id})}}).filter(function(g){return g.items.length>0}).map(function(g){var sec=document.createElement("section");sec.className="grp";var head=document.createElement("div");head.className="grp-head";var h=document.createElement("h2");h.textContent=g.category.name+" · "+g.items.length;sec.classList.toggle("collapsed",!!collapsed[g.category.id]);h.title="Bấm để thu gọn / mở rộng nhóm";h.onclick=function(){collapsed[g.category.id]=!collapsed[g.category.id];sec.classList.toggle("collapsed",collapsed[g.category.id])};var act=document.createElement("div");act.className="grp-act";var b1=document.createElement("button");b1.className="mini";b1.type="button";b1.textContent="Bật";b1.disabled=busy||!target();b1.onclick=function(){setCategory(g.category.id,true)};var b2=document.createElement("button");b2.className="mini";b2.type="button";b2.textContent="Tắt";b2.disabled=busy||!target();b2.onclick=function(){setCategory(g.category.id,false)};act.append(b1,b2);head.append(h,act);var grid=document.createElement("div");grid.className="grid";g.items.forEach(function(x){var enabled=m[x.file]===true,d=document.createElement("div");d.className="item"+(enabled?"":" off");var n=document.createElement("div");n.className="n";var a=document.createElement("strong");a.textContent=x.file;var b=document.createElement("span");b.textContent=x.label;n.append(a,b);var btn=document.createElement("button");btn.className="sw";btn.type="button";btn.setAttribute("aria-pressed",String(enabled));btn.disabled=busy||!actor||x.alwaysOn===true;if(x.alwaysOn){btn.title="LUÔN BẬT — skill package chủ cast, hồ sơ không tắt được";b.textContent=x.label+" · LUÔN BẬT"}btn.onclick=function(){toggle(x.file,!enabled)};d.append(n,btn);grid.append(d)});sec.append(head,grid);return sec});list.replaceChildren.apply(list,nodes)}
function scenarios(){return state&&state.scenarios?state.scenarios:null}
function scnLock(on){scnBusy=on;var box=el("scn");if(!box)return;box.style.pointerEvents=on?"none":"";Array.prototype.forEach.call(box.querySelectorAll("button,input"),function(x){x.disabled=on})}
function renderScenarios(){var cfg=scenarios(),box=el("scn");if(!cfg||!box)return;var sum=el("scnSum"),by=el("scnBypass"),kind=el("scnKind"),q=el("scnQ"),list=el("scnList");if(!sum||!by||!kind||!q||!list)return;
by.checked=cfg.defaults.commonSceneBypass!==false;
var kinds=[];cfg.modules.forEach(function(x){var k=x.kind||"other";if(kinds.indexOf(k)<0)kinds.push(k)});var keep=kind.value;var opts=[{value:"all",label:"Mọi loại"}].concat(kinds.map(function(k){return {value:k,label:k}}));kind.replaceChildren.apply(kind,opts.map(function(o){var e=document.createElement("option");e.value=o.value;e.textContent=o.label;return e}));kind.value=opts.some(function(o){return o.value===keep})?keep:"all";
sum.textContent=cfg.modules.length+" module · "+cfg.autoHoldCount+" autoHold · "+cfg.scenarios.length+" kịch bản"+(cfg.buildHeld?" · GIỮ BẢN":"")+(cfg.generatedFresh?"":" · CẦN BUILD LẠI");
var term=q.value.trim().toLowerCase(),selected=kind.value,rows=cfg.modules.filter(function(x){if(selected!=="all"&&(x.kind||"other")!==selected)return false;return !term||((x.global||"")+" "+(x.file||"")+" "+(x.kind||"")).toLowerCase().indexOf(term)>=0});
if(!rows.length){list.innerHTML='<div class="empty">Không có kịch bản phù hợp.</div>';return}
var nodes=[{kind:null,items:rows}].map(function(g){var sec=document.createElement("section");sec.className="grp";var head=document.createElement("div");head.className="grp-head";var h=document.createElement("h2");h.textContent="Auto holds · "+g.items.length;head.append(h);var grid=document.createElement("div");grid.className="scn-grid";g.items.forEach(function(x){var d=document.createElement("div");d.className="scn-item";var n=document.createElement("div");n.className="n";var a=document.createElement("strong");a.textContent=x.global;var b=document.createElement("span");b.textContent=x.file+" · "+(x.kind||"other")+" · "+(x.states||[]).length+" trạng thái";n.append(a,b);var tag=document.createElement("span");tag.className="tag "+(x.autoHold===true?"on":"warn");tag.textContent=x.autoHold===true?"AUTO":"TẮT";var btn=document.createElement("button");btn.className="sw mini";btn.type="button";btn.setAttribute("aria-pressed",String(x.autoHold===true));btn.disabled=scnBusy;btn.onclick=function(){scenarioMutation("/api/scenario/auto-hold",{global:x.global,enabled:x.autoHold!==true},"Đã lưu "+x.global+". Bản đang chạy giữ nguyên; bấm Build & áp dụng khi sẵn sàng.")};d.append(n,tag,btn);grid.append(d)});sec.append(head,grid);return sec});list.replaceChildren.apply(list,nodes)}
function scenarioMutation(url,data,message){if(scnBusy)return;scnLock(true);err("");raw(url,data).then(function(j){apply(j.state);var note=el("scnNote");if(note)note.textContent=message;toast(message,"good")}).catch(function(e){err(e);var note=el("scnNote");if(note)note.textContent="Lỗi: "+(e.message||e)}).finally(function(){scnLock(false);renderScenarios()})}
function scenarioCheck(){if(scnBusy)return;scnLock(true);err("");raw("/api/scenario/check",{}).then(function(j){var r=j.result||{},note=el("scnNote");if(note)note.textContent=(r.ok?"CHECK OK · ":"CHECK LỖI · ")+r.modules+" module · "+r.scenarios+" kịch bản · "+((r.failures||[]).length)+" lỗi"}).catch(function(e){err(e);var note=el("scnNote");if(note)note.textContent="Lỗi check: "+(e.message||e)}).finally(function(){scnLock(false);renderScenarios()})}
function scenarioBuildNow(){if(scnBusy)return;scnLock(true);err("");raw("/api/scenario/build",{}).then(function(j){apply(j.state);var note=el("scnNote");if(note)note.textContent="BUILD OK · reload extension 1 lần để nạp bản mới."}).catch(function(e){err(e);var note=el("scnNote");if(note)note.textContent="Build lỗi, bản đang chạy giữ nguyên: "+(e.message||e)}).finally(function(){scnLock(false);renderScenarios()})}
function apply(next){state=next;if(!state.actors.some(function(a){return a.actor===actor}))actor=state.actors[0]&&state.actors[0].actor||"";renderActors();renderBuild();renderOps();renderHistory();renderTimeline();render();renderCompare();renderScenarios()}
function lock(on){busy=on;var list=el("list");list.style.pointerEvents=on?"none":"";Array.prototype.forEach.call(list.querySelectorAll("button"),function(b){b.disabled=on||!actor});renderHistory();renderCompare()}
function toggle(file,enabled){if(busy||!target())return;lock(true);err("");api("/api/toggle",{actor:target(),file:file,enabled:enabled}).then(apply).catch(err).finally(function(){lock(false)})}
function setAll(enabled){if(busy||!target())return;if(!enabled&&!window.confirm("Tắt tất cả module cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"?"))return;lock(true);err("");api(enabled?"/api/set-all":"/api/preset",enabled?{actor:target(),enabled:true}:{actor:target(),preset:"all_off"}).then(apply).catch(err).finally(function(){lock(false)})}
function preset(id){if(busy||!target())return;if(id==="all_off"){if(!window.confirm("Tắt tất cả module cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"?"))return;}else if(!window.confirm("Chuyển sang cấu hình tối thiểu Thiên Quan cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"? Các module ngoài danh sách sẽ bị tắt."))return;lock(true);err("");api("/api/preset",{actor:target(),preset:id}).then(apply).catch(err).finally(function(){lock(false)})}
function setCategory(id,enabled){if(busy||!target())return;if(!enabled&&!window.confirm("Tắt nhóm này cho "+(el("all").checked?"tất cả nhân vật":"nhân vật này")+"?"))return;lock(true);err("");api("/api/category",{actor:target(),category:id,enabled:enabled}).then(apply).catch(err).finally(function(){lock(false)})}
el("actor").onchange=function(e){actor=e.target.value;renderActors();render()};el("all").onchange=function(){el("actor").disabled=this.checked;if(!this.checked&&!state.actors.some(function(a){return a.actor===actor}))actor=state.actors[0]&&state.actors[0].actor||"";renderActors();render()};el("cat").onchange=render;el("q").oninput=render;el("f").onchange=render;el("sort").onchange=render;el("preset").onclick=function(){preset("tianquan")};el("on").onclick=function(){setAll(true)};el("off").onclick=function(){setAll(false)};
if(el("scnBypass"))el("scnBypass").onchange=function(){scenarioMutation("/api/scenario/defaults",{commonSceneBypass:this.checked},"Đã lưu commonSceneBypass. Bản đang chạy giữ nguyên; bấm Build & áp dụng khi sẵn sàng.")};if(el("scnKind"))el("scnKind").onchange=renderScenarios;if(el("scnQ"))el("scnQ").oninput=renderScenarios;if(el("scnCheck"))el("scnCheck").onclick=scenarioCheck;if(el("scnBuild"))el("scnBuild").onclick=scenarioBuildNow;
if(el("cmpA"))el("cmpA").onchange=renderCompare;if(el("cmpB"))el("cmpB").onchange=renderCompare;
if(el("undo"))el("undo").onclick=function(){historyAction("/api/history/undo",{},"Đã hoàn tác thao tác profile gần nhất.","Hoàn tác thao tác profile gần nhất?")};if(el("saveGood"))el("saveGood").onclick=function(){historyAction("/api/history/save-good",{},"Đã lưu bản tốt.")};if(el("restoreGood"))el("restoreGood").onclick=function(){historyAction("/api/history/restore-good",{},"Đã khôi phục bản tốt.","Khôi phục bản tốt, ghi đè module + scopeLock của các actor?")};
if(el("clearFilter"))el("clearFilter").onclick=function(){el("q").value="";el("f").value="all";el("cat").value="all";render();el("q").focus()};
if(el("presetApply"))el("presetApply").onclick=function(){preset(el("presetPick").value)};
if(el("saveGoodNamed"))el("saveGoodNamed").onclick=function(){var name=el("goodName").value.trim();historyAction("/api/history/save-good",name?{label:name}:{},"Đã lưu bản tốt"+(name?" “"+name+"”":"")+" (chung mọi actor, ghi đè bản tốt cũ).")};
function downloadReport(kind){err("");raw("/api/report/"+kind,{}).then(function(j){var content=kind==="json"?JSON.stringify(j.report,null,2):String(j.text||"");var blob=new Blob([content],{type:kind==="json"?"application/json":"text/plain;charset=utf-8"});var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=j.filename||("kvpv-bao-cao."+(kind==="json"?"json":"txt"));document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);toast("Đã tải "+a.download,"good")}).catch(err)}
if(el("reportJson"))el("reportJson").onclick=function(){downloadReport("json")};
if(el("reportText"))el("reportText").onclick=function(){downloadReport("text")};
if(el("refreshNow"))el("refreshNow").onclick=function(){if(!busy&&!scnBusy)refresh()};
function applyTheme(dark){document.body.classList.toggle("dark",dark);if(el("themeBtn"))el("themeBtn").textContent=dark?"Sáng":"Tối";try{localStorage.setItem("kvpv_dash_theme",dark?"dark":"light");}catch(_){}}
if(el("themeBtn"))el("themeBtn").onclick=function(){applyTheme(!document.body.classList.contains("dark"));};
try{applyTheme(localStorage.getItem("kvpv_dash_theme")==="dark");}catch(_){}
document.addEventListener("keydown",function(e){var inp=el("q"),tag=document.activeElement&&document.activeElement.tagName,typing=tag==="INPUT"||tag==="SELECT"||tag==="TEXTAREA";if(e.key==="/"&&!typing){e.preventDefault();inp.focus();inp.select();}else if(e.key==="Escape"&&document.activeElement===inp){inp.value="";inp.blur();render();}else if((e.key==="r"||e.key==="R")&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!busy&&!scnBusy){refresh();}});
document.addEventListener("visibilitychange",function(){if(!document.hidden&&!busy&&!scnBusy)refresh();});
setInterval(function(){if(!busy&&!scnBusy&&!document.hidden)refresh()},60000);
refresh()})();
</script></body></html>`;

// ---- Tier 3: timeline + daily report -------------------------------------
// Status handed to dashboard-v2 (and used by the fallback) is this server's
// real state plus explicit fields: now/at (ms), date (local YYYY-MM-DD),
// ops (build.ops), historyEntries/historyGood (label+at only, no snapshots)
// and timeline (fallback events). Nothing is invented: absent history/ops
// yields an empty timeline and null ops in the report.

function localDateKey(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

const TIMELINE_KIND_LABELS = Object.freeze({
  profile: 'Thao tác profile', good: 'Bản tốt', ops: 'Ops', git: 'Git check', build: 'Build'
});

function normalizeTimelineEvents(value) {
  if (!Array.isArray(value)) return null;
  const events = [];
  for (const item of value.slice(0, 200)) {
    if (!item || typeof item !== 'object') continue;
    const label = String(item.label ?? item.title ?? item.text ?? item.detail ?? '').trim().slice(0, 300);
    if (!label) continue;
    const rawAt = item.at ?? item.time ?? item.ts ?? item.timestamp ?? null;
    const atMs = typeof rawAt === 'number' ? rawAt : rawAt ? Date.parse(rawAt) : NaN;
    const kind = String(item.kind ?? item.type ?? 'viec').slice(0, 40);
    events.push({
      at: Number.isFinite(atMs) ? new Date(atMs).toISOString() : null,
      kind,
      kindLabel: TIMELINE_KIND_LABELS[kind] || kind,
      label
    });
  }
  events.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  return events.slice(0, 100);
}

function fallbackTimeline(status, now = Date.now()) {
  const today = localDateKey(now);
  const events = [];
  const push = (at, kind, label) => {
    const ms = typeof at === 'number' ? at : at ? Date.parse(at) : NaN;
    if (!Number.isFinite(ms) || localDateKey(ms) !== today || !label) return;
    events.push({ at: new Date(ms).toISOString(), kind, kindLabel: TIMELINE_KIND_LABELS[kind] || kind, label: String(label).slice(0, 300) });
  };
  for (const entry of status?.historyEntries || []) push(entry?.at, 'profile', entry?.label);
  if (status?.historyGood) push(status.historyGood.at, 'good', 'Lưu bản tốt: ' + (status.historyGood.label || 'bản tốt'));
  const ops = status?.ops || status?.build?.ops || null;
  if (ops) {
    push(ops.at, 'ops', 'Snapshot ops' + (ops.health?.line ? ': ' + ops.health.line : ''));
    if (ops.lastGitCheck?.at) push(ops.lastGitCheck.at, 'git', 'Git check: ' + (ops.lastGitCheck.status || 'không rõ trạng thái'));
    if (ops.spawnError) push(ops.at, 'ops', 'Spawn lỗi: ' + ops.spawnError);
  }
  return normalizeTimelineEvents(events) || [];
}

function timelineFromState(status, v2, now = Date.now()) {
  if (v2 && typeof v2.timeline === 'function') {
    try {
      const events = normalizeTimelineEvents(v2.timeline(status));
      // An empty/invalid contract result must not hide real local events.
      if (events && events.length) return { source: 'dashboard-v2', date: localDateKey(now), events };
    } catch (_) { /* fall through to local data */ }
  }
  return { source: 'local', date: localDateKey(now), events: fallbackTimeline(status, now) };
}

const SECRET_KEY_RE = /token|password|passwd|secret|cookie|authorization|api[_-]?key/i;
function redactFallback(value, depth = 0) {
  if (depth > 8) return null;
  if (Array.isArray(value)) return value.slice(0, 500).map(item => redactFallback(item, depth + 1));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (SECRET_KEY_RE.test(key)) continue;
      out[key] = redactFallback(item, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string') return value.slice(0, 2000);
  return value ?? null;
}

function applyRedact(value, v2) {
  if (v2 && typeof v2.redact === 'function') {
    try {
      const redacted = v2.redact(value);
      if (redacted && typeof redacted === 'object') return redacted;
    } catch (_) { /* fall through */ }
  }
  return redactFallback(value);
}

function fallbackDailyReport(status, now = Date.now()) {
  const modules = Array.isArray(status?.modules) ? status.modules : [];
  const actors = (Array.isArray(status?.actors) ? status.actors : []).map(actor => {
    const onFiles = modules.filter(m => actor.modules?.[m.file] === true).map(m => m.file);
    const offFiles = modules.filter(m => actor.modules?.[m.file] !== true).map(m => m.file);
    return {
      actor: String(actor.actor || ''), scopeLock: actor.scopeLock || 'ALL',
      on: onFiles.length, off: offFiles.length, onFiles, offFiles
    };
  });
  const build = status?.build || {};
  return {
    schema: 1,
    kind: 'kvpv-daily-report',
    source: 'fallback',
    date: localDateKey(now),
    generatedAt: new Date(now).toISOString(),
    build: {
      buildId: String(build.buildId || ''), extensionBuildId: String(build.extensionBuildId || ''),
      file: String(build.file || ''), pending: build.pending || null, failed: build.failed || null
    },
    ops: status?.ops || build.ops || null,
    modules: { total: modules.length },
    actors,
    history: status?.history || null,
    timeline: fallbackTimeline(status, now)
  };
}

function isUsableReport(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return ['date', 'generatedAt', 'actors', 'modules', 'build', 'timeline', 'summary', 'totals']
    .some(key => value[key] !== undefined && value[key] !== null);
}

function reportFor(status, v2, now = Date.now()) {
  if (v2 && typeof v2.dailyReport === 'function') {
    try {
      const report = v2.dailyReport(status);
      if (isUsableReport(report)) return applyRedact(report, v2);
    } catch (_) { /* fall through */ }
  }
  return applyRedact(fallbackDailyReport(status, now), v2);
}

function fallbackDailyReportText(report) {
  const lines = [
    'Báo cáo ngày KVPV — ' + (report.date || ''),
    'Tạo lúc: ' + (report.generatedAt || ''),
    'Build đĩa: ' + (report.build?.buildId || 'chưa có') +
      (report.build?.extensionBuildId ? ' · extension: ' + report.build.extensionBuildId : '') +
      (report.build?.pending ? ' · chờ duyệt: ' + report.build.pending : '') +
      (report.build?.failed ? ' · quarantine: ' + report.build.failed.sha : ''),
    'Ops: ' + (report.ops
      ? (report.ops.health?.line || 'có snapshot') + (report.ops.at ? ' · ' + new Date(report.ops.at).toLocaleString('vi-VN') : '')
      : 'chưa có snapshot ops'),
    'Module: ' + (report.modules?.total ?? 0) + ' module trong catalog'
  ];
  for (const actor of report.actors || []) {
    const on = actor.on ?? actor.onFiles?.length ?? '?';
    const off = actor.off ?? actor.offFiles?.length ?? '?';
    lines.push('Actor ' + (actor.actor || '?') + ' (scopeLock ' + (actor.scopeLock || 'ALL') + '): ' + on + ' bật · ' + off + ' tắt');
    if (actor.offFiles?.length) lines.push('  Tắt: ' + actor.offFiles.join(', '));
  }
  if (!report.actors?.length) lines.push('Actor: chưa có profile nào trên máy này');
  lines.push('Lịch sử profile: ' + (report.history
    ? report.history.entries + ' bước undo' + (report.history.lastLabel ? ', gần nhất: ' + report.history.lastLabel : '') +
      (report.history.good ? ', bản tốt: ' + (report.history.good.label || 'bản tốt') : '')
    : 'chưa có'));
  lines.push('Việc trong ngày: ' + (report.timeline?.length ? '' : 'chưa có'));
  for (const ev of report.timeline || []) {
    lines.push('  ' + (ev.at ? new Date(ev.at).toLocaleTimeString('vi-VN') : '--:--') + ' [' + (ev.kindLabel || ev.kind) + '] ' + ev.label);
  }
  return lines.join('\n') + '\n';
}

function reportTextFor(status, v2, now = Date.now()) {
  if (v2 && typeof v2.dailyReportText === 'function') {
    try {
      const text = v2.dailyReportText(status);
      if (typeof text === 'string' && text.trim()) {
        if (typeof v2.redact === 'function') {
          try {
            const redacted = v2.redact(text);
            if (typeof redacted === 'string' && redacted.trim()) return redacted;
          } catch (_) { /* keep contract text */ }
        }
        return text;
      }
    } catch (_) { /* fall through */ }
  }
  return fallbackDailyReportText(reportFor(status, v2, now));
}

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
  const parsed = JSON.parse(Buffer.concat(parts).toString('utf8').replace(/^\uFEFF/, ''));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('Invalid request body');
  return parsed;
}

function buildInfo(root) {
  // Disk build (MANIFEST) is NOT necessarily the build running in the tab;
  // the popup shows per-tab running builds. Pending/failed come from the
  // updater state files so a stuck sync is visible here too.
  let sync = { pending: null, failed: null };
  try { sync = require('../live/update-approval.cjs').readSyncState(root); } catch (_) {}
  // Host-written ops snapshot (lane 13): auto opt-in, extension stamp,
  // last git check. Absent on machines where the host has not run yet.
  let ops = null;
  try { ops = JSON.parse(fs.readFileSync(path.join(root, '.kvpv-live', 'ops-status.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (_) {}
  // Ops is computed independently of MANIFEST: a corrupt manifest used to
  // null the ops pill too, hiding a live host behind "ops: chưa có".
  const opsInfo = ops && typeof ops === 'object' ? {
    autoOptIn: ops.autoOptIn === true ? true : ops.autoOptIn === false ? false : null,
    extensionStamp: String(ops.extensionStamp || ''),
    lastGitCheck: ops.lastGitCheck && typeof ops.lastGitCheck === 'object'
      ? { status: String(ops.lastGitCheck.status || '').slice(0, 40), at: Number.isFinite(ops.lastGitCheck.at) ? ops.lastGitCheck.at : null }
      : null,
    spawnError: ops.spawnError ? String(ops.spawnError).slice(0, 80) : null,
    at: Number.isFinite(ops.at) ? ops.at : null,
    ageMs: Number.isFinite(ops.at) ? Date.now() - ops.at : null,
    health: (() => { try { return require('../live/ops-state.cjs').opsHealthSummary({ ...ops, now: Date.now() }); } catch (_) { return null; } })(),
    planner: ops.planner && typeof ops.planner === 'object' ? {
      at: Number.isFinite(ops.planner.at) ? ops.planner.at : null,
      effectiveSamples: Math.min(1000000, Math.max(0, Number(ops.planner.effectiveSamples) || 0)),
      maeSamples: Math.min(1000000, Math.max(0, Number(ops.planner.maeSamples) || 0)),
      maeMinutes: Number.isFinite(ops.planner.maeMinutes) ? Math.min(10080, Math.max(0, ops.planner.maeMinutes)) : null,
      evDelta: Number.isFinite(ops.planner.evDelta) ? Math.min(1000000, Math.max(-1000000, ops.planner.evDelta)) : null
    } : null,
    plannerDecision: (() => { try { return ops.planner ? require('../live/ops-state.cjs').plannerLiveDecision({ ...ops.planner, quarantined: !!ops.failed, autoUpdateOff: ops.autoOptIn === false, now: Date.now() }) : null; } catch (_) { return null; } })()
  } : null;
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'MANIFEST.json'), 'utf8').replace(/^\uFEFF/, ''));
    return {
      buildId: String(manifest.buildId || ''),
      extensionBuildId: String(manifest.extension?.buildId || ''),
      file: String(manifest.file || ''),
      pending: sync.pending ? sync.pending.sha.slice(0, 12) : null,
      failed: sync.failed ? { sha: sync.failed.sha.slice(0, 12), reason: sync.failed.reason, failures: sync.failed.failures } : null,
      ops: opsInfo
    };
  } catch (_) {
    return { buildId: '', extensionBuildId: '', file: '', pending: sync.pending ? sync.pending.sha.slice(0, 12) : null, failed: sync.failed ? { sha: sync.failed.sha.slice(0, 12), reason: sync.failed.reason, failures: sync.failed.failures } : null, ops: opsInfo };
  }
}

function createDashboardServer(options = {}) {
  const root = options.root || DEFAULT_ROOT;
  const catalog = options.catalog || moduleCatalog(DEFAULT_ROOT);
  const scenarioRoot = options.scenarioRoot || DEFAULT_ROOT;
  const scenarioBuild = options.scenarioBuild === true;
  const scenarioOptions = options.scenarioOptions || {};
  const scenario = options.scenario || scenarioDashboard;
  const guard = options.guard || createLocalGuard();
  // options.dashboardV2 === null forces the fallback (tests); undefined
  // loads live/dashboard-v2.cjs if cluster A has landed it.
  const dashboardV2 = options.dashboardV2 === undefined ? loadDashboardV2() : options.dashboardV2;
  const statusForV2 = (base, now = Date.now()) => {
    const historyDoc = dashboardHistory.readHistory(root);
    const status = {
      ...base,
      now, at: now, date: localDateKey(now),
      ops: base.build?.ops || null,
      historyEntries: (historyDoc.entries || []).map(e => ({ at: e.at || null, label: String(e.label || 'thay đổi').slice(0, 80) })),
      historyGood: historyDoc.good ? { at: historyDoc.good.at || null, label: String(historyDoc.good.label || 'bản tốt').slice(0, 80) } : null
    };
    status.timeline = fallbackTimeline(status, now);
    return status;
  };
  const state = () => {
    const base = {
      ...dashboardState(root, catalog),
      scenarios: scenario.scenarioState(scenarioRoot),
      build: buildInfo(root),
      history: dashboardHistory.status(root)
    };
    const now = Date.now();
    return { ...base, timeline: timelineFromState(statusForV2(base, now), dashboardV2, now) };
  };
  const withHistory = (label, mutate) => {
    const before = dashboardHistory.capture(root, catalog);
    mutate();
    try { dashboardHistory.push(root, before, label); } catch (_) { /* profile is already applied */ }
    return state();
  };

  const server = http.createServer(async (req, res) => {
    try {
      const port = server.address()?.port || options.port || 8765;
      const hostError = guard.checkHost(req, port);
      if (hostError) return json(res, hostError.status, { ok: false, error: hostError.error });
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && url.pathname === '/api/state') return json(res, 200, { ok: true, state: state() });
      if (req.method === 'POST') {
        const postError = guard.checkPost(req, port);
        if (postError) return json(res, postError.status, { ok: false, error: postError.error });
        const input = await body(req);
        if (url.pathname === '/api/toggle') {
          return json(res, 200, { ok: true, state: withHistory('toggle ' + input.file, () =>
            applyModuleToggle(root, input.actor, input.file, input.enabled, catalog)) });
        }
        if (url.pathname === '/api/set-all') {
          return json(res, 200, { ok: true, state: withHistory('set-all ' + input.enabled, () =>
            applyModuleSetAll(root, input.actor, input.enabled, catalog)) });
        }
        if (url.pathname === '/api/preset') {
          return json(res, 200, { ok: true, state: withHistory('preset ' + input.preset, () =>
            applyModulePreset(root, input.actor, input.preset, catalog)) });
        }
        if (url.pathname === '/api/category') {
          return json(res, 200, { ok: true, state: withHistory('category ' + input.category, () =>
            applyModuleCategory(root, input.actor, input.category, input.enabled, catalog)) });
        }
        if (url.pathname === '/api/copy-profile') {
          return json(res, 200, { ok: true, state: withHistory('copy ' + input.from + ' -> ' + input.to, () =>
            applyModuleCopy(root, input.from, input.to, catalog)) });
        }
        if (url.pathname === '/api/history/undo') {
          dashboardHistory.undo(root, catalog);
          return json(res, 200, { ok: true, state: state() });
        }
        if (url.pathname === '/api/history/save-good') {
          dashboardHistory.saveGood(root, catalog, input.label);
          return json(res, 200, { ok: true, state: state() });
        }
        if (url.pathname === '/api/history/restore-good') {
          dashboardHistory.restoreGood(root, catalog);
          return json(res, 200, { ok: true, state: state() });
        }
        // Report export is a POST so it goes through the same guard as every
        // write (host + origin + JSON + token); it only reads local state.
        if (url.pathname === '/api/report/json' || url.pathname === '/api/report/text') {
          const now = Date.now();
          const base = {
            ...dashboardState(root, catalog),
            build: buildInfo(root),
            history: dashboardHistory.status(root)
          };
          const status = statusForV2(base, now);
          const date = localDateKey(now);
          if (url.pathname === '/api/report/json') {
            return json(res, 200, { ok: true, filename: 'kvpv-bao-cao-' + date + '.json', report: reportFor(status, dashboardV2, now) });
          }
          return json(res, 200, { ok: true, filename: 'kvpv-bao-cao-' + date + '.txt', text: reportTextFor(status, dashboardV2, now) });
        }
        if (url.pathname === '/api/scenario/defaults') {
          scenario.setCommonSceneBypass(scenarioRoot, input.commonSceneBypass, { build: scenarioBuild });
          return json(res, 200, { ok: true, state: state() });
        }
        if (url.pathname === '/api/scenario/auto-hold') {
          scenario.setAutoHold(scenarioRoot, input.global, input.enabled, { build: scenarioBuild });
          return json(res, 200, { ok: true, state: state() });
        }
        if (url.pathname === '/api/scenario/check') return json(res, 200, { ok: true, result: scenario.check(scenarioRoot, scenarioOptions) });
        if (url.pathname === '/api/scenario/build') {
          scenario.build(scenarioRoot);
          return json(res, 200, { ok: true, state: state() });
        }
      }
      if (req.method === 'GET' && ['/', '/index.html'].includes(url.pathname)) {
        const bytes = Buffer.from(guard.embedToken(PAGE), 'utf8');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': bytes.length, 'cache-control': 'no-store', 'content-security-policy': "frame-ancestors 'none'", 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' });
        return res.end(bytes);
      }
      return json(res, 404, { ok: false, error: 'Not found' });
    } catch (error) {
      return json(res, error?.statusCode || 400, { ok: false, error: String(error?.message || error) });
    }
  });
  return server;
}

function start() {
  const port = Number(process.argv[2] || process.env.KVPV_DASHBOARD_PORT || 8765);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid dashboard port');
  const srv = createDashboardServer();
  srv.on('error', (e) => { console.error('KVPV dashboard: không mở được cổng ' + port + ': ' + e.message); process.exitCode = 1; });
  srv.listen(port, '127.0.0.1', () => {
    console.log('KVPV dashboard: http://127.0.0.1:' + port);
  });
}

if (require.main === module) start();

module.exports = {
  createDashboardServer, start, buildInfo, PAGE,
  foldVi, filterModules, loadDashboardV2,
  fallbackTimeline, timelineFromState,
  fallbackDailyReport, fallbackDailyReportText, reportFor, reportTextFor, redactFallback
};
