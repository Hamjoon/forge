let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[13].update', function(done) {
        // Grab the 14th entropy pool (index 13)
        const pool = node_forge.random.pools[13];

        // Reset the pool to a known state
        pool.start();

        // Update the pool with a known string using UTF-8 encoding
        const msg = 'hello';
        pool.update(msg, 'utf8');

        // Compute the digest and convert it to a hex string
        const digestHex = pool.digest().toHex();

        // SHA-256('hello') = 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
        const expected = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

        // Verify that the digest matches the expected SHA-256 hash
        assert.strictEqual(digestHex, expected, 'Digest should match SHA-256 of "hello"');

        done();
    });
});