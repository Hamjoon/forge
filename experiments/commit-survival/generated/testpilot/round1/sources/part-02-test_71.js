let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.copy', function(done) {
        // Create an original DataBuffer and fill it with known data
        const original = new node_forge.util.DataBuffer();
        original.putBytes('hello world');

        // Perform the copy operation
        const copy = original.copy();

        // The copy should be a DataBuffer instance
        assert(copy instanceof node_forge.util.DataBuffer, 'copy is not a DataBuffer');

        // The copy should contain the same bytes as the original at the time of copying
        assert.strictEqual(copy.getBytes(), original.getBytes(), 'copy contents differ from original');

        // The copy should be a different object (not the same reference)
        assert.notStrictEqual(copy, original, 'copy should not be the same instance as original');

        // Mutate the original after copying and verify the copy remains unchanged
        original.putByte(0x41); // Append 'A' (ASCII 65)

        // The copy's contents should stay the same
        assert.strictEqual(copy.getBytes(), 'hello world', 'copy was altered after original changed');

        // The original should now reflect the mutation
        assert.strictEqual(original.getBytes(), 'hello worldA', 'original did not reflect the mutation');

        done();
    });
});