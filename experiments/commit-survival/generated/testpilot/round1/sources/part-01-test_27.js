let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.copy', function(done) {
        // Create a ByteBuffer with known content
        const original = new node_forge.util.ByteBuffer('Hello World', 'utf8');

        // Full copy should contain the same data
        const fullCopy = original.copy();
        // Ensure lengths match
        assert.strictEqual(fullCopy.length(), original.length(), 'Full copy length mismatch');
        // Ensure content matches
        fullCopy.seek(0);
        original.seek(0);
        assert.strictEqual(fullCopy.toString('utf8'), original.toString('utf8'), 'Full copy content mismatch');

        // Modify the original after copying and verify the copy is unchanged
        original.seek(0);
        original.putByte(0x41); // replace first byte with 'A' (0x41)
        original.seek(0);
        fullCopy.seek(0);
        assert.notStrictEqual(fullCopy.toString('utf8'), original.toString('utf8'), 'Copy should not reflect changes to original');

        // Partial copy: copy "World" (starting at index 6, length 5)
        const partialCopy = original.copy(6, 5);
        partialCopy.seek(0);
        assert.strictEqual(partialCopy.toString('utf8'), 'World', 'Partial copy content mismatch');

        done();
    });
});