/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const http = require('node-forge/lib/http');

// ---------------------------------------------------------------------------
// Helper utilities for the tests
// ---------------------------------------------------------------------------

/**
 * Creates a very small mock socket that mimics the API used by the http module.
 *
 * @param {boolean} [connected=false]  initial connection state.
 * @returns {object} mock socket.
 */
function createMockSocket(connected = false) {
  const socket = {
    // connection state
    _connected: connected,
    isConnected() {
      return this._connected;
    },

    // placeholders that will be overwritten by _initSocket
    connected: null,
    closed: null,
    data: null,
    error: null,

    // options used by the http implementation
    options: null,
    retries: 0,
    id: Math.random().toString(36).substring(2),

    // methods that the http module expects
    connect(opts) {
      this.connectCalled = true;
      this.connectOpts = opts;
      this._connected = true;
    },
    close() {
      this.closedCalled = true;
    },
    destroy() {
      this.destroyed = true;
    },
    send(data) {
      this.sent = data;
    },
    receive() {
      // not needed for the unit‑tests we write here
      return null;
    },

    // a simple buffer placeholder – the real code replaces this with a forge
    // util buffer after initialization.
    buffer: null
  };
  return socket;
}

/**
 * Simple in‑memory mock for forge.util storage functions.
 */
function createMockStorage() {
  const store = {};

  forge.util.getItem = (flashApi, key, name) => {
    if (store[key] && name in store[key]) {
      return store[key][name];
    }
    return null;
  };
  forge.util.setItem = (flashApi, key, name, value) => {
    if (!store[key]) {
      store[key] = {};
    }
    store[key][name] = value;
  };
  forge.util.clearItems = (flashApi, key) => {
    delete store[key];
  };
  // expose for assertions
  return {
    get: () => store
  };
}

/**
 * Minimal mock socket pool used by http.createClient.
 */
function createMockSocketPool() {
  return {
    flashApi: {},               // required by the http code
    createSocket: () => createMockSocket()
  };
}

// ---------------------------------------------------------------------------
// Tests for internal (non‑exported) helpers – they are exposed on the http
// object with a leading underscore in the real node‑forge source.
// ---------------------------------------------------------------------------

