let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[14].digest', function(done) {
        // Obtain the digest object from the specified entropy pool
        const digestObj = node_forge.random.pools[14].digest();

        // Verify that we received an object
        assert.ok(digestObj, 'Digest object should be truthy');

        // The digest object should expose a toHex method (and getBytes, etc.)
        assert.strictEqual(typeof digestObj.toHex, 'function', 'Digest should have a toHex method');

        // Convert the digest to a hex string
        const hex = digestObj.toHex();

        // The hex string should consist only of hexadecimal characters
        assert.match(hex, /^[0-9a-f]+$/i, 'Hex string should contain only hex characters');

        // The length of the hex string should correspond to a typical hash size.
        // node-forge's random pools use SHA‑256, which yields 64 hex characters (256 bits).
        // We assert a minimum length of 40 to accommodate possible algorithm changes.
        assert.ok(hex.length >= 40, `Hex string length (${hex.length}) should be at least 40`);

        done();
    });
});