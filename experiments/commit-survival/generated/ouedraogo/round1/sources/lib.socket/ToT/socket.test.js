/**
 * Mocha test suite for lib/socket.js (node-forge)
 *
 * This suite creates a mock Flash‐SocketPool environment, exercises the
 * public API (createSocketPool, destroySocketPool, createSocket) and the
 * socket instance methods (connect, close, isConnected, send, receive,
 * bytesAvailable).  Both the IE (`msie: true`) and non‑IE code paths are
 * covered, including the policy‑port logic, event dispatching and the
 * encoding/decoding of data.
 *
 * Run with:
 *   $ mocha socket.test.js
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');
const socketModule = require('node-forge/lib/socket'); // the module under test

// ---------------------------------------------------------------------------
// Helper: a simple mock Flash API that records calls and can fire events.
// ---------------------------------------------------------------------------
function createMockFlashApi() {
  const calls = {
    init: [],
    subscribe: [],
    cleanup: 0,
    create: 0,
    destroy: [],
    connect: [],
    close: [],
    isConnected: [],
    send: [],
    receive: [],
    getBytesAvailable: []
  };

  // each created socket gets a numeric id
  let nextId = 1;

  const api = {
    // initialise the mock (just record the flag)
    init: (opts) => calls.init.push(opts),

    // subscribe(event, handlerString) – we only need to know that it was called
    subscribe: (event, handlerString) => calls.subscribe.push({event, handlerString}),

    // cleanup called when pool is destroyed
    cleanup: () => ++calls.cleanup,

    // create a new socket – return an id and record the call
    create: () => {
      const id = nextId++;
      calls.create++;
      return id;
    },

    // destroy a socket id
    destroy: (id) => calls.destroy.push(id),

    // connect – record all parameters
    connect: (id, host, port, policyPort, policyUrl) => {
      calls.connect.push({id, host, port, policyPort, policyUrl});
    },

    // close – record id
    close: (id) => calls.close.push(id),

    // isConnected – return true for even ids, false otherwise (just for testing)
    isConnected: (id) => {
      calls.isConnected.push(id);
      return id % 2 === 0;
    },

    // send – record id and encoded bytes, return true
    send: (id, encoded) => {
      calls.send.push({id, encoded});
      return true;
    },

    // receive – return a base64 string or null based on a preset map
    receive: (id, count) => {
      calls.receive.push({id, count});
      // Simple deterministic data: "hello" base64 when count > 0
      if (count > 0) {
        return {rval: forge.util.encode64('hello')};
      }
      return {rval: null};
    },

    // getBytesAvailable – return a fixed number (e.g., 5)
    getBytesAvailable: (id) => {
      calls.getBytesAvailable.push(id);
      return 5;
    }
  };

  // expose the call log for assertions
  api.__calls = calls;
  return api;
}

// ---------------------------------------------------------------------------
// Global test fixture: stub out document.getElementById to return the mock.
// ---------------------------------------------------------------------------
let originalDocument;

before(() => {
  // Preserve any existing global document (unlikely in Node)
  originalDocument = global.document;
});

after(() => {
  // Restore original document after the whole suite
  global.document = originalDocument;
});

describe('node-forge/lib/socket – socket pool & socket API', function () {
  // Each test gets a fresh mock environment
  let mockApi;
  let flashId = 'mockFlash';

  beforeEach(function () {
    mockApi = createMockFlashApi();

    // Provide a minimal DOM with getElementById returning our mock API
    global.document = {
      getElementById: (id) => {
        assert.strictEqual(id, flashId, 'Requested flashId should match');
        return mockApi;
      }
    };
  });

  afterEach(function () {
    // Cleanup global state
    delete socketModule.net.socketPools[flashId];
    global.document = undefined;
  });

  // -----------------------------------------------------------------------
  // 1. createSocketPool – basic creation (non‑IE)
  // -----------------------------------------------------------------------
  it('should create a socket pool (msie: false) and register subscriptions', function () {
    const sp = socketModule.net.createSocketPool({
      flashId,
      policyPort: 12345,
      policyUrl: null,
      msie: false
    });

    // Verify pool registration
    assert.strictEqual(socketModule.net.socketPools[flashId], sp);
    assert.strictEqual(sp.id, flashId);
    assert.strictEqual(sp.policyPort, 12345);
    assert.strictEqual(sp.policyUrl, null);

    // Verify that init was called with marshallExceptions:true (since msie:false)
    assert.deepStrictEqual(mockApi.__calls.init[0], {marshallExceptions: true});

    // Verify subscriptions for the five events
    const expectedEvents = ['connect', 'close', 'socketData', 'ioError', 'securityError'];
    const subscribedEvents = mockApi.__calls.subscribe.map(c => c.event).sort();
    assert.deepStrictEqual(subscribedEvents, expectedEvents.sort());

    // Verify that the handler function exists and is a function
    assert.strictEqual(typeof sp.handler, 'function');
  });

  // -----------------------------------------------------------------------
  // 2. createSocketPool – IE branch (msie:true) uses setTimeout
  // -----------------------------------------------------------------------
  it('should dispatch events via setTimeout when msie:true', function (done) {
    const sp = socketModule.net.createSocketPool({
      flashId,
      msie: true
    });

    // Create a socket with custom handlers that set flags
    let called = false;
    const sock = sp.createSocket({
      connected: () => { called = true; }
    });

    // Simulate a 'connect' event coming from Flash
    const event = { id: sock.id, type: 'connect' };
    sp.handler(event); // should schedule a setTimeout

    // At this point, called should still be false
    assert.strictEqual(called, false, 'Handler must be async via setTimeout');

    // Wait a tick and then verify
    setTimeout(() => {
      assert.strictEqual(called, true, 'Connected handler should have been invoked asynchronously');
      done();
    }, 10);
  });

  // -----------------------------------------------------------------------
  // 3. socket creation and event routing (non‑IE)
  // -----------------------------------------------------------------------
  it('should route Flash events to the correct socket callbacks (non‑IE)', function () {
    const sp = socketModule.net.createSocketPool({
      flashId,
      msie: false
    });

    const flags = { connect: false, close: false, data: false, error: false };
    const sock = sp.createSocket({
      connected: () => { flags.connect = true; },
      closed: () => { flags.close = true; },
      data: () => { flags.data = true; },
      error: () => { flags.error = true; }
    });

    // Helper to invoke handler with a given type
    const fire = (type) => sp.handler({ id: sock.id, type });

    fire('connect');
    fire('close');
    fire('socketData');
    fire('ioError'); // any unknown type maps to 'error'

    assert.deepStrictEqual(flags, { connect: true, close: true, data: true, error: true });
  });

  // -----------------------------------------------------------------------
  // 4. socket.connect – policy handling
  // -----------------------------------------------------------------------
  it('should call flashApi.connect with correct policy arguments', function () {
    const sp = socketModule.net.createSocketPool({
      flashId,
      policyPort: 1111,
      msie: false
    });

    const sock = sp.createSocket();

    // 4a – explicit policyUrl overrides everything (policyPort forced to 0)
    sock.connect({
      host: 'example.com',
      port: 80,
      policyPort: 2222,
      policyUrl: 'http://example.com/crossdomain.xml'
    });
    const call1 = mockApi.__calls.connect.pop();
    assert.strictEqual(call1.policyUrl, 'http://example.com/crossdomain.xml');
    assert.strictEqual(call1.policyPort, 0);

    // 4b – no policyUrl, non‑zero policyPort supplied
    sock.connect({
      host: 'example.com',
      port: 81,
      policyPort: 3333
    });
    const call2 = mockApi.__calls.connect.pop();
    assert.strictEqual(call2.policyUrl, null);
    assert.strictEqual(call2.policyPort, 3333);

    // 4c – no policyUrl, policyPort = 0 (use pool default)
    sock.connect({
      host: 'example.com',
      port: 82,
      policyPort: 0
    });
    const call3 = mockApi.__calls.connect.pop();
    assert.strictEqual(call3.policyUrl, null);
    assert.strictEqual(call3.policyPort, 1111); // pool default
  });

  // -----------------------------------------------------------------------
  // 5. socket.send – data is base64‑encoded before forwarding
  // -----------------------------------------------------------------------
  it('should encode bytes with forge.util.encode64 before sending', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const sock = sp.createSocket();

    const plaintext = 'abcd';
    const expectedEncoded = forge.util.encode64(plaintext);

    const result = sock.send(plaintext);
    assert.strictEqual(result, true, 'send should return the mock API result');

    const lastSend = mockApi.__calls.send.pop();
    assert.strictEqual(lastSend.id, sock.id);
    assert.strictEqual(lastSend.encoded, expectedEncoded);
  });

  // -----------------------------------------------------------------------
  // 6. socket.receive – data is base64‑decoded
  // -----------------------------------------------------------------------
  it('should decode base64 data returned from flashApi.receive', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const sock = sp.createSocket();

    const data = sock.receive(10);
    // The mock returns base64('hello')
    assert.strictEqual(data, 'hello');

    // Verify that receive was called with the correct id and count
    const lastRecv = mockApi.__calls.receive.pop();
    assert.strictEqual(lastRecv.id, sock.id);
    assert.strictEqual(lastRecv.count, 10);
  });

  // -----------------------------------------------------------------------
  // 7. socket.bytesAvailable – forwards to flashApi.getBytesAvailable
  // -----------------------------------------------------------------------
  it('should return the number of bytes available from the flash API', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const sock = sp.createSocket();

    const bytes = sock.bytesAvailable();
    assert.strictEqual(bytes, 5);

    const lastCall = mockApi.__calls.getBytesAvailable.pop();
    assert.strictEqual(lastCall, sock.id);
  });

  // -----------------------------------------------------------------------
  // 8. socket.isConnected – forwards to flashApi.isConnected
  // -----------------------------------------------------------------------
  it('should correctly proxy isConnected to the flash API', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const sock = sp.createSocket();

    // Even ids are mocked as connected, odd ids not
    const expected = sock.id % 2 === 0;
    const result = sock.isConnected();
    assert.strictEqual(result, expected);

    const lastCall = mockApi.__calls.isConnected.pop();
    assert.strictEqual(lastCall, sock.id);
  });

  // -----------------------------------------------------------------------
  // 9. socket.close – calls flashApi.close and then the closed handler
  // -----------------------------------------------------------------------
  it('should close the socket via flash API and invoke the closed callback', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    let closedEvent = null;

    const sock = sp.createSocket({
      closed: (e) => { closedEvent = e; }
    });

    sock.close();

    // flashApi.close should have been called with the socket id
    const lastClose = mockApi.__calls.close.pop();
    assert.strictEqual(lastClose, sock.id);

    // The closed handler should have been invoked with the expected payload
    assert.ok(closedEvent, 'closed handler should be called');
    assert.strictEqual(closedEvent.id, sock.id);
    assert.strictEqual(closedEvent.type, 'close');
    assert.strictEqual(closedEvent.bytesAvailable, 0);
  });

  // -----------------------------------------------------------------------
  // 10. net.destroySocketPool – removes pool and cleans up flash API
  // -----------------------------------------------------------------------
  it('should destroy a socket pool and clean up the flash API', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const sock = sp.createSocket();

    // Add a second socket to ensure all are destroyed
    const sock2 = sp.createSocket();

    // Destroy the pool via the exported helper
    socketModule.net.destroySocketPool({ flashId });

    // The pool entry must be gone
    assert.ok(!(flashId in socketModule.net.socketPools), 'pool should be removed');

    // Flash API cleanup should have been called once
    assert.strictEqual(mockApi.__calls.cleanup, 1);

    // Both sockets should have been destroyed (their IDs removed from sp.sockets)
    assert.deepStrictEqual(sp.sockets, {}, 'all socket entries should be cleared');
  });

  // -----------------------------------------------------------------------
  // 11. net.createSocket – creates a socket from an existing pool
  // -----------------------------------------------------------------------
  it('should create a socket via net.createSocket when the pool exists', function () {
    const sp = socketModule.net.createSocketPool({ flashId, msie: false });
    const created = socketModule.net.createSocket({ flashId });

    assert.ok(created, 'socket should be returned');
    assert.strictEqual(created.id, 1, 'first socket id should be 1');
    // Ensure the socket is stored in the pool
    assert.strictEqual(sp.sockets[created.id], created);
  });

  // -----------------------------------------------------------------------
  // 12. net.createSocket – returns null when flashId is unknown
  // -----------------------------------------------------------------------
  it('should return null when trying to create a socket for a non‑existent pool', function () {
    const result = socketModule.net.createSocket({ flashId: 'nonexistent' });
    assert.strictEqual(result, null);
  });
});
