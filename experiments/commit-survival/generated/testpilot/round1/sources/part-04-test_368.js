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

        // MD5('hello') = 5d41402abc4b2a76b9719d911017c592
        const expected = '5d41402abc4b2a76b9719d911017c592';

        // Verify that the digest matches the expected MD5 hash
        assert.strictEqual(digestHex, expected, 'Digest should match MD5 of "hello"');

        done();
    });
});