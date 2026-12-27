let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.copyTo', function(done) {
        // Create a target BigInteger and give it a non‑zero value
        let r = new node_forge.jsbn.BigInteger();
        r.fromInt(12345); // ensure r is not zero initially

        // Use copyTo to copy ZERO into r
        node_forge.jsbn.BigInteger.ZERO.copyTo(r);

        // r should now represent zero
        assert.strictEqual(r.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);

        // r should be a distinct object from the static ZERO instance
        assert.notStrictEqual(r, node_forge.jsbn.BigInteger.ZERO);

        done();
    });
});