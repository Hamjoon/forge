/**
 * Mocha tests for the `xhr` module of the `node-forge` package.
 *
 * The tests cover:
 *  1. Exported API extraction
 *  2. Basic functionality of each exported function
 *  3. Edge‑case and exception handling
 *
 * Only built‑in Node modules and `node-forge` are used.
 */

const assert = require('assert');
const node_forge = require('node-forge');
const xhrApi = node_forge.xhr; // the module under test

// -----------------------------------------------------------------------------
// Helper: simple in‑memory mock for net & http used by the xhr implementation
// -----------------------------------------------------------------------------
/* eslint-disable no-unused-vars */
function installMocks() {
  // ---- net ---------------------------------------------------------------
  // net.createSocketPool must return an object with a `destroy` method.
  node_forge.net = node_forge.net || {};
  node_forge.net.createSocketPool = function (options) {
    return {
      destroy: () => { /* no‑op */ },
      // expose the options so we can assert they were passed correctly
      _options: options
    };
  };

  // ---- http ---------------------------------------------------------------
  // http.createClient must return an object that mimics the real client.
  // It needs:
  //   - url.origin (used as a key in the internal map)
  //   - cookies array (exposed to xhr via headerReady)
  //   - setCookie / getCookie / removeCookie
  //   - send (calls the callbacks supplied by xhr)
  //   - destroy
  node_forge.http = node_forge.http || {};
  node_forge.http.createClient = function (options) {
    const client = {
      url: new URL(options.url),
      socketPool: options.socketPool,
      cookies: [],

      // cookie API – simple in‑memory store
      setCookie(cookie) {
        client.cookies.push(cookie);
      },
      getCookie(name, path) {
        const found = client.cookies.filter(c => c.name === name);
        if (!found.length) return null;
        // if a path is supplied, return the first matching path
        if (path) {
          return found.find(c => c.path === path) || null;
        }
        return found[0];
      },
      removeCookie(name, path) {
        const before = client.cookies.length;
        client.cookies = client.cookies.filter(c => {
          if (c.name !== name) return true;
          if (path && c.path !== path) return true;
          return false;
        });
        return client.cookies.length !== before;
      },

      // send simulates an HTTP round‑trip by invoking the supplied callbacks
      send(opts) {
        // Minimal fake response that satisfies the xhr implementation
        const fakeResponse = {
          code: 200,
          message: 'OK',
          fields: { 'Content-Type': ['text/plain'] },
          body: 'hello world',
          time: 5,
          aborted: false
        };
        const fakeRequest = {
          method: client._lastMethod || 'GET',
          path: client._lastPath || '/',
          connectTime: 0,
          time: 5
        };
        // Header phase
        if (opts.headerReady) {
          opts.headerReady({
            response: fakeResponse,
            request: fakeRequest
          });
        }
        // Body phase
        if (opts.bodyReady) {
          opts.bodyReady({
            response: fakeResponse,
            request: fakeRequest
          });
        }
      },

      destroy() {
        // no‑op for tests
      }
    };

    // store the last request details so the fake send can expose them
    client._storeRequest = function (req) {
      client._lastMethod = req.method;
      client._lastPath = req.path;
    };

    return client;
  };
}

