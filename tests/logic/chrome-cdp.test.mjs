import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
const monitor = require(path.join(ROOT, 'monitor-local.cjs'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('parseBrowserVersion: Chrome / Edge / Chromium / rác', () => {
  assert.deepEqual(
    monitor.parseBrowserVersion({ Browser: 'Chrome/131.0.6778.86', 'User-Agent': 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36' }),
    { name: 'Chrome', version: '131.0.6778.86' });
  assert.deepEqual(
    monitor.parseBrowserVersion({ Browser: 'Edg/131.0.2903.70', 'User-Agent': 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0' }),
    { name: 'Edge', version: '131.0.2903.70' });
  assert.equal(monitor.parseBrowserVersion({ Browser: 'Chromium/130.0.0.0' }).name, 'Chromium');
  assert.equal(monitor.parseBrowserVersion(null), null);
  assert.equal(monitor.parseBrowserVersion({}), null);
  assert.equal(monitor.parseBrowserVersion('Chrome/131'), null);
});

test('cdpErrorMessage nêu cả hai launcher, Chrome trước', () => {
  const msg = monitor.cdpErrorMessage(9222, 'connect ECONNREFUSED 127.0.0.1:9222');
  assert.match(msg, /MO_CHROME_CHONG_THROTTLE\.bat \(Chrome\)/);
  assert.match(msg, /MO_EDGE_CHONG_THROTTLE\.bat \(Edge\)/);
  assert.match(msg, /--remote-debugging-port=9222/);
  assert.ok(msg.indexOf('MO_CHROME') < msg.indexOf('MO_EDGE'));
  assert.doesNotMatch(msg, /Edge CDP/);
});

test('monitor đọc /json/version và hiện tên trình duyệt, không giả định Edge', () => {
  const mon = read('monitor-local.cjs');
  assert.match(mon, /\/json\/version/);
  assert.match(mon, /parseBrowserVersion\(version\)/);
  assert.match(mon, /lastData\.browser\?\.name/);
  assert.doesNotMatch(mon, /Không kết nối được Edge CDP/);
  assert.doesNotMatch(mon, /cửa sổ Edge khác/);
});

test('launcher Chrome: tìm exe mọi đường dẫn, profile game riêng, cờ CDP + chống throttle', () => {
  const bat = read('MO_CHROME_CHONG_THROTTLE.bat');
  assert.match(bat, /KVPV_CHROME_EXE/);
  assert.match(bat, /%ProgramFiles%\\Google\\Chrome\\Application\\chrome\.exe/);
  assert.match(bat, /%ProgramFiles\(x86\)%\\Google\\Chrome\\Application\\chrome\.exe/);
  assert.match(bat, /%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome\.exe/);
  assert.match(bat, /where chrome/);
  // Profile game riêng mặc định, không phải User Data cá nhân.
  assert.match(bat, /KVPV_CHROME_USER_DATA=%USERPROFILE%\\\.kvpv-chrome/);
  assert.doesNotMatch(bat, /set "USER_DATA=%LOCALAPPDATA%\\Google\\Chrome\\User Data"/);
  assert.match(bat, /--user-data-dir="%USER_DATA%"/);
  assert.match(bat, /--remote-debugging-address=127\.0\.0\.1 --remote-debugging-port=%KVPV_CDP_PORT%/);
  assert.match(bat, /if not defined KVPV_CDP_PORT set "KVPV_CDP_PORT=9222"/);
  for (const flag of ['--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding', 'IntensiveWakeUpThrottling', 'CalculateNativeWinOcclusion']) {
    assert.ok(bat.includes(flag), flag);
  }
  // Chỉ chặn Chrome game (đúng user-data-dir), Chrome cá nhân mở song song.
  assert.match(bat, /--user-data-dir=\*%USER_DATA%\*/);
  assert.doesNotMatch(bat, /tasklist \/FI "IMAGENAME eq chrome\.exe"/);
  // Native host registry Chrome + hướng dẫn Load unpacked lần đầu.
  assert.match(bat, /Software\\Google\\Chrome\\NativeMessagingHosts\\com\.kvpv\.localwatch/);
  assert.match(bat, /install\.ps1" -Browser Chrome/);
  assert.match(bat, /Load unpacked/);
});

test('launcher Edge giữ nguyên đường cũ', () => {
  const bat = read('MO_EDGE_CHONG_THROTTLE.bat');
  assert.match(bat, /msedge\.exe/);
  assert.match(bat, /--load-extension="%~dp0edge-addon"/);
  assert.match(bat, /--remote-debugging-port=%KVPV_CDP_PORT%/);
});

test('CAI_DONG_BO_CHROME mở extensions trong profile game riêng', () => {
  const bat = read('CAI_DONG_BO_CHROME.bat');
  assert.match(bat, /KVPV_CHROME_USER_DATA=%USERPROFILE%\\\.kvpv-chrome/);
  assert.match(bat, /--user-data-dir="%KVPV_CHROME_USER_DATA%"/);
  assert.match(bat, /install\.ps1" -Browser Chrome/);
});
