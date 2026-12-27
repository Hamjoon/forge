let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.remainder', function(done) {
        // Get the ZERO constant
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Helper to create a BigInteger from a decimal string
        const makeBI = (s) => new node_forge.jsbn.BigInteger(s, 10);

        // 1. Remainder of ZERO by a positive number should be ZERO
        const pos = makeBI('12345678901234567890');
        const rPos = ZERO.remainder(pos);
        assert(rPos.equals(ZERO), 'ZERO % positive should be ZERO');

        // 2. Remainder of ZERO by a negative number should be ZERO
        const neg = makeBI('-98765432109876543210');
        const rNeg = ZERO.remainder(neg);
        assert(rNeg.equals(ZERO), 'ZERO % negative should be ZERO');

        // 3. Remainder of ZERO by a small number should be ZERO
        const small = makeBI('7');
        const rSmall = ZERO.remainder(small);
        assert(rSmall.equals(ZERO), 'ZERO % small should be ZERO');

        // 4. Remainder of ZERO by ZERO should throw an error (division by zero)
        const zeroDivisor = makeBI('0');
        assert.throws(() => {
            ZERO.remainder(zeroDivisor);
        }, /divide by zero|division by zero|zero divisor|error/i, 'ZERO % ZERO should throw');

        done();
    });
});