let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.util.ByteBuffer.prototype.putInt24', function (done) {
        // Helper to test a single value
        function roundTrip(value, expectedHex) {
            // Create a fresh ByteBuffer
            const bb = new node_forge.util.ByteBuffer();

            // Write the 24‑bit signed integer
            bb.putInt24(value);

            // Verify the raw bytes (big‑endian) match the expected hex string
            assert.strictEqual(
                bb.toHex(),
                expectedHex,
                `Hex representation for ${value}`
            );

            // Reset the read offset to the start.
            // Older versions of node‑forge expose a `seek` method,
            // newer ones expose the `read` property directly.
            if (typeof bb.seek === 'function') {
                bb.seek(0);
            } else {
                // Fallback for versions without `seek`
                bb.read = 0;
            }

            // Read the value back
            const readBack = bb.getInt24();

            // The read value should equal the original
            assert.strictEqual(
                readBack,
                value,
                `Round‑trip value for ${value}`
            );
        }

        // Positive value: 0x010203 => bytes 01 02 03
        roundTrip(0x010203, '010203');

        // Zero
        roundTrip(0, '000000');

        // Maximum positive 24‑bit signed integer: 0x7FFFFF
        roundTrip(0x7FFFFF, '7fffff');

        // Minimum negative 24‑bit signed integer: -0x800000 (two's complement => 0x800000)
        roundTrip(-0x800000, '800000');

        // Negative one: should be all 0xFF
        roundTrip(-1, 'ffffff');

        done();
    });
});