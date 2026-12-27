let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt24Le', function(done) {
        // Helper to get hex representation of the DataBuffer contents
        function bufferHex(db) {
            // db.bytes() returns a binary string; convert it to a Buffer
            return Buffer.from(db.bytes(), 'binary').toString('hex');
        }

        // Test 1: positive value 0x010203 -> little‑endian bytes 03 02 01
        let db1 = new node_forge.util.DataBuffer();
        db1.putInt24Le(0x010203);
        assert.strictEqual(bufferHex(db1), '030201', 'putInt24Le should write 0x010203 as 03 02 01');

        // Test 2: negative value -1 -> 24‑bit two's complement 0xFFFFFF -> bytes FF FF FF
        let db2 = new node_forge.util.DataBuffer();
        db2.putInt24Le(-1);
        assert.strictEqual(bufferHex(db2), 'ffffff', 'putInt24Le should write -1 as ff ff ff');

        // Test 3: value that exceeds 24 bits should be truncated to lower 24 bits
        // 0x1234567 -> lower 24 bits 0x234567 -> bytes 67 45 23
        let db3 = new node_forge.util.DataBuffer();
        db3.putInt24Le(0x1234567);
        assert.strictEqual(bufferHex(db3), '674523', 'putInt24Le should truncate to lower 24 bits');

        done();
    });
});