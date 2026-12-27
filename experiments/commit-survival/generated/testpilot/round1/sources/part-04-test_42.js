let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt16', function(done) {
        // Positive value test
        let dbPos = new node_forge.util.DataBuffer();
        dbPos.putInt16(0x1234); // 0x12 0x34 in big‑endian
        let hexPos = node_forge.util.bytesToHex(dbPos.bytes());
        assert.strictEqual(hexPos, '1234', 'putInt16 should encode 0x1234 as 0x12 0x34');

        // Negative value test (two’s complement)
        let dbNeg = new node_forge.util.DataBuffer();
        dbNeg.putInt16(-1); // should be 0xFF 0xFF
        let hexNeg = node_forge.util.bytesToHex(dbNeg.bytes());
        assert.strictEqual(hexNeg, 'ffff', 'putInt16 should encode -1 as 0xFF 0xFF');

        done();
    });
});