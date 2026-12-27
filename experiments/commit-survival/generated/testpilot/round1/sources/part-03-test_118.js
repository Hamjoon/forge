let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.getAlgorithm', function(done) {
        // Verify that a known algorithm returns a valid object
        const alg = node_forge.cipher.getAlgorithm('AES-CBC');
        assert.ok(alg, 'Algorithm object should be returned');
        assert.equal(typeof alg.encrypt, 'function', 'Algorithm should have an encrypt function');
        assert.equal(typeof alg.decrypt, 'function', 'Algorithm should have a decrypt function');

        // Verify that an unknown algorithm throws an error
        assert.throws(() => {
            node_forge.cipher.getAlgorithm('NON-EXISTENT-ALG');
        }, /unknown cipher algorithm/i, 'Should throw for unknown algorithm');

        done();
    });
});