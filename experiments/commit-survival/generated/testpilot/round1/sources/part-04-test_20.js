let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt24Le', function(done) {
        // Simple little‑endian 24‑bit value: 0x030201
        let bb = new node_forge.util.ByteBuffer();
        bb.putByte(0x01);
        bb.putByte(0x02);
        bb.putByte(0x03);
        bb.read = 0; // ensure we start at the beginning
        let val = bb.getInt24Le();
        assert.strictEqual(val, 0x030201);
        assert.strictEqual(bb.read, 3); // read pointer should advance by 3

        // Maximum 24‑bit value: 0xFFFFFF
        let bb2 = new node_forge.util.ByteBuffer();
        bb2.putByte(0xFF);
        bb2.putByte(0xFF);
        bb2.putByte(0xFF);
        bb2.read = 0;
        let val2 = bb2.getInt24Le();
        assert.strictEqual(val2, 0xFFFFFF);
        assert.strictEqual(bb2.read, 3);

        done();
    });
});