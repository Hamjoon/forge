let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getInt24Le', function(done) {
        // Helper to create a DataBuffer from an array of byte values
        function makeBuffer(bytes) {
            const buf = new node_forge.util.DataBuffer();
            bytes.forEach(b => buf.putByte(b));
            return buf;
        }

        // Helper to convert the 24‑bit value returned by getInt24Le
        // (which is unsigned) into a signed 24‑bit integer.
        function toSigned24(val) {
            // 0x7FFFFF is the max positive 24‑bit value.
            // If the sign‑bit (bit 23) is set, subtract 2^24 to get the
            // correct negative representation.
            return (val & 0x800000) ? val - 0x1000000 : val;
        }

        // Positive value: 0x030201 (little‑endian bytes 0x01,0x02,0x03)
        const bufPos = makeBuffer([0x01, 0x02, 0x03]);
        const valPos = toSigned24(bufPos.getInt24Le());
        assert.strictEqual(valPos, 0x030201, 'Positive 24‑bit little‑endian value');

        // Negative value -1: 0xFFFFFF (bytes 0xFF,0xFF,0xFF)
        const bufNeg1 = makeBuffer([0xFF, 0xFF, 0xFF]);
        const valNeg1 = toSigned24(bufNeg1.getInt24Le());
        assert.strictEqual(valNeg1, -1, 'Negative value -1');

        // Negative value -2: 0xFFFFFE (bytes 0xFE,0xFF,0xFF)
        const bufNeg2 = makeBuffer([0xFE, 0xFF, 0xFF]);
        const valNeg2 = toSigned24(bufNeg2.getInt24Le());
        assert.strictEqual(valNeg2, -2, 'Negative value -2');

        done();
    });
});