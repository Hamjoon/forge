let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt32', function(done) {
        // Test a positive 32‑bit integer (big‑endian)
        const bufPos = node_forge.util.createBuffer();
        bufPos.putInt32(0x01020304);
        const bytesPos = bufPos.getBytes();
        assert.strictEqual(bytesPos, '\x01\x02\x03\x04');

        // Test a negative 32‑bit integer (two's complement)
        const bufNeg = node_forge.util.createBuffer();
        bufNeg.putInt32(-1);
        const bytesNeg = bufNeg.getBytes();
        assert.strictEqual(bytesNeg, '\xFF\xFF\xFF\xFF');

        done();
    });
});