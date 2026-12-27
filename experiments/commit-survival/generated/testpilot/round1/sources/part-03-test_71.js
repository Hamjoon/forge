let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.decode64', function(done) {
        // Simple known Base64 string
        const input = 'SGVsbG8gd29ybGQh'; // "Hello world!"
        const expected = 'Hello world!';
        const result = node_forge.util.decode64(input);
        assert.strictEqual(result, expected, 'decode64 should correctly decode a standard Base64 string');

        // Edge case: empty string
        assert.strictEqual(node_forge.util.decode64(''), '', 'decode64 should return an empty string for empty input');

        done();
    });
});