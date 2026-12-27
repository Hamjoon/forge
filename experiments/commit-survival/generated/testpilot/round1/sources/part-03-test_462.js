let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the proper namespace

describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger', function (done) {
    const BigInteger = forge.jsbn.BigInteger;

    // Construct from a JavaScript number
    const biFromNumber = new BigInteger('12345', 10);   // number → string + radix
    // Construct from a decimal string
    const biFromDecimalString = new BigInteger('12345', 10);
    // Construct from a hexadecimal string
    const biFromHexString = new BigInteger('ff', 16);
    // Construct from a byte array (base‑256).  Forge expects a binary string,
    // so we convert the array to a string first.
    const byteArray = [0x01, 0x00];
    const binaryString = String.fromCharCode.apply(null, byteArray);
    const biFromBytes = new BigInteger(binaryString, 256);

    // Verify that the decimal representations match expectations
    assert.strictEqual(biFromNumber.toString(10), '12345');
    assert.strictEqual(biFromDecimalString.toString(10), '12345');
    assert.strictEqual(biFromHexString.toString(10), '255');
    assert.strictEqual(biFromBytes.toString(10), '256');

    done();
  });
});