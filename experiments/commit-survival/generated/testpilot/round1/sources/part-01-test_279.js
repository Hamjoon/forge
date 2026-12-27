let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.md.algorithms.sha512.sha384.create', function(done) {
        // Create a SHA‑384 hash instance via the specified path
        let sha384 = node_forge.md.algorithms.sha512.sha384.create();

        // Update the hash with an empty string (the simplest deterministic input)
        sha384.update('', 'utf8');

        // Compute the digest and convert it to a hexadecimal string
        let result = sha384.digest().toHex();

        // Expected SHA‑384 hash of an empty string (RFC 4634 test vector)
        const expected = '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b';

        // Verify that the implementation produces the correct hash
        assert.strictEqual(result, expected);

        done();
    });
});