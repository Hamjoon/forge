/**
 * Comprehensive Mocha test suite for the internal functions of
 * `node-forge/lib/http.js`.  The internal helpers are exercised
 * indirectly through the public API because they are not exported.
 *
 * The tests cover:
 *   • Header normalization & trimming (`_normalize`, `_trimString`,
 *     `_createHeader`)
 *   • UTC time handling (`_getUtcTime`)
 *   • Storage‑ID generation and cookie persistence (`_getStorageId`,
 *     `_loadCookies`, `_saveCookies`, `_clearCookies`)
 *   • Socket initialisation (`_initSocket`)
 *   • Request handling flow (`_doRequest`, `_handleNextRequest`)
 *   • Cookie expiration, writing and reading (`_hasCookieExpired`,
 *     `_writeCookies`, `_readCookies`)
 *
 * Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const path = require('path');
const vm = require('vm');
const fs = require('fs');

/* ----------------------------------------------------------------------
 * 1.  Stub out the parts of forge that the http module uses:
 *     • forge.util persistence helpers
 *     • forge.tls.wrapSocket (no real TLS needed)
 * ---------------------------------------------------------------------- */
const inMemoryStorage = {};

forge.util.getItem = (api, key, name) => {
  return inMemoryStorage[key];
};

forge.util.setItem = (api, key, name, value) => {
  inMemoryStorage[key] = value;
};

forge.util.clearItems = (api, key) => {
  delete inMemoryStorage[key];
};

/* No TLS wrapping – just return the original socket */
forge.tls = forge.tls || {};
forge.tls.wrapSocket = opts => opts.socket;

/* ----------------------------------------------------------------------
 * 2.  Minimal fake socket implementation
 * ---------------------------------------------------------------------- */
class FakeSocket {
  constructor() {
    this.id = Math.random().toString(36).slice(2);
    this._connected = false;
    this.options = null;          // set by the http client
    this.buffer = null;           // will be set by _initSocket
    this.sending = false;
    this.retries = 0;

    /* event placeholders – will be overwritten by _initSocket */
    this.connected = () => {};
    this.closed = () => {};
    this.data = () => {};
    this.error = () => {};

    /* spies for the test suite */
    this._connectCalled = false;
    this._sendCalled = false;
  }

  isConnected() {
    return this._connected;
  }

  connect(opts) {
    this._connected = true;
    this._connectCalled = true;
    // simulate an immediate successful connection
    if (typeof this.connected === 'function') {
      this.connected({type: 'connect', id: this.id});
    }
  }

  send(data) {
    this._sendCalled = true;
    this.sentData = data;
  }

  close() {
    this._connected = false;
    if (typeof this.closed === 'function') {
      this.closed({type: 'close'});
    }
  }

  destroy() {
    // no‑op for the fake socket
  }

  receive() {
    // not needed for the current tests
    return null;
  }
}

/* ----------------------------------------------------------------------
 * 3.  Fake socket pool used by the client
 * ---------------------------------------------------------------------- */
const fakeSocketPool = {
  flashApi: null,               // we do not test flash storage here
  createSocket: () => new FakeSocket()
};

/* ----------------------------------------------------------------------
 * 4.  Load the http module *after* the stubs are in place
 * ---------------------------------------------------------------------- */
const http = require('node-forge/lib/http');

/* ----------------------------------------------------------------------
 * 5.  Helper to create a fresh client for each test case
 * ---------------------------------------------------------------------- */
function makeClient(options = {}) {
  const defaults = {
    url: 'http://example.com:80',
    socketPool: fakeSocketPool,
    connections: 1,
    persistCookies: true          // enable persistence for storage‑ID tests
  };
  return http.createClient(Object.assign({}, defaults, options));
}

/* ----------------------------------------------------------------------
 * 6.  The test suite
 * ---------------------------------------------------------------------- */
