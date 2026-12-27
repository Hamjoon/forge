let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt24', function(done) {
        // Positive value test: 0x010203 should be encoded as 01 02 03
        let bufPos = new node_forge.util.ByteStringBuffer();
        bufPos.putInt24(0x010203);
        assert.strictEqual(bufPos.toHex(), '010203', 'putInt24 should write the correct big‑endian bytes for a positive value');

        // Negative value test: -1 should be encoded as FF FF FF (two's complement)
        let bufNeg = new node_forge.util.ByteStringBuffer();
        bufNeg.putInt24(-1);
        assert.strictEqual(bufNeg.toHex(), 'ffffff', 'putInt24 should correctly handle negative values using two\'s complement');

        done();
    });
});