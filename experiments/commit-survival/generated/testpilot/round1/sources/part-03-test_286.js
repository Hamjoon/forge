let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].start', function(done) {
    // Grab the second random pool (index 1) and invoke start()
    const pool = node_forge.random.pools[1];
    const md = pool.start();

    // 1. Verify that the message length counters are reset
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0 after start');
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // 2. Verify that the internal state (SHA‑256 initial hash values) is set correctly
    const expectedState = {
      h0: 0x6A09E667,
      h1: 0xBB67AE85,
      h2: 0x3C6EF372,
      h3: 0xA54FF53A,
      h4: 0x510E527F,
      h5: 0x9B05688C,
      h6: 0x1F83D9AB,
      h7: 0x5BE0CD19
    };
    // The pool stores its state in a private `_state` property
    assert.deepStrictEqual(pool._state, expectedState, 'Pool internal state should match SHA‑256 initial values');

    // 3. Verify that a fresh input buffer is created
    assert.ok(pool._input, 'Pool should have an _input buffer after start');
    // The buffer should be empty (length 0)
    assert.strictEqual(pool._input.length(), 0, 'The _input buffer should be empty after start');

    done();
  });
});