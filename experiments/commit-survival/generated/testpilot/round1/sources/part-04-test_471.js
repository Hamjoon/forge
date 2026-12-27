let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.random.collect', function (done) {
        // Collecting entropy with a binary string should succeed and return undefined
        const result = node_forge.random.collect('abcd');
        assert.strictEqual(result, undefined, 'collect should return undefined');

        // Passing a non‑string argument does NOT throw an exception in node‑forge;
        // it simply returns undefined.  Verify that no exception is thrown and the
        // return value is still undefined.
        assert.doesNotThrow(() => {
            const nonStringResult = node_forge.random.collect(12345);
            assert.strictEqual(
                nonStringResult,
                undefined,
                'collect should still return undefined for non‑string input'
            );
        }, 'collect should not throw for non‑string input');

        done();
    });
});