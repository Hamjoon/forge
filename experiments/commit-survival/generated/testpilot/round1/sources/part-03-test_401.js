let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[23].digest', function(done) {
    // Grab the specific pool
    const pool = node_forge.random.pools[23];

    // Ensure the pool is in a known state by clearing any existing entropy.
    // The pool object exposes a `clear` method for this purpose.
    if (typeof pool.clear === 'function') {
      pool.clear();
    }

    // Add a deterministic piece of entropy so the digest result is repeatable.
    const testData = 'unit-test-entropy';
    // `addEntropy` expects the number of bits of entropy supplied.
    pool.addEntropy(testData, testData.length * 8);

    // First digest – should be a 32‑byte SHA‑256 hash.
    const firstDigest = pool.digest();
    assert.strictEqual(firstDigest.length(), 32, 'Digest length should be 32 bytes');

    // Second digest without adding more entropy – should be identical to the first.
    const secondDigest = pool.digest();
    assert.strictEqual(secondDigest.length(), 32, 'Digest length should still be 32 bytes');
    assert.strictEqual(
      firstDigest.getBytes(),
      secondDigest.getBytes(),
      'Digest should be deterministic when no new entropy is added'
    );

    // Verify that the digest matches a direct SHA‑256 of the added data.
    const expected = node_forge.sha256.create().update(testData).digest().getBytes();
    assert.strictEqual(
      firstDigest.getBytes(),
      expected,
      'Digest should equal SHA‑256 of the supplied entropy'
    );

    done();
  });
});