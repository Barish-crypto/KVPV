import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/43-context-brain.mjs', import.meta.url), 'utf8');
const popups = readFileSync(new URL('../../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');

// shadowSample read decision.allowed.length / decision.facts.activity, but
// choose() returned neither: every M4 shadow sample threw TypeError and was
// swallowed by autoPveTick, leaving shadow ring/stats permanently empty.
test('module toggle panel pins', () => {
  assert.match(src, /KVPV_MODULE_PANEL/);
  assert.match(src, /kvpv-module-panel-btn/);
  assert.match(src, /modulePanelLocked/);
  assert.match(src, /modulePanelManual/);
  assert.match(src, /kvpv_module_panel_v1/);
  assert.match(src, /e\.key==='F9'/);
  assert.match(src, /unsupported/);
  assert.match(src, /MODULE_GROUPS/);
  assert.match(src, /activeGroup/);
  assert.match(src, /Tất cả/);
  assert.match(src, /legacy versioned/);
  assert.match(src, /Bật hết/);
  assert.match(src, /Tắt hết/);
  assert.match(src, /modulePanelGroupToggle/);
  assert.match(src, /đang bật/);
  assert.match(src, /runState/);
  assert.match(src, /#f7f3e8/);
  assert.doesNotMatch(src, /rgba\(20,20,20/);
  assert.match(src, /không có start\/stop/);
  assert.match(src, /__KVPV_MODULE_PANEL_F9/);
  assert.match(src, /MODULE_PRESETS/);
  assert.match(src, /Treo đêm/);
  assert.match(src, /đang chạy/);
  assert.match(src, /only real toggles shown/);
  assert.match(src, /setEnabled/);
  assert.match(src, /normQ/);
  assert.match(src, /__pin/);
  assert.match(src, /Về mặc định/);
  assert.match(src, /__log/);
  assert.match(src, /modulePanelKey/);
  assert.match(src, /module nền/);
  assert.match(src, /MODULE_CATALOG/);
  assert.match(src, /Đánh quái/);
  assert.doesNotMatch(src, /Object\.keys\(W\)\.sort\(\)/);
  assert.match(src, /replace\(\/undefined\|null\/g,''\)/);
  assert.match(src, /SKILL_PACKAGE\|CONTEXT_BRAIN/);
  assert.match(src, /box\.checked=!want/);
  assert.match(src, /m\.runState==='đang chạy'/);
  assert.match(src, /onCount=inGroup\.filter\(m=>m\.locked\|\|m\.runState/);
  assert.match(src, /MODULE_CATALOG\.find/);
  assert.match(src, /'Combat':'Đánh quái'/);
  assert.match(src, /m\.label\|\|''/);
  assert.match(src, /Không có module khớp/);
  assert.match(src, /e\.key==='Escape'/);
  assert.match(src, /F9 mở, Esc đóng/);
  assert.match(src, /search\.focus\(\)/);
  assert.match(src, /search\.type='search'/);
  assert.match(src, /aria-label/);
  assert.match(src, /autocomplete='off'/);
  assert.match(src, /spellcheck=false/);
  assert.match(src, /maxLength=60/);
  assert.match(src, /q\.value=''/);
  assert.match(src, /e\.key==='Enter'/);
  assert.match(src, /Xoá tìm hoặc chọn Tất cả/);
  assert.match(src, /groupLabel\(activeGroup\)/);
  assert.match(src, /info\.textContent=groupLabel/);
  assert.match(src, /onBtn\.title=/);
  assert.match(src, /pb\.title=/);
  assert.match(src, /rb\.title=/);
  assert.match(src, /e\.name==='__reset'/);
  assert.match(src, /hiddenPins/);
  assert.match(src, /Bỏ ghim \(không tắt/);
  assert.match(src, /pin:true/);
  assert.match(src, /module chưa nạp/);
  assert.match(src, /MODULE_CATALOG\.filter/);
  assert.match(src, /tick lại để thử lại/);
  assert.match(src, /Build: /);
  assert.match(src, /Nhân vật: /);
  assert.match(src, /ĐÃ DỪNG AN TOÀN/);
  assert.match(src, /Bạn đang giữ UI/);
  assert.match(src, /Math\.ceil/);
  assert.match(src, /Popup chờ/);
  assert.match(src, /popupWhy/);
  assert.match(src, /tự thoát/);
  assert.match(src, /popupTitle/);
  assert.match(src, /Chỉ Thiên Quan/);
  assert.match(src, /TQ_ONLY_ON/);
  assert.match(src, /KVPV_TQ_FOCUS/);
  assert.match(src, /__preset/);
  assert.match(src, /KVPV_SINGULARITY/);
  assert.match(src, /delete st\.__preset/);
  assert.match(src, /delete st2\.__preset/);
  assert.equal((src.match(/delete st\.__preset/g)||[]).length,2);
  assert.match(src, /__preset:/);
});

test('choose returns allowed/activity that shadowSample consumes', () => {
  assert.match(src, /allowed:Array\.isArray\(gate\.allowed\)\?gate\.allowed\.slice\(\):\[\]/);
  assert.match(src, /activity:gate\.facts\?\.activity\?\?null/);
  assert.match(src, /allowed:decision\.allowed\.length/);
  assert.match(src, /activity:decision\.activity\?\?null/);
  assert.doesNotMatch(src, /decision\.facts\?\.activity/);
});

// Context line names popups waiting on the player (id:skip-reason) via the
// cheap statusLite of 22, instead of only listing open panel ids.
test('context panels carry popup skip reasons from statusLite', () => {
  assert.match(popups, /const value=\{enabled:S\.enabled,reason:S\.reason/);
  assert.match(popups, /skipped:Object\.freeze\(S\.skipped\.slice\(0,8\)\.map\(x=>x\.id\+':'\+x\.reason\)\)/);
  assert.match(src, /Object\.freeze\(panels\);/);
  assert.match(src, /for\(const bucket of \[blocking,deferred,excluded,missing\]\)/);
  assert.match(src, /if\(progress\)Object\.freeze\(progress\);/);
  assert.match(src, /const row=Object\.freeze\(\{at,signature:ctx\.signature/);
  assert.match(popups, /Object\.freeze\(\{start,stop,status,statusLite,summary,sync:schedule,beforeTask,/);
  assert.match(src, /W\.KVPV_CONFIRM_POPUPS\?\.statusLite\?\.\(\)/);
  assert.match(src, /popup chờ: '\+ctx\.panels\.popupSkipped\.slice\(0,4\)\.join\(','\)/);
  assert.match(src, /panels\.popupGate='gate '/);
  assert.match(src, /lite\.planner\?\.blocking\)panels\.popupPlanner='planner chặn eta '/);
  assert.match(src, /panels\.popupPlanner\?1:0/);
  assert.match(src, /plannerBlocking:\(\(\)=>\{try\{const pl=W\.KVPV_CONFIRM_POPUPS\?\.statusLite/);
  assert.match(src, /hit\.plannerBlocking=Object\.freeze/);
  assert.match(src, /plannerBlocking:Object\.freeze\(\{rank:10,blocking:false,etaMs:0\}\)/);
  assert.match(src, /ctx\.panels\.popupGate\?/);
  assert.match(src, /panels\.layers=panelsCache\.actor===current/);
  assert.match(src, /ui\.getPanelById\?\.\(id\)\|\|ui\.getDialogById\?\.\(id\)/);
  assert.match(src, /ctx\.panels\.layers\?\.\[s\.id\]!=null\?' L'/);
  assert.match(src, /\['labels','openForMs','layers','types','fc','closeOthers','resCount'\]/);
  assert.match(src, /Array\.isArray\(cfg\[3\]\)\?cfg\[3\]\.length/);
  assert.match(src, /ctx\.panels\.resCount\?\.\[s\.id\]\?' res'/);
  assert.match(src, /ctx\.panels\.stuck\.slice\(0,4\)/);
  assert.match(src, /ctx\.panels\.stuck\.length>4/);
  assert.match(src, /cfg\[4\]===1\)closeOthers\[id\]=true/);
  assert.match(src, /ctx\.panels\.closeOthers\?\.\[s\.id\]\?' dong-khac'/);
  assert.match(src, /Number\.isFinite\(cfg\[5\]\)\)fc\[id\]=cfg\[5\]/);
  assert.match(src, /ctx\.panels\.fc\?\.\[s\.id\]\?' fc'/);
  assert.match(src, /cfg\[1\]===1\|\|cfg\[1\]===2/);
  assert.match(src, /ctx\.panels\.types\?\.\[s\.id\]===2\?' dialog'/);
});

// Auditor round: kill-switch crash, halt-blind caches, analyse skip flag,
// panels cache actor/mutation, threshold 0, duplicated map id, null ago.
test('context caches and kill switches fail honestly', () => {
  assert.match(src, /stateEngine\.enabled!==true\?'state_engine_disabled':null/);
  assert.equal((src.match(/W\.__KVPV_UNIVERSAL_HALTED!==true&&/g) || []).length >= 3, true);
  assert.match(src, /analyseCache\.skip===\(options\?\.skipEventHold===true\)/);
  assert.match(src, /panelsCache\.actor===current&&Date\.now\(\)-panelsCache\.at<1000/);
  assert.match(src, /panels\.open=panelsCache\.value\.slice\(\)/);
  assert.match(src, /rawThreshold=Number\(decisionEngine\.threshold\)/);
  assert.match(src, /!map\.label\.includes\('#'\+map\.id\)/);
  assert.match(src, /cast_time_unknown/);
});

// stopAutoPve must cancel/invalidate the pending initialize retry (else the
// old instance resurrects after stop/hot-reload) and must not leave an
// enabled:true zombie when tuVuotStop throws. Transient profile storage
// errors retry after backoff instead of locking the session.
test('autoPve stop is final and profile storage retries', () => {
  assert.match(src, /autoPve\.initToken\+\+;/);
  assert.match(src, /if\(token!==autoPve\.initToken\)return;/);
  assert.match(src, /autoPve\.initTimer=schedule\(attempt,2000\)/);
  assert.match(src, /\}finally\{\n      \/\/ A throw above must not leave enabled:true/);
  assert.match(src, /profileState\.errorAt=Date\.now\(\)/);
  assert.match(src, /Date\.now\(\)-profileState\.errorAt<30000/);
  assert.doesNotMatch(src, /status==='corrupt'\|\|profileState\.status==='error'/);
});

// Suspected-group hardening: resume only after timer exists (rollback on
// timer error), partial contextDiag shape, shadow cap clamp, full guard
// reset, buildPlan native getters degrade instead of throwing.
test('context hardening: resume rollback, partial diag, caps, reset', () => {
  assert.match(src, /let resumed=false;/);
  assert.match(src, /if\(resumed\)try\{daily\.tuVuotStop\?\.\(\);\}catch\(_\)\{\}/);
  assert.match(src, /diag\.tuyetHoc\?\.readyCount===0/);
  assert.match(src, /diag\.phiPhong\?\.enabled!==true/);
  assert.match(src, /shadowCap=Math\.max\(1,Math\.min\(600/);
  assert.match(src, /guardStats\.samples=0;guardStats\.unavailableStreak=0/);
  assert.match(src, /safetyEngine\.backoffs=0;safetyEngine\.maxUnavailableStreak=0/);
  assert.match(src, /let eye=null;try\{eye=__getKVPV6\(\)\?\.status\?\.\(\);\}catch\(_\)\{eye=null;\}/);
});

// Panel open continuously >60s (not user-opened) is named as stuck in the
// context line; firstSeen survives the 1s panels cache, resets on actor
// change, and drops closed panels.
test('context names panels stuck open over 60s', () => {
  assert.match(src, /firstSeen\[id\]=\(panelsCache\.actor===current&&panelsCache\.firstSeen\?\.\[id\]\)\|\|seenAt/);
  assert.match(src, /if\(openForMs>60000\)panels\.stuck\.push\(\{id,openForMs\}\)/);
  assert.match(src, /Panel kẹt: '\+ctx\.panels\.stuck/);
});

// WinMgr native: isOpen != isShow (loading panel). Stuck requires showed.
test('stuck panel requires isShow, not just isOpen', () => {
  assert.match(src, /const showed=panels\.open\.filter\(id=>\{try\{return table\[id\]\?\.isShow!==false;\}catch\(_\)\{return false;\}\}\)/);
  assert.match(src, /USER_UI_UNTIL\|\|0\);\}catch\(_\)\{return true;\}/);
  assert.match(src, /Array\.isArray\(panelsCache\.showed\)&&!panelsCache\.showed\.includes\(id\)/);
  // Permanent HUD panels are in native isPowerModeUnClose; not stuck.
  assert.match(src, /ui\.isPowerModeUnClose\?\.\(id\)===true/);
  assert.match(src, /panelsCache\.unclose\.includes\(id\)/);
  assert.match(src, /676:'ket-noi-lai'/);
  assert.match(src, /panels\.openForMs\[id\]=Math\.max\(0,Date\.now\(\)-since\)/);
  // PANEL_LABELS is one frozen module const, not rebuilt per context().
  assert.equal((src.match(/PANEL_LABELS=Object\.freeze/g) || []).length, 1);
});
