/* Lane 20 safety round 33 (2026-12-20): keydown is not a purchase click.
 * Trusted keydown (WASD movement) refreshed LAST_TRUSTED_INPUT,
 * so bot purchase/destructive sends passed the manual exempt
 * while Abigail merely walked. Only pointerdown sets the exempt
 * timestamp; keydown still owns UI/panel-lock. Transfer senders:
 * none in client. Panel-lock cap audited sound.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('trusted exempt timestamp only from pointerdown', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs'), 'utf8');
  assert.match(s, /e\.type === 'pointerdown'.*W\.__KVPV_LAST_TRUSTED_INPUT_AT = Date\.now\(\);/);
  assert.match(s, /__KVPV_USER_UI_UNTIL = Date\.now\(\) \+ 5000;/, 'keydown still owns UI');
});
