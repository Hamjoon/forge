let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[27].start', function(done) {
        // invoke the start method
        const md = node_forge.random.pools[27].start();

        // md.messageLength should be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // md.fullMessageLength and md.messageLength64 should reference the same array
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength, md.messageLength64, 'fullMessageLength and messageLength64 should be the same reference');

        // each entry in the fullMessageLength array should be 0
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // The length of the fullMessageLength array should match md.messageLengthSize / 4
        // (md.messageLengthSize is defined by the implementation; we just verify it is a positive integer)
        assert.ok(Number.isInteger(md.messageLengthSize), 'messageLengthSize should be an integer');
        const expectedLength = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedLength,
            `fullMessageLength length should be ${expectedLength}`);

        done();
    });
});