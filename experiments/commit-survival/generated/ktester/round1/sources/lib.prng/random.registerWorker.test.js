const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that mimics a Web‑Worker‑like object.
 * It stores the listener added via `addEventListener('message', …)`
 * and allows the test to trigger a message event manually.
 */
class MockWorker {
  constructor() {
    this._listener = null;
    this.sentMessages = []; // messages posted *to* the worker (postMessage)
  }
  addEventListener(event, listener) {
    if (event === 'message') this._listener = listener;
  }
  removeEventListener(event, listener) {
    if (event === 'message' && this._listener === listener) this._listener = null;
  }
  postMessage(msg) {
    this.sentMessages.push(msg);
  }
  /** Simulate the worker sending a message back to the main thread. */
  triggerMessage(data) {
    if (typeof this._listener === 'function') {
      this._listener({ data });
    }
  }
  reset() {
    this._listener = null;
    this.sentMessages = [];
  }
}

/**
 * Mock of the `self` object that exists inside a Web‑Worker.
 */
class MockSelf {
  constructor() {
    this._listener = null;
    this.sentMessages = []; // messages posted *from* the worker (postMessage)
  }
  addEventListener(event, listener) {
    if (event === 'message') this._listener = listener;
  }
  removeEventListener(event, listener) {
    if (event === 'message' && this._listener === listener) this._listener = null;
  }
  postMessage(msg) {
    this.sentMessages.push(msg);
  }
  /** Simulate the main thread replying to the worker. */
  triggerMessage(data) {
    if (typeof this._listener === 'function') {
      this._listener({ data });
    }
  }
  reset() {
    this._listener = null;
    this.sentMessages = [];
  }
}

/**
 * Convenience accessor for the PRNG context under test.
 */
function getCtx() {
  return node_forge.random;
}

/* -------------------------------------------------------------------------
 * Ensure a global `self` identifier exists so that the library code can
 * reference it without throwing a ReferenceError, even when we do not
 * provide a real worker‑self implementation.
 * ------------------------------------------------------------------------- */
global.self = undefined;

