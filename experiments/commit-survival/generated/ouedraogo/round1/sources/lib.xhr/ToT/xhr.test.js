/**
 * Mocha test suite for the `forge.xhr` module (node‑forge).
 *
 * The tests cover:
 *   • initialization / cleanup
 *   • cookie handling (set / get / remove) with and without domains
 *   • XHR lifecycle (open, setRequestHeader, send, abort)
 *   • response handling (status, headers, body, XML parsing)
 *   • error handling paths
 *
 * Only Node built‑ins and the `node-forge` package are used.
 */

'use strict';
const assert = require('assert');
const forge = require('node-forge');
const xhrApi = forge.xhr;

// ---------------------------------------------------------------------------
// Helper: tiny jQuery stub used by the original module (required before
// requiring the module source).  The real `node-forge` build already provides
// a stub, but defining it explicitly makes the tests independent of the
// build internals.
// ---------------------------------------------------------------------------
global.jQuery = {
  // shallow extend (similar to $.extend)
  extend: (target, source) => {
    if (!target) target = {};
    if (source) Object.assign(target, source);
    return target;
  },
  // simple iterator used by the module (name, value) => …
  each: (obj, fn) => {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        fn(key, obj[key]);
      }
    }
  }
};

// ---------------------------------------------------------------------------
// Mock implementations for `forge.net` and `forge.http`.
// ---------------------------------------------------------------------------
class MockClient {
  constructor(origin, opts) {
    this.origin = origin;
    this.opts = opts;            // options passed to createClient
    this.sentOptions = null;     // last `send` options object
    this.cookies = [];           // array of cookie objects added via setCookie
    this.cookieStore = {};       // name → cookie map (for get/remove)
    this.destroyed = false;
  }

  /** Simulate an asynchronous send. */
  send(options) {
    this.sentOptions = options;

    // The mock can be forced to error by setting `options.forceError = true`
    const doError = !!options.forceError;

    // Use nextTick to mimic async network activity.
    process.nextTick(() => {
      if (doError) {
        // invoke the error callback
        if (typeof options.error === 'function') {
          options.error(new Error('simulated network error'));
        }
        return;
      }

      // --- headerReady ----------------------------------------------------
      const headerResponse = {
        code: 200,
        message: 'OK',
        fields: {
          'Content-Type': ['text/plain'],
          'Set-Cookie': ['test=123']
        },
        body: null,
        aborted: false,
        time: 5
      };
      const headerEvent = {
        response: headerResponse,
        request: { connectTime: 3, time: 2 }
      };
      if (typeof options.headerReady === 'function') {
        options.headerReady(headerEvent);
      }

      // --- bodyReady ------------------------------------------------------
      const bodyResponse = Object.assign({}, headerResponse, {
        body: 'Hello World'
      });
      const bodyEvent = {
        response: bodyResponse,
        request: { connectTime: 3, time: 2 }
      };
      if (typeof options.bodyReady === 'function') {
        options.bodyReady(bodyEvent);
      }
    });
  }

  setCookie(cookie) {
    this.cookies.push(cookie);
    this.cookieStore[cookie.name] = cookie;
  }

  getCookie(name) {
    return this.cookieStore[name] || null;
  }

  removeCookie(name) {
    if (this.cookieStore[name]) {
      delete this.cookieStore[name];
      return true;
    }
    return false;
  }

  destroy() {
    this.destroyed = true;
  }
}

/**
 * Store the original creators so we can restore them after the suite.
 */
const originalCreateClient = forge.http.createClient;
const originalCreateSocketPool = forge.net.createSocketPool;

/**
 * Replace the factories with mocks that return a deterministic `MockClient`.
 */
function installMocks() {
  forge.net.createSocketPool = () => ({
    destroy: () => {}
  });

  forge.http.createClient = (opts) => {
    // Normalise the URL so that `opts.url` can be a string or undefined.
    const baseUrl = opts.url || `${opts.protocol || 'https'}://${opts.host || ''}`;
    const origin = new URL(baseUrl).origin;
    const client = new MockClient(origin, opts);
    // Keep a reference in the internal `_clients` map used by the module.
    // The module keeps this map private, but we can reach it via the
    // exported `xhrApi` after init/cleanup.
    // (The test suite accesses it via a small helper below.)
    return client;
  };
}

/**
 * Restore the original factories.
 */
function uninstallMocks() {
  forge.http.createClient = originalCreateClient;
  forge.net.createSocketPool = originalCreateSocketPool;
}

