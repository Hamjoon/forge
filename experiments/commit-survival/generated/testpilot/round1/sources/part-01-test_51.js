let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt32Le', function(done) {
        // Create a new DataBuffer instance
        const db = new node_forge.util.DataBuffer();

        // Write a known 32‑bit integer in little‑endian order
        const value = 0x01020304; // decimal 16909060
        const ret = db.putInt32Le(value);

        // The method should return the same DataBuffer instance
        assert.strictEqual(ret, db, 'putInt32Le should return the DataBuffer instance');

        // The write offset should have advanced by 4 bytes
        assert.strictEqual(db.write, 4, 'write offset should be increased by 4');

        // Retrieve the raw bytes written to the buffer.
        // In node‑forge a DataBuffer exposes its contents via the .bytes() method
        // (the .data property is just a string, not an object with getBytes()).
        const bytes = typeof db.bytes === 'function' ? db.bytes() : db.getBytes();

        // Ensure exactly 4 bytes were written
        assert.strictEqual(bytes.length, 4, 'buffer should contain 4 bytes');

        // Expected little‑endian byte order: 04 03 02 01
        const expected = [0x04, 0x03, 0x02, 0x01];
        for (let i = 0; i < expected.length; i++) {
            assert.strictEqual(
                bytes.charCodeAt(i),
                expected[i],
                `byte ${i} should be 0x${expected[i].toString(16).padStart(2, '0')}`
            );
        }

        done();
    });
});