let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // keep the same variable name as in the original test
let node_forge = forge;              // alias for backward‑compatibility with the original code

describe('test node_forge', function() {
  it('test node-forge.random.pools[3].digest', function(done) {
    // Grab the fourth entropy pool (index 3)
    const pool = node_forge.random.pools[3];

    // First digest
    const digest1 = pool.digest();
    // Ensure the returned object behaves like a ByteStringBuffer
    assert(digest1 && typeof digest1.getBytes === 'function',
      'digest() should return a ByteStringBuffer');

    // Extract the raw bytes and verify length (SHA‑256 => 32 bytes)
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'SHA‑256 digest should be exactly 32 bytes');

    // -----------------------------------------------------------------
    // Add fresh entropy so that the pool state changes before the next
    // digest. Without this the pool may return the same digest twice.
    // -----------------------------------------------------------------
    const freshEntropy = node_forge.random.getBytesSync(16); // 16 random bytes
    // The second argument is the estimated entropy in bits.
    pool.addEntropy(freshEntropy, 16 * 8);

    // Second digest – should now be different from the first
    const bytes2 = pool.digest().getBytes();
    assert.notStrictEqual(bytes1, bytes2,
      'Two consecutive digests should not be identical after adding entropy');

    done();
  });
});