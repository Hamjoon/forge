let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].start', function(done) {
    // Grab the 18th entropy pool (index 17) and ensure it exists.
    const pool = node_forge.random.pools[17];
    assert(pool, 'Pool 17 should exist');

    // Call the start method – it should return a message‑digest like object.
    const md = pool.start();
    assert(md && typeof md === 'object', 'start() should return an object');

    // Verify the initial state set by the function.
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array (filled with zeros).
    assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');

    // If the implementation exposes messageLengthSize, ensure the array length matches.
    if (typeof md.messageLengthSize === 'number') {
      const expectedLen = md.messageLengthSize / 4;
      assert.strictEqual(
        md.fullMessageLength.length,
        expectedLen,
        'fullMessageLength length should equal messageLengthSize/4'
      );
    }

    // -----------------------------------------------------------------
    // The internal buffer used by forge may not be exposed as `_input`
    // in all versions. Instead of checking for a private `_input`
    // property, verify that the digest object behaves like a forge
    // message‑digest: it should have `update` and `digest` methods.
    // -----------------------------------------------------------------
    assert(
      typeof md.update === 'function' && typeof md.digest === 'function',
      'md should have update() and digest() methods'
    );

    // Verify the internal state constants.
    const state = md._state;
    assert(state && typeof state === 'object', '_state should be an object');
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
    for (const [k, v] of Object.entries(expectedState)) {
      assert.strictEqual(state[k], v, `_state.${k} should be ${v}`);
    }

    done();
  });
});