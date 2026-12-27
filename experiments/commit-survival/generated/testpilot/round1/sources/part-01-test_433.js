let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[25].digest', function(done) {
    // Obtain the pool at index 25
    const pool = node_forge.random.pools[25];
    assert(pool, 'Expected pool at index 25 to exist');

    // -----------------------------------------------------------------
    // The pool may be empty (no entropy) which results in an empty digest.
    // Seed the pool with a small amount of deterministic data so that the
    // digest is non‑empty.  In a real‑world scenario the pool would already
    // contain entropy collected from the OS.
    // -----------------------------------------------------------------
    const seedData = node_forge.util.createBuffer('test-seed-data');
    // The second argument is the estimated entropy bits; 0 is fine for a
    // deterministic test value.
    pool.addEntropy(seedData, 0);

    // Compute the digest
    const digest = pool.digest();

    // The digest should be a ByteStringBuffer (has getBytes method)
    assert.strictEqual(
      typeof digest.getBytes,
      'function',
      'Digest should be a ByteStringBuffer'
    );

    // Verify the raw byte length (SHA‑256 => 32 bytes)
    const rawBytes = digest.getBytes();
    assert.strictEqual(
      rawBytes.length,
      32,
      'Digest should be 32 bytes long'
    );

    // Verify the hex representation length (64 hex chars)
    const hex = digest.toHex();
    assert.strictEqual(
      hex.length,
      64,
      'Hex representation of digest should be 64 characters long'
    );

    done();
  });
});