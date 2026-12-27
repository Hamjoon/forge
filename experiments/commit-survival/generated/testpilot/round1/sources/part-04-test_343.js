let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[8].start', function(done) {
    // Grab the pool and ensure the start method exists
    const pool = node_forge.random.pools[8];
    assert.ok(typeof pool.start === 'function', 'pool.start should be a function');

    // Call start and capture the returned message‑digest object
    const md = pool.start();

    // In newer versions of node‑forge the digest returned by the pool is
    // *not* automatically started, so we need to invoke `start()` ourselves.
    // This guarantees that the internal fields (`_input`, `_state`, etc.)
    // are created and populated.
    if (typeof md.start === 'function' && md.messageLength === undefined) {
      md.start();
    }

    // Verify basic initialization state
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // _input should be a forge buffer with length 0
    assert.ok(md._input, '_input should exist');
    // forge buffers expose a length() method
    assert.strictEqual(md._input.length(), 0, '_input buffer should be empty');

    // _state should contain the SHA‑256 initial hash values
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
    assert.ok(md._state, '_state should exist');
    for (const [key, value] of Object.entries(expectedState)) {
      assert.strictEqual(md._state[key], value, `${key} should be initialized correctly`);
    }

    done();
  });
});