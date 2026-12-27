let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putSignedInt', function(done) {
        // Helper to convert a string of bytes to a hex string for easy comparison
        const bytesToHex = (bytes) => node_forge.util.bytesToHex(bytes);

        // 1‑byte signed integers (8 bits)
        let buf1 = new node_forge.util.ByteBuffer();
        buf1.putSignedInt(0x7F, 8);   // max positive 1‑byte value
        buf1.putSignedInt(-1, 8);    // -1 should be 0xFF
        buf1.seek(0);
        assert.strictEqual(bytesToHex(buf1.getBytes(1)), '7f', '0x7F should be encoded as 7f');
        assert.strictEqual(bytesToHex(buf1.getBytes(1)), 'ff', '-1 should be encoded as ff');

        // 2‑byte signed integers (16 bits)
        let buf2 = new node_forge.util.ByteBuffer();
        buf2.putSignedInt(0x7FFF, 16); // max positive 2‑byte value
        buf2.putSignedInt(-2, 16);    // -2 should be 0xFFFE
        buf2.seek(0);
        assert.strictEqual(bytesToHex(buf2.getBytes(2)), '7fff', '0x7FFF should be encoded as 7fff');
        assert.strictEqual(bytesToHex(buf2.getBytes(2)), 'fffe', '-2 should be encoded as fffe');

        // 3‑byte signed integers (24 bits)
        let buf3 = new node_forge.util.ByteBuffer();
        buf3.putSignedInt(0x7FFFFF, 24); // max positive 3‑byte value
        buf3.putSignedInt(-3, 24);       // -3 should be 0xFFFFFD
        buf3.seek(0);
        assert.strictEqual(bytesToHex(buf3.getBytes(3)), '7fffff', '0x7FFFFF should be encoded as 7fffff');
        assert.strictEqual(bytesToHex(buf3.getBytes(3)), 'fffffd', '-3 should be encoded as fffffd');

        // 4‑byte signed integers (32 bits, same as putInt)
        let buf4 = new node_forge.util.ByteBuffer();
        buf4.putSignedInt(0x7FFFFFFF, 32); // max positive 4‑byte value
        buf4.putSignedInt(-4, 32);        // -4 should be 0xFFFFFFFC
        buf4.seek(0);
        assert.strictEqual(bytesToHex(buf4.getBytes(4)), '7fffffff', '0x7FFFFFFF should be encoded as 7fffffff');
        assert.strictEqual(bytesToHex(buf4.getBytes(4)), 'fffffffc', '-4 should be encoded as fffffc');

        done();
    });
});