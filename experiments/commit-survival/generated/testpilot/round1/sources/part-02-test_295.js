let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.md.sha256.create', function (done) {
        // Resolve the SHA‑256 create function – use the proper namespace
        let createFn = null;

        // Preferred location (most recent versions of node‑forge)
        if (node_forge.md && node_forge.md.sha256 && typeof node_forge.md.sha256.create === 'function') {
            createFn = node_forge.md.sha256.create;
        }
        // Fallback for older versions that expose algorithms under `md.algorithms`
        else if (
            node_forge.md &&
            node_forge.md.algorithms &&
            node_forge.md.algorithms.sha256 &&
            typeof node_forge.md.algorithms.sha256.create === 'function'
        ) {
            createFn = node_forge.md.algorithms.sha256.create;
        }

        // Ensure we actually found a create function
        assert.ok(createFn, 'SHA‑256 create function not found in node‑forge');

        // Create a hash instance and compute the digest of an empty string
        const md = createFn();

        // The hash object should have the expected methods
        assert.strictEqual(typeof md.update, 'function', 'hash instance missing update method');
        assert.strictEqual(typeof md.digest, 'function', 'hash instance missing digest method');

        // Update with no data (empty string) and get the hex digest
        md.update('');
        const result = md.digest().toHex();

        // Known SHA‑256 of an empty string
        const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        assert.strictEqual(result, expected, 'SHA‑256 digest of empty string does not match expected value');

        done();
    });
});