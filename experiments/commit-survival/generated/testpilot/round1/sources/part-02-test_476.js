let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.registerWorker', function(done) {
    // ----- arrange ---------------------------------------------------------
    // Save original seedFile (if any) so we can restore it later.
    const originalSeedFile = node_forge.random.seedFile;

    // Save original global `self` (if any) – `registerWorker` expects `self`
    // to exist (as it does in a WebWorker). We'll replace it with our mock
    // worker for the duration of the test.
    const originalSelf = global.self;

    // Create a mock worker that mimics the minimal WebWorker API used by
    // `registerWorker`. It records listeners and the last message posted.
    const mockWorker = {
      _listeners: {},
      addEventListener(event, fn) {
        this._listeners[event] = fn;
      },
      removeEventListener(event, fn) {
        if (this._listeners[event] === fn) {
          delete this._listeners[event];
        }
      },
      postMessage(msg) {
        // Store the message so the test can inspect it later.
        this.lastMessage = msg;
      },
      // Helper to simulate an incoming message from the main thread.
      _triggerMessage(data) {
        const listener = this._listeners['message'];
        if (listener) {
          listener({ data });
        }
      }
    };

    // Make the mock worker appear as the global `self` that the forge code
    // expects when running inside a WebWorker.
    global.self = mockWorker;

    // Stub `seedFile` so we can control its behaviour and verify that it is
    // called with the correct `needed` value.
    let seedFileCalledWith = null;
    node_forge.random.seedFile = function(needed, callback) {
      seedFileCalledWith = needed;
      // Simulate async behaviour – call the callback on next tick.
      process.nextTick(() => callback(null, 'FAKE_RANDOM_BYTES'));
    };

    // ----- act -------------------------------------------------------------
    // Register the mock worker.
    node_forge.random.registerWorker(mockWorker);

    // Simulate the main thread asking the worker for 13 random bytes.
    const neededBytes = 13;
    mockWorker._triggerMessage({ forge: { prng: { needed: neededBytes } } });

    // ----- assert ----------------------------------------------------------
    // 1. `seedFile` should have been called with the requested number of bytes.
    assert.strictEqual(
      seedFileCalledWith,
      neededBytes,
      '`seedFile` was not called with the expected `needed` value'
    );

    // 2. The worker should have posted a message back containing the result.
    const expectedMessage = {
      forge: {
        prng: {
          err: null,
          bytes: 'FAKE_RANDOM_BYTES'
        }
      }
    };
    assert.deepStrictEqual(
      mockWorker.lastMessage,
      expectedMessage,
      'Worker did not post the expected message back to the main thread'
    );

    // ----- cleanup ---------------------------------------------------------
    // Restore the original `seedFile` implementation.
    if (originalSeedFile) {
      node_forge.random.seedFile = originalSeedFile;
    } else {
      delete node_forge.random.seedFile;
    }

    // Restore the original global `self`.
    if (originalSelf !== undefined) {
      global.self = originalSelf;
    } else {
      delete global.self;
    }

    done();
  });
});