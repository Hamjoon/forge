let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getByte', function(done) {
        // Create a ByteStringBuffer which internally uses DataBuffer
        const buf = node_forge.util.createBuffer();

        // Insert known byte values (including a value that will be interpreted as a signed negative)
        buf.putByte(0x01);   // 1
        buf.putByte(0xFF);   // 255 (node‑forge returns unsigned values)

        // First call should return 1 and advance the read pointer
        const first = buf.getByte(); // uses DataBuffer.getByte internally
        assert.strictEqual(first, 1, 'First byte should be 1');

        // Second call should return 255 (node‑forge returns unsigned 8‑bit values)
        const second = buf.getByte();
        assert.strictEqual(second, 255, 'Second byte should be 255 (unsigned 0xFF)');

        // After reading both bytes, further reads should return undefined (or NaN) because we are at EOF
        const third = buf.getByte();
        assert.ok(third === undefined || Number.isNaN(third), 'Reading past the buffer should yield undefined or NaN');

        done();
    });
});