let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.collect', function(done) {
        // Generate some entropy bytes synchronously
        const entropy = node_forge.random.getBytesSync(16);
        // Verify we got the expected amount of bytes
        assert.strictEqual(entropy.length, 16, 'entropy length should be 16');

        // Collect the entropy – this should not throw
        assert.doesNotThrow(() => {
            node_forge.random.collect(entropy);
        }, 'collect should not throw an error');

        // After collecting, request more random bytes
        const randomBytes = node_forge.random.getBytesSync(32);
        // Verify the returned value is a binary string of the correct length
        assert.strictEqual(randomBytes.length, 32, 'randomBytes length should be 32');
        assert.strictEqual(typeof randomBytes, 'string', 'randomBytes should be a string');

        done();
    });
});