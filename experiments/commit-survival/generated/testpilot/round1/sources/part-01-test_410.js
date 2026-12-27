let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the forge namespace

describe('test node_forge', function() {
  it('test node-forge.random.pools[21].digest', function(done) {
    // Grab the 22nd entropy pool (index 21)
    const pool = forge.random.pools[21];

    // Ensure the pool has some data – generate a few random bytes.
    // This internally feeds entropy into the pools.
    forge.random.getBytesSync(32);

    // Call the digest method.
    const digest = pool.digest();

    // The digest should be a forge ByteStringBuffer.
    assert(
      digest && typeof digest.getBytes === 'function',
      'digest() should return a ByteStringBuffer'
    );

    // The SHA‑256 digest must be exactly 32 bytes (256 bits).
    const bytes = digest.getBytes();
    assert.strictEqual(
      bytes.length,
      32,
      `SHA‑256 digest length should be 32 bytes, got ${bytes.length}`
    );

    // The digest should be repeatable – calling digest again without
    // adding more entropy must give the same result.
    const digest2 = pool.digest();
    assert.strictEqual(
      digest2.getBytes(),
      bytes,
      'Digest should be deterministic for the same pool state'
    );

    done();
  });
});