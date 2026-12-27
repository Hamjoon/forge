let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.fillWithByte', function(done) {
        // Create an empty DataBuffer
        let db = node_forge.util.createBuffer();

        // Fill with byte 0x7F three times
        let ret = db.fillWithByte(0x7F, 3);
        // The method should return the same instance
        assert.strictEqual(ret, db);
        // Length should now be 3
        assert.strictEqual(db.length(), 3);
        // Verify the bytes written
        let bytes = db.getBytes();
        assert.strictEqual(bytes.length, 3);
        for (let i = 0; i < bytes.length; ++i) {
            assert.strictEqual(bytes.charCodeAt(i), 0x7F);
        }

        // Append two zero bytes and verify the buffer expands correctly.
        // `fillWithByte` overwrites the buffer, so we use `putBytes` (or `putByte`) to append.
        db.putBytes('\x00\x00');   // append two 0x00 bytes
        assert.strictEqual(db.length(), 5);
        let bytes2 = db.getBytes();
        // First three bytes should still be 0x7F, last two should be 0x00
        assert.strictEqual(bytes2.charCodeAt(0), 0x7F);
        assert.strictEqual(bytes2.charCodeAt(1), 0x7F);
        assert.strictEqual(bytes2.charCodeAt(2), 0x7F);
        assert.strictEqual(bytes2.charCodeAt(3), 0x00);
        assert.strictEqual(bytes2.charCodeAt(4), 0x00);

        // Filling with zero length should leave the buffer unchanged
        db.fillWithByte(0xFF, 0);
        assert.strictEqual(db.length(), 5);

        done();
    });
});