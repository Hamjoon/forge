/**
 * Comprehensive Mocha test suite for `node-forge/lib/socket`.
 *
 * The tests cover:
 *   • Exported API functions and their signatures.
 *   • Basic functionality of each method.
 *   • Edge‑cases and error handling (missing options, policy precedence,
 *     msie flag behaviour, etc.).
 *
 * The suite uses only Node built‑in modules (`assert`) and the `node-forge`
 * package itself.  A lightweight mock of the Flash `SocketPool` API is
 * injected via a global `document` object.
 */

const assert = require('assert');
const forge = require('node-forge');
const socket = require('node-forge/lib/socket'); // the exported `net` object

describe('node-forge/lib/socket (socket module)', function () {
  // -------------------------------------------------------------------------
  // Helper: mock Flash socket‑pool API
  // -------------------------------------------------------------------------
  const FLASH_ID = 'mockFlash';
  let flashMock;

  /**
   * Returns a fresh mock flash API that records every call.
   */
  function createFlashMock() {
    const calls = {
      init: [],
      subscribe: [],
      cleanup: [],
      create: [],
      destroy: [],
      connect: [],
      close: [],
      isConnected: [],
      send: [],
      receive: [],
      getBytesAvailable: []
    };

    return {
      // API methods -----------------------------------------------------------
      init: (opts) => calls.init.push(opts),
      subscribe: (event, handler) => calls.subscribe.push({ event, handler }),
      cleanup: () => calls.cleanup.push(true),

      create: () => {
        const id = `sock${calls.create.length + 1}`;
        calls.create.push(id);
        return id;
      },
      destroy: (id) => calls.destroy.push(id),

      connect: (id, host, port, policyPort, policyUrl) =>
        calls.connect.push({ id, host, port, policyPort, policyUrl }),

      close: (id) => calls.close.push(id),

      isConnected: (id) => {
        calls.isConnected.push(id);
        // arbitrary deterministic result for testing
        return id.endsWith('1');
      },

      send: (id, data) => {
        calls.send.push({ id, data });
        return true; // always succeed in mock
      },

      receive: (id, count) => {
        calls.receive.push({ id, count });
        // Return base64 of 'hello' when count > 0, otherwise null
        return {
          rval: count > 0 ? forge.util.encode64('hello') : null
        };
      },

      getBytesAvailable: (id) => {
        calls.getBytesAvailable.push(id);
        return 5; // constant for tests
      },

      // expose recorded calls for assertions
      __calls: calls
    };
  }

  // -------------------------------------------------------------------------
  // Global test setup / teardown
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Install a fresh mock flash API and a minimal document stub
    flashMock = createFlashMock();
    global.document = {
      getElementById: (id) => {
        // The real implementation expects a valid DOM element ID.
        // We assert that the code passes the expected FLASH_ID.
        assert.strictEqual(id, FLASH_ID);
        return flashMock;
      }
    };

    // Ensure a clean socket‑pool registry before each test
    socket.net.socketPools = {};
  });

  afterEach(function () {
    // Clean up the global document stub
    delete global.document;
  });

  // -------------------------------------------------------------------------
  // 1. Exported functions & basic creation
  // -------------------------------------------------------------------------
  describe('Exported API', function () {
    it('should expose createSocketPool, destroySocketPool and createSocket', function () {
      assert.strictEqual(typeof socket.createSocketPool, 'function');
      assert.strictEqual(typeof socket.destroySocketPool, 'function');
      assert.strictEqual(typeof socket.createSocket, 'function');
    });
  });

  // -------------------------------------------------------------------------
  // 2. net.createSocketPool()
  // -------------------------------------------------------------------------
  describe('net.createSocketPool(options)', function () {
    it('creates a pool with default options (msie = false)', function () {
      const sp = socket.createSocketPool({
        flashId: FLASH_ID,
        policyPort: 1234,
        policyUrl: 'http://example.com/policy',
        msie: false
      });

      // pool is stored under the provided flash ID
      assert.strictEqual(socket.net.socketPools[FLASH_ID], sp);
      // default properties
      assert.strictEqual(sp.id, FLASH_ID);
      assert.strictEqual(sp.policyPort, 1234);
      assert.strictEqual(sp.policyUrl, 'http://example.com/policy');
      // flash API must have been initialised with marshallExceptions = true
      // because msie === false → !msie === true
      assert.deepStrictEqual(flashMock.__calls.init[0], { marshallExceptions: true });
      // three socket‑specific event subscriptions + two error events = 5
      const subscribedEvents = flashMock.__calls.subscribe.map(c => c.event).sort();
      assert.deepStrictEqual(subscribedEvents, ['connect', 'close', 'ioError', 'securityError', 'socketData']);
    });

    it('creates a pool with msie = true and uses setTimeout in the handler', function (done) {
      const sp = socket.createSocketPool({
        flashId: FLASH_ID,
        msie: true
      });

      // Verify that the handler uses setTimeout (asynchronous)
      const socketObj = sp.createSocket({
        connected: (e) => {
          // This callback should be invoked asynchronously
          assert.strictEqual(e.type, 'connect');
          done();
        }
      });

      // Simulate a flash event that would fire the handler
      const event = { id: socketObj.id, type: 'connect' };
      sp.handler(event); // should schedule setTimeout -> invoke connected()
    });

    it('throws when flashId is missing (document.getElementById receives undefined)', function () {
      assert.throws(() => {
        socket.createSocketPool({ policyPort: 123 });
      }, /assertion/i); // our mock asserts that id === FLASH_ID, so it will fail
    });
  });

  // -------------------------------------------------------------------------
  // 3. SocketPool methods (sp.destroy, sp.createSocket)
  // -------------------------------------------------------------------------
  describe('SocketPool instance methods', function () {
    let sp;
    beforeEach(function () {
      sp = socket.createSocketPool({ flashId: FLASH_ID });
    });

    it('sp.createSocket() returns a socket with the expected API', function () {
      const s = sp.createSocket({});
      assert.ok(s);
      assert.strictEqual(typeof s.id, 'string');
      assert.strictEqual(typeof s.destroy, 'function');
      assert.strictEqual(typeof s.connect, 'function');
      assert.strictEqual(typeof s.close, 'function');
      assert.strictEqual(typeof s.isConnected, 'function');
      assert.strictEqual(typeof s.send, 'function');
      assert.strictEqual(typeof s.receive, 'function');
      assert.strictEqual(typeof s.bytesAvailable, 'function');
    });

    it('socket default handlers are no‑ops when not supplied', function () {
      const s = sp.createSocket({});
      // Calling the handlers should not throw
      s.connected({});
      s.closed({});
      s.data({});
      s.error({});
    });

    it('socket custom handlers are stored and invoked', function (done) {
      let called = false;
      const s = sp.createSocket({
        data: (e) => {
          called = true;
          assert.strictEqual(e.type, 'socketData');
        }
      });

      // trigger a data event via the pool handler
      const evt = { id: s.id, type: 'socketData' };
      sp.handler(evt);
      // The handler runs synchronously when msie === false
      assert.ok(called);
      done();
    });

    it('sp.destroy() removes the pool and cleans up sockets', function () {
      const s1 = sp.createSocket({});
      const s2 = sp.createSocket({});
      assert.strictEqual(Object.keys(sp.sockets).length, 2);

      sp.destroy();

      // pool should be removed from the registry
      assert.strictEqual(socket.net.socketPools[FLASH_ID], undefined);
      // sockets map cleared
      assert.deepStrictEqual(sp.sockets, {});
      // flash API cleanup called
      assert.strictEqual(flashMock.__calls.cleanup.length, 1);
      // each socket's destroy should have been called
      // (the mock records destroy calls)
      assert.deepStrictEqual(flashMock.__calls.destroy.sort(), [s1.id, s2.id].sort());
    });
  });

  // -------------------------------------------------------------------------
  // 4. Socket instance behaviour
  // -------------------------------------------------------------------------
  describe('Socket instance methods', function () {
    let sp, s;
    beforeEach(function () {
      sp = socket.createSocketPool({ flashId: FLASH_ID });
      s = sp.createSocket({});
    });

    // ----- connect ---------------------------------------------------------
    it('socket.connect() uses pool default policyPort when none supplied', function () {
      sp.policyPort = 4321; // change default after pool creation
      s.connect({ host: 'example.com', port: 80 });
      const call = flashMock.__calls.connect[0];
      assert.strictEqual(call.policyPort, 4321);
      assert.strictEqual(call.policyUrl, null);
    });

    it('socket.connect() respects an explicit policyPort', function () {
      s.connect({
        host: 'example.com',
        port: 80,
        policyPort: 5555
      });
      const call = flashMock.__calls.connect[0];
      assert.strictEqual(call.policyPort, 5555);
      assert.strictEqual(call.policyUrl, null);
    });

    it('socket.connect() gives precedence to policyUrl over policyPort', function () {
      s.connect({
        host: 'example.com',
        port: 80,
        policyPort: 5555,
        policyUrl: 'http://example.com/policy.xml'
      });
      const call = flashMock.__calls.connect[0];
      // policyPort must be 0 when a URL is supplied (per implementation)
      assert.strictEqual(call.policyPort, 0);
      assert.strictEqual(call.policyUrl, 'http://example.com/policy.xml');
    });

    // ----- close -----------------------------------------------------------
    it('socket.close() forwards to flash API and fires closed handler', function (done) {
      const closedEvents = [];
      const s2 = sp.createSocket({
        closed: (e) => {
          closedEvents.push(e);
        }
      });

      s2.close();

      // flash API close should have been called
      assert.deepStrictEqual(flashMock.__calls.close, [s2.id]);

      // closed handler should have been invoked with proper shape
      assert.strictEqual(closedEvents.length, 1);
      const ev = closedEvents[0];
      assert.strictEqual(ev.id, s2.id);
      assert.strictEqual(ev.type, 'close');
      assert.strictEqual(ev.bytesAvailable, 0);
      done();
    });

    // ----- isConnected -----------------------------------------------------
    it('socket.isConnected() proxies flash API result', function () {
      // Our mock returns true for ids ending with "1"
      const result = s.isConnected();
      assert.strictEqual(result, true);
    });

    // ----- send ------------------------------------------------------------
    it('socket.send() base64‑encodes data before forwarding', function () {
      const payload = 'test‑data';
      const ok = s.send(payload);
      assert.strictEqual(ok, true);
      const call = flashMock.__calls.send[0];
      assert.strictEqual(call.id, s.id);
      // Verify that the data received by flash is base64 of the original payload
      assert.strictEqual(call.data, forge.util.encode64(payload));
    });

    // ----- receive ---------------------------------------------------------
    it('socket.receive() decodes base64 data from flash API', function () {
      const data = s.receive(10);
      assert.strictEqual(data, 'hello'); // mock returns base64 of 'hello'
    });

    it('socket.receive() returns null when flash API signals an error', function () {
      // Force the mock to return null by requesting 0 bytes
      const data = s.receive(0);
      assert.strictEqual(data, null);
    });

    // ----- bytesAvailable --------------------------------------------------
    it('socket.bytesAvailable() forwards the value from flash API', function () {
      const bytes = s.bytesAvailable();
      assert.strictEqual(bytes, 5);
      assert.deepStrictEqual(flashMock.__calls.getBytesAvailable, [s.id]);
    });
  });

  // -------------------------------------------------------------------------
  // 5. net.destroySocketPool()
  // -------------------------------------------------------------------------
  describe('net.destroySocketPool(options)', function () {
    it('destroys an existing pool and cleans up its sockets', function () {
      const sp = socket.createSocketPool({ flashId: FLASH_ID });
      const s = sp.createSocket({});
      socket.destroySocketPool({ flashId: FLASH_ID });

      // pool should be removed
      assert.strictEqual(socket.net.socketPools[FLASH_ID], undefined);
      // flash cleanup called
      assert.strictEqual(flashMock.__calls.cleanup.length, 1);
      // socket destroy called via flash API
      assert.deepStrictEqual(flashMock.__calls.destroy, [s.id]);
    });

    it('is a no‑op when the flashId does not exist', function () {
      // No pool created beforehand
      assert.doesNotThrow(() => socket.destroySocketPool({ flashId: FLASH_ID }));
      // Nothing should have been recorded on the mock (no cleanup)
      assert.strictEqual(flashMock.__calls.cleanup.length, 0);
    });
  });

  // -------------------------------------------------------------------------
  // 6. net.createSocket()
  // -------------------------------------------------------------------------
  describe('net.createSocket(options)', function () {
    it('returns null when the requested pool does not exist', function () {
      const s = socket.createSocket({ flashId: FLASH_ID });
      assert.strictEqual(s, null);
    });

    it('delegates to the appropriate pool and returns a socket', function () {
      const sp = socket.createSocketPool({ flashId: FLASH_ID });
      const s = socket.createSocket({ flashId: FLASH_ID, connected: () => {} });
      assert.ok(s);
      // The socket must be stored inside the pool
      assert.strictEqual(sp.sockets[s.id], s);
    });
  });
});
