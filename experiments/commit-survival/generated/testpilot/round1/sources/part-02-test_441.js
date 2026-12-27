let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[26].start', function(done) {
        // Ensure that calling start on the entropy pool does not throw
        assert.doesNotThrow(() => {
            node_forge.random.pools[26].start();
        }, 'Calling start on pool[26] should not throw');

        // After starting the pool, we should still be able to generate random bytes
        const randomBytes = node_forge.random.getBytesSync(4);
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');
        assert.strictEqual(randomBytes.length, 4, 'Random bytes length should be 4');

        done();
    });
});