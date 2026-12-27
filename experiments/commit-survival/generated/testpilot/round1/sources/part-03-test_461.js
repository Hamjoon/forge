let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // Construct from a JavaScript number
        const biFromNumber = new BigInteger(12345);
        // Construct from a decimal string
        const biFromDecimalString = new BigInteger('12345', 10);
        // Construct from a hexadecimal string
        const biFromHexString = new BigInteger('ff', 16);
        // Construct from a byte array (base 256) – 0x01 0x00 == 256
        const biFromBytes = new BigInteger([0x01, 0x00]);

        // Verify that the decimal representations match expectations
        assert.strictEqual(biFromNumber.toString(10), '12345');
        assert.strictEqual(biFromDecimalString.toString(10), '12345');
        assert.strictEqual(biFromHexString.toString(10), '255');
        assert.strictEqual(biFromBytes.toString(10), '256');

        done();
    });
});