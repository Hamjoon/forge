let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.fillString', function(done) {
        const fillString = node_forge.util.fillString;

        // Basic edge cases
        assert.strictEqual(fillString('', 0), '');
        assert.strictEqual(fillString('a', 0), '');
        assert.strictEqual(fillString('a', 1), 'a');
        assert.strictEqual(fillString('a', 2), 'aa');

        // Typical usage – binary expansion should produce repeated string
        assert.strictEqual(fillString('a', 5), 'aaaaa'); // 5 = 101b
        assert.strictEqual(fillString('ab', 3), 'ababab'); // 3 = 11b

        // Larger count – verify length and content
        const largeN = 12345;
        const largeResult = fillString('x', largeN);
        assert.strictEqual(largeResult.length, largeN);
        assert.strictEqual(largeResult, 'x'.repeat(largeN));

        done();
    });
});