let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.at', function(done) {
        // Create a DataBuffer and fill it with known bytes.
        const buf = node_forge.util.createBuffer();
        buf.putByte(0x01);
        buf.putByte(0x02);
        buf.putByte(0xFF);

        // Verify that `at` returns the correct byte values with the default read offset (0).
        assert.strictEqual(buf.at(0), 0x01);
        assert.strictEqual(buf.at(1), 0x02);
        assert.strictEqual(buf.at(2), 0xFF);

        // Change the internal read pointer and ensure `at` respects it.
        buf.read = 1;
        assert.strictEqual(buf.at(0), 0x02);
        assert.strictEqual(buf.at(1), 0xFF);

        // Accessing beyond the buffer length should return undefined (no exception thrown).
        assert.strictEqual(buf.at(2), undefined);

        done();
    });
});