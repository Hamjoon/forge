let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger.fromRadix', function (done) {
    const BigInteger = forge.jsbn.BigInteger;

    // Helper to create a fresh BigInteger instance
    const fresh = () => new BigInteger();

    // 1. Decimal zero
    let bi = fresh().fromRadix('0', 10);
    assert.strictEqual(bi.toString(10), '0', 'Parsing "0" base10 should be 0');

    // 2. Binary "1010" => 10 decimal
    bi = fresh().fromRadix('1010', 2);
    assert.strictEqual(bi.toString(10), '10', 'Parsing "1010" base2 should be 10');

    // 3. Hexadecimal "FF" => 255 decimal
    bi = fresh().fromRadix('FF', 16);
    assert.strictEqual(bi.toString(10), '255', 'Parsing "FF" base16 should be 255');

    // 4. Large number in base 36
    const largeStr = 'zzzzzz';
    bi = fresh().fromRadix(largeStr, 36);
    // Use native BigInt for the expected value (radix 36)
    const expected = BigInt(parseInt(largeStr, 36)).toString();
    assert.strictEqual(bi.toString(10), expected,
      `Parsing "${largeStr}" base36 should match built‑in conversion`);

    // 5. Ensure method returns the same instance (chainable)
    const instance = fresh();
    const returned = instance.fromRadix('1', 10);
    assert.strictEqual(returned, instance,
      'fromRadix should return the same instance for chaining');

    done();
  });
});