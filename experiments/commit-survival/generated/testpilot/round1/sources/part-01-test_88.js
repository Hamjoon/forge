let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.binary.baseN.encode', function(done) {
        // 1. Hex encoding (no line breaks)
        const hexAlphabet = '0123456789ABCDEF';
        const binaryInputHex = '\x00\x01\x02\x03\x0F\x10';
        const expectedHex = '000102030F10';
        const actualHex = node_forge.util.binary.baseN.encode(binaryInputHex, hexAlphabet);
        assert.strictEqual(actualHex, expectedHex, 'Hex encoding failed');

        // 2. Base64 encoding without line breaks
        const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        const binaryInputB64 = 'test'; // ASCII string, each char is a byte
        const expectedB64 = 'dGVzdA==';
        const actualB64 = node_forge.util.binary.baseN.encode(binaryInputB64, base64Alphabet);
        assert.strictEqual(actualB64, expectedB64, 'Base64 encoding failed');

        // 3. Base64 encoding with maxline = 4 (should insert newline after every 4 chars)
        const maxline = 4;
        const expectedB64Wrapped = 'dGVz\ndA==';
        const actualB64Wrapped = node_forge.util.binary.baseN.encode(binaryInputB64, base64Alphabet, maxline);
        assert.strictEqual(actualB64Wrapped, expectedB64Wrapped, 'Base64 encoding with maxline failed');

        done();
    });
});