let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getInt16Le', function(done) {
        // Create a new ByteBuffer
        let bb = new node_forge.util.ByteBuffer();

        // Write a positive 16‑bit integer in little‑endian order
        bb.putInt16Le(0x1234);
        // Write a negative 16‑bit integer (should be stored as 0xFFFF)
        bb.putInt16Le(-1);

        // Reset the read position to the start of the buffer
        bb.seek(0);

        // Read the values back using getInt16Le
        let val1 = bb.getInt16Le();
        let val2 = bb.getInt16Le();

        // Verify that the values match what was written
        assert.strictEqual(val1, 0x1234);
        assert.strictEqual(val2, -1);

        done();
    });
});