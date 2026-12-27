/**
 * Mocha tests for the `xhr` module (node-forge implementation).
 *
 * The tests mock out the networking layer (forge.net and forge.http)
 * so they run completely offline and deterministically.
 *
 * Run with:
 *   mocha xhr.test.js
 */

const assert = require('assert');
const node_forge = require('node-forge');

// ---------------------------------------------------------------------------
//  Mock / stub implementations for forge.net and forge.http
// ---------------------------------------------------------------------------

// flags that let us verify that cleanup was called
let socketPoolDestroyed = false;
let clientDestroyed = false;

// simple in‑memory cookie store used by the fake client
class FakeCookieStore {
  constructor() {
    this._cookies = []; // array of cookie objects
  }
  setCookie(cookie) {
    this._cookies.push(Object.assign({}, cookie));
  }
  getCookie(name) {
    return this._cookies.find(c => c.name === name) || null;
  }
  removeCookie(name) {
    const idx = this._cookies.findIndex(c => c.name === name);
    if (idx >= 0) {
      this._cookies.splice(idx, 1);
      return true;
    }
    return false;
  }
  getAll() {
    return this._cookies.slice();
  }
}

// ---------------------------------------------------------------------------
//  Stub forge.net
// ---------------------------------------------------------------------------
node_forge.net = node_forge.net || {};
node_forge.net.createSocketPool = function (opts) {
  return {
    destroy: function () {
      socketPoolDestroyed = true;
    },
    opts,
  };
};

// ---------------------------------------------------------------------------
//  Stub forge.http
// ---------------------------------------------------------------------------
node_forge.http = node_forge.http || {};

// Helper to decide whether a URL belongs to a cookie domain.
// Very small subset – just enough for the tests.
node_forge.http.withinCookieDomain = function (url, domainOrCookie) {
  const domain = typeof domainOrCookie === 'object' ? domainOrCookie.domain : domainOrCookie;
  if (!domain) {
    return true; // no domain -> default client
  }
  // domain strings in tests start with a dot, e.g. ".example.com"
  const stripped = domain.startsWith('.') ? domain.slice(1) : domain;
  return url.host.endsWith(stripped);
};

node_forge.http.createRequest = function (opts) {
  return {
    method: opts.method,
    path: opts.path,
    fields: {}, // header name -> [value]
    setField: function (name, value) {
      this.fields[name] = [value];
    },
    abort: function () {
      this.aborted = true;
    },
    body: null,
  };
};

node_forge.http.createClient = function (opts) {
  const client = {
    url: new URL(opts.url),
    // a simple cookie store per client
    _cookieStore: new FakeCookieStore(),
    // expose cookies the XHR code expects
    get cookies() {
      // format as a map name -> cookie (not used by tests)
      const map = {};
      client._cookieStore.getAll().forEach(c => (map[c.name] = c));
      return map;
    },
    send: function (options) {
      // Simulate an immediate successful response.
      const fakeResponse = {
        code: 200,
        message: 'OK',
        fields: {
          'Content-Type': ['text/plain'],
          'X-Custom': ['Foo', 'Bar'],
        },
        body: 'hello world',
        getField: function (name) {
          const v = this.fields[name];
          return v ? v[0] : null;
        },
        aborted: false,
        time: 12,
      };
      const fakeRequest = {
        connectTime: 3,
        time: 4,
        // the request object that the XHR code passed in
        // (not used further here)
      };

      // headerReady → bodyReady are called synchronously for the test.
      if (options.headerReady) {
        options.headerReady({ response: fakeResponse, request: options.request });
      }
      if (options.bodyReady) {
        options.bodyReady({ response: fakeResponse, request: fakeRequest });
      }
    },
    destroy: function () {
      clientDestroyed = true;
    },
    setCookie: function (cookie) {
      this._cookieStore.setCookie(cookie);
    },
    getCookie: function (name) {
      return this._cookieStore.getCookie(name);
    },
    removeCookie: function (name) {
      return this._cookieStore.removeCookie(name);
    },
  };
  return client;
};

// ---------------------------------------------------------------------------
//  Now require the module under test (after the stubs are in place)
// ---------------------------------------------------------------------------
const xhr = require('./xhr'); // assumes xhr.test.js lives next to xhr.js

