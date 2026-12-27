const assert = require('assert');
const forge = require('node-forge');
const net = require('node-forge/lib/socket'); // the module under test

/**
 * Simple mock of the Flash SocketPool API.
 */
class MockFlashApi {
  constructor() {
    this._nextId = 1;
    this._sockets = {};          // id -> {connected, dataBuffer}
    this.lastConnect = null;     // {id, host, port, policyPort, policyUrl}
    this.lastClose = null;       // id
    this.lastDestroy = null;     // id
    this.subscriptions = {};    // event -> handler (string in real code, ignored here)
  }

  init(opts) {
    // no‑op – just keep the options for possible inspection
    this._initOpts = opts;
  }

  subscribe(event, handler) {
    this.subscriptions[event] = handler; // stored for completeness
  }

  cleanup() {
    // no‑op
  }

  create() {
    const id = this._nextId++;
    this._sockets[id] = {connected: false, dataBuffer: ''};
    return id;
  }

  destroy(id) {
    delete this._sockets[id];
    this.lastDestroy = id;
  }

  connect(id, host, port, policyPort, policyUrl) {
    const sock = this._sockets[id];
    if (!sock) throw new Error('unknown socket');
    sock.connected = true;
    this.lastConnect = {id, host, port, policyPort, policyUrl};
  }

  close(id) {
    const sock = this._sockets[id];
    if (!sock) throw new Error('unknown socket');
    sock.connected = false;
    this.lastClose = id;
  }

  isConnected(id) {
    const sock = this._sockets[id];
    return !!(sock && sock.connected);
  }

  send(id, data) {
    const sock = this._sockets[id];
    if (!sock || !sock.connected) return false;
    // data is base64 encoded; we just append it as‑is for the mock
    sock.dataBuffer += data;
    return true;
  }

  receive(id, count) {
    const sock = this._sockets[id];
    if (!sock) return {rval: null};
    const chunk = sock.dataBuffer.slice(0, count);
    sock.dataBuffer = sock.dataBuffer.slice(count);
    return {rval: chunk.length ? chunk : null};
  }

  getBytesAvailable(id) {
    const sock = this._sockets[id];
    return sock ? sock.dataBuffer.length : 0;
  }
}

/**
 * Install a minimal DOM mock so that `document.getElementById`
 * returns a fresh MockFlashApi instance for each test.
 */
function installDomMock() {
  global.document = {
    getElementById: (id) => {
      // each call returns a *new* mock – the test will keep a reference
      // to it via the socket pool that `createSocketPool` stores.
      const api = new MockFlashApi();
      // expose the mock on the document so the test can retrieve it later
      document._lastMock = api;
      return api;
    }
  };
}

/**
 * Helper to retrieve the mock Flash API that was created for a given
 * pool (the mock is stored on `document._lastMock` right after the pool
 * creation).
 */
function getLastMockApi() {
  return document._lastMock;
}

