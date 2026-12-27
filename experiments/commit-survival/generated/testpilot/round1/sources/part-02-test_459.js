let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[30].start', function(done) {
        // invoke the start method
        const md = node_forge.random.pools[30].start();

        // md should be an object
        assert.ok(md && typeof md === 'object', 'start() should return an object');

        // messageLength must be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // fullMessageLength (and its alias messageLength64) must be an array of zeros
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength, md.messageLength64, 'fullMessageLength and messageLength64 should reference the same array');

        // each entry in the array should be 0
        md.fullMessageLength.forEach((v, i) => {
            assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
        });

        // If the pool defines messageLengthSize, verify the array length matches size/4
        if (typeof md.messageLengthSize === 'number') {
            const expectedLen = md.messageLengthSize / 4;
            assert.strictEqual(md.fullMessageLength.length, expectedLen,
                `fullMessageLength length should be messageLengthSize/4 (${expectedLen})`);
        }

        done();
    });
});