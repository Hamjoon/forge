let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[0].start', function (done) {
    // Create a fresh random generator instance – the built‑in `forge.random`
    // does not expose its internal pools, but `createInstance()` does.
    const rng = forge.random.createInstance();

    // Grab the first random pool from that instance
    const pool = rng.pools[0];
    assert.ok(pool, 'Random pool should exist');

    // (Re)initialize the pool
    pool.start();

    // The pool should expose an internal message‑digest object (md)
    const md = pool.md;
    assert.ok(md, 'md should be created by pool.start()');

    // 1. Verify that the message length is reset to zero
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // 2. Verify that fullMessageLength is an array filled with zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    // 3. Verify that the internal input buffer is a forge buffer and is empty
    const input = pool._input;
    assert.ok(input, '_input should exist');
    // forge.util.createBuffer returns a ByteStringBuffer which has a length() method
    assert.strictEqual(typeof input.length, 'function', '_input should have a length() method');
    assert.strictEqual(input.length(), 0, '_input should be empty after start');

    // 4. Verify that the internal state is initialized to the SHA‑256 IV constants
    const state = pool._state;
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
    for (const key in expectedState) {
      assert.strictEqual(
        state[key],
        expectedState[key],
        `state.${key} should be ${expectedState[key].toString(16)}`
      );
    }

    done();
  });
});