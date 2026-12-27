let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.setAt', function(done) {
        // Create a DataBuffer with known content.
        var db = new node_forge.util.DataBuffer();
        db.putBytes('ABC'); // ASCII: 0x41, 0x42, 0x43

        // Call setAt and verify it returns the same instance.
        var ret = db.setAt(1, 0xFF);
        assert.strictEqual(ret, db, 'setAt should return the DataBuffer instance');

        // Verify that the byte at index 1 was updated.
        var updatedByte = db.data.getUint8(1);
        assert.strictEqual(updatedByte, 0xFF, 'Byte at index 1 should be 0xFF');

        // Verify that the other bytes remain unchanged.
        assert.strictEqual(db.data.getUint8(0), 0x41, 'Byte at index 0 should remain 0x41 (\'A\')');
        assert.strictEqual(db.data.getUint8(2), 0x43, 'Byte at index 2 should remain 0x43 (\'C\')');

        done();
    });
});