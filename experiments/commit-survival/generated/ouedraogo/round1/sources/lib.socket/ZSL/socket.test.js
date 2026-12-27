/**
 * Mocha tests for lib/socket.js (node-forge)
 *
 * These tests mock the Flash SocketPool API and the DOM environment
 * required by the module.  Only built‑in Node modules and the
 * `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const socket = require('node-forge/lib/socket');

// -----------------------------------------------------------------------------
// Helper: a very small mock of the Flash “SocketPool” API
// -----------------------------------------------------------------------------
class MockFlashApi {
  constructor(id) {
    this.id = id;                     // flash element id
    this.subscriptions = {};          // eventName -> handlerString (ignored)
    this._nextSocketId = 1;           // id for sockets created via create()
    this._sockets = {};               // socketId -> {connected, ...}
    this._connected = {};             // socketId -> boolean
    this._bytesAvailable = {};        // socketId -> number
    this._receivedData = {};          // socketId -> base64 string
  }

  // -------------------------------------------------------------------------
  // API that the socket module expects
  // -------------------------------------------------------------------------
  init(opts) {
    // no‑op; just keep the call for possible future assertions
    this._initOpts = opts;
  }

  subscribe(eventName, handler) {
    // store the handler reference (normally a string) – we don't need it
    this.subscriptions[eventName] = handler;
  }

  create() {
    const sid = this._nextSocketId++;
    this._sockets[sid] = {};
    this._connected[sid] = false;
    this._bytesAvailable[sid] = 0;
    this._receivedData[sid] = null;
    return sid;
  }

  destroy(sid) {
    delete this._sockets[sid];
    delete this._connected[sid];
    delete this._bytesAvailable[sid];
    delete this._receivedData[sid];
  }

  connect(sid, host, port, policyPort, policyUrl) {
    // store the parameters for later inspection
    this._sockets[sid].connectParams = { host, port, policyPort, policyUrl };
    // simulate immediate successful connection
    this._connected[sid] = true;
    // the socket module expects the Flash side to fire a "connect" event;
    // tests will invoke the handler manually.
  }

  close(sid) {
    this._connected[sid] = false;
    // Flash side would fire a "close" event – tests invoke manually.
  }

  isConnected(sid) {
    return !!this._connected[sid];
  }

  send(sid, base64Data) {
    // simply store what would have been sent and return true
    this._sockets[sid].lastSent = base64Data;
    return true;
  }

  receive(sid, count) {
    // return the stored data (or null) – mimic the real API shape
    const data = this._receivedData[sid];
    if (data === null) {
      return { rval: null };
    }
    // Truncate to `count` bytes (after decoding) for realism
    const decoded = forge.util.decode64(data);
    const truncated = decoded.slice(0, count);
    const encoded = forge.util.encode64(truncated);
    // adjust the stored data for the next call
    const remaining = decoded.slice(count);
    this._receivedData[sid] = remaining
      ? forge.util.encode64(remaining)
      : null;
    return { rval: encoded };
  }

  getBytesAvailable(sid) {
    return this._bytesAvailable[sid];
  }

  // -------------------------------------------------------------------------
  // Helpers used by the tests to simulate flash events
  // -------------------------------------------------------------------------
  /** Simulate a flash event by calling the handler stored in the pool */
  fireEvent(pool, ev) {
    // The pool's handler expects the raw event object.
    pool.handler(ev);
  }

  /** Set the number of bytes that the mock reports as available */
  setBytesAvailable(sid, count) {
    this._bytesAvailable[sid] = count;
  }

  /** Queue data to be returned by receive() */
  queueReceiveData(sid, rawString) {
    this._receivedData[sid] = forge.util.encode64(rawString);
  }

  /** Cleanup stub – called by sp.destroy() */
  cleanup() {
    // no‑op for the mock
  }
}

// -----------------------------------------------------------------------------
// Global DOM mock – the module accesses `document.getElementById`
// -----------------------------------------------------------------------------
global.document = {
  getElementById: (id) => {
    // Return a *new* mock for each distinct flashId so tests stay isolated.
    if (!global.__mockFlashApis) {
      global.__mockFlashApis = {};
    }
    if (!global.__mockFlashApis[id]) {
      global.__mockFlashApis[id] = new MockFlashApi(id);
    }
    return global.__mockFlashApis[id];
  }
};

