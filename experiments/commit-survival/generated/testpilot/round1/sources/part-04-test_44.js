let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt16', function(done) {
        // Create a new DataBuffer instance – initialise with an empty string
        // (otherwise the internal `data` property is undefined and .slice fails)
        const db = new node_forge.util.DataBuffer('');

        // Verify that the method returns the same instance (chainable)
        const ret = db.putInt16(0x1234);
        assert.strictEqual(ret, db, 'putInt16 should return the DataBuffer instance');

        // After writing a 16‑bit integer, the buffer length should be 2 bytes
        assert.strictEqual(db.length(), 2, 'Buffer length should be 2 after one putInt16');

        // Retrieve the raw bytes and verify they match the big‑endian representation of 0x1234
        const raw = db.getBytes(2);
        const buf = Buffer.from(raw, 'binary');
        assert.deepStrictEqual([...buf], [0x12, 0x34], 'Bytes should be [0x12, 0x34] for 0x1234');

        // Write a second 16‑bit integer (negative value) to ensure sign handling and pointer movement
        db.putInt16(-1); // -1 should be encoded as 0xFF, 0xFF
        assert.strictEqual(db.length(), 4, 'Buffer length should be 4 after two putInt16 calls');

        // Read the next two bytes and verify they are 0xFF, 0xFF
        const rawNeg = db.getBytes(2);
        const bufNeg = Buffer.from(rawNeg, 'binary');
        assert.deepStrictEqual([...bufNeg], [0xFF, 0xFF], 'Bytes should be [0xFF, 0xFF] for -1');

        done();
    });
});