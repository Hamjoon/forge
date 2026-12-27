let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putBytes', function(done) {
        // Create a new ByteBuffer instance
        let bb = new node_forge.util.ByteBuffer();

        // Initially the buffer should be empty
        assert.strictEqual(bb.length(), 0);

        // Append a simple ASCII string
        bb.putBytes('abc');
        assert.strictEqual(bb.length(), 3);
        assert.strictEqual(bb.bytes(), 'abc');

        // Append another string and verify concatenation
        bb.putBytes('def');
        assert.strictEqual(bb.length(), 6);
        assert.strictEqual(bb.bytes(), 'abcdef');

        // Appending an empty string should not change length
        bb.putBytes('');
        assert.strictEqual(bb.length(), 6);

        // Append binary data containing a null byte and a 0xFF byte
        const binary = String.fromCharCode(0x00) + String.fromCharCode(0xFF);
        bb.putBytes(binary);
        assert.strictEqual(bb.length(), 8);
        const result = bb.bytes();
        assert.strictEqual(result.charCodeAt(6), 0x00);
        assert.strictEqual(result.charCodeAt(7), 0xFF);

        done();
    });
});