let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getSignedInt', function(done) {
        const tests = [
            {bytes: [0x7F],                n: 1, expected: 127},
            {bytes: [0x80],                n: 1, expected: -128},
            {bytes: [0x01, 0x00],          n: 2, expected: 256},
            {bytes: [0xFF, 0xFF],          n: 2, expected: -1},
            {bytes: [0x00, 0x01, 0x00],    n: 3, expected: 256},
            {bytes: [0xFF, 0xFF, 0xFF],    n: 3, expected: -1},
            {bytes: [0x80, 0x00, 0x00, 0x00], n: 4, expected: -2147483648},
            {bytes: [0x7F, 0xFF, 0xFF, 0xFF], n: 4, expected: 2147483647}
        ];

        tests.forEach(({bytes, n, expected}) => {
            // Build a binary string from the byte array
            const binary = String.fromCharCode(...bytes);
            // Create a fresh ByteBuffer for each case
            const buf = node_forge.util.createBuffer(binary);
            // Read the signed integer (n is number of bytes → convert to bits)
            const result = buf.getSignedInt(n * 8);
            // Verify the result
            assert.strictEqual(result, expected);
        });

        done();
    });
});