let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.copy', function(done) {
        // Create an original ByteBuffer with known content
        const original = node_forge.util.createBuffer('hello world');

        // Manipulate the read pointer to a non‑zero value
        original.read = 5;

        // Perform the copy
        const copy = original.copy();

        // The copy should be a different object
        assert.notStrictEqual(copy, original, 'copy should not be the same instance as original');

        // The underlying data buffers should be equal in content at the time of copy
        assert.deepStrictEqual(copy.data, original.data, 'copied data should match original data');

        // The read pointer should be duplicated
        assert.strictEqual(copy.read, original.read, 'read pointer should be the same after copy');

        // Mutate the original data after copying and ensure the copy is unaffected
        original.data[0] = 0xFF; // change first byte
        assert.notDeepStrictEqual(copy.data, original.data, 'modifying original data should not affect copy');

        // Ensure the copy still retains the original first byte value ('h' -> 0x68)
        assert.strictEqual(copy.data[0], 0x68, 'copy should retain original first byte value');

        done();
    });
});