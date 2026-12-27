let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[21].update', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[21];

    // Reset internal state so the test is deterministic
    pool.md.messageLength = 0;
    // Reset the fullMessageLength array to all zeros (preserve its length)
    for (let i = 0; i < pool.md.fullMessageLength.length; ++i) {
      pool.md.fullMessageLength[i] = 0;
    }
    // Reset the input buffer
    pool._input = new node_forge.util.ByteStringBuffer();

    // 1. Test UTF‑8 encoding handling
    const utf8Msg = 'abc';               // 3 ASCII characters → 3 bytes when UTF‑8 encoded
    const resultMd1 = pool.update(utf8Msg, 'utf8');

    // The function should return the md object
    assert.strictEqual(resultMd1, pool.md, 'update should return the md object');
    // Message length should have increased by 3
    assert.strictEqual(pool.md.messageLength, 3, 'messageLength should be 3 after UTF‑8 update');

    // 2. Test raw byte handling (no encoding argument)
    const rawMsg = '\x01\x02\x03\x04';   // 4 raw bytes
    const prevLength = pool.md.messageLength;
    const resultMd2 = pool.update(rawMsg); // no encoding, raw bytes used directly

    // The function should still return the md object
    assert.strictEqual(resultMd2, pool.md, 'update should return the md object for raw input');
    // Message length should have increased by the raw byte count (4)
    assert.strictEqual(pool.md.messageLength, prevLength + rawMsg.length,
      'messageLength should increase by raw byte count');

    // 3. Verify that the fullMessageLength array reflects the total length.
    // The algorithm stores the length as a 64‑bit value split into 32‑bit parts.
    // Reconstruct the 64‑bit length from the array (little‑endian order used by forge).
    let reconstructed = 0;
    for (let i = pool.md.fullMessageLength.length - 1; i >= 0; --i) {
      reconstructed = (reconstructed * 0x100000000) + (pool.md.fullMessageLength[i] >>> 0);
    }
    assert.strictEqual(reconstructed, pool.md.messageLength,
      'fullMessageLength should represent the same total as messageLength');

    done();
  });
});