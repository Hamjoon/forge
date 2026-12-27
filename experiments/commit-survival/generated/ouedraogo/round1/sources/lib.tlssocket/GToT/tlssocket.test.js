/**
 * Mocha tests for node-forge's TLSSocket wrapper (lib/tlssocket.js)
 *
 * These tests mock the underlying raw socket and the TLS connection
 * created by `forge.tls.createConnection`.  Only Node built‑in modules
 * and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
require('node-forge/lib/tlssocket'); // registers forge.tls.wrapSocket

/** Helper to create a fresh mock environment for each test */
function createMockEnv() {
  // --- mock raw socket -------------------------------------------------------
  const socket = {
    id: 'socket-123',
    // placeholders for event handlers that will be overwritten by wrapSocket
    connected: function () {},
    closed: function () {},
    data: function () {},
    error: function () {},

    // methods used by the wrapper
    send: function (bytes) {
      this._sent = bytes;
      return true;
    },
    close: function () {
      this._closed = true;
    },
    destroy: function () {
      this._destroyed = true;
    },
    connect: function (opts) {
      this._connectOpts = opts;
    },
    isConnected: function () {
      return !!this._connectedFlag;
    },
    // receive is called by the wrapper to either drop data or fetch it
    receive: function (count) {
      this._receiveCount = count;
      // return a dummy string of the requested length
      return 'x'.repeat(count);
    }
  };

  // --- mock TLS connection ---------------------------------------------------
  const tlsConn = {
    // state used by the wrapper
    handshakes: 0,
    open: true,
    handshaking: false,
    isConnected: true,
    // will be filled by wrapSocket via the createConnection stub
    connected: null,
    tlsDataReady: null,
    dataReady: null,
    closed: null,
    error: null,

    // API expected by the wrapper
    handshake: function (sessionId) {
      this.handshakes++;
    },
    process: function (data) {
      // simply store the data and signal that no further bytes are required
      this._processed = data;
      return 0;
    },
    prepare: function (bytes) {
      this._prepared = bytes;
      return true;
    },
    close: function () {
      this._closed = true;
    },
    // mock TLS data object
    tlsData: {
      getBytes: function () {
        return 'tls-bytes';
      }
    },
    // mock application data object
    data: {
      getBytes: function (count) {
        return 'app-data-' + count;
      },
      length: function () {
        return 42;
      }
    }
  };

  // --- stub forge.tls.createConnection ---------------------------------------
  const originalCreateConnection = forge.tls.createConnection;
  forge.tls.createConnection = function (options) {
    // bind the callbacks supplied by wrapSocket
    tlsConn.connected = options.connected;
    tlsConn.tlsDataReady = options.tlsDataReady;
    tlsConn.dataReady = options.dataReady;
    tlsConn.closed = options.closed;
    tlsConn.error = options.error;
    return tlsConn;
  };

  // --- stub forge.tls.createSessionCache (used by setSessionCache) ----------
  const originalCreateSessionCache = forge.tls.createSessionCache;
  forge.tls.createSessionCache = function (cache) {
    // just return the cache object for verification
    return cache;
  };

  // Return everything we may need to inspect later
  return {
    socket,
    tlsConn,
    restore: function () {
      forge.tls.createConnection = originalCreateConnection;
      forge.tls.createSessionCache = originalCreateSessionCache;
    }
  };
}

/**
 * The test suite
 */
