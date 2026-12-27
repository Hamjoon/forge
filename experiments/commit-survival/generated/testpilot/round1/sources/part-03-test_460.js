let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // Construct from a native number
        const biFromNumber = new BigInteger(12345);
        assert.strictEqual(biFromNumber.toString(10), '12345');

        // Construct from a decimal string (default radix)
        const biFromDecString = new BigInteger('12345');
        assert.strictEqual(biFromDecString.toString(10), '12345');

        // Construct from a hexadecimal string
        const biFromHexString = new BigInteger('ff', 16);
        assert.strictEqual(biFromHexString.toString(10), '255');

        // Verify that converting back to hex yields the original representation
        assert.strictEqual(biFromHexString.toString(16), 'ff');

        // Construct from a byte array (big‑endian)
        const biFromArray = new BigInteger([0x01, 0x00]); // 0x0100 == 256
        const biFromHex = new BigInteger('0100', 16);
        assert.strictEqual(biFromArray.toString(10), biFromHex.toString(10));
        assert.strictEqual(biFromArray.toString(10), '256');

        // Construct from a negative decimal string
        const biNegative = new BigInteger('-12345');
        assert.strictEqual(biNegative.toString(10), '-12345');

        done();
    });
});