
let tabId=null;const output=document.getElementById('status');
const truTienOutput=document.getElementById('truTienStatus');
const monitorOutput=document.getElementById('moduleMonitor');

function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

async function runMonitor(){try{const r=await chrome.runtime.sendMessage({type:'moduleMonitor'});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');
 const rows=r.result?.rows||[];
 if(!rows.length){monitorOutput.textContent='Chưa có nhân vật nào được gắn đồng bộ.';return;}
 monitorOutput.innerHTML=rows.map(c=>{
  const title=(c.name?c.name+' · ':'')+'ID '+c.actor;
  const badge=c.nightTqOnly?' · Đêm TQ':'';
  const body=(c.modules||[]).map(m=>`<tr><td>${esc(m.k)}</td><td><span class="pill ${m.on?'pill-on':'pill-off'}">${m.on?'BẬT':'TẮT'}</span></td><td class="mod-reason" title="${esc(m.r)}">${esc(m.r||'—')}</td></tr>`).join('');
  return `<div class="char-card"><div class="char-head"><span>${esc(title)}</span><span class="char-map">${esc(c.map+badge)}</span></div><table class="mod-table">${body}</table></div>`;
 }).join('');}catch(e){monitorOutput.textContent=e.message;}}

async function run(type){try{const r=await chrome.runtime.sendMessage({type,tabId});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');

 output.textContent=r.result.nativeState+'\n'+r.result.reason;}catch(e){output.textContent=e.message;}}

async function runTruTien(type){try{const r=await chrome.runtime.sendMessage({type,tabId});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');
 const state=r.result.truTien;
 truTienOutput.textContent=(state.enabled?'Đang bật':'Đang tắt')+' · '+(state.reason||'chưa có trạng thái')+'\n'+(state.selectedPlayer?'Mục tiêu: '+state.targetId:'Chưa chọn mục tiêu người chơi');}
 catch(e){truTienOutput.textContent=e.message;}}

document.getElementById('attach').onclick=()=>run('attach');document.getElementById('detach').onclick=()=>run('detach');

document.getElementById('attachAll').onclick=()=>run('attachAll');
document.getElementById('truTienStart').onclick=()=>runTruTien('truTienStart');
document.getElementById('truTienStop').onclick=()=>runTruTien('truTienStop');

(async()=>{try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;await run('status');await runTruTien('truTienStatus');await runMonitor();}catch(e){output.textContent=e.message;}})();

setInterval(()=>{if(tabId!==null){run('status');runTruTien('truTienStatus');}runMonitor();},1500);


document.getElementById('inputOn').onclick=()=>run('inputOn');document.getElementById('inputOff').onclick=()=>run('inputOff');
