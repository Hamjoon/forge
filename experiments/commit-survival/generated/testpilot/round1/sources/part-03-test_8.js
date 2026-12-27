let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt32Le', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Test a known positive integer (0x01020304)
        const bufPos = new ByteBuffer();
        const posVal = 0x01020304;
        bufPos.putInt32Le(posVal);
        const posBytes = bufPos.getBytes(4);
        const posCodes = Array.from(posBytes).map(ch => ch.charCodeAt(0));
        // Little‑endian representation should be 04 03 02 01
        assert.deepStrictEqual(posCodes, [0x04, 0x03, 0x02, 0x01],
            'putInt32Le did not write positive integer in little‑endian order');

        // Test a negative integer (-1) which should be 0xFFFFFFFF
        const bufNeg = new ByteBuffer();
        const negVal = -1;
        bufNeg.putInt32Le(negVal);
        const negBytes = bufNeg.getBytes(4);
        const negCodes = Array.from(negBytes).map(ch => ch.charCodeAt(0));
        // Little‑endian representation should be FF FF FF FF
        assert.deepStrictEqual(negCodes, [0xFF, 0xFF, 0xFF, 0xFF],
            'putInt32Le did not write negative integer in little‑endian order');

        done();
    });
});