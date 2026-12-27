let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.binary.base58.decode', function(done) {
        // Prepare a known binary string
        const original = 'Hello World! This is a test of base58 encoding/decoding.';
        // Encode it using the library's base58 encoder
        const encoded = node_forge.util.binary.base58.encode(original);
        // Now decode the encoded string
        const decoded = node_forge.util.binary.base58.decode(encoded);
        // The decoded result should be exactly the original binary string
        assert.strictEqual(decoded, original);
        // Also verify that decoding with a maxline argument works (should be identical)
        const decodedWithMaxline = node_forge.util.binary.base58.decode(encoded, 64);
        assert.strictEqual(decodedWithMaxline, original);
        done();
    });
});