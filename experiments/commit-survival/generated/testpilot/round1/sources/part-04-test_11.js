let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putInt32', function(done) {
        // Positive integer test
        let buffer = node_forge.util.createBuffer();
        assert.strictEqual(buffer.length(), 0, 'initial length should be 0');
        buffer.putInt32(0x01020304);
        assert.strictEqual(buffer.length(), 4, 'length after putInt32 should be 4');
        assert.strictEqual(buffer.toHex(), '01020304', 'hex representation should match big‑endian order');

        // Negative integer test (-1 => 0xffffffff)
        buffer = node_forge.util.createBuffer();
        buffer.putInt32(-1);
        assert.strictEqual(buffer.length(), 4, 'length after putInt32(-1) should be 4');
        assert.strictEqual(buffer.toHex(), 'ffffffff', 'hex for -1 should be all 0xff');

        // Max signed 32‑bit integer (0x7fffffff)
        buffer = node_forge.util.createBuffer();
        buffer.putInt32(0x7fffffff);
        assert.strictEqual(buffer.toHex(), '7fffffff', 'hex for max signed int should be 0x7fffffff');

        // Min signed 32‑bit integer (-2147483648 => 0x80000000)
        buffer = node_forge.util.createBuffer();
        buffer.putInt32(-2147483648);
        assert.strictEqual(buffer.toHex(), '80000000', 'hex for min signed int should be 0x80000000');

        done();
    });
});