/**
 * Mocha test suite for the `xhr` module (node-forge).
 *
 * The tests cover:
 *   • Exported API extraction
 *   • Basic functionality of each exported function
 *   • Edge‑cases and exception handling (invalid methods, state errors, etc.)
 *
 * Only Node built‑ins and the `node-forge` package are used.
 */

const assert = require('assert');
const node_forge = require('node-forge');
const path = require('path');

// ---------------------------------------------------------------------------
// Helper: load the module under test with a clean sandbox so we can replace
// internal dependencies (net, http, window, URL, ActiveXObject, DOMParser).
// ---------------------------------------------------------------------------
function loadXhrModule(stubs = {}) {
  // Reset any previous load (important when tests run multiple times)
  delete require.cache[require.resolve('../src/xhr')];

  // Minimal global objects required by the module
  global.window = { location: { protocol: 'https:', host: 'example.com' } };
  global.URL = class {
    constructor(url) {
      try {
        const u = new require('url').URL(url);
        this.origin = u.origin;
      } catch (e) {
        throw new TypeError('Invalid URL');
      }
    }
  };
  global.ActiveXObject = function () { /* no‑op for IE fallback */ };
  global.DOMParser = class {
    parseFromString(str) { return { parsed: str }; }
  };
  global.jQuery = {
    extend: Object.assign,
    each: (obj, fn) => {
      for (const k in obj) fn(k, obj[k]);
    }
  };

  // Stub forge.net and forge.http if provided
  const originalNet = node_forge.net;
  const originalHttp = node_forge.http;
  node_forge.net = Object.assign({}, originalNet, stubs.net);
  node_forge.http = Object.assign({}, originalHttp, stubs.http);

  // Load the module (it attaches itself to `node_forge.xhr`)
  require('../src/xhr'); // adjust path as needed
  const xhr = node_forge.xhr;

  // Restore original objects for other tests
  node_forge.net = originalNet;
  node_forge.http = originalHttp;

  // Clean globals
  delete global.window;
  delete global.URL;
  delete global.ActiveXObject;
  delete global.DOMParser;
  delete global.jQuery;

  return xhr;
}

// ---------------------------------------------------------------------------
// Stubs used by many tests
// ---------------------------------------------------------------------------
function createHttpClientStub(options = {}) {
  const client = {
    url: new URL(options.url || 'https://default.com'),
    cookies: [],
    destroy: () => { client.destroyed = true; },
    setCookie: (c) => client.cookies.push(c),
    getCookie: (name) => client.cookies.find(c => c.name === name) || null,
    removeCookie: (name) => {
      const idx = client.cookies.findIndex(c => c.name === name);
      if (idx !== -1) {
        client.cookies.splice(idx, 1);
        return true;
      }
      return false;
    },
    send: (opts) => {
      // Immediately simulate a successful request
      const fakeResponse = {
        code: 200,
        message: 'OK',
        fields: {
          'Content-Type': ['text/plain'],
          'X-Test': ['value1', 'value2']
        },
        body: 'hello world',
        getField: (name) => {
          const v = fakeResponse.fields[name];
          return Array.isArray(v) ? v[0] : v;
        },
        aborted: false
      };
      // headerReady -> bodyReady -> (no error)
      opts.headerReady({ response: fakeResponse, request: { method: 'GET', path: '/test' } });
      opts.bodyReady({ response: fakeResponse, request: { method: 'GET', path: '/test', connectTime: 10, time: 20 } });
    }
  };
  return client;
}

