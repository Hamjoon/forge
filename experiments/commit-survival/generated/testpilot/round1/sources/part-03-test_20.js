let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.setAt', function(done) {
        // Create a ByteBuffer with known content
        const bb = new node_forge.util.ByteBuffer();
        bb.putBytes('ABCD'); // ASCII codes: 65,66,67,68

        // Verify the original byte at index 2
        assert.strictEqual(bb.at(2), 67);

        // Change the byte at index 2
        bb.setAt(2, 0x99);
        // Verify the change
        assert.strictEqual(bb.at(2), 0x99);

        // Additional checks for first and last positions
        bb.setAt(0, 0x00);
        bb.setAt(3, 0xFF);
        assert.strictEqual(bb.at(0), 0x00);
        assert.strictEqual(bb.at(3), 0xFF);

        done();
    });
});