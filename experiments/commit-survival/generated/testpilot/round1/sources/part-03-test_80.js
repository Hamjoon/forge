let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.binary.base58.encode', function(done) {
        // Simple encoding without line breaks
        const input = "Hello World"; // ASCII string
        const expected = "JxF12TrwUP45BMd";
        const result = node_forge.util.binary.base58.encode(input);
        assert.strictEqual(result, expected, 'Base58 encoding should match known value');

        // Encoding with maxline to force line breaks every 5 characters
        const maxline = 5;
        const expectedWithLines = "JxF12\nTrwUP\n45BMd";
        const resultWithLines = node_forge.util.binary.base58.encode(input, maxline);
        assert.strictEqual(resultWithLines, expectedWithLines, 'Base58 encoding with maxline should insert newlines');

        done();
    });
});