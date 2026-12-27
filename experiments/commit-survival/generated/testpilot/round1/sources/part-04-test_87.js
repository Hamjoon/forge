let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.binary.base58.decode', function(done) {
        const base58 = node_forge.util.binary.base58;

        // Simple known mappings: "1" -> 0x00, "2" -> 0x01
        assert.strictEqual(base58.decode('1'), '\x00');
        assert.strictEqual(base58.decode('2'), '\x01');

        // Round‑trip test: encode a binary string then decode it back.
        const original = '\x00\x01\x02\xff';
        const encoded = base58.encode(original);
        const roundtrip = base58.decode(encoded);
        assert.strictEqual(roundtrip, original);

        // Test the maxline argument – it should ignore line breaks up to the given length.
        // Insert line breaks every 4 characters.
        const encodedWithNewlines = encoded.match(/.{1,4}/g).join('\n');
        const decodedWithMaxline = base58.decode(encodedWithNewlines, 4);
        assert.strictEqual(decodedWithMaxline, original);

        done();
    });
});