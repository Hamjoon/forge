let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.modPow', function(done) {
        // Helper to create a BigInteger from a decimal string
        const BI = node_forge.jsbn.BigInteger;

        // Modulus (non‑zero)
        const modulus = new BI('12345678901234567890');

        // Exponent > 0: result should be 0
        const expPos = new BI('987654321');
        const resultPos = BI.ZERO.modPow(expPos, modulus);
        assert.strictEqual(resultPos.toString(), '0', 'ZERO.modPow with positive exponent should be 0');

        // Exponent = 0: result should be 1 (by definition of modPow in jsbn)
        const expZero = new BI('0');
        const resultZero = BI.ZERO.modPow(expZero, modulus);
        assert.strictEqual(resultZero.toString(), '1', 'ZERO.modPow with zero exponent should be 1');

        // Modulus = 1: any result should be 0 (since x mod 1 == 0)
        const modulusOne = new BI('1');
        const resultModOne = BI.ZERO.modPow(expPos, modulusOne);
        assert.strictEqual(resultModOne.toString(), '0', 'ZERO.modPow with modulus 1 should be 0');

        done();
    });
});