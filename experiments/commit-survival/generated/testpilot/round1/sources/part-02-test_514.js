let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.modInt', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // n <= 0 should return 0
        assert.strictEqual(ZERO.modInt(0), 0, 'ZERO.modInt(0) should be 0');
        assert.strictEqual(ZERO.modInt(-5), 0, 'ZERO.modInt(-5) should be 0');

        // Positive n values should also return 0
        const positiveNs = [1, 2, 3, 5, 10, 123456789];
        positiveNs.forEach(n => {
            assert.strictEqual(ZERO.modInt(n), 0, `ZERO.modInt(${n}) should be 0`);
        });

        done();
    });
});