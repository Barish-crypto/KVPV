let tabId=null;const output=document.getElementById('status');

async function run(type){try{const r=await chrome.runtime.sendMessage({type,tabId});if(!r?.ok)throw Error(r?.error||'Không có phản hồi');
 output.textContent=r.result.nativeState+'\n'+r.result.reason;}catch(e){output.textContent=e.message;}}

document.getElementById('attach').onclick=()=>run('attach');
document.getElementById('detach').onclick=()=>run('detach');
document.getElementById('attachAll').onclick=()=>run('attachAll');
document.getElementById('inputOn').onclick=()=>run('inputOn');
document.getElementById('inputOff').onclick=()=>run('inputOff');

(async()=>{try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;await run('status');}catch(e){output.textContent=e.message;}})();
setInterval(()=>{if(tabId!==null)run('status');},1500);
