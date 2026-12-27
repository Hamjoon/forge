let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteStringBuffer.prototype.copy', function(done) {
        // Create an original ByteStringBuffer and fill it with known data
        const original = node_forge.util.createBuffer();   // <-- use the current buffer API
        original.putBytes('hello world');

        // Perform the copy operation
        const copy = original.copy();

        // The copy should be a ByteStringBuffer instance
        assert(copy instanceof node_forge.util.ByteStringBuffer,
               'copy is not a ByteStringBuffer');

        // The copy should contain the same bytes as the original at the time of copying
        assert.strictEqual(copy.bytes(), original.bytes(),
               'copy contents differ from original');

        // The copy should be a different object (not the same reference)
        assert.notStrictEqual(copy, original,
               'copy should not be the same instance as original');

        // Mutate the original after copying and verify the copy remains unchanged
        original.putByte(0x41); // Append 'A' (ASCII 65)

        // The copy's contents should stay the same
        assert.strictEqual(copy.bytes(), 'hello world',
               'copy was altered after original changed');

        // The original should now reflect the mutation
        assert.strictEqual(original.bytes(), 'hello worldA',
               'original did not reflect the mutation');

        done();
    });
});