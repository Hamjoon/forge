let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[26].digest', function(done) {
    // Grab the pool at index 26
    const pool = node_forge.random.pools[26];

    // Add deterministic entropy to the *global* random instance.
    // The second argument is an entropy estimate; 0 is fine for deterministic data.
    // This will affect all pools, including the one we are testing.
    node_forge.random.addEntropy('testdata', 0);

    // Compute the digest twice
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Verify that the returned object behaves like a ByteStringBuffer
    assert(
      digest1 && typeof digest1.getBytes === 'function',
      'digest should return a ByteStringBuffer'
    );

    // The SHA‑256 digest length must be 32 bytes
    assert.strictEqual(
      digest1.length(),
      32,
      'SHA‑256 digest length should be 32 bytes'
    );

    // The digest operation should be idempotent – repeated calls give the same result
    assert.strictEqual(
      digest1.getBytes(),
      digest2.getBytes(),
      'Repeated digest calls should return identical results'
    );

    done();
  });
});