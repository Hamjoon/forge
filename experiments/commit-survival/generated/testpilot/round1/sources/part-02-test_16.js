let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putBuffer', function(done) {
        // Create two ByteBuffers with known content
        const buf1 = new node_forge.util.ByteBuffer('hello');
        const buf2 = new node_forge.util.ByteBuffer('world');

        // Use putBuffer to append a *clone* of buf2 onto buf1.
        // Cloning ensures the original buffer is not consumed.
        const result = buf1.putBuffer(buf2.clone());

        // Verify that putBuffer returns the original buffer (chainable)
        assert.strictEqual(result, buf1, 'putBuffer should return the original ByteBuffer');

        // Verify that the combined content is as expected
        assert.strictEqual(buf1.toString(), 'helloworld', 'ByteBuffer content should be concatenated');

        // Ensure the source buffer (buf2) remains unchanged
        assert.strictEqual(buf2.toString(), 'world', 'Source ByteBuffer should remain unchanged');

        done();
    });
});