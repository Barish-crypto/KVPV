
let tabId=null;const output=document.getElementById('status');
const truTienOutput=document.getElementById('truTienStatus');
const monitorOutput=document.getElementById('moduleMonitor');
const buildLine=document.getElementById('buildLine');
buildLine.textContent='Extension v'+chrome.runtime.getManifest().version+' · đang đọc build trên đĩa/tab…';

function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

let lastMonitorJson='';
async function runMonitor(){try{const r=await chrome.runtime.sendMessage({type:'moduleMonitor'});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');
 const rows=(r.result?.rows||[]).filter(c=>/^[1-9]\d{4,24}$/.test(String(c.actor)));
 const monitorJson=JSON.stringify(rows);if(monitorJson===lastMonitorJson)return;lastMonitorJson=monitorJson;
 if(!rows.length){monitorOutput.textContent='Chưa có nhân vật nào được gắn đồng bộ.';return;}
 monitorOutput.innerHTML=rows.map(c=>{
  const title=(c.name?c.name+' · ':'')+'ID '+c.actor;
  const badge=c.nightTqOnly?' · Đêm TQ':'';
  const REASON_LABEL={ring_self_recovery_too_close:'Đang tự lùi ra vòng 305 (sát boss quá)',ring_self_recovery_too_far:'Đang tự về vòng 305 (xa boss quá)',far_scope_backoff:'Đang về đúng vòng 305',centre_tap_owner:'Đang lao vào tâm boss rồi bật ra xa',stage_auto_rearmed_wave:'Thiên Quan: đã gài lại Tự Vượt trong đợt này',stage_auto_maintained_wave:'Thiên Quan: đang giữ Tự Vượt',stage_auto_final_wave_armed:'Thiên Quan: đợt cuối, chờ tự lên ải kế',stage_auto_rewrite_final_wave:'Thiên Quan: đã kích Tự Vượt lên ải kế',stage_auto_overshoot_challenge:'Thiên Quan: tự khiêu chiến ải kế',manual_stage_auto_off:'Thiên Quan: Tự Vượt đang tắt tay',quest_first_unfinished_quest:'Chặn TQ/Linh Lung/Phù Văn — làm nhiệm vụ trước',quest_first_unknown_remaining_work:'Chặn TQ/Linh Lung/Phù Văn — chưa rõ còn nhiệm vụ không',quest_first_gate_unavailable:'Chặn TQ/Linh Lung/Phù Văn — cổng nhiệm vụ chưa sẵn'};
  const human=r=>REASON_LABEL[String(r||'')]||String(r||'').replace(/waiting_priority_tier([123])_([A-Za-z0-9._-]+)/g,'Chờ P$1 · $2 đang giữ quyền').replace(/priority_clear/g,'Đang giữ quyền');
  const TIER_LABEL={1:'P1 · Tất cả module (xếp theo rank trong P1)',2:'P2 · Daily / boss',3:'P3 · Nền / quà / nâng cấp'};
  const row=m=>`<tr><td>${m.tier?`<span class="tier p${esc(m.tier)}">P${esc(m.tier)}</span>`:''}${esc(m.k)}</td><td><span class="pill ${m.on?'pill-on':'pill-off'}"${m.alwaysOn?' title="Skill package chủ cast — luôn bật"':''}>${m.alwaysOn?'LUÔN BẬT':(m.on?'BẬT':'TẮT')}</span></td><td class="mod-reason" title="${esc(m.r)}">${esc(human(m.r)||'—')}</td></tr>`;
  const mods=(c.modules||[]).filter(m=>m.g!=='KVPV_RECURSIVE_CAST'&&m.g!=='KVPV_TH300'); // removed senders: no stale row
  const body=[1,2,3].map(t=>{const list=mods.filter(m=>m.tier===t);if(!list.length)return '';
    const total=c.priority?.tiers?.[t];
    return `<tr class="tier-head"><td colspan="3">${esc(TIER_LABEL[t])} · ${list.filter(m=>m.on).length}/${list.length} BẬT${total?' (tổng '+total+' module)':''}</td></tr>`+list.map(row).join('');}).join('')
    +mods.filter(m=>!m.tier).map(row).join('');
  const leases=c.priority?Object.entries(c.priority.leases||{}):[];
  // Only actionable lines: old-build F5 warning, or who holds a lease now.
  // The running/disk build pair already shows in the sync status above.
  const leaseLine=!c.priority?'<div class="lease-line">⚠ Tab đang chạy bản cũ (chưa có ưu tiên P1) — đang tự nạp lại.</div>'
    :leases.length?`<div class="lease-line">Đang giữ quyền: ${leases.map(([res,l])=>`<b>${esc(res)}</b> → <span class="tier p${esc(l.tier)}">P${esc(l.tier)}</span>${esc(l.file)}${Number.isFinite(l.expiresInMs)?' (còn '+Math.ceil(l.expiresInMs/1000)+'s)':''}`).join(' · ')}</div>`
    :'';
  const lockLine=c.noTouchLabel?`<div class="notouch-line">🔒 7 hệ khóa, không đụng: ${esc(c.noTouchLabel)}</div>`:'';
  const ctxLine=c.ctx&&c.ctx.line
    ?`<div class="lease-line"><b>Context:</b> ${esc(c.ctx.line)}${Array.isArray(c.ctx.missing)&&c.ctx.missing.length?' · thiếu '+c.ctx.missing.length+' mục':''}${c.ctx.heartbeat&&c.ctx.heartbeat.reason&&c.ctx.heartbeat.reason!=='sampling'?' · heartbeat: '+esc(c.ctx.heartbeat.reason):''}</div>`
    :'<div class="lease-line"><b>Context:</b> ? (context_brain_unavailable — tab build cũ, đang tự nạp lại)</div>';
  const perfLine=c.perf?`<div class="lease-line"><b>Frame:</b> governor level ${esc(c.perf.level)} · floor ${esc(c.perf.scanFloorMs)}ms · probe drift ${esc(c.perf.probeDriftEmaMs??'?')}ms · timers ${esc(c.perf.intervals??'?')} · coalesced ${esc(c.perf.coalescedSkips??0)}${c.perf.classification?' · '+esc(c.perf.classification):''}</div>`:'';
  return `<div class="char-card"><div class="char-head"><span>${esc(title)}</span><span class="char-map">${esc((c.map||'? (map_unknown)')+badge)}</span></div>${ctxLine}${perfLine}${leaseLine}${lockLine}<table class="mod-table">${body}</table></div>`;
 }).join('');}catch(e){monitorOutput.textContent=e.message;}}

