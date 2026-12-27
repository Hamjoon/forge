let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[10].digest', function(done) {
        // Get the 11th entropy pool (index 10)
        const pool = node_forge.random.pools[10];
        // Compute its digest
        const md = pool.digest();

        // The digest object should expose the standard Forge MD API
        assert.ok(typeof md.getBytes === 'function', 'digest should have getBytes()');
        assert.ok(typeof md.toHex === 'function', 'digest should have toHex()');

        // Retrieve the raw bytes and verify length (SHA‑256 => 32 bytes)
        const bytes = md.getBytes();
        assert.strictEqual(bytes.length, 32, 'digest byte length should be 32');

        // Retrieve the hex representation and verify length (64 hex chars)
        const hex = md.toHex();
        assert.strictEqual(hex.length, 64, 'digest hex length should be 64');

        // Ensure the hex string matches the bytes conversion
        const expectedHex = node_forge.util.bytesToHex(bytes);
        assert.strictEqual(hex, expectedHex, 'hex representation should match bytes conversion');

        done();
    });
});