describe('node-forge tlssocket wrapper', function () {
  let env;
  let tlsSocket; // the object returned by wrapSocket

  // Create a fresh mock environment before each test
  beforeEach(function () {
    env = createMockEnv();
    tlsSocket = forge.tls.wrapSocket({ socket: env.socket });
  });

  // Restore the original forge functions after each test
  afterEach(function () {
    env.restore();
  });

  // -------------------------------------------------------------------------
  // 1. Basic sanity checks – exported methods exist and id is propagated
  // -------------------------------------------------------------------------
  it('should expose the expected API and propagate socket id', function () {
    const api = [
      'destroy',
      'setSessionCache',
      'connect',
      'close',
      'isConnected',
      'send',
      'receive',
      'bytesAvailable'
    ];
    api.forEach(fn => assert.strictEqual(typeof tlsSocket[fn], 'function'));
    assert.strictEqual(tlsSocket.id, env.socket.id);
  });

  // -------------------------------------------------------------------------
  // 2. destroy() forwards to socket.destroy()
  // -------------------------------------------------------------------------
  it('destroy should call the underlying socket.destroy()', function () {
    tlsSocket.destroy();
    assert.strictEqual(env.socket._destroyed, true);
  });

  // -------------------------------------------------------------------------
  // 3. setSessionCache() uses forge.tls.createSessionCache
  // -------------------------------------------------------------------------
  it('setSessionCache should set connection.sessionCache via forge.tls.createSessionCache', function () {
    const cache = { foo: 'bar' };
    tlsSocket.setSessionCache(cache);
    assert.deepStrictEqual(env.tlsConn.sessionCache, cache);
  });

  // -------------------------------------------------------------------------
  // 4. connect() forwards options to socket.connect()
  // -------------------------------------------------------------------------
  it('connect should forward options to the raw socket', function () {
    const opts = { host: 'example.com', port: 443 };
    tlsSocket.connect(opts);
    assert.deepStrictEqual(env.socket._connectOpts, opts);
  });

  // -------------------------------------------------------------------------
  // 5. close() invokes connection.close()
  // -------------------------------------------------------------------------
  it('close should invoke the TLS connection close()', function () {
    tlsSocket.close();
    assert.strictEqual(env.tlsConn._closed, true);
  });

  // -------------------------------------------------------------------------
  // 6. isConnected() returns logical AND of connection and socket state
  // -------------------------------------------------------------------------
  it('isConnected should reflect both TLS and raw socket connectivity', function () {
    // both true → true
    env.socket._connectedFlag = true;
    env.tlsConn.isConnected = true;
    assert.strictEqual(tlsSocket.isConnected(), true);

    // socket false → false
    env.socket._connectedFlag = false;
    assert.strictEqual(tlsSocket.isConnected(), false);

    // socket true, TLS false → false
    env.socket._connectedFlag = true;
    env.tlsConn.isConnected = false;
    assert.strictEqual(tlsSocket.isConnected(), false);
  });

  // -------------------------------------------------------------------------
  // 7. send() delegates to connection.prepare()
  // -------------------------------------------------------------------------
  it('send should delegate to TLS connection.prepare()', function () {
    const payload = 'hello world';
    const result = tlsSocket.send(payload);
    assert.strictEqual(result, true);
    assert.strictEqual(env.tlsConn._prepared, payload);
  });

  // -------------------------------------------------------------------------
  // 8. receive() reads from connection.data.getBytes()
  // -------------------------------------------------------------------------
  it('receive should return bytes from TLS connection data buffer', function () {
    const count = 7;
    const data = tlsSocket.receive(count);
    assert.strictEqual(data, 'app-data-' + count);
  });

  // -------------------------------------------------------------------------
  // 9. bytesAvailable() reports connection data length
  // -------------------------------------------------------------------------
  it('bytesAvailable should return the length of TLS connection data buffer', function () {
    assert.strictEqual(tlsSocket.bytesAvailable(), 42);
  });

  // -------------------------------------------------------------------------
  // 10. TLS connection "connected" callback triggers tlsSocket.connected event
  // -------------------------------------------------------------------------
  it('should emit connected event on first handshake completion', function (done) {
    // replace the tlsSocket.connected handler with a spy
    env.socket.connected = function (e) {
      assert.strictEqual(e.id, env.socket.id);
      assert.strictEqual(e.type, 'connect');
      assert.strictEqual(e.bytesAvailable, 42);
      done();
    };
    // simulate the TLS connection reporting first handshake
    env.tlsConn.handshakes = 0; // before handshake
    env.tlsConn.connected(env.tlsConn); // wrapper will increment handshakes inside handshake()
    // manually set handshakes to 1 and invoke the callback as the wrapper does
    env.tlsConn.handshakes = 1;
    env.tlsConn.connected(env.tlsConn);
  });

  // -------------------------------------------------------------------------
  // 11. socket.data handling when connection is not open (drops data)
  // -------------------------------------------------------------------------
  it('socket.data should drop data when TLS connection is not open', function () {
    env.tlsConn.open = false;
    // invoke the data handler that wrapSocket attached to the raw socket
    env.socket.data({ bytesAvailable: 10 });
    // should have called socket.receive with the same count
    assert.strictEqual(env.socket._receiveCount, 10);
  });

  // -------------------------------------------------------------------------
  // 12. socket.data should wait for required bytes before processing
  // -------------------------------------------------------------------------
  it('socket.data should not call process if not enough bytes are available', function () {
    // make the wrapper think it needs 5 bytes
    const internal = tlsSocket; // just to keep reference
    // we cannot directly access _requiredBytes, so we simulate the condition:
    // set required bytes via a first call that sets it >0
    // We'll monkey‑patch process to capture calls.
    let processCalled = false;
    env.tlsConn.process = function (data) {
      processCalled = true;
      return 0;
    };
    // First call: set required bytes to 5 by returning 5 from process
    env.tlsConn.process = function (data) {
      processCalled = true;
      return 5; // require 5 more bytes next time
    };
    // Simulate receiving exactly 5 bytes → process called
    env.socket.data({ bytesAvailable: 5 });
    assert.strictEqual(processCalled, true);
    processCalled = false;

    // Now required bytes is 5, provide only 3 bytes → process should NOT be called
    env.socket.data({ bytesAvailable: 3 });
    assert.strictEqual(processCalled, false);
  });

  // -------------------------------------------------------------------------
  // 13. socket.data processes when enough bytes are present
  // -------------------------------------------------------------------------
  it('socket.data should call process when enough bytes are available', function () {
    // Force required bytes to 4
    env.tlsConn.process = function (data) {
      this._lastData = data;
      return 0; // after processing no more bytes required
    };
    // First call to set required bytes to 4
    env.tlsConn.process = function (data) {
      return 4;
    };
    env.socket.data({ bytesAvailable: 4 }); // sets _requiredBytes = 4

    // Reset process to capture the next call
    env.tlsConn.process = function (data) {
      this._lastData = data;
      return 0;
    };
    // Provide exactly 4 bytes now
    env.socket.data({ bytesAvailable: 4 });
    // The mock socket.receive returns a string of length 4 ('xxxx')
    assert.strictEqual(env.tlsConn._lastData, 'xxxx');
  });

  // -------------------------------------------------------------------------
  // 14. socket.closed should emit an ioError if closed during handshake
  // -------------------------------------------------------------------------
  it('socket.closed should emit ioError when closed during handshake', function (done) {
    // Prepare spies
    const errorEvents = [];
    tlsSocket.error = function (e) {
      errorEvents.push(e);
    };
    // Simulate an ongoing handshake
    env.tlsConn.open = true;
    env.tlsConn.handshaking = true;
    // Call the wrapper's closed handler
    env.socket.closed({});
    // Verify that an error event was emitted with type 'ioError'
    assert.strictEqual(errorEvents.length, 1);
    assert.strictEqual(errorEvents[0].type, 'ioError');
    assert.strictEqual(errorEvents[0].message, 'Connection closed during handshake.');
    // Also verify that the TLS connection was closed
    assert.strictEqual(env.tlsConn._closed, true);
    done();
  });

  // -------------------------------------------------------------------------
  // 15. socket.error should forward error details to tlsSocket.error
  // -------------------------------------------------------------------------
  it('socket.error should forward the error to TLS socket error handler', function () {
    const err = { type: 'network', message: 'boom' };
    const errorEvents = [];
    tlsSocket.error = function (e) {
      errorEvents.push(e);
    };
    env.socket.error(err);
    assert.strictEqual(errorEvents.length, 1);
    assert.strictEqual(errorEvents[0].type, 'network');
    assert.strictEqual(errorEvents[0].message, 'boom');
    // TLS connection should be closed
    assert.strictEqual(env.tlsConn._closed, true);
  });

  // -------------------------------------------------------------------------
  // 16. tlsDataReady callback should forward TLS data to underlying socket.send
  // -------------------------------------------------------------------------
  it('tlsDataReady should send TLS data over the raw socket', function () {
    // Ensure socket.send records what it receives
    env.socket.send = function (bytes) {
      this._sentTLS = bytes;
    };
    // Invoke the callback that wrapSocket stored on the connection
    env.tlsConn.tlsDataReady(env.tlsConn);
    assert.strictEqual(env.socket._sentTLS, 'tls-bytes');
  });

  // -------------------------------------------------------------------------
  // 17. dataReady callback should emit tlsSocket.data event
  // -------------------------------------------------------------------------
  it('dataReady should emit data event with correct bytesAvailable', function (done) {
    tlsSocket.data = function (e) {
      assert.strictEqual(e.id, env.socket.id);
      assert.strictEqual(e.type, 'socketData');
      assert.strictEqual(e.bytesAvailable, 42);
      done();
    };
    env.tlsConn.dataReady(env.tlsConn);
  });
});
