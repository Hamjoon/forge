let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putInt24Le', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // First test: 0x010203 should be written as 03 02 01 (little‑endian)
        const buf1 = new ByteBuffer();
        buf1.putInt24Le(0x010203);
        assert.strictEqual(buf1.toHex(), '030201');

        // Second test: 0xABCDEF should be written as EF CD AB (little‑endian)
        const buf2 = new ByteBuffer();
        buf2.putInt24Le(0xABCDEF);
        assert.strictEqual(buf2.toHex(), 'efcdab');

        done();
    });
});