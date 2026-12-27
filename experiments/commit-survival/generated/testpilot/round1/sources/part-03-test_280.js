let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.prng.create', function(done) {
        // Simple plugin that uses Node's crypto for randomness
        const crypto = require('crypto');
        const plugin = {
            // seedFile is called by the PRNG during initialization
            seedFile: function(neededBytes) {
                // return a Buffer; node-forge will coerce it to a string internally
                return crypto.randomBytes(neededBytes);
            },
            // getBytes is used for subsequent random byte requests
            getBytes: function(neededBytes) {
                return crypto.randomBytes(neededBytes);
            }
        };

        // Create the PRNG with our plugin
        const prng = node_forge.prng.create(plugin);

        // ---- Synchronous test ----
        const syncBytes = prng.getBytesSync(16);
        assert.equal(typeof syncBytes, 'string', 'sync output should be a string');
        assert.equal(syncBytes.length, 16, 'sync output should be 16 bytes long');

        // ---- Asynchronous test ----
        prng.getBytes(16, function(err, asyncBytes) {
            assert.ifError(err);
            assert.equal(typeof asyncBytes, 'string', 'async output should be a string');
            assert.equal(asyncBytes.length, 16, 'async output should be 16 bytes long');
            // Very unlikely that the two random strings are identical
            assert.notEqual(syncBytes, asyncBytes, 'sync and async outputs should differ');
            done();
        });
    });
});