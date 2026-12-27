let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.equals', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const zeroFromString = new node_forge.jsbn.BigInteger('0');
        const one = new node_forge.jsbn.BigInteger('1');

        // ZERO should equal itself
        assert.strictEqual(zero.equals(zero), true);
        // ZERO should equal another BigInteger representing 0
        assert.strictEqual(zero.equals(zeroFromString), true);
        // ZERO should not equal a non‑zero value
        assert.strictEqual(zero.equals(one), false);

        done();
    });
});