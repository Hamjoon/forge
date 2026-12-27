let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[14].update', function (done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[14];
    assert(pool, 'Pool 14 should exist');

    // ---- UTF‑8 update ----------------------------------------------------
    // Record entropy before the UTF‑8 update
    const entropyBeforeUtf8 = pool.entropy || 0;

    // Feed a known UTF‑8 string into the pool (no explicit encoding needed;
    // node‑forge treats a plain string as UTF‑8)
    pool.update('hello world');

    // The entropy should have increased after the update
    const entropyAfterUtf8 = pool.entropy || 0;
    assert(
      entropyAfterUtf8 > entropyBeforeUtf8,
      'Entropy should increase after a UTF‑8 update'
    );

    // ---- Binary update ----------------------------------------------------
    // Create a binary string (Node Buffer → binary string)
    const binaryData = Buffer.from([0x00, 0xFF, 0x7A]).toString('binary');

    // Record entropy before the binary update
    const entropyBeforeBinary = pool.entropy || 0;

    // Feed the binary data into the pool (explicitly tell forge it's binary)
    pool.update(binaryData, 'binary');

    // The entropy should increase again after the binary update
    const entropyAfterBinary = pool.entropy || 0;
    assert(
      entropyAfterBinary > entropyBeforeBinary,
      'Entropy should increase after a binary update'
    );

    done();
  });
});