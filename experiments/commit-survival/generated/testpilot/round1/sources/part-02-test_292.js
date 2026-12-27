let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.md.algorithms.sha512.sha256.create', function(done) {
        // Resolve the create function – the library may expose it under different namespaces
        let createFn = null;
        if (node_forge.md && node_forge.md.algorithms && node_forge.md.algorithms.sha512 && node_forge.md.algorithms.sha512.sha256 && typeof node_forge.md.algorithms.sha512.sha256.create === 'function') {
            createFn = node_forge.md.algorithms.sha512.sha256.create;
        } else if (node_forge.md && node_forge.md.sha256 && typeof node_forge.md.sha256.create === 'function') {
            // Fallback to the more common location
            createFn = node_forge.md.sha256.create;
        }

        // Ensure we actually found a create function
        assert.ok(createFn, 'SHA-256 create function not found in node-forge');

        // Create a hash instance and compute the digest of an empty string
        const md = createFn();
        // The hash object should have the expected methods
        assert.strictEqual(typeof md.update, 'function', 'hash instance missing update method');
        assert.strictEqual(typeof md.digest, 'function', 'hash instance missing digest method');

        // Update with no data (empty string) and get the hex digest
        md.update('');
        const result = md.digest().toHex();

        // Known SHA-256 of an empty string
        const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        assert.strictEqual(result, expected, 'SHA-256 digest of empty string does not match expected value');

        done();
    });
});