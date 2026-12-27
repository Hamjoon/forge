let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[10].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[10];

        // Record entropy before the update (if the property exists)
        const beforeEntropy = typeof pool.entropy === 'number' ? pool.entropy : null;

        // Perform the update – it should not throw and return a hash object
        const result = pool.update('test message', 'utf8');

        // The update method returns a hash object (e.g. SHA‑256).  Verify its shape
        // instead of expecting `undefined`.
        assert.ok(result && typeof result === 'object',
            'update should return a hash object');
        // basic sanity checks for the returned hash object
        assert.strictEqual(result.algorithm, 'sha256',
            'hash algorithm should be sha256');
        assert.ok(typeof result.update === 'function' && typeof result.digest === 'function',
            'hash object should expose update() and digest() methods');

        // If the pool tracks entropy, ensure it increased
        if (beforeEntropy !== null) {
            assert(
                typeof pool.entropy === 'number' && pool.entropy > beforeEntropy,
                'entropy should increase after update'
            );
        }

        // Verify that the PRNG still works after the update
        const randomBytes = node_forge.random.getBytesSync(16);
        assert.strictEqual(typeof randomBytes, 'string', 'random bytes should be a string');
        assert.strictEqual(randomBytes.length, 16, 'should generate the requested number of bytes');

        done();
    });
});