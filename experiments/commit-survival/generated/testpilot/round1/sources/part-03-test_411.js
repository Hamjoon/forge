let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[25].start', function(done) {
        // Grab the pool at index 25
        const pool = node_forge.random.pools[25];
        // Ensure the pool object exists
        assert.ok(pool, 'random pool at index 25 should exist');

        // Call start() and capture the returned message‑digest object
        const md = pool.start();

        // Verify that the returned object has the expected initial state
        assert.strictEqual(md.messageLength, 0, 'messageLength should be reset to 0');
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        // The length of fullMessageLength is derived from md.messageLengthSize / 4;
        // it should be a positive integer (at least 1)
        assert.ok(md.fullMessageLength.length > 0, 'fullMessageLength should contain entries');

        // All entries in fullMessageLength should be initialised to 0
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        done();
    });
});