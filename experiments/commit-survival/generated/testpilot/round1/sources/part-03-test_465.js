let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.fromString', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // helper to reset ZERO to true zero before each sub‑test
        function resetZero() {
            // using base 10 (default) to set the value back to 0
            ZERO.fromString("0", 10);
        }

        // Hexadecimal (base 16)
        resetZero();
        ZERO.fromString("ff", 16);
        assert.strictEqual(ZERO.toString(10), "255");

        // Octal (base 8)
        resetZero();
        ZERO.fromString("377", 8);
        assert.strictEqual(ZERO.toString(10), "255");

        // Binary (base 2)
        resetZero();
        ZERO.fromString("11111111", 2);
        assert.strictEqual(ZERO.toString(10), "255");

        // Base 4
        resetZero();
        ZERO.fromString("3333", 4);
        assert.strictEqual(ZERO.toString(10), "255");

        // Base 256 (byte array)
        resetZero();
        const byteArray = Uint8Array.from([0xff]); // 255 in a single byte
        ZERO.fromString(byteArray, 256);
        assert.strictEqual(ZERO.toString(10), "255");

        // Negative number in base 16
        resetZero();
        ZERO.fromString("-ff", 16);
        assert.strictEqual(ZERO.toString(10), "-255");

        done();
    });
});