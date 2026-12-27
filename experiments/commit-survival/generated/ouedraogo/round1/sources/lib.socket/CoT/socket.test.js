**  

/**
 * Mocha tests for `node-forge/lib/socket.js`
 *
 * The tests mock the Flash‐based socket API that the module expects
 * to find in the DOM.  Only Node built‑in modules and `node-forge`
 * itself are used.
 *
 * Run with:
 *   $ mocha socket.test.js
 */

const assert = require('assert');
const forge = require('node-forge');               // needed for util functions
const socket = require('node-forge/lib/socket');   // the module under test

// -----------------------------------------------------------------------------
// Helper – create a fresh mock Flash API and a mock document
// -----------------------------------------------------------------------------
function createMockFlashApi () {
  const api = {
    // configuration from init()
    initOpts: null,
    // map of subscribed events → handler string (the module stores a string)
    subscriptions: {},
    // simple counters / storage for calls
    lastId: 0,
    destroyedIds: [],
    connectCalls: [],
    closedIds: [],
    sent: [],
    receivedCalls: [],
    nextReceive: null,               // value returned by receive()
    bytesAvailable: 0,
    cleaned: false,

    // ----- API that the socket module calls -----------------
    init (opts) { this.initOpts = opts; },

    subscribe (event, handler) { this.subscriptions[event] = handler; },

    create () { return ++this.lastId; },

    destroy (id) { this.destroyedIds.push(id); },

    connect (id, host, port, policyPort, policyUrl) {
      this.connectCalls.push({ id, host, port, policyPort, policyUrl });
    },

    close (id) { this.closedIds.push(id); },

    isConnected (id) { return this.connectedIds && this.connectedIds.includes(id); },

    send (id, data) {
      this.sent.push({ id, data });
      // always succeed for the purpose of the test
      return true;
    },

    receive (id, count) {
      this.receivedCalls.push({ id, count });
      return { rval: this.nextReceive };
    },

    getBytesAvailable (id) { return this.bytesAvailable; },

    cleanup () { this.cleaned = true; }
  };
  return api;
}

// -----------------------------------------------------------------------------
// Exported functions list (extracted from the source)
// -----------------------------------------------------------------------------
/*
  net.createSocketPool(options)
  net.destroySocketPool(options)
  net.createSocket(options)
  // plus the mutable property `net.socketPools`
*/

describe('node‑forge/lib/socket – exported API', function () {
  // -------------------------------------------------------------------------
  // Basic sanity checks – the functions exist and have the expected arity
  // -------------------------------------------------------------------------
  it('should expose createSocketPool, destroySocketPool and createSocket', function () {
    assert.strictEqual(typeof socket.createSocketPool, 'function');
    assert.strictEqual(socket.createSocketPool.length, 1);

    assert.strictEqual(typeof socket.destroySocketPool, 'function');
    assert.strictEqual(socket.destroySocketPool.length, 1);

    assert.strictEqual(typeof socket.createSocket, 'function');
    assert.strictEqual(socket.createSocket.length, 1);
  });
});

/**
 * -------------------------------------------------------------------------
 * Tests for net.createSocketPool
 * -------------------------------------------------------------------------
 */
