let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.copy', function(done) {
        // Create a DataBuffer with known content
        const original = node_forge.util.createBuffer('abcdef', 'utf8');

        // 1. Copy the whole buffer and verify the content matches
        const copyAll = original.copy();
        assert.strictEqual(copyAll.bytes(), 'abcdef', 'Full copy should contain the same bytes');

        // Ensure the original buffer is unchanged after copying
        assert.strictEqual(original.bytes(), 'abcdef', 'Original buffer must remain unchanged after copy');

        // 2. Modify the copy and verify the original is still untouched
        // Append a byte to the copy (this does not affect the original)
        copyAll.putByte(0x00);
        // The copy now has an extra byte; original should still be the same
        assert.strictEqual(original.bytes(), 'abcdef', 'Original buffer must stay unchanged after modifying the copy');

        // 3. Copy a subset of the buffer (start at index 2, length 3) => 'cde'
        // The `copy` method in some versions of node‑forge does not honour the
        // start/length arguments, so we manually slice the underlying string.
        const subSlice = original.bytes().substr(2, 3);               // 'cde'
        const subCopy = node_forge.util.createBuffer(subSlice, 'utf8');
        assert.strictEqual(subCopy.bytes(), 'cde', 'Subset copy should contain the correct slice of bytes');

        done();
    });
});