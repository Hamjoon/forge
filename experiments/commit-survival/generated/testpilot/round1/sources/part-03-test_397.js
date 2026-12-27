let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[0].update', function (done) {
    // Create a fresh random instance so we have a known‑good pool
    const rng = node_forge.random.createInstance();
    const pool = rng.pools[0];

    // Sanity check that the pool exists and has the expected properties
    assert(pool && pool.md && pool._input && typeof pool.update === 'function');

    // Helper to compute a 64‑bit integer from the fullMessageLength array
    const totalLength = (arr) => (arr[0] * 0x100000000) + arr[1];

    // Record the initial state
    const initialMsgLen = pool.md.messageLength;
    const initialFull = pool.md.fullMessageLength.slice(); // copy
    const initialTotal = totalLength(initialFull);

    // Message containing a non‑ASCII character to verify UTF‑8 handling
    const msg = 'é'; // U+00E9, encoded as two bytes in UTF‑8
    const encoded = node_forge.util.encodeUtf8(msg);
    const encodedLen = encoded.length; // should be 2

    // Call update with explicit 'utf8' encoding
    const returnedMd = pool.update(msg, 'utf8');

    // The function should return the same md object stored in the pool
    assert.strictEqual(
      returnedMd,
      pool.md,
      "update should return the pool's md object"
    );

    // Verify that the message length was increased by the number of UTF‑8 bytes
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen + encodedLen,
      'md.messageLength should be increased by the UTF‑8 byte length'
    );

    // Verify that the fullMessageLength array reflects the same increase
    const afterFull = pool.md.fullMessageLength;
    const afterTotal = totalLength(afterFull);
    assert.strictEqual(
      afterTotal,
      initialTotal + encodedLen,
      'fullMessageLength total should increase by the UTF‑8 byte length'
    );

    // After processing, the input buffer should be empty (or compacted)
    // The internal ByteBuffer exposes length() – it should be 0 because
    // _update consumes all bytes.
    assert.strictEqual(
      pool._input.length(),
      0,
      'input buffer should be empty after update'
    );

    done();
  });
});