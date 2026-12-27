let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the proper forge namespace

describe('test node_forge', function() {
    it('test forge.util.encode64 (binary base64 encode)', function(done) {
        // Simple encoding without line breaks
        const input = "Hello";                 // binary string (each char = one byte)
        const expected = "SGVsbG8=";           // Base64 of "Hello"
        const result = forge.util.encode64(input);
        assert.strictEqual(result, expected, 'Base64 encoding without maxline failed');

        // Encoding with a maxline length of 4 (should insert CRLF every 4 chars)
        const maxline = 4;
        const expectedWithLineBreaks = "SGVs\r\nbG8="; // "SGVs" + CRLF + "bG8="
        const resultWithLineBreaks = forge.util.encode64(input, maxline);
        assert.strictEqual(resultWithLineBreaks, expectedWithLineBreaks, 'Base64 encoding with maxline failed');

        done();
    });
});