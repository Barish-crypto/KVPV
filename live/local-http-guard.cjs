/* Guard for the loopback control servers (dashboard + monitor).
 * Binding 127.0.0.1 alone does not stop a web page in the user's browser from
 * POSTing to the server (simple requests need no CORS preflight) or a
 * DNS-rebinding name from resolving to loopback. Every request must carry an
 * allowlisted Host; state-changing POSTs additionally need a same-origin
 * Origin, Content-Type: application/json, and the per-process random token
 * that is embedded only in the page this server itself serves. A cross-origin
 * page cannot read that page (CORS) so it cannot learn the token, and a
 * simple request cannot set the token header or JSON content type.
 * A local process running as the user can still read the token; that is the
 * same trust level as CDP/native-host access and is out of scope here.
 */
'use strict';
const crypto = require('node:crypto');

const TOKEN_PLACEHOLDER = '__KVPV_LOCAL_TOKEN__';
const TOKEN_HEADER = 'x-kvpv-token';

function createLocalGuard() {
  const token = crypto.randomBytes(32).toString('hex');

  function allowedHosts(port) {
    return new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  }

  // Returns null when the request may proceed, or {status, error}.
  function checkHost(req, port) {
    if (!allowedHosts(port).has(String(req.headers.host || '').toLowerCase())) {
      return { status: 403, error: 'Host không được phép' };
    }
    return null;
  }

  function checkPost(req, port) {
    const hostError = checkHost(req, port);
    if (hostError) return hostError;
    // Origin must match the exact Host the page was opened with: the UI uses
    // relative URLs, so a localhost page never needs to POST to 127.0.0.1.
    const origin = String(req.headers.origin || '');
    if (origin !== 'http://' + String(req.headers.host || '').toLowerCase()) {
      return { status: 403, error: 'Origin không được phép' };
    }
    const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      return { status: 415, error: 'Content-Type phải là application/json' };
    }
    const presented = Buffer.from(String(req.headers[TOKEN_HEADER] || ''), 'utf8');
    const expected = Buffer.from(token, 'utf8');
    if (presented.length !== expected.length || !crypto.timingSafeEqual(presented, expected)) {
      return { status: 403, error: 'Thiếu hoặc sai token điều khiển local' };
    }
    return null;
  }

  function embedToken(html) {
    return String(html).split(TOKEN_PLACEHOLDER).join(token);
  }

  return { token, checkHost, checkPost, embedToken };
}

module.exports = { createLocalGuard, TOKEN_PLACEHOLDER, TOKEN_HEADER };
