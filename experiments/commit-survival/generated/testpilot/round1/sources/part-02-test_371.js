let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[12].digest', function(done) {
    // Grab the 13th entropy pool (index 12)
    const pool = node_forge.random.pools[12];
    // First digest – should be a SHA‑256 hash (32 bytes)
    const digest1 = pool.digest();
    assert.ok(digest1 && typeof digest1.bytes === 'function',
      'digest should return a ByteStringBuffer');
    assert.strictEqual(digest1.length(), 32,
      'SHA‑256 digest should be exactly 32 bytes');

    // A second call without changing state must give the same result
    const digest2 = pool.digest();
    assert.strictEqual(digest1.bytes(), digest2.bytes(),
      'Repeated digest calls should be identical');

    // Adding entropy must change the digest output
    pool.addEntropy('some deterministic entropy', 0, 'test');
    const digest3 = pool.digest();
    assert.notStrictEqual(digest1.bytes(), digest3.bytes(),
      'Digest should change after adding entropy');

    done();
  });
});