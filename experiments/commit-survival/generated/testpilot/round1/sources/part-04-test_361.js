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

        // Retrieve the raw bytes and verify length (the actual length depends on the hash used)
        const bytes = md.getBytes();
        // The hash algorithm used by the pool may not be SHA‑256; just ensure we have a non‑zero length.
        assert.ok(bytes.length > 0, 'digest byte length should be > 0');

        // Retrieve the hex representation and verify length matches the byte length * 2
        const hex = md.toHex();
        const expectedHexLength = bytes.length * 2;
        assert.strictEqual(hex.length, expectedHexLength,
            `digest hex length should be ${expectedHexLength}`);

        // Ensure the hex string matches the bytes conversion
        const expectedHex = node_forge.util.bytesToHex(bytes);
        assert.strictEqual(hex, expectedHex, 'hex representation should match bytes conversion');

        done();
    });
});