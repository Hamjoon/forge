let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.registerWorker', function(done) {
    // ---- mock "self" / worker -------------------------------------------------
    const mock = {
      // store listeners by event name
      listeners: {},
      // store posted messages for inspection
      posted: [],
      addEventListener(event, fn) {
        this.listeners[event] = fn;
      },
      removeEventListener(event, fn) {
        if (this.listeners[event] === fn) {
          delete this.listeners[event];
        }
      },
      postMessage(msg) {
        this.posted.push(msg);
      }
    };

    // Preserve any existing global.self and replace it with our mock.
    const originalSelf = global.self;
    global.self = mock;

    try {
      // Register the mock as a worker (self === worker branch)
      node_forge.random.registerWorker(mock);

      // Use the public seedFile API – it will delegate to the ctx.seedFile we just set.
      const neededBytes = 4;
      const fakeBytes = [0x01, 0x02, 0x03, 0x04];

      // Call seedFile; it should post a message requesting random bytes.
      node_forge.random.seedFile(neededBytes, function(err, bytes) {
        // This callback should be invoked after we simulate the worker's response.
        assert.strictEqual(err, null, 'error should be null');
        assert.deepStrictEqual(bytes, fakeBytes, 'bytes should match the simulated response');
        done();
      });

      // Verify that a message was posted requesting the needed bytes.
      assert.strictEqual(mock.posted.length, 1, 'one message should have been posted');
      const postedMsg = mock.posted[0];
      assert.ok(postedMsg.forge && postedMsg.forge.prng, 'posted message should contain forge.prng');
      assert.strictEqual(postedMsg.forge.prng.needed, neededBytes, 'posted needed value should match');

      // Simulate the worker sending back the random bytes.
      const messageListener = mock.listeners['message'];
      assert.ok(typeof messageListener === 'function', 'message listener should be registered');

      // Fire the listener with a synthetic event containing the bytes.
      const syntheticEvent = {
        data: {
          forge: {
            prng: {
              err: null,
              bytes: fakeBytes
            }
          }
        }
      };
      messageListener(syntheticEvent);
    } finally {
      // Restore the original global.self (or delete it if it didn't exist).
      if (originalSelf !== undefined) {
        global.self = originalSelf;
      } else {
        delete global.self;
      }
    }
  });
});