describe('http internal helpers', function () {
  // _normalize --------------------------------------------------------------
  describe('_normalize', function () {
    it('lower‑cases and capitalises first letters after hyphens', function () {
      const norm = http._normalize('content-type');
      assert.strictEqual(norm, 'Content-Type');
      assert.strictEqual(http._normalize('X-My-Header'), 'X-My-Header');
      assert.strictEqual(http._normalize('accept'), 'Accept');
    });
  });

  // _trimString --------------------------------------------------------------
  describe('_trimString', function () {
    it('removes leading and trailing whitespace', function () {
      assert.strictEqual(http._trimString('  hello world  '), 'hello world');
      assert.strictEqual(http._trimString('\t\nfoo\r\n'), 'foo');
    });
  });

  // _createHeader -------------------------------------------------------------
  describe('_createHeader', function () {
    it('creates a header with set/append/get functionality', function () {
      const hdr = http._createHeader();
      hdr.setField('content-type', ' text/html ');
      assert.deepStrictEqual(hdr.fields, { 'Content-Type': ['text/html'] });

      hdr.appendField('set-cookie', 'a=1');
      hdr.appendField('Set-Cookie', 'b=2');
      assert.deepStrictEqual(hdr.fields['Set-Cookie'], ['a=1', 'b=2']);

      assert.strictEqual(hdr.getField('Content-Type'), 'text/html');
      assert.strictEqual(hdr.getField('set-cookie', 1), 'b=2');
      assert.strictEqual(hdr.getField('does-not-exist'), null);
    });
  });

  // _getUtcTime --------------------------------------------------------------
  describe('_getUtcTime', function () {
    it('returns the current time in whole seconds (approx)', function () {
      const now = Math.floor(Date.now() / 1000);
      const utc = http._getUtcTime(new Date());
      // allow a difference of 1 second because of execution delay
      assert.ok(Math.abs(now - utc) <= 1);
    });
  });

  // _getStorageId ------------------------------------------------------------
  describe('_getStorageId', function () {
    it('generates the correct storage id for a client', function () {
      const client = {
        url: new URL('https://example.com:8443/'),
        socketPool: {}
      };
      const id = http._getStorageId(client);
      assert.strictEqual(id, 'forge.http.https.example.com.8443');
    });
  });

  // _hasCookieExpired ---------------------------------------------------------
  describe('_hasCookieExpired', function () {
    it('returns false for a cookie with maxAge -1 (never expires)', function () {
      const cookie = { maxAge: -1, created: 0 };
      assert.strictEqual(http._hasCookieExpired(cookie), false);
    });

    it('detects an expired cookie', function () {
      const now = Math.floor(Date.now() / 1000);
      const cookie = { maxAge: 10, created: now - 20 };
      assert.strictEqual(http._hasCookieExpired(cookie), true);
    });

    it('detects a non‑expired cookie', function () {
      const now = Math.floor(Date.now() / 1000);
      const cookie = { maxAge: 100, created: now - 10 };
      assert.strictEqual(http._hasCookieExpired(cookie), false);
    });
  });

  // _writeCookies -------------------------------------------------------------
  describe('_writeCookies', function () {
    it('adds matching, non‑expired cookies to the request and removes expired ones', function () {
      const now = Math.floor(Date.now() / 1000);
      const client = {
        url: new URL('http://myhost.com/'),
        cookies: {
          sess: {
            '/': { name: 'sess', value: 'abc', path: '/', created: now - 5, maxAge: 10 },
            '/old': { name: 'sess', value: 'old', path: '/old', created: now - 20, maxAge: 5 } // expired
          },
          other: {
            '/': { name: 'other', value: 'xyz', path: '/', created: now - 1, maxAge: 100 }
          }
        },
        removeCookie: (name, path) => {
          client.removed = client.removed || [];
          client.removed.push({ name, path });
        }
      };
      const request = {
        path: '/some/path',
        addCookie: function (c) {
          this.added = this.added || [];
          this.added.push(c);
        }
      };
      http._writeCookies(client, request);
      // only the non‑expired '/' cookie should be added
      assert.deepStrictEqual(request.added, [
        { name: 'sess', value: 'abc', path: '/', created: client.cookies.sess['/'].created, maxAge: 10 },
        { name: 'other', value: 'xyz', path: '/', created: client.cookies.other['/'].created, maxAge: 100 }
      ]);
      // expired cookie should have been removed
      assert.deepStrictEqual(client.removed, [{ name: 'sess', path: '/old' }]);
    });
  });

  // _readCookies --------------------------------------------------------------
  describe('_readCookies', function () {
    it('calls client.setCookie for each cookie returned by response.getCookies', function () {
      const client = {
        setCookie: function (c) {
          this.called = this.called || [];
          this.called.push(c);
        }
      };
      const response = {
        getCookies() {
          return [
            { name: 'a', value: '1' },
            { name: 'b', value: '2' }
          ];
        }
      };
      http._readCookies(client, response);
      assert.deepStrictEqual(client.called, [
        { name: 'a', value: '1' },
        { name: 'b', value: '2' }
      ]);
    });
  });

  // _loadCookies / _saveCookies / _clearCookies -----------------------------
  describe('persistent cookie storage helpers', function () {
    let storage;
    const client = {
      persistCookies: true,
      socketPool: { flashApi: {} },
      url: new URL('http://example.org:8080/'),
      cookies: {}
    };

    beforeEach(function () {
      storage = createMockStorage();
      client.cookies = {}; // reset
    });

    it('_saveCookies stores cookies and _loadCookies restores them', function () {
      client.cookies = {
        test: { '/': { name: 'test', value: '123', path: '/', created: 0, maxAge: 0 } }
      };
      http._saveCookies(client);
      // storage should now contain the cookie object
      const key = http._getStorageId(client);
      assert.ok(storage.get()[key].cookies);
      // wipe client cookies and load again
      client.cookies = {};
      http._loadCookies(client);
      assert.deepStrictEqual(client.cookies, {
        test: { '/': { name: 'test', value: '123', path: '/', created: 0, maxAge: 0 } }
      });
    });

    it('_clearCookies removes stored cookies', function () {
      client.cookies = { a: { '/': { name: 'a', value: 'x', path: '/', created: 0, maxAge: 0 } } };
      http._saveCookies(client);
      const key = http._getStorageId(client);
      assert.ok(storage.get()[key].cookies);
      http._clearCookies(client);
      assert.strictEqual(storage.get()[key], undefined);
    });
  });

  // _doRequest ---------------------------------------------------------------
  describe('_doRequest', function () {
    it('calls socket.connected when already connected', function () {
      const client = {};
      const socket = createMockSocket(true);
      socket.connected = function (e) {
        this.connectedEvent = e;
      };
      socket.options = { request: {} };
      http._doRequest(client, socket);
      assert.ok(socket.connectedEvent);
      assert.strictEqual(socket.connectedEvent.type, 'connect');
      assert.strictEqual(socket.connectedEvent.id, socket.id);
    });

    it('calls socket.connect when not connected', function () {
      const client = {
        url: new URL('http://host.example:1234/'),
        policyPort: 0,
        policyUrl: null
      };
      const socket = createMockSocket(false);
      socket.connect = function (opts) {
        this.connectOpts = opts;
      };
      socket.options = { request: {} };
      http._doRequest(client, socket);
      assert.deepStrictEqual(socket.connectOpts, {
        host: client.url.hostname,
        port: client.url.port,
        policyPort: client.policyPort,
        policyUrl: client.policyUrl
      });
    });
  });

  // _handleNextRequest --------------------------------------------------------
  describe('_handleNextRequest', function () {
    it('moves socket to idle when there are no pending requests', function () {
      const client = { requests: [], idle: [] };
      const socket = createMockSocket();
      socket.buffer = { clear: () => {} };
      http._handleNextRequest(client, socket);
      assert.strictEqual(client.idle.length, 1);
      assert.strictEqual(client.idle[0], socket);
    });

    it('assigns next pending request to the socket', function () {
      const client = {
        requests: [
          { request: { aborted: false }, connected: () => {}, closed: () => {}, headerReady: () => {}, bodyReady: () => {}, error: () => {}, response: {} }
        ],
        idle: []
      };
      const socket = createMockSocket();
      socket.buffer = { clear: () => {} };
      http._handleNextRequest(client, socket);
      assert.strictEqual(socket.options.request.aborted, false);
      assert.strictEqual(socket.retries, 1);
    });
  });

  // _initSocket ---------------------------------------------------------------
  describe('_initSocket', function () {
    let originalWrap;
    before(function () {
      // Save the real TLS wrapper and replace it with a no‑op that returns the socket unchanged.
      originalWrap = forge.tls && forge.tls.wrapSocket;
      if (forge.tls) {
        forge.tls.wrapSocket = (opts) => opts.socket;
      }
    });
    after(function () {
      // Restore original wrapper
      if (forge.tls) {
        forge.tls.wrapSocket = originalWrap;
      }
    });

    it('initialises a non‑TLS socket and pushes it to idle', function () {
      const client = {
        url: new URL('http://example.com/'),
        socketPool: createMockSocketPool(),
        idle: [],
        sockets: []
      };
      const rawSocket = client.socketPool.createSocket();
      http._initSocket(client, rawSocket, null);
      // socket should be stored in client.sockets and client.idle
      assert.strictEqual(client.sockets.length, 1);
      assert.strictEqual(client.idle.length, 1);
      const sock = client.sockets[0];
      assert.ok(sock.buffer); // buffer should be a forge.util buffer
    });

    it('initialises a TLS socket with prime = true and connects it', function () {
      const client = {
        url: new URL('https://secure.example/'),
        socketPool: createMockSocketPool(),
        idle: [],
        sockets: []
      };
      const rawSocket = client.socketPool.createSocket();
      const tlsOptions = {
        caStore: null,
        cipherSuites: null,
        virtualHost: client.url.hostname,
        verify: () => true,
        getCertificate: null,
        getPrivateKey: null,
        getSignature: null,
        prime: true
      };
      http._initSocket(client, rawSocket, tlsOptions);
      // One socket should be created and placed in idle (prime sockets are added
      // to idle after the initial connect call)
      assert.strictEqual(client.sockets.length, 1);
      assert.strictEqual(client.idle.length, 0); // because prime socket is not idle yet
      const sock = client.sockets[0];
      assert.ok(sock.buffer);
      // The mock socket's connect method should have been called
      assert.ok(sock.connectCalled);
    });

    it('initialises a TLS socket with prime = false and adds it to idle', function () {
      const client = {
        url: new URL('https://secure.example/'),
        socketPool: createMockSocketPool(),
        idle: [],
        sockets: []
      };
      const rawSocket = client.socketPool.createSocket();
      const tlsOptions = {
        caStore: null,
        cipherSuites: null,
        virtualHost: client.url.hostname,
        verify: () => true,
        getCertificate: null,
        getPrivateKey: null,
        getSignature: null,
        prime: false
      };
      http._initSocket(client, rawSocket, tlsOptions);
      assert.strictEqual(client.sockets.length, 1);
      assert.strictEqual(client.idle.length, 1);
      const sock = client.sockets[0];
      assert.ok(sock.buffer);
      // No immediate connect call for non‑prime sockets
      assert.ok(!sock.connectCalled);
    });
  });
});
