let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.dAddOffset', function(done) {
        // Helper to clone ZERO so we don't mutate the shared constant
        const cloneZero = () => node_forge.jsbn.BigInteger.ZERO.clone();

        // 1. n == 0 should be a no‑op
        let bi = cloneZero();
        bi.dAddOffset(0, 0);
        assert.strictEqual(bi.t, 0, 't should stay 0 when n is 0');
        assert.deepStrictEqual(bi.data.slice(0, bi.t), [], 'data should stay empty when n is 0');

        // 2. Simple addition without carry, w = 0
        bi = cloneZero();
        const DV = bi.DV; // digit base
        bi.dAddOffset(5, 0);
        assert.strictEqual(bi.t, 1, 't should be 1 after adding to index 0');
        assert.strictEqual(bi.data[0], 5, 'data[0] should be 5');
        // 3. Addition that causes a single carry, w = 0, n == DV
        bi = cloneZero();
        bi.dAddOffset(DV, 0);
        assert.strictEqual(bi.t, 2, 't should be 2 after carry');
        assert.strictEqual(bi.data[0], 0, 'data[0] should be 0 after carry');
        assert.strictEqual(bi.data[1], 1, 'data[1] should be 1 after carry');

        // 4. Adding at an index beyond current length (w = 2)
        bi = cloneZero();
        bi.dAddOffset(3, 2);
        assert.strictEqual(bi.t, 3, 't should be 3 after expanding to index 2');
        assert.strictEqual(bi.data[0], 0, 'data[0] should be 0 after expansion');
        assert.strictEqual(bi.data[1], 0, 'data[1] should be 0 after expansion');
        assert.strictEqual(bi.data[2], 3, 'data[2] should be 3 after addition');

        // 5. Carry propagation across multiple digits
        bi = cloneZero();
        // First bring data[0] close to DV
        bi.dAddOffset(DV - 1, 0); // data[0] = DV-1
        // Now add 2, which should overflow: (DV-1)+2 = DV+1
        bi.dAddOffset(2, 0);
        // Expected: data[0] = 1, data[1] = 1, t = 2
        assert.strictEqual(bi.t, 2, 't should be 2 after multi‑digit carry');
        assert.strictEqual(bi.data[0], 1, 'data[0] should be 1 after carry');
        assert.strictEqual(bi.data[1], 1, 'data[1] should be 1 after carry');

        done();
    });
});