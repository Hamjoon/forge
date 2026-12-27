let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.rc2.expandKey', function(done) {
        // Simple deterministic checks for the RC2 key expansion routine
        const key = 'testkey';          // a short binary string (ASCII works as binary here)
        const bitsA = 64;               // effective key size A
        const bitsB = 128;              // effective key size B (different from A)

        // Expand the same key with the same effective key bits twice
        // node_forge.rc2.expandKey returns a function that, when invoked,
        // yields the expanded key array.  Call the returned function to get the array.
        const expandedA1 = node_forge.rc2.expandKey(key, bitsA)();
        const expandedA2 = node_forge.rc2.expandKey(key, bitsA)();
        // Expand the same key with a different effective key size
        const expandedB = node_forge.rc2.expandKey(key, bitsB)();

        // 1. The expanded key should always contain 16 16‑bit words
        assert.strictEqual(expandedA1.length, 16, 'expanded key should have length 16');

        // 2. Each element must be a number in the range 0‑0xFFFF
        expandedA1.forEach((v, i) => {
            assert.strictEqual(typeof v, 'number', `element ${i} should be a number`);
            assert.ok(v >= 0 && v <= 0xFFFF, `element ${i} should be a 16‑bit value`);
        });

        // 3. The function must be deterministic – same inputs give same output
        assert.deepStrictEqual(expandedA1, expandedA2, 'expandKey should be deterministic for identical inputs');

        // 4. Changing the effective key bits must change the expanded key
        assert.notDeepStrictEqual(expandedA1, expandedB, 'different effective key bits should produce a different expansion');

        done();
    });
});