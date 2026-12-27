let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt', function(done) {
        // Create a DataBuffer and write a 4‑byte integer (32 bits)
        let db = new node_forge.util.DataBuffer();
        db.putInt(0x01020304, 32);   // use bits, not bytes
        // The buffer should contain exactly those four bytes in big‑endian order
        assert.strictEqual(db.toHex(), '01020304');

        // Create another DataBuffer and write a 2‑byte integer (16 bits)
        let db2 = new node_forge.util.DataBuffer();
        db2.putInt(0xABCD, 16);      // use bits, not bytes
        // Verify the hex representation (node‑forge outputs lower‑case hex)
        assert.strictEqual(db2.toHex(), 'abcd');

        done();
    });
});