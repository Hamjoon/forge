let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[21].start', function(done) {
    // Grab the 22nd random pool (index 21) and start it
    const pool = node_forge.random.pools[21];
    const md = pool.start();

    // The returned object should be a message‑digest like object
    assert.strictEqual(typeof md, 'object', 'md should be an object');

    // messageLength must be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength must be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    // The length of the array is derived from pool.messageLengthSize (bytes) divided by 4 (32‑bit words)
    const expectedLength = (pool.messageLengthSize || 0) / 4;
    if (expectedLength) {
      assert.strictEqual(md.fullMessageLength.length, expectedLength,
        `fullMessageLength should have ${expectedLength} entries`);
    }
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // Internal state should be initialized with the SHA‑256 IV constants
    // In node‑forge the state lives on the message‑digest object, not on the pool.
    assert.ok(md._state, '_state should exist on the message‑digest (md) object');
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
    Object.keys(expectedState).forEach(key => {
      assert.strictEqual(md._state[key], expectedState[key],
        `_state.${key} should be ${expectedState[key].toString(16)}`);
    });

    done();
  });
});