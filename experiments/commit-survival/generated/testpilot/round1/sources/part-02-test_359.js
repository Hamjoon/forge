let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[10].start', function(done) {
    // Invoke the start method on the 11th entropy pool
    const md = node_forge.random.pools[10].start();

    // The returned object should exist
    assert.ok(md, 'md should be truthy');

    // Verify that the message length counters are correctly initialised
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // Verify the initial hash state constants (SHA‑256 initial values)
    // In forge the internal state is stored on a private `_state` property.
    if (md._state) {
      assert.strictEqual(md._state.h0, 0x6A09E667, 'h0 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h1, 0xBB67AE85, 'h1 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h2, 0x3C6EF372, 'h2 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h3, 0xA54FF53A, 'h3 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h4, 0x510E527F, 'h4 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h5, 0x9B05688C, 'h5 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h6, 0x1F83D9AB, 'h6 should match SHA‑256 initial value');
      assert.strictEqual(md._state.h7, 0x5BE0CD19, 'h7 should match SHA‑256 initial value');
    }

    done();
  });
});