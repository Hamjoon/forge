/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

describe('random.registerWorker', function () {
  let ctx;
  let mockWorker;
  let mockSelf;
  let mainThreadListener;

  // -------------------------------------------------------------------------
  // Helper to create a mock "self" / worker‑like object.
  // -------------------------------------------------------------------------
  function createMockEnv() {
    return {
      _listeners: {},
      addEventListener(type, listener) {
        if (!this._listeners[type]) {
          this._listeners[type] = [];
        }
        this._listeners[type].push(listener);
      },
      removeEventListener(type, listener) {
        if (!this._listeners[type]) return;
        this._listeners[type] = this._listeners[type].filter(l => l !== listener);
      },
      postMessage(msg) {
        // Store the last message for assertions.
        this.lastMessage = msg;
        // If this is the *worker* side, forward the message to the main‑thread
        // listener that the test installs.
        if (typeof mainThreadListener === 'function') {
          // Simulate the main‑thread receiving the message.
          mainThreadListener({ data: msg });
        }
      },
      getMessageListener() {
        // Return the first registered "message" listener (the tests only ever
        // register a single listener per environment).
        return (this._listeners['message'] || [])[0];
      }
    };
  }

  // -------------------------------------------------------------------------
  // Create a PRNG context before the suite runs.
  // -------------------------------------------------------------------------
  before(function () {
    // node‑forge exposes a PRNG factory via `random.createInstance()`.
    // The previous code attempted to use `random.create`, which does not exist.
    ctx = node_forge.random.createInstance();
  });

  // -------------------------------------------------------------------------
  // Set up fresh mock environments before each test.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Mock the main‑thread side (worker that receives messages from the
    // self‑aware PRNG implementation).
    mockWorker = createMockEnv();

    // Mock the self (worker) side that the PRNG will talk to.
    mockSelf = createMockEnv();

    // Reset the placeholder that will capture the listener the main thread
    // registers when `registerWorker` is called from the worker side.
    mainThreadListener = null;

    // Install the mock self globally and register it with the PRNG context.
    // This makes `ctx.seedFile` become the self‑aware implementation that
    // communicates via `postMessage`.
    global.self = mockSelf;
    ctx.registerWorker(mockSelf);
  });

  // -------------------------------------------------------------------------
  // Clean up after each test.
  // -------------------------------------------------------------------------
  afterEach(function () {
    mockWorker = null;
    mockSelf = null;
    mainThreadListener = null;
    // Remove the global `self` to avoid leaking it into other tests.
    delete global.self;
  });

  // -------------------------------------------------------------------------
  // Dispose of the PRNG context after the suite finishes.
  // -------------------------------------------------------------------------
  after(function () {
    ctx = null;
  });

  // -------------------------------------------------------------------------
  // Tests for the self‑aware seedFile implementation.
  // -------------------------------------------------------------------------
  it('replaces ctx.seedFile with a self‑aware implementation', function (done) {
    assert.strictEqual(typeof ctx.seedFile, 'function');

    const cb = (err, bytes) => {
      assert.strictEqual(err, null);
      assert.strictEqual(bytes, 'ABCD');
      // listener should have been removed
      assert.strictEqual(
        (mockSelf._listeners['message'] || []).length,
        0,
        'listener was not removed after callback'
      );
      done();
    };

    ctx.seedFile(4, cb);

    // a listener must have been added
    const listener = mockSelf.getMessageListener();
    assert.ok(listener, 'listener was not added');

    // verify the posted request message
    assert.deepStrictEqual(
      mockSelf.lastMessage,
      { forge: { prng: { needed: 4 } } },
      'postMessage payload is incorrect'
    );

    // simulate the response from the main thread
    const responseEvent = {
      data: {
        forge: {
          prng: {
            err: null,
            bytes: 'ABCD'
          }
        }
      }
    };
    listener(responseEvent);
  });

  it('propagates error from the response message', function (done) {
    const errObj = new Error('boom');
    const cb = (err, bytes) => {
      assert.strictEqual(err, errObj);
      assert.strictEqual(bytes, 'XXXXX');
      done();
    };

    ctx.seedFile(5, cb);
    const listener = mockSelf.getMessageListener();
    listener({
      data: {
        forge: {
          prng: {
            err: errObj,
            bytes: 'XXXXX'
          }
        }
      }
    });
  });

  it('handles a response without an explicit err field (err becomes undefined)', function (done) {
    let called = false;
    const cb = (err, bytes) => {
      called = true;
      assert.strictEqual(err, undefined);
      assert.strictEqual(bytes, 'ABC');
      done();
    };

    ctx.seedFile(3, cb);
    const listener = mockSelf.getMessageListener();
    // message missing the `err` property
    listener({
      data: {
        forge: {
          prng: {
            bytes: 'ABC'
          }
        }
      }
    });
  });

  it('supports concurrent seedFile calls with independent listeners', function (done) {
    let cb1Called = false;
    let cb2Called = false;

    const cb1 = (err, bytes) => {
      cb1Called = true;
      assert.strictEqual(err, null);
      assert.strictEqual(bytes, '12');
      if (cb1Called && cb2Called) done();
    };
    const cb2 = (err, bytes) => {
      cb2Called = true;
      assert.strictEqual(err, null);
      assert.strictEqual(bytes, 'ABCD');
      if (cb1Called && cb2Called) done();
    };

    ctx.seedFile(2, cb1);
    ctx.seedFile(4, cb2);

    // two distinct listeners must exist
    const listeners = mockSelf._listeners['message'] || [];
    assert.strictEqual(listeners.length, 2, 'expected two listeners');

    // first response
    listeners[0]({
      data: {
        forge: {
          prng: {
            err: null,
            bytes: '12'
          }
        }
      }
    });

    // second response
    listeners[1]({
      data: {
        forge: {
          prng: {
            err: null,
            bytes: 'ABCD'
          }
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // Tests for the main‑thread side of registerWorker (worker object).
  // -------------------------------------------------------------------------
  it('attaches a listener that forwards needed bytes to ctx.seedFile and replies', function (done) {
    // stub ctx.seedFile to avoid real entropy generation
    ctx.seedFile = function (needed, cb) {
      assert.strictEqual(needed, 6);
      cb(null, 'XYZ123');
    };

    ctx.registerWorker(mockWorker);

    // retrieve the listener that registerWorker added
    const listener = mockWorker.getMessageListener();
    assert.ok(listener, 'listener was not added to mockWorker');

    // simulate a request from the worker
    listener({
      data: {
        forge: {
          prng: {
            needed: 6
          }
        }
      }
    });

    // verify that the worker received the correct response
    assert.deepStrictEqual(
      mockWorker.lastMessage,
      { forge: { prng: { err: null, bytes: 'XYZ123' } } },
      'worker response payload is incorrect'
    );
    done();
  });

  it('forwards errors from ctx.seedFile back to the worker', function (done) {
    ctx.seedFile = function (needed, cb) {
      assert.strictEqual(needed, 3);
      cb('errX', '123');
    };

    ctx.registerWorker(mockWorker);
    const listener = mockWorker.getMessageListener();

    listener({
      data: {
        forge: {
          prng: {
            needed: 3
          }
        }
      }
    });

    assert.deepStrictEqual(
      mockWorker.lastMessage,
      { forge: { prng: { err: 'errX', bytes: '123' } } },
      'error response payload is incorrect'
    );
    done();
  });

  it('ignores unrelated messages', function () {
    let seedFileCalled = false;
    ctx.seedFile = function () {
      seedFileCalled = true;
    };

    ctx.registerWorker(mockWorker);
    const listener = mockWorker.getMessageListener();

    // send a message that does not match the expected structure
    listener({ data: { foo: 'bar' } });

    assert.strictEqual(seedFileCalled, false, 'seedFile should not have been called');
    assert.strictEqual(mockWorker.lastMessage, undefined, 'no postMessage should have been sent');
  });

  // -------------------------------------------------------------------------
  // Validation of argument types / error handling.
  // -------------------------------------------------------------------------
  it('throws when worker lacks addEventListener (main‑thread path)', function () {
    const badWorker = { addEventListener: 'not a function' };
    assert.throws(() => {
      ctx.registerWorker(badWorker);
    }, TypeError);
  });

  it('throws when worker is null', function () {
    assert.throws(() => {
      ctx.registerWorker(null);
    }, TypeError);
  });

  it('throws ReferenceError when global self is undefined', function () {
    delete global.self; // ensure self is not defined
    assert.throws(() => {
      ctx.registerWorker({});
    }, ReferenceError);
  });

  it('throws TypeError when self lacks addEventListener (self path)', function () {
    const badSelf = { removeEventListener: () => {}, postMessage: () => {} };
    global.self = badSelf;
    ctx.registerWorker(badSelf);
    assert.throws(() => {
      ctx.seedFile(1, () => {});
    }, TypeError);
  });

  it('throws TypeError when self lacks removeEventListener (self path, after response)', function () {
    const badSelf = {
      _listeners: {},
      addEventListener(type, listener) {
        if (!this._listeners[type]) this._listeners[type] = [];
        this._listeners[type].push(listener);
      },
      // removeEventListener is intentionally missing
      postMessage(msg) {
        this.lastMessage = msg;
      },
      getMessageListener() {
        return (this._listeners['message'] || [])[0];
      }
    };
    global.self = badSelf;
    ctx.registerWorker(badSelf);

    const cb = () => {};
    ctx.seedFile(4, cb);
    const listener = badSelf.getMessageListener();

    // simulate a proper response – the listener will try to call
    // badSelf.removeEventListener and should throw
    assert.throws(() => {
      listener({
        data: {
          forge: {
            prng: {
              err: null,
              bytes: 'ABCD'
            }
          }
        }
      });
    }, TypeError);
  });

  it('throws TypeError when self lacks postMessage (self path, during request)', function () {
    const badSelf = {
      _listeners: {},
      addEventListener(type, listener) {
        if (!this._listeners[type]) this._listeners[type] = [];
        this._listeners[type].push(listener);
      },
      removeEventListener(type, listener) {
        if (!this._listeners[type]) return;
        this._listeners[type] = this._listeners[type].filter(l => l !== listener);
      }
      // postMessage is missing
    };
    global.self = badSelf;
    ctx.registerWorker(badSelf);
    assert.throws(() => {
      ctx.seedFile(2, () => {});
    }, TypeError);
  });

  it('throws TypeError when self listener receives event without data', function () {
    const goodSelf = createMockEnv();
    global.self = goodSelf;
    ctx.registerWorker(goodSelf);

    ctx.seedFile(3, () => {});
    const listener = goodSelf.getMessageListener();

    assert.throws(() => {
      listener({}); // no data property
    }, TypeError);
  });

  it('throws TypeError when main‑thread listener receives event without data', function () {
    global.self = {}; // any object, just to avoid ReferenceError
    ctx.registerWorker(mockWorker);
    const listener = mockWorker.getMessageListener();

    assert.throws(() => {
      listener({}); // missing data
    }, TypeError);
  });

  it('throws TypeError when worker.addEventListener is not a function (main‑thread path)', function () {
    const badWorker = { addEventListener: 'string', postMessage: () => {} };
    global.self = {}; // ensure self exists
    assert.throws(() => {
      ctx.registerWorker(badWorker);
    }, TypeError);
  });

  it('throws TypeError when worker.postMessage is not a function (main‑thread path)', function () {
    const badWorker = {
      addEventListener(type, listener) {
        if (!this._listeners) this._listeners = {};
        if (!this._listeners[type]) this._listeners[type] = [];
        this._listeners[type].push(listener);
      },
      postMessage: 'not a function'
    };
    global.self = {}; // ensure self exists
    ctx.registerWorker(badWorker);
    const listener = badWorker._listeners['message'][0];

    // stub ctx.seedFile to avoid real work
    ctx.seedFile = function (needed, cb) {
      cb(null, 'data');
    };

    assert.throws(() => {
      listener({
        data: {
          forge: {
            prng: {
              needed: 4
            }
          }
        }
      });
    }, TypeError);
  });
});
