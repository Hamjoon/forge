let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.binary.base58.encode', function(done) {
        // Round‑trip tests without line breaks
        const testStrings = [
            '',
            'Hello World',
            'The quick brown fox jumps over the lazy dog'
        ];
        testStrings.forEach(str => {
            const encoded = node_forge.util.binary.base58.encode(str);
            const decoded = node_forge.util.binary.base58.decode(encoded);
            assert.strictEqual(decoded, str, `Round‑trip failed for "${str}"`);
        });

        // Test the maxline argument – ensure line breaks are inserted
        const longStr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        const maxline = 10;
        const encodedWithLines = node_forge.util.binary.base58.encode(longStr, maxline);
        const lines = encodedWithLines.spl    })
})