let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].start', function(done) {
        // Ensure that calling start() does not throw and returns undefined
        assert.doesNotThrow(() => {
            const result = node_forge.random.pools[5].start();
            assert.strictEqual(result, undefined);
        });

        // Clean up: stop the pool if a stop method exists to avoid side‑effects
        if (typeof node_forge.random.pools[5].stop === 'function') {
            node_forge.random.pools[5].stop();
        }

        done();
    });
});