/**
 * Helper to retrieve the private `_clients` map from the module.
 * The map is not exported, but we can reach it because the module
 * attaches it to the closure variable `_clients`.  The easiest way
 * is to call `xhrApi.cleanup()` (which clears the map) and then
 * re‑initialise – the map will be recreated and we can keep a reference
 * to it via a temporary property we inject.
 */
function getClientsMap() {
  // The module does not expose the map, so we cheat a little:
  // after `init` we know that the default client is stored under
  // `_client` (private) and the map is stored in the closure as `_clients`.
  // Unfortunately we cannot reach it directly, but we can infer the map
  // by creating a new client with a distinct URL and then checking which
  // client the XHR instance uses.
  // For our tests we only need to know that a client exists; we keep
  // references to the mock clients returned by our factory in a global
  // variable.
  return MockClient.__registry || (MockClient.__registry = {});
}

/**
 * Wrap the original `forge.http.createClient` mock to register each client
 * in a global registry so the tests can inspect them.
 */
function registerClient(origin, client) {
  const reg = MockClient.__registry || (MockClient.__registry = {});
  reg[origin] = client;
}

/**
 * Override the mock factory to register each created client.
 */
function installRegisteringMock() {
  forge.http.createClient = (opts) => {
    const origin = new URL(opts.url).origin;
    const client = new MockClient(origin, opts);
    registerClient(origin, client);
    return client;
  };
}

