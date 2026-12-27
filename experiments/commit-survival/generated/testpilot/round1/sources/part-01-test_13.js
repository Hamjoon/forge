let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt24', function(done) {
        // Helper to create a ByteBuffer with given byte values
        function makeBuffer(bytes) {
            const bb = new node_forge.util.ByteBuffer();
            bytes.forEach(b => bb.putByte(b));
            // reset offset to start for reading
            bb.seek(0);
            return bb;
        }

        // Positive 24‑bit integer: 0x01 0x02 0x03 => 66051
        let bbPos = makeBuffer([0x01, 0x02, 0x03]);
        let valPos = bbPos.getInt24();
        assert.strictEqual(valPos, 0x010203, 'Positive 24‑bit value should be read correctly');
        assert.strictEqual(bbPos.read, 3, 'Offset should advance by 3 after getInt24');

        // Negative 24‑bit integer: 0xFF 0xFF 0xFF => -1
        let bbNegOne = makeBuffer([0xFF, 0xFF, 0xFF]);
        let valNegOne = bbNegOne.getInt24();
        assert.strictEqual(valNegOne, -1, 'All‑ones should be interpreted as -1');
        assert.strictEqual(bbNegOne.read, 3, 'Offset should advance by 3 after getInt24');

        // Most negative 24‑bit integer: 0x80 0x00 0x00 => -8388608
        let bbMin = makeBuffer([0x80, 0x00, 0x00]);
        let valMin = bbMin.getInt24();
        // 0x800000 sign‑extended to 32‑bit => -0x800000 = -8388608
        assert.strictEqual(valMin, -8388608, 'Most negative 24‑bit value should be read correctly');
        assert.strictEqual(bbMin.read, 3, 'Offset should advance by 3 after getInt24');

        done();
    });
});