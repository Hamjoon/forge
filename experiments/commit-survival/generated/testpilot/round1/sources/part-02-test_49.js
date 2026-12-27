let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putBuffer', function(done) {
        // Create a DataBuffer and add some initial bytes
        const db = new forge.util.DataBuffer();
        db.putByte(0x01);
        db.putByte(0x02);

        // Create a Node.js Buffer to be appended
        const nodeBuf = Buffer.from([0x03, 0x04, 0x05]);

        // Convert the Node Buffer to a forge DataBuffer before appending
        const forgeBuf = forge.util.createBuffer(nodeBuf);
        db.putBuffer(forgeBuf);

        // Verify that the DataBuffer now contains the concatenated bytes
        const expected = String.fromCharCode(0x01, 0x02, 0x03, 0x04, 0x05);
        assert.strictEqual(db.getBytes(), expected, 'DataBuffer should contain the combined bytes');

        // Also test appending another DataBuffer instance
        const otherDb = new forge.util.DataBuffer();
        otherDb.putBytes('ABC'); // ASCII bytes 0x41,0x42,0x43
        db.putBuffer(otherDb);
        const expectedAfterSecondAppend = expected + 'ABC';
        assert.strictEqual(db.getBytes(), expectedAfterSecondAppend, 'DataBuffer should correctly append another DataBuffer');

        done();
    });
});