function syncLines(r){
 const lines=[r.nativeState,r.reason];
 if(r.attachAll)lines.push(r.attachAll.running?'⏳ Gắn tất cả: '+r.attachAll.done+'/'+r.attachAll.total+' tab…':'Gắn tất cả: '+r.attachAll.attached+'/'+r.attachAll.total+' tab'+(r.attachAll.failed?' · '+r.attachAll.failed+' lỗi':'')+(r.attachAll.skipped?' · bỏ qua '+r.attachAll.skipped+' tab thừa':''));
 for(const t of r.attachAll?.tabs||[])lines.push('· tab '+t.tabId+': '+({pending:'chờ gắn',attaching:'đang gắn…',attached:'đã gắn'+(t.ms?' ('+t.ms+'ms)':''),already:'đã gắn từ trước',failed:'lỗi: '+(t.reason||'')}[t.state]||t.state));
 const runningBuilds=(r.allTabs||[]).flatMap(t=>(t.runningBuilds||[]).map(b=>b.build));
 buildLine.textContent='Extension v'+(r.extVersion||chrome.runtime.getManifest().version)+(r.coreStamp?' · core '+r.coreStamp:'')+' · build đĩa '+(r.diskBuild||r.build||'—')+(r.commit?' @ '+r.commit:'')+' · build tab '+(runningBuilds.length?[...new Set(runningBuilds)].join(', '):'chưa nhận diện');
 const aa=document.getElementById('attachAll');if(aa){aa.disabled=!!r.attachAll?.running;aa.textContent=r.attachAll?.running?'Đang gắn '+r.attachAll.done+'/'+r.attachAll.total+' tab…':'Gắn tất cả tab game · nhận diện acc';}
 lines.push('Build trên đĩa: '+(r.diskBuild||r.build||'—')+(r.commit?' @ commit '+r.commit:''));
 const running=(r.allTabs||[]).flatMap(t=>(t.runningBuilds||[]).map(b=>'tab '+t.tabId+' · acc '+b.actor+' · build '+b.build));
 lines.push(running.length?'Tab đang chạy:\n'+running.join('\n'):'Tab đang chạy: chưa nhận diện được build trong tab');
 const disk=r.diskBuild||r.build;
 const stale=(r.allTabs||[]).flatMap(t=>(t.runningBuilds||[]).filter(b=>disk&&b.build&&b.build!==disk));
 if(stale.length)lines.push('⚠ Tab đang chạy build cũ khác đĩa — đang tự nạp lại, không cần F5.');
 const opsBad=(r.allTabs||[]).flatMap(t=>(t.runningBuilds||[]).filter(b=>b.webglLost||b.panel675||b.panel676||b.socketOpen===false||b.visibility==='hidden').map(b=>'tab '+t.tabId+': '+[b.webglLost?'WebGL mất context':null,b.panel676?'đang kết nối lại server':null,b.panel675?'mất kết nối server':null,b.socketOpen===false?'socket đóng':null,b.visibility==='hidden'?'tab đang ẩn (có thể bị throttle)':null].filter(Boolean).join(' · ')));
 if(opsBad.length)lines.push('Trạng thái vận hành:\n'+opsBad.join('\n'));
 lines.push(r.autoOptIn?'Tự cập nhật: ĐANG BẬT (mặc định bật; tắt bằng TAT_TU_CAP_NHAT.bat)':'Tự cập nhật: ĐANG TẮT bằng kill-switch — bật lại bằng BAT_BAT_TU_CAP_NHAT.bat'+(r.pending?' · hoặc DUYET_CAP_NHAT.bat':''));
 if(r.lastGitCheck?.status)lines.push('Kiểm tra GitHub gần nhất: '+r.lastGitCheck.status);
 if(Number.isFinite(r.recovery?.recoveryMs)&&r.recovery.recoveryMs>=0&&r.recovery.recoveryMs<=600000){const s=Math.round(r.recovery.recoveryMs/1000);
   lines.push(r.recovery.recoveryMs>120000?'⚠ Hồi phục lần gần nhất chậm: '+s+'s (ngưỡng 120s)':'Hồi phục lần gần nhất: '+s+'s'
     +(Number.isFinite(r.recoveryP50Ms)&&r.recoveryP50Ms>=0&&r.recoveryP50Ms<=600000?' · p50 '+Math.round(r.recoveryP50Ms/1000)+'s ('+r.recoveryCount+' lần)':'')
     +(r.recoveryTrendWarn?' · ⚠ đang xấu dần':''));}
 if(Number.isFinite(r.hostBootMs)&&r.hostBootMs>=0&&r.hostBootMs<=600000)lines.push((r.hostBootMs>120000?'⚠ Host khởi động chậm: ':'Host khởi động: ')+Math.round(r.hostBootMs/1000)+'s'+(Number.isFinite(r.updateCycleMs)&&r.updateCycleMs>=0&&r.updateCycleMs<=1800000?' · chu kỳ cập nhật gần nhất '+Math.round(r.updateCycleMs/1000)+'s':''));
 if(r.opsHealth&&r.opsHealth.level!=='ok')lines.push((r.opsHealth.level==='bad'?'⛔ Ops: ':'⚠ Ops: ')+r.opsHealth.line);
 if(r.planner)lines.push('Planner: mẫu '+Math.min(1000000,Math.max(0,Number(r.planner.effectiveSamples)||0))+'/20 · MAE '+(Number.isFinite(r.planner.maeMinutes)&&r.planner.maeMinutes>=0&&r.planner.maeMinutes<=10080?r.planner.maeMinutes.toFixed(1)+' phút':'chưa có')+' · EV delta '+(Number.isFinite(r.planner.evDelta)&&Math.abs(r.planner.evDelta)<=1000000?r.planner.evDelta:'chưa có'));
 if(r.pending&&!r.autoOptIn)lines.push('⏳ Chờ phê duyệt: commit '+r.pending.sha+' — chạy DUYET_CAP_NHAT.bat');
 if(r.failed)lines.push('⛔ Commit '+r.failed.sha+' fail/quarantine ('+r.failed.failures+' lần): '+r.failed.reason+' — chạy DUYET_CAP_NHAT.bat để duyệt lại');
 if(r.inputClick?.enabled)lines.push('Click cấp trình duyệt: đang bật ('+(r.inputClick.reason||'')+')');
 if(r.history?.length)lines.push('Gần đây: '+r.history.join(' · '));
 return lines.join('\n');
}
async function run(type){try{const r=await chrome.runtime.sendMessage({type,tabId});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');

 output.textContent=syncLines(r.result);}catch(e){output.textContent=e.message;}}

