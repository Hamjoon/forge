/**
 * Mocha test suite for lib/tlssocket.js (node‑forge)
 *
 * The tests use only Node built‑in modules and the node‑forge package.
 * They replace the real TLS connection implementation with a lightweight
 * stub so that the behaviour of the wrapper can be exercised without
 * performing a real TLS handshake or network I/O.
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');               // main forge entry point
const tls = forge.tls;                              // shortcut
const tlssocket = require('node-forge/lib/tlssocket');

// ---------------------------------------------------------------------------
// Helper – a very small ByteStringBuffer mock (forge.util.ByteStringBuffer)
// ---------------------------------------------------------------------------
class SimpleBuffer {
  constructor(str = '') {
    this._bytes = str;
  }
  length() {
    return this._bytes.length;
  }
  getBytes(count) {
    if (count == null || count > this._bytes.length) {
      count = this._bytes.length;
    }
    const out = this._bytes.slice(0, count);
    this._bytes = this._bytes.slice(count);
    return out;
  }
  putBytes(str) {
    this._bytes += str;
  }
}

// ---------------------------------------------------------------------------
// Global stubs – replace forge.tls.createConnection and forge.tls.createSessionCache
// ---------------------------------------------------------------------------
let lastConnectionOpts = null; // will hold the callbacks passed to createConnection
let fakeConnection = null;    // the object returned by the stub

function stubCreateConnection(opts) {
  // keep a reference so tests can inspect/drive the connection
  lastConnectionOpts = opts;

  // initialise a simple state machine
  fakeConnection = {
    // flags used by the wrapper
    server: opts.server,
    handshakes: 0,
    open: false,
    handshaking: false,
    isConnected: false,

    // callbacks supplied by the wrapper
    _connected: opts.connected,
    _tlsDataReady: opts.tlsDataReady,
    _dataReady: opts.dataReady,
    _closed: opts.closed,
    _error: opts.error,

    // data buffers
    data: new SimpleBuffer(),
    tlsData: new SimpleBuffer(),

    // -----------------------------------------------------------------
    // Methods that the wrapper will call
    // -----------------------------------------------------------------
    handshake(sessionId) {
      this.handshaking = true;
      // simulate a first handshake finishing immediately
      this.handshakes = 1;
      this.open = true;
      this.isConnected = true;
      // populate some dummy TLS data to make the wrapper think something
      // was received.
      this.tlsData.putBytes('TLSRECORD');
      // invoke the wrapper's connected callback
      if (typeof this._connected === 'function') {
        this._connected(this);
      }
    },

    // called by wrapper when it wants to send TLS data onward
    prepare(bytes) {
      // simply store what would be sent and report success
      this.tlsData.putBytes(bytes);
      return true;
    },

    // called when TLS layer has data ready for the application
    process(inBytes) {
      // feed the bytes into the application data buffer
      this.data.putBytes(inBytes);
      // return 0 so the wrapper will try to read again if more bytes arrive
      return 0;
    },

    // close routine used by wrapper & error handling
    close() {
      this.open = false;
      this.isConnected = false;
      this.handshaking = false;
      if (typeof this._closed === 'function') {
        this._closed(this);
      }
    }
  };

  return fakeConnection;
}

// stub for session cache creation – just returns the plain object
function stubCreateSessionCache(cache) {
  return cache;
}

// Apply the stubs **before** any test runs
tls.createConnection = stubCreateConnection;
tls.createSessionCache = stubCreateSessionCache;

// ---------------------------------------------------------------------------
// Mock raw socket – mimics the minimal API expected by tlssocket.wrapSocket
// ---------------------------------------------------------------------------
function createMockRawSocket() {
  const socket = {
    id: 'socket-1',
    // default no‑op handlers (will be overwritten by wrapSocket)
    connected: () => {},
    closed: () => {},
    data: () => {},
    error: () => {},
    // state used by the wrapper
    _connected: false,
    _closed: false,
    _dataReceived: '',
    _errorInfo: null,
    // simple flags to simulate network status
    _isConnected: false,

    // -----------------------------------------------------------------
    // Methods the wrapper expects
    // -----------------------------------------------------------------
    connect(opts) {
      // simulate asynchronous connect – immediately trigger the connected event
      this._isConnected = true;
      if (typeof this.connected === 'function') {
        this.connected({type: 'connect'});
      }
    },

    close() {
      this._isConnected = false;
      if (typeof this.closed === 'function') {
        this.closed({type: 'close'});
      }
    },

    send(bytes) {
      // store what would be sent over the wire – the wrapper does not inspect it
      this._sent = (this._sent || '') + bytes;
      return true;
    },

    receive(count) {
      // return up to `count` bytes from the internal buffer
      const out = this._dataReceived.slice(0, count);
      this._dataReceived = this._dataReceived.slice(count);
      return out.length ? out : null;
    },

    destroy() {
      this._destroyed = true;
    },

    isConnected() {
      return this._isConnected;
    },

    // helpers used by tests to inject data / errors
    _injectData(str) {
      this._dataReceived += str;
    },

    _triggerError(err) {
      if (typeof this.error === 'function') {
        this.error(err);
      }
    }
  };
  return socket;
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node‑forge lib/tlssocket wrapper', function () {
  let rawSocket;
  let tlsSocket;

  // -----------------------------------------------------------------------
  // Fresh mock for every test
  // -----------------------------------------------------------------------
  beforeEach(function () {
    rawSocket = createMockRawSocket();
    tlsSocket = tlssocket.wrapSocket({
      socket: rawSocket,
      sessionId: null,
      caStore: [],
      sessionCache: null,
      cipherSuites: null,
      virtualHost: 'example.com',
      verify: null,
      getCertificate: null,
      getPrivateKey: null,
      getSignature: null,
      deflate: null,
      inflate: null
    });
    // sanity – the wrapper must have produced a connection object
    assert.ok(fakeConnection, 'fakeConnection should be created');
  });

  // -----------------------------------------------------------------------
  // 1. Basic API surface
  // -----------------------------------------------------------------------
  it('should expose the expected public methods', function () {
    const expected = [
      'destroy', 'setSessionCache', 'connect', 'close',
      'isConnected', 'send', 'receive', 'bytesAvailable'
    ];
    expected.forEach(name => {
      assert.strictEqual(typeof tlsSocket[name], 'function',
        `tlsSocket.${name} should be a function`);
    });
  });

  // -----------------------------------------------------------------------
  // 2. Handshake is triggered on raw socket connection
  // -----------------------------------------------------------------------
  it('should start TLS handshake when the underlying socket connects', function () {
    // Simulate the raw socket emitting a "connected" event
    rawSocket.connected({type: 'connect'});
    // The stubbed connection should now be handshaking/open
    assert.strictEqual(fakeConnection.handshaking, true,
      'handshake should have been started');
    assert.strictEqual(fakeConnection.open, true,
      'connection should be marked open after handshake');
    // Verify that the wrapper's `connected` handler fired exactly once
    let called = false;
    tlsSocket.connected = function (e) {
      called = true;
      // event payload checks
      assert.strictEqual(e.id, rawSocket.id);
      assert.strictEqual(e.type, 'connect');
      assert.strictEqual(e.bytesAvailable, fakeConnection.data.length());
    };
    // The stubbed connection invokes its own `_connected` callback during handshake
    fakeConnection._connected(fakeConnection);
    assert.ok(called, 'tlsSocket.connected handler should have been called');
  });

  // -----------------------------------------------------------------------
  // 3. Data flow from TLS layer to raw socket (tlsDataReady)
  // -----------------------------------------------------------------------
  it('should forward TLS data to the raw socket via socket.send', function () {
    // Pretend the TLS layer has some data ready to be sent
    fakeConnection.tlsData.putBytes('HELLOTLS');
    // Invoke the wrapper's tlsDataReady callback
    fakeConnection._tlsDataReady(fakeConnection);
    // The raw socket's send method should have been called with the same bytes
    assert.strictEqual(rawSocket._sent, 'HELLOTLS',
      'raw socket should receive TLS data via send()');
  });

  // -----------------------------------------------------------------------
  // 4. Application data ready (dataReady) notification
  // -----------------------------------------------------------------------
  it('should notify the application when decrypted data is ready', function (done) {
    // Replace the wrapper's data handler with a spy
    tlsSocket.data = function (e) {
      try {
        assert.strictEqual(e.id, rawSocket.id);
        assert.strictEqual(e.type, 'socketData');
        assert.strictEqual(e.bytesAvailable, fakeConnection.data.length());
        done();
      } catch (err) {
        done(err);
      }
    };
    // Simulate TLS processing some bytes (the wrapper will call dataReady)
    fakeConnection._dataReady(fakeConnection);
  });

  // -----------------------------------------------------------------------
  // 5. Receiving raw TLS bytes from the network (socket.data)
  // -----------------------------------------------------------------------
  it('should feed incoming TLS bytes to the connection when enough bytes are available', function () {
    // Force the wrapper to think the connection is open
    fakeConnection.open = true;
    // Simulate that the connection needs 5 bytes before it can process a record
    let required = 5;
    fakeConnection.process = function (bytes) {
      // verify that exactly `required` bytes are handed over
      assert.strictEqual(bytes.length, required);
      // after processing, indicate that 0 more bytes are required
      return 0;
    };
    // Insert raw data into the mock socket (more than required)
    rawSocket._injectData('ABCDE12345');
    // Call the wrapper's socket.data handler with bytesAvailable >= required
    rawSocket.data({bytesAvailable: 10});
    // At this point the mock connection's process should have been called
    // and _requiredBytes inside the wrapper should now be 0 (no further reads)
  });

  // -----------------------------------------------------------------------
  // 6. Dropping data when connection is not yet open
  // -----------------------------------------------------------------------
  it('should drop incoming data if the TLS connection is not open', function () {
    // Ensure connection is marked closed
    fakeConnection.open = false;
    // Pre‑populate raw socket buffer
    rawSocket._injectData('DROPTHIS');
    // The wrapper will call socket.receive to discard the data
    rawSocket.data({bytesAvailable: 8});
    // After the call the internal buffer should be empty
    assert.strictEqual(rawSocket._dataReceived, '',
      'data should have been consumed (dropped)');
  });

  // -----------------------------------------------------------------------
  // 7. Error handling from the TLS layer
  // -----------------------------------------------------------------------
  it('should forward TLS errors to the wrapper and close the raw socket', function () {
    const fakeError = new Error('TLS failure');
    fakeError.message = 'TLS failure';
    // stub the wrapper's error handler to capture the payload
    let captured = null;
    tlsSocket.error = function (e) {
      captured = e;
    };
    // Trigger an error from the connection
    fakeConnection._error(fakeConnection, fakeError);
    // Verify payload
    assert.ok(captured, 'error event should have been emitted');
    assert.strictEqual(captured.type, 'tlsError');
    assert.strictEqual(captured.message, 'TLS failure');
    // Raw socket should be closed
    assert.strictEqual(rawSocket._isConnected, false,
      'raw socket should be closed after TLS error');
  });

  // -----------------------------------------------------------------------
  // 8. Raw socket error propagation
  // -----------------------------------------------------------------------
  it('should propagate raw socket errors to the wrapper and close TLS connection', function () {
    const rawErr = {type: 'io', message: 'socket died'};
    let captured = null;
    tlsSocket.error = function (e) {
      captured = e;
    };
    // Trigger the raw socket error
    rawSocket._triggerError(rawErr);
    // Verify wrapper received the error with matching type/message
    assert.ok(captured, 'wrapper should receive error');
    assert.strictEqual(captured.type, 'io');
    assert.strictEqual(captured.message, 'socket died');
    // TLS connection should be closed
    assert.strictEqual(fakeConnection.open, false,
      'TLS connection should be closed after raw socket error');
  });

  // -----------------------------------------------------------------------
  // 9. Close handling while handshake is in progress
  // -----------------------------------------------------------------------
  it('should emit an ioError if the socket closes during handshake', function () {
    // Simulate that we are still handshaking
    fakeConnection.open = true;
    fakeConnection.handshaking = true;
    // Capture error emitted by wrapper
    let errEvent = null;
    tlsSocket.error = function (e) {
      errEvent = e;
    };
    // Simulate raw socket close event
    rawSocket.closed({type: 'close'});
    // Verify that an ioError was emitted
    assert.ok(errEvent, 'error event should be emitted');
    assert.strictEqual(errEvent.type, 'ioError');
    assert.strictEqual(errEvent.message, 'Connection closed during handshake.');
    // The wrapper's closed handler should also be called
    let closedEvent = null;
    tlsSocket.closed = function (e) {
      closedEvent = e;
    };
    // The raw socket close handler re‑invokes the wrapper's closed handler,
    // which we already called above; verify it was called.
    assert.ok(closedEvent, 'closed event should be emitted');
  });

  // -----------------------------------------------------------------------
  // 10. destroy() forwards to socket.destroy()
  // -----------------------------------------------------------------------
  it('destroy() should call the underlying socket.destroy()', function () {
    tlsSocket.destroy();
    assert.ok(rawSocket._destroyed, 'socket.destroy should have been called');
  });

  // -----------------------------------------------------------------------
  // 11. setSessionCache() forwards the cache to forge.tls.createSessionCache
  // -----------------------------------------------------------------------
  it('setSessionCache() should replace the connection\'s sessionCache', function () {
    const dummyCache = {foo: 'bar'};
    tlsSocket.setSessionCache(dummyCache);
    assert.deepStrictEqual(fakeConnection.sessionCache, dummyCache,
      'sessionCache should be set to the object returned by createSessionCache');
  });

  // -----------------------------------------------------------------------
  // 12. connect() proxies to the raw socket
  // -----------------------------------------------------------------------
  it('connect() should invoke rawSocket.connect with the supplied options', function () {
    const opts = {host: 'localhost', port: 1234};
    // replace rawSocket.connect with a spy
    let calledWith = null;
    rawSocket.connect = function (o) {
      calledWith = o;
    };
    tlsSocket.connect(opts);
    assert.deepStrictEqual(calledWith, opts,
      'tlsSocket.connect should forward options to raw socket');
  });

  // -----------------------------------------------------------------------
  // 13. close() forwards to TLS connection
  // -----------------------------------------------------------------------
  it('close() should close the TLS connection', function () {
    // replace connection.close with spy
    let closed = false;
    fakeConnection.close = function () {
      closed = true;
    };
    tlsSocket.close();
    assert.ok(closed, 'TLS connection close should be invoked');
  });

  // -----------------------------------------------------------------------
  // 14. isConnected() reflects both TLS and raw socket state
  // -----------------------------------------------------------------------
  it('isConnected() should return true only when both layers report connected', function () {
    // case 1: both true
    fakeConnection.isConnected = true;
    rawSocket._isConnected = true;
    assert.strictEqual(tlsSocket.isConnected(), true);
    // case 2: TLS false
    fakeConnection.isConnected = false;
    assert.strictEqual(tlsSocket.isConnected(), false);
    // case 3: raw socket false
    fakeConnection.isConnected = true;
    rawSocket._isConnected = false;
    assert.strictEqual(tlsSocket.isConnected(), false);
  });

  // -----------------------------------------------------------------------
  // 15. send() forwards data to TLS connection.prepare()
  // -----------------------------------------------------------------------
  it('send() should forward bytes to the TLS connection and return its result', function () {
    // stub prepare to capture argument and return false
    let sent = null;
    fakeConnection.prepare = function (bytes) {
      sent = bytes;
      return false;
    };
    const result = tlsSocket.send('APPLICATIONDATA');
    assert.strictEqual(sent, 'APPLICATIONDATA');
    assert.strictEqual(result, false, 'send should return the value from prepare()');
  });

  // -----------------------------------------------------------------------
  // 16. receive() returns data from the TLS connection's data buffer
  // -----------------------------------------------------------------------
  it('receive() should return bytes from the TLS connection data buffer', function () {
    fakeConnection.data.putBytes('DECRYPTED');
    const out = tlsSocket.receive(5);
    assert.strictEqual(out, 'DECRY');
    // subsequent call reads the rest
    const rest = tlsSocket.receive(10);
    assert.strictEqual(rest, 'PTED');
  });

  // -----------------------------------------------------------------------
  // 17. bytesAvailable() reports the length of the TLS connection's data buffer
  // -----------------------------------------------------------------------
  it('bytesAvailable() should reflect the number of decrypted bytes ready', function () {
    fakeConnection.data.putBytes('ABCDEF');
    assert.strictEqual(tlsSocket.bytesAvailable(), 6);
    // consume some bytes
    tlsSocket.receive(2);
    assert.strictEqual(tlsSocket.bytesAvailable(), 4);
  });
});
