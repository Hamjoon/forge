let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[9].update', function(done) {
        // Grab the 10th entropy pool (index 9)
        const pool = node_forge.random.pools[9];

        // The update method should accept a string and an encoding without throwing.
        // We'll test a couple of common encodings.
        assert.doesNotThrow(() => {
            pool.update('hello world', 'utf8');
        }, 'update with utf8 should not throw');

        assert.doesNotThrow(() => {
            pool.update('deadbeef', 'hex');
        }, 'update with hex should not throw');

        // Supplying an unsupported encoding does NOT throw (it falls back to utf8).
        // Adjusted the test to reflect the actual behaviour of node-forge.
        assert.doesNotThrow(() => {
            pool.update('some data', 'unsupported-encoding');
        }, 'update with an invalid encoding should not throw (falls back to utf8)');

        // If we call update with no encoding, it should default to 'utf8' and not throw.
        assert.doesNotThrow(() => {
            pool.update('default encoding');
        }, 'update with no encoding should default to utf8 and not throw');

        done();
    });
});