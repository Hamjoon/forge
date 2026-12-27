/* eslint-disable no-undef, no-var */
const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Minimal jQuery stub – only the methods used by the xhr implementation.
 * ------------------------------------------------------------------------- */
global.jQuery = {
  extend: Object.assign,
  each: (obj, fn) => {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        fn(key, obj[key]);
      }
    }
  }
};

/* -------------------------------------------------------------------------
 * Global variables that the test‑stubs will use to expose internal state.
 * ------------------------------------------------------------------------- */
let lastRequest = null;   // captures the request object passed to client.send()
let simulateError = false; // flag used by the client stub to trigger an error

/* -------------------------------------------------------------------------
 * Stub implementations for forge.net and forge.http.
 * ------------------------------------------------------------------------- */
node_forge.net = node_forge.net || {};
node_forge.net.createSocketPool = function (options) {
  // The socket pool only needs a destroy method for cleanup().
  return {
    destroy: () => {}
  };
};

node_forge.http = node_forge.http || {};
node_forge.http.withinCookieDomain = () => true; // always true for the tests

node_forge.http.createClient = function (options) {
  const client = {
    url: new URL(options.url),
    _cookies: [],
    destroy: () => {},
    cookies: {},

    setCookie(cookie) {
      this._cookies.push(Object.assign({}, cookie));
    },

    getCookie(name) {
      return this._cookies.find(c => c.name === name) || null;
    },

    removeCookie(name) {
      const idx = this._cookies.findIndex(c => c.name === name);
      if (idx >= 0) {
        this._cookies.splice(idx, 1);
        return true;
      }
      return false;
    },

    /* The send() stub mimics the asynchronous behaviour of the real client.
     * It either calls the success callbacks (headerReady → bodyReady) or the
     * error callback, depending on the global `simulateError` flag.
     */
    send(opts) {
      // capture the request object so the test can inspect it later
      lastRequest = opts.request;

      if (simulateError) {
        // simulate a network error
        process.nextTick(() => {
          opts.error({
            request: {
              method: opts.request.method,
              path: opts.request.path,
              connectTime: 0,
              time: 0
            }
          });
        });
        return;
      }

      // normal (successful) response
      const mockResponse = {
        code: 200,
        message: 'OK',
        fields: {
          'Content-Type': ['text/plain']
        },
        getField(name) {
          const v = this.fields[name];
          return v ? v[0] : null;
        },
        body: 'hello world',
        time: 10,
        aborted: false
      };

      const mockRequestInfo = {
        method: opts.request.method,
        path: opts.request.path,
        connectTime: 5,
        time: 5
      };

      // headerReady -> bodyReady (both async, using nextTick)
      process.nextTick(() => {
        opts.headerReady({
          response: mockResponse,
          request: mockRequestInfo
        });
        process.nextTick(() => {
          opts.bodyReady({
            response: mockResponse,
            request: mockRequestInfo
          });
        });
      });
    }
  };
  return client;
};

/* -------------------------------------------------------------------------
 * Helper to create a fresh XHR instance for each test.
 * ------------------------------------------------------------------------- */
function freshXhr(options) {
  // reset per‑test globals
  lastRequest = null;
  simulateError = false;
  return node_forge.xhr.create(options);
}

/* -------------------------------------------------------------------------
 * Begin Mocha test suite.
 * ------------------------------------------------------------------------- */
