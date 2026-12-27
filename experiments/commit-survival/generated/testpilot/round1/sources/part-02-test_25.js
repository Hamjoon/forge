let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getInt', function(done) {
        // Buffer with a known sequence of bytes
        const buf = node_forge.util.createBuffer('\x01\x02\x03\x04\x05');

        // 8‑bit read – should return the first byte (0x01)
        const int8 = buf.getInt(8);
        assert.strictEqual(int8, 0x01);

        // 16‑bit read – should read the next two bytes (0x02, 0x03)
        const int16 = buf.getInt(16);
        assert.strictEqual(int16, (0x02 << 8) + 0x03);

        // Another 16‑bit read – should read the remaining two bytes (0x04, 0x05)
        const int16b = buf.getInt(16);
        assert.strictEqual(int16b, (0x04 << 8) + 0x05);

        // Full 32‑bit read on a fresh buffer
        const buf32 = node_forge.util.createBuffer('\x01\x02\x03\x04');
        const int32 = buf32.getInt(32);
        assert.strictEqual(int32, 0x01020304);

        // Zero‑bit read is not supported – should throw
        const bufZero = node_forge.util.createBuffer('\xFF');
        assert.throws(() => {
            bufZero.getInt(0);
        });

        // Invalid bit length (not a multiple of 8) should also throw
        const bufInvalid = node_forge.util.createBuffer('\x00');
        assert.throws(() => {
            bufInvalid.getInt(7);
        });

        done();
    });
});