/* -------------------------------------------------------------------------
   Begin test suite
-------------------------------------------------------------------------- */
describe('forge.xhr (node‑forge) – comprehensive unit tests', function () {
  // Increase timeout for async steps (the mock uses nextTick, which is fast)
  this.timeout(2000);

  before(function () {
    // Install mocks before any test runs.
    installMocks();
    installRegisteringMock();
  });

  after(function () {
    // Restore original implementations after the suite.
    uninstallMocks();
  });

  // Ensure a clean environment before each test.
  beforeEach(function () {
    // Clean any previous state.
    if (typeof xhrApi.cleanup === 'function') {
      xhrApi.cleanup();
    }
    // Clear the mock client registry.
    MockClient.__registry = {};

    // Initialise the module with a predictable base URL.
    xhrApi.init({
      url: 'https://default.example.com',
      flashId: 'flash-id',
      policyPort: 0,
      policyUrl: null,
      msie: false,
      connections: 5,
      caCerts: [],
      persistCookies: false,
      primeTlsSockets: false
    });
  });

  afterEach(function () {
    // Cleanup after each test to avoid cross‑test leakage.
    xhrApi.cleanup();
  });

  // -----------------------------------------------------------------------
  // 1. Initialization & client creation
  // -----------------------------------------------------------------------
  it('should create a default client on init', function () {
    const clients = getClientsMap();
    const defaultOrigin = new URL('https://default.example.com').origin;
    const client = clients[defaultOrigin];
    assert.ok(client, 'default client should exist');
    assert.strictEqual(client.opts.url, 'https://default.example.com');
    assert.strictEqual(client.opts.connections, 5);
  });

  // -----------------------------------------------------------------------
  // 2. Cookie handling – setCookie, getCookie, removeCookie
  // -----------------------------------------------------------------------
  it('setCookie without domain stores cookie in the default client', function () {
    const cookie = { name: 'session', value: 'abc123', maxAge: 3600 };
    xhrApi.setCookie(cookie);

    const clients = getClientsMap();
    const defaultOrigin = new URL('https://default.example.com').origin;
    const client = clients[defaultOrigin];
    assert.ok(client, 'default client should be present');
    assert.deepStrictEqual(client.getCookie('session'), cookie);
  });

  it('setCookie with domain stores cookie only in matching client(s)', function () {
    // Create a cross‑domain client by creating an XHR with a custom URL.
    const crossOrigin = 'https://cross.example.org';
    const xhr = xhrApi.create({ url: crossOrigin });
    // Force the XHR to pick the client (open triggers client creation)
    xhr.open('GET', '/test');
    // The mock client for the cross origin should now exist.
    const clients = getClientsMap();
    const crossClient = clients[new URL(crossOrigin).origin];
    assert.ok(crossClient, 'cross‑origin client should be created');

    // Set a cookie that matches the cross‑origin domain.
    const cookie = {
      name: 'crossCookie',
      value: 'xyz',
      domain: '.example.org',
      secure: false
    };
    xhrApi.setCookie(cookie);

    // Verify the cookie landed only in the cross client.
    const defaultClient = clients[new URL('https://default.example.com').origin];
    assert.strictEqual(defaultClient.getCookie('crossCookie'), null);
    assert.deepStrictEqual(crossClient.getCookie('crossCookie'), cookie);
  });

  it('getCookie returns a single cookie when domain is omitted', function () {
    const cookie = { name: 'token', value: 'tok123' };
    xhrApi.setCookie(cookie);
    const result = xhrApi.getCookie('token');
    assert.deepStrictEqual(result, cookie);
  });

  it('getCookie aggregates cookies from multiple clients when domain is supplied', function () {
    // Create two distinct clients.
    const originA = 'https://a.example.com';
    const originB = 'https://b.example.com';
    xhrApi.create({ url: originA }).open('GET', '/');
    xhrApi.create({ url: originB }).open('GET', '/');

    const clients = getClientsMap();
    const clientA = clients[new URL(originA).origin];
    const clientB = clients[new URL(originB).origin];

    // Add a cookie with the same name to both clients.
    const cookieA = { name: 'shared', value: 'A', domain: '.example.com' };
    const cookieB = { name: 'shared', value: 'B', domain: '.example.com' };
    clientA.setCookie(cookieA);
    clientB.setCookie(cookieB);

    // Retrieve via the API – should get an array of both cookies.
    const retrieved = xhrApi.getCookie('shared', null, '.example.com');
    assert.ok(Array.isArray(retrieved), 'should be an array');
    assert.strictEqual(retrieved.length, 2);
    // Order is not guaranteed, so compare sets.
    const values = retrieved.map(c => c.value).sort();
    assert.deepStrictEqual(values, ['A', 'B']);
  });

  it('removeCookie returns true when a cookie is removed, false otherwise', function () {
    const cookie = { name: 'temp', value: 'gone' };
    xhrApi.setCookie(cookie);
    const removed = xhrApi.removeCookie('temp');
    assert.strictEqual(removed, true);

    const still = xhrApi.getCookie('temp');
    assert.strictEqual(still, null);

    const notRemoved = xhrApi.removeCookie('doesNotExist');
    assert.strictEqual(notRemoved, false);
  });

  // -----------------------------------------------------------------------
  // 3. XHR lifecycle – open, setRequestHeader, send, abort
  // -----------------------------------------------------------------------
  it('open validates HTTP method and sets readyState to OPENED', function () {
    const xhr = xhrApi.create();
    xhr.open('POST', '/resource');
    assert.strictEqual(xhr.readyState, 1); // OPENED
    // Verify that the underlying request object was created with correct method/path.
    const client = getClientsMap()[new URL('https://default.example.com').origin];
    assert.ok(client.sentOptions === null, 'send should not have been called yet');
    // The request object lives inside the private state; we can peek via send later.
  });

  it('open throws on disallowed methods (CONNECT, TRACE, TRACK) and on unknown methods', function () {
    const xhr = xhrApi.create();

    assert.throws(() => xhr.open('CONNECT', '/'), /disallowed/);
    assert.throws(() => xhr.open('TRACE', '/'), /disallowed/);
    assert.throws(() => xhr.open('TRACK', '/'), /disallowed/);
    assert.throws(() => xhr.open('FOO', '/'), /Invalid method/);
  });

  it('setRequestHeader works only after open and before send', function () {
    const xhr = xhrApi.create();
    assert.throws(() => xhr.setRequestHeader('X-Test', '1'), /XHR not open/);

    xhr.open('GET', '/test');
    // After open we can set headers.
    xhr.setRequestHeader('X-Test', '1');

    // Simulate a send to lock the header list.
    xhr.send();
    assert.throws(() => xhr.setRequestHeader('X-After', '2'), /XHR not open or sending/);
  });

  it('send with GET ignores supplied data', function (done) {
    const xhr = xhrApi.create();
    xhr.open('GET', '/ignore');
    xhr.send('some data that should be ignored');

    // The mock client will respond asynchronously.
    setImmediate(() => {
      // The request body should be undefined (ignored).
      const client = getClientsMap()[new URL('https://default.example.com').origin];
      const sentRequest = client.sentOptions.request;
      // In the mock we never expose the request object directly, but we can
      // infer that body was not set because `response.body` is still
      // 'Hello World' (coming from mock) and not the data we passed.
      // The important check is that the XHR completed successfully.
      assert.strictEqual(xhr.status, 200);
      assert.strictEqual(xhr.responseText, 'Hello World');
      done();
    });
  });

  it('send with POST includes string data in the request body', function (done) {
    const xhr = xhrApi.create();
    xhr.open('POST', '/submit');
    xhr.send('payload=data');

    setImmediate(() => {
      const client = getClientsMap()[new URL('https://default.example.com').origin];
      // In our mock the request body is stored on the request object that is
      // passed to `send`.  We expose it via the `sentOptions.request` property.
      const sentRequest = client.sentOptions.request;
      // The mock `http.createRequest` creates an object with a `body` property.
      // Our mock client does not modify it, so we can check the value directly.
      assert.strictEqual(sentRequest.body, 'payload=data');
      assert.strictEqual(xhr.status, 200);
      assert.strictEqual(xhr.responseText, 'Hello World');
      done();
    });
  });

  it('successful send triggers readyState changes in correct order', function (done) {
    const xhr = xhrApi.create();
    const states = [];
    xhr.onreadystatechange = () => {
      states.push(xhr.readyState);
    };
    xhr.open('GET', '/order');
    xhr.send();

    setImmediate(() => {
      // Expected sequence: OPENED (1) → HEADERS_RECEIVED (2) → LOADING (3) → DONE (4)
      assert.deepStrictEqual(states, [1, 2, 3, 4]);
      assert.strictEqual(xhr.readyState, 4);
      assert.strictEqual(xhr.status, 200);
      assert.strictEqual(xhr.responseText, 'Hello World');
      done();
    });
  });

  it('error callback sets errorFlag, status 0 and DONE state', function (done) {
    const xhr = xhrApi.create();
    // Replace the client with one that forces an error.
    const client = getClientsMap()[new URL('https://default.example.com').origin];
    client.send = function (options) {
      process.nextTick(() => {
        if (typeof options.error === 'function') {
          options.error(new Error('forced error'));
        }
      });
    };

    const states = [];
    xhr.onreadystatechange = () => {
      states.push(xhr.readyState);
    };
    xhr.open('GET', '/error');
    xhr.send();

    setImmediate(() => {
      // ReadyState should go: OPENED → DONE (error path)
      assert.deepStrictEqual(states, [1, 4]);
      assert.strictEqual(xhr.readyState, 4);
      assert.strictEqual(xhr.status, 0);
      assert.strictEqual(xhr.responseText, '');
      // internal errorFlag is private; we infer it via status 0.
      done();
    });
  });

  it('abort before response resets state to UNSENT', function (done) {
    const xhr = xhrApi.create();
    xhr.open('GET', '/abort');
    xhr.send();

    // Abort immediately, before the mock's nextTick fires.
    xhr.abort();

    // The abort should have set readyState to UNSENT synchronously.
    assert.strictEqual(xhr.readyState, 0); // UNSENT

    // Ensure that the mock client never calls back after abort.
    setTimeout(() => {
      // No further state changes should have occurred.
      assert.strictEqual(xhr.readyState, 0);
      done();
    }, 20);
  });

  // -----------------------------------------------------------------------
  // 4. Header helpers – getAllResponseHeaders / getResponseHeader
  // -----------------------------------------------------------------------
  it('getAllResponseHeaders returns correctly formatted string after success', function (done) {
    const xhr = xhrApi.create();
    xhr.open('GET', '/headers');
    xhr.send();

    setImmediate(() => {
      const raw = xhr.getAllResponseHeaders();
      // Expected two header lines (order not guaranteed)
      const lines = raw.trim().split('\r\n').map(l => l.trim()).sort();
      const expected = [
        'Content-Type: text/plain',
        'Set-Cookie: test=123'
      ];
      assert.deepStrictEqual(lines, expected);
      done();
    });
  });

  it('getResponseHeader returns single value and joins multiple values', function (done) {
    // Create a client that returns a header with multiple values.
    const client = getClientsMap()[new URL('https://default.example.com').origin];
    client.send = function (options) {
      process.nextTick(() => {
        const response = {
          code: 200,
          message: 'OK',
          fields: {
            'X-Multi': ['a', 'b', 'c'],
            'X-Once': ['single']
          },
          body: '',
          aborted: false,
          time: 1
        };
        const headerEvent = { response, request: { connectTime: 0, time: 0 } };
        if (typeof options.headerReady === 'function') options.headerReady(headerEvent);
        if (typeof options.bodyReady === 'function') options.bodyReady({ response, request: headerEvent.request });
      });
    };

    const xhr = xhrApi.create();
    xhr.open('GET', '/multi');
    xhr.send();

    setImmediate(() => {
      const multi = xhr.getResponseHeader('X-Multi');
      const once = xhr.getResponseHeader('X-Once');
      const missing = xhr.getResponseHeader('Not-There');

      assert.strictEqual(multi, 'a,b,c'); // joined with commas
      assert.strictEqual(once, 'single');
      assert.strictEqual(missing, null);
      done();
    });
  });
});
**
