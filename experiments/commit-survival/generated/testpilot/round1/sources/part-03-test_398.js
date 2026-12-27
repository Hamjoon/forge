let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[22].update', function(done) {
        const pool = node_forge.random.pools[22];
        // Verify the pool exists
        assert.ok(pool, 'Pool 22 should exist');

        // Capture the initial entropy (default to 0 if undefined)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Capture the initial data (default to empty string if undefined)
        const initialData = pool.data && typeof pool.data.bytes === 'function' ? pool.data.bytes() : '';

        const msg = 'hello';
        const encoding = 'utf8';

        // Perform the update
        pool.update(msg, encoding);

        // Expected entropy increase: 8 bits per byte of the message
        const expectedIncrease = msg.length * 8;
        const newEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Verify entropy increased correctly
        assert.strictEqual(
            newEntropy,
            initialEntropy + expectedIncrease,
            'Entropy should increase by the message length in bits'
        );

        // Verify that the pool's data now ends with the updated message
        const newData = pool.data && typeof pool.data.bytes === 'function' ? pool.data.bytes() : '';
        assert.ok(
            newData.endsWith(msg),
            'Pool data should end with the updated message'
        );

        done();
    });
});