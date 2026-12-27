const assert = require('assert');
const forge = require('node-forge');
const wrapSocket = require('node-forge/lib/tlssocket');

/**
 * Helper to create a mock raw socket that records calls.
 */
function createMockSocket() {
  const socket = {
    id: 123,
    // these will be replaced by wrapSocket
    connected: null,
    closed: null,
    data: null,
    error: null,
    // methods used by the wrapper
    send: function (bytes) {
      socket._sent = bytes;
      return true;
    },
    receive: function (count) {
      // provide a deterministic byte string when the wrapper asks for data
      socket._receiveCount = count;
      return socket._receiveData || null;
    },
    close: function () {
      socket._closed = true;
    },
    destroy: function () {
      socket._destroyed = true;
    },
    connect: function (opts) {
      socket._connectOpts = opts;
    },
    isConnected: function () {
      return socket._isConnected !== false;
    },
    // helpers for the tests
    _reset: function () {
      delete this._sent;
      delete this._receiveData;
      delete this._receiveCount;
      delete this._closed;
      delete this._destroyed;
      delete this._connectOpts;
      this._isConnected = true;
    }
  };
  return socket;
}

/**
 * Factory that creates a fake TLS connection object.
 * It captures the callbacks passed by wrapSocket so the tests can invoke them.
 */
function createFakeTlsConnection(callbacksHolder) {
  const conn = {
    // state that the wrapper reads/writes
    handshakes: 0,
    open: true,
    handshaking: false,
    isConnected: true,
    data: {
      _len: 0,
      length: function () {
        return this._len;
      },
      getBytes: function (count) {
        // return a dummy string of the requested length
        return 'x'.repeat(count);
      }
    },
    tlsData: {
      getBytes: function () {
        return 'tls-encrypted-data';
      }
    },
    // methods that the wrapper calls
    handshake: function (sessionId) {
      conn._handshakeCalledWith = sessionId;
    },
    prepare: function (bytes) {
      conn._prepareCalledWith = bytes;
      // allow the test to decide the return value
      return conn._prepareResult !== undefined ? conn._prepareResult : true;
    },
    close: function () {
      conn._closeCalled = true;
    },
    process: function (data) {
      // simply record the data and say that we need 0 more bytes
      conn._processed = data;
      return 0;
    }
  };

  // expose the callbacks that wrapSocket passes in
  callbacksHolder.connected = function (c) {
    // wrapper passes the connection itself, we ignore it
    if (typeof conn.connected === 'function') {
      conn.connected(c);
    }
  };
  callbacksHolder.tlsDataReady = function (c) {
    if (typeof conn.tlsDataReady === 'function') {
      conn.tlsDataReady(c);
    }
  };
  callbacksHolder.dataReady = function (c) {
    if (typeof conn.dataReady === 'function') {
      conn.dataReady(c);
    }
  };
  callbacksHolder.closed = function (c) {
    if (typeof conn.closed === 'function') {
      conn.closed(c);
    }
  };
  callbacksHolder.error = function (c, e) {
    if (typeof conn.error === 'function') {
      conn.error(c, e);
    }
  };

  // The wrapper will assign its own callbacks onto the connection,
  // so we just expose the object – the wrapper will mutate it.
  return conn;
}

/**
 * Stub forge.tls.createConnection before each test suite runs.
 */
let capturedCallbacks;
let fakeConnection;

before(function () {
  // Replace the real createConnection with our stub.
  forge.tls.createConnection = function (opts) {
    // opts contains the callbacks that wrapSocket supplies.
    capturedCallbacks = {};
    fakeConnection = createFakeTlsConnection(capturedCallbacks);

    // Copy the callbacks from opts onto our fake connection so they can be
    // invoked later by the tests.
    Object.assign(fakeConnection, {
      connected: opts.connected,
      tlsDataReady: opts.tlsDataReady,
      dataReady: opts.dataReady,
      closed: opts.closed,
      error: opts.error
    });

    // Provide the other properties that wrapSocket expects.
    fakeConnection.sessionCache = null;
    fakeConnection.cipherSuites = opts.cipherSuites || null;
    fakeConnection.virtualHost = opts.virtualHost;
    fakeConnection.verify = opts.verify;
    fakeConnection.getCertificate = opts.getCertificate;
    fakeConnection.getPrivateKey = opts.getPrivateKey;
    fakeConnection.getSignature = opts.getSignature;
    fakeConnection.deflate = opts.deflate;
    fakeConnection.inflate = opts.inflate;

    return fakeConnection;
  };
});

