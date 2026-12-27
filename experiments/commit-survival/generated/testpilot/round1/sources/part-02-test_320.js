let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[2].start', function(done) {
        // invoke the start method
        const md = node_forge.random.pools[2].start();

        // md.messageLength should be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // md.fullMessageLength and md.messageLength64 should reference the same array
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');
        assert.strictEqual(md.fullMessageLength, md.messageLength64, 'fullMessageLength and messageLength64 should be the same reference');

        // The length of the fullMessageLength array should be messageLengthSize / 4
        // (messageLengthSize is defined by the implementation; we just verify the relationship)
        const expectedLength = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedLength, 'fullMessageLength length should equal messageLengthSize / 4');

        // All entries in the fullMessageLength array should be zero
        md.fullMessageLength.forEach((value, index) => {
            assert.strictEqual(value, 0, `fullMessageLength[${index}] should be 0`);
        });

        done();
    });
});