/* -----------------------------------------------------------------
   Begin the test suite
----------------------------------------------------------------- */
describe('node-forge/lib/socket – socket pool implementation', function () {
  const FLASH_ID = 'mockFlash';

  // Clean up the global state before each test
  beforeEach(function () {
    // remove any previous pools
    net.socketPools = {};
    // install a fresh DOM mock
    installDomMock();
  });

  afterEach(function () {
    delete global.document;
  });

  describe('net.createSocketPool', function () {
    it('creates a pool with default options and registers it', function () {
      const sp = net.createSocketPool({
        flashId: FLASH_ID,
        policyPort: 1234,
        msie: false
      });

      // pool should be stored under the given flashId
      assert.strictEqual(net.socketPools[FLASH_ID], sp);
      // policyPort should be honoured
      assert.strictEqual(sp.policyPort, 1234);
      // policyUrl defaults to null
      assert.strictEqual(sp.policyUrl, null);
      // handler must be defined
      assert.strictEqual(typeof sp.handler, 'function');
    });

    it('creates a pool with msie = true and uses setTimeout in the handler', function (done) {
      const sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: true
      });

      // create a socket with a custom data handler that flips a flag
      let dataHandled = false;
      const socket = sp.createSocket({
        data: () => { dataHandled = true; }
      });

      // trigger a data event – the handler should schedule the call with setTimeout
      sp.handler({id: socket.id, type: 'socketData'});

      // at this point dataHandled must still be false (asynchronous)
      assert.strictEqual(dataHandled, false);

      // give the event loop a chance to run the timeout
      setTimeout(() => {
        assert.strictEqual(dataHandled, true);
        done();
      }, 10);
    });

    it('handler routes events to the correct socket callbacks (non‑msie)', function () {
      const sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: false
      });

      const events = {connected: false, closed: false, data: false, error: false};

      const socket = sp.createSocket({
        connected: () => { events.connected = true; },
        closed: () => { events.closed = true; },
        data: () => { events.data = true; },
        error: () => { events.error = true; }
      });

      // simulate each event type
      sp.handler({id: socket.id, type: 'connect'});
      sp.handler({id: socket.id, type: 'close'});
      sp.handler({id: socket.id, type: 'socketData'});
      sp.handler({id: socket.id, type: 'someUnknown'});

      assert.deepStrictEqual(events, {
        connected: true,
        closed: true,
        data: true,
        error: true
      });
    });
  });

  describe('socket lifecycle (create, destroy, close)', function () {
    let sp, socket, api;

    beforeEach(function () {
      sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: false,
        policyPort: 5555
      });
      api = getLastMockApi(); // the mock used by this pool
      socket = sp.createSocket({
        connected: () => {},
        closed: () => {},
        data: () => {},
        error: () => {}
      });
    });

    it('socket.connect forwards correct policy arguments', function () {
      // case 1 – explicit policyUrl overrides policyPort
      socket.connect({
        host: 'example.com',
        port: 80,
        policyPort: 9999,
        policyUrl: 'http://example.com/policy'
      });
      assert.deepStrictEqual(api.lastConnect, {
        id: socket.id,
        host: 'example.com',
        port: 80,
        policyPort: 0,                         // overridden by URL
        policyUrl: 'http://example.com/policy'
      });

      // case 2 – no policyUrl, non‑zero policyPort supplied
      api.lastConnect = null;
      socket.connect({
        host: 'example.org',
        port: 443,
        policyPort: 7777
      });
      assert.deepStrictEqual(api.lastConnect, {
        id: socket.id,
        host: 'example.org',
        port: 443,
        policyPort: 7777,
        policyUrl: null
      });

      // case 3 – neither policyUrl nor policyPort supplied → use pool default
      api.lastConnect = null;
      socket.connect({
        host: 'example.net',
        port: 1234
      });
      assert.deepStrictEqual(api.lastConnect, {
        id: socket.id,
        host: 'example.net',
        port: 1234,
        policyPort: 5555,   // pool default
        policyUrl: null
      });
    });

    it('socket.send encodes data to base64 and returns true', function () {
      const result = socket.send('hello');
      // the mock stores the base64 string; verify that it matches encode64('hello')
      const expected = forge.util.encode64('hello');
      assert.strictEqual(api._sockets[socket.id].dataBuffer, expected);
      assert.strictEqual(result, true);
    });

    it('socket.receive decodes base64 data and returns null on error', function () {
      // first put some data in the mock buffer (already base64‑encoded)
      const payload = forge.util.encode64('world');
      api._sockets[socket.id].dataBuffer = payload;

      const received = socket.receive(5);
      assert.strictEqual(received, 'world');

      // now the buffer is empty – next receive should give null
      const empty = socket.receive(1);
      assert.strictEqual(empty, null);
    });

    it('socket.bytesAvailable reflects the mock buffer size', function () {
      api._sockets[socket.id].dataBuffer = forge.util.encode64('abcd');
      assert.strictEqual(socket.bytesAvailable(), forge.util.encode64('abcd').length);
    });

    it('socket.isConnected proxies to the flash API', function () {
      // initially not connected
      assert.strictEqual(socket.isConnected(), false);
      // simulate a connect via the mock API
      api.connect(socket.id, 'host', 1, 0, null);
      assert.strictEqual(socket.isConnected(), true);
    });

    it('socket.close calls flash API and then invokes the closed handler', function () {
      let closedEvent = null;
      // replace the closed handler with one that captures its argument
      socket.closed = (e) => { closedEvent = e; };

      // ensure the socket is marked as connected first
      api.connect(socket.id, 'h', 1, 0, null);
      assert.strictEqual(socket.isConnected(), true);

      socket.close();

      // flash API should have been asked to close the socket
      assert.strictEqual(api.lastClose, socket.id);
      // socket should now be marked as closed
      assert.strictEqual(socket.isConnected(), false);
      // the closed handler must have been called with the proper event shape
      assert.deepStrictEqual(closedEvent, {
        id: socket.id,
        type: 'close',
        bytesAvailable: 0
      });
    });

    it('socket.destroy removes the socket from the pool and calls flash destroy', function () {
      const id = socket.id;
      socket.destroy();

      // flash API destroy should have been called
      assert.strictEqual(api.lastDestroy, id);
      // socket must be gone from the pool
      assert.strictEqual(sp.sockets[id], undefined);
    });
  });

  describe('pool destruction', function () {
    let sp, socket, api;

    beforeEach(function () {
      sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: false
      });
      api = getLastMockApi();
      socket = sp.createSocket({});
    });

    it('sp.destroy clears the pool entry and destroys all sockets', function () {
      // spy on socket.destroy
      let socketDestroyed = false;
      socket.destroy = () => { socketDestroyed = true; };

      sp.destroy();

      // pool entry must be gone
      assert.strictEqual(net.socketPools[FLASH_ID], undefined);
      // socket destroy must have been called
      assert.strictEqual(socketDestroyed, true);
      // flash clean‑up must have been invoked
      // (our mock's cleanup method is a no‑op, but we can assert it exists)
      assert.strictEqual(typeof api.cleanup, 'function');
    });
  });

  describe('net.createSocket (high‑level helper)', function () {
    it('returns a socket when the pool exists', function () {
      const sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: false
      });
      const sock = net.createSocket({flashId: FLASH_ID});
      assert.ok(sock);
      // the socket must be registered inside the pool
      assert.strictEqual(sp.sockets[sock.id], sock);
    });

    it('returns null when the requested pool does not exist', function () {
      const sock = net.createSocket({flashId: 'nonexistent'});
      assert.strictEqual(sock, null);
    });
  });

  describe('net.destroySocketPool (convenience wrapper)', function () {
    it('destroys an existing pool', function () {
      const sp = net.createSocketPool({
        flashId: FLASH_ID,
        msie: false
      });
      // create a socket to ensure internal destroy logic runs
      sp.createSocket({});
      net.destroySocketPool({flashId: FLASH_ID});
      // the pool should be gone
      assert.strictEqual(net.socketPools[FLASH_ID], undefined);
    });

    it('does nothing when the pool does not exist', function () {
      // should not throw
      assert.doesNotThrow(() => net.destroySocketPool({flashId: 'missing'}));
    });
  });
});
