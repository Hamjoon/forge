let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[30].start', function(done) {
        // Grab the pool at index 30
        const pool = node_forge.random.pools[30];
        // Verify the start method exists
        assert.strictEqual(typeof pool.start, 'function', 'pool.start should be a function');

        // First invocation of start()
        const md = pool.start();

        // The returned object should have a messageLength of 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');

        // fullMessageLength should be an array (filled with zeros)
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // messageLength64 should reference the same array as fullMessageLength
        assert.strictEqual(md.messageLength64, md.fullMessageLength, 'messageLength64 should reference fullMessageLength');

        // Mutate the returned object to ensure start() resets it
        md.messageLength = 42;
        if (md.fullMessageLength.length > 0) {
            md.fullMessageLength[0] = 99;
        }

        // Second invocation of start() should reset the state
        const md2 = pool.start();
        assert.strictEqual(md2.messageLength, 0, 'messageLength should be reset to 0 on subsequent start');
        if (md2.fullMessageLength.length > 0) {
            assert.strictEqual(md2.fullMessageLength[0], 0, 'fullMessageLength should be reset to 0 on subsequent start');
        }

        done();
    });
});