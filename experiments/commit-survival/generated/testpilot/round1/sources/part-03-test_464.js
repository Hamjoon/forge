let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.fromString', function(done) {
        // Preserve the original ZERO value so we can restore it later
        const originalZero = node_forge.jsbn.BigInteger.ZERO.toString(10);

        // Hexadecimal test
        node_forge.jsbn.BigInteger.ZERO.fromString('FF', 16);
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.toString(16), 'ff');

        // Decimal test
        node_forge.jsbn.BigInteger.ZERO.fromString('12345', 10);
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.toString(10), '12345');

        // Restore ZERO back to true zero
        node_forge.jsbn.BigInteger.ZERO.fromInt(0);
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.toString(10), originalZero);

        done();
    });
});