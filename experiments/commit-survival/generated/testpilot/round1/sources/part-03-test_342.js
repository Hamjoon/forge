let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[11].digest', function(done) {
        // Obtain the digest object from the 12th entropy pool (index 11)
        const digestObj = node_forge.random.pools[11].digest();

        // The digest object should expose a toHex() method
        assert.strictEqual(typeof digestObj.toHex, 'function', 'Digest object must have a toHex method');

        // Convert the digest to a hex string
        const hex = digestObj.toHex();

        // The underlying hash for the pool is SHA‑256, so the hex string should be 64 characters long
        // (256 bits / 4 bits per hex digit)
        assert.match(hex, /^[0-9a-f]{64}$/i, 'Digest hex string should be 64 hex characters');

        done();
    });
});