let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[29].digest', function(done) {
        // Obtain the digest object from the 30th entropy pool (index 29)
        const digestObj = node_forge.random.pools[29].digest();

        // The digest should be an object with a toHex method
        assert.strictEqual(typeof digestObj, 'object', 'digest should be an object');
        assert.strictEqual(typeof digestObj.toHex, 'function', 'digest should have a toHex method');

        // Convert the digest to a hex string
        const hex = digestObj.toHex();

        // The hex string should consist only of hex characters
        assert.match(hex, /^[0-9a-f]+$/i, 'hex output should contain only hex characters');

        // The default digest algorithm for the random pool is SHA‑256,
        // which yields a 256‑bit (32‑byte) hash → 64 hex characters
        assert.strictEqual(hex.length, 64, 'SHA‑256 digest should be 64 hex characters long');

        // Ensure the test finishes
        done();
    });
});