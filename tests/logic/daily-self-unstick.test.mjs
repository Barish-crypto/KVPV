import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Baseline Abigail 2026-12-20: daily tự chạy hết, tự thoát kẹt, tự chuyển
// việc khi hết lượt/hết giờ — không trạng thái nào chờ người reload/reset.
// Các pin dưới đây khoá những đường từng giữ job vô hạn.

const core = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');

function slice(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  assert.notEqual(a, -1, `missing ${startMarker}`);
  const b = src.indexOf(endMarker, a);
  assert.notEqual(b, -1, `missing ${endMarker} after ${startMarker}`);
  return src.slice(a, b);
}

test('redDotTick: lỗi trong follow() tự finish job thay vì ném lặp vô hạn', () => {
  const tick = slice(core, 'function redDotTick(){', 'function timedEntryState');
  // configureTimeline lỗi không được giết cả tick
  assert.match(tick, /try\{configureTimeline\(\);\}\s*catch\(e\)\{diagWarn\('redDotTimeline'/);
  // follow() lỗi -> finish job với backoff hữu hạn, như tick() của 04
  assert.match(tick, /try\{follow\(\);\}\s*catch\(e\)\{diagWarn\('redDotFollow'/);
  assert.match(tick, /if\(job\)finish\(false,'gặp lỗi; bỏ qua tạm 2 phút',120000\)/);
});

test('followHong: bị kéo sang cảnh lạ thì tự bỏ job sau grace 30s', () => {
  const fn = slice(core, 'function followHong(j,t) {', '__esmLocal135');
  assert.match(fn, /j\.target\.foreignAt=j\.target\.foreignAt\|\|t;/);
  assert.match(fn, /if\(t-j\.target\.foreignAt>30000\)\s*return finish\(false,'Hồng Hoang: server chuyển qua cảnh lạ/);
  // về lại trong map thì xoá mốc cảnh lạ, không cộng dồn oan
  assert.match(fn, /j\.target\.foreignAt=0;/);
});

test('followDaoTri: bị kéo sang cảnh lạ thì tự bỏ job sau grace 30s', () => {
  const fn = slice(core, 'function followDaoTri(j,t) {', 'function configureTimeline');
  assert.match(fn, /j\.target\.foreignAt=j\.target\.foreignAt\|\|t;/);
  assert.match(fn, /if\(t-j\.target\.foreignAt>30000\)\s*return finish\(false,'Đào Trì: server chuyển qua cảnh lạ/);
  assert.match(fn, /j\.target\.foreignAt=0;/);
});

test('followTienDuyen: verify/reward ở cảnh lạ vẫn có hạn thoát', () => {
  const fn = slice(core, "if(j.step==='verifyServer'){", "if(j.step==='rewardRefresh'){");
  // verifyServer: timeout xác nhận phải chạy cả khi không ở common scene
  assert.match(fn, /if\(!common\(\)\)\{[\s\S]*?if\(t-j\.at>td925Cfg\.verificationTimeoutMs\)/);
  // các bước reward: cảnh lạ quá grace 30s -> tự finish
  assert.match(fn, /includes\(j\.step\) && !common\(\)\)\{[\s\S]*?j\.target\.foreignAt=j\.target\.foreignAt\|\|t;\s*if\(t-j\.target\.foreignAt>30000\)/);
});

test('bản sao 04 của Hồng Hoang/Đào Trì/Tiên Duyên cũng tự thoát cảnh lạ', () => {
  // 04 là đường engine-owner khi red-dot tắt; fix ở 03 mà bỏ 04 thì job
  // vẫn kẹt vô hạn ở đường còn lại.
  assert.match(engine, /return finish\(false,'Hồng Hoang: server chuyển qua cảnh lạ/);
  assert.match(engine, /return finish\(false,'Đào Trì: server chuyển qua cảnh lạ/);
  assert.match(engine, /return finish\(false,'Tiên Duyên: cảnh lạ khi nhận quà/);
  assert.match(engine, /if\(t-j\.at>td925Cfg\.verificationTimeoutMs\)\{\s*td925\.unverified\+\+;\s*return finish\(false,'Chưa xác nhận phó bản hoàn thành trên server \(cảnh lạ\)'/);
});

test('tick 04: red-dot giành quyền thì nhả job còn sót, không để job ma', () => {
  // ownsProgression() = red-dot enabled. Job 04 còn sót không ai follow nữa:
  // quickState báo bận mãi, 58-idle-daily poll handoff không bao giờ xong.
  // Tick phải tự finish (không backoff: việc không hỏng, chỉ đổi chủ) để
  // 03 adopt/chạy tiếp, rồi mới nhường.
  const tick = slice(engine, 'function tick() {', 'function start(opts) {');
  assert.match(tick, /if\(__getKVPV58\(\)\?\.\ownsProgression\?\.\(\)\)\{\s*if\(job\)\{[\s\S]*?finish\(false,'bàn giao cho vòng chấm đỏ/);
  assert.doesNotMatch(tick, /if\(__getKVPV58\(\)\?\.\ownsProgression\?\.\(\)\)return;/);
});

test('followVinhDu 04: thoát đúng 20:00 như 03, không chờ cờ server-open', () => {
  assert.doesNotMatch(engine, /sinceEnd\*60000>C\.vinhDuExitGraceMs/);
  assert.match(engine, /if\(vinhMinute\(\)>=1200\)\{\s*j\.step='exiting';j\.at=t;/);
});
