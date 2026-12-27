let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt32', function(done) {
        // Create a new empty DataBuffer
        const buf = node_forge.util.createBuffer();

        // Verify that putInt32 returns the buffer itself (chainable)
        const ret = buf.putInt32(0x01020304);
        assert.strictEqual(ret, buf, 'putInt32 should return the buffer for chaining');

        // After a single putInt32, the buffer should contain the correct 4‑byte big‑endian value
        assert.strictEqual(buf.toHex(), '01020304', 'Buffer should contain the correct hex representation after first putInt32');

        // Chain another putInt32 call and verify the combined contents
        buf.putInt32(0xAABBCCDD);
        assert.strictEqual(buf.toHex(), '01020304aabbccdd', 'Buffer should contain the correct hex representation after two putInt32 calls');

        // Ensure the buffer length reflects the two 32‑bit integers (8 bytes)
        assert.strictEqual(buf.length(), 8, 'Buffer length should be 8 after two putInt32 calls');

        done();
    });
});