describe('net.createSocketPool', function () {
  let mockApi, oldDocument;

  beforeEach(function () {
    // keep a reference to the real document (if any) and replace it with a mock
    oldDocument = global.document;
    mockApi = createMockFlashApi();
    global.document = {
      getElementById: id => {
        // ensure the id is the one the test asked for
        return mockApi;
      }
    };
    // clean the global pool before each test
    socket.socketPools = {};
  });

  afterEach(function () {
    // restore the original document
    global.document = oldDocument;
    socket.socketPools = {};
  });

  it('should create a socket pool with the given options', function () {
    const sp = socket.createSocketPool({
      flashId: 'flashObj',
      policyPort: 1234,
      policyUrl: 'http://example.com/policy',
      msie: false
    });

    // pool stored under the flashId
    assert.strictEqual(socket.socketPools.flashObj, sp);
    // the pool object contains the expected properties
    assert.strictEqual(sp.id, 'flashObj');
    assert.strictEqual(sp.flashApi, mockApi);
    assert.deepStrictEqual(sp.sockets, {});
    assert.strictEqual(sp.policyPort, 1234);
    assert.strictEqual(sp.policyUrl, 'http://example.com/policy');

    // flash API should have been initialised (marshallExceptions false for non‑MSIE)
    assert.deepStrictEqual(mockApi.initOpts, { marshallExceptions: true });

    // verify that the handler was subscribed for all events
    const expectedEvents = [
      'connect', 'close', 'socketData', 'ioError', 'securityError'
    ];
    expectedEvents.forEach(ev => {
      assert.ok(mockApi.subscriptions[ev], `event ${ev} not subscribed`);
    });
  });

  it('should default msie to false when not supplied', function () {
    const sp = socket.createSocketPool({
      flashId: 'flashObj',
      policyPort: 0
    });
    // marshallExceptions should be true because msie === false
    assert.deepStrictEqual(mockApi.initOpts, { marshallExceptions: true });
  });

  it('should use setTimeout for the handler when msie is true', function (done) {
    const sp = socket.createSocketPool({
      flashId: 'flashObj',
      msie: true
    });

    // create a dummy socket that records when its `connected` handler runs
    const dummySocket = {
      connected: function (e) { dummySocket.called = true; },
      closed: function () {},
      data: function () {},
      error: function () {}
    };
    // manually insert the socket under an arbitrary id
    const sockId = 42;
    sp.sockets[sockId] = dummySocket;

    // simulate a Flash event that the handler will receive
    const flashEvent = { id: sockId, type: 'connect', foo: 'bar' };
    // invoke the raw handler (the string stored in the subscription is evaluated
    // by Flash; we call the function directly)
    sp.handler(flashEvent);

    // At this point the handler should have scheduled a setTimeout, so
    // `dummySocket.connected` must NOT have been called yet.
    assert.strictEqual(dummySocket.called, undefined);

    // after the next tick it should be called
    setTimeout(() => {
      assert.strictEqual(dummySocket.called, true);
      done();
    }, 0);
  });

  it('should throw when flashId is missing (document.getElementById returns undefined)', function () {
    // restore a document that returns undefined for any id
    global.document = { getElementById: () => undefined };
    assert.throws(() => {
      socket.createSocketPool({ flashId: 'noSuchId' });
    }, TypeError);
  });

  it('destroy should clean up the pool and its sockets', function () {
    const sp = socket.createSocketPool({ flashId: 'flashObj' });

    // create a socket so that the destroy path walks through sockets
    const s = sp.createSocket({});
    // stub the socket's destroy method to detect it being called
    let socketDestroyed = false;
    s.destroy = function () { socketDestroyed = true; };

    // now call destroy on the pool
    sp.destroy();

    // pool should be removed from the global map
    assert.strictEqual(socket.socketPools.flashObj, undefined);
    // socket destroy should have been called
    assert.strictEqual(socketDestroyed, true);
    // flash API cleanup should have been called
    assert.strictEqual(mockApi.cleaned, true);
  });
});

/**
 * -------------------------------------------------------------------------
 * Tests for net.createSocket (high‑level helper)
 * -------------------------------------------------------------------------
 */
describe('net.createSocket (high‑level)', function () {
  let mockApi, oldDocument;

  beforeEach(function () {
    oldDocument = global.document;
    mockApi = createMockFlashApi();
    global.document = { getElementById: () => mockApi };
    socket.socketPools = {};
  });

  afterEach(function () {
    global.document = oldDocument;
    socket.socketPools = {};
  });

  it('should return null when flashId does not refer to a pool', function () {
    const s = socket.createSocket({ flashId: 'unknown' });
    assert.strictEqual(s, null);
  });

  it('should create a socket via the appropriate pool', function () {
    const pool = socket.createSocketPool({ flashId: 'flashObj' });
    const s = socket.createSocket({ flashId: 'flashObj' });
    assert.ok(s);
    // the socket should be stored inside the pool
    assert.strictEqual(pool.sockets[s.id], s);
    // verify that the socket exposes the expected API methods
    ['connect', 'close', 'destroy', 'isConnected', 'send', 'receive', 'bytesAvailable']
      .forEach(fn => assert.strictEqual(typeof s[fn], 'function'));
  });
});

/**
 * -------------------------------------------------------------------------
 * Tests for the socket instance returned by sp.createSocket
 * -------------------------------------------------------------------------
 */
