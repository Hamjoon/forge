let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.compact', function(done) {
        // Create a DataBuffer with known content
        const db = node_forge.util.createBuffer('ABCD'); // 4 bytes: A B C D

        // Consume the first byte
        const firstByte = db.getByte(); // should be ASCII code for 'A' (65)
        assert.strictEqual(firstByte, 65, 'First byte should be 65 (A)');

        // At this point the internal offset is 1 and 3 bytes remain
        assert.strictEqual(db.length(), 3, 'Length after reading one byte should be 3');

        // Compact the buffer to discard consumed bytes and reset offset
        db.compact();

        // After compact, offset should be reset and length should still be 3
        assert.strictEqual(db.length(), 3, 'Length after compact should remain 3');
        // The next byte should now be 'B'
        const nextByte = db.getByte();
        assert.strictEqual(nextByte, 66, 'Next byte after compact should be 66 (B)');

        // The remaining bytes should be "CD"
        const remaining = db.getBytes(2);
        assert.strictEqual(remaining, 'CD', 'Remaining bytes should be "CD"');

        done();
    });
});