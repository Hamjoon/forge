let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt', function(done) {
        // Helper to create a fresh buffer
        const create = () => node_forge.util.createBuffer();

        // 1. Full 32‑bit integer, big‑endian output
        let buf = create();
        buf.putInt(0x12345678, 32);
        assert.strictEqual(buf.toHex(), '12345678', '32‑bit integer should be written as 12 34 56 78');

        // 2. Single byte (8 bits)
        buf = create();
        buf.putInt(0xFF, 8);
        assert.strictEqual(buf.toHex(), 'ff', '8‑bit integer should be written as ff');

        // 3. 24‑bit integer (least‑significant 3 bytes of a 32‑bit value)
        // putInt writes the *least‑significant* bits, so the expected bytes are 02 03 04
        buf = create();
        buf.putInt(0x01020304, 24);
        assert.strictEqual(buf.toHex(), '020304', '24‑bit integer should contain the lowest three bytes');

        // 4. Invalid bit length (not a multiple of 8) should throw
        buf = create();
        assert.throws(() => {
            buf.putInt(0x01, 7); // 7 is not a valid bit length
        }, /bits/, 'putInt should throw when bits parameter is invalid');

        // 5. Zero bits should result in no data written
        buf = create();
        buf.putInt(0x00, 0);
        assert.strictEqual(buf.length(), 0, 'Zero‑bit putInt should not modify the buffer');

        done();
    });
});