// ---------------------------------------------------------------------------
//  Test suite
// ---------------------------------------------------------------------------
describe('node-forge xhr module', function () {
  // Reset global flags before each test
  beforeEach(function () {
    socketPoolDestroyed = false;
    clientDestroyed = false;
    // Ensure a clean state – call cleanup if a previous test left things open
    if (typeof xhr.cleanup === 'function') {
      try {
        xhr.cleanup();
      } catch (e) {
        // ignore – cleanup may fail if not initialized
      }
    }
  });

  // -------------------------------------------------------------------------
  //  init / cleanup
  // -------------------------------------------------------------------------
  describe('init and cleanup', function () {
    it('should create a socket pool and default client on init', function () {
      const opts = {
        url: 'https://example.com',
        flashId: 'flash',
        policyPort: 0,
        msie: false,
        connections: 5,
      };
      xhr.init(opts);
      // after init the internal client exists – we can verify that a client
      // was created by checking that a client has been stored in the internal map.
      // The map is not exported, but we can indirectly test by creating an XHR
      // without a custom URL and ensuring that send works (which uses the client).
      const x = xhr.create();
      x.open('GET', '/ping');
      x.send();
      // The fake client’s send method runs synchronously, so at this point the
      // response should be populated.
      assert.strictEqual(x.status, 200);
      assert.strictEqual(x.responseText, 'hello world');
    });

    it('cleanup should destroy all clients and the socket pool', function () {
      const opts = {
        url: 'https://example.com',
        flashId: 'flash',
        policyPort: 0,
      };
      xhr.init(opts);
      // create a second client by using a different base URL
      const x2 = xhr.create({ url: 'https://other.com' });
      x2.open('GET', '/');
      x2.send();

      // now clean up
      xhr.cleanup();

      assert.ok(socketPoolDestroyed, 'socket pool destroy called');
      assert.ok(clientDestroyed, 'default client destroy called');
      // After cleanup, creating a new XHR should throw because the default client
      // is gone (the code will attempt to use _client which is null).
      assert.throws(() => {
        const x = xhr.create();
        x.open('GET', '/');
        x.send();
      }, /cannot read property/);
    });
  });

  // -------------------------------------------------------------------------
  //  Cookie handling
  // -------------------------------------------------------------------------
  describe('cookie API', function () {
    beforeEach(function () {
      // initialise the default client
      xhr.init({
        url: 'https://example.com',
        flashId: 'flash',
        policyPort: 0,
      });
    });

    it('setCookie without domain stores cookie in default client', function () {
      const cookie = { name: 'test', value: '123' };
      xhr.setCookie(cookie);
      const retrieved = xhr.getCookie('test');
      assert.deepStrictEqual(retrieved, cookie);
    });

    it('setCookie with domain stores cookie in matching client only', function () {
      // create a second client for a different origin
      const other = xhr.create({ url: 'https://sub.example.org' });
      other.open('GET', '/');
      other.send(); // forces creation of the client

      const cookie = {
        name: 'domained',
        value: 'abc',
        domain: '.example.org', // matches the second client only
        secure: false,
      };
      xhr.setCookie(cookie);
      // default client should NOT have the cookie
      assert.strictEqual(xhr.getCookie('domained'), null);
      // retrieve from the specific domain
      const retrieved = xhr.getCookie('domained', null, '.example.org');
      assert.deepStrictEqual(retrieved, cookie);
    });

    it('removeCookie removes from appropriate client', function () {
      const cookie = { name: 'toremove', value: 'yes' };
      xhr.setCookie(cookie);
      let removed = xhr.removeCookie('toremove');
      assert.strictEqual(removed, true);
      assert.strictEqual(xhr.getCookie('toremove'), null);
    });

    it('getCookie returns multiple cookies when same name exists on different domains', function () {
      // default client cookie
      xhr.setCookie({ name: 'dup', value: 'def' });
      // second client
      const other = xhr.create({ url: 'https://other.com' });
      other.open('GET', '/');
      other.send();
      xhr.setCookie({ name: 'dup', value: 'ghi', domain: '.other.com' });

      const result = xhr.getCookie('dup');
      // Since we called without domain, only default client is examined.
      assert.strictEqual(result.value, 'def');

      const multi = xhr.getCookie('dup', null, '.other.com');
      // When domain is supplied, result may be an array if more than one matches.
      // In our test there is only one match, so we get the single cookie.
      assert.strictEqual(multi.value, 'ghi');
    });
  });

  // -------------------------------------------------------------------------
  //  XHR instance behaviour
  // -------------------------------------------------------------------------
  describe('XHR instance', function () {
    beforeEach(function () {
      xhr.init({
        url: 'https://example.com',
        flashId: 'flash',
        policyPort: 0,
      });
    });

    it('open with a valid method sets state to OPENED and creates request', function () {
      const x = xhr.create();
      let onReadyCalls = 0;
      x.onreadystatechange = () => {
        onReadyCalls++;
      };
      x.open('GET', '/test');
      assert.strictEqual(x.readyState, 1); // OPENED
      assert.strictEqual(onReadyCalls, 1);
      // internal request should have method/path set
      // we can verify by trying to set a header (which would fail if request missing)
      x.setRequestHeader('X-My-Header', 'value');
    });

    it('open throws on invalid HTTP method', function () {
      const x = xhr.create();
      assert.throws(() => x.open('FOO', '/'), /Invalid method/);
    });

    it('open throws on disallowed CONNECT method', function () {
      const x = xhr.create();
      assert.throws(() => x.open('CONNECT', '/'), /disallowed/);
    });

    it('setRequestHeader works only when OPENED and not sent', function () {
      const x = xhr.create();
      x.open('POST', '/data');
      x.setRequestHeader('Content-Type', 'application/json');
      // now send – after send the header should already be present
      x.send('{"a":1}');
      // because the stubbed client sends synchronously, the request is
      // already cleared; we just verify that no exception was thrown.
      assert.strictEqual(x.status, 200);
    });

    it('setRequestHeader throws if called before open', function () {
      const x = xhr.create();
      assert.throws(() => x.setRequestHeader('X', 'Y'), /XHR not open/);
    });

    it('send populates responseText, status and fires readyState changes', function () {
      const x = xhr.create();
      let states = [];
      x.onreadystatechange = () => {
        states.push(x.readyState);
      };
      x.open('GET', '/ping');
      x.send();

      // Expected order: OPENED (from open) -> HEADERS_RECEIVED -> LOADING -> DONE
      assert.deepStrictEqual(states, [1, 2, 3, 4]);
      assert.strictEqual(x.readyState, 4);
      assert.strictEqual(x.status, 200);
      assert.strictEqual(x.responseText, 'hello world');
    });

    it('send with body data for POST stores body correctly', function () {
      const x = xhr.create();
      x.open('POST', '/submit');
      const payload = 'payload data';
      x.send(payload);
      // The stub does not expose the request object directly, but we can
      // confirm that the response was still successful.
      assert.strictEqual(x.status, 200);
    });

    it('abort before send resets state to UNSENT', function () {
      const x = xhr.create();
      x.open('GET', '/willabort');
      x.abort();
      assert.strictEqual(x.readyState, 0); // UNSENT
    });

    it('abort after send transitions through DONE then UNSENT', function () {
      const x = xhr.create();
      let readyCalls = [];
      x.onreadystatechange = () => {
        readyCalls.push(x.readyState);
      };
      x.open('GET', '/abort');
      // manually set the request to a controllable object
      const originalClient = x._state ? x._state.client : null; // not accessible; we rely on stub
      x.send();
      // abort after send (still synchronous in stub)
      x.abort();
      // final state should be UNSENT
      assert.strictEqual(x.readyState, 0);
      // we expect the abort to have caused an extra transition to DONE then UNSENT
      // (the exact number depends on timing, but DONE should appear at least once)
      assert.ok(readyCalls.includes(4), 'DONE state was observed during abort');
    });

    it('getAllResponseHeaders returns correctly formatted string', function () {
      const x = xhr.create();
      x.open('GET', '/headers');
      x.send();
      const hdrs = x.getAllResponseHeaders();
      // The stub returns two headers: Content-Type and X-Custom (twice)
      const expectedLines = [
        'Content-Type: text/plain\r\n',
        'X-Custom: Foo\r\n',
        'X-Custom: Bar\r\n',
      ];
      expectedLines.forEach(line => {
        assert.ok(hdrs.includes(line), `header line ${line.trim()} missing`);
      });
    });

    it('getResponseHeader returns a single value or comma‑joined list', function () {
      const x = xhr.create();
      x.open('GET', '/single');
      x.send();
      const ct = x.getResponseHeader('Content-Type');
      assert.strictEqual(ct, 'text/plain');

      const custom = x.getResponseHeader('X-Custom');
      // The stub stores X-Custom as an array; XHR joins them with commas.
      assert.strictEqual(custom, 'Foo,Bar');
    });
  });
});
