let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.fromRadix', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // 1. Simple decimal parsing (default radix 10)
        let bi = new BigInteger();
        bi.fromRadix('12345');
        assert.strictEqual(bi.toString(), '12345');

        // 2. Negative number parsing
        bi = new BigInteger();
        bi.fromRadix('-6789');
        assert.strictEqual(bi.toString(), '-6789');

        // 3. Hexadecimal parsing (radix 16)
        bi = new BigInteger();
        bi.fromRadix('ff', 16);
        assert.strictEqual(bi.toString(), '255');

        // 4. Using the ZERO constant as the target instance
        //    (the method mutates the instance, so ZERO should now represent 42)
        BigInteger.ZERO.fromRadix('42');
        assert.strictEqual(BigInteger.ZERO.toString(), '42');

        // 5. Explicitly passing null as the radix should default to base 10
        bi = new BigInteger();
        bi.fromRadix('1010', null);
        assert.strictEqual(bi.toString(), '1010');

        done();
    });
});