let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.decode64', function(done) {
        // Known plain text
        const original = 'Hello world!';
        // Encode it to base64 using forge
        const encoded = node_forge.util.encode64(original);
        // Decode the base64 back to a string
        const decoded = node_forge.util.decode64(encoded);
        // Verify that the decoded string matches the original
        assert.strictEqual(decoded, original);
        done();
    });
});