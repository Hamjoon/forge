let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBuffer', function(done) {
        const forge = node_forge;

        // Create first ByteBuffer and add some data
        const buf1 = new forge.util.ByteBuffer();
        buf1.putBytes('Hello');

        // Create second ByteBuffer and add some data
        const buf2 = new forge.util.ByteBuffer();
        buf2.putBytes('World');

        // Preserve the original contents of buf2 for later comparison
        const originalBuf2Bytes = buf2.bytes();

        // Append buf2 to buf1 using putBuffer
        buf1.putBuffer(buf2);

        // Reset buf2's internal offset so its contents can be read again
        // (putBuffer advances buf2's offset to the end)
        buf2.seek(0);

        // Expected concatenated result
        const expected = 'HelloWorld';

        // Verify that buf1 now contains the concatenated bytes
        assert.strictEqual(buf1.bytes(), expected, 'buf1 should contain the concatenated bytes');

        // Verify that buf2 remains unchanged after the operation
        assert.strictEqual(buf2.bytes(), originalBuf2Bytes, 'buf2 should remain unchanged');

        done();
    });
});