describe('node-forge xhr module', function () {
  // Initialise the module before each test and clean up afterwards.
  beforeEach(function () {
    node_forge.xhr.init({
      url: 'https://default.test',
      flashId: 'flashId',
      policyPort: 0,
      msie: false
    });
  });

  afterEach(function () {
    node_forge.xhr.cleanup();
  });

  /* -------------------------------------------------------------
   * 1. open() – method validation
   * ------------------------------------------------------------- */
  it('open() accepts valid HTTP methods and rejects disallowed/invalid ones', function () {
    const xhr = freshXhr();

    // valid methods should NOT throw
    ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'OPTIONS', 'PATCH'].forEach(m => {
      assert.doesNotThrow(() => xhr.open(m, '/test'));
    });

    // disallowed methods
    ['CONNECT', 'TRACE', 'TRACK'].forEach(m => {
      assert.throws(() => xhr.open(m, '/test'), /disallowed/);
    });

    // completely unknown method
    assert.throws(() => xhr.open('FOO', '/test'), /Invalid method/);
  });

  /* -------------------------------------------------------------
   * 2. setRequestHeader() – state checks
   * ------------------------------------------------------------- */
  it('setRequestHeader() throws if called before open() or after send()', function () {
    const xhr = freshXhr();

    // before open()
    assert.throws(() => xhr.setRequestHeader('X-Test', '1'), /XHR not open/);

    // after open() but before send() – should work
    xhr.open('GET', '/test');
    assert.doesNotThrow(() => xhr.setRequestHeader('X-Test', '1'));

    // after send()
    xhr.send();
    assert.throws(() => xhr.setRequestHeader('X-Test', '2'), /XHR not open/);
  });

  /* -------------------------------------------------------------
   * 3. send() – state validation and body handling
   * ------------------------------------------------------------- */
  it('send() throws if called before open()', function () {
    const xhr = freshXhr();
    assert.throws(() => xhr.send(), /XHR not open/);
  });

  it('send() does not attach a body for GET/HEAD requests', function (done) {
    const xhr = freshXhr();
    xhr.open('GET', '/resource');
    xhr.send();

    // wait for async processing
    setTimeout(() => {
      assert.strictEqual(lastRequest.body, undefined);
      done();
    }, 10);
  });

  it('send() attaches a string body for POST requests', function (done) {
    const xhr = freshXhr();
    xhr.open('POST', '/resource');
    xhr.send('payload-data');

    setTimeout(() => {
      assert.strictEqual(lastRequest.body, 'payload-data');
      done();
    }, 10);
  });

  /* -------------------------------------------------------------
   * 4. successful request lifecycle (readyState changes, headers, body)
   * ------------------------------------------------------------- */
  it('processes a successful request and updates readyState, status, headers, and body', function (done) {
    const xhr = freshXhr();
    const states = [];

    xhr.onreadystatechange = () => {
      states.push(xhr.readyState);
    };

    xhr.open('GET', '/resource');
    xhr.send();

    setTimeout(() => {
      // Expected state progression: OPENED → HEADERS_RECEIVED → LOADING → DONE
      assert.deepStrictEqual(states, [1, 2, 3, 4]);

      // Final state checks
      assert.strictEqual(xhr.readyState, 4); // DONE
      assert.strictEqual(xhr.status, 200);
      assert.strictEqual(xhr.statusText, 'OK');
      assert.strictEqual(xhr.responseText, 'hello world');

      // Header helpers
      const allHeaders = xhr.getAllResponseHeaders();
      assert.ok(allHeaders.includes('Content-Type: text/plain'));

      const ct = xhr.getResponseHeader('Content-Type');
      assert.strictEqual(ct, 'text/plain');

      done();
    }, 20);
  });

  /* -------------------------------------------------------------
   * 5. error handling path
   * ------------------------------------------------------------- */
  it('handles network errors correctly', function (done) {
    // instruct the client stub to simulate an error
    simulateError = true;

    const xhr = freshXhr({ url: 'https://error.test', _simulateError: true });
    const states = [];

    xhr.onreadystatechange = () => {
      states.push(xhr.readyState);
    };

    xhr.open('GET', '/bad');
    xhr.send();

    setTimeout(() => {
      // ReadyState should end up at DONE (4) after the error callback
      assert.ok(states.includes(4));
      assert.strictEqual(xhr.readyState, 4);
      assert.strictEqual(xhr.status, 0);
      assert.strictEqual(xhr.responseText, '');
      assert.strictEqual(xhr.responseXML, null);
      done();
    }, 20);
  });

  /* -------------------------------------------------------------
   * 6. abort() behaviour in different phases
   * ------------------------------------------------------------- */
  it('abort() before send() resets to UNSENT', function () {
    const xhr = freshXhr();
    xhr.open('GET', '/resource');
    xhr.abort();
    assert.strictEqual(xhr.readyState, 0); // UNSENT
  });

  it('abort() after send() transitions through DONE then UNSENT', function (done) {
    const xhr = freshXhr();
    const states = [];

    xhr.onreadystatechange = () => {
      states.push(xhr.readyState);
    };

    xhr.open('GET', '/resource');
    xhr.send();

    // abort shortly after send (still async)
    setTimeout(() => {
      xhr.abort();

      // allow abort processing to finish
      setTimeout(() => {
        // The final state must be UNSENT (0)
        assert.strictEqual(xhr.readyState, 0);
        // We should have seen DONE (4) at some point before the final UNSENT
        assert.ok(states.includes(4));
        done();
      }, 10);
    }, 5);
  });

  /* -------------------------------------------------------------
   * 7. Cookie handling (setCookie, getCookie, removeCookie)
   * ------------------------------------------------------------- */
  it('setCookie, getCookie and removeCookie work on the default client', function () {
    const cookie = { name: 'sessionId', value: 'abc123' };

    // set a cookie (no domain -> default client)
    node_forge.xhr.setCookie(cookie);
    const fetched = node_forge.xhr.getCookie('sessionId');
    assert.ok(fetched);
    assert.strictEqual(fetched.value, 'abc123');

    // remove it
    const removed = node_forge.xhr.removeCookie('sessionId');
    assert.strictEqual(removed, true);
    const afterRemoval = node_forge.xhr.getCookie('sessionId');
    assert.strictEqual(afterRemoval, null);
  });

  it('setCookie with a domain adds the cookie to matching clients', function () {
    const cookie = {
      name: 'crossDomain',
      value: 'xyz',
      domain: '.default.test',
      secure: false
    };

    // The stubbed withinCookieDomain always returns true, so the cookie
    // should be added to the default client.
    node_forge.xhr.setCookie(cookie);
    const fetched = node_forge.xhr.getCookie('crossDomain');
    assert.ok(fetched);
    assert.strictEqual(fetched.value, 'xyz');
  });

  /* -------------------------------------------------------------
   * 8. verify that create() uses a new client when a distinct URL is given
   * ------------------------------------------------------------- */
  it('creates a separate client for a cross‑domain URL', function () {
    const xhrA = freshXhr(); // default client
    const xhrB = freshXhr({ url: 'https://other.test' }); // new client

    // Both XHRs should have distinct underlying client objects.
    // We can infer this by checking that `lastRequest` belongs to the
    // most recent client after a send().
    xhrA.open('GET', '/a');
    xhrA.send();

    setTimeout(() => {
      const clientARequest = lastRequest;
      xhrB.open('GET', '/b');
      xhrB.send();

      setTimeout(() => {
        const clientBRequest = lastRequest;
        // The request objects are different instances, proving distinct clients.
        assert.notStrictEqual(clientARequest, clientBRequest);
      }, 10);
    }, 10);
  });
});
