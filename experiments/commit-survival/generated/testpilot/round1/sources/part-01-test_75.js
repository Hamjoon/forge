let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.int32ToBytes', function(done) {
        // Helper to convert the returned binary string to an array of byte values
        function strToByteArray(str) {
            return Array.from(Buffer.from(str, 'binary'));
        }

        // Test cases: [input integer, expected byte array (big‑endian)]
        const cases = [
            [0x00000000, [0x00, 0x00, 0x00, 0x00]],
            [0x00000001, [0x00, 0x00, 0x00, 0x01]],
            [0x12345678, [0x12, 0x34, 0x56, 0x78]],
            [0xFFFFFFFF, [0xFF, 0xFF, 0xFF, 0xFF]],
            [0x7F000001, [0x7F, 0x00, 0x00, 0x01]]
        ];

        cases.forEach(([input, expected]) => {
            const resultStr = node_forge.util.int32ToBytes(input);
            // The function should return a 4‑character binary string
            assert.strictEqual(resultStr.length, 4, `Length mismatch for input ${input}`);

            const resultBytes = strToByteArray(resultStr);
            assert.deepStrictEqual(resultBytes, expected,
                `Byte mismatch for input ${input}: expected ${expected}, got ${resultBytes}`);
        });

        done();
    });
});