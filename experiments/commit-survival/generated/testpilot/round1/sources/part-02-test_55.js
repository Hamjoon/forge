let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt', function(done) {
        // Create a new DataBuffer instance
        const db = new node_forge.util.DataBuffer();

        // Test 32‑bit integer (big‑endian)
        const ret32 = db.putInt(0x12345678, 32);
        assert.strictEqual(ret32, db, 'putInt should return the DataBuffer instance');
        let bytes = Buffer.from(db.bytes(), 'binary');
        assert.deepStrictEqual(
            Array.from(bytes),
            [0x12, 0x34, 0x56, 0x78],
            '32‑bit integer should be written as 0x12 0x34 0x56 0x78'
        );

        // Reset the buffer for the next test
        const db2 = new node_forge.util.DataBuffer();

        // Test 8‑bit integer
        const ret8 = db2.putInt(0xFF, 8);
        assert.strictEqual(ret8, db2);
        bytes = Buffer.from(db2.bytes(), 'binary');
        assert.deepStrictEqual(
            Array.from(bytes),
            [0xFF],
            '8‑bit integer should be written as 0xFF'
        );

        // Reset the buffer for the next test
        const db3 = new node_forge.util.DataBuffer();

        // Test 16‑bit integer (value fits in one byte, leading zero byte expected)
        const ret16 = db3.putInt(0x01, 16);
        assert.strictEqual(ret16, db3);
        bytes = Buffer.from(db3.bytes(), 'binary');
        assert.deepStrictEqual(
            Array.from(bytes),
            [0x00, 0x01],
            '16‑bit integer 0x01 should be written as 0x00 0x01 (big‑endian)'
        );

        done();
    });
});