let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.jsbn.BigInteger.fromString with various bases', function (done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // helper that creates a fresh BigInteger, parses the input and checks the result
        function expectFromString(input, base, expectedDecimal) {
            const bi = new BigInteger();          // fresh instance for each sub‑test
            bi.fromString(input, base);
            assert.strictEqual(bi.toString(10), expectedDecimal);
        }

        // Hexadecimal (base 16)
        expectFromString("ff", 16, "255");

        // Octal (base 8)
        expectFromString("377", 8, "255");

        // Binary (base 2)
        expectFromString("11111111", 2, "255");

        // Base 4
        expectFromString("3333", 4, "255");

        // Base 256 (byte array)
        const byteArray = Uint8Array.from([0xff]); // 255 in a single byte
        expectFromString(byteArray, 256, "255");

        // Negative number in base 16
        expectFromString("-ff", 16, "-255");

        done();
    });
});