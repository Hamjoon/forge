let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.binary.base64.encode', function(done) {
        // Simple encoding without line breaks
        const input = "Hello"; // binary string (each char = one byte)
        const expected = "SGVsbG8="; // Base64 of "Hello"
        const result = node_forge.util.binary.base64.encode(input);
        assert.strictEqual(result, expected, 'Base64 encoding without maxline failed');

        // Encoding with a maxline length of 4 (should insert CRLF every 4 chars)
        const maxline = 4;
        const expectedWithLineBreaks = "SGVs\r\nbG8="; // "SGVs" + CRLF + "bG8="
        const resultWithLineBreaks = node_forge.util.binary.base64.encode(input, maxline);
        assert.strictEqual(resultWithLineBreaks, expectedWithLineBreaks, 'Base64 encoding with maxline failed');

        done();
    });
});