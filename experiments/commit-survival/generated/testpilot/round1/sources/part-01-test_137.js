let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.unpad', function(done) {
        // Create an instance of the ECB mode object
        let ecbMode = new node_forge.cipher.modes.ecb();
        // For testing we use a small block size (8 bytes) to keep the example simple
        ecbMode.blockSize = 8;

        // Helper to create a raw buffer from a string (including binary padding bytes)
        function createRawBuffer(str) {
            // node-forge's createBuffer defaults to UTF-8, so we use the 'raw' encoding
            return node_forge.util.createBuffer(str, 'raw');
        }

        // ----- Positive test: correct PKCS#7 padding -----
        // Original data (5 bytes) + PKCS#7 padding to reach block size 8 (3 bytes of value 0x03)
        let padded = createRawBuffer('HELLO' + String.fromCharCode(0x03, 0x03, 0x03));
        // Ensure the buffer length is as expected before unpadding
        assert.strictEqual(padded.length(), 8, 'Padded buffer should be 8 bytes long');

        // Perform unpadding
        ecbMode.unpad(padded);

        // After unpadding, the buffer should contain only the original data
        assert.strictEqual(padded.length(), 5, 'Unpadded buffer should be 5 bytes long');
        assert.strictEqual(padded.getBytes(), 'HELLO', 'Unpadded data should match original');

        // ----- Negative test: incorrect padding should throw -----
        // Create a buffer with invalid padding (last byte = 0x05 but only 3 padding bytes present)
        let invalidPadded = createRawBuffer('HELLO' + String.fromCharCode(0x05, 0x05, 0x05));
        // The unpad method should throw an error due to invalid padding
        assert.throws(() => {
            ecbMode.unpad(invalidPadded);
        }, /invalid padding/i, 'Unpad should throw on invalid padding');

        done();
    });
});