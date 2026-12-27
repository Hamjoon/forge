let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.plugin.formatSeed', function(done) {
        // 16‑byte seed: 0x00000001, 0x00000002, 0xFFFFFFFF, 0x7FFFFFFF
        const seed = Buffer.from([
            0x00, 0x00, 0x00, 0x01,
            0x00, 0x00, 0x00, 0x02,
            0xFF, 0xFF, 0xFF, 0xFF,
            0x7F, 0xFF, 0xFF, 0xFF
        ]);
        const result = node_forge.random.plugin.formatSeed(seed);
        // Verify the result is an array of four 32‑bit integers
        assert(Array.isArray(result), 'Result should be an array');
        assert.strictEqual(result.length, 4, 'Result should contain four elements');
        // Expected signed 32‑bit values
        const expected = [1, 2, -1, 2147483647];
        assert.deepStrictEqual(result, expected, 'Parsed integers do not match expected values');
        done();
    });
});