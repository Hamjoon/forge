let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional name

describe('test node_forge', function() {
  it('test node-forge.random.pools[16].digest', function(done) {
    // Grab the 17th entropy pool (index 16)
    const pool = forge.random.pools[16];

    // First digest – should be a 32‑byte SHA‑256 hash
    const digest1 = pool.digest();
    // forge.util.ByteStringBuffer provides .bytes() which returns a string
    // whose length equals the number of bytes in the buffer.
    assert.strictEqual(digest1.bytes().length, 32,
      'Digest length should be 32 bytes');

    // Store the hex representation for later comparison
    const hex1 = digest1.toHex();

    // Add some known data to the pool – this should change the internal state
    // ByteStringBuffer does not have an `add` method; use `putBytes` instead.
    pool.putBytes('forge-test-data');

    // Second digest – should still be 32 bytes but different from the first
    const digest2 = pool.digest();
    assert.strictEqual(digest2.bytes().length, 32,
      'Digest length should remain 32 bytes after adding data');

    const hex2 = digest2.toHex();

    // The two digests must differ because the pool state changed
    assert.notStrictEqual(hex1, hex2,
      'Digest should change after adding entropy');

    // Calling digest again without further changes should give the same result
    const digest3 = pool.digest();
    assert.strictEqual(digest3.toHex(), hex2,
      'Digest should be stable between calls when state is unchanged');

    done();
  });
});