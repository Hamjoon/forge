let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.at', function(done) {
        // Create a new ByteBuffer and populate it with known bytes
        let bb = new node_forge.util.ByteBuffer();
        bb.putByte(0x00);   // 0
        bb.putByte(0x7F);   // 127
        bb.putByte(0xFF);   // 255
        bb.putBytes('ABC'); // ASCII: 65, 66, 67

        // Verify that `at` returns the correct byte values for each index
        assert.strictEqual(bb.at(0), 0x00);
        assert.strictEqual(bb.at(1), 0x7F);
        assert.strictEqual(bb.at(2), 0xFF);
        assert.strictEqual(bb.at(3), 65);
        assert.strictEqual(bb.at(4), 66);
        assert.strictEqual(bb.at(5), 67);

        // Out‑of‑range indices return NaN (as per node‑forge implementation)
        assert.ok(Number.isNaN(bb.at(6)), 'bb.at(6) should be NaN');
        assert.ok(Number.isNaN(bb.at(-1)), 'bb.at(-1) should be NaN');

        done();
    });
});