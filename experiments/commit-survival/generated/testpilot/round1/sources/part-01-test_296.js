let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.plugin.formatSeed', function(done) {
        const formatSeed = node_forge.random.plugin.formatSeed;

        // Test with a string seed (should be converted to UTF‑8 byte values)
        const stringSeed = 'test';
        const resultFromString = formatSeed(stringSeed);
        assert.ok(resultFromString instanceof Uint8Array, 'Result should be a Uint8Array');
        assert.deepStrictEqual(Array.from(resultFromString), [115, 101, 115, 116],
            'String seed should be converted to its char codes');

        // Test with an array of numbers seed
        const arraySeed = [1, 2, 255];
        const resultFromArray = formatSeed(arraySeed);
        assert.deepStrictEqual(Array.from(resultFromArray), arraySeed,
            'Array seed should be copied into a Uint8Array');

        // Test with an existing Uint8Array seed (should be returned unchanged)
        const uint8Seed = new Uint8Array([10, 20, 30]);
        const resultFromUint8 = formatSeed(uint8Seed);
        assert.deepStrictEqual(Array.from(resultFromUint8), [10, 20, 30],
            'Uint8Array seed should be returned unchanged');

        done();
    });
});