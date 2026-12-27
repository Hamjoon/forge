let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putInt16', function(done) {
        // Create a new ByteBuffer and write a known 16‑bit integer.
        const buf = new node_forge.util.ByteBuffer();
        const ret = buf.putInt16(0x1234);
        // The method should return the same buffer (for chaining).
        assert.strictEqual(ret, buf);
        // The buffer should now contain the two bytes 0x12 and 0x34.
        assert.strictEqual(buf.toHex(), '1234');

        // Additional sanity check with a different value.
        const buf2 = new node_forge.util.ByteBuffer();
        buf2.putInt16(0xABCD);
        assert.strictEqual(buf2.toHex(), 'abcd');

        done();
    });
});