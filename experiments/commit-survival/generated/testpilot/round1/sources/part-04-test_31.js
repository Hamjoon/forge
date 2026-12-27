let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.truncate', function(done) {
        // Create a ByteBuffer and fill it with known data
        const bb = new node_forge.util.ByteBuffer();
        bb.putBytes('abcdef'); // length = 6

        // Truncate 2 bytes from the end
        const returned = bb.truncate(2);

        // The method should return the same instance
        assert.strictEqual(returned, bb, 'truncate should return the same ByteBuffer instance');

        // After truncation, the buffer should contain the first 4 bytes
        assert.strictEqual(bb.length(), 4, 'length should be reduced to 4');
        assert.strictEqual(bb.getBytes(), 'abcd', 'buffer content should be "abcd" after truncation');

        // Ensure the read pointer has been reset to 0
        assert.strictEqual(bb.read, 0, 'read pointer should be reset to 0');

        // Test truncating more than the current length (should result in an empty buffer)
        const bb2 = new node_forge.util.ByteBuffer();
        bb2.putBytes('xyz'); // length = 3
        bb2.truncate(10); // truncate more than length

        assert.strictEqual(bb2.length(), 0, 'length should be 0 after over‑truncation');
        assert.strictEqual(bb2.getBytes(), '', 'buffer should be empty after over‑truncation');
        assert.strictEqual(bb2.read, 0, 'read pointer should be reset to 0 after over‑truncation');

        done();
    });
});