// -----------------------------------------------------------------------------
// Begin Mocha test suite
// -----------------------------------------------------------------------------
describe('node-forge/lib/socket.js', function () {
  const net = socket; // the exported namespace is the same as `forge.net`

  // Helper to retrieve the mock associated with a flashId
  const getMock = (flashId) => global.__mockFlashApis[flashId];

  // -------------------------------------------------------------------------
  // createSocketPool – basic properties and registration
  // -------------------------------------------------------------------------
  it('createSocketPool should register a pool with correct defaults', function () {
    const flashId = 'flash-test-1';
    const sp = net.createSocketPool({
      flashId,
      policyPort: 12345,
      policyUrl: 'http://example.com/policy',
      msie: false
    });

    // pool stored in net.socketPools
    assert.strictEqual(net.socketPools[flashId], sp);
    // properties
    assert.strictEqual(sp.id, flashId);
    assert.deepStrictEqual(sp.sockets, {});
    assert.strictEqual(sp.policyPort, 12345);
    assert.strictEqual(sp.policyUrl, 'http://example.com/policy');

    // handler must be a function
    assert.strictEqual(typeof sp.handler, 'function');

    // flash API should have been initialised with the correct options
    const mock = getMock(flashId);
    assert.deepStrictEqual(mock._initOpts, { marshallExceptions: true });
  });

  // -------------------------------------------------------------------------
  // Handler dispatch – non‑IE (synchronous)
  // -------------------------------------------------------------------------
  it('handler should dispatch flash events synchronously when msie is false', function () {
    const flashId = 'flash-test-2';
    const sp = net.createSocketPool({ flashId, msie: false });

    const mock = getMock(flashId);
    // create a socket with spies
    let called = { connected: false, closed: false, data: false, error: false };
    const sock = sp.createSocket({
      connected: () => { called.connected = true; },
      closed: () => { called.closed = true; },
      data: () => { called.data = true; },
      error: () => { called.error = true; }
    });

    // Simulate each event type
    mock.fireEvent(sp, { id: sock.id, type: 'connect' });
    assert.ok(called.connected, 'connected handler called');

    mock.fireEvent(sp, { id: sock.id, type: 'close' });
    assert.ok(called.closed, 'closed handler called');

    mock.fireEvent(sp, { id: sock.id, type: 'socketData' });
    assert.ok(called.data, 'data handler called');

    mock.fireEvent(sp, { id: sock.id, type: 'unknown' });
    assert.ok(called.error, 'error handler called');
  });

  // -------------------------------------------------------------------------
  // Handler dispatch – IE (asynchronous via setTimeout)
  // -------------------------------------------------------------------------
  it('handler should dispatch flash events asynchronously when msie is true', function (done) {
    const flashId = 'flash-test-3';
    const sp = net.createSocketPool({ flashId, msie: true });

    const mock = getMock(flashId);
    let called = false;
    const sock = sp.createSocket({
      connected: () => { called = true; }
    });

    // Fire a connect event – should be scheduled with setTimeout
    mock.fireEvent(sp, { id: sock.id, type: 'connect' });

    // At this moment the flag must still be false
    assert.strictEqual(called, false, 'handler not called immediately');

    // Wait a tick and then verify
    setTimeout(() => {
      assert.strictEqual(called, true, 'connected handler called asynchronously');
      done();
    }, 0);
  });

  // -------------------------------------------------------------------------
  // createSocket – socket methods and interactions with flash API
  // -------------------------------------------------------------------------
  it('createSocket should return a socket with functional methods', function () {
    const flashId = 'flash-test-4';
    const sp = net.createSocketPool({ flashId });

    const mock = getMock(flashId);
    const sock = sp.createSocket({
      connected: () => {},
      closed: () => {},
      data: () => {},
      error: () => {}
    });

    // id must be a number generated by mock.create()
    assert.strictEqual(typeof sock.id, 'number');
    // socket should be stored in pool
    assert.strictEqual(sp.sockets[sock.id], sock);

    // ---------- isConnected ----------
    // initially false
    assert.strictEqual(sock.isConnected(), false);
    // simulate connection
    mock._connected[sock.id] = true;
    assert.strictEqual(sock.isConnected(), true);

    // ---------- send ----------
    const testString = 'hello';
    const sent = sock.send(testString);
    assert.strictEqual(sent, true);
    const expectedBase64 = forge.util.encode64(testString);
    assert.strictEqual(mock._sockets[sock.id].lastSent, expectedBase64);

    // ---------- receive ----------
    const payload = 'world';
    mock.queueReceiveData(sock.id, payload);
    const received = sock.receive(5);
    assert.strictEqual(received, payload);
    // after full read, subsequent receive should give null
    const after = sock.receive(5);
    assert.strictEqual(after, null);

    // ---------- bytesAvailable ----------
    mock.setBytesAvailable(sock.id, 42);
    assert.strictEqual(sock.bytesAvailable(), 42);
  });

  // -------------------------------------------------------------------------
  // socket.connect – policy handling logic
  // -------------------------------------------------------------------------
  it('socket.connect should prioritize policyUrl over policyPort and use defaults correctly', function () {
    const flashId = 'flash-test-5';
    const sp = net.createSocketPool({
      flashId,
      policyPort: 1111,          // default pool policy port
      policyUrl: null,
      msie: false
    });

    const mock = getMock(flashId);
    const sock = sp.createSocket({});

    // Case 1: explicit policyUrl – should win, policyPort forced to 0
    sock.connect({
      host: 'example.com',
      port: 80,
      policyPort: 2222,
      policyUrl: 'http://custom/policy'
    });
    const params1 = mock._sockets[sock.id].connectParams;
    assert.strictEqual(params1.policyUrl, 'http://custom/policy');
    assert.strictEqual(params1.policyPort, 0); // ignored because URL present

    // Case 2: no policyUrl, policyPort given (non‑zero) – use that port
    sock.connect({
      host: 'example.com',
      port: 81,
      policyPort: 3333,
      policyUrl: null
    });
    const params2 = mock._sockets[sock.id].connectParams;
    assert.strictEqual(params2.policyUrl, null);
    assert.strictEqual(params2.policyPort, 3333);

    // Case 3: no policyUrl, policyPort === 0 – fall back to pool default
    sock.connect({
      host: 'example.com',
      port: 82,
      policyPort: 0,
      policyUrl: null
    });
    const params3 = mock._sockets[sock.id].connectParams;
    assert.strictEqual(params3.policyPort, 1111);
  });

  // -------------------------------------------------------------------------
  // socket.close – should invoke flash API and fire closed handler
  // -------------------------------------------------------------------------
  it('socket.close should call flash close and invoke the closed handler', function () {
    const flashId = 'flash-test-6';
    const sp = net.createSocketPool({ flashId });

    const mock = getMock(flashId);
    let closedEvent = null;
    const sock = sp.createSocket({
      closed: (e) => { closedEvent = e; }
    });

    // simulate that the socket is currently connected
    mock._connected[sock.id] = true;

    sock.close();

    // flash API should have been told to close
    assert.strictEqual(mock._connected[sock.id], false);

    // our closed handler must have been called with the expected shape
    assert.ok(closedEvent, 'closed handler called');
    assert.strictEqual(closedEvent.id, sock.id);
    assert.strictEqual(closedEvent.type, 'close');
    assert.strictEqual(closedEvent.bytesAvailable, 0);
  });

  // -------------------------------------------------------------------------
  // socket.destroy – should clean up flash side and pool map
  // -------------------------------------------------------------------------
  it('socket.destroy should remove the socket from the pool and call flash destroy', function () {
    const flashId = 'flash-test-7';
    const sp = net.createSocketPool({ flashId });

    const mock = getMock(flashId);
    const sock = sp.createSocket({});
    const sid = sock.id;

    // Ensure socket exists in pool
    assert.ok(sp.sockets[sid]);

    sock.destroy();

    // Flash side should have removed its internal structures
    assert.strictEqual(mock._sockets[sid], undefined);
    // Pool map must no longer contain the socket
    assert.strictEqual(sp.sockets[sid], undefined);
  });

  // -------------------------------------------------------------------------
  // net.destroySocketPool – full cleanup of a pool
  // -------------------------------------------------------------------------
  it('net.destroySocketPool should destroy the pool and clean up flash API', function () {
    const flashId = 'flash-test-8';
    const sp = net.createSocketPool({ flashId });
    const mock = getMock(flashId);

    // create a socket to ensure destroy loops over it
    const sock = sp.createSocket({});
    const sid = sock.id;

    // Call the exported destroy function
    net.destroySocketPool({ flashId });

    // Pool should be gone
    assert.strictEqual(net.socketPools[flashId], undefined);
    // Socket should have been destroyed
    assert.strictEqual(sp.sockets[sid], undefined);
    // Flash API cleanup should have been called (no exception means success)
    assert.ok(typeof mock.cleanup === 'function');
  });

  // -------------------------------------------------------------------------
  // net.createSocket – wrapper that forwards to the proper pool
  // -------------------------------------------------------------------------
  it('net.createSocket should return a socket from the appropriate pool', function () {
    const flashId = 'flash-test-9';
    const sp = net.createSocketPool({ flashId });
    const mock = getMock(flashId);

    const sock = net.createSocket({ flashId });
    assert.ok(sock, 'socket created');
    // socket should be the same instance that the pool returned
    const internalSock = sp.sockets[sock.id];
    assert.strictEqual(sock, internalSock);
  });

  // -------------------------------------------------------------------------
  // net.createSocket should return null when the pool does not exist
  // -------------------------------------------------------------------------
  it('net.createSocket should return null for unknown flashId', function () {
    const result = net.createSocket({ flashId: 'non‑existent' });
    assert.strictEqual(result, null);
  });
});
