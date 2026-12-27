let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.at', function(done) {
        // Create a DataBuffer and populate it with known byte values
        let buffer = new node_forge.util.DataBuffer();
        buffer.putByte(0x00); // 0
        buffer.putByte(0x7F); // 127
        buffer.putByte(0xFF); // 255

        // Verify that `at` returns the correct byte values
        assert.strictEqual(buffer.at(0), 0);
        assert.strictEqual(buffer.at(1), 127);
        assert.strictEqual(buffer.at(2), 255);

        // Verify out‑of‑bounds indices return undefined
        assert.strictEqual(buffer.at(3), undefined);
        assert.strictEqual(buffer.at(-1), undefined);

        done();
    });
});