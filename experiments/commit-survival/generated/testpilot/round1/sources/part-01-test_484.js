let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.subTo', function(done) {
        const BigInt = node_forge.jsbn.BigInteger;

        // Subtract a positive number from ZERO -> should be negative
        let aPos = new BigInt('12345');
        let rPos = new BigInt();
        BigInt.ZERO.subTo(aPos, rPos);
        assert.strictEqual(rPos.toString(), '-12345');

        // Subtract a negative number from ZERO -> should be positive
        let aNeg = new BigInt('-6789');
        let rNeg = new BigInt();
        BigInt.ZERO.subTo(aNeg, rNeg);
        assert.strictEqual(rNeg.toString(), '6789');

        done();
    });
});