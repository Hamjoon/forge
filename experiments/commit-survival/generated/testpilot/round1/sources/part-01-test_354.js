let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[11].start', function(done) {
        // invoke the start method on the 12th entropy pool (index 11)
        const md = node_forge.random.pools[11].start();

        // The message length should be reset to zero
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // fullMessageLength and messageLength64 should be arrays
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');

        // They should contain the same values (both initialized to zeros)
        assert.deepStrictEqual(md.fullMessageLength, md.messageLength64,
            'fullMessageLength and messageLength64 should be equal');

        // Every entry in the length arrays should be zero
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        done();
    });
});