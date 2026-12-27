let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[1].digest', function(done) {
        // Obtain a digest object from the second entropy pool
        const digestObj = node_forge.random.pools[1].digest();

        // The digest object should exist and expose the expected API
        assert.ok(digestObj, 'digest object should be truthy');
        assert.equal(typeof digestObj.getBytes, 'function', 'digest should have getBytes()');
        assert.equal(typeof digestObj.toHex, 'function', 'digest should have toHex()');

        // Convert the digest to a hex string and perform basic sanity checks
        const hex = digestObj.toHex();
        assert.equal(typeof hex, 'string', 'hex representation should be a string');
        // Hex string should contain only valid hex characters and have even length
        assert.ok(/^[0-9a-f]+$/i.test(hex), 'hex string should contain only hex characters');
        assert.equal(hex.length % 2, 0, 'hex string length should be even');

        // The raw byte length should be > 0 (the exact length depends on the internal hash algorithm)
        const bytes = digestObj.getBytes();
        assert.ok(Buffer.isBuffer(Buffer.from(bytes, 'binary')), 'bytes should be convertible to a Buffer');
        assert.ok(bytes.length > 0, 'digest byte length should be greater than zero');

        done();
    });
});