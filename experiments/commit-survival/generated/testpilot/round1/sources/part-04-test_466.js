let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.collect', function(done) {
        // Collecting entropy with a binary string should succeed and return undefined
        const result = node_forge.random.collect('abcd');
        assert.strictEqual(result, undefined, 'collect should return undefined');

        // Passing a non‑string argument should throw a TypeError
        assert.throws(() => {
            node_forge.random.collect(12345);
        }, TypeError, 'collect should throw TypeError for non‑string input');

        done();
    });
});