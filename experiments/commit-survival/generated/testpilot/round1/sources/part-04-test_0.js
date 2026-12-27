let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.length', function(done) {
        // Create a new ByteBuffer instance
        const bb = new node_forge.util.ByteBuffer();

        // Initially the length should be 0
        assert.strictEqual(bb.length(), 0, 'Initial length should be 0');

        // Add a single byte and verify length increments
        bb.putByte(0x7F);
        assert.strictEqual(bb.length(), 1, 'Length after one byte should be 1');

        // Add a string of known length and verify total length
        const testString = 'hello';
        bb.putString(testString);
        assert.strictEqual(bb.length(), 1 + testString.length, 'Length after adding string should match');

        // Add another ByteBuffer's contents and verify length again
        const other = new node_forge.util.ByteBuffer();
        other.putBytes('ABCD'); // 4 bytes
        bb.putBuffer(other);
        assert.strictEqual(bb.length(), 1 + testString.length + 4, 'Length after putting another buffer should match');

        // Ensure length returns a number and not NaN
        assert.ok(typeof bb.length() === 'number' && !isNaN(bb.length()), 'Length should be a valid number');

        done();
    });
});