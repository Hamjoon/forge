/**
 * Comprehensive Mocha tests for the internal functions of
 * `node-forge/lib/http.js`.
 *
 * The internal helpers are accessed directly (they are attached to the
 * exported `http` object in the source – the tests assume this export).
 *
 * Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const http = require('node-forge/lib/http'); // the module under test

/* ----------------------------------------------------------------------
 * Helper utilities used by many tests
 * ---------------------------------------------------------------------- */

/**
 * Simple in‑memory mock that mimics the flash storage API used by the
 * cookie helpers.
 */
class MockFlash {
  constructor() {
    this._store = {};
  }
  getItem(api, id, key) {
    return this._store[id] ? this._store[id][key] : undefined;
  }
  setItem(api, id, key, value) {
    if (!this._store[id]) this._store[id] = {};
    this._store[id][key] = value;
  }
  clearItems(api, id) {
    delete this._store[id];
  }
}

/**
 * Minimal mock socket used for `_doRequest`, `_handleNextRequest`,
 * `_initSocket` and related helpers.
 */
function createMockSocket(opts = {}) {
  const socket = {
    id: opts.id || 'sock1',
    isConnected: () => !!socket._connected,
    connect: opts.connect || function () { socket._connected = true; },
    connected: opts.connected || function () { socket._connected = true; },
    close: opts.close || function () { socket._connected = false; },
    send: opts.send || function () { },
    receive: opts.receive || function () { return null; },
    buffer: {
      clear: () => { socket.buffer.cleared = true; },
      putBytes: () => { },
      getBytes: () => { return null; },
      data: '',
      read: 0,
      length: () => 0
    },
    options: null,
    retries: 0,
    sending: false
  };
  return socket;
}

/* ----------------------------------------------------------------------
 * 1. _normalize
 * ---------------------------------------------------------------------- */
describe('_normalize', function () {
  it('should lowercase and capitalize first char and after hyphens', function () {
    const cases = {
      'content-type': 'Content-Type',
      'CONTENT-LENGTH': 'Content-Length',
      'X-Custom-Header': 'X-Custom-Header',
      'accept': 'Accept',
      '': ''
    };
    for (const [input, expected] of Object.entries(cases)) {
      assert.strictEqual(http._normalize(input), expected);
    }
  });

  it('should handle non‑string input gracefully (coerce to string)', function () {
    assert.strictEqual(http._normalize(12345), '12345');
    assert.strictEqual(http._normalize(null), 'Null');
  });
});

/* ----------------------------------------------------------------------
 * 2. _getStorageId
 * ---------------------------------------------------------------------- */
describe('_getStorageId', function () {
  it('should build a storage id from client.url components', function () {
    const client = {
      url: new URL('https://example.com:8443/path')
    };
    const id = http._getStorageId(client);
    assert.strictEqual(id, 'forge.http.https.example.com.8443');
  });
});

/* ----------------------------------------------------------------------
 * 3. Cookie persistence helpers (_loadCookies, _saveCookies, _clearCookies)
 * ---------------------------------------------------------------------- */
describe('Cookie persistence helpers', function () {
  let flash, client;

  beforeEach(function () {
    flash = new MockFlash();
    client = {
      persistCookies: true,
      socketPool: { flashApi: flash },
      url: new URL('http://myhost:8080')
    };
  });

  it('_loadCookies should populate client.cookies when storage exists', function () {
    const stored = { cookies: { test: { '/': { name: 'test', value: '1' } } } };
    flash.setItem(null, http._getStorageId(client), 'cookies', stored.cookies);
    http._loadCookies(client);
    assert.deepStrictEqual(client.cookies, stored.cookies);
  });

  it('_loadCookies should leave cookies empty when storage missing', function () {
    http._loadCookies(client);
    assert.deepStrictEqual(client.cookies, {});
  });

  it('_saveCookies should store cookies when persistCookies=true', function () {
    client.cookies = { foo: { '/': { name: 'foo', value: 'bar' } } };
    http._saveCookies(client);
    const stored = flash.getItem(null, http._getStorageId(client), 'cookies');
    assert.deepStrictEqual(stored, client.cookies);
  });

  it('_clearCookies should remove stored cookies', function () {
    client.cookies = { a: { '/': { name: 'a', value: '1' } } };
    http._saveCookies(client); // store first
    http._clearCookies(client);
    const after = flash.getItem(null, http._getStorageId(client), 'cookies');
    assert.strictEqual(after, undefined);
  });

  it('helpers should silently ignore flash errors (simulated by throwing)', function () {
    // replace flash with a broken implementation
    client.socketPool.flashApi = {
      getItem: () => { throw new Error('boom'); },
      setItem: () => { throw new Error('boom'); },
      clearItems: () => { throw new Error('boom'); }
    };
    // should not throw
    assert.doesNotThrow(() => http._loadCookies(client));
    assert.doesNotThrow(() => http._saveCookies(client));
    assert.doesNotThrow(() => http._clearCookies(client));
  });
});

