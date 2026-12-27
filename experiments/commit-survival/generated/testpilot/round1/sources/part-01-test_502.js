let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.fromRadix', function(done) {
        // Grab the shared ZERO instance
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Helper to reset ZERO back to true zero after each conversion
        const resetZero = () => ZERO.fromInt(0);

        // 1. Decimal zero
        let bi = ZERO.fromRadix('0', 10);
        assert.strictEqual(bi.toString(10), '0', 'Parsing "0" base10 should be 0');
        resetZero();

        // 2. Binary "1010" => 10 decimal
        bi = ZERO.fromRadix('1010', 2);
        assert.strictEqual(bi.toString(10), '10', 'Parsing "1010" base2 should be 10');
        resetZero();

        // 3. Hexadecimal "FF" => 255 decimal
        bi = ZERO.fromRadix('FF', 16);
        assert.strictEqual(bi.toString(10), '255', 'Parsing "FF" base16 should be 255');
        resetZero();

        // 4. Large number in base 36
        const largeStr = 'zzzzzz';
        bi = ZERO.fromRadix(largeStr, 36);
        // Compute expected value using built‑in BigInt for verification
        const expected = BigInt(parseInt(largeStr, 36)).toString();
        assert.strictEqual(bi.toString(10), expected, `Parsing "${largeStr}" base36 should match built‑in conversion`);
        resetZero();

        // 5. Ensure method returns the same instance (chainable)
        const returned = ZERO.fromRadix('1', 10);
        assert.strictEqual(returned, ZERO, 'fromRadix should return the same instance for chaining');
        resetZero();

        done();
    });
});