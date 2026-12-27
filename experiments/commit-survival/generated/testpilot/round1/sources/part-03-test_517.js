let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.divideAndRemainder', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const a = new node_forge.jsbn.BigInteger('12345');

        // ZERO divided by a non‑zero number should give quotient 0 and remainder 0
        const result = zero.divideAndRemainder(a);
        assert.strictEqual(result.length, 2);
        const [quotient, remainder] = result;
        assert.strictEqual(quotient.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
        assert.strictEqual(remainder.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);

        // ZERO divided by ZERO should throw an error (division by zero)
        assert.throws(() => {
            zero.divideAndRemainder(node_forge.jsbn.BigInteger.ZERO);
        });

        done();
    });
});