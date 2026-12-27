let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.isEmpty', function(done) {
        // A newly created ByteBuffer should be empty
        let bb = new node_forge.util.ByteBuffer();
        assert.strictEqual(bb.isEmpty(), true, 'New ByteBuffer should be empty');

        // After adding data it should no longer be empty
        bb.putByte(0xAB);
        assert.strictEqual(bb.isEmpty(), false, 'ByteBuffer with data should not be empty');

        // Re‑initializing the buffer should make it empty again
        bb = new node_forge.util.ByteBuffer();
        assert.strictEqual(bb.isEmpty(), true, 'Re‑initialized ByteBuffer should be empty');

        done();
    });
});