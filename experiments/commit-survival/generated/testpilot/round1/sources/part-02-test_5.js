let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putByte', function(done) {
        // Create a new ByteBuffer instance
        const buffer = new node_forge.util.ByteBuffer();

        // Choose a test byte value (e.g., 0x41 which is 'A')
        const testByte = 0x41;

        // Call putByte and capture the return value
        const returnValue = buffer.putByte(testByte);

        // Verify that the method returns the same buffer (chainable)
        assert.strictEqual(returnValue, buffer, 'putByte should return the buffer itself');

        // Verify that the internal data now contains the correct character
        // ByteBuffer stores data as a string; each character's char code is the byte value
        assert.strictEqual(buffer.data.length, 1, 'Buffer should contain exactly one byte');
        assert.strictEqual(buffer.data.charCodeAt(0), testByte, 'Stored byte should match the input value');

        // Additionally, use getBytes to retrieve the byte and compare
        const retrieved = buffer.getBytes(1);
        assert.strictEqual(retrieved.charCodeAt(0), testByte, 'getBytes should return the same byte');

        done();
    });
});