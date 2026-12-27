let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.isEmpty', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Empty buffer should report true
        const emptyBuf = new ByteBuffer();
        assert.strictEqual(emptyBuf.isEmpty(), true, 'Empty buffer should be empty');

        // After adding a byte, it should report false
        emptyBuf.putByte(0x01);
        assert.strictEqual(emptyBuf.isEmpty(), false, 'Buffer with data should not be empty');

        // A newly created buffer should again be empty
        const newBuf = new ByteBuffer();
        assert.strictEqual(newBuf.isEmpty(), true, 'New buffer should be empty');

        done();
    });
});