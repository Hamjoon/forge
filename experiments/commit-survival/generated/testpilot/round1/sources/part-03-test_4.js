let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.fillWithByte', function(done) {
        // Helper to create a fresh ByteBuffer
        function newBuffer() {
            return node_forge.util.createBuffer();
        }

        // Test 1: simple ASCII byte repeated
        let buf1 = newBuffer();
        let ret1 = buf1.fillWithByte(0x41, 5); // 0x41 = 'A'
        // Ensure method is chainable
        assert.strictEqual(ret1, buf1, 'fillWithByte should return the same ByteBuffer instance');
        // Read all bytes and verify content
        let out1 = buf1.getBytes(buf1.length());
        assert.strictEqual(out1, 'AAAAA', 'Buffer should contain five "A" characters');
        assert.strictEqual(out1.length, 5, 'Buffer length should be 5');

        // Test 2: zero repetitions should leave buffer unchanged
        let buf2 = newBuffer();
        buf2.putByte(0x42); // put a single 'B' to have initial content
        buf2.fillWithByte(0x43, 0); // fill with 'C' zero times
        let out2 = buf2.getBytes(buf2.length());
        assert.strictEqual(out2, 'B', 'Buffer should remain unchanged when n = 0');

        // Test 3: non‑ASCII byte (null byte) repeated
        let buf3 = newBuffer();
        buf3.fillWithByte(0x00, 3);
        let out3 = buf3.getBytes(buf3.length());
        // Build expected string with three null characters
        let expectedNulls = '\x00\x00\x00';
        assert.strictEqual(out3, expectedNulls, 'Buffer should contain three null bytes');

        // Test 4: larger count to exercise the binary‑doubling loop
        let buf4 = newBuffer();
        buf4.fillWithByte(0x30, 10); // 0x30 = '0'
        let out4 = buf4.getBytes(buf4.length());
        assert.strictEqual(out4, '0'.repeat(10), 'Buffer should contain ten "0" characters');

        done();
    });
});