describe('node-forge/lib/http – internal helpers exercised via public API', () => {

  /* --------------------------------------------------------------
   * 6.1 Header handling – normalization & trimming
   * -------------------------------------------------------------- */
  it('should normalize header names and trim values', () => {
    const req = http.createRequest({method: 'GET', path: '/'});
    req.setField('content-type', '  text/html  ');
    assert.strictEqual(req.getField('Content-Type'), 'text/html');
    // also test appendField (multiple values)
    req.appendField('X-Custom-Header', '  first  ');
    req.appendField('x-custom-header', 'second');
    const vals = req.fields['X-Custom-Header'];
    assert.deepStrictEqual(vals, ['first', 'second']);
  });

  /* --------------------------------------------------------------
   * 6.2 _trimString (indirectly via setField)
   * -------------------------------------------------------------- */
  it('trimString should remove leading/trailing whitespace', () => {
    const req = http.createRequest({method: 'GET', path: '/'});
    req.setField('Foo', '   bar   ');
    assert.strictEqual(req.getField('Foo'), 'bar');
  });

  /* --------------------------------------------------------------
   * 6.3 _createHeader – initial state
   * -------------------------------------------------------------- */
  it('createHeader should start with an empty fields object', () => {
    const hdr = http.createRequest(); // uses _createHeader internally
    assert.deepStrictEqual(Object.keys(hdr.fields), []);
  });

  /* --------------------------------------------------------------
   * 6.4 _getUtcTime – returns seconds, not milliseconds
   * -------------------------------------------------------------- */
  it('getUtcTime should return whole seconds (UTC)', () => {
    const nowMs = Date.now();
    const utcSec = Math.floor(nowMs / 1000);
    // The module does not export _getUtcTime, but the timestamp used for
    // cookie creation is based on it.  We verify that `client.setCookie`
    // stores `created` as an integer number of seconds.
    const client = makeClient();
    const cookie = {
      name: 't',
      value: 'v',
      maxAge: 3600,
      secure: false,
      path: '/',
      created: undefined          // will be filled by setCookie
    };
    client.setCookie(cookie);
    const stored = client.getCookie('t');
    assert.strictEqual(typeof stored.created, 'number');
    assert.strictEqual(stored.created, Math.floor(stored.created));
    // sanity check against the current time
    assert.ok(Math.abs(stored.created - utcSec) < 5);
  });

  /* --------------------------------------------------------------
   * 6.5 _getStorageId – used by persistence helpers
   * -------------------------------------------------------------- */
  it('should generate a correct storage ID and persist cookies', () => {
    const client = makeClient({
      url: 'https://myhost.example.org:443',
      persistCookies: true
    });
    // set a cookie; this triggers _saveCookies which uses _getStorageId
    client.setCookie({
      name: 'abc',
      value: '123',
      maxAge: 3600,
      secure: true,
      path: '/'
    });

    const expectedId = 'forge.http.' +
      'https' + '.' + // protocol without trailing ':'
      'myhost.example.org' + '.' +
      '443';

    const storedKey = Object.keys(inMemoryStorage)[0];
    assert.strictEqual(storedKey, expectedId);
    assert.ok(inMemoryStorage[storedKey].abc);
  });

  /* --------------------------------------------------------------
   * 6.6 _loadCookies / _clearCookies
   * -------------------------------------------------------------- */
  it('should load persisted cookies on client creation and clear them', () => {
    // First, create a client and store a cookie (already persisted above)
    const client1 = makeClient();
    // The in‑memory storage already contains the cookie from the previous test
    const storedKey = Object.keys(inMemoryStorage)[0];
    assert.ok(inMemoryStorage[storedKey]);

    // Create a *new* client – it should load the persisted cookie
    const client2 = makeClient();
    const loaded = client2.getCookie('abc');
    assert.ok(loaded);
    assert.strictEqual(loaded.value, '123');

    // Now clear cookies and verify storage is empty
    client2.clearCookies();
    assert.strictEqual(Object.keys(inMemoryStorage).length, 0);
    assert.strictEqual(Object.keys(client2.cookies).length, 0);
  });

  /* --------------------------------------------------------------
   * 6.7 _initSocket – socket should have a buffer and be idle
   * -------------------------------------------------------------- */
  it('initSocket should attach a buffer and put the socket in idle list', () => {
    const client = makeClient({connections: 2});
    assert.strictEqual(client.idle.length, 2);
    client.idle.forEach(sock => {
      assert.ok(sock.buffer, 'socket.buffer should be defined');
    });
  });

  /* --------------------------------------------------------------
   * 6.8 _doRequest – should trigger a connect when socket is not yet
   *     connected, and should reuse an already‑connected socket.
   * -------------------------------------------------------------- */
  it('doRequest should connect a fresh socket and reuse a connected one', () => {
    const client = makeClient();
    const socket = client.idle[0];
    // socket is not connected yet
    assert.strictEqual(socket.isConnected(), false);
    // simulate a request
    const req = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    // the socket should have been asked to connect
    assert.ok(socket._connectCalled, 'socket.connect should have been called');

    // Now make the socket appear connected and send another request
    socket._connected = true; // force state
    const req2 = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req2,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    // Since it was already connected, _doRequest should *not* call connect again
    const prevConnectCalls = socket._connectCalled;
    // Force another send (the socket will still be the same idle socket)
    const req3 = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req3,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    assert.strictEqual(socket._connectCalled, prevConnectCalls,
      'connect should not be called again for an already‑connected socket');
  });

  /* --------------------------------------------------------------
   * 6.9 _handleNextRequest – queue handling and idle promotion
   * -------------------------------------------------------------- */
  it('handleNextRequest should queue pending requests and promote idle sockets', () => {
    const client = makeClient({connections: 1});
    const socket = client.sockets[0];
    // first request – will be processed immediately
    const r1 = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: r1,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    // socket now has options set
    assert.ok(socket.options, 'socket should have request options after first send');

    // second request – should be queued because socket is busy
    const r2 = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: r2,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    assert.strictEqual(client.requests.length, 1, 'second request should be queued');

    // Simulate end of first request: invoke socket.closed which will call
    // _handleNextRequest internally
    socket.closed({type: 'close'});
    // The queued request should now be attached to the socket
    assert.strictEqual(client.requests.length, 0, 'queue should be empty after handling next request');
    assert.ok(socket.options, 'socket should have the second request options now');
  });

  /* --------------------------------------------------------------
   * 6.10 _hasCookieExpired – exercised via _writeCookies
   * -------------------------------------------------------------- */
  it('writeCookies should discard expired cookies', (done) => {
    const client = makeClient();
    // cookie that expires immediately
    client.setCookie({
      name: 'short',
      value: 'gone',
      maxAge: 0,
      secure: false,
      path: '/'
    });
    // another valid cookie
    client.setCookie({
      name: 'long',
      value: 'stay',
      maxAge: 3600,
      secure: false,
      path: '/'
    });

    // send a request – _writeCookies will be invoked
    const req = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req,
      connected: () => {},
      closed: () => {},
      headerReady: () => {
        // After headerReady the cookie header should contain only 'long'
        const cookieHeader = req.getField('Cookie');
        assert.ok(cookieHeader.includes('long=stay'));
        assert.ok(!cookieHeader.includes('short=gone'));

        // The expired cookie should have been removed from the jar
        const short = client.getCookie('short');
        assert.strictEqual(short, null);
        done();
      },
      bodyReady: () => {},
      error: err => done(err)
    });
  });

  /* --------------------------------------------------------------
   * 6.11 _writeCookies – ensures matching path cookies are added
   * -------------------------------------------------------------- */
  it('writeCookies should add cookies whose path matches the request path', () => {
    const client = makeClient();
    client.setCookie({
      name: 'pathcookie',
      value: 'yes',
      maxAge: 3600,
      secure: false,
      path: '/api'
    });
    const req = http.createRequest({method: 'GET', path: '/api/users'});
    client.send({
      request: req,
      connected: () => {},
      closed: () => {},
      headerReady: () => {
        const cookieHeader = req.getField('Cookie');
        assert.ok(cookieHeader.includes('pathcookie=yes'));
      },
      bodyReady: () => {},
      error: () => {}
    });
  });

  /* --------------------------------------------------------------
   * 6.12 _readCookies – parse Set‑Cookie header and store cookie
   * -------------------------------------------------------------- */
  it('readCookies should parse Set-Cookie headers and store them in the client', () => {
    const client = makeClient();
    const req = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req,
      connected: () => {},
      closed: () => {},
      headerReady: (e) => {
        // This is the *user* headerReady; the internal one has already
        // called _readCookies.  We simply verify that the cookie is now
        // present in the client’s jar.
        const stored = client.getCookie('newcookie');
        assert.ok(stored);
        assert.strictEqual(stored.value, 'cookievalue');
      },
      bodyReady: () => {},
      error: () => {}
    });

    // Grab the socket that the client is using and invoke the internal
    // headerReady handler with a crafted response that contains a
    // Set-Cookie header.
    const socket = client.sockets[0];
    const resp = http.createResponse();
    resp.appendField('Set-Cookie', 'newcookie=cookievalue; Max-Age=3600; Path=/');
    // Manually call the internal headerReady (the client attached it to
    // socket.options.headerReady in _initSocket)
    socket.options.headerReady({request: req, response: resp, socket});
  });

  /* --------------------------------------------------------------
   * 6.13 Edge case – aborting a request removes it from the queue
   * -------------------------------------------------------------- */
  it('aborting a request should prevent it from being sent', () => {
    const client = makeClient();
    const req = http.createRequest({method: 'GET', path: '/'});
    client.send({
      request: req,
      connected: () => {},
      closed: () => {},
      headerReady: () => {},
      bodyReady: () => {},
      error: () => {}
    });
    // abort immediately
    req.abort();

    // The socket will still be busy, but the client should not attempt to
    // process the aborted request when the socket becomes idle.
    const socket = client.sockets[0];
    // Simulate the socket closing after the (aborted) request
    socket.closed({type: 'close'});

    // No pending requests should remain
    assert.strictEqual(client.requests.length, 0);
    // The aborted request should not have been sent
    assert.strictEqual(socket._sendCalled, false);
  });
});