describe('random.registerWorker', function () {
  /** The mock worker used for the “main‑thread” branch of registerWorker. */
  let mockWorker;
  /** The mock self used for the “worker‑self” branch. */
  let mockSelf;

  /** Reference to the PRNG context (node_forge.random) – kept for clarity. */
  const prng = node_forge.random;

  beforeEach(function () {
    // Fresh instances before each test.
    mockWorker = new MockWorker();
    mockSelf = new MockSelf();
  });

  afterEach(function () {
    // Clean up.
    mockWorker.reset();
    mockWorker = null;
    mockSelf.reset();
    mockSelf = null;
    delete global.self; // remove any shimmed self
    // Re‑create the identifier for the next test.
    global.self = undefined;
  });

  // -------------------------------------------------------------------------
  //  The actual test cases.
  // -------------------------------------------------------------------------

  it('registerWorker – self (worker === self) – basic request/response', function (done) {
    const ctx = getCtx();
    // make self point to our mock
    global.self = mockSelf;

    // register the mock as the worker (identical to self)
    ctx.registerWorker(mockSelf);

    // after registration, ctx.seedFile should be replaced
    assert.strictEqual(typeof ctx.seedFile, 'function');

    // invoke seedFile requesting 3 bytes
    ctx.seedFile(3, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, 'ABC');
      // listener must have been removed
      assert.strictEqual(mockSelf._listener, null);
      done();
    });

    // the seedFile implementation should have posted a request message
    assert.strictEqual(mockSelf.sentMessages.length, 1);
    assert.deepStrictEqual(mockSelf.sentMessages[0], {
      forge: { prng: { needed: 3 } }
    });

    // simulate the main thread replying with three bytes
    mockSelf.triggerMessage({
      forge: { prng: { err: null, bytes: 'ABC' } }
    });
  });

  it('registerWorker – self (worker === self) – error propagation', function (done) {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    const testError = new Error('entropy-failed');

    ctx.seedFile(2, function (err, bytes) {
      assert.strictEqual(err, testError);
      assert.strictEqual(bytes, null);
      assert.strictEqual(mockSelf._listener, null); // listener removed
      done();
    });

    mockSelf.triggerMessage({
      forge: { prng: { err: testError, bytes: null } }
    });
  });

  it('registerWorker – self (worker === self) – zero‑byte request', function (done) {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    ctx.seedFile(0, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      assert.strictEqual(mockSelf._listener, null);
      done();
    });

    // even for zero bytes a message is posted
    assert.strictEqual(mockSelf.sentMessages.length, 1);
    mockSelf.triggerMessage({
      forge: { prng: { err: null, bytes: '' } }
    });
  });

  it('registerWorker – self (worker === self) – repeated calls', function (done) {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    // first call
    ctx.seedFile(1, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, 'X');
      // second call should still work after listener removal
      ctx.seedFile(1, function (err2, bytes2) {
        assert.ifError(err2);
        assert.strictEqual(bytes2, 'Y');
        done();
      });
      // trigger second response
      mockSelf.triggerMessage({
        forge: { prng: { err: null, bytes: 'Y' } }
      });
    });

    // trigger first response
    mockSelf.triggerMessage({
      forge: { prng: { err: null, bytes: 'X' } }
    });
  });

  it('registerWorker – self (worker === self) – callback not a function (null)', function () {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    // invoke with null callback – the listener will later try to call it
    ctx.seedFile(4, null);

    // simulate a normal response; we expect a TypeError to be thrown
    assert.throws(() => {
      mockSelf.triggerMessage({
        forge: { prng: { err: null, bytes: 'ABCD' } }
      });
    }, TypeError);
  });

  it('registerWorker – self (worker === self) – callback not a function (number)', function () {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    ctx.seedFile(2, 123); // non‑function

    assert.throws(() => {
      mockSelf.triggerMessage({
        forge: { prng: { err: null, bytes: 'AB' } }
      });
    }, TypeError);
  });

  it('registerWorker – self (worker === self) – malformed message data', function () {
    const ctx = getCtx();
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);

    let callbackCalled = false;
    ctx.seedFile(1, function () {
      callbackCalled = true;
    });

    // message without the expected forge.prng structure – should be ignored
    mockSelf.triggerMessage({ data: { wrong: true } });

    // No exception should be thrown, listener should be cleared, callback not called
    assert.strictEqual(mockSelf._listener, null);
    assert.strictEqual(callbackCalled, false);
  });

  it('registerWorker – self missing EventTarget methods', function () {
    const ctx = getCtx();
    const badSelf = {}; // no addEventListener / postMessage
    global.self = badSelf;

    // The library should gracefully handle the missing methods without throwing.
    const result = ctx.registerWorker(badSelf);
    assert.strictEqual(result, undefined);
  });

  it('registerWorker – main thread (worker !== self) – listener registration', function () {
    const ctx = getCtx();
    // Ensure `self` exists (even if it isn’t a worker) so the library can
    // safely compare `worker === self`.
    global.self = {};

    // stub seedFile to call back synchronously with 'XYZ'
    ctx.seedFile = function (needed, cb) {
      assert.strictEqual(needed, 4);
      cb(null, 'XYZ');
    };

    ctx.registerWorker(mockWorker);
    // after registration a listener must be stored on the mock worker
    assert.strictEqual(typeof mockWorker._listener, 'function');
  });

  it('registerWorker – main thread – single request handling', function (done) {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    // stub seedFile to respond with 'XYZ'
    ctx.seedFile = function (needed, cb) {
      assert.strictEqual(needed, 4);
      cb(null, 'XYZ');
    };

    ctx.registerWorker(mockWorker);

    // simulate worker sending a request
    mockWorker.triggerMessage({
      forge: { prng: { needed: 4 } }
    });

    // the listener should have posted a response back to the worker
    // (asynchronously, but our stub calls back synchronously)
    assert.strictEqual(mockWorker.sentMessages.length, 1);
    assert.deepStrictEqual(mockWorker.sentMessages[0], {
      forge: { prng: { err: null, bytes: 'XYZ' } }
    });
    done();
  });

  it('registerWorker – main thread – multiple sequential requests', function (done) {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    // make seedFile return different values on successive calls
    const responses = ['AA', 'BB'];
    let callCount = 0;
    ctx.seedFile = function (needed, cb) {
      const resp = responses[callCount++];
      cb(null, resp);
    };

    ctx.registerWorker(mockWorker);

    // first request
    mockWorker.triggerMessage({ forge: { prng: { needed: 2 } } });
    // second request
    mockWorker.triggerMessage({ forge: { prng: { needed: 2 } } });

    assert.strictEqual(mockWorker.sentMessages.length, 2);
    assert.deepStrictEqual(mockWorker.sentMessages[0], {
      forge: { prng: { err: null, bytes: 'AA' } }
    });
    assert.deepStrictEqual(mockWorker.sentMessages[1], {
      forge: { prng: { err: null, bytes: 'BB' } }
    });
    done();
  });

  it('registerWorker – main thread – ignore non‑forge messages', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    ctx.registerWorker(mockWorker);
    // send a message that does not contain forge.prng
    mockWorker.triggerMessage({ type: 'ping' });
    // listener should ignore it: no seedFile call, no postMessage
    assert.strictEqual(mockWorker.sentMessages.length, 0);
  });

  it('registerWorker – main thread – worker without postMessage', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    // stub seedFile to call back with 'XYZ'
    ctx.seedFile = function (needed, cb) {
      cb(null, 'XYZ');
    };

    // worker has addEventListener but no postMessage
    const badWorker = {
      addEventListener: function (ev, listener) {
        this._listener = listener;
      },
      triggerMessage: function (msg) {
        if (this._listener) this._listener({ data: msg });
      }
    };

    ctx.registerWorker(badWorker);

    // simulate a proper entropy request and expect a TypeError because postMessage is missing
    assert.throws(() => {
      badWorker.triggerMessage({ forge: { prng: { needed: 3 } } });
    }, TypeError);
  });

  it('registerWorker – invalid worker argument (null)', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    assert.throws(() => {
      ctx.registerWorker(null);
    }, TypeError);
  });

  it('registerWorker – invalid worker argument (primitive number)', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    assert.throws(() => {
      ctx.registerWorker(42);
    }, TypeError);
  });

  it('registerWorker – worker object without addEventListener', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    assert.throws(() => {
      ctx.registerWorker({});
    }, TypeError);
  });

  it('registerWorker – main thread listener registration error', function () {
    const ctx = getCtx();
    // Ensure `self` exists.
    global.self = {};

    const throwingWorker = {
      addEventListener: function () {
        throw new Error('listener registration failed');
      }
    };
    assert.throws(() => {
      ctx.registerWorker(throwingWorker);
    }, /listener registration failed/);
  });
});
