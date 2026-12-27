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
    // In node‑forge the SHA‑256 state is stored on the message‑digest object as an
    // array called `_state`.  The values are the standard SHA‑256 initial constants.
    const expectedState = [
      0x6A09E667,
      0xBB67AE85,
      0x3C6EF372,
      0xA54FF53A,
      0x510E527F,
      0x9B05688C,
      0x1F83D9AB,
      0x5BE0CD19
    ];
    assert.deepStrictEqual(md._state, expectedState,
      'Message‑digest internal state should match SHA‑256 initial values');

    // 3. Verify that a fresh input buffer is created
    // The buffer lives on the message‑digest object as `_input`.
    assert.ok(md._input, 'Message‑digest should have an _input buffer after start');
    // The buffer should be empty (length 0)
    assert.strictEqual(md._input.length(), 0,
      'The _input buffer should be empty after start');

    done();
  });
});