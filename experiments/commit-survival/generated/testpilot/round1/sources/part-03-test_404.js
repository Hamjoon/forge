let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the proper namespacedescribe('test node_forge', function() {
  it('test node-forge.random.pools[23].digest', function(done) {
    // Grab the 24th entropy pool (index 23)
    const pool = forge.random.pools[23];

    // Reset the pool to a known empty state
    pool.start();

    // First digest – should be a ByteStringBuffer of length 32 (SHA‑256)
    const digest1 = pool.digest();
    assert(digest1 && typeof digest1.getBytes === 'function',
      'digest should return a ByteStringBuffer');
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'SHA‑256 digest length should be 32 bytes');

    // Digest again without changing state – should be identical
    const digest2 = pool.digest();
    assert.strictEqual(digest2.getBytes(), bytes1,
      'Digest must be deterministic when the pool state does not change');

    // Add some entropy to the pool (the second argument is the entropy estimate)
    // In node‑forge the method is called `add`, not `addEntropy`.
    pool.add('hello world', 0);

    // Digest after adding data – must differ from the previous digest
    const digest3 = pool.digest();
    assert.notStrictEqual(digest3.getBytes(), bytes1,
      'Digest should change after adding entropy to the pool');

    done();
  });
});