let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[17].start', function(done) {
        // Grab the pool and verify the start method exists
        const pool = node_forge.random.pools[17];
        assert.strictEqual(typeof pool.start, 'function', 'pool.start should be a function');

        // First invocation of start()
        const md = pool.start();

        // Verify that the internal state was initialized as expected
        assert.strictEqual(md.messageLength, 0, 'messageLength should be reset to 0');

        // messageLengthSize should be a number and a multiple of 4 (as required by the implementation)
        assert.ok(
            typeof md.messageLengthSize === 'number' && md.messageLengthSize % 4 === 0,
            'messageLengthSize should be a multiple of 4'
        );

        // fullMessageLength should be an array of the correct length, filled with zeros
        const expectedLen = md.messageLengthSize / 4;
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(
            md.fullMessageLength.length,
            expectedLen,
            'fullMessageLength length should equal messageLengthSize/4'
        );
        md.fullMessageLength.forEach((v, i) => {
            assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
        });

        // Mutate the object to ensure a second start() really resets it
        md.messageLength = 12345;
        if (md.fullMessageLength.length > 0) {
            md.fullMessageLength[0] = 99;
        }

        // Second invocation of start()
        const md2 = pool.start();

        // Verify that the reset happened again
        assert.strictEqual(md2.messageLength, 0, 'second start should reset messageLength to 0');
        if (md2.fullMessageLength.length > 0) {
            assert.strictEqual(md2.fullMessageLength[0], 0, 'second start should reset fullMessageLength entries to 0');
        }

        done();
    });
});