let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getByte', function(done) {
        // Prepare a buffer with known byte values: 0x00, 0xFF, 0x7F
        const raw = String.fromCharCode(0x00, 0xFF, 0x7F);
        const buffer = node_forge.util.createBuffer(raw);

        // Verify initial read position
        assert.strictEqual(buffer.read, 0);

        // Read first byte
        const b0 = buffer.getByte();
        assert.strictEqual(b0, 0x00);
        assert.strictEqual(buffer.read, 1);

        // Read second byte
        const b1 = buffer.getByte();
        assert.strictEqual(b1, 0xFF);
        assert.strictEqual(buffer.read, 2);

        // Read third byte
        const b2 = buffer.getByte();
        assert.strictEqual(b2, 0x7F);
        assert.strictEqual(buffer.read, 3);

        // Reading past the end should return NaN (charCodeAt out of range)
        const b3 = buffer.getByte();
        assert.ok(isNaN(b3), 'Expected NaN when reading beyond buffer length');

        done();
    });
});