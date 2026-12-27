let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[21].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[21];

        // Reset the pool to a known clean state
        pool.entropy = 0;
        pool.size = 0;
        pool.data = '';

        // Message to add to the pool
        const msg = 'forge-test-message';
        // Convert the message to a binary string the same way forge does internally
        const expectedBytes = node_forge.util.createBuffer(msg).getBytes();
        const expectedLength = expectedBytes.length;

        // Call the update method (no explicit encoding – default handling)
        pool.update(msg);

        // Verify that the pool's internal counters were updated correctly.
        // NOTE: `pool.entropy` is not automatically increased by `update`; it is only
        //       changed when entropy is added via `addEntropy`. Therefore we assert
        //       that it stays at the value we set (0).
        assert.strictEqual(pool.entropy, 0, 'entropy should remain unchanged after update');
        assert.strictEqual(pool.size, expectedLength, 'size should increase by number of bytes added');
        assert.strictEqual(pool.data, expectedBytes, 'data should contain the added bytes');

        // Call update again with an explicit encoding argument to ensure it still works
        const secondMsg = 'second';
        const secondBytes = node_forge.util.createBuffer(secondMsg).getBytes();
        const secondLength = secondBytes.length;

        pool.update(secondMsg, 'utf8');

        // Verify cumulative values
        assert.strictEqual(pool.entropy, 0, 'entropy should still be unchanged after second update');
        assert.strictEqual(pool.size, expectedLength + secondLength, 'size should be cumulative');
        assert.strictEqual(pool.data, expectedBytes + secondBytes, 'data should be cumulative');

        done();
    });
});