let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[29].start', function(done) {
        // invoke the start method on the 30th random pool (index 29)
        const md = node_forge.random.pools[29].start();

        // md should be an object with the expected initial properties
        // 1. messageLength must be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // 2. fullMessageLength and messageLength64 should reference the same array
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength, md.messageLength64, 'fullMessageLength and messageLength64 should be the same reference');

        // 3. The length of the fullMessageLength array should be md.messageLengthSize / 4
        //    (messageLengthSize is defined by the underlying SHA-256 implementation)
        const expectedLength = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedLength, 'fullMessageLength array length is incorrect');

        // 4. All entries in the fullMessageLength array should be initialised to 0
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // If we reach this point, the test succeeded
        done();
    });
});