// ---------------------------------------------------------------------------
// Begin Test Suite
// ---------------------------------------------------------------------------
describe('node-forge xhr module', function () {
  // -----------------------------------------------------------------------
  // 1. Exported functions extraction & basic existence checks
  // -----------------------------------------------------------------------
  it('should export the expected API functions', function () {
    const xhr = loadXhrModule();
    const expected = ['init', 'cleanup', 'setCookie', 'getCookie', 'removeCookie', 'create'];
    expected.forEach(fn => assert.strictEqual(typeof xhr[fn], 'function', `Missing ${fn}`));
  });

  // -----------------------------------------------------------------------
  // 2. init() – basic initialization
  // -----------------------------------------------------------------------
  it('init should create a socket pool and default client without throwing', function () {
    const spStub = { destroy: () => {}, /* other methods not needed */ };
    const clientStub = createHttpClientStub();

    const xhr = loadXhrModule({
      net: { createSocketPool: () => spStub },
      http: { createClient: () => clientStub }
    });

    // No exception means success; we also check that internal vars are set
    // by calling a method that depends on them (create with default client)
    const x = xhr.create();
    assert.strictEqual(typeof x.open, 'function');
  });

  // -----------------------------------------------------------------------
  // 3. cleanup() – ensure resources are destroyed
  // -----------------------------------------------------------------------
  it('cleanup should destroy all clients and the socket pool', function () {
    const sp = { destroy: () => { sp.destroyed = true; } };
    const client1 = createHttpClientStub({ url: 'https://a.com' });
    const client2 = createHttpClientStub({ url: 'https://b.com' });

    const xhr = loadXhrModule({
      net: { createSocketPool: () => sp },
      http: {
        createClient: (opts) => {
          // return a different client depending on origin
          if (opts.url.includes('a.com')) return client1;
          return client2;
        }
      }
    });

    // Initialise twice to register two clients
    xhr.init({ flashId: 'id', url: 'https://a.com' });
    xhr.create({ url: 'https://b.com' }); // forces second client creation

    xhr.cleanup();

    assert.ok(sp.destroyed, 'socket pool not destroyed');
    assert.ok(client1.destroyed, 'first client not destroyed');
    assert.ok(client2.destroyed, 'second client not destroyed');
  });

  // -----------------------------------------------------------------------
  // 4. create() – returns a functional XHR object
  // -----------------------------------------------------------------------
  describe('create()', function () {
    let xhr, x;

    beforeEach(function () {
      const client = createHttpClientStub();
      xhr = loadXhrModule({
        net: { createSocketPool: () => ({ destroy: () => {} }) },
        http: { createClient: () => client }
      });
      x = xhr.create();
    });

    it('should return an object with the XHR interface properties', function () {
      const props = ['onreadystatechange', 'readyState', 'responseText',
        'responseXML', 'status', 'statusText',
        'open', 'setRequestHeader', 'send', 'abort',
        'getAllResponseHeaders', 'getResponseHeader'];
      props.forEach(p => assert.ok(p in x, `missing property ${p}`));
    });

    // -------------------------------------------------------------------
    // open() – valid and invalid methods
    // -------------------------------------------------------------------
    it('open() should accept valid HTTP methods and set state to OPENED', function () {
      x.open('GET', '/path');
      assert.strictEqual(x.readyState, 1); // OPENED
    });

    it('open() should throw for disallowed methods (CONNECT, TRACE, TRACK)', function () {
      assert.throws(() => x.open('CONNECT', '/'), /CONNECT, TRACE and TRACK methods are disallowed/);
      assert.throws(() => x.open('TRACE', '/'), /CONNECT, TRACE and TRACK methods are disallowed/);
      assert.throws(() => x.open('TRACK', '/'), /CONNECT, TRACE and TRACK methods are disallowed/);
    });

    it('open() should throw for unknown methods', function () {
      assert.throws(() => x.open('FOO', '/'), /Invalid method/);
    });

    // -------------------------------------------------------------------
    // setRequestHeader() – state validation
    // -------------------------------------------------------------------
    it('setRequestHeader() should work after open() and before send()', function () {
      x.open('POST', '/path');
      assert.doesNotThrow(() => x.setRequestHeader('Content-Type', 'text/plain'));
    });

    it('setRequestHeader() should throw if called before open()', function () {
      assert.throws(() => x.setRequestHeader('X', 'y'), /XHR not open or sending/);
    });

    it('setRequestHeader() should throw if called after send()', function () {
      x.open('POST', '/path');
      x.send();
      assert.throws(() => x.setRequestHeader('X', 'y'), /XHR not open or sending/);
    });

    // -------------------------------------------------------------------
    // send() – state validation and response handling
    // -------------------------------------------------------------------
    it('send() should transition through states and populate response', function (done) {
      x.onreadystatechange = function () {
        // When DONE, all fields should be filled
        if (x.readyState === 4) { // DONE
          assert.strictEqual(x.status, 200);
          assert.strictEqual(x.statusText, 'OK');
          assert.strictEqual(x.responseText, 'hello world');
          assert.deepStrictEqual(x.getAllResponseHeaders().match(/Content-Type: text\/plain\r\n/), null);
          done();
        }
      };
      x.open('GET', '/test');
      x.send();
    });

    it('send() should throw if called when not OPENED', function () {
      assert.throws(() => x.send(), /XHR not open or sending/);
    });

    // -------------------------------------------------------------------
    // abort() – various readyState branches
    // -------------------------------------------------------------------
    it('abort() should reset to UNSENT when called before send', function () {
      x.open('GET', '/test');
      x.abort();
      assert.strictEqual(x.readyState, 0); // UNSENT
    });

    it('abort() should move to DONE then UNSENT when request already sent', function (done) {
      x.onreadystatechange = function () {
        if (x.readyState === 4) { // DONE after abort
          assert.strictEqual(x.responseText, '');
          assert.strictEqual(x.status, 0);
          // after abort logic finishes, readyState becomes UNSENT
          // (the implementation sets it synchronously)
          assert.strictEqual(x.readyState, 0);
          done();
        }
      };
      x.open('GET', '/test');
      x.send();
      // abort immediately after send – the stub client will still invoke callbacks,
      // but abort sets the flag that clears response.
      x.abort();
    });

    // -------------------------------------------------------------------
    // getAllResponseHeaders() / getResponseHeader()
    // -------------------------------------------------------------------
    it('getAllResponseHeaders() should return formatted header string after response', function (done) {
      x.onreadystatechange = function () {
        if (x.readyState === 4) {
          const all = x.getAllResponseHeaders();
          assert.ok(/Content-Type: text\/plain/.test(all));
          assert.ok(/X-Test: value1/.test(all));
          assert.ok(/X-Test: value2/.test(all));
          done();
        }
      };
      x.open('GET', '/test');
      x.send();
    });

    it('getResponseHeader() should return first value or comma‑joined list', function (done) {
      x.onreadystatechange = function () {
        if (x.readyState === 4) {
          const ct = x.getResponseHeader('Content-Type');
          const xt = x.getResponseHeader('X-Test');
          assert.strictEqual(ct, 'text/plain');
          // multiple values are joined with commas
          assert.strictEqual(xt, 'value1,value2');
          done();
        }
      };
      x.open('GET', '/test');
      x.send();
    });
  });

  // -----------------------------------------------------------------------
  // 5. setCookie(), getCookie(), removeCookie() – basic behaviour
  // -----------------------------------------------------------------------
  describe('Cookie API', function () {
    let xhr, client;

    beforeEach(function () {
      client = createHttpClientStub({ url: 'https://default.com' });
      xhr = loadXhrModule({
        net: { createSocketPool: () => ({ destroy: () => {} }) },
        http: { createClient: () => client }
      });
      // initialise default client
      xhr.init({ flashId: 'id', url: 'https://default.com' });
    });

    it('setCookie without domain should add to default client', function () {
      const cookie = { name: 'c1', value: 'v1' };
      assert.doesNotThrow(() => xhr.setCookie(cookie));
      assert.strictEqual(client.cookies.length, 1);
      assert.strictEqual(client.cookies[0].name, 'c1');
    });

    it('setCookie with matching domain should add to that client', function () {
      // create a second client for another domain
      const otherClient = createHttpClientStub({ url: 'https://other.com' });
      const xhr2 = loadXhrModule({
        net: { createSocketPool: () => ({ destroy: () => {} }) },
        http: {
          createClient: (opts) => {
            if (opts.url.includes('other.com')) return otherClient;
            return client;
          }
        }
      });
      xhr2.init({ flashId: 'id', url: 'https://default.com' });
      const cookie = { name: 'c2', value: 'v2', domain: '.other.com' };
      xhr2.setCookie(cookie);
      assert.strictEqual(otherClient.cookies.length, 1);
      assert.strictEqual(otherClient.cookies[0].name, 'c2');
    });

    it('getCookie without domain should read from default client', function () {
      const cookie = { name: 'c3', value: 'v3' };
      xhr.setCookie(cookie);
      const result = xhr.getCookie('c3');
      assert.deepStrictEqual(result, cookie);
    });

    it('removeCookie should delete cookie and return true when found', function () {
      const cookie = { name: 'c4', value: 'v4' };
      xhr.setCookie(cookie);
      const removed = xhr.removeCookie('c4');
      assert.strictEqual(removed, true);
      const after = xhr.getCookie('c4');
      assert.strictEqual(after, null);
    });

    it('removeCookie should return false when cookie does not exist', function () {
      const removed = xhr.removeCookie('nonexistent');
      assert.strictEqual(removed, false);
    });
  });
});