/* ----------------------------------------------------------------------
 * 4. _doRequest
 * ---------------------------------------------------------------------- */
describe('_doRequest', function () {
  it('should call socket.connected when already connected', function (done) {
    const client = {};
    const socket = createMockSocket({
      connected: function (e) {
        assert.strictEqual(e.type, 'connect');
        assert.strictEqual(e.id, socket.id);
        done();
      }
    });
    socket._connected = true; // simulate already connected
    http._doRequest(client, socket);
  });

  it('should call socket.connect when not connected', function (done) {
    const client = {
      url: new URL('http://host:1234'),
      policyPort: 0,
      policyUrl: null
    };
    const socket = createMockSocket({
      connect: function (opts) {
        assert.strictEqual(opts.host, client.url.hostname);
        assert.strictEqual(opts.port, client.url.port);
        assert.strictEqual(opts.policyPort, client.policyPort);
        assert.strictEqual(opts.policyUrl, client.policyUrl);
        done();
      }
    });
    http._doRequest(client, socket);
  });
});

/* ----------------------------------------------------------------------
 * 5. _handleNextRequest
 * ---------------------------------------------------------------------- */
describe('_handleNextRequest', function () {
  it('should move socket to idle when no pending requests', function () {
    const client = { requests: [], idle: [] };
    const socket = createMockSocket();
    http._handleNextRequest(client, socket);
    assert.strictEqual(client.idle.length, 1);
    assert.strictEqual(client.idle[0], socket);
    assert.strictEqual(socket.options, null);
  });

  it('should dequeue a pending request, set retries and invoke _doRequest', function (done) {
    const client = {
      requests: [{ request: { aborted: false }, connected: () => {} }],
      idle: []
    };
    const socket = createMockSocket();
    // stub _doRequest to verify it is called with our socket
    const originalDoRequest = http._doRequest;
    http._doRequest = function (c, s) {
      assert.strictEqual(c, client);
      assert.strictEqual(s, socket);
      // restore original and finish
      http._doRequest = originalDoRequest;
      done();
    };
    http._handleNextRequest(client, socket);
    assert.strictEqual(socket.retries, 1);
    assert.strictEqual(socket.options, client.requests[0]); // after shift, options set
  });
});

/* ----------------------------------------------------------------------
 * 6. _initSocket (TLS & non‑TLS paths)
 * ---------------------------------------------------------------------- */
describe('_initSocket', function () {
  it('should initialise a non‑TLS socket and add it to client.idle', function () {
    const client = {
      sockets: [],
      idle: [],
      url: new URL('http://example.com')
    };
    const socket = createMockSocket();
    http._initSocket(client, socket, null);
    assert.strictEqual(client.sockets.length, 1);
    assert.strictEqual(client.idle.length, 1);
    assert.ok(socket.buffer);
  });

  it('should wrap a TLS socket, prime if requested, otherwise push to idle', function () {
    const client = {
      sockets: [],
      idle: [],
      url: new URL('https://secure.com')
    };
    const rawSocket = createMockSocket();
    const tlsOptions = {
      caStore: null,
      cipherSuites: null,
      virtualHost: 'secure.com',
      verify: () => true,
      prime: true // prime the socket
    };
    // stub forge.tls.wrapSocket to just return the raw socket (simplify)
    const originalWrap = require('node-forge/lib/tls').wrapSocket;
    require('node-forge/lib/tls').wrapSocket = (opts) => {
      // ensure options are passed through
      assert.strictEqual(opts.virtualHost, tlsOptions.virtualHost);
      return rawSocket;
    };
    http._initSocket(client, rawSocket, tlsOptions);
    // after priming, socket should be in client.idle (not connected yet)
    assert.strictEqual(client.idle.length, 0);
    // socket should have been added to client.sockets
    assert.strictEqual(client.sockets.length, 1);
    // restore original wrapper
    require('node-forge/lib/tls').wrapSocket = originalWrap;
  });
});

/* ----------------------------------------------------------------------
 * 7. _hasCookieExpired
 * ---------------------------------------------------------------------- */
describe('_hasCookieExpired', function () {
  it('should return false for never‑expire cookie (maxAge === -1)', function () {
    const cookie = { maxAge: -1 };
    assert.strictEqual(http._hasCookieExpired(cookie), false);
  });

  it('should detect an already‑expired cookie', function () {
    const now = Math.floor(Date.now() / 1000);
    const cookie = { maxAge: 0, created: now - 10 };
    assert.strictEqual(http._hasCookieExpired(cookie), true);
  });

  it('should return false for a cookie that has not yet expired', function () {
    const now = Math.floor(Date.now() / 1000);
    const cookie = { maxAge: 30, created: now };
    assert.strictEqual(http._hasCookieExpired(cookie), false);
  });
});

/* ----------------------------------------------------------------------
 * 8. _writeCookies
 * ---------------------------------------------------------------------- */
