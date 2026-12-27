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

        // Verify that the pool's internal counters were updated correctly
        assert.strictEqual(pool.entropy, expectedLength * 8, 'entropy should increase by bytes*8');
        assert.strictEqual(pool.size, expectedLength, 'size should increase by number of bytes added');
        assert.strictEqual(pool.data, expectedBytes, 'data should contain the added bytes');

        // Call update again with an explicit encoding argument to ensure it still works
        const secondMsg = 'second';
        const secondBytes = node_forge.util.createBuffer(secondMsg).getBytes();
        const secondLength = secondBytes.length;

        pool.update(secondMsg, 'utf8');

        // Verify cumulative values
        assert.strictEqual(pool.entropy, (expectedLength + secondLength) * 8);
        assert.strictEqual(pool.size, expectedLength + secondLength);
        assert.strictEqual(pool.data, expectedBytes + secondBytes);

        done();
    });
});