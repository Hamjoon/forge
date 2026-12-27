let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[18].start', function(done) {
        // invoke the start method on the 19th random pool (index 18)
        const md = node_forge.random.pools[18].start();

        // md should be an object
        assert.ok(md && typeof md === 'object');

        // messageLength must be reset to zero
        assert.strictEqual(md.messageLength, 0);

        // fullMessageLength must be an array of the correct size filled with zeros
        assert.ok(Array.isArray(md.fullMessageLength));

        // The expected length is derived from the internal messageLengthSize property
        const expectedLength = md.messageLengthSize / 4;
        assert.strictEqual(md.fullMessageLength.length, expectedLength);

        // Every element should be zero
        for (let i = 0; i < md.fullMessageLength.length; ++i) {
            assert.strictEqual(md.fullMessageLength[i], 0);
        }

        done();
    });
});