let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.length', function(done) {
        // Create a buffer from a UTF-8 string and verify its length
        const str = 'hello';
        const buffer = node_forge.util.createBuffer(str, 'utf8');
        assert.strictEqual(buffer.length(), Buffer.byteLength(str, 'utf8'), 'Initial length should match string byte length');

        // Append raw bytes and verify length increments correctly
        const extra = 'world';
        buffer.putBytes(extra);
        assert.strictEqual(buffer.length(), Buffer.byteLength(str + extra, 'utf8'), 'Length after putBytes should reflect added bytes');

        // Append a 32‑bit integer (4 bytes) and verify length again
        buffer.putInt32(0x01020304);
        const expectedLength = Buffer.byteLength(str + extra, 'utf8') + 4;
        assert.strictEqual(buffer.length(), expectedLength, 'Length after putInt32 should increase by 4');

        // Empty the buffer and ensure length resets to 0
        buffer.clear();
        assert.strictEqual(buffer.length(), 0, 'Length after clear should be 0');

        done();
    });
});