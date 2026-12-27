let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[18].start', function(done) {
        // Ensure calling start() does not throw an exception
        assert.doesNotThrow(() => {
            node_forge.random.pools[18].start();
        });

        // If the pool exposes a `started` flag, verify it is truthy.
        // This check is defensive – if the flag does not exist we simply skip it.
        if (typeof node_forge.random.pools[18].started !== 'undefined') {
            assert.ok(node_forge.random.pools[18].started, 'Pool should be marked as started');
        }

        done();
    });
});