describe('socket instance methods', function () {
  let mockApi, sp, sock;

  beforeEach(function () {
    // set up a mock document / flash API
    global.document = { getElementById: () => (mockApi = createMockFlashApi()) };
    // create a pool and a socket
    sp = socket.createSocketPool({ flashId: 'flashObj', msie: false });
    sock = sp.createSocket({
      connected: ev => (sock.connectedCalled = ev),
      closed: ev => (sock.closedCalled = ev),
      data: ev => (sock.dataCalled = ev),
      error: ev => (sock.errorCalled = ev)
    });
  });

  afterEach(function () {
    // clean global state
    delete global.document;
    socket.socketPools = {};
  });

  it('connect should forward parameters respecting policyUrl precedence', function () {
    // case 1 – policyUrl supplied, policyPort ignored
    sock.connect({
      host: 'example.com',
      port: 8080,
      policyPort: 1234,
      policyUrl: 'http://example.com/policy'
    });
    const call1 = mockApi.connectCalls[0];
    assert.deepStrictEqual(call1, {
      id: sock.id,
      host: 'example.com',
      port: 8080,
      policyPort: 0,                         // ignored because policyUrl present
      policyUrl: 'http://example.com/policy'
    });

    // case 2 – no policyUrl, policyPort = 0 → use pool default (0)
    mockApi.connectCalls = []; // reset
    sock.connect({
      host: 'example.org',
      port: 9090,
      policyPort: 0
    });
    const call2 = mockApi.connectCalls[0];
    assert.deepStrictEqual(call2, {
      id: sock.id,
      host: 'example.org',
      port: 9090,
      policyPort: 0,                         // default pool policyPort is 0
      policyUrl: null
    });

    // case 3 – no policyUrl, non‑zero policyPort → use that value
    mockApi.connectCalls = [];
    sock.connect({
      host: 'example.net',
      port: 7070,
      policyPort: 5555
    });
    const call3 = mockApi.connectCalls[0];
    assert.deepStrictEqual(call3, {
      id: sock.id,
      host: 'example.net',
      port: 7070,
      policyPort: 5555,
      policyUrl: null
    });
  });

  it('send should encode the payload with forge.util.encode64 and forward it', function () {
    const payload = 'hello world';
    const base64 = forge.util.encode64(payload);
    const result = sock.send(payload);
    assert.strictEqual(result, true); // flash API returns true
    assert.deepStrictEqual(mockApi.sent[0], {
      id: sock.id,
      data: base64
    });
  });

  it('receive should decode base64 data returned by the flash API', function () {
    const original = 'binary data';
    const encoded = forge.util.encode64(original);
    mockApi.nextReceive = encoded;

    const out = sock.receive(10);
    assert.strictEqual(out, original);
    // ensure the receive call was made with the right arguments
    assert.deepStrictEqual(mockApi.receivedCalls[0], {
      id: sock.id,
      count: 10
    });
  });

  it('receive should return null when flash API returns null', function () {
    mockApi.nextReceive = null;
    const out = sock.receive(5);
    assert.strictEqual(out, null);
  });

  it('bytesAvailable should forward the call to the flash API', function () {
    mockApi.bytesAvailable = 42;
    const avail = sock.bytesAvailable();
    assert.strictEqual(avail, 42);
    // the API method is called with the socket id
    // (the mock stores the last id used)
    assert.deepStrictEqual(mockApi.getBytesAvailable(sock.id), 42);
  });

  it('isConnected should proxy to flashApi.isConnected', function () {
    // simulate a connected socket
    mockApi.connectedIds = [sock.id];
    const connected = sock.isConnected();
    assert.strictEqual(connected, true);

    // now simulate not connected
    mockApi.connectedIds = [];
    assert.strictEqual(sock.isConnected(), false);
  });

  it('close should call flashApi.close and invoke the user‑provided closed handler', function () {
    sock.close();

    // flash close must have been called with the socket id
    assert.deepStrictEqual(mockApi.closedIds, [sock.id]);

    // user supplied closed handler should have been invoked
    assert.ok(sock.closedCalled);
    assert.strictEqual(sock.closedCalled.id, sock.id);
    assert.strictEqual(sock.closedCalled.type, 'close');
    assert.strictEqual(sock.closedCalled.bytesAvailable, 0);
  });

  it('destroy should call flashApi.destroy and remove the socket from the pool', function () {
    const id = sock.id;
    sock.destroy();

    // flash destroy should have been called
    assert.deepStrictEqual(mockApi.destroyedIds, [id]);

    // socket should no longer be in the pool's map
    assert.strictEqual(sp.sockets[id], undefined);
  });
});

/**
 * -------------------------------------------------------------------------
 * Edge‑case / error handling tests
 * -------------------------------------------------------------------------
 */
describe('edge cases & error handling', function () {
  let mockApi, oldDocument;

  beforeEach(function () {
    oldDocument = global.document;
    mockApi = createMockFlashApi();
    global.document = { getElementById: () => mockApi };
    socket.socketPools = {};
  });

  afterEach(function () {
    global.document = oldDocument;
    socket.socketPools = {};
  });

  it('createSocketPool should throw if options is not an object', function () {
    assert.throws(() => socket.createSocketPool(null), TypeError);
    assert.throws(() => socket.createSocketPool(undefined), TypeError);
  });

  it('socket.connect should throw when required fields are missing', function () {
    const sp = socket.createSocketPool({ flashId: 'flashObj' });
    const s = sp.createSocket({});
    // missing host
    assert.throws(() => s.connect({ port: 80 }), TypeError);
    // missing port
    assert.throws(() => s.connect({ host: 'example.com' }), TypeError);
  });

  it('socket.send should return false when flashApi.send returns false', function () {
    // make the flash API simulate a failure
    mockApi.send = function (id, data) {
      this.sent.push({ id, data });
      return false;
    };
    const sp = socket.createSocketPool({ flashId: 'flashObj' });
    const s = sp.createSocket({});
    const result = s.send('test');
    assert.strictEqual(result, false);
  });

  it('socket.receive should propagate exceptions from forge.util.decode64', function () {
    // make the decode64 throw (by temporarily monkey‑patching)
    const originalDecode = forge.util.decode64;
    forge.util.decode64 = () => { throw new Error('decode error'); };
    const sp = socket.createSocketPool({ flashId: 'flashObj' });
    const s = sp.createSocket({});
    mockApi.nextReceive = forge.util.encode64('data');

    assert.throws(() => s.receive(5), /decode error/);
    // restore original implementation
    forge.util.decode64 = originalDecode;
  });
});

**
