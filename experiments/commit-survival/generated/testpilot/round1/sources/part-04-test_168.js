let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.generateSubHashTable', function(done) {
        // Create an instance of the GCM mode
        let gcm = new node_forge.cipher.modes.gcm();

        // Prepare a deterministic 16‑byte block (mid) and a window size (bits)
        let mid = new Uint8Array(16);
        for (let i = 0; i < 16; ++i) {
            mid[i] = i; // 0x00, 0x01, … 0x0f
        }
        const bits = 4; // typical window size used by GCM

        // Generate the sub‑hash table
        let table = gcm.generateSubHashTable(mid, bits);

        // Verify the table shape
        assert(Array.isArray(table), 'Result should be an array');
        assert.strictEqual(table.length, 1 << bits, 'Table length should be 2^bits');

        // Verify each entry is a Uint8Array of length 16
        table.forEach((entry, idx) => {
            assert(entry instanceof Uint8Array, `Entry ${idx} should be Uint8Array`);
            assert.strictEqual(entry.length, 16, `Entry ${idx} should have length 16`);
        });

        // Verify deterministic output: calling again yields the same table
        let table2 = gcm.generateSubHashTable(mid, bits);
        assert.deepStrictEqual(table, table2, 'Repeated calls should produce identical tables');

        done();
    });
});