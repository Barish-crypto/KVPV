import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Vòng 23: pin gói tích hợp — mọi export khai trong JSON phải tồn
// tại thật trong source, để gói không trôi khỏi code.
test('gói tích hợp khớp source: 11 entry point, mọi export có thật', () => {
  const pack = JSON.parse(readFileSync(
    new URL('../../docs/lane10-ux/goi-tich-hop-lan10.json', import.meta.url), 'utf8',
  ));
  assert.equal(pack.entryPoints.length, 11);
  let exports = 0;
  for (const entry of pack.entryPoints) {
    const source = readFileSync(new URL(`../../${entry.file}`, import.meta.url), 'utf8');
    for (const name of entry.exports) {
      exports += 1;
      assert.match(source, new RegExp(`export (?:function|const) ${name}\\b`), `${entry.file}:${name}`);
    }
  }
  assert.equal(exports, 21);
  assert.ok(pack.boundaries.length >= 4);
});

// Vòng 25: pin audit vòng 24 — không export chết, không trùng tên.
test('audit prototype: 0 export chết, 0 trùng tên export', async () => {
  const { readdirSync } = await import('node:fs');
  const dir = new URL('.', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  const sources = new Map(files.map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]));
  const seen = new Map();
  const dead = [];
  for (const [file, source] of sources) {
    if (file.endsWith('.test.mjs')) continue;
    for (const [, name] of source.matchAll(/export (?:function|const) (\w+)/g)) {
      assert.ok(!seen.has(name), `trùng export ${name}: ${seen.get(name)} + ${file}`);
      seen.set(name, file);
      let refs = 0;
      for (const [other, text] of sources) {
        if (other !== file) refs += text.split(name).length - 1;
      }
      const pack = readFileSync(new URL('../../docs/lane10-ux/goi-tich-hop-lan10.json', import.meta.url), 'utf8');
      refs += pack.split(name).length - 1;
      if (refs === 0) dead.push(`${file}:${name}`);
    }
  }
  assert.deepEqual(dead, []);
});
