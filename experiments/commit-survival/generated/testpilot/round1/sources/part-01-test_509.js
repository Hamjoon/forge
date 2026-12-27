let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.multiplyUpperTo', function(done) {
        const BigInt = node_forge.jsbn.BigInteger;

        // Create a non‑zero BigInteger 'a'
        const a = new BigInt('123456789012345678901234567890');

        // Use a shift value 'n' that is within the valid range.
        // Using a.t (the internal digit count) ensures the loops in the
        // implementation are exercised without causing out‑of‑bounds.
        const n = a.t;

        // Destination BigInteger 'r' (initially zero/empty)
        const r = new BigInt();

        // Call the method under test
        BigInt.ZERO.multiplyUpperTo(a, n, r);

        // The result of multiplying ZERO by anything should be ZERO,
        // even after the internal shifting performed by multiplyUpperTo.
        assert(r.equals(BigInt.ZERO), 'Result should be zero after multiplyUpperTo');

        done();
    });
});