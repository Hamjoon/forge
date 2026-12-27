let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.seedFile', function(done) {
        // Request zero bytes; the function should invoke the callback immediately without error.
        node_forge.random.seedFile(0, function(err) {
            assert.ifError(err);
            done();
        });
    });
});