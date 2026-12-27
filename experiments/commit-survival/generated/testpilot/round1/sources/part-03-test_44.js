let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putSignedInt', function(done) {
        // Helper to convert a string of bytes to an array of numeric byte values
        function bytesToArray(str) {
            let arr = [];
            for (let i = 0; i < str.length; ++i) {
                arr.push(str.charCodeAt(i) & 0xFF);
            }
            return arr;
        }

        // Test cases: [value, byteLength, expectedByteArray]
        const cases = [
            // 1‑byte signed integers
            [-1, 1, [0xFF]],
            [0, 1, [0x00]],
            [127, 1, [0x7F]],
            [-128, 1, [0x80]],
            // 2‑byte signed integers
            [-1, 2, [0xFF, 0xFF]],
            [0, 2, [0x00, 0x00]],
            [0x1234, 2, [0x12, 0x34]],
            [-32768, 2, [0x80, 0x00]],
            // 3‑byte signed integers (testing truncation / sign‑extension)
            [-1, 3, [0xFF, 0xFF, 0xFF]],
            [0x010203, 3, [0x01, 0x02, 0x03]],
            [-0x010203, 3, [0xFE, 0xFD, 0xFD]]
        ];

        cases.forEach(([value, nBytes, expected]) => {
            const db = new node_forge.util.DataBuffer();

            // `putSignedInt` expects the size in **bits**, not bytes.
            // Convert the byte length to bits (8, 16, 24, or 32).
            const nBits = nBytes * 8;
            db.putSignedInt(value, nBits);

            const result = bytesToArray(db.getBytes(nBytes));
            assert.deepStrictEqual(
                result,
                expected,
                `putSignedInt(${value}, ${nBytes} bytes)`
            );
        });

        done();
    });
});