/* eslint-enable no-unused-vars */
// -----------------------------------------------------------------------------
// Begin test suite
// -----------------------------------------------------------------------------
describe('node-forge xhr module', function () {
  // Install mocks once before any test runs
  before(function () {
    installMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Exported functions & signatures
  // -------------------------------------------------------------------------
  describe('Exported API', function () {
    it('should export the expected functions', function () {
      const expected = ['init', 'cleanup', 'setCookie', 'getCookie', 'removeCookie', 'create'];
      expected.forEach(fn => {
        assert.strictEqual(typeof xhrApi[fn], 'function', `${fn} should be a function`);
      });
    });
  });

  // -------------------------------------------------------------------------
  // 2. Basic functionality
  // -------------------------------------------------------------------------
  describe('Basic API behavior', function () {
    const initOpts = {
      url: 'https://example.com',
      flashId: 'flash-id',
      policyPort: 0,
      policyUrl: null,
      msie: false,
      connections: 5
    };

    afterEach(function () {
      // Ensure a clean state between tests
      xhrApi.cleanup();
    });

    it('init should create a default client and socket pool', function () {
      xhrApi.init(initOpts);
      // internal vars are not exposed, but we can verify that a client exists
      // by creating a request without specifying a custom URL.
      const xhr = xhrApi.create();
      assert.strictEqual(typeof xhr, 'object');
      assert.strictEqual(xhr.readyState, 0); // UNSENT
    });

    it('cleanup should destroy client and socket pool', function () {
      xhrApi.init(initOpts);
      // The mock client has a destroy method that does nothing,
      // we just ensure that calling cleanup does not throw.
      assert.doesNotThrow(() => xhrApi.cleanup());
    });

    it('setCookie/getCookie/removeCookie work on default client', function () {
      xhrApi.init(initOpts);
      const cookie = { name: 'test', value: '123', maxAge: 3600 };
      xhrApi.setCookie(cookie);
      const retrieved = xhrApi.getCookie('test');
      assert.deepStrictEqual(retrieved, cookie);
      const removed = xhrApi.removeCookie('test');
      assert.strictEqual(removed, true);
      const afterRemove = xhrApi.getCookie('test');
      assert.strictEqual(afterRemove, null);
    });

    it('create returns a functional XHR object', function (done) {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();

      // Attach a simple onreadystatechange handler to capture state changes
      const states = [];
      xhr.onreadystatechange = function () {
        states.push(xhr.readyState);
        // when DONE we can finish the test
        if (xhr.readyState === 4) {
          try {
            assert.strictEqual(xhr.status, 200);
            assert.strictEqual(xhr.responseText, 'hello world');
            assert.deepStrictEqual(states, [1, 2, 3, 4]); // OPENED → HEADERS_RECEIVED → LOADING → DONE
            done();
          } catch (e) {
            done(e);
          }
        }
      };

      // Open and send a request
      xhr.open('GET', '/test');
      xhr.send();
    });
  });

  // -------------------------------------------------------------------------
  // 3. Edge cases & exception handling
  // -------------------------------------------------------------------------
  describe('Edge cases & error handling', function () {
    const initOpts = {
      url: 'https://example.org',
      flashId: 'flash-id',
      policyPort: 0,
      policyUrl: null,
      msie: false,
      connections: 2
    };

    afterEach(function () {
      xhrApi.cleanup();
    });

    it('open should reject disallowed HTTP methods', function () {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      const disallowed = ['CONNECT', 'TRACE', 'TRACK'];
      disallowed.forEach(method => {
        assert.throws(() => xhr.open(method, '/'), /disallowed/);
      });
      assert.throws(() => xhr.open('INVALID', '/'), /Invalid method/);
    });

    it('setRequestHeader should throw if called before open', function () {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      assert.throws(() => xhr.setRequestHeader('X-Test', 'value'), /XHR not open/);
    });

    it('setRequestHeader should throw after send has been called', function (done) {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      xhr.open('POST', '/data');
      xhr.send('payload');
      // The mock send invokes callbacks synchronously, so by the time we
      // get here the send flag is true.
      assert.throws(() => xhr.setRequestHeader('X-Test', 'value'), /XHR not open or sending/);
      done();
    });

    it('send should throw if called before open', function () {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      assert.throws(() => xhr.send(), /XHR not open/);
    });

    it('send should throw if called twice', function (done) {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      xhr.open('GET', '/once');
      xhr.send();
      assert.throws(() => xhr.send(), /XHR not open or sending/);
      done();
    });

    it('abort should reset the XHR to UNSENT state', function () {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      xhr.open('GET', '/abort');
      xhr.send();
      xhr.abort();
      assert.strictEqual(xhr.readyState, 0); // UNSENT
      assert.strictEqual(xhr.status, 0);
      assert.strictEqual(xhr.responseText, '');
    });

    it('create with an invalid URL should fallback to default client without throwing', function () {
      xhrApi.init(initOpts);
      // The URL constructor will throw; the xhr implementation catches it
      // and continues – we just verify that no exception bubbles up.
      assert.doesNotThrow(() => {
        const xhr = xhrApi.create({ url: '::not-a-valid-url::' });
        // still able to call open/send
        xhr.open('GET', '/fallback');
        xhr.send();
      });
    });

    it('getAllResponseHeaders returns formatted header string after a response', function (done) {
      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) { // DONE
          const all = xhr.getAllResponseHeaders();
          assert.ok(all.includes('Content-Type: text/plain'));
          done();
        }
      };
      xhr.open('GET', '/headers');
      xhr.send();
    });

    it('getResponseHeader returns the correct header value (single & multiple)', function (done) {
      // Extend the mock client to return multiple values for a header
      const originalCreateClient = node_forge.http.createClient;
      node_forge.http.createClient = function (options) {
        const client = originalCreateClient(options);
        client._storeRequest = function (req) {
          client._lastMethod = req.method;
          client._lastPath = req.path;
        };
        // Override send to produce a multi‑value header
        client.send = function (opts) {
          const fakeResponse = {
            code: 200,
            message: 'OK',
            fields: {
              'Set-Cookie': ['a=1', 'b=2'],
              'Content-Type': ['text/plain']
            },
            body: '',
            time: 1,
            aborted: false
          };
          const fakeRequest = { method: 'GET', path: '/', connectTime: 0, time: 1 };
          if (opts.headerReady) opts.headerReady({ response: fakeResponse, request: fakeRequest });
          if (opts.bodyReady) opts.bodyReady({ response: fakeResponse, request: fakeRequest });
        };
        return client;
      };

      xhrApi.init(initOpts);
      const xhr = xhrApi.create();
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          const single = xhr.getResponseHeader('Content-Type');
          const multi = xhr.getResponseHeader('Set-Cookie');
          assert.strictEqual(single, 'text/plain');
          // Multiple values should be comma‑separated
          assert.strictEqual(multi, 'a=1,b=2');
          // Restore original mock
          node_forge.http.createClient = originalCreateClient;
          done();
        }
      };
      xhr.open('GET', '/multi-header');
      xhr.send();
    });
  });
});
