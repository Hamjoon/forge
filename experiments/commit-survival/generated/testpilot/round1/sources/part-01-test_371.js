let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[13].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[13];
        assert(pool, 'Pool 13 should exist');

        // Get a digest object from the pool
        const md = pool.digest();
        // The digest object should expose the standard forge MD API
        assert.strictEqual(typeof md.getBytes, 'function', 'md.getBytes should be a function');
        assert.strictEqual(typeof md.toHex, 'function', 'md.toHex should be a function');

        // Retrieve the raw bytes and verify length (SHA‑256 => 32 bytes)
        const bytes = md.getBytes();
        assert.strictEqual(typeof bytes, 'string', 'Digest bytes should be a string');
        assert.strictEqual(bytes.length, 32, 'Digest should be 32 bytes long');

        // Retrieve the hex representation and verify length (64 hex chars)
        const hex = md.toHex();
        assert.strictEqual(typeof hex, 'string', 'Digest hex should be a string');
        assert.strictEqual(hex.length, 64, 'Hex digest should be 64 characters long');

        // Verify that the hex representation matches the raw bytes
        const expectedHex = Buffer.from(bytes, 'binary').toString('hex');
        assert.strictEqual(hex, expectedHex, 'Hex digest should match bytes');

        done();
    });
});