let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[15].digest', function(done) {
    // Create a fresh random instance so the pool is in a known state.
    const rng = forge.random.createInstance();
    const pool = rng.pools[15];

    // Seed the RNG (which internally adds the data to the appropriate pool).
    const data = 'test-data-12345';
    rng.seed(data);

    // Compute the expected SHA‑256 digest of the seeded data using the
    // high‑level API (which we know is correct).
    const md = forge.md.sha256.create();
    md.update(data);
    const expectedDigest = md.digest().getBytes();

    // Get the digest directly from the pool.
    const poolDigest = pool.digest().getBytes();

    // The digest should be exactly 32 bytes (256 bits).
    assert.strictEqual(poolDigest.length, 32, 'Digest length should be 32 bytes');

    // The pool digest should match the SHA‑256 of the data we seeded.
    assert.strictEqual(poolDigest, expectedDigest, 'Pool digest does not match expected SHA‑256');

    done();
  });
});