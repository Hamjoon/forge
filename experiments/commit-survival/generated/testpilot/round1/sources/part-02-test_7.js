let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt16', function(done) {
        // Positive number test
        const bbPos = new node_forge.util.ByteBuffer();
        const posValue = 0x1234; // 4660 in decimal
        bbPos.putInt16(posValue);
        // Reset read offset to the beginning
        bbPos.seek(0);
        const readPos = bbPos.getInt16();
        assert.strictEqual(readPos, posValue, 'putInt16 should correctly write a positive 16‑bit integer');

        // Negative number test (signed 16‑bit)
        const bbNeg = new node_forge.util.ByteBuffer();
        const negValue = -1; // should be encoded as 0xFFFF
        bbNeg.putInt16(negValue);
        bbNeg.seek(0);
        const readNeg = bbNeg.getInt16();
        assert.strictEqual(readNeg, negValue, 'putInt16 should correctly write a negative 16‑bit integer');

        done();
    });
});