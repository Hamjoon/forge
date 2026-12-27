let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[9].digest', function(done) {
        // Create a fresh PRNG instance so the pool starts empty.
        const prng = node_forge.random.createInstance();

        // Grab the 10th entropy pool (index 9) and feed it known data.
        const pool = prng.pools[9];
        const testData = 'deterministic test data';
        // The second argument is an estimate of entropy bits; 0 is fine for the test.
        pool.addEntropy(testData, 0);

        // Compute the digest produced by the pool.
        const poolDigest = pool.digest().getBytes();

        // Compute the expected SHA‑256 digest of the same data using forge's MD implementation.
        const md = node_forge.md.sha256.create();
        md.update(testData, 'utf8');
        const expectedDigest = md.digest().getBytes();

        // The two digests should be identical.
        assert.strictEqual(poolDigest, expectedDigest);
        done();
    });
});