let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBytes', function(done) {
        // Create a new ByteBuffer with some initial data
        const initial = 'abc';
        const buffer = new node_forge.util.ByteBuffer(initial);

        // Verify initial state
        assert.strictEqual(buffer.toString(), initial, 'Initial buffer content should match');

        // Call putBytes and capture the return value
        const returnValue = buffer.putBytes('def');

        // The method should return the same buffer instance (chainable)
        assert.strictEqual(returnValue, buffer, 'putBytes should return the same ByteBuffer instance');

        // Verify that the data was appended correctly
        const expected = 'abcdef';
        assert.strictEqual(buffer.toString(), expected, 'Buffer content after putBytes should be concatenated');

        // Verify that length reflects the new size (ByteBuffer has a length() method)
        assert.strictEqual(buffer.length(), expected.length, 'Buffer length should be updated after putBytes');

        // Edge case: appending an empty string should leave the buffer unchanged
        const before = buffer.toString();
        buffer.putBytes('');
        assert.strictEqual(buffer.toString(), before, 'Appending empty string should not modify the buffer');

        done();
    });
});