async function runTruTien(type){try{const r=await chrome.runtime.sendMessage({type,tabId});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');
 const state=r.result.truTien;
 truTienOutput.textContent=(state.enabled?'Đang bật':'Đang tắt')+' · '+(state.reason||'chưa có trạng thái')+'\n'+(state.selectedPlayer?'Mục tiêu: '+state.targetId:'Chưa chọn mục tiêu người chơi');}
 catch(e){truTienOutput.textContent=e.message;}}

document.getElementById('attach').onclick=()=>run('attach');document.getElementById('detach').onclick=()=>run('detach');

document.getElementById('attachAll').onclick=()=>run('attachAll');
document.getElementById('truTienStart').onclick=()=>runTruTien('truTienStart');
document.getElementById('truTienStop').onclick=()=>runTruTien('truTienStop');

(async()=>{try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;await run('status');await runTruTien('truTienStatus');setTimeout(()=>void runMonitor(),800);}catch(e){output.textContent=e.message;}})();

// No polling storm: status is cheap (background memory), moduleMonitor
// evaluates in the game page so it runs at most every 15 s (and is cached
// 10 s in core); TruTien status only on open/click. While attach-all runs,
// status polls faster so per-tab progress is visible.
let polling=false,lastMonitorAt=Date.now();
setInterval(async()=>{if(polling||tabId===null)return;polling=true;try{
 await run('status');
 if(Date.now()-lastMonitorAt>=15000){lastMonitorAt=Date.now();await runMonitor();}
}finally{polling=false;}},2000);


document.getElementById('inputOn').onclick=()=>run('inputOn');document.getElementById('inputOff').onclick=()=>run('inputOff');
