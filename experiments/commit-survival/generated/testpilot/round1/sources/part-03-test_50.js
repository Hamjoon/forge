let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt', function(done) {
        // Create a DataBuffer and fill it with known bytes.
        const db = new node_forge.util.DataBuffer();
        db.putByte(0x01);
        db.putByte(0x02);
        db.putByte(0x03);
        db.putByte(0x04);

        // Read the first two bytes as a 16‑bit integer (big‑endian).
        const first = db.getInt(16);               // 16 bits = 2 bytes
        assert.strictEqual(first, 0x0102, 'First two bytes should form 0x0102');

        // Read the next two bytes as another 16‑bit integer.
        const second = db.getInt(16);              // 16 bits = 2 bytes
        assert.strictEqual(second, 0x0304, 'Second two bytes should form 0x0304');

        // Reset the offset to the start and read all four bytes as a 32‑bit integer.
        db.offset = 0;
        const all = db.getInt(32);                 // 32 bits = 4 bytes
        assert.strictEqual(all, 0x01020304, 'All four bytes should form 0x01020304');

        done();
    });
});