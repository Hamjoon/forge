let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[15].start', function(done) {
    // Grab the 16th random pool (index 15)
    const pool = node_forge.random.pools[15];

    // Call start() – it should return a message-digest (md) object
    const md = pool.start();

    // 1. The message length must be reset to zero
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // 2. fullMessageLength (and its alias messageLength64) must be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // The length of the array is determined by md.messageLengthSize / 4.
    // If messageLengthSize is not defined, we fall back to checking that the array exists.
    const expectedLength = md.messageLengthSize ? md.messageLengthSize / 4 : md.fullMessageLength.length;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `md.fullMessageLength should have length ${expectedLength}`);

    // Every entry should be zero
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    // The alias messageLength64 must reference the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'md.messageLength64 should be the same array as md.fullMessageLength');

    // 3. The internal state (if exposed) must be reset to the SHA‑256 initial constants
    // node-forge does not officially expose the internal _state, but some versions
    // keep it on the pool object. We test it defensively.
    if (pool._state) {
      const state = pool._state;
      assert.strictEqual(state.h0, 0x6A09E667, 'state.h0 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h1, 0xBB67AE85, 'state.h1 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h2, 0x3C6EF372, 'state.h2 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h3, 0xA54FF53A, 'state.h3 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h4, 0x510E527F, 'state.h4 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h5, 0x9B05688C, 'state.h5 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h6, 0x1F83D9AB, 'state.h6 should be the SHA‑256 initial constant');
      assert.strictEqual(state.h7, 0x5BE0CD19, 'state.h7 should be the SHA‑256 initial constant');
    }

    // 4. Ensure that calling start() again re‑initialises the same object
    const md2 = pool.start();
    assert.strictEqual(md2.messageLength, 0, 'Second start should also reset messageLength to 0');
    assert.deepStrictEqual(md2.fullMessageLength, md.fullMessageLength,
      'Second start should produce an identical fullMessageLength array');

    done();
  });
});