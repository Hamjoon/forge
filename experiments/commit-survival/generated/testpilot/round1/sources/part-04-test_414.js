let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[21].update', function (done) {
    // Create a fresh random instance – this guarantees that the pools array
    // (with 32 pools) is present.
    const rng = forge.random.createInstance();

    // Grab the 22nd entropy pool (index 21)
    const pool = rng.pools[21];
    assert(pool, 'Pool 21 should exist');

    // Record initial entropy length (the pool stores entropy as a string)
    const initialLength = pool.entropy.length;

    // Update the pool with a UTF‑8 string
    const utf8Msg = 'hello';
    pool.update(utf8Msg, 'utf8');

    // Verify that entropy grew
    const afterUtf8Length = pool.entropy.length;
    assert(
      afterUtf8Length > initialLength,
      'Entropy length should increase after UTF‑8 update'
    );

    // Update the pool with a hex string
    const hexMsg = 'deadbeef'; // 4 bytes when decoded from hex
    const lengthBeforeHex = pool.entropy.length;
    pool.update(hexMsg, 'hex');
    const lengthAfterHex = pool.entropy.length;

    // Verify that exactly 4 bytes were added
    assert.strictEqual(
      lengthAfterHex - lengthBeforeHex,
      hexMsg.length / 2,
      'Hex update should add the correct number of bytes'
    );

    done();
  });
});