let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
    it('test forge.md.sha512.create', function (done) {
        // Create a SHA-512 message digest using the factory method
        let md = forge.md.sha512.create();

        // Verify that the returned object has the expected API
        assert.strictEqual(typeof md.start, 'function');
        assert.strictEqual(typeof md.update, 'function');
        assert.strictEqual(typeof md.digest, 'function');

        // Compute the hash of a known string
        md.start();
        md.update('abc');
        let digest = md.digest().toHex();

        // Expected SHA‑512 hash of "abc"
        const expected =
            'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
            '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f';
        assert.strictEqual(digest, expected);

        // The create method does not take an algorithm name; calling it again should behave the same
        let md2 = forge.md.sha512.create();
        md2.start();
        md2.update('abc');
        let digest2 = md2.digest().toHex();
        assert.strictEqual(digest2, expected);

        done();
    });
});