describe('_writeCookies', function () {
  it('should add matching cookies to request and purge expired ones', function () {
    const client = {
      url: new URL('http://host'),
      cookies: {
        sess: {
          '/': {
            name: 'sess',
            value: 'abc',
            path: '/',
            maxAge: 1000,
            created: Math.floor(Date.now() / 1000) - 10
          }
        },
        old: {
          '/': {
            name: 'old',
            value: 'def',
            path: '/',
            maxAge: 0,
            created: Math.floor(Date.now() / 1000) - 1000
          }
        }
      },
      removeCookie: function (name, path) {
        delete client.cookies[name];
      }
    };
    const request = {
      path: '/',
      addCookie: function (c) {
        this._added = this._added || [];
        this._added.push(c);
      }
    };
    http._writeCookies(client, request);
    // only the non‑expired cookie should be added
    assert.deepStrictEqual(request._added, [client.cookies.sess['/']]);
    // expired cookie should be removed from client.cookies
    assert.ok(!client.cookies.old);
  });
});

/* ----------------------------------------------------------------------
 * 9. _readCookies
 * ---------------------------------------------------------------------- */
describe('_readCookies', function () {
  it('should call client.setCookie for each cookie returned by response', function () {
    const client = {
      setCookie: function (c) {
        this._called = this._called || [];
        this._called.push(c);
      }
    };
    const response = {
      getCookies: function () {
        return [{ name: 'a', value: '1' }, { name: 'b', value: '2' }];
      }
    };
    http._readCookies(client, response);
    assert.deepStrictEqual(client._called, [{ name: 'a', value: '1' }, { name: 'b', value: '2' }]);
  });

  it('should ignore exceptions thrown by client.setCookie', function () {
    const client = {
      setCookie: function () {
        throw new Error('bad cookie');
      }
    };
    const response = {
      getCookies: function () {
        return [{ name: 'x', value: 'y' }];
      }
    };
    assert.doesNotThrow(() => http._readCookies(client, response));
  });
});

/* ----------------------------------------------------------------------
 * 10. _trimString
 * ---------------------------------------------------------------------- */
describe('_trimString', function () {
  it('should remove leading and trailing whitespace', function () {
    const input = '  \tHello World \n  ';
    assert.strictEqual(http._trimString(input), 'Hello World');
  });

  it('should return empty string when input is only whitespace', function () {
    assert.strictEqual(http._trimString('   \n\t'), '');
  });
});

/* ----------------------------------------------------------------------
 * 11. _createHeader
 * ---------------------------------------------------------------------- */
describe('_createHeader', function () {
  it('should set, get and append fields with proper normalization', function () {
    const hdr = http._createHeader();
    hdr.setField('content-type', 'text/plain');
    assert.strictEqual(hdr.getField('Content-Type'), 'text/plain');

    hdr.appendField('Set-Cookie', 'a=1');
    hdr.appendField('Set-Cookie', 'b=2');
    assert.deepStrictEqual(hdr.getField('set-cookie', 0), 'a=1');
    assert.deepStrictEqual(hdr.getField('set-cookie', 1), 'b=2');
  });
});

/* ----------------------------------------------------------------------
 * 12. _getUtcTime
 * ---------------------------------------------------------------------- */
describe('_getUtcTime', function () {
  it('should return epoch seconds (integer) regardless of timezone', function () {
    const d = new Date('2020-01-01T00:00:00Z');
    const utcSec = http._getUtcTime(d);
    // 2020‑01‑01 00:00:00 UTC = 1577836800 seconds
    assert.strictEqual(utcSec, 1577836800);
  });
});

/* ----------------------------------------------------------------------
 * 13. Public API integration test (createRequest / createResponse)
 * ---------------------------------------------------------------------- */
describe('Public API integration', function () {
  it('createRequest should produce a valid HTTP request string', function () {
    const req = http.createRequest({
      method: 'GET',
      path: '/test',
      version: 'HTTP/1.1',
      headers: [{ 'User-Agent': 'MochaTest' }]
    });
    const str = req.toString();
    assert.ok(str.startsWith('GET /test HTTP/1.1\r\n'));
    assert.ok(str.includes('User-Agent: MochaTest\r\n'));
    // default headers must be present
    assert.ok(str.includes('Accept: */*\r\n'));
    assert.ok(str.includes('Connection: keep-alive\r\n'));
  });

  it('createResponse should parse a simple HTTP response header', function () {
    const resp = http.createResponse();
    const raw = 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n\r\n';
    // simulate feeding the raw bytes into a forge buffer
    const buf = require('node-forge/lib/util').createBuffer(raw);
    resp.readHeader(buf);
    assert.strictEqual(resp.version, 'HTTP/1.1');
    assert.strictEqual(resp.code, 200);
    assert.strictEqual(resp.getField('Content-Type'), 'text/plain');
    assert.strictEqual(resp.headerReceived, true);
  });
});
