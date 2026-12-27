let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.fillString', function(done) {
        const util = node_forge.util;

        // Single-character fill
        assert.strictEqual(util.fillString('x', 4), 'xxxx');

        // Multi-character fill (repeats and truncates to length)
        assert.strictEqual(util.fillString('ab', 5), 'ababa');

        // Zero length should return empty string
        assert.strictEqual(util.fillString('z', 0), '');

        // Requested length shorter than the filler string (truncates)
        assert.strictEqual(util.fillString('abc', 2), 'ab');

        done();
    });
});