describe('node-forge tlssocket wrapper', function () {
  let rawSocket;
  let tlsSocket;

  beforeEach(function () {
    rawSocket = createMockSocket();
    rawSocket._reset();

    // Create a TLS‑wrapped socket with a known sessionId.
    tlsSocket = wrapSocket({
      socket: rawSocket,
      sessionId: 'test-session',
      caStore: [],
      sessionCache: null
    });
  });

  it('should trigger handshake on raw socket connect', function () {
    // The wrapper overwrites rawSocket.connected.
    assert.strictEqual(typeof rawSocket.connected, 'function');

    // Invoke the overwritten connected handler.
    rawSocket.connected({});

    // The fake connection records the argument passed to handshake().
    assert.strictEqual(fakeConnection._handshakeCalledWith, 'test-session');
  });

  it('should fire tlsSocket.connected when TLS handshake finishes', function () {
    let event = null;
    tlsSocket.connected = function (e) {
      event = e;
    };

    // Simulate that the connection has completed its first handshake.
    fakeConnection.handshakes = 1;
    fakeConnection.data._len = 77; // arbitrary number of bytes available

    // Invoke the callback that the wrapper stored as `connected`.
    capturedCallbacks.connected(fakeConnection);

    assert.ok(event, 'connected handler was not called');
    assert.strictEqual(event.id, rawSocket.id);
    assert.strictEqual(event.type, 'connect');
    assert.strictEqual(event.bytesAvailable, 77);
  });

  it('should forward TLS data to the underlying raw socket', function () {
    // The wrapper's tlsDataReady returns the result of rawSocket.send().
    // We'll make rawSocket.send record the bytes it receives.
    rawSocket.send = function (bytes) {
      rawSocket._sentBytes = bytes;
      return true;
    };

    // Call the tlsDataReady callback.
    capturedCallbacks.tlsDataReady(fakeConnection);

    // The fake connection's tlsData.getBytes() returns a fixed string.
    assert.strictEqual(rawSocket._sentBytes, 'tls-encrypted-data');
  });

  it('should notify application when application data is ready', function () {
    let dataEvent = null;
    tlsSocket.data = function (e) {
      dataEvent = e;
    };

    fakeConnection.data._len = 33;
    capturedCallbacks.dataReady(fakeConnection);

    assert.ok(dataEvent, 'data handler was not called');
    assert.strictEqual(dataEvent.id, rawSocket.id);
    assert.strictEqual(dataEvent.type, 'socketData');
    assert.strictEqual(dataEvent.bytesAvailable, 33);
  });

  it('should report TLS errors and close the raw socket', function () {
    let errorEvent = null;
    tlsSocket.error = function (e) {
      errorEvent = e;
    };
    rawSocket.close = function () {
      rawSocket._closed = true;
    };

    const err = new Error('TLS failure');
    capturedCallbacks.error(fakeConnection, err);

    assert.ok(errorEvent, 'error handler was not called');
    assert.strictEqual(errorEvent.id, rawSocket.id);
    assert.strictEqual(errorEvent.type, 'tlsError');
    assert.strictEqual(errorEvent.message, 'TLS failure');
    assert.strictEqual(errorEvent.bytesAvailable, 0);
    assert.strictEqual(errorEvent.error, err);
    assert.ok(rawSocket._closed, 'raw socket was not closed');
  });

  it('tlsSocket.send should delegate to connection.prepare', function () {
    // Force the fake connection to return false from prepare().
    fakeConnection._prepareResult = false;

    const result = tlsSocket.send('payload');
    assert.strictEqual(result, false);
    assert.strictEqual(fakeConnection._prepareCalledWith, 'payload');
  });

  it('tlsSocket.isConnected should reflect both TLS and raw socket states', function () {
    // Both are true by default.
    assert.strictEqual(tlsSocket.isConnected(), true);

    // Make the raw socket report disconnected.
    rawSocket.isConnected = () => false;
    assert.strictEqual(tlsSocket.isConnected(), false);

    // Restore raw socket and break TLS connection.
    rawSocket.isConnected = () => true;
    fakeConnection.isConnected = false;
    assert.strictEqual(tlsSocket.isConnected(), false);
  });

  it('tlsSocket.close should invoke connection.close', function () {
    tlsSocket.close();
    assert.ok(fakeConnection._closeCalled, 'connection.close was not called');
  });

  it('socket.closed during handshake should emit ioError', function () {
    let errorEvent = null;
    let closedEvent = null;

    tlsSocket.error = function (e) {
      errorEvent = e;
    };
    tlsSocket.closed = function (e) {
      closedEvent = e;
    };

    // Simulate an ongoing handshake.
    fakeConnection.open = true;
    fakeConnection.handshaking = true;

    // Call the overwritten raw socket closed handler.
    rawSocket.closed({});

    assert.ok(errorEvent, 'ioError was not emitted');
    assert.strictEqual(errorEvent.type, 'ioError');
    assert.strictEqual(errorEvent.message, 'Connection closed during handshake.');
    assert.strictEqual(errorEvent.bytesAvailable, 0);
    assert.ok(closedEvent, 'closed handler was not called');
    assert.strictEqual(closedEvent.type, 'close');
    assert.strictEqual(closedEvent.id, rawSocket.id);
  });

  it('socket.error should forward error and close connection', function () {
    let errorEvent = null;
    tlsSocket.error = function (e) {
      errorEvent = e;
    };
    fakeConnection.close = function () {
      fakeConnection._closeCalled = true;
    };

    const rawErr = { type: 'network', message: 'socket died' };
    rawSocket.error(rawErr);

    assert.ok(errorEvent, 'error event not emitted');
    assert.strictEqual(errorEvent.id, rawSocket.id);
    assert.strictEqual(errorEvent.type, 'network');
    assert.strictEqual(errorEvent.message, 'socket died');
    assert.strictEqual(errorEvent.bytesAvailable, 0);
    assert.ok(fakeConnection._closeCalled, 'TLS connection was not closed');
  });

  it('socket.data should process incoming TLS records when enough bytes are available', function () {
    // Prepare raw socket data: we will make receive return a string.
    rawSocket._receiveData = 'incoming-record';

    // Force the fake connection to need 5 more bytes (process returns 5).
    fakeConnection.process = function (data) {
      fakeConnection._processed = data;
      return 5;
    };

    // Simulate that the connection is open.
    fakeConnection.open = true;

    // First call with insufficient bytes – nothing should happen.
    rawSocket.data({ bytesAvailable: 3 });
    assert.strictEqual(fakeConnection._processed, undefined);

    // Second call with enough bytes – processing should happen.
    rawSocket.data({ bytesAvailable: 10 });
    assert.strictEqual(fakeConnection._processed, 'incoming-record');
    // The wrapper should have stored the required bytes returned by process().
    // Since we returned 5, the next call will need at least 5 bytes.
    // (No explicit assertion needed; the lack of error proves the flow works.)
  });
});
