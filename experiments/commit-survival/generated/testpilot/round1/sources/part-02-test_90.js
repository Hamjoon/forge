let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.binary.baseN.decode', function(done) {
        // Test Base64 decoding
        const base64Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        const base64Input = "SGVsbG8="; // "Hello" in Base64
        const decodedBase64 = node_forge.util.binary.baseN.decode(base64Input, base64Alphabet);
        assert.strictEqual(Buffer.from(decodedBase64, 'binary').toString('utf8'), "Hello");

        // Test Base16 (hex) decoding
        const hexAlphabet = "0123456789abcdef";
        const hexInput = "48656c6c6f"; // "Hello" in hex
        const decodedHex = node_forge.util.binary.baseN.decode(hexInput, hexAlphabet);
        assert.strictEqual(Buffer.from(decodedHex, 'binary').toString('utf